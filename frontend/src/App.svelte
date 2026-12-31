<script lang="ts">
  import { onMount, tick } from 'svelte';
  import ReportView from './components/ReportView.svelte';
  import SavedView from './components/SavedView.svelte';
  import ReceiptView from './components/ReceiptView.svelte';
  import TrackView from './components/TrackView.svelte';
  import PublicCasesView from './components/PublicCasesView.svelte';
  import TestHarnessDrawer from './components/TestHarnessDrawer.svelte';
  import { getCopy } from './lib/i18n';
  import {
    generateOperationKey,
    generateReportToken,
    generateUuidV4,
    isSecureRandomAvailable,
    setSimulateDisabledRandomness,
  } from './lib/crypto';
  import { transferSinglePhoto, type PreparedPhoto } from './lib/evidence';
  import {
    applySubmitOutcome,
    authorizeManualResume,
    markAttemptStarting,
  } from './lib/intake-state';
  import { parsePartnerLink, type ParsedPartnerLink } from './lib/partner-link';
  import {
    HttpResolbaClient,
    resolveConfiguredApiBaseUrl,
    type ResolbaApiClient,
  } from './lib/api-client';
  import { SimulatedResolbaClient } from './lib/simulator';
  import {
    acquireTabSyncLease,
    DeviceStorage,
    DeviceStorageError,
    releaseTabSyncLease,
    setSimulateStorageDenied,
  } from './lib/storage';
  import type {
    DraftFormFields,
    DraftRecord,
    EvidenceBlobRecord,
    Language,
    OutboxRecord,
    ReportInput,
  } from './lib/types';

  interface Props {
    client?: ResolbaApiClient;
    simulator?: SimulatedResolbaClient;
    storage?: DeviceStorage;
    initialSearch?: string;
  }

  const configuredApiBaseUrl = resolveConfiguredApiBaseUrl(
    import.meta.env.VITE_API_BASE_URL as string | undefined,
  );

  const defaultApiClient: ResolbaApiClient = configuredApiBaseUrl
    ? new HttpResolbaClient(configuredApiBaseUrl)
    : new SimulatedResolbaClient();

  let {
    client: providedClient,
    simulator: providedSimulator,
    storage = new DeviceStorage(),
    initialSearch,
  }: Props = $props();

  const resolvedSimulator = $derived.by((): SimulatedResolbaClient | null => {
    if (providedClient) {
      return providedClient instanceof SimulatedResolbaClient ? providedClient : null;
    }
    if (providedSimulator) return providedSimulator;
    return defaultApiClient instanceof SimulatedResolbaClient ? defaultApiClient : null;
  });

  const apiClient = $derived.by(
    (): ResolbaApiClient => providedClient ?? providedSimulator ?? defaultApiClient,
  );

  type Route =
    | 'report'
    | 'review'
    | 'saved'
    | 'receipt'
    | 'track'
    | 'cases'
    | 'case_detail'
    | 'data'
    | 'staff';

  // Lazy-loaded staff module (keeps initial public route JS bundle well within N09 budget)
  type StaffModule = {
    StaffWorkspace: typeof import('./components/StaffWorkspace.svelte').default;
    staffBackend: import('./lib/staff-simulator').SimulatedStaffBackend;
  };
  let staffModule = $state<StaffModule | null>(null);
  let staffLoadError = $state<string | null>(null);

  async function openStaffWorkspace() {
    await navigate('staff');
    if (staffModule) return;
    staffLoadError = null;
    try {
      const [{ default: StaffWorkspace }, { SimulatedStaffBackend }] = await Promise.all([
        import('./components/StaffWorkspace.svelte'),
        import('./lib/staff-simulator'),
      ]);
      const staffBackend = new SimulatedStaffBackend({
        onPublish: (projection) => {
          resolvedSimulator?.upsertPublishedCase(projection);
          simTick += 1;
        },
        onWithdraw: (publicId) => {
          resolvedSimulator?.withdrawPublishedCase(publicId);
          simTick += 1;
        },
      });
      staffModule = { StaffWorkspace, staffBackend };
    } catch {
      staffLoadError = 'Could not load staff screens. Staff tools require an online connection.';
    }
  }

  function emptyFields(): DraftFormFields {
    return {
      siteContext: '',
      claimedContractRef: '',
      dataset: '',
      projectKey: '',
      portal: '',
      sourceVersion: '',
      resolvedReference: null,
      category: '',
      description: '',
      observedDate: '',
      observedTime: '',
      suggestedPublicId: '',
    };
  }

  const tabId = `tab-${Math.random().toString(36).slice(2, 10)}`;

  let lang = $state<Language>('en');
  let route = $state<Route>('report');
  let selectedPublicId = $state<string | null>(null);
  let announcement = $state('');

  // Report editing state (memory-only by default!)
  let fields = $state<DraftFormFields>(emptyFields());
  let editingDraftId = $state<string | null>(null);
  let photos = $state<PreparedPhoto[]>([]);
  let partnerLink = $state<ParsedPartnerLink | null>(null);

  // Active in-memory receipt/submission (works on shared phones without IndexedDB)
  let activeSubmission = $state<OutboxRecord | null>(null);
  let activeSubmissionInStorage = $state(false);
  let inMemoryBlobs = new Map<string, Blob>();

  // Track view handoff (strictly in-memory — never in URL or history.state)
  let trackReceiptId = $state('');
  let trackToken = $state('');

  // Persisted device collections
  let drafts = $state<DraftRecord[]>([]);
  let outbox = $state<OutboxRecord[]>([]);
  let abandonedDraftIds = $state<string[]>([]);
  let storageWarning = $state<string | null>(null);

  // Environment / simulator reactive indicators
  let browserOnline = $state(typeof navigator !== 'undefined' ? navigator.onLine : true);
  let simTick = $state(0);
  let storageDeniedSim = $state(false);
  let randomnessDisabledSim = $state(false);

  const copy = $derived(getCopy(lang));
  const isOnline = $derived.by(() => {
    void simTick;
    return browserOnline && !(resolvedSimulator?.faults.offline ?? false);
  });
  const secureRandomAvailable = $derived.by(() => {
    void randomnessDisabledSim;
    return isSecureRandomAvailable();
  });
  const reportCount = $derived.by(() => {
    void simTick;
    return resolvedSimulator ? resolvedSimulator.getReportCount() : 0;
  });
  const outboundCount = $derived.by(() => {
    void simTick;
    return resolvedSimulator ? resolvedSimulator.getOutboundPartnerMessageCount() : 0;
  });
  const pendingCount = $derived(outbox.filter((item) => item.status !== 'received').length);

  function announce(msg: string) {
    announcement = '';
    queueMicrotask(() => {
      announcement = msg;
    });
  }

  function updateDocumentTitle(r: Route) {
    // Never include private receipt IDs, codes, or report text in document.title (ux.md)
    const titles: Record<Route, string> = {
      report: `${copy.navReport} — Resolba`,
      review: `${copy.reviewHeading} — Resolba`,
      saved: `${copy.navSaved} — Resolba`,
      receipt: `${copy.receiptHeading} — Resolba`,
      track: `${copy.navTrack} — Resolba`,
      cases: `${copy.publicCasesHeading} — Resolba`,
      case_detail: `${copy.publicCasesHeading} — Resolba`,
      data: `${copy.dataHeading} — Resolba`,
      staff: 'Staff sign-in — Resolba',
    };
    if (typeof document !== 'undefined') {
      document.title = titles[r];
    }
  }

  async function navigate(next: Route) {
    route = next;
    updateDocumentTitle(next);
    await tick();
    const h1 = document.querySelector('main h1') as HTMLElement | null;
    h1?.focus();
  }

  async function refreshStorage() {
    try {
      const [loadedDrafts, loadedOutbox] = await Promise.all([
        storage.listDrafts(),
        storage.listOutbox(),
      ]);
      drafts = loadedDrafts;
      outbox = loadedOutbox;
      abandonedDraftIds = storage.findAbandonedDrafts(loadedDrafts).map((d) => d.id);
      storageWarning = null;
    } catch (err) {
      if (err instanceof DeviceStorageError) {
        storageWarning =
          'Browser storage is unavailable on this device. You can keep editing in this tab and submit online without saving locally.';
      }
    }
  }

  onMount(() => {
    updateDocumentTitle(route);
    refreshStorage();

    // Parse optional BetterGov/partner entry link safely (F01, C01, T08)
    const search = initialSearch ?? (typeof window !== 'undefined' ? window.location.search : '');
    const parsed = parsePartnerLink(search);
    if (parsed.hasPartnerParams) {
      partnerLink = parsed;
      fields = {
        ...fields,
        dataset: parsed.dataset ?? '',
        projectKey: parsed.projectKey ?? '',
        portal: parsed.portal ?? '',
      };
      if (parsed.dataset && parsed.projectKey && !(resolvedSimulator?.faults.offline ?? false)) {
        apiClient.resolveReference(parsed.dataset, parsed.projectKey).then((res) => {
          if (res.ok && res.data) {
            fields = {
              ...fields,
              resolvedReference: res.data,
              sourceVersion: res.data.source_version ?? '',
            };
          }
        });
      }
    }

    const onOnline = () => {
      browserOnline = true;
      announce('Connection restored. Queued items can now be sent.');
    };
    const onOffline = () => {
      browserOnline = false;
      announce('Offline. Saved drafts stay on this device.');
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    // Register versioned shell service worker in production browsers (no mandatory install prompt)
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator && import.meta.env.PROD) {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // App works fully without service worker registration
      });
    }

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  });

  function clearPhotoPreviewUrls(list: PreparedPhoto[]) {
    for (const p of list) {
      if (p.previewUrl) URL.revokeObjectURL(p.previewUrl);
    }
  }

  async function handleSaveDraft(consentGranted: boolean) {
    if (!consentGranted) return;
    const now = new Date().toISOString();
    const id = editingDraftId ?? `draft-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const draft: DraftRecord = {
      id,
      schemaVersion: 2,
      createdAt: now,
      updatedAt: now,
      fields: structuredClone($state.snapshot(fields)),
      evidenceIds: photos.map((p) => p.meta.clientEvidenceId),
    };
    const blobs: EvidenceBlobRecord[] = photos.map((p) => ({
      clientEvidenceId: p.meta.clientEvidenceId,
      ownerId: id,
      mime: p.meta.mime,
      bytes: p.meta.bytes,
      sha256: p.meta.sha256,
      blob: p.blob,
      createdAt: now,
    }));

    try {
      await storage.saveDraft(draft, blobs);
      editingDraftId = id;
      await refreshStorage();
      announce(copy.stateDraft);
    } catch {
      storageWarning =
        'Could not save draft to browser storage. Your text stays open in this tab so you can submit online.';
      announce(storageWarning);
    }
  }

  async function transferPhotosForItem(item: OutboxRecord, persisted: boolean) {
    if (!item.receipt || item.evidence.length === 0) return;
    const receiptId = item.receipt.receipt_id;
    let currentItem = item;

    for (let i = 0; i < currentItem.evidence.length; i += 1) {
      const meta = currentItem.evidence[i];
      if (meta.transferState === 'received') continue;

      let blob = inMemoryBlobs.get(meta.clientEvidenceId);
      if (!blob && persisted) {
        const stored = await storage.getEvidenceBlob(meta.clientEvidenceId);
        blob = stored?.blob;
      }
      if (!blob) continue;

      const updatedMeta = await transferSinglePhoto({
        client: apiClient,
        receiptId,
        token: currentItem.frozenToken,
        meta,
        blob,
        onUpdate: (nextMeta) => {
          const nextEv = currentItem.evidence.map((e) =>
            e.clientEvidenceId === nextMeta.clientEvidenceId ? nextMeta : e,
          );
          currentItem = { ...currentItem, evidence: nextEv };
          if (activeSubmission?.id === currentItem.id) {
            activeSubmission = currentItem;
          }
        },
      });

      // Clean up local blob after confirmed photo quarantine transfer
      if (updatedMeta.transferState === 'received') {
        inMemoryBlobs.delete(meta.clientEvidenceId);
        if (persisted) {
          await storage.deleteEvidenceBlob(meta.clientEvidenceId).catch(() => {});
        }
      }
      if (persisted) {
        await storage.saveOutbox(currentItem).catch(() => {});
      }
    }
    if (persisted) await refreshStorage();
  }

  async function executeSend(record: OutboxRecord, persisted: boolean): Promise<OutboxRecord> {
    if (!acquireTabSyncLease(record.id, tabId)) {
      announce('Another tab is currently checking this report.');
      return record;
    }

    try {
      const nowIso = new Date().toISOString();
      const { updated: preSend, modeToSend, attemptNumber } = markAttemptStarting(record, nowIso);

      // Persist uncertainty BEFORE wire transmission (offline-protocol.md)
      if (persisted) {
        try {
          await storage.saveOutbox(preSend);
        } catch {
          storageWarning = 'Could not record send attempt in browser storage; send stopped safely.';
          return record;
        }
      }
      activeSubmission = preSend;
      activeSubmissionInStorage = persisted;

      const response = await apiClient.submitReport(preSend.frozenBody, {
        token: preSend.frozenToken,
        idempotencyKey: preSend.frozenKey,
        mode: modeToSend,
      });
      simTick += 1;

      const after = applySubmitOutcome(preSend, attemptNumber, modeToSend, response, Date.now());
      activeSubmission = after;
      activeSubmissionInStorage = persisted;

      if (persisted) {
        // Delete local synchronized report payload if user did not ask to retain credential
        await storage.saveOutbox(after).catch(() => {});
        await refreshStorage();
      }

      if (after.status === 'received' && after.receipt) {
        announce(copy.stateReceived);
        await transferPhotosForItem(after, persisted);
      } else if (after.status === 'confirmed_refusal') {
        announce(copy.stateConfirmedRefusal);
      } else if (after.status === 'result_unknown') {
        announce(copy.stateResultUnknown);
      } else {
        announce(copy.stateNeedsAttention);
      }

      return after;
    } finally {
      releaseTabSyncLease(record.id, tabId);
    }
  }

  async function handleSendInMemory(payload: ReportInput) {
    if (!isSecureRandomAvailable()) {
      announce(copy.randomnessUnavailableWarning);
      return;
    }
    const now = new Date().toISOString();
    const id = `mem-${generateUuidV4()}`;
    for (const p of photos) {
      inMemoryBlobs.set(p.meta.clientEvidenceId, p.blob);
    }

    const record: OutboxRecord = {
      id,
      schemaVersion: 2,
      status: 'queued',
      intakeMode: 'submit',
      hasAttempted: false,
      requiresManualResume: false,
      attemptNumber: 0,
      consecutiveFailures: 0,
      nextRetryAt: null,
      queueConsent: false,
      credentialConsent: false,
      retainCredentialAfterSync: false,
      frozenBody: structuredClone(payload),
      frozenToken: generateReportToken(),
      frozenKey: generateOperationKey(),
      createdAt: now,
      updatedAt: now,
      receipt: null,
      lastErrorCode: null,
      lastMessage: null,
      evidence: photos.map((p) => ({ ...p.meta })),
    };

    // Reset draft editor so Back cannot repeat a submitted write (ux.md)
    clearPhotoPreviewUrls(photos);
    photos = [];
    fields = emptyFields();
    editingDraftId = null;

    await navigate('receipt');
    await executeSend(record, false);
  }

  async function handleSaveAndQueue(
    payload: ReportInput,
    consents: { queueConsent: boolean; credentialConsent: boolean },
  ) {
    if (!isSecureRandomAvailable()) {
      announce(copy.randomnessUnavailableWarning);
      return;
    }
    const now = new Date().toISOString();
    const id = `outbox-${generateUuidV4()}`;
    const record: OutboxRecord = {
      id,
      schemaVersion: 2,
      status: 'queued',
      intakeMode: 'submit',
      hasAttempted: false,
      requiresManualResume: false,
      attemptNumber: 0,
      consecutiveFailures: 0,
      nextRetryAt: null,
      queueConsent: consents.queueConsent,
      credentialConsent: consents.credentialConsent,
      retainCredentialAfterSync: false,
      frozenBody: structuredClone(payload),
      frozenToken: generateReportToken(),
      frozenKey: generateOperationKey(),
      createdAt: now,
      updatedAt: now,
      receipt: null,
      lastErrorCode: null,
      lastMessage: null,
      evidence: photos.map((p) => ({ ...p.meta })),
    };

    const blobs: EvidenceBlobRecord[] = photos.map((p) => ({
      clientEvidenceId: p.meta.clientEvidenceId,
      ownerId: id,
      mime: p.meta.mime,
      bytes: p.meta.bytes,
      sha256: p.meta.sha256,
      blob: p.blob,
      createdAt: now,
    }));

    try {
      await storage.requestPersistentStorage();
      if (editingDraftId) {
        await storage.promoteDraftToOutbox(editingDraftId, record);
      } else {
        await storage.saveOutbox(record, blobs);
      }
      clearPhotoPreviewUrls(photos);
      photos = [];
      fields = emptyFields();
      editingDraftId = null;
      await refreshStorage();
      announce(copy.stateQueued);
      await navigate('saved');
    } catch {
      storageWarning =
        'Device storage was denied or full. Keep this tab open and use "Send report" online instead.';
      announce(storageWarning);
    }
  }

  async function handleSendOutboxItem(id: string) {
    const item = await storage.getOutboxItem(id);
    if (!item) return;
    await navigate('receipt');
    await executeSend(item, true);
  }

  async function handleResumeRefusedItem(id: string) {
    const item = await storage.getOutboxItem(id);
    if (!item) return;
    const resumed = authorizeManualResume(item, new Date().toISOString());
    await storage.saveOutbox(resumed);
    await refreshStorage();
    await navigate('receipt');
    await executeSend(resumed, true);
  }

  async function handleCancelQueuedItem(item: OutboxRecord) {
    if (item.hasAttempted) return;
    const now = new Date().toISOString();
    const restored: DraftRecord = {
      id: `draft-${Date.now()}`,
      schemaVersion: 2,
      createdAt: item.createdAt,
      updatedAt: now,
      fields: {
        siteContext: item.frozenBody.site_context ?? '',
        claimedContractRef: item.frozenBody.claimed_contract_ref ?? '',
        dataset: item.frozenBody.source_reference?.dataset ?? '',
        projectKey: item.frozenBody.source_reference?.project ?? '',
        portal: item.frozenBody.source_reference?.portal ?? '',
        sourceVersion: item.frozenBody.source_reference?.source_version ?? '',
        resolvedReference: null,
        category: (item.frozenBody.category as DraftFormFields['category']) ?? '',
        description: item.frozenBody.description,
        observedDate: '',
        observedTime: '',
        suggestedPublicId: item.frozenBody.suggested_public_id ?? '',
      },
      evidenceIds: item.evidence.map((e) => e.clientEvidenceId),
    };
    await storage.cancelQueuedToDraft(item.id, restored);
    await refreshStorage();
    announce('Queued delivery cancelled. Your report returned to drafts.');
  }

  async function handleRetrySinglePhoto(clientEvidenceId: string) {
    if (!activeSubmission || !activeSubmission.receipt) return;
    const meta = activeSubmission.evidence.find((e) => e.clientEvidenceId === clientEvidenceId);
    if (!meta) return;

    let blob = inMemoryBlobs.get(clientEvidenceId);
    if (!blob && activeSubmissionInStorage) {
      const stored = await storage.getEvidenceBlob(clientEvidenceId);
      blob = stored?.blob;
    }
    if (!blob) return;

    const current = activeSubmission;
    const updated = await transferSinglePhoto({
      client: apiClient,
      receiptId: current.receipt!.receipt_id,
      token: current.frozenToken,
      meta,
      blob,
      onUpdate: (nextMeta) => {
        if (!activeSubmission) return;
        activeSubmission = {
          ...activeSubmission,
          evidence: activeSubmission.evidence.map((e) =>
            e.clientEvidenceId === nextMeta.clientEvidenceId ? nextMeta : e,
          ),
        };
      },
    });
    if (updated.transferState === 'received') {
      inMemoryBlobs.delete(clientEvidenceId);
      if (activeSubmissionInStorage) {
        await storage.deleteEvidenceBlob(clientEvidenceId).catch(() => {});
      }
      announce(copy.photoReceivedForReview);
    }
    if (activeSubmissionInStorage && activeSubmission) {
      await storage.saveOutbox(activeSubmission).catch(() => {});
      await refreshStorage();
    }
  }

  function handleDismissPhoto(clientEvidenceId: string) {
    if (!activeSubmission) return;
    inMemoryBlobs.delete(clientEvidenceId);
    activeSubmission = {
      ...activeSubmission,
      evidence: activeSubmission.evidence.filter((e) => e.clientEvidenceId !== clientEvidenceId),
    };
    if (activeSubmissionInStorage) {
      storage.deleteEvidenceBlob(clientEvidenceId).catch(() => {});
      storage.saveOutbox(activeSubmission).catch(() => {});
    }
  }

  async function handleClearSession(alsoDeleteSaved: boolean) {
    clearPhotoPreviewUrls(photos);
    photos = [];
    fields = emptyFields();
    editingDraftId = null;
    activeSubmission = null;
    activeSubmissionInStorage = false;
    inMemoryBlobs.clear();
    trackReceiptId = '';
    trackToken = '';

    if (alsoDeleteSaved) {
      await storage.clearAllLocalData().catch(() => {});
      await refreshStorage();
    }
    announce('Private session cleared from this tab.');
    await navigate('report');
  }
</script>

<a class="skip-link" href="#main-content">{copy.skipToContent}</a>

<div class="prototype-banner" role="note">
  {#if apiClient.isSimulated}
    {copy.prototypeBanner}
  {:else}
    Local B07 integration mode ({configuredApiBaseUrl ?? 'custom client'}) — fictional local backend only; live agency delivery remains disabled.
  {/if}
</div>

<header class="site-header">
  <div class="header-inner">
    <div class="header-top">
      <a
        href="#/report"
        class="brand"
        onclick={(e) => {
          e.preventDefault();
          navigate('report');
        }}
      >
        {copy.appName}
      </a>

      <div class="lang-switch" role="group" aria-label={copy.langLabel}>
        <button
          type="button"
          class="lang-btn"
          aria-pressed={lang === 'en'}
          onclick={() => {
            lang = 'en';
            updateDocumentTitle(route);
          }}
        >
          EN
        </button>
        <button
          type="button"
          class="lang-btn"
          aria-pressed={lang === 'fil'}
          onclick={() => {
            lang = 'fil';
            updateDocumentTitle(route);
          }}
        >
          FIL
        </button>
      </div>
    </div>

    <nav aria-label="Primary">
      <ul class="nav-list">
        <li>
          <a
            href="#/report"
            class="nav-link"
            aria-current={route === 'report' || route === 'review' ? 'page' : undefined}
            onclick={(e) => {
              e.preventDefault();
              navigate('report');
            }}
          >
            {copy.navReport}
          </a>
        </li>
        <li>
          <a
            href="#/saved"
            class="nav-link"
            aria-current={route === 'saved' ? 'page' : undefined}
            onclick={(e) => {
              e.preventDefault();
              refreshStorage();
              navigate('saved');
            }}
          >
            {copy.navSaved}
            {#if drafts.length + pendingCount > 0}
              <span class="count-pill" aria-label={`${drafts.length + pendingCount} saved items`}>
                {drafts.length + pendingCount}
              </span>
            {/if}
          </a>
        </li>
        <li>
          <a
            href="#/track"
            class="nav-link"
            aria-current={route === 'track' ? 'page' : undefined}
            onclick={(e) => {
              e.preventDefault();
              navigate('track');
            }}
          >
            {copy.navTrack}
          </a>
        </li>
        <li>
          <a
            href="#/cases"
            class="nav-link"
            aria-current={route === 'cases' || route === 'case_detail' || route === 'data' ? 'page' : undefined}
            onclick={(e) => {
              e.preventDefault();
              navigate('cases');
            }}
          >
            {copy.navPublicCases}
          </a>
        </li>
        <li>
          <a
            href="#/staff"
            class="nav-link"
            aria-current={route === 'staff' ? 'page' : undefined}
            onclick={(e) => {
              e.preventDefault();
              openStaffWorkspace();
            }}
          >
            Staff sign-in
          </a>
        </li>
      </ul>
    </nav>
  </div>
</header>

<div class="sr-only" aria-live="polite" aria-atomic="true">
  {announcement}
</div>

<main id="main-content" class="container">
  {#if !isOnline}
    <div class="notice notice-warn" role="status">
      <strong>Offline mode:</strong> You can draft reports locally. Sending, project lookup, tracking, and public case history require a connection.
    </div>
  {/if}

  {#if route === 'report' || route === 'review'}
    <ReportView
      {copy}
      client={apiClient}
      step={route === 'review' ? 'review' : 'form'}
      {fields}
      {photos}
      {partnerLink}
      {secureRandomAvailable}
      {storageWarning}
      {isOnline}
      onUpdateFields={(next) => (fields = next)}
      onUpdatePhotos={(next) => (photos = next)}
      onGoToReview={() => navigate('review')}
      onBackToForm={() => navigate('report')}
      onSaveDraft={handleSaveDraft}
      onSendInMemory={handleSendInMemory}
      onSaveAndQueue={handleSaveAndQueue}
      onAnnounce={announce}
    />
  {:else if route === 'saved'}
    <SavedView
      {copy}
      {lang}
      {drafts}
      {outbox}
      {abandonedDraftIds}
      {storageWarning}
      {isOnline}
      onEditDraft={(d) => {
        fields = structuredClone($state.snapshot(d.fields));
        editingDraftId = d.id;
        navigate('report');
      }}
      onDeleteDraft={async (id) => {
        await storage.deleteDraft(id);
        await refreshStorage();
        announce('Draft deleted from this device.');
      }}
      onSendOutboxItem={handleSendOutboxItem}
      onResumeRefusedItem={handleResumeRefusedItem}
      onCancelQueuedItem={handleCancelQueuedItem}
      onOpenReceipt={(item) => {
        activeSubmission = item;
        activeSubmissionInStorage = true;
        navigate('receipt');
      }}
      onDeleteOutboxItem={async (id) => {
        await storage.deleteOutboxItem(id);
        if (activeSubmission?.id === id) {
          activeSubmission = null;
        }
        await refreshStorage();
        announce('Item deleted from this device.');
      }}
      onClearAllLocal={async () => {
        await storage.clearAllLocalData();
        activeSubmission = null;
        await refreshStorage();
        announce('All local data cleared from this device.');
      }}
    />
  {:else if route === 'receipt'}
    <ReceiptView
      {copy}
      {lang}
      activeItem={activeSubmission}
      {isOnline}
      onCheckReceipt={async () => {
        if (!activeSubmission) return;
        await executeSend(activeSubmission, activeSubmissionInStorage);
      }}
      onResumeRefused={async () => {
        if (!activeSubmission) return;
        const resumed = authorizeManualResume(activeSubmission, new Date().toISOString());
        if (activeSubmissionInStorage) {
          await storage.saveOutbox(resumed);
          await refreshStorage();
        }
        await executeSend(resumed, activeSubmissionInStorage);
      }}
      onRetryPhoto={handleRetrySinglePhoto}
      onDismissPhoto={handleDismissPhoto}
      onTrackThisReport={(receiptId, token) => {
        trackReceiptId = receiptId;
        trackToken = token;
        navigate('track');
      }}
      onClearSession={handleClearSession}
      onAnnounce={announce}
    />
  {:else if route === 'track'}
    <TrackView
      {copy}
      {lang}
      client={apiClient}
      initialReceiptId={trackReceiptId}
      initialToken={trackToken}
      onOpenPublicCase={(publicId) => {
        selectedPublicId = publicId;
        navigate('case_detail');
      }}
      onClearSession={handleClearSession}
      onAnnounce={announce}
    />
  {:else if route === 'staff'}
    {#if staffLoadError}
      <h1 tabindex="-1">Staff sign-in</h1>
      <p class="notice notice-danger" role="alert">{staffLoadError}</p>
    {:else if !staffModule}
      <h1 tabindex="-1">Loading staff workspace…</h1>
    {:else}
      <staffModule.StaffWorkspace
        staffBackend={staffModule.staffBackend}
        {lang}
        {isOnline}
        onOpenPublicCase={(publicId) => {
          selectedPublicId = publicId;
          navigate('case_detail');
        }}
        onAnnounce={announce}
      />
    {/if}
  {:else}
    <PublicCasesView
      {copy}
      {lang}
      client={apiClient}
      mode={route === 'data' ? 'data' : route === 'case_detail' ? 'detail' : 'list'}
      {selectedPublicId}
      onSelectCase={(publicId) => {
        selectedPublicId = publicId;
        navigate('case_detail');
      }}
      onBackToList={() => navigate('cases')}
      onOpenData={() => navigate('data')}
      onAnnounce={announce}
    />
  {/if}

  {#if resolvedSimulator}
    <TestHarnessDrawer
      simulator={resolvedSimulator}
      {reportCount}
      {outboundCount}
      storageDenied={storageDeniedSim}
      randomnessDisabled={randomnessDisabledSim}
      lastReceiptId={activeSubmission?.receipt?.receipt_id ?? null}
      onSyncFaults={() => (simTick += 1)}
      onToggleStorageDenied={(val) => {
        storageDeniedSim = val;
        setSimulateStorageDenied(val);
        refreshStorage();
      }}
      onToggleRandomnessDisabled={(val) => {
        randomnessDisabledSim = val;
        setSimulateDisabledRandomness(val);
      }}
      onResetSimulator={() => {
        resolvedSimulator.resetReports();
        simTick += 1;
      }}
    />
  {/if}
</main>
