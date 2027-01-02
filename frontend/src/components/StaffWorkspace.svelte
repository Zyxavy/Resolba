<script lang="ts">
  import { generateOperationKey } from '../lib/crypto';
  import {
    FICTIONAL_ORGS,
    FICTIONAL_STAFF_ACCOUNTS,
    SimulatedStaffBackend,
  } from '../lib/staff-simulator';
  import type {
    AgencyCase,
    CaseItem,
    MembershipRecord,
    ReportItem,
    ReviewAction,
    StaffCase,
    StaffReport,
    StaffRole,
    StaffSession,
  } from '../lib/staff-types';
  import { formatPhilippineTime } from '../lib/time';
  import type { Disposition, Language } from '../lib/types';

  interface Props {
    staffBackend: SimulatedStaffBackend;
    lang: Language;
    isOnline: boolean;
    onOpenPublicCase: (publicId: string) => void;
    onAnnounce: (msg: string) => void;
  }

  let { staffBackend, lang, isOnline, onOpenPublicCase, onAnnounce }: Props = $props();

  type StaffTab = 'reports' | 'cases' | 'assigned' | 'verification' | 'publication' | 'access';

  // Strictly in-memory staff session — NEVER written to localStorage or IndexedDB (security.md)
  let session = $state<StaffSession | null>(null);
  let activeTab = $state<StaffTab>('reports');
  let lastRefreshedAt = $state<string | null>(null);
  let statusNotice = $state<string | null>(null);
  let errorNotice = $state<string | null>(null);
  let staleConflict = $state<string | null>(null);
  let busy = $state(false);

  // Queue & detail state (cleared completely on sign-out or session revocation)
  let reports = $state<ReportItem[]>([]);
  let selectedReport = $state<StaffReport | null>(null);
  let cases = $state<CaseItem[]>([]);
  let selectedStaffCase = $state<StaffCase | null>(null);
  let selectedAgencyCase = $state<AgencyCase | null>(null);
  let memberships = $state<MembershipRecord[]>([]);

  // Form inputs (in-memory only)
  let reviewAction = $state<ReviewAction>('create_case');
  let reviewReason = $state('');
  let reviewSafeMessage = $state('');
  let reviewTargetCaseId = $state('');

  let assignOrgId = $state<string>(FICTIONAL_ORGS.deoSouth.id);
  let assignReason = $state('');
  let splitSelectedIds = $state<string[]>([]);
  let splitReason = $state('');

  let agencyUpdateType = $state<'agency_reply' | 'progress_update'>('progress_update');
  let agencyUpdateSummary = $state('');
  let agencyActionReason = $state('');
  let closeDisposition = $state<Exclude<Disposition, null>>('fixed');
  let closeEvidenceUnavailable = $state('');
  let closeRetainedCaseId = $state('');

  let review = $state<ReturnType<SimulatedStaffBackend['reviewContext']>>(null);
  let observationIds = $state<string[]>([]);
  let verifyOutcome = $state<'confirmed' | 'disputed' | 'inconclusive' | 'not_available'>(
    'confirmed',
  );
  let verifyRationale = $state('');

  // Publisher preview starts with EMPTY summary (staff-screens.md#publish-or-withdraw)
  let pubSummary = $state('');
  let withdrawReasonCode = $state('privacy_review');
  let withdrawInstructions = $state('');

  let grantUserId = $state<string>(FICTIONAL_STAFF_ACCOUNTS[4].userId);
  let grantRole = $state<StaffRole>('publisher');
  let grantReason = $state('');
  let decisionReason = $state('');

  $effect(() => {
    staffBackend.offline = !isOnline;
  });

  function clearPrivateViews() {
    reports = [];
    selectedReport = null;
    cases = [];
    selectedStaffCase = null;
    selectedAgencyCase = null;
    memberships = [];
    reviewReason = '';
    reviewSafeMessage = '';
    agencyUpdateSummary = '';
    agencyActionReason = '';
    closeEvidenceUnavailable = '';
    verifyRationale = '';
    pubSummary = '';
    withdrawInstructions = '';
    staleConflict = null;
  }

  function handleSessionError(status: number, message?: string) {
    if (status === 401) {
      session = null;
      clearPrivateViews();
      errorNotice =
        message ?? 'Your staff session expired or was revoked. Private views were cleared.';
      onAnnounce('Staff session ended and private data cleared.');
      return true;
    }
    if (status === 409) {
      staleConflict =
        message ?? 'Someone changed this case. Review the latest version before saving.';
      return true;
    }
    errorNotice = message ?? 'The requested staff action could not be completed.';
    return false;
  }

  function allowedTabsForRole(role: StaffRole): StaffTab[] {
    switch (role) {
      case 'reviewer':
        return ['reports', 'cases'];
      case 'agency':
        return ['assigned'];
      case 'verifier':
        return ['verification'];
      case 'publisher':
        return ['publication'];
      case 'administrator':
        return ['access'];
    }
  }

  async function refreshCurrentTab() {
    if (!session) return;
    errorNotice = null;
    staleConflict = null;

    if (activeTab === 'reports') {
      const res = await staffBackend.listReports(session);
      if (!res.ok || !res.data) {
        handleSessionError(res.status, res.error?.message);
        return;
      }
      reports = res.data.items;
    } else if (
      activeTab === 'cases' ||
      activeTab === 'assigned' ||
      activeTab === 'verification' ||
      activeTab === 'publication'
    ) {
      const res = await staffBackend.listStaffCases(session);
      if (!res.ok || !res.data) {
        handleSessionError(res.status, res.error?.message);
        return;
      }
      cases = res.data.items;
    } else if (activeTab === 'access') {
      const res = await staffBackend.listMemberships(session);
      if (!res.ok || !res.data) {
        handleSessionError(res.status, res.error?.message);
        return;
      }
      memberships = res.data.items;
    }
    lastRefreshedAt = new Date().toISOString();
  }

  async function signIn(userId: string) {
    clearPrivateViews();
    errorNotice = null;
    statusNotice = null;
    const next = staffBackend.signInAsFictionalPersona(userId);
    if (!next) {
      errorNotice = 'This fictional account has been revoked and cannot sign in.';
      return;
    }
    session = next;
    activeTab = allowedTabsForRole(next.role)[0];
    await refreshCurrentTab();
    onAnnounce(`Signed in as ${next.displayName} (${next.role}).`);
  }

  function signOut() {
    if (session) {
      staffBackend.revokeSession(session.sessionId);
    }
    session = null;
    clearPrivateViews();
    statusNotice = 'Signed out. Staff session and private views were cleared from memory.';
    errorNotice = null;
    onAnnounce(statusNotice);
  }

  async function openReport(reportId: string) {
    if (!session) return;
    errorNotice = null;
    staleConflict = null;
    const res = await staffBackend.getStaffReport(session, reportId);
    if (!res.ok || !res.data) {
      handleSessionError(res.status, res.error?.message);
      return;
    }
    selectedReport = res.data;
    reviewTargetCaseId = res.data.suggestions[0]?.case_id ?? '';
  }

  async function submitReview(event: Event) {
    event.preventDefault();
    if (!session || !selectedReport || busy || !isOnline) return;
    busy = true;
    errorNotice = null;
    statusNotice = null;
    staleConflict = null;
    try {
      const targetSuggestion = selectedReport.suggestions.find(
        (s) => s.case_id === reviewTargetCaseId,
      );
      const res = await staffBackend.reviewReport(
        session,
        selectedReport.item.report_id,
        generateOperationKey(),
        {
          expected_version: selectedReport.item.version,
          action: reviewAction,
          reason: reviewReason,
          ...(reviewAction === 'link' && targetSuggestion
            ? { target: { case_id: targetSuggestion.case_id, version: targetSuggestion.version } }
            : {}),
          ...(reviewAction === 'request_information' ||
          reviewAction === 'reject' ||
          reviewAction === 'refer'
            ? { message: reviewSafeMessage }
            : {}),
        },
      );
      if (!res.ok || !res.data) {
        handleSessionError(res.status, res.error?.message);
        return;
      }
      statusNotice = `Report updated to "${res.data.triage_state}" (v${res.data.version}).`;
      reviewReason = '';
      reviewSafeMessage = '';
      await refreshCurrentTab();
      await openReport(selectedReport.item.report_id);
      onAnnounce(statusNotice);
    } finally {
      busy = false;
    }
  }

  async function openCase(caseId: string) {
    if (!session) return;
    errorNotice = null;
    staleConflict = null;
    selectedStaffCase = null;
    selectedAgencyCase = null;

    if (session.role === 'agency') {
      const res = await staffBackend.getAgencyCase(session, caseId);
      if (!res.ok || !res.data) {
        handleSessionError(res.status, res.error?.message);
        return;
      }
      selectedAgencyCase = res.data;
    } else {
      const res = await staffBackend.getStaffCase(session, caseId);
      if (!res.ok || !res.data) {
        handleSessionError(res.status, res.error?.message);
        return;
      }
      selectedStaffCase = res.data;
      review = staffBackend.reviewContext(session, caseId);
      observationIds = [];
      verifyRationale = '';
      verifyOutcome = 'confirmed';
      splitSelectedIds = [];
      // Publisher preview MUST start empty (staff-screens.md#publish-or-withdraw)
      if (session.role === 'publisher') {
        pubSummary = '';
      }
    }
  }

  async function handleAssignOffice(event: Event) {
    event.preventDefault();
    if (!session || !selectedStaffCase || busy || !isOnline) return;
    busy = true;
    errorNotice = null;
    statusNotice = null;
    staleConflict = null;
    try {
      const res = await staffBackend.assignOffice(
        session,
        selectedStaffCase.item.case_id,
        generateOperationKey(),
        {
          expected_version: selectedStaffCase.item.version,
          organization_id: assignOrgId,
          routing_policy_id: '00000000-0000-4000-8000-000000009001',
          reason: assignReason,
        },
      );
      if (!res.ok || !res.data) {
        handleSessionError(res.status, res.error?.message);
        return;
      }
      statusNotice = `Office assignment saved (v${res.data.version}). Prior office immediately lost write scope.`;
      assignReason = '';
      await refreshCurrentTab();
      await openCase(selectedStaffCase.item.case_id);
      onAnnounce(statusNotice);
    } finally {
      busy = false;
    }
  }

  async function handleSplitCase(event: Event) {
    event.preventDefault();
    if (!session || !selectedStaffCase || busy || !isOnline) return;
    busy = true;
    errorNotice = null;
    statusNotice = null;
    try {
      const res = await staffBackend.changeGrouping(
        session,
        selectedStaffCase.item.case_id,
        generateOperationKey(),
        {
          expected_version: selectedStaffCase.item.version,
          action: 'split',
          reason: splitReason,
          report_ids: splitSelectedIds,
        },
      );
      if (!res.ok || !res.data) {
        handleSessionError(res.status, res.error?.message);
        return;
      }
      statusNotice = `Split ${splitSelectedIds.length} report(s) into new case ${res.data.destination.case_id.slice(0, 8)} while preserving receipts.`;
      splitReason = '';
      splitSelectedIds = [];
      await refreshCurrentTab();
      await openCase(selectedStaffCase.item.case_id);
    } finally {
      busy = false;
    }
  }

  async function handleAgencyTransition(
    nextState: 'acknowledged' | 'in_progress' | 'agency_closed',
  ) {
    if (!session || !selectedAgencyCase || busy || !isOnline) return;
    busy = true;
    errorNotice = null;
    statusNotice = null;
    staleConflict = null;
    try {
      const retained = cases.find((c) => c.case_id === closeRetainedCaseId);
      const res = await staffBackend.transitionCase(
        session,
        selectedAgencyCase.item.case_id,
        generateOperationKey(),
        {
          expected_version: selectedAgencyCase.item.version,
          next_state: nextState,
          reason: agencyActionReason,
          ...(nextState === 'agency_closed'
            ? {
                disposition: closeDisposition,
                evidence_unavailable_reason: closeEvidenceUnavailable,
                ...(closeDisposition === 'duplicate' && retained
                  ? { retained_case: { case_id: retained.case_id, version: retained.version } }
                  : {}),
              }
            : {}),
        },
      );
      if (!res.ok || !res.data) {
        handleSessionError(res.status, res.error?.message);
        return;
      }
      statusNotice = `Case moved to "${res.data.processing_state}" (v${res.data.version}).`;
      agencyActionReason = '';
      closeEvidenceUnavailable = '';
      await refreshCurrentTab();
      await openCase(selectedAgencyCase.item.case_id);
      onAnnounce(statusNotice);
    } finally {
      busy = false;
    }
  }

  async function handleAgencyUpdate(event: Event) {
    event.preventDefault();
    if (!session || !selectedAgencyCase || busy || !isOnline) return;
    busy = true;
    errorNotice = null;
    statusNotice = null;
    staleConflict = null;
    try {
      const res = await staffBackend.recordCaseUpdate(
        session,
        selectedAgencyCase.item.case_id,
        generateOperationKey(),
        {
          expected_version: selectedAgencyCase.item.version,
          type: agencyUpdateType,
          occurred_at: new Date().toISOString(),
          summary: agencyUpdateSummary,
        },
      );
      if (!res.ok || !res.data) {
        handleSessionError(res.status, res.error?.message);
        return;
      }
      statusNotice = `Office update recorded (v${res.data.version}); case state stayed "${res.data.processing_state}".`;
      agencyUpdateSummary = '';
      await refreshCurrentTab();
      await openCase(selectedAgencyCase.item.case_id);
    } finally {
      busy = false;
    }
  }

  async function handleAssessResolution(event: Event) {
    event.preventDefault();
    if (!session || !selectedStaffCase?.cycle_id || !review || busy || !isOnline) return;
    busy = true;
    errorNotice = null;
    statusNotice = null;
    staleConflict = null;
    try {
      const res = await staffBackend.assessResolution(
        session,
        selectedStaffCase.item.case_id,
        generateOperationKey(),
        {
          cycle_id: selectedStaffCase.cycle_id,
          follow_up_ids: [...observationIds],
          expected_version: selectedStaffCase.item.version,
          outcome: verifyOutcome,
          rationale: verifyRationale,
          evidence_ids: [],
        },
      );
      if (!res.ok || !res.data) {
        handleSessionError(res.status, res.error?.message);
        return;
      }
      statusNotice =
        verifyOutcome === 'disputed'
          ? `Dispute accepted; case reopened to "in_progress" (v${res.data.version}).`
          : `Independent assessment recorded (${verifyOutcome}, v${res.data.version}).`;
      verifyRationale = '';
      await refreshCurrentTab();
      await openCase(selectedStaffCase.item.case_id);
      onAnnounce(statusNotice);
    } finally {
      busy = false;
    }
  }

  async function handlePublish(event: Event) {
    event.preventDefault();
    if (!session || !selectedStaffCase || busy || !isOnline) return;
    busy = true;
    errorNotice = null;
    statusNotice = null;
    staleConflict = null;
    try {
      const res = await staffBackend.publishCase(
        session,
        selectedStaffCase.item.case_id,
        generateOperationKey(),
        {
          expected_version: selectedStaffCase.item.version,
          expected_publication_version: selectedStaffCase.publication_version,
          projection: {
            public_id: selectedStaffCase.public_id,
            summary: pubSummary.trim(),
            source_reference: selectedStaffCase.source_reference
              ? $state.snapshot(selectedStaffCase.source_reference)
              : undefined,
            responsible_organization:
              selectedStaffCase.item.organization_id === FICTIONAL_ORGS.deoNorth.id
                ? FICTIONAL_ORGS.deoNorth.name
                : selectedStaffCase.item.organization_id === FICTIONAL_ORGS.deoSouth.id
                  ? FICTIONAL_ORGS.deoSouth.name
                  : null,
            processing_state: selectedStaffCase.item.processing_state,
            disposition: selectedStaffCase.disposition ?? null,
            verification_state: selectedStaffCase.verification_state,
            overdue: null,
            publication_version: selectedStaffCase.publication_version + 1,
            events: [
              {
                type: 'publication',
                recorded_at: new Date().toISOString(),
                summary: `Published reviewed edition v${selectedStaffCase.publication_version + 1}.`,
              },
            ],
          },
          media_approvals: [],
        },
      );
      if (!res.ok || !res.data) {
        handleSessionError(res.status, res.error?.message);
        return;
      }
      statusNotice = `Published ${res.data.public_id} at publication v${res.data.publication_version}.`;
      pubSummary = '';
      await refreshCurrentTab();
      await openCase(selectedStaffCase.item.case_id);
      onAnnounce(statusNotice);
    } finally {
      busy = false;
    }
  }

  async function handleWithdraw(event: Event) {
    event.preventDefault();
    if (!session || !selectedStaffCase || busy || !isOnline) return;
    busy = true;
    errorNotice = null;
    statusNotice = null;
    try {
      const res = await staffBackend.withdrawCase(
        session,
        selectedStaffCase.item.case_id,
        generateOperationKey(),
        {
          expected_version: selectedStaffCase.item.version,
          publication_version: selectedStaffCase.publication_version,
          reason_code: withdrawReasonCode,
          correction_instructions: withdrawInstructions,
        },
      );
      if (!res.ok || !res.data) {
        handleSessionError(res.status, res.error?.message);
        return;
      }
      statusNotice = `Withdrew ${res.data.public_id}. Check public page, media, and both export formats immediately.`;
      withdrawInstructions = '';
      await refreshCurrentTab();
      await openCase(selectedStaffCase.item.case_id);
      onAnnounce(statusNotice);
    } finally {
      busy = false;
    }
  }

  async function handleRequestMembership(event: Event) {
    event.preventDefault();
    if (!session || busy || !isOnline) return;
    busy = true;
    errorNotice = null;
    statusNotice = null;
    try {
      const res = await staffBackend.requestMembership(session, generateOperationKey(), {
        user_id: grantUserId,
        org_id: FICTIONAL_ORGS.publisher.id,
        role: grantRole,
        expires_at: '2027-04-01T00:00:00Z',
        reason: grantReason,
      });
      if (!res.ok || !res.data) {
        handleSessionError(res.status, res.error?.message);
        return;
      }
      statusNotice =
        res.data.state === 'pending'
          ? 'Publisher grant requested (pending approval by a second authorized reviewer).'
          : `Role grant activated (${res.data.grant.role}).`;
      grantReason = '';
      await refreshCurrentTab();
    } finally {
      busy = false;
    }
  }

  async function handleMembershipDecision(rec: MembershipRecord, action: 'approve' | 'revoke') {
    if (!session || busy || !isOnline) return;
    busy = true;
    errorNotice = null;
    statusNotice = null;
    try {
      const res = await staffBackend.decideMembership(
        session,
        rec.membership_id,
        generateOperationKey(),
        {
          expected_version: rec.version,
          action,
          reason: decisionReason.trim() || `${action} during fictional review`,
        },
      );
      if (!res.ok || !res.data) {
        handleSessionError(res.status, res.error?.message);
        return;
      }
      statusNotice =
        action === 'revoke'
          ? 'Membership revoked immediately across active views and subsequent actions.'
          : 'Publisher grant approved by independent reviewer.';
      decisionReason = '';
      await refreshCurrentTab();
    } finally {
      busy = false;
    }
  }

  function orgLabel(orgId?: string): string {
    const match = Object.values(FICTIONAL_ORGS).find((o) => o.id === orgId);
    return match ? match.name : (orgId ?? 'Unassigned');
  }
</script>

<section aria-labelledby="staff-h1">
  <h1 id="staff-h1" tabindex="-1">Staff workspace (B09 / B11 / B13 prototype)</h1>

  {#if !session}
    <div class="notice notice-info">
      <p>
        <strong>Online-only staff workspace (fictional test accounts):</strong> Staff credentials
        stay strictly in memory and are never written to IndexedDB, localStorage, URLs, or service
        worker caches.
      </p>
      <p class="help-text" style="margin-bottom: 0;">
        Choose a fictional role below to verify access boundaries (C06–C13, C23, C39).
      </p>
    </div>

    {#if errorNotice}
      <div class="notice notice-danger" role="alert">{errorNotice}</div>
    {/if}
    {#if statusNotice}
      <div class="notice notice-ok" role="status">{statusNotice}</div>
    {/if}

    <div class="card">
      <h2>Sign in with a fictional test role</h2>
      <div class="actions" style="flex-direction: column; align-items: stretch;">
        {#each FICTIONAL_STAFF_ACCOUNTS as acct (acct.userId)}
          <button
            type="button"
            class="btn btn-secondary"
            style="justify-content: flex-start;"
            disabled={!isOnline}
            onclick={() => signIn(acct.userId)}
          >
            {acct.displayName} — {acct.orgName} ({acct.role})
          </button>
        {/each}
      </div>
    </div>
  {:else}
    <div class="card">
      <div class="row-inline" style="justify-content: space-between;">
        <div>
          <strong>{session.displayName}</strong>
          <div class="help-text" style="margin: 0;">
            Office: {session.orgName} · Role: <span class="badge badge-info">{session.role}</span>
            {#if session.mfaVerified}
              · <span class="badge badge-ok">MFA verified</span>
            {/if}
          </div>
        </div>
        <button type="button" class="btn btn-danger" onclick={signOut}>
          Sign out (clear memory)
        </button>
      </div>

      <div class="actions" style="margin-top: 0.75rem;">
        {#each allowedTabsForRole(session.role) as tab (tab)}
          <button
            type="button"
            class={activeTab === tab ? 'btn btn-primary' : 'btn btn-secondary'}
            onclick={async () => {
              activeTab = tab;
              selectedReport = null;
              selectedStaffCase = null;
              selectedAgencyCase = null;
              await refreshCurrentTab();
            }}
          >
            {tab === 'reports'
              ? 'Reports'
              : tab === 'cases'
                ? 'Cases'
                : tab === 'assigned'
                  ? 'Assigned cases'
                  : tab === 'verification'
                    ? 'Repair review'
                    : tab === 'publication'
                      ? 'Publication'
                      : 'Access'}
          </button>
        {/each}
        <button type="button" class="btn btn-secondary" onclick={refreshCurrentTab}>Refresh</button>
        <button
          type="button"
          class="btn btn-secondary"
          onclick={() => {
            staffBackend.revokeSession(session!.sessionId);
            refreshCurrentTab();
          }}
        >
          Simulate revoked session (C23)
        </button>
      </div>

      {#if lastRefreshedAt}
        <p class="help-text" style="margin-top: 0.5rem; margin-bottom: 0;">
          Last refreshed: {formatPhilippineTime(lastRefreshedAt, lang)}
        </p>
      {/if}
    </div>

    {#if !isOnline}
      <div class="notice notice-danger" role="alert">
        Lost connection: staff writes are paused and never queued offline. Check the session and
        versions again before resuming.
      </div>
    {/if}

    {#if staleConflict}
      <div class="notice notice-warn" role="alert">
        <p><strong>{staleConflict}</strong></p>
        <button
          type="button"
          class="btn btn-secondary"
          onclick={async () => {
            staleConflict = null;
            await refreshCurrentTab();
            if (selectedAgencyCase) await openCase(selectedAgencyCase.item.case_id);
            if (selectedStaffCase) await openCase(selectedStaffCase.item.case_id);
            if (selectedReport) await openReport(selectedReport.item.report_id);
          }}
        >
          Reload latest version
        </button>
      </div>
    {/if}

    {#if errorNotice}
      <div class="notice notice-danger" role="alert">{errorNotice}</div>
    {/if}
    {#if statusNotice}
      <div class="notice notice-ok" role="status">{statusNotice}</div>
    {/if}

    {#if activeTab === 'reports'}
      <h2>Reports queue ({reports.length})</h2>
      <p class="help-text">
        Queue rows omit descriptions, file previews, and contact info. A flag asks for review and
        never decides truth.
      </p>
      {#if reports.length === 0}
        <p>No reports in this queue.</p>
      {:else}
        {#each reports as rep (rep.report_id)}
          <article class="card">
            <div class="row-inline" style="justify-content: space-between;">
              <strong>{rep.category}</strong>
              <span class="badge">{rep.triage_state} (v{rep.version})</span>
            </div>
            <p class="help-text">
              Received: {formatPhilippineTime(rep.received_at, lang)}
              {#if rep.flags.length > 0}
                · Flags: {rep.flags.join(', ')}
              {/if}
            </p>
            <button
              type="button"
              class="btn btn-secondary"
              onclick={() => openReport(rep.report_id)}
            >
              Inspect report
            </button>
          </article>
        {/each}
      {/if}

      {#if selectedReport}
        <div class="card">
          <h3>Report detail (v{selectedReport.item.version})</h3>
          <dl class="dl-summary">
            <dt>Description</dt>
            <dd>{selectedReport.description}</dd>
            <dt>Site context</dt>
            <dd>{selectedReport.site_context ?? 'Not provided'}</dd>
            <dt>Submitted project reference</dt>
            <dd class="mono">
              {#if selectedReport.submitted_reference}
                {selectedReport.submitted_reference.dataset}/{
                  selectedReport.submitted_reference.project
                }
                (edition: {selectedReport.submitted_reference.source_version ?? 'unknown'}) —
                Project match pending
              {:else}
                Project match pending (unmatched site-only report)
              {/if}
            </dd>
          </dl>

          {#if selectedReport.suggestions.length > 0}
            <h4>Suggested case matches (review required)</h4>
            {#each selectedReport.suggestions as sug (sug.case_id)}
              <div class="notice notice-info">
                <p>
                  <strong>Case {sug.case_id.slice(0, 8)} (v{sug.version}):</strong>
                  {sug.reason}
                </p>
                {#if sug.conflicting_details}
                  <p style="margin-bottom: 0;">
                    <strong>Conflict:</strong>
                    {sug.conflicting_details}
                  </p>
                {/if}
              </div>
            {/each}
          {/if}

          <form onsubmit={submitReview}>
            <div class="field">
              <label for="rev-action">Review action</label>
              <select id="rev-action" bind:value={reviewAction}>
                <option value="create_case">Create case</option>
                <option value="link">Link to case</option>
                <option value="unlink">Remove link</option>
                <option value="request_information">Request information</option>
                <option value="restrict">Restrict</option>
                <option value="refer">Refer</option>
                <option value="reject">Reject</option>
              </select>
            </div>
            {#if reviewAction === 'link' && selectedReport.suggestions.length > 0}
              <div class="field">
                <label for="rev-target">Target suggested case</label>
                <select id="rev-target" bind:value={reviewTargetCaseId}>
                  {#each selectedReport.suggestions as s (s.case_id)}
                    <option value={s.case_id}>{s.case_id.slice(0, 8)} (v{s.version})</option>
                  {/each}
                </select>
              </div>
            {/if}
            <div class="field">
              <label for="rev-reason">Internal review reason (required)</label>
              <input id="rev-reason" type="text" bind:value={reviewReason} />
            </div>
            {#if
              reviewAction === 'request_information' ||
              reviewAction === 'reject' ||
              reviewAction === 'refer'
            }
              <div class="field">
                <label for="rev-msg">Resident-visible safe explanation (required)</label>
                <textarea id="rev-msg" rows="2" bind:value={reviewSafeMessage}></textarea>
              </div>
            {/if}
            <button type="submit" class="btn btn-primary" disabled={!isOnline || busy}>
              Save review decision
            </button>
          </form>
        </div>
      {/if}
    {:else if activeTab === 'cases'}
      <h2>Cases ({cases.length})</h2>
      {#each cases as c (c.case_id)}
        <article class="card">
          <div class="row-inline" style="justify-content: space-between;">
            <strong class="mono">{c.case_id.slice(0, 8)}</strong>
            <span class="badge">{c.processing_state} (v{c.version})</span>
          </div>
          <p class="help-text">Office: {orgLabel(c.organization_id)}</p>
          <button type="button" class="btn btn-secondary" onclick={() => openCase(c.case_id)}>
            Open case
          </button>
        </article>
      {/each}

      {#if selectedStaffCase}
        <div class="card">
          <h3>Case {selectedStaffCase.public_id} (v{selectedStaffCase.item.version})</h3>
          <p>
            <strong>Site:</strong>
            {selectedStaffCase.approved_site}<br />
            <strong>Office:</strong>
            {orgLabel(selectedStaffCase.item.organization_id)}<br />
            <strong>Linked reports:</strong>
            {selectedStaffCase.report_ids.length}
          </p>

          <form onsubmit={handleAssignOffice} style="margin-top: 1rem;">
            <h4>Assign / reassign office</h4>
            <p class="help-text">
              Reassignment immediately revokes write access for
              {orgLabel(selectedStaffCase.item.organization_id)} and moves the case to
              ready_to_route.
            </p>
            <div class="field">
              <label for="assign-org">Responsible district office</label>
              <select id="assign-org" bind:value={assignOrgId}>
                <option value={FICTIONAL_ORGS.deoNorth.id}>{FICTIONAL_ORGS.deoNorth.name}</option>
                <option value={FICTIONAL_ORGS.deoSouth.id}>{FICTIONAL_ORGS.deoSouth.name}</option>
              </select>
            </div>
            <div class="field">
              <label for="assign-reason">Routing reason (required)</label>
              <input id="assign-reason" type="text" bind:value={assignReason} />
            </div>
            <button type="submit" class="btn btn-primary" disabled={!isOnline || busy}>
              Confirm office assignment
            </button>
          </form>

          {#if selectedStaffCase.report_ids.length > 0}
            <form onsubmit={handleSplitCase} style="margin-top: 1.25rem;">
              <h4>Split linked reports into a new case</h4>
              {#each selectedStaffCase.report_ids as rId (rId)}
                <div class="checkbox-row">
                  <input
                    id={`split-${rId}`}
                    type="checkbox"
                    checked={splitSelectedIds.includes(rId)}
                    onchange={(e) => {
                      if (e.currentTarget.checked) splitSelectedIds = [...splitSelectedIds, rId];
                      else splitSelectedIds = splitSelectedIds.filter((id) => id !== rId);
                    }}
                  />
                  <label for={`split-${rId}`} class="mono">{rId}</label>
                </div>
              {/each}
              <p class="help-text">
                Remaining in current case after split:
                {selectedStaffCase.report_ids.length - splitSelectedIds.length}
              </p>
              <div class="field">
                <label for="split-reason">Split reason (required)</label>
                <input id="split-reason" type="text" bind:value={splitReason} />
              </div>
              <button
                type="submit"
                class="btn btn-secondary"
                disabled={!isOnline || busy || splitSelectedIds.length === 0}
              >
                Split selected reports into new case
              </button>
            </form>
          {/if}
        </div>
      {/if}
    {:else if activeTab === 'assigned'}
      <h2>Assigned cases for {session.orgName} ({cases.length})</h2>
      {#if cases.length === 0}
        <p>No cases assigned to your office.</p>
      {:else}
        {#each cases as c (c.case_id)}
          <article class="card">
            <div class="row-inline" style="justify-content: space-between;">
              <strong class="mono">{c.case_id.slice(0, 8)}</strong>
              <span class="badge">{c.processing_state} (v{c.version})</span>
            </div>
            <button type="button" class="btn btn-secondary" onclick={() => openCase(c.case_id)}>
              Open approved referral
            </button>
          </article>
        {/each}
      {/if}

      {#if selectedAgencyCase}
        <div class="card">
          <div class="row-inline" style="justify-content: space-between;">
            <h3>Approved referral (v{selectedAgencyCase.item.version})</h3>
            <button
              type="button"
              class="btn btn-secondary"
              onclick={() => {
                staffBackend.bumpCaseVersionForConflictTest(selectedAgencyCase!.item.case_id);
                statusNotice =
                  'Simulated concurrent editor incremented the server case version — next save will trigger 409 stale_version.';
              }}
            >
              Simulate concurrent edit (+1 version)
            </button>
          </div>
          <dl class="dl-summary">
            <dt>Approved site</dt>
            <dd>{selectedAgencyCase.approved_site}</dd>
            <dt>Instructions</dt>
            <dd>{selectedAgencyCase.instructions}</dd>
            <dt>Approved description</dt>
            <dd>{selectedAgencyCase.approved_description}</dd>
            <dt>Current office status / Independent check</dt>
            <dd>
              <span class="badge badge-info">{selectedAgencyCase.item.processing_state}</span>
              · <span class="badge">{selectedAgencyCase.verification_state}</span>
            </dd>
          </dl>

          <div class="field" style="margin-top: 1rem;">
            <label for="agency-reason">Reason for state change</label>
            <input id="agency-reason" type="text" bind:value={agencyActionReason} />
          </div>

          <div class="actions">
            {#if selectedAgencyCase.allowed_actions.includes('acknowledge')}
              <button
                type="button"
                class="btn btn-primary"
                disabled={!isOnline || busy}
                onclick={() => handleAgencyTransition('acknowledged')}
              >
                Acknowledge case
              </button>
            {/if}
            {#if selectedAgencyCase.allowed_actions.includes('start_work')}
              <button
                type="button"
                class="btn btn-primary"
                disabled={!isOnline || busy}
                onclick={() => handleAgencyTransition('in_progress')}
              >
                Start work
              </button>
            {/if}
            {#if selectedAgencyCase.allowed_actions.includes('reopen')}
              <button
                type="button"
                class="btn btn-secondary"
                disabled={!isOnline || busy}
                onclick={() => handleAgencyTransition('in_progress')}
              >
                Reopen case
              </button>
            {/if}
          </div>

          {#if selectedAgencyCase.allowed_actions.includes('close')}
            <fieldset style="margin-top: 1rem;">
              <legend>Close case</legend>
              <div class="field">
                <label for="close-disp">Disposition</label>
                <select id="close-disp" bind:value={closeDisposition}>
                  <option value="fixed">Fixed (opens independent verification)</option>
                  <option value="no_defect_found">No defect found (administrative closure)</option>
                  <option value="duplicate">Duplicate (requires retained case)</option>
                  <option value="referred_external">Referred external</option>
                  <option value="not_in_scope">Not in scope</option>
                </select>
              </div>
              {#if closeDisposition === 'duplicate'}
                <div class="field">
                  <label for="close-retained">Retained case target</label>
                  <select id="close-retained" bind:value={closeRetainedCaseId}>
                    <option value="">Choose retained case…</option>
                    {#each
                      cases.filter(
                        (c) => c.case_id !== selectedAgencyCase?.item.case_id,
                      ) as target (target.case_id)
                    }
                      <option value={target.case_id}>
                        {target.case_id.slice(0, 8)} (v{target.version})
                      </option>
                    {/each}
                  </select>
                </div>
              {/if}
              <div class="field">
                <label for="close-no-ev">Evidence unavailable reason (if no files attached)</label>
                <input id="close-no-ev" type="text" bind:value={closeEvidenceUnavailable} />
              </div>
              <button
                type="button"
                class="btn btn-primary"
                disabled={!isOnline || busy}
                onclick={() => handleAgencyTransition('agency_closed')}
              >
                Close case
              </button>
            </fieldset>
          {/if}

          {#if selectedAgencyCase.allowed_actions.includes('progress_update')}
            <form onsubmit={handleAgencyUpdate} style="margin-top: 1rem;">
              <h4>Record reply or progress update</h4>
              <div class="field">
                <label for="upd-type">Update type</label>
                <select id="upd-type" bind:value={agencyUpdateType}>
                  <option value="progress_update">Add progress update</option>
                  <option value="agency_reply">Record reply</option>
                </select>
              </div>
              <div class="field">
                <label for="upd-sum">Summary</label>
                <textarea id="upd-sum" rows="2" bind:value={agencyUpdateSummary}></textarea>
              </div>
              <button type="submit" class="btn btn-secondary" disabled={!isOnline || busy}>
                Save office update
              </button>
            </form>
          {/if}

          <h4>Office history</h4>
          <ol class="timeline">
            {#each selectedAgencyCase.history as ev (ev.event_id)}
              <li>
                <div class="help-text" style="margin: 0;">
                  {formatPhilippineTime(ev.occurred_at, lang)} · {ev.type}
                </div>
                <div>{ev.summary}</div>
              </li>
            {/each}
          </ol>
        </div>
      {/if}
    {:else if activeTab === 'verification'}
      <h2>Independent repair review ({cases.length})</h2>
      {#each cases as c (c.case_id)}
        <article class="card">
          <div class="row-inline" style="justify-content: space-between;">
            <strong class="mono">{c.case_id.slice(0, 8)}</strong>
            <span class="badge badge-warn">Agency reports fixed (v{c.version})</span>
          </div>
          <p class="help-text">Responsible office: {orgLabel(c.organization_id)}</p>
          <button type="button" class="btn btn-secondary" onclick={() => openCase(c.case_id)}>
            Review repair claim
          </button>
        </article>
      {/each}

      {#if review}
        {#each review.pastObservations as item (item.follow_up_id)}
          <p>
            Earlier observation for {item.observation.claim_ref},
            {formatPhilippineTime(item.received_at, lang)}.
            {item.observation.text}
          </p>
        {/each}
        {#each review.assessments as assessment (assessment.expected_version)}
          <p>Previous cycle {assessment.cycle_id}: {assessment.outcome}. {assessment.rationale}</p>
        {/each}
      {/if}
      {#if selectedStaffCase?.cycle_id && selectedStaffCase.disposition === 'fixed' && review}
        <form class="card" onsubmit={handleAssessResolution}>
          {#each review.observations as item (item.follow_up_id)}
            <label>
              <input type="checkbox" bind:group={observationIds} value={item.follow_up_id} />
              {item.observation.claim_ref}, {formatPhilippineTime(item.received_at, lang)}.
              {item.observation.text}
            </label>
          {/each}
          <h3>
            Assess {selectedStaffCase.public_id} (cycle: {selectedStaffCase.cycle_id?.slice(0, 8)})
          </h3>
          <p class="help-text">
            Responsible office: {orgLabel(selectedStaffCase.item.organization_id)}. Never require a
            hazardous site visit.
          </p>
          <div class="field">
            <label for="ver-outcome">Independent assessment</label>
            <select id="ver-outcome" bind:value={verifyOutcome}>
              <option value="confirmed">Confirmed</option>
              <option value="disputed">Disputed (atomically reopens case)</option>
              <option value="inconclusive">Inconclusive</option>
              <option value="not_available">Verification unavailable</option>
            </select>
          </div>
          {#if verifyOutcome === 'disputed'}
            <p class="notice notice-warn">
              An accepted dispute reopens this case to in_progress and starts a new resolution cycle
              while preserving prior history.
            </p>
          {/if}
          <div class="field">
            <label for="ver-rationale">Assessment rationale (required)</label>
            <textarea id="ver-rationale" rows="3" bind:value={verifyRationale}></textarea>
          </div>
          <button type="submit" class="btn btn-primary" disabled={!isOnline || busy}>
            Record independent assessment
          </button>
        </form>
      {/if}
    {:else if activeTab === 'publication'}
      <h2>Publication & withdrawal ({cases.length})</h2>
      {#each cases as c (c.case_id)}
        <article class="card">
          <div class="row-inline" style="justify-content: space-between;">
            <strong class="mono">{c.case_id.slice(0, 8)}</strong>
            <span class="badge">{c.processing_state} (v{c.version})</span>
          </div>
          <button type="button" class="btn btn-secondary" onclick={() => openCase(c.case_id)}>
            Open public preview
          </button>
        </article>
      {/each}

      {#if selectedStaffCase}
        <div class="card">
          <h3>
            Public preview: <span class="mono">{selectedStaffCase.public_id}</span> (case v{
              selectedStaffCase.item.version
            }, publication v{selectedStaffCase.publication_version})
          </h3>
          <p class="help-text">
            Starts with an empty summary so raw report text and private notes never leak into public
            projections (C13).
          </p>

          <form onsubmit={handlePublish}>
            <div class="field">
              <label for="pub-summary">Approved, redacted public summary (required)</label>
              <textarea
                id="pub-summary"
                rows="3"
                placeholder="Write a neutral summary free of personal names, contacts, or raw report text"
                bind:value={pubSummary}
              ></textarea>
            </div>
            <div class="actions">
              <button type="submit" class="btn btn-primary" disabled={!isOnline || busy}>
                Approve and publish revision v{selectedStaffCase.publication_version + 1}
              </button>
              {#if selectedStaffCase.publication_version > 0}
                <button
                  type="button"
                  class="btn btn-secondary"
                  onclick={() => onOpenPublicCase(selectedStaffCase!.public_id)}
                >
                  Inspect live public page
                </button>
              {/if}
            </div>
          </form>

          {#if selectedStaffCase.publication_version > 0}
            <form onsubmit={handleWithdraw} style="margin-top: 1.25rem;">
              <h4>Withdraw publication v{selectedStaffCase.publication_version}</h4>
              <p class="notice notice-warn">
                Existing downloaded copies can survive withdrawal. After withdrawing, verify the
                public page, media, and both export formats.
              </p>
              <div class="field">
                <label for="wd-reason">Reason code</label>
                <input id="wd-reason" type="text" bind:value={withdrawReasonCode} />
              </div>
              <div class="field">
                <label for="wd-inst">Correction instructions (required)</label>
                <input id="wd-inst" type="text" bind:value={withdrawInstructions} />
              </div>
              <button type="submit" class="btn btn-danger" disabled={!isOnline || busy}>
                Confirm withdrawal
              </button>
            </form>
          {/if}
        </div>
      {/if}
    {:else if activeTab === 'access'}
      <h2>Access memberships ({memberships.length})</h2>
      <p class="help-text">
        Administrator access grants no report access. Self-grants are rejected and publisher access
        requires approval by a different authorized reviewer (C23).
      </p>

      {#each memberships as mem (mem.membership_id)}
        <article class="card">
          <div class="row-inline" style="justify-content: space-between;">
            <strong>{mem.grant.role}</strong>
            <span
              class={
                mem.state === 'active'
                  ? 'badge badge-ok'
                  : mem.state === 'pending'
                    ? 'badge badge-warn'
                    : 'badge badge-danger'
              }
            >
              {mem.state} (v{mem.version})
            </span>
          </div>
          <p class="help-text">
            User: <span class="mono">{mem.grant.user_id.slice(-4)}</span> · Office:{' '}
            {orgLabel(mem.grant.org_id)} · Reason: {mem.grant.reason}
          </p>
          <div class="field">
            <label for={`dec-${mem.membership_id}`}>Decision reason</label>
            <input id={`dec-${mem.membership_id}`} type="text" bind:value={decisionReason} />
          </div>
          <div class="actions">
            {#if mem.state === 'pending'}
              <button
                type="button"
                class="btn btn-primary"
                disabled={!isOnline || busy}
                onclick={() => handleMembershipDecision(mem, 'approve')}
              >
                Approve grant
              </button>
            {/if}
            {#if mem.state !== 'revoked'}
              <button
                type="button"
                class="btn btn-danger"
                disabled={!isOnline || busy}
                onclick={() => handleMembershipDecision(mem, 'revoke')}
              >
                Revoke immediately
              </button>
            {/if}
          </div>
        </article>
      {/each}

      <form class="card" onsubmit={handleRequestMembership}>
        <h3>Request role grant</h3>
        <div class="field">
          <label for="grant-user">Target fictional account</label>
          <select id="grant-user" bind:value={grantUserId}>
            {#each FICTIONAL_STAFF_ACCOUNTS as acct (acct.userId)}
              <option value={acct.userId}>{acct.displayName}</option>
            {/each}
          </select>
        </div>
        <div class="field">
          <label for="grant-role">Role</label>
          <select id="grant-role" bind:value={grantRole}>
            <option value="publisher">Publisher (requires second reviewer)</option>
            <option value="reviewer">Reviewer</option>
            <option value="agency">Agency officer</option>
            <option value="verifier">Independent verifier</option>
          </select>
        </div>
        <div class="field">
          <label for="grant-reason">Reason (required)</label>
          <input id="grant-reason" type="text" bind:value={grantReason} />
        </div>
        <button type="submit" class="btn btn-primary" disabled={!isOnline || busy}>
          Submit access grant request
        </button>
      </form>
    {/if}
  {/if}
</section>
