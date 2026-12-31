<script lang="ts">
  import type { ResolbaApiClient } from '../lib/api-client';
  import { generateOperationKey, isValidReceiptId } from '../lib/crypto';
  import type { CopyBundle } from '../lib/i18n';
  import { formatPhilippineTime } from '../lib/time';
  import type { FollowUpKind, Language, PrivateStatus } from '../lib/types';

  interface Props {
    copy: CopyBundle;
    lang: Language;
    client: ResolbaApiClient;
    initialReceiptId?: string;
    initialToken?: string;
    onOpenPublicCase: (publicId: string) => void;
    onClearSession: (alsoDeleteSaved: boolean) => Promise<void>;
    onAnnounce: (msg: string) => void;
  }

  let {
    copy,
    lang,
    client,
    initialReceiptId = '',
    initialToken = '',
    onOpenPublicCase,
    onClearSession,
    onAnnounce,
  }: Props = $props();

  let receiptIdInput = $state('');
  let tokenInput = $state('');
  let loading = $state(false);
  let errorMsg = $state<string | null>(null);
  let status = $state<PrivateStatus | null>(null);

  // Follow-up state
  let followUpKind = $state<FollowUpKind>('clarification');
  let followUpText = $state('');
  let draftReceipt = $state('');
  let claim = $state<{ ref: string; date: string }>();
  let followUpBusy = $state(false);
  let followUpMsg = $state<string | null>(null);
  let followUpErr = $state<string | null>(null);
  let askDeleteSaved = $state(false);

  $effect(() => {
    if (initialReceiptId && !receiptIdInput) {
      receiptIdInput = initialReceiptId;
    }
    if (initialToken && !tokenInput) {
      tokenInput = initialToken;
    }
  });

  const canConfirmOrDispute = $derived(
    Boolean(
      status &&
        status.processing_state === 'agency_closed' &&
        status.disposition === 'fixed' &&
        status.claim_ref && status.claim_recorded_at && claim,
    ),
  );

  async function handleTrackSubmit(event: Event) {
    event.preventDefault();
    errorMsg = null;
    followUpMsg = null;
    followUpErr = null;
    status = null;

    const trimmedRef = receiptIdInput.trim();
    const trimmedToken = tokenInput.trim();
    if (!isValidReceiptId(trimmedRef) || !trimmedToken) {
      errorMsg = copy.trackErrorGeneric;
      return;
    }

    loading = true;
    const res = await client.getPrivateReportStatus(trimmedRef, trimmedToken);
    loading = false;

    if (!res.ok || !res.data) {
      // Never reveal which credential failed (ux.md, C04)
      errorMsg = copy.trackErrorGeneric;
      return;
    }

    if (draftReceipt !== trimmedRef) {
      followUpText = '';
      followUpKind = 'clarification';
      draftReceipt = trimmedRef;
    }
    status = res.data;
    if (!followUpText.trim() || !claim) {
      claim = status.claim_ref && status.claim_recorded_at && Number.isFinite(Date.parse(status.claim_recorded_at))
        ? { ref: status.claim_ref, date: status.claim_recorded_at } : undefined;
    }
    onAnnounce('Private report status loaded.');
  }

  async function handleFollowUpSubmit(event: Event) {
    event.preventDefault();
    if (!status || followUpBusy) return;
    followUpErr = null;
    followUpMsg = null;

    if (!/\S/.test(followUpText)) {
      followUpErr = 'Describe your observation or correction before sending.';
      return;
    }

    const isRepairResponse = followUpKind === 'confirmation' || followUpKind === 'dispute';
    if (isRepairResponse && (!claim || !canConfirmOrDispute)) {
      followUpErr = 'A valid repair claim reference is required to confirm or dispute a repair.';
      return;
    }

    followUpBusy = true;
    const res = await client.addFollowUp(
      status.receipt_id,
      tokenInput.trim(),
      generateOperationKey(),
      {
        kind: followUpKind,
        text: followUpText.trim(),
        ...(isRepairResponse && claim ? { claim_ref: claim.ref } : {}),
      },
    );
    followUpBusy = false;

    if (!res.ok) {
      followUpErr =
        res.error?.message ??
        'Could not record your follow-up. If the repair claim changed, submit a clarification instead.';
      return;
    }

    followUpText = '';
    followUpMsg = copy.followUpSubmittedMsg;
    onAnnounce(copy.followUpSubmittedMsg);

    followUpKind = 'clarification';
    const refreshed = await client.getPrivateReportStatus(status.receipt_id, tokenInput.trim());
    if (refreshed.ok && refreshed.data) {
      status = refreshed.data;
      claim = status.claim_ref && status.claim_recorded_at
        ? { ref: status.claim_ref, date: status.claim_recorded_at } : undefined;
    }
  }

  function handleLocalClear() {
    receiptIdInput = '';
    tokenInput = '';
    status = null;
    errorMsg = null;
    followUpText = '';
    followUpMsg = null;
    followUpErr = null;
    claim = undefined;
    draftReceipt = '';
    followUpKind = 'clarification';
  }
</script>

<section aria-labelledby="track-h1">
  <h1 id="track-h1" tabindex="-1">{copy.trackHeading}</h1>

  <p class="help-text">
    Enter your 22-character receipt reference and private recovery code. The recovery code is sent only in the private request header and never added to the page address.
  </p>

  <form class="card" novalidate onsubmit={handleTrackSubmit}>
    <div class="field">
      <label for="track-receipt-id">{copy.receiptReferenceLabel}</label>
      <input
        id="track-receipt-id"
        type="text"
        autocomplete="off"
        spellcheck="false"
        bind:value={receiptIdInput}
      />
    </div>

    <div class="field">
      <label for="track-token">{copy.recoveryCodeLabel}</label>
      <input
        id="track-token"
        type="password"
        autocomplete="off"
        spellcheck="false"
        bind:value={tokenInput}
      />
    </div>

    {#if errorMsg}
      <p class="notice notice-danger" role="alert">{errorMsg}</p>
    {/if}

    <div class="actions">
      <button type="submit" class="btn btn-primary" disabled={loading}>
        {loading ? 'Checking…' : copy.trackButton}
      </button>
      <button type="button" class="btn btn-danger" onclick={() => (askDeleteSaved = true)}>
        {copy.clearSession}
      </button>
    </div>
  </form>

  {#if status}
    <div class="card">
      <h2>Private status</h2>
      <p>
        <strong>Reference:</strong> <span class="mono">{status.receipt_id}</span>
      </p>
      <p>
        <strong>Review state:</strong> <span class="badge badge-info">{status.triage_state}</span>
      </p>

      {#if status.safe_message}
        <div class="notice notice-info">
          <strong>Reviewer note:</strong> {status.safe_message}
        </div>
      {/if}

      {#if status.processing_state}
        <p>
          <strong>Office status:</strong>{' '}
          <span class="badge">
            {status.processing_state === 'agency_closed' && status.disposition === 'fixed'
              ? copy.agencyReportsFixed
              : status.processing_state}
          </span>
        </p>
      {/if}

      {#if status.verification_state && status.verification_state !== 'not_applicable'}
        <p>
          <strong>Independent verification:</strong>{' '}
          <span
            class={status.verification_state === 'confirmed'
              ? 'badge badge-ok'
              : 'badge badge-warn'}
          >
            {status.verification_state === 'pending'
              ? copy.independentCheckPending
              : status.verification_state === 'confirmed'
                ? copy.independentConfirmed
                : status.verification_state}
          </span>
        </p>
      {/if}

      {#if status.public_case_id}
        <p>
          <button
            type="button"
            class="btn btn-secondary"
            onclick={() => onOpenPublicCase(status!.public_case_id!)}
          >
            View linked public case ({status.public_case_id})
          </button>
        </p>
      {/if}

      <h3>Reviewed timeline</h3>
      {#if status.timeline.length === 0}
        <p class="help-text">{copy.noUpdatesYet}</p>
      {:else}
        <ol class="timeline">
          {#each status.timeline as ev, idx (idx)}
            <li>
              <div class="help-text" style="margin-bottom: 0.15rem;">
                {formatPhilippineTime(ev.recorded_at, lang)}
                {#if ev.organization}
                  · {ev.organization}
                {/if}
              </div>
              <div>{ev.summary}</div>
            </li>
          {/each}
        </ol>
      {/if}
    </div>

    <form class="card" novalidate onsubmit={handleFollowUpSubmit}>
      <h2>{copy.followUpHeading}</h2>
      <p class="help-text">
        Follow-ups enter private review and preserve your original submission. Only an independent assessment can confirm a repair.
      </p>

      {#if canConfirmOrDispute && claim}
        <div class="notice notice-info">
          Responding to repair claim <span class="mono">{claim.ref}</span> recorded {formatPhilippineTime(claim.date, lang)}. If a newer repair claim is issued, your observation stays tied to this claim for clarification.
        </div>
      {/if}

      <fieldset>
        <legend>Follow-up type</legend>
        <div class="radio-row">
          <input
            id="fu-clarification"
            type="radio"
            name="followUpKind"
            value="clarification"
            bind:group={followUpKind}
          />
          <label for="fu-clarification">{copy.clarificationKind}</label>
        </div>
        <div class="radio-row">
          <input
            id="fu-correction"
            type="radio"
            name="followUpKind"
            value="correction"
            bind:group={followUpKind}
          />
          <label for="fu-correction">{copy.correctionKind}</label>
        </div>
        <div class="radio-row">
          <input
            id="fu-appeal"
            type="radio"
            name="followUpKind"
            value="appeal"
            bind:group={followUpKind}
          />
          <label for="fu-appeal">{copy.appealKind}</label>
        </div>
        {#if canConfirmOrDispute}
          <div class="radio-row">
            <input
              id="fu-confirm"
              type="radio"
              name="followUpKind"
              value="confirmation"
              bind:group={followUpKind}
            />
            <label for="fu-confirm">{copy.confirmRepair}</label>
          </div>
          <div class="radio-row">
            <input
              id="fu-dispute"
              type="radio"
              name="followUpKind"
              value="dispute"
              bind:group={followUpKind}
            />
            <label for="fu-dispute">{copy.disputeRepair}</label>
          </div>
        {/if}
      </fieldset>

      <div class="field">
        <label for="fu-text">What did you observe?</label>
        <textarea id="fu-text" rows="3" bind:value={followUpText}></textarea>
      </div>

      {#if followUpErr}
        <p class="field-error" role="alert">{followUpErr}</p>
      {/if}
      {#if followUpMsg}
        <p class="notice notice-ok" role="status">{followUpMsg}</p>
      {/if}

      <button type="submit" class="btn btn-primary" disabled={followUpBusy}>
        {followUpBusy ? 'Sending…' : 'Send follow-up'}
      </button>
    </form>
  {/if}

  {#if askDeleteSaved}
    <div class="card">
      <h3>{copy.clearSession}</h3>
      <p class="help-text">
        Clears the reference, recovery code, and private timeline from this tab. Choose whether to also delete locally saved drafts and queues.
      </p>
      <div class="actions">
        <button
          type="button"
          class="btn btn-secondary"
          onclick={async () => {
            handleLocalClear();
            await onClearSession(false);
            askDeleteSaved = false;
          }}
        >
          Clear this tab only
        </button>
        <button
          type="button"
          class="btn btn-danger"
          onclick={async () => {
            handleLocalClear();
            await onClearSession(true);
            askDeleteSaved = false;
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
