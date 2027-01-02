<script lang="ts">
  import type { SimulatedResolbaClient } from '../lib/simulator';

  interface Props {
    simulator: SimulatedResolbaClient;
    reportCount: number;
    outboundCount: number;
    storageDenied: boolean;
    randomnessDisabled: boolean;
    lastReceiptId: string | null;
    onSyncFaults: () => void;
    onToggleStorageDenied: (val: boolean) => void;
    onToggleRandomnessDisabled: (val: boolean) => void;
    onResetSimulator: () => void;
  }

  let {
    simulator,
    reportCount,
    outboundCount,
    storageDenied,
    randomnessDisabled,
    lastReceiptId,
    onSyncFaults,
    onToggleStorageDenied,
    onToggleRandomnessDisabled,
    onResetSimulator,
  }: Props = $props();

  let actionNote = $state<string | null>(null);

  function toggleBool(
    key:
      | 'offline'
      | 'dropNextSubmitReplyAfterCommit'
      | 'intakePaused'
      | 'replayUnavailable'
      | 'throttleNextIntake'
      | 'lookupUnavailable'
      | 'retireCategoryDefect'
      | 'exportEditionMismatch',
    val: boolean,
  ) {
    simulator.faults[key] = val;
    onSyncFaults();
  }

  function advanceLastToRepairClaim() {
    if (!lastReceiptId) {
      actionNote = 'Submit a fictional report first to test repair claim confirmation/dispute.';
      return;
    }
    const ok = simulator.advanceReportForTest(lastReceiptId, {
      triageState: 'linked',
      processingState: 'agency_closed',
      disposition: 'fixed',
      verificationState: 'pending',
      claimRef: 'demo-claim-A',
      safeMessage: 'Fictional district office reported the railing repaired.',
      eventSummary: 'Office reported repair complete (fictional claim demo-claim-A).',
    });
    actionNote = ok
      ? `Advanced ${lastReceiptId} to agency_closed (fixed) with claim_ref demo-claim-A.`
      : 'Could not find that receipt in the local simulator.';
    onSyncFaults();
  }
</script>

<details class="harness-drawer">
  <summary>
    B25 / January Demo Simulator Controls (Fictional local responses · Reports: {reportCount} ·
    Outbound agency messages: {outboundCount})
  </summary>

  <p class="help-text" style="margin-top: 0.5rem;">
    Use these controls to reproduce the January demonstration and C01–C41 client scenarios locally
    without a backend or live partner endpoint.
  </p>

  <div class="harness-grid">
    <div class="checkbox-row">
      <input
        id="sim-offline"
        type="checkbox"
        checked={simulator.faults.offline}
        onchange={(e) => toggleBool('offline', e.currentTarget.checked)}
      />
      <label for="sim-offline">Simulate offline connection</label>
    </div>

    <div class="checkbox-row">
      <input
        id="sim-drop-reply"
        type="checkbox"
        checked={simulator.faults.dropNextSubmitReplyAfterCommit}
        onchange={(e) => toggleBool('dropNextSubmitReplyAfterCommit', e.currentTarget.checked)}
      />
      <label for="sim-drop-reply">
        Drop next submit reply AFTER server commit (January Demo / C03 / C28)
      </label>
    </div>

    <div class="checkbox-row">
      <input
        id="sim-intake-paused"
        type="checkbox"
        checked={simulator.faults.intakePaused}
        onchange={(e) => toggleBool('intakePaused', e.currentTarget.checked)}
      />
      <label for="sim-intake-paused">
        Pause new intake — 503 intake_paused (January Demo / C41; valid recovery still succeeds)
      </label>
    </div>

    <div class="checkbox-row">
      <input
        id="sim-replay-unavailable"
        type="checkbox"
        checked={simulator.faults.replayUnavailable}
        onchange={(e) => toggleBool('replayUnavailable', e.currentTarget.checked)}
      />
      <label for="sim-replay-unavailable">
        Replay ledger unavailable — 503 replay_unavailable (Phase 6.5 Finding 1)
      </label>
    </div>

    <div class="checkbox-row">
      <input
        id="sim-throttle"
        type="checkbox"
        checked={simulator.faults.throttleNextIntake}
        onchange={(e) => toggleBool('throttleNextIntake', e.currentTarget.checked)}
      />
      <label for="sim-throttle">
        Throttle next intake — 429 intake_throttled (Retry-After: 5s)
      </label>
    </div>

    <div class="checkbox-row">
      <input
        id="sim-lookup-down"
        type="checkbox"
        checked={simulator.faults.lookupUnavailable}
        onchange={(e) => toggleBool('lookupUnavailable', e.currentTarget.checked)}
      />
      <label for="sim-lookup-down">Project lookup unavailable — 503 (C30 unmatched intake)</label>
    </div>

    <div class="checkbox-row">
      <input
        id="sim-storage-denied"
        type="checkbox"
        checked={storageDenied}
        onchange={(e) => onToggleStorageDenied(e.currentTarget.checked)}
      />
      <label for="sim-storage-denied">Simulate browser storage denied (C26)</label>
    </div>

    <div class="checkbox-row">
      <input
        id="sim-no-random"
        type="checkbox"
        checked={randomnessDisabled}
        onchange={(e) => onToggleRandomnessDisabled(e.currentTarget.checked)}
      />
      <label for="sim-no-random">Simulate Web Crypto randomness unavailable (F03 / C28)</label>
    </div>

    <div class="checkbox-row">
      <input
        id="sim-withdraw"
        type="checkbox"
        checked={simulator.faults.withdrawnPublicIds.includes('bridge-one')}
        onchange={(e) => {
          simulator.faults.withdrawnPublicIds = e.currentTarget.checked ? ['bridge-one'] : [];
          onSyncFaults();
        }}
      />
      <label for="sim-withdraw">Withdraw public case "bridge-one" (C13 / C40)</label>
    </div>

    <div class="field" style="margin-top: 0.4rem;">
      <label for="sim-photo-fault">Next photo transfer fault (C05 / C29)</label>
      <select
        id="sim-photo-fault"
        value={simulator.faults.failNextUpload}
        onchange={(e) => {
          simulator.faults.failNextUpload = e.currentTarget.value as
            | 'none'
            | 'interrupt'
            | 'expire'
            | 'reject_corrupt';
          onSyncFaults();
        }}
      >
        <option value="none">None (normal transfer)</option>
        <option value="interrupt">Interrupt upload (network drop)</option>
        <option value="expire">Expire upload session (410 — renew same ID)</option>
        <option value="reject_corrupt">Reject file in quarantine (422)</option>
      </select>
    </div>

    <div class="actions">
      <button type="button" class="btn btn-secondary" onclick={advanceLastToRepairClaim}>
        Simulate repair claim on last receipt (C10)
      </button>
      <button
        type="button"
        class="btn btn-danger"
        onclick={() => {
          onResetSimulator();
          actionNote = 'Simulated fictional reports cleared (0 reports, 0 outbound messages).';
        }}
      >
        Reset simulated reports
      </button>
    </div>

    {#if actionNote}
      <p class="help-text" role="status">{actionNote}</p>
    {/if}
  </div>
</details>
