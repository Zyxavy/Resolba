<script lang="ts">
  import type { CopyBundle } from '../lib/i18n';
  import { formatPhilippineTime } from '../lib/time';
  import type { DraftRecord, Language, OutboxRecord } from '../lib/types';

  import { throttled } from '../lib/intake-state';

  interface Props {
    now: number;
    copy: CopyBundle;
    lang: Language;
    drafts: DraftRecord[];
    outbox: OutboxRecord[];
    abandonedDraftIds: string[];
    storageWarning: string | null;
    isOnline: boolean;
    onEditDraft: (draft: DraftRecord) => void;
    onDeleteDraft: (id: string) => Promise<void>;
    onSendOutboxItem: (id: string) => Promise<void>;
    onResumeRefusedItem: (id: string) => Promise<void>;
    onCancelQueuedItem: (item: OutboxRecord) => Promise<void>;
    onOpenReceipt: (item: OutboxRecord) => void;
    onDeleteOutboxItem: (id: string) => Promise<void>;
    onClearAllLocal: () => Promise<void>;
  }

  let {
    now,
    copy,
    lang,
    drafts,
    outbox,
    abandonedDraftIds,
    storageWarning,
    isOnline,
    onEditDraft,
    onDeleteDraft,
    onSendOutboxItem,
    onResumeRefusedItem,
    onCancelQueuedItem,
    onOpenReceipt,
    onDeleteOutboxItem,
    onClearAllLocal,
  }: Props = $props();

  let actionError = $state('');
  let confirmClearAll = $state(false);
  let busyId = $state<string | null>(null);

  const pendingOutboxCount = $derived(outbox.filter((item) => item.status !== 'received').length);

  function statusLabel(item: OutboxRecord): string {
    switch (item.status) {
      case 'queued':
        return copy.stateQueued;
      case 'sending':
        return copy.stateSending;
      case 'confirmed_refusal':
        return copy.stateConfirmedRefusal;
      case 'result_unknown':
        return copy.stateResultUnknown;
      case 'needs_attention':
        return copy.stateNeedsAttention;
      case 'received':
        return copy.stateReceived;
    }
  }

  function badgeClass(item: OutboxRecord): string {
    switch (item.status) {
      case 'received':
        return 'badge badge-ok';
      case 'confirmed_refusal':
      case 'result_unknown':
        return 'badge badge-warn';
      case 'needs_attention':
        return 'badge badge-danger';
      default:
        return 'badge badge-info';
    }
  }

  async function runAction(id: string, fn: () => Promise<void>) {
    busyId = id;
    try {
      actionError = '';
      await fn();
    } catch {
      actionError = 'Could not update the saved report. Reload to check its current state.';
    } finally {
      busyId = null;
    }
  }
</script>

<section aria-labelledby="saved-h1">
  {#if actionError}<p role="alert">{actionError}</p>{/if}
  <h1 id="saved-h1" tabindex="-1">{copy.navSaved}</h1>

  {#if storageWarning}
    <div class="notice notice-warn" role="alert">{storageWarning}</div>
  {/if}

  {#if abandonedDraftIds.length > 0}
    <div class="notice notice-warn" role="status">
      You have {abandonedDraftIds.length} unsent draft(s) older than 7 days. Review or delete them
      if they are no longer needed.
    </div>
  {/if}

  <p class="help-text">
    Drafts stay on this device and are never sent automatically when you reconnect. Queued items
    show how many are waiting to send ({pendingOutboxCount} waiting).
  </p>

  <h2>Drafts ({drafts.length})</h2>
  {#if drafts.length === 0}
    <p class="help-text">No local drafts saved on this device.</p>
  {:else}
    {#each drafts as draft (draft.id)}
      <article class="card">
        <div class="row-inline" style="justify-content: space-between;">
          <span class="badge">{copy.stateDraft}</span>
          <span class="help-text" style="margin: 0;">
            Updated: {formatPhilippineTime(draft.updatedAt, lang)}
          </span>
        </div>
        <p style="margin-top: 0.5rem;">
          <strong>{draft.fields.siteContext || draft.fields.projectKey || 'Untitled draft'}</strong>
        </p>
        <p>{draft.fields.description || '(No description yet)'}</p>
        {#if abandonedDraftIds.includes(draft.id)}
          <p class="help-text">Older than 7 days — review or remove.</p>
        {/if}
        <div class="actions">
          <button type="button" class="btn btn-primary" onclick={() => onEditDraft(draft)}>
            Edit draft
          </button>
          <button
            type="button"
            class="btn btn-danger"
            disabled={busyId === draft.id}
            onclick={() => runAction(draft.id, () => onDeleteDraft(draft.id))}
          >
            Delete draft
          </button>
        </div>
      </article>
    {/each}
  {/if}

  <h2>Queued and pending submissions ({outbox.length})</h2>
  {#if outbox.length === 0}
    <p class="help-text">No queued or pending submissions saved on this device.</p>
  {:else}
    {#each outbox as item (item.id)}
      <article class="card">
        <div class="row-inline" style="justify-content: space-between;">
          <span class={badgeClass(item)}>{statusLabel(item)}</span>
          <span class="help-text" style="margin: 0;">
            Mode: <span class="mono">{item.intakeMode}</span> · Attempts: {item.attemptNumber}
          </span>
        </div>

        <p style="margin-top: 0.5rem;">
          <strong>
            {item.frozenBody.site_context ??
              (item.frozenBody.source_reference
                ? `${item.frozenBody.source_reference.dataset}/${item.frozenBody.source_reference.project}`
                : (item.frozenBody.claimed_contract_ref ?? 'Report'))}
          </strong>
        </p>
        <p>{item.frozenBody.description}</p>

        {#if item.lastErrorCode === 'recovery_unresolved'}
          <p class="notice notice-warn">{copy.recoveryUnresolvedMsg}</p>
        {:else if item.lastErrorCode === 'operation_conflict'}
          <p class="notice notice-danger">{copy.operationConflictMsg}</p>
        {:else if item.lastMessage}
          <p class="help-text">{item.lastMessage}</p>
        {/if}

        {#if item.nextRetryAt && item.status !== 'received'}
          <p class="help-text">
            Next foreground retry after: {formatPhilippineTime(item.nextRetryAt, lang)}
          </p>
        {/if}

        <div class="actions">
          {#if
            item.status === 'queued' ||
            (item.status === 'needs_attention' &&
              item.intakeMode === 'submit' &&
              item.lastErrorCode === 'intake_throttled')
          }
            <button
              type="button"
              class="btn btn-primary"
              disabled={!isOnline || busyId === item.id || throttled(item, now)}
              onclick={() => runAction(item.id, () => onSendOutboxItem(item.id))}
            >
              {copy.sendNow}
            </button>
            {#if item.status === 'queued' && !item.hasAttempted}
              <button
                type="button"
                class="btn btn-secondary"
                disabled={busyId === item.id}
                onclick={() => runAction(item.id, () => onCancelQueuedItem(item))}
              >
                {copy.cancelSending}
              </button>
            {/if}
          {:else if item.status === 'confirmed_refusal'}
            <button
              type="button"
              class="btn btn-primary"
              disabled={!isOnline || busyId === item.id || throttled(item, now)}
              onclick={() => runAction(item.id, () => onResumeRefusedItem(item.id))}
            >
              {copy.resumeSending}
            </button>
          {:else if item.status === 'result_unknown'}
            <button
              type="button"
              class="btn btn-primary"
              disabled={!isOnline || busyId === item.id || throttled(item, now)}
              onclick={() => runAction(item.id, () => onSendOutboxItem(item.id))}
            >
              {copy.checkForReceipt}
            </button>
          {:else if
            item.status === 'needs_attention' &&
            item.intakeMode === 'recover' &&
            item.lastErrorCode !== 'operation_conflict' &&
            item.lastErrorCode !== 'credential_retired' &&
            item.lastErrorCode !== 'credential_revoked'
          }
            <button
              type="button"
              class="btn btn-primary"
              disabled={!isOnline || busyId === item.id || throttled(item, now)}
              onclick={() => runAction(item.id, () => onSendOutboxItem(item.id))}
            >
              {copy.checkForReceipt}
            </button>
          {:else if item.status === 'received' && item.receipt}
            <button type="button" class="btn btn-primary" onclick={() => onOpenReceipt(item)}>
              View receipt
            </button>
          {/if}

          <button
            type="button"
            class="btn btn-danger"
            disabled={busyId === item.id}
            onclick={() => runAction(item.id, () => onDeleteOutboxItem(item.id))}
          >
            Delete from device
          </button>
        </div>
      </article>
    {/each}
  {/if}

  {#if drafts.length > 0 || outbox.length > 0}
    <div class="card" style="margin-top: 1.5rem;">
      <h3>Device privacy cleanup</h3>
      <p class="help-text">{copy.clearLocalWarning}</p>
      {#if !confirmClearAll}
        <button type="button" class="btn btn-danger" onclick={() => (confirmClearAll = true)}>
          {copy.clearAllLocal}
        </button>
      {:else}
        <div class="notice notice-danger" role="alert">
          <p>
            <strong>
              Confirm permanent removal of all drafts, queued items, and local photo copies?
            </strong>
          </p>
          <div class="actions">
            <button
              type="button"
              class="btn btn-danger"
              onclick={async () => {
                await onClearAllLocal();
                confirmClearAll = false;
              }}
            >
              Yes, clear all local data
            </button>
            <button
              type="button"
              class="btn btn-secondary"
              onclick={() => (confirmClearAll = false)}
            >
              Cancel
            </button>
          </div>
        </div>
      {/if}
    </div>
  {/if}
</section>
