<script lang="ts">
  import { tick } from 'svelte';
  import type { CopyBundle } from '../lib/i18n';
  import type { ResolbaApiClient } from '../lib/api-client';
  import {
    formatBytes,
    MAX_PHOTOS_PER_REPORT,
    preparePhotoForReport,
    type PreparedPhoto,
  } from '../lib/evidence';
  import type { ParsedPartnerLink } from '../lib/partner-link';
  import { buildObservedAtIso } from '../lib/time';
  import {
    ALLOWED_DATASETS,
    type Dataset,
    type DraftFormFields,
    type PublicCase,
    type ReportInput,
  } from '../lib/types';

  interface Props {
    copy: CopyBundle;
    client: ResolbaApiClient;
    step: 'form' | 'review';
    fields: DraftFormFields;
    photos: PreparedPhoto[];
    partnerLink: ParsedPartnerLink | null;
    secureRandomAvailable: boolean;
    storageWarning: string | null;
    isOnline: boolean;
    onUpdateFields: (next: DraftFormFields) => void;
    onUpdatePhotos: (next: PreparedPhoto[]) => void;
    onGoToReview: (payload: ReportInput) => void;
    onBackToForm: () => void;
    onSaveDraft: (consentGranted: boolean) => Promise<void>;
    onSendInMemory: (payload: ReportInput) => Promise<void>;
    onSaveAndQueue: (
      payload: ReportInput,
      consents: { queueConsent: boolean; credentialConsent: boolean },
    ) => Promise<void>;
    onAnnounce: (msg: string) => void;
  }

  let {
    copy,
    client,
    step,
    fields,
    photos,
    partnerLink,
    secureRandomAvailable,
    storageWarning,
    isOnline,
    onUpdateFields,
    onUpdatePhotos,
    onGoToReview,
    onBackToForm,
    onSaveDraft,
    onSendInMemory,
    onSaveAndQueue,
    onAnnounce,
  }: Props = $props();

  let showLookup = $state(false);
  let lookupLoading = $state(false);
  let lookupError = $state<string | null>(null);
  let lookupSeq = 0;

  let suggestions = $state<PublicCase[]>([]);
  let suggestionsDismissed = $state(false);
  let locationDeniedTested = $state(false);
  let photoError = $state<string | null>(null);

  // Validation state
  let fieldErrors = $state<Record<string, string>>({});
  let errorList = $derived(Object.entries(fieldErrors));

  // Separate explicit consents (offline-protocol.md, data-governance.md)
  let showDraftConsent = $state(false);
  let savingDraft = $state(false);
  let draftConsentChecked = $state(false);
  let showQueueConsent = $state(false);
  let queueConsentChecked = $state(false);
  let credentialConsentChecked = $state(false);
  let consentError = $state<string | null>(null);
  let submitting = $state(false);

  $effect(() => {
    if (fields.dataset || fields.projectKey || fields.resolvedReference) {
      showLookup = true;
    }
  });

  function patchFields(patch: Partial<DraftFormFields>) {
    onUpdateFields({ ...fields, ...patch });
  }

  async function handleLookup() {
    lookupError = null;
    if (!fields.dataset) {
      lookupError = copy.errUnsupportedDataset;
      return;
    }
    const key = fields.projectKey.trim();
    if (!key) {
      lookupError = copy.errMissingSiteOrRef;
      return;
    }
    if (!isOnline) {
      lookupError =
        'Offline: project lookup requires a connection. Your exact reference is preserved for review.';
      return;
    }

    const seq = ++lookupSeq;
    lookupLoading = true;
    const res = await client.resolveReference(fields.dataset as Dataset, key);
    // Ignore stale reply if a newer lookup finished first (ux.md)
    if (seq !== lookupSeq) return;
    lookupLoading = false;

    if (res.ok && res.data) {
      patchFields({
        resolvedReference: res.data,
        sourceVersion: res.data.source_version ?? '',
      });
      onAnnounce(`Project record found: ${res.data.title ?? res.data.source_key}.`);
      suggestionsDismissed = false;
      // Fetch optional approved public suggestions when online (ux.md)
      const casesRes = await client.listPublicCases({ publicReference: res.data.source_key });
      if (seq === lookupSeq && casesRes.ok && casesRes.data) {
        suggestions = casesRes.data.items;
      }
    } else {
      patchFields({ resolvedReference: null, sourceVersion: '' });
      suggestions = [];
      lookupError =
        res.error?.message ??
        'Project lookup failed. Your reference is preserved for review and you can retry or continue.';
    }
  }

  function handleContinueWithoutProject() {
    lookupError = null;
    suggestions = [];
    patchFields({
      dataset: '',
      projectKey: '',
      portal: '',
      sourceVersion: '',
      resolvedReference: null,
      suggestedPublicId: '',
    });
    showLookup = false;
  }

  async function handlePhotoInput(event: Event) {
    photoError = null;
    const input = event.currentTarget as HTMLInputElement;
    const selected = input.files ? Array.from(input.files) : [];
    input.value = '';
    if (selected.length === 0) return;

    const current = [...photos];
    for (const file of selected) {
      if (current.length >= MAX_PHOTOS_PER_REPORT) {
        photoError = `Up to ${MAX_PHOTOS_PER_REPORT} photos are allowed per report.`;
        break;
      }
      const result = await preparePhotoForReport(file);
      if (!result.ok || !result.prepared) {
        photoError = `${file.name}: ${result.error ?? 'Unsupported file.'} Choose another photo or continue without it.`;
      } else {
        current.push(result.prepared);
      }
    }
    onUpdatePhotos(current);
  }

  function removePhoto(clientEvidenceId: string) {
    const target = photos.find((p) => p.meta.clientEvidenceId === clientEvidenceId);
    if (target?.previewUrl) {
      URL.revokeObjectURL(target.previewUrl);
    }
    onUpdatePhotos(photos.filter((p) => p.meta.clientEvidenceId !== clientEvidenceId));
    photoError = null;
  }

  function buildReportInput(): { payload?: ReportInput; errors: Record<string, string> } {
    const errors: Record<string, string> = {};
    const site = fields.siteContext.trim();
    const contract = fields.claimedContractRef.trim();
    const hasRef = Boolean(fields.dataset && fields.projectKey.trim());

    if (partnerLink?.unsupportedDataset && !site && !contract && !hasRef) {
      errors['field-site'] = copy.errUnsupportedDataset;
    } else if (!site && !contract && !hasRef) {
      errors['field-site'] = copy.errMissingSiteOrRef;
    } else if (site.length > 500) {
      errors['field-site'] = 'Keep the site description within 500 characters.';
    }

    if (contract.length > 100) {
      errors['field-contract'] = 'Contract number must be 100 characters or fewer.';
    }

    if (!fields.category) {
      errors['field-category'] = copy.errMissingCategory;
    }

    const desc = fields.description;
    if (!/\S/.test(desc) || desc.length < 5) {
      errors['field-description'] = copy.errDescriptionShort;
    } else if (desc.length > 4000) {
      errors['field-description'] = copy.errDescriptionLong(desc.length - 4000);
    }

    const obs = buildObservedAtIso(fields.observedDate, fields.observedTime);
    if (obs.error) {
      errors['field-observed-date'] = copy.errObservedIncomplete;
    }

    if (Object.keys(errors).length > 0) {
      return { errors };
    }

    const payload: ReportInput = {
      category: fields.category,
      description: desc,
    };
    if (site) payload.site_context = site;
    if (contract) payload.claimed_contract_ref = contract;
    if (hasRef) {
      payload.source_reference = {
        dataset: fields.dataset as Dataset,
        project: fields.projectKey.trim(),
        ...(fields.portal.trim() ? { portal: fields.portal.trim() } : {}),
        ...(fields.sourceVersion.trim() ? { source_version: fields.sourceVersion.trim() } : {}),
      };
    }
    if (obs.value) payload.observed_at = obs.value;
    if (fields.suggestedPublicId) payload.suggested_public_id = fields.suggestedPublicId;

    return { payload, errors };
  }

  async function handleReviewSubmit(event: Event) {
    event.preventDefault();
    const { payload, errors } = buildReportInput();
    fieldErrors = errors;
    if (!payload) {
      await tick();
      const firstId = Object.keys(errors)[0];
      if (firstId) {
        const el = document.getElementById(firstId);
        el?.focus();
      }
      onAnnounce(`${Object.keys(errors).length} validation error(s) found.`);
      return;
    }
    consentError = null;
    onGoToReview(payload);
  }

  async function handleSaveDraftConfirm() {
    consentError = null;
    if (!draftConsentChecked) {
      consentError = 'Confirm device storage consent before saving a draft.';
      return;
    }
    if (savingDraft) return;
    savingDraft = true;
    try {
      await onSaveDraft(true);
      showDraftConsent = false;
    } finally {
      savingDraft = false;
    }
  }

  async function handleSendNowClick() {
    if (submitting) return;
    const { payload, errors } = buildReportInput();
    fieldErrors = errors;
    if (!payload) {
      onBackToForm();
      return;
    }
    submitting = true;
    try {
      await onSendInMemory(payload);
    } finally {
      submitting = false;
    }
  }

  async function handleSaveAndQueueConfirm() {
    consentError = null;
    if (!queueConsentChecked || !credentialConsentChecked) {
      consentError =
        'Both queue authorization and credential storage consent are required before saving for offline delivery.';
      return;
    }
    const { payload, errors } = buildReportInput();
    fieldErrors = errors;
    if (!payload) {
      onBackToForm();
      return;
    }
    submitting = true;
    try {
      await onSaveAndQueue(payload, {
        queueConsent: queueConsentChecked,
        credentialConsent: credentialConsentChecked,
      });
      showQueueConsent = false;
    } finally {
      submitting = false;
    }
  }

  const descLength = $derived(fields.description.length);
  const showDescCounter = $derived(descLength >= 3200 || descLength > 4000);
</script>

{#if step === 'form'}
  <section aria-labelledby="report-h1">
    <h1 id="report-h1" tabindex="-1">{copy.reportHeading}</h1>

    <div class="notice notice-info">
      <p><strong>{copy.nonEmergencyNotice}</strong></p>
      <p style="margin-bottom: 0;">{copy.safePlaceNotice}</p>
    </div>

    <div class="notice" role="status">
      <span class="badge">Memory only</span>
      {' '}{copy.editingInMemory}
    </div>

    {#if !secureRandomAvailable}
      <div class="notice notice-danger" role="alert">
        <strong>Secure randomness unavailable:</strong>
        {copy.randomnessUnavailableWarning}
      </div>
    {/if}

    {#if storageWarning}
      <div class="notice notice-warn" role="alert">
        {storageWarning}
      </div>
    {/if}

    {#if partnerLink?.hasPartnerParams}
      <div class="notice notice-info">
        <strong>Opened from a project link</strong>
        {#if partnerLink.unsupportedDataset}
          <p>
            {copy.errUnsupportedDataset} (Received:
            <span class="mono">{partnerLink.unsupportedDataset}</span>)
          </p>
        {:else if partnerLink.dataset && partnerLink.projectKey}
          <p>
            Dataset: <span class="mono">{partnerLink.dataset}</span> · Key:{' '}
            <span class="mono">{partnerLink.projectKey}</span>
          </p>
        {/if}
        {#if partnerLink.ignoredUntrustedParams.length > 0}
          <p class="help-text">
            Unverified link parameters ({partnerLink.ignoredUntrustedParams.join(', ')}) were
            ignored; Resolba verifies project records on the server.
          </p>
        {/if}
        {#if partnerLink.approvedReturnUrl}
          <p>
            <a href={partnerLink.approvedReturnUrl} rel="noopener noreferrer">
              Return to approved partner portal
            </a>
          </p>
        {:else if partnerLink.rejectedReturnUrl}
          <p class="help-text">An unapproved return link was withheld for safety.</p>
        {/if}
      </div>
    {/if}

    {#if errorList.length > 0}
      <div class="notice notice-danger" role="alert" aria-labelledby="err-summary-heading">
        <h2 id="err-summary-heading" style="margin-top: 0; font-size: 1.05rem;">
          {copy.errorSummaryHeading}
        </h2>
        <ul style="margin: 0.25rem 0 0; padding-left: 1.25rem;">
          {#each errorList as [id, message] (id)}
            <li><a href={`#${id}`}>{message}</a></li>
          {/each}
        </ul>
      </div>
    {/if}

    <form novalidate onsubmit={handleReviewSubmit}>
      <div class="card">
        <div class="field">
          <label for="field-site">{copy.whereLabel}</label>
          <p id="site-help" class="help-text">{copy.whereHelp}</p>
          <textarea
            id="field-site"
            rows="3"
            maxlength="550"
            placeholder={copy.sitePlaceholder}
            aria-describedby={fieldErrors['field-site'] ? 'site-help err-site' : 'site-help'}
            aria-invalid={Boolean(fieldErrors['field-site'])}
            value={fields.siteContext}
            oninput={(e) => patchFields({ siteContext: e.currentTarget.value })}
          ></textarea>
          {#if fieldErrors['field-site']}
            <p id="err-site" class="field-error">{fieldErrors['field-site']}</p>
          {/if}
        </div>

        <div class="field">
          <label for="field-contract">{copy.contractLabel}</label>
          <p id="contract-help" class="help-text">{copy.contractHelp}</p>
          <input
            id="field-contract"
            type="text"
            maxlength="120"
            aria-describedby={
              fieldErrors['field-contract'] ? 'contract-help err-contract' : 'contract-help'
            }
            aria-invalid={Boolean(fieldErrors['field-contract'])}
            value={fields.claimedContractRef}
            oninput={(e) => patchFields({ claimedContractRef: e.currentTarget.value })}
          />
          {#if fieldErrors['field-contract']}
            <p id="err-contract" class="field-error">{fieldErrors['field-contract']}</p>
          {/if}
        </div>

        <div class="field">
          <div class="row-inline">
            <button
              type="button"
              class="btn btn-secondary"
              aria-expanded={showLookup}
              onclick={() => (showLookup = !showLookup)}
            >
              {showLookup ? copy.changeProject : copy.lookupToggle}
            </button>
            {#if showLookup || fields.resolvedReference}
              <button
                type="button"
                class="btn btn-secondary"
                onclick={handleContinueWithoutProject}
              >
                {copy.continueWithoutProject}
              </button>
            {/if}
          </div>
        </div>

        {#if showLookup}
          <fieldset>
            <legend>Exact project reference lookup</legend>
            <div class="field">
              <label for="field-dataset">{copy.datasetLabel}</label>
              <select
                id="field-dataset"
                value={fields.dataset}
                onchange={(e) =>
                  patchFields({
                    dataset: e.currentTarget.value as Dataset | '',
                    resolvedReference: null,
                    sourceVersion: '',
                  })
                }
              >
                <option value="">Choose dataset…</option>
                {#each ALLOWED_DATASETS as ds (ds)}
                  <option value={ds}>{ds.toUpperCase()}</option>
                {/each}
              </select>
            </div>

            <div class="field">
              <label for="field-project-key">{copy.projectKeyLabel}</label>
              <p id="project-key-help" class="help-text">{copy.projectKeyHelp}</p>
              <input
                id="field-project-key"
                type="text"
                aria-describedby="project-key-help"
                value={fields.projectKey}
                oninput={(e) =>
                  patchFields({
                    projectKey: e.currentTarget.value,
                    resolvedReference: null,
                    sourceVersion: '',
                  })
                }
              />
            </div>

            <button
              type="button"
              class="btn btn-secondary"
              disabled={lookupLoading}
              onclick={handleLookup}
            >
              {lookupLoading ? 'Looking up…' : copy.lookupAction}
            </button>

            {#if lookupError}
              <p class="notice notice-warn" style="margin-top: 0.75rem;" role="status">
                {lookupError}
              </p>
            {/if}

            {#if fields.resolvedReference}
              <div class="notice notice-ok" style="margin-top: 0.75rem;">
                <p>
                  <strong>
                    {fields.resolvedReference.title ?? fields.resolvedReference.source_key}
                  </strong>
                </p>
                <p>
                  Stage: <span class="badge badge-info">{fields.resolvedReference.stage}</span>
                  {#if fields.resolvedReference.source_version}
                    · Edition: <span class="mono">{fields.resolvedReference.source_version}</span>
                  {/if}
                </p>
                {#if fields.resolvedReference.source_notice}
                  <p class="help-text" style="margin-bottom: 0;">
                    {fields.resolvedReference.source_notice}
                  </p>
                {/if}
              </div>
            {/if}
          </fieldset>
        {/if}

        {#if suggestions.length > 0 && !suggestionsDismissed && isOnline}
          <div class="notice notice-info">
            <h2 style="margin-top: 0; font-size: 1.05rem;">{copy.suggestionsHeading}</h2>
            {#each suggestions as item (item.public_id)}
              <div class="card" style="margin-bottom: 0.5rem;">
                <p><strong>{item.summary}</strong></p>
                <p class="help-text">
                  Public ID: <span class="mono">{item.public_id}</span> · State:{' '}
                  <span class="badge">{item.processing_state}</span>
                </p>
                <div class="actions">
                  <button
                    type="button"
                    class="btn btn-secondary"
                    aria-pressed={fields.suggestedPublicId === item.public_id}
                    onclick={() => {
                      patchFields({ suggestedPublicId: item.public_id });
                      onAnnounce(
                        `Suggested public case ${item.public_id} attached to your report.`,
                      );
                    }}
                  >
                    {copy.suggestObservedToo}
                  </button>
                  <button
                    type="button"
                    class="btn btn-secondary"
                    onclick={() => {
                      patchFields({ suggestedPublicId: item.public_id });
                      document.getElementById('field-photos')?.focus();
                    }}
                  >
                    {copy.suggestAddEvidence}
                  </button>
                </div>
              </div>
            {/each}
            <button
              type="button"
              class="btn btn-secondary"
              onclick={() => {
                suggestionsDismissed = true;
                patchFields({ suggestedPublicId: '' });
              }}
            >
              {copy.suggestDifferentIssue}
            </button>
          </div>
        {/if}

        <div class="field" style="margin-top: 0.5rem;">
          <p class="help-text">{copy.simulatedLocationDenied}</p>
          <button
            type="button"
            class="btn btn-secondary"
            onclick={() => {
              locationDeniedTested = true;
              onAnnounce(copy.locationDeniedMsg);
            }}
          >
            {copy.simulateLocationBtn}
          </button>
          {#if locationDeniedTested}
            <p class="notice notice-warn" style="margin-top: 0.5rem;" role="status">
              {copy.locationDeniedMsg}
            </p>
          {/if}
        </div>
      </div>

      <div class="card">
        <fieldset
          id="field-category"
          tabindex="-1"
          aria-describedby={fieldErrors['field-category'] ? 'err-category' : undefined}
        >
          <legend>{copy.categoryLabel}</legend>
          <div class="radio-row">
            <input
              id="cat-defect"
              type="radio"
              name="category"
              value="defect"
              checked={fields.category === 'defect'}
              onchange={() => patchFields({ category: 'defect' })}
            />
            <label for="cat-defect">{copy.categoryDefect}</label>
          </div>
          <div class="radio-row">
            <input
              id="cat-location"
              type="radio"
              name="category"
              value="location_mismatch"
              checked={fields.category === 'location_mismatch'}
              onchange={() => patchFields({ category: 'location_mismatch' })}
            />
            <label for="cat-location">{copy.categoryLocationMismatch}</label>
          </div>
          {#if fieldErrors['field-category']}
            <p id="err-category" class="field-error">{fieldErrors['field-category']}</p>
          {/if}
        </fieldset>

        <div class="field">
          <label for="field-description">{copy.descriptionLabel}</label>
          <p id="desc-help" class="help-text">{copy.descriptionHelp}</p>
          <textarea
            id="field-description"
            rows="5"
            aria-describedby={
              fieldErrors['field-description'] ? 'desc-help err-description' : 'desc-help'
            }
            aria-invalid={Boolean(fieldErrors['field-description'])}
            value={fields.description}
            oninput={(e) => patchFields({ description: e.currentTarget.value })}
          ></textarea>
          {#if showDescCounter}
            <p class="help-text" aria-live="polite">{descLength} / 4,000 characters</p>
          {/if}
          {#if fieldErrors['field-description']}
            <p id="err-description" class="field-error">{fieldErrors['field-description']}</p>
          {/if}
        </div>

        <fieldset>
          <legend>{copy.whenLabel}</legend>
          <p id="when-help" class="help-text">{copy.whenHelp}</p>
          <div class="date-time-grid">
            <div class="field" style="margin-bottom: 0;">
              <label for="field-observed-date">{copy.whenDateLabel}</label>
              <input
                id="field-observed-date"
                type="date"
                aria-describedby={
                  fieldErrors['field-observed-date'] ? 'when-help err-when' : 'when-help'
                }
                aria-invalid={Boolean(fieldErrors['field-observed-date'])}
                value={fields.observedDate}
                oninput={(e) => patchFields({ observedDate: e.currentTarget.value })}
              />
            </div>
            <div class="field" style="margin-bottom: 0;">
              <label for="field-observed-time">{copy.whenTimeLabel}</label>
              <input
                id="field-observed-time"
                type="time"
                aria-describedby={
                  fieldErrors['field-observed-date'] ? 'when-help err-when' : 'when-help'
                }
                aria-invalid={Boolean(fieldErrors['field-observed-date'])}
                value={fields.observedTime}
                oninput={(e) => patchFields({ observedTime: e.currentTarget.value })}
              />
            </div>
          </div>
          {#if fieldErrors['field-observed-date']}
            <p id="err-when" class="field-error">{fieldErrors['field-observed-date']}</p>
          {/if}
        </fieldset>

        <div class="field">
          <label for="field-photos">{copy.photoLabel}</label>
          <p id="photo-help" class="help-text">{copy.photoHelp}</p>
          <input
            id="field-photos"
            type="file"
            accept="image/jpeg,image/png"
            multiple
            aria-describedby="photo-help"
            disabled={photos.length >= MAX_PHOTOS_PER_REPORT}
            onchange={handlePhotoInput}
          />
          {#if photoError}
            <p class="field-error" role="alert">{photoError}</p>
          {/if}
          {#if photos.length > 0}
            <ul class="photo-list">
              {#each photos as photo (photo.meta.clientEvidenceId)}
                <li class="photo-item">
                  {#if photo.previewUrl}
                    <img
                      src={photo.previewUrl}
                      alt={`Preview of resized copy: ${photo.meta.fileName}`}
                      class="photo-thumb"
                    />
                  {/if}
                  <div style="flex: 1; min-width: 12rem;">
                    <strong>{photo.meta.fileName}</strong>
                    <div class="help-text">
                      Transfer copy: {formatBytes(photo.meta.bytes)} (original:{' '}
                      {formatBytes(photo.meta.originalBytes)}) · {photo.meta.representation}
                    </div>
                  </div>
                  <button
                    type="button"
                    class="btn btn-danger"
                    onclick={() => removePhoto(photo.meta.clientEvidenceId)}
                  >
                    {copy.removePhoto}
                  </button>
                </li>
              {/each}
            </ul>
          {/if}
        </div>
      </div>

      <div class="actions">
        <button type="submit" class="btn btn-primary">{copy.reviewAction}</button>
        <button
          type="button"
          class="btn btn-secondary"
          onclick={() => {
            showDraftConsent = !showDraftConsent;
            consentError = null;
          }}
        >
          {copy.saveDraftAction}
        </button>
      </div>

      {#if showDraftConsent}
        <div class="card" style="margin-top: 1rem;">
          <h3>Save draft on this device?</h3>
          <p class="help-text">
            Saving stays off by default for shared phones. Stored drafts remain on this device until
            you send or clear them.
          </p>
          <div class="checkbox-row">
            <input id="consent-draft" type="checkbox" bind:checked={draftConsentChecked} />
            <label for="consent-draft">{copy.consentDraftLabel}</label>
          </div>
          {#if consentError}
            <p class="field-error" role="alert">{consentError}</p>
          {/if}
          <div class="actions">
            <button
              type="button"
              class="btn btn-primary"
              disabled={savingDraft}
              onclick={handleSaveDraftConfirm}
            >
              {savingDraft ? 'Saving draft...' : 'Confirm save draft'}
            </button>
            <button
              type="button"
              class="btn btn-secondary"
              onclick={() => (showDraftConsent = false)}
            >
              Cancel
            </button>
          </div>
        </div>
      {/if}
    </form>
  </section>
{:else}
  <section aria-labelledby="review-h1">
    <h1 id="review-h1" tabindex="-1">{copy.reviewHeading}</h1>

    <div class="card">
      <dl class="dl-summary">
        {#if fields.siteContext.trim()}
          <dt>{copy.whereLabel}</dt>
          <dd>{fields.siteContext.trim()}</dd>
        {/if}
        {#if fields.dataset && fields.projectKey.trim()}
          <dt>Project reference</dt>
          <dd class="mono">
            {fields.dataset} / {fields.projectKey.trim()}
            {#if fields.sourceVersion}
              (edition: {fields.sourceVersion})
            {/if}
            {#if fields.resolvedReference}
              — {fields.resolvedReference.stage}
            {/if}
          </dd>
        {/if}
        {#if fields.claimedContractRef.trim()}
          <dt>{copy.contractLabel}</dt>
          <dd class="mono">{fields.claimedContractRef.trim()}</dd>
        {/if}
        {#if fields.suggestedPublicId}
          <dt>Suggested public case</dt>
          <dd class="mono">{fields.suggestedPublicId}</dd>
        {/if}
        <dt>{copy.categoryLabel}</dt>
        <dd>
          {fields.category === 'location_mismatch'
            ? copy.categoryLocationMismatch
            : copy.categoryDefect}
        </dd>
        <dt>{copy.descriptionLabel}</dt>
        <dd>{fields.description}</dd>
        {#if fields.observedDate && fields.observedTime}
          <dt>{copy.whenLabel}</dt>
          <dd>{fields.observedDate} {fields.observedTime} PHT (+08:00)</dd>
        {/if}
        <dt>Photos</dt>
        <dd>
          {#if photos.length === 0}
            None attached (written report only)
          {:else}
            {photos.length} photo(s) ready to transfer separately after receipt
          {/if}
        </dd>
      </dl>
    </div>

    <div class="notice notice-info">
      <p style="margin-bottom: 0;">{copy.reviewPrivacyNotice}</p>
    </div>

    <div class="notice notice-warn" role="alert">
      <strong>Shared phone warning:</strong>
      {copy.sharedPhoneWarning}
    </div>

    {#if !secureRandomAvailable}
      <div class="notice notice-danger" role="alert">
        {copy.randomnessUnavailableWarning}
      </div>
    {/if}

    <div class="actions">
      <button
        type="button"
        class="btn btn-primary"
        disabled={!secureRandomAvailable || submitting}
        onclick={handleSendNowClick}
      >
        {submitting ? copy.stateSending : copy.sendReportAction}
      </button>
      <button
        type="button"
        class="btn btn-secondary"
        disabled={!secureRandomAvailable || submitting}
        onclick={() => {
          showQueueConsent = !showQueueConsent;
          consentError = null;
        }}
      >
        {copy.saveAndQueueAction}
      </button>
      <button type="button" class="btn btn-secondary" disabled={submitting} onclick={onBackToForm}>
        {copy.editReportAction}
      </button>
    </div>

    {#if showQueueConsent}
      <div class="card" style="margin-top: 1rem;">
        <h3>Authorize offline queue on this device</h3>
        <p class="help-text">
          Queueing stores your frozen report and private recovery credential in IndexedDB so you can
          retry or recover a receipt after restarting the browser.
        </p>
        <div class="checkbox-row">
          <input id="consent-queue" type="checkbox" bind:checked={queueConsentChecked} />
          <label for="consent-queue">{copy.consentQueueLabel}</label>
        </div>
        <div class="checkbox-row">
          <input id="consent-credential" type="checkbox" bind:checked={credentialConsentChecked} />
          <label for="consent-credential">{copy.consentCredentialLabel}</label>
        </div>
        {#if consentError}
          <p class="field-error" role="alert">{consentError}</p>
        {/if}
        <div class="actions">
          <button
            type="button"
            class="btn btn-primary"
            disabled={submitting}
            onclick={handleSaveAndQueueConfirm}
          >
            Confirm and queue report
          </button>
          <button
            type="button"
            class="btn btn-secondary"
            onclick={() => (showQueueConsent = false)}
          >
            Cancel
          </button>
        </div>
      </div>
    {/if}
  </section>
{/if}
