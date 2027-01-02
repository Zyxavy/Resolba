<script lang="ts">
  import type { CopyBundle } from '../lib/i18n';
  import { formatBytes } from '../lib/evidence';
  import { formatPhilippineTime } from '../lib/time';
  import type { Language, LocalEvidenceMeta, OutboxRecord } from '../lib/types';

  import { throttled } from '../lib/intake-state';

  interface Props {
    now: number;
    copy: CopyBundle;
    lang: Language;
    activeItem: OutboxRecord | null;
    isOnline: boolean;
    onCheckReceipt: () => Promise<void>;
    onResumeRefused: () => Promise<void>;
    onRetryPhoto: (clientEvidenceId: string) => Promise<void>;
    onDismissPhoto: (clientEvidenceId: string) => void;
    onTrackThisReport: (receiptId: string, token: string) => void;
    onClearSession: (alsoDeleteSaved: boolean) => Promise<void>;
    onAnnounce: (msg: string) => void;
  }

  let {
    now,
    copy,
    lang,
    activeItem,
    isOnline,
    onCheckReceipt,
    onResumeRefused,
    onRetryPhoto,
    onDismissPhoto,
    onTrackThisReport,
    onClearSession,
    onAnnounce,
  }: Props = $props();

  let codeRevealed = $state(false);
  let busy = $state(false);
  let copyNotice = $state<string | null>(null);
  let askDeleteSaved = $state(false);

  async function copyToClipboard(text: string, label: string) {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        copyNotice = `${label} copied.`;
        // Never announce the secret itself to screen readers (ux.md, C20)
        onAnnounce(`${label} copied to clipboard.`);
      } else {
        copyNotice = `Select and copy the ${label.toLowerCase()} manually.`;
      }
    } catch {
      copyNotice = `Select and copy the ${label.toLowerCase()} manually.`;
    }
  }

  async function handleAction(fn: () => Promise<void>) {
    if (busy) return;
    busy = true;
    try {
      await fn();
    } finally {
      busy = false;
    }
  }

  function photoBadge(photo: LocalEvidenceMeta): string {
    switch (photo.transferState) {
      case 'received':
        return copy.photoReceivedForReview;
      case 'failed':
        return 'Upload failed';
      case 'paused':
        return 'Auto-retry paused (5 failures)';
      case 'pending':
        return 'Waiting to upload';
      default:
        return `Uploading (${photo.progressPercent}%)`;
    }
  }
</script>

<section aria-labelledby="receipt-h1">
  <h1 id="receipt-h1" tabindex="-1">{copy.receiptHeading}</h1>

  {#if !activeItem}
    <div class="notice notice-warn">
      <p>{copy.operationGoneMsg}</p>
      <p class="help-text" style="margin-bottom: 0;">
        Reloading a private screen without its in-memory context never reconstructs private content
        from the page address.
      </p>
    </div>
  {:else if activeItem.status === 'received' && activeItem.receipt}
    <div class="notice notice-ok" role="status">
      <p>
        <span class="badge badge-ok">{copy.stateReceived}</span>
      </p>
      <p style="margin-bottom: 0;">
        {activeItem.receipt.triage_state === 'received'
          ? copy.receiptSavedPendingOffice
          : copy.receiptCheckTracking}
      </p>
    </div>

    <div class="card">
      <p><strong>{copy.receiptReferenceLabel}</strong></p>
      <div class="code-box mono" data-testid="receipt-id">{activeItem.receipt.receipt_id}</div>
      <div class="actions" style="margin-top: 0.4rem;">
        <button
          type="button"
          class="btn btn-secondary"
          onclick={() => copyToClipboard(activeItem.receipt!.receipt_id, 'Receipt reference')}
        >
          {copy.copyReference}
        </button>
      </div>

      <p style="margin-top: 1rem;">
        <strong>{copy.receiptTimeLabel}:</strong>{' '}
        <span data-testid="receipt-time">
          {formatPhilippineTime(activeItem.receipt.received_at, lang)}
        </span>
      </p>
      <p class="help-text">
        Initial intake state: <span class="badge">{activeItem.receipt.triage_state}</span> (agency
        acknowledgment is separate).
      </p>
    </div>

    <div class="card">
      <h2>{copy.saveRecoveryCode}</h2>
      <p class="help-text">{copy.recoveryCodeRiskNote}</p>
      <div class="code-box mono" data-testid="recovery-code" aria-label={copy.recoveryCodeLabel}>
        {#if codeRevealed}
          {activeItem.frozenToken}
        {:else}
          •••••••••••••••••••••••••••••••••••••••••••
        {/if}
      </div>
      <div class="actions" style="margin-top: 0.5rem;">
        <button
          type="button"
          class="btn btn-secondary"
          aria-pressed={codeRevealed}
          onclick={() => (codeRevealed = !codeRevealed)}
        >
          {codeRevealed ? copy.hideCode : copy.revealCode}
        </button>
        <button
          type="button"
          class="btn btn-secondary"
          onclick={() => copyToClipboard(activeItem.frozenToken, 'Recovery code')}
        >
          {copy.copyCode}
        </button>
      </div>
      {#if copyNotice}
        <p class="help-text" style="margin-top: 0.5rem;">{copyNotice}</p>
      {/if}
    </div>

    {#if activeItem.evidence.length > 0}
      <div class="card">
        <h2>Photos (transferred separately from text receipt)</h2>
        <p class="help-text">
          Your written report receipt above remains valid even if any photo upload fails. Photos
          stay private pending review.
        </p>
        <ul class="photo-list">
          {#each activeItem.evidence as photo (photo.clientEvidenceId)}
            <li class="photo-item">
              <div style="flex: 1; min-width: 12rem;">
                <strong>{photo.fileName}</strong> ({formatBytes(photo.bytes)})
                <div style="margin-top: 0.25rem;">
                  <span
                    class={
                      photo.transferState === 'received'
                        ? 'badge badge-ok'
                        : photo.transferState === 'failed' || photo.transferState === 'paused'
                          ? 'badge badge-danger'
                          : 'badge badge-info'
                    }
                  >
                    {photoBadge(photo)}
                  </span>
                </div>
                {#if photo.lastError}
                  <p class="field-error">{photo.lastError}</p>
                {/if}
              </div>
              {#if
                photo.transferState === 'failed' ||
                photo.transferState === 'paused' ||
                photo.transferState === 'pending'
              }
                <div class="actions" style="margin-top: 0;">
                  <button
                    type="button"
                    class="btn btn-primary"
                    disabled={!isOnline || busy}
                    onclick={() => handleAction(() => onRetryPhoto(photo.clientEvidenceId))}
                  >
                    {copy.retryPhoto}
                  </button>
                  <button
                    type="button"
                    class="btn btn-secondary"
                    onclick={() => onDismissPhoto(photo.clientEvidenceId)}
                  >
                    {copy.continueWithoutPhoto}
                  </button>
                </div>
              {/if}
            </li>
          {/each}
        </ul>
      </div>
    {/if}

    <div class="actions">
      <button
        type="button"
        class="btn btn-primary"
        onclick={() => onTrackThisReport(activeItem.receipt!.receipt_id, activeItem.frozenToken)}
      >
        {copy.trackThisReport}
      </button>
      <button type="button" class="btn btn-danger" onclick={() => (askDeleteSaved = true)}>
        {copy.clearSession}
      </button>
    </div>
  {:else if activeItem.status === 'confirmed_refusal'}
    <div class="notice notice-warn" role="alert">
      <p><strong>{copy.stateConfirmedRefusal}</strong></p>
      {#if activeItem.lastMessage}
        <p>{activeItem.lastMessage}</p>
      {/if}
      <p class="help-text" style="margin-bottom: 0;">
        New intake was paused before Resolba created a report. Choose "{copy.resumeSending}" once
        intake reopens.
      </p>
    </div>

    <div class="actions">
      <button
        type="button"
        class="btn btn-primary"
        disabled={!isOnline || busy}
        onclick={() => handleAction(onResumeRefused)}
      >
        {copy.resumeSending}
      </button>
      <button type="button" class="btn btn-danger" onclick={() => (askDeleteSaved = true)}>
        {copy.clearSession}
      </button>
    </div>
  {:else if activeItem.status === 'sending'}
    <div class="notice notice-info" role="status">
      <p><strong>{copy.stateSending}</strong></p>
      <p class="help-text" style="margin-bottom: 0;">
        Keep this tab open until Resolba confirms your receipt.
      </p>
    </div>
  {:else if activeItem.lastErrorCode === 'intake_throttled' && activeItem.nextRetryAt}
    <p role="status">Try again after {formatPhilippineTime(activeItem.nextRetryAt, lang)}.</p>
    <button
      type="button"
      class="btn btn-primary"
      disabled={!isOnline || busy || throttled(activeItem, now)}
      onclick={() => handleAction(onCheckReceipt)}
    >
      {activeItem.intakeMode === 'recover' ? copy.checkForReceipt : copy.sendNow}
    </button>
    <button type="button" class="btn btn-danger" onclick={() => (askDeleteSaved = true)}>
      {copy.clearSession}
    </button>
  {:else if activeItem.status === 'result_unknown'}
    <div class="notice notice-warn" role="alert">
      <p><strong>{copy.stateResultUnknown}</strong></p>
      {#if activeItem.lastErrorCode === 'recovery_unresolved'}
        <p>{copy.recoveryUnresolvedMsg}</p>
      {:else}
        <p>
          Your submission may have reached Resolba before the reply was lost. Keep this tab open and
          choose "{copy.checkForReceipt}" to recover the original receipt without filing twice.
        </p>
      {/if}
      <p class="help-text" style="margin-bottom: 0;">
        Mode locked to <span class="mono">{activeItem.intakeMode}</span> · Attempts:
        {activeItem.attemptNumber}
      </p>
    </div>

    <div class="actions">
      <button
        type="button"
        class="btn btn-primary"
        disabled={!isOnline || busy}
        onclick={() => handleAction(onCheckReceipt)}
      >
        {busy ? copy.stateSending : copy.checkForReceipt}
      </button>
      <button type="button" class="btn btn-danger" onclick={() => (askDeleteSaved = true)}>
        {copy.clearSession}
      </button>
    </div>
  {:else}
    <div class="notice notice-danger" role="alert">
      <p><strong>{copy.stateNeedsAttention}</strong></p>
      {#if activeItem.lastErrorCode === 'operation_conflict'}
        <p>{copy.operationConflictMsg}</p>
      {:else if activeItem.lastMessage}
        <p>{activeItem.lastMessage}</p>
      {:else}
        <p>
          This submission could not complete automatically. Check the status before starting a new
          report.
        </p>
      {/if}
    </div>

    <div class="actions">
      {#if
        activeItem.intakeMode === 'recover' &&
        activeItem.lastErrorCode !== 'operation_conflict' &&
        activeItem.lastErrorCode !== 'credential_retired' &&
        activeItem.lastErrorCode !== 'credential_revoked'
      }
        <button
          type="button"
          class="btn btn-primary"
          disabled={!isOnline || busy}
          onclick={() => handleAction(onCheckReceipt)}
        >
          {copy.checkForReceipt}
        </button>
      {/if}
      <button type="button" class="btn btn-danger" onclick={() => (askDeleteSaved = true)}>
        {copy.clearSession}
      </button>
    </div>
  {/if}

  {#if askDeleteSaved}
    <div class="card" style="margin-top: 1rem;">
      <h3>{copy.clearSession}</h3>
      <p class="help-text">
        Clearing this session removes the in-memory report, recovery code, and previews from this
        tab. Choose whether to also delete saved items on this device.
      </p>
      <div class="actions">
        <button
          type="button"
          class="btn btn-secondary"
          onclick={async () => {
            await onClearSession(false);
            askDeleteSaved = false;
            codeRevealed = false;
          }}
        >
          Clear this tab only
        </button>
        <button
          type="button"
          class="btn btn-danger"
          onclick={async () => {
            await onClearSession(true);
            askDeleteSaved = false;
            codeRevealed = false;
          }}
        >
          Clear tab and delete local device data
        </button>
        <button type="button" class="btn btn-secondary" onclick={() => (askDeleteSaved = false)}>
          Cancel
        </button>
      </div>
    </div>
  {/if}
</section>
