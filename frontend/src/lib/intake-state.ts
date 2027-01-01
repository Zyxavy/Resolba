/**
 * Offline intake & receipt recovery decision rules implementing
 * docs/technical/offline-protocol.md#decide-what-to-send-next.
 */

import { isValidReceiptId } from './crypto';
import type { ApiResponse, OutboxRecord, Receipt } from './types';

export function validReceipt(value: unknown): value is Receipt {
  if (!value || typeof value !== 'object' || Object.keys(value).length !== 3) return false;
  const r = value as Partial<Receipt>;
  if (
    typeof r.receipt_id !== 'string' ||
    !isValidReceiptId(r.receipt_id) ||
    typeof r.triage_state !== 'string' ||
    !['received', 'under_review', 'linked', 'needs_information', 'rejected', 'referred'].includes(
      r.triage_state,
    ) ||
    typeof r.received_at !== 'string'
  )
    return false;
  const date = r.received_at;
  return (
    /^\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/i.test(
      date,
    ) &&
    Number.isFinite(Date.parse(date)) &&
    new Date(date.slice(0, 10)).toISOString().startsWith(date.slice(0, 10))
  );
}

export function throttled(item: OutboxRecord, now: number): boolean {
  return (
    item.lastErrorCode === 'intake_throttled' &&
    !!item.nextRetryAt &&
    Date.parse(item.nextRetryAt) > now
  );
}

export const MAX_CONSECUTIVE_AUTO_RETRIES = 5;
export const MIN_BACKOFF_SECONDS = 2;
export const MAX_BACKOFF_SECONDS = 300; // 5 minutes

export function computeNextRetryDelaySeconds(
  consecutiveFailures: number,
  retryAfterSeconds?: number,
  jitterFactor = Math.random(),
): number {
  const exponent = Math.max(0, consecutiveFailures - 1);
  const base = Math.min(MAX_BACKOFF_SECONDS, MIN_BACKOFF_SECONDS * 2 ** exponent);
  // Small random variation (±20%), clamped to [2s, 5m]
  const clampedJitter = Math.max(0, Math.min(1, jitterFactor));
  const varied = Math.round(base * (0.8 + clampedJitter * 0.4));
  const bounded = Math.max(MIN_BACKOFF_SECONDS, Math.min(MAX_BACKOFF_SECONDS, varied));
  if (
    typeof retryAfterSeconds === 'number' &&
    Number.isFinite(retryAfterSeconds) &&
    retryAfterSeconds > bounded
  ) {
    return Math.ceil(retryAfterSeconds);
  }
  return bounded;
}

/**
 * Transitions an outbox record immediately BEFORE sending over the network.
 * Recording uncertainty before transmission guarantees that a crash or dropped
 * reply never silently re-runs `Intake-Mode: submit` (offline-protocol.md).
 */
export function markAttemptStarting(
  record: OutboxRecord,
  nowIso: string,
): {
  updated: OutboxRecord;
  modeToSend: 'submit' | 'recover';
  attemptNumber: number;
} {
  // Can use `submit` ONLY if this operation has never been ambiguously attempted
  // and does not require a manual resume click that wasn't performed.
  const modeToSend: 'submit' | 'recover' =
    record.hasAttempted || record.intakeMode === 'recover' ? 'recover' : 'submit';

  const attemptNumber = record.attemptNumber + 1;

  const updated: OutboxRecord = {
    ...record,
    status: 'sending',
    // Persisted immediately as uncertain (`recover` + `hasAttempted: true`) before wire send
    intakeMode: 'recover',
    hasAttempted: true,
    requiresManualResume: false,
    attemptNumber,
    nextRetryAt: null,
    updatedAt: nowIso,
  };

  return { updated, modeToSend, attemptNumber };
}

/**
 * Explicitly authorizes resuming a confirmed `intake_paused` refusal (`C41`, Phase 6.5 Finding 1).
 * Only valid when the record is in `confirmed_refusal` with `intakeMode === 'submit'`.
 */
export function authorizeManualResume(record: OutboxRecord, nowIso: string): OutboxRecord {
  if (record.status !== 'confirmed_refusal' || record.intakeMode !== 'submit') {
    return record;
  }
  return {
    ...record,
    status: 'queued',
    requiresManualResume: false,
    hasAttempted: false,
    nextRetryAt: null,
    updatedAt: nowIso,
  };
}

/**
 * Applies a server or transport outcome to the current outbox record.
 * Strictly ignores late responses from earlier attempts (`attemptNumber < record.attemptNumber`).
 */
export function applySubmitOutcome(
  record: OutboxRecord,
  sentAttemptNumber: number,
  sentMode: 'submit' | 'recover',
  response: ApiResponse<Receipt>,
  nowMs: number,
  jitterFactor = Math.random(),
): OutboxRecord {
  const nowIso = new Date(nowMs).toISOString();

  // Ignore stale/late refusals or outcomes from older attempts (Phase 6.5 Finding 1)
  if (sentAttemptNumber < record.attemptNumber) {
    return record;
  }

  // Already confirmed received — never overwrite a valid receipt
  if (record.status === 'received' && record.receipt) {
    return record;
  }

  // Valid HTTPS/API receipt confirmation (201 created or 200 recovered)
  if (
    response.ok &&
    (response.status === 200 || (sentMode === 'submit' && response.status === 201)) &&
    validReceipt(response.data)
  ) {
    return {
      ...record,
      status: 'received',
      receipt: response.data,
      consecutiveFailures: 0,
      nextRetryAt: null,
      lastErrorCode: null,
      lastMessage: null,
      requiresManualResume: false,
      updatedAt: nowIso,
    };
  }

  const code = response.error?.code ?? null;
  const failures = record.consecutiveFailures + 1;

  // 1. Confirmed refusal of a new submit during an intake pause (503 + intake_paused)
  // Only an unambiguous `submit` attempt can restore permission to `submit` (never a `recover`!).
  if (response.status === 503 && code === 'intake_paused' && sentMode === 'submit') {
    return {
      ...record,
      status: 'confirmed_refusal',
      intakeMode: 'submit',
      hasAttempted: false,
      requiresManualResume: true,
      consecutiveFailures: 0,
      nextRetryAt: null,
      lastErrorCode: 'intake_paused',
      lastMessage: response.error?.message ?? null,
      updatedAt: nowIso,
    };
  }

  // 2. Throttled (429 + intake_throttled): refused before writing; preserve PRIOR mode!
  if (
    response.status === 429 &&
    code === 'intake_throttled' &&
    response.retryAfterSeconds !== undefined
  ) {
    const delaySec = computeNextRetryDelaySeconds(
      failures,
      response.retryAfterSeconds,
      jitterFactor,
    );
    const shouldPauseAuto = failures >= MAX_CONSECUTIVE_AUTO_RETRIES;
    return {
      ...record,
      status: shouldPauseAuto
        ? 'needs_attention'
        : sentMode === 'submit'
          ? 'queued'
          : 'result_unknown',
      intakeMode: sentMode,
      hasAttempted: sentMode === 'recover',
      requiresManualResume: false,
      consecutiveFailures: failures,
      nextRetryAt: new Date(nowMs + delaySec * 1000).toISOString(),
      lastErrorCode: 'intake_throttled',
      lastMessage: response.error?.message ?? null,
      updatedAt: nowIso,
    };
  }

  // 3. Replay history unavailable (503 + replay_unavailable): stop automatic sends, stay `recover`
  if (response.status === 503 && code === 'replay_unavailable') {
    return {
      ...record,
      status: 'needs_attention',
      intakeMode: 'recover',
      hasAttempted: true,
      requiresManualResume: false,
      consecutiveFailures: failures,
      nextRetryAt: null,
      lastErrorCode: 'replay_unavailable',
      lastMessage: response.error?.message ?? null,
      updatedAt: nowIso,
    };
  }

  // 4. Recovery unresolved (409 + recovery_unresolved): keep available for another check, NEVER auto-submit
  if (response.status === 409 && code === 'recovery_unresolved') {
    return {
      ...record,
      status: 'result_unknown',
      intakeMode: 'recover',
      hasAttempted: true,
      requiresManualResume: false,
      consecutiveFailures: failures,
      nextRetryAt: null,
      lastErrorCode: 'recovery_unresolved',
      lastMessage: response.error?.message ?? null,
      updatedAt: nowIso,
    };
  }

  // 5. Operation conflict (409) or retired/revoked credential (410): stop, require user review
  if (response.status === 409 || response.status === 410) {
    return {
      ...record,
      status: 'needs_attention',
      intakeMode: 'recover',
      hasAttempted: true,
      requiresManualResume: false,
      consecutiveFailures: failures,
      nextRetryAt: null,
      lastErrorCode:
        code ?? (response.status === 410 ? 'credential_retired' : 'operation_conflict'),
      lastMessage: response.error?.message ?? null,
      updatedAt: nowIso,
    };
  }

  // 6. Client validation errors (400 / 422) on an unambiguous first submit mean no record was created
  if (
    (response.status === 400 || response.status === 422) &&
    code === 'validation_error' &&
    sentMode === 'submit'
  ) {
    return {
      ...record,
      status: 'needs_attention',
      intakeMode: 'submit',
      hasAttempted: false,
      requiresManualResume: false,
      consecutiveFailures: failures,
      nextRetryAt: null,
      lastErrorCode: code ?? 'validation_error',
      lastMessage: response.error?.message ?? null,
      updatedAt: nowIso,
    };
  }

  // 7. Lost reply, timeout, unexpected status, or unrecognized error body (including unrecognized 503):
  // Preserve uncertainty; use ONLY `recover`.
  const delaySec = computeNextRetryDelaySeconds(failures, response.retryAfterSeconds, jitterFactor);
  const shouldPauseAuto = failures >= MAX_CONSECUTIVE_AUTO_RETRIES;

  return {
    ...record,
    status: shouldPauseAuto ? 'needs_attention' : 'result_unknown',
    intakeMode: 'recover',
    hasAttempted: true,
    requiresManualResume: false,
    consecutiveFailures: failures,
    nextRetryAt: shouldPauseAuto ? null : new Date(nowMs + delaySec * 1000).toISOString(),
    lastErrorCode:
      code ?? (response.networkError ? 'network_uncertain' : `http_${response.status}`),
    lastMessage: response.error?.message ?? null,
    updatedAt: nowIso,
  };
}
