// @vitest-environment node

import { describe, expect, it } from 'vitest';
import { generateOperationKey, generateReportToken } from '../src/lib/crypto';
import {
  applySubmitOutcome,
  authorizeManualResume,
  computeNextRetryDelaySeconds,
  markAttemptStarting,
  validReceipt,
} from '../src/lib/intake-state';
import { SimulatedResolbaClient } from '../src/lib/simulator';
import type { OutboxRecord, ReportInput } from '../src/lib/types';

const FIXTURE_A =
  '{"category":"defect","description":"Loose railing","source_reference":{"dataset":"dpwh","project":"00042","portal":"example-portal"},"observed_at":"2026-12-20T08:00:00+08:00"}';

const FIXTURE_B = `{
  "observed_at": "2026-12-20T08:00:00+08:00",
  "source_reference": {"portal":"example-portal","project":"00042","dataset":"dpwh"},
  "description": "Loose railing",
  "category": "defect"
}`;

function makeOutbox(body: ReportInput): OutboxRecord {
  const now = '2026-12-20T08:00:00Z';
  return {
    id: 'outbox-1',
    schemaVersion: 2,
    status: 'queued',
    intakeMode: 'submit',
    hasAttempted: false,
    requiresManualResume: false,
    attemptNumber: 0,
    consecutiveFailures: 0,
    nextRetryAt: null,
    queueConsent: true,
    credentialConsent: true,
    retainCredentialAfterSync: false,
    frozenBody: body,
    frozenToken: generateReportToken(),
    frozenKey: generateOperationKey(),
    createdAt: now,
    updatedAt: now,
    receipt: null,
    lastErrorCode: null,
    lastMessage: null,
    evidence: [],
  };
}

describe('Receipt and unmatched intake fixtures (testing.md C03, C04, C28, C41)', () => {
  it('returns original receipt (200) on reordered retry even after triage advances', async () => {
    const sim = new SimulatedResolbaClient();
    const token = generateReportToken();
    const key = generateOperationKey();

    const first = await sim.submitReportRawJson(FIXTURE_A, {
      token,
      idempotencyKey: key,
      mode: 'submit',
    });
    expect(first.status).toBe(201);
    expect(sim.getReportCount()).toBe(1);
    expect(sim.getOutboundPartnerMessageCount()).toBe(0);

    sim.advanceReportForTest(first.data!.receipt_id, { triageState: 'under_review' });

    const replay = await sim.submitReportRawJson(FIXTURE_B, {
      token,
      idempotencyKey: key,
      mode: 'recover',
    });
    expect(replay.status).toBe(200);
    expect(replay.data).toEqual(first.data); // original initial triage_state='received' preserved
    expect(sim.getReportCount()).toBe(1);

    const status = await sim.getPrivateReportStatus(first.data!.receipt_id, token);
    expect(status.status).toBe(200);
    expect(status.data!.triage_state).toBe('under_review');
  });

  it('handles concurrent equivalent requests with one 201, one 200, and 1 report', async () => {
    const sim = new SimulatedResolbaClient();
    const token = generateReportToken();
    const key = generateOperationKey();

    const [r1, r2] = await Promise.all([
      sim.submitReportRawJson(FIXTURE_A, { token, idempotencyKey: key, mode: 'submit' }),
      sim.submitReportRawJson(FIXTURE_B, { token, idempotencyKey: key, mode: 'submit' }),
    ]);

    expect([r1.status, r2.status].sort()).toEqual([200, 201]);
    expect(r1.data).toEqual(r2.data);
    expect(sim.getReportCount()).toBe(1);
  });

  it('returns 409 for changed key, inner space, removed portal, or UTC timestamp spelling', async () => {
    const sim = new SimulatedResolbaClient();
    const token = generateReportToken();
    const key = generateOperationKey();

    const first = await sim.submitReportRawJson(FIXTURE_A, {
      token,
      idempotencyKey: key,
      mode: 'submit',
    });
    expect(first.status).toBe(201);

    const changedKey = await sim.submitReportRawJson(FIXTURE_A, {
      token,
      idempotencyKey: generateOperationKey(),
      mode: 'recover',
    });
    const addedSpace = await sim.submitReportRawJson(
      FIXTURE_A.replace('Loose railing', 'Loose  railing'),
      { token, idempotencyKey: key, mode: 'recover' },
    );
    const removedPortal = await sim.submitReportRawJson(
      FIXTURE_A.replace(',"portal":"example-portal"', ''),
      { token, idempotencyKey: key, mode: 'recover' },
    );
    const utcTimestamp = await sim.submitReportRawJson(
      FIXTURE_A.replace('2026-12-20T08:00:00+08:00', '2026-12-20T00:00:00Z'),
      { token, idempotencyKey: key, mode: 'recover' },
    );

    expect(changedKey.status).toBe(409);
    expect(addedSpace.status).toBe(409);
    expect(removedPortal.status).toBe(409);
    expect(utcTimestamp.status).toBe(409);
    expect(sim.getReportCount()).toBe(1);
  });

  it('rejects duplicate nested project member with 400 before saving (0 reports)', async () => {
    const sim = new SimulatedResolbaClient();
    const badJson =
      '{"category":"defect","description":"Loose railing","source_reference":{"dataset":"dpwh","project":"00042","project":"00042"}}';
    const res = await sim.submitReportRawJson(badJson, {
      token: generateReportToken(),
      idempotencyKey: generateOperationKey(),
      mode: 'submit',
    });
    expect(res.status).toBe(400);
    expect(sim.getReportCount()).toBe(0);
  });

  it('recovers original receipt (200) even when category retired, lookup down, or intake paused', async () => {
    const sim = new SimulatedResolbaClient();
    const token = generateReportToken();
    const key = generateOperationKey();

    const created = await sim.submitReportRawJson(FIXTURE_A, {
      token,
      idempotencyKey: key,
      mode: 'submit',
    });
    expect(created.status).toBe(201);

    sim.faults.retireCategoryDefect = true;
    sim.faults.lookupUnavailable = true;
    sim.faults.intakePaused = true;

    const recovered = await sim.submitReportRawJson(FIXTURE_B, {
      token,
      idempotencyKey: key,
      mode: 'recover',
    });
    expect(recovered.status).toBe(200);
    expect(recovered.data).toEqual(created.data);
    expect(sim.getReportCount()).toBe(1);
  });

  it('returns 409 recovery_unresolved on empty DB and 503 intake_paused for new submit while paused', async () => {
    const sim = new SimulatedResolbaClient();
    const recoverEmpty = await sim.submitReportRawJson(FIXTURE_A, {
      token: generateReportToken(),
      idempotencyKey: generateOperationKey(),
      mode: 'recover',
    });
    expect(recoverEmpty.status).toBe(409);
    expect(recoverEmpty.error?.code).toBe('recovery_unresolved');
    expect(sim.getReportCount()).toBe(0);

    sim.faults.intakePaused = true;
    const pausedNew = await sim.submitReportRawJson(FIXTURE_A, {
      token: generateReportToken(),
      idempotencyKey: generateOperationKey(),
      mode: 'submit',
    });
    expect(pausedNew.status).toBe(503);
    expect(pausedNew.error?.code).toBe('intake_paused');
    expect(sim.getReportCount()).toBe(0);
  });

  it('returns 410 during deletion marker lifetime, then 409 recovery_unresolved after expiry, never creating a report', async () => {
    let now = Date.parse('2026-12-20T08:00:00Z');
    const sim = new SimulatedResolbaClient({}, () => now);
    const token = generateReportToken();
    const key = generateOperationKey();

    const first = await sim.submitReportRawJson(FIXTURE_A, {
      token,
      idempotencyKey: key,
      mode: 'submit',
    });
    expect(first.status).toBe(201);

    await sim.simulateAuthorizedDeletion(token, 60_000);
    expect(sim.getReportCount()).toBe(0);

    const beforeExpiry = await sim.submitReportRawJson(FIXTURE_A, {
      token,
      idempotencyKey: key,
      mode: 'recover',
    });
    expect(beforeExpiry.status).toBe(410);

    now += 120_000;
    const afterExpiry = await sim.submitReportRawJson(FIXTURE_A, {
      token,
      idempotencyKey: key,
      mode: 'recover',
    });
    expect(afterExpiry.status).toBe(409);
    expect(afterExpiry.error?.code).toBe('recovery_unresolved');
    expect(sim.getReportCount()).toBe(0);
  });

  it('returns 410 for revoked credential, 404 for wrong token, and 201 for independent second resident', async () => {
    const sim = new SimulatedResolbaClient();
    const token1 = generateReportToken();
    const token2 = generateReportToken();
    const key = generateOperationKey();

    const r1 = await sim.submitReportRawJson(FIXTURE_A, {
      token: token1,
      idempotencyKey: key,
      mode: 'submit',
    });
    expect(r1.status).toBe(201);

    const wrongTokenRead = await sim.getPrivateReportStatus(r1.data!.receipt_id, token2);
    expect(wrongTokenRead.status).toBe(404);

    // Independent resident with new token and same key/body gets distinct receipt
    const r2 = await sim.submitReportRawJson(FIXTURE_A, {
      token: token2,
      idempotencyKey: key,
      mode: 'submit',
    });
    expect(r2.status).toBe(201);
    expect(r2.data!.receipt_id).not.toBe(r1.data!.receipt_id);
    expect(sim.getReportCount()).toBe(2);

    await sim.revokeCredentialForTest(token1);
    const revokedReplay = await sim.submitReportRawJson(FIXTURE_A, {
      token: token1,
      idempotencyKey: key,
      mode: 'recover',
    });
    expect(revokedReplay.status).toBe(410);
  });
});

describe('Phase 6.5 Finding 1 & 3 client state machine invariants', () => {
  it('enforces confirmed_refusal -> manual Resume sending -> 201 one report', async () => {
    const sim = new SimulatedResolbaClient({ intakePaused: true });
    let rec = makeOutbox({
      category: 'defect',
      description: 'Loose railing at east entrance',
      site_context: 'East footbridge',
    });

    const start1 = markAttemptStarting(rec, '2026-12-20T08:00:01Z');
    expect(start1.modeToSend).toBe('submit');
    // Immediately persisted as uncertain BEFORE network call
    expect(start1.updated.hasAttempted).toBe(true);
    expect(start1.updated.intakeMode).toBe('recover');

    const res1 = await sim.submitReport(start1.updated.frozenBody, {
      token: start1.updated.frozenToken,
      idempotencyKey: start1.updated.frozenKey,
      mode: start1.modeToSend,
    });
    rec = applySubmitOutcome(
      start1.updated,
      start1.attemptNumber,
      start1.modeToSend,
      res1,
      Date.now(),
    );
    expect(rec.status).toBe('confirmed_refusal');
    expect(rec.intakeMode).toBe('submit');
    expect(rec.requiresManualResume).toBe(true);
    expect(sim.getReportCount()).toBe(0);

    // Lift pause and explicitly resume
    sim.faults.intakePaused = false;
    rec = authorizeManualResume(rec, '2026-12-20T08:01:00Z');
    const start2 = markAttemptStarting(rec, '2026-12-20T08:01:01Z');
    expect(start2.modeToSend).toBe('submit');

    const res2 = await sim.submitReport(start2.updated.frozenBody, {
      token: start2.updated.frozenToken,
      idempotencyKey: start2.updated.frozenKey,
      mode: start2.modeToSend,
    });
    rec = applySubmitOutcome(
      start2.updated,
      start2.attemptNumber,
      start2.modeToSend,
      res2,
      Date.now(),
    );
    expect(rec.status).toBe('received');
    expect(sim.getReportCount()).toBe(1);
  });

  it('preserves prior mode on 429 throttle, ignores late refusal, and never downgrades uncertain attempt', () => {
    const rec0 = makeOutbox({
      category: 'defect',
      description: 'Loose railing',
      site_context: 'East footbridge',
    });

    // 429 on first submit preserves submit mode and honors Retry-After
    const s1 = markAttemptStarting(rec0, '2026-12-20T08:00:00Z');
    const after429 = applySubmitOutcome(
      s1.updated,
      s1.attemptNumber,
      'submit',
      {
        ok: false,
        status: 429,
        retryAfterSeconds: 45,
        error: { code: 'intake_throttled', message: 'Slow down', request_id: 'r1' },
      },
      1_700_000_000_000,
      0.5,
    );
    expect(after429.intakeMode).toBe('submit');
    expect(after429.status).toBe('queued');
    expect(computeNextRetryDelaySeconds(1, 45, 0.5)).toBe(45);

    // Unrecognized 503 stays uncertain (`recover`)
    const s2 = markAttemptStarting(after429, '2026-12-20T08:01:00Z');
    const afterBad503 = applySubmitOutcome(
      s2.updated,
      s2.attemptNumber,
      'submit',
      { ok: false, status: 503 }, // no valid intake_paused body
      1_700_000_060_000,
      0.5,
    );
    expect(afterBad503.status).toBe('result_unknown');
    expect(afterBad503.intakeMode).toBe('recover');

    // Late refusal from attempt 1 cannot overwrite attempt 2 uncertainty
    const afterLate = applySubmitOutcome(
      afterBad503,
      s1.attemptNumber,
      'submit',
      {
        ok: false,
        status: 503,
        error: { code: 'intake_paused', message: 'Late refusal', request_id: 'r0' },
      },
      1_700_000_070_000,
    );
    expect(afterLate).toEqual(afterBad503);
  });

  it('preserves frozen source_version edition-A even after edition-B publishes (Finding 3)', async () => {
    const sim = new SimulatedResolbaClient({ sourceEdition: 'edition-A' });
    const refA = await sim.resolveReference('dpwh', '00042');
    expect(refA.data?.source_version).toBe('edition-A');

    // Edition B publishes before resident sends saved draft
    sim.faults.sourceEdition = 'edition-B';
    const token = generateReportToken();
    const key = generateOperationKey();
    const body: ReportInput = {
      category: 'defect',
      description: 'Loose railing',
      source_reference: {
        dataset: 'dpwh',
        project: '00042',
        source_version: refA.data!.source_version!,
      },
    };
    const res = await sim.submitReport(body, { token, idempotencyKey: key, mode: 'submit' });
    expect(res.status).toBe(201);
    expect(
      sim.getStoredReportInputForTest(res.data!.receipt_id)?.source_reference?.source_version,
    ).toBe('edition-A');
  });
});

it('C26: only accepts complete and valid receipts', () => {
  const receipt = {
    receipt_id: 'AbCdEfGhIjKlMnOpQr_0-9',
    triage_state: 'received',
    received_at: '2026-12-31T16:00:00Z',
  };
  expect(validReceipt(receipt)).toBe(true);
  for (const value of [
    null,
    {},
    { ok: true },
    { ...receipt, receipt_id: 'bad' },
    { ...receipt, triage_state: 'unknown' },
    { ...receipt, received_at: '2026-02-30T08:00:00Z' },
    { ...receipt, received_at: '2026-02-16' },
  ]) {
    expect(validReceipt(value)).toBe(false);
  }
});

it('C10: preserves a dated observation against an earlier authorized claim', async () => {
  const sim = new SimulatedResolbaClient();
  const token = generateReportToken();
  const created = await sim.submitReport(JSON.parse(FIXTURE_A), {
    token,
    mode: 'submit',
    idempotencyKey: generateOperationKey(),
  });
  const id = created.data!.receipt_id;
  sim.advanceReportForTest(id, {
    processingState: 'agency_closed',
    disposition: 'fixed',
    claimRef: 'claim-A',
  });
  const first = (await sim.getPrivateReportStatus(id, token)).data!;
  expect(first.claim_recorded_at).toBeTruthy();
  expect(first.timeline).toEqual([]);
  sim.advanceReportForTest(id, { claimRef: 'claim-B' });
  const respond = (claim_ref: string) =>
    sim.addFollowUp(id, token, generateOperationKey(), {
      kind: 'dispute',
      text: 'Still damaged.',
      claim_ref,
    });
  expect((await respond('claim-A')).ok).toBe(true);
  expect((await respond('unrelated')).status).toBe(404);
  expect((await sim.getPrivateReportStatus(id, token)).data?.claim_ref).toBe('claim-B');
});
