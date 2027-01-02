// @vitest-environment node

import { afterEach, describe, expect, it, vi } from 'vitest';
import { HttpResolbaClient } from '../src/lib/api-client';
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

describe('EC001–EC048: intake replies and recovery', () => {
  const client = new HttpResolbaClient('/api/v1');
  const receipt = {
    receipt_id: 'a'.repeat(22),
    received_at: '2027-01-01T00:00:00Z',
    triage_state: 'received',
  } as const;
  const throttle = { code: 'intake_throttled', message: 'Wait', request_id: 'r' };
  const pause = { ...throttle, code: 'intake_paused' };
  const now = new Date(0).toISOString();

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function start() {
    return markAttemptStarting(makeOutbox(JSON.parse(FIXTURE_A)), now).updated;
  }

  async function reply(
    status: number,
    body: unknown,
    delay?: string,
    mode: 'submit' | 'recover' = 'submit',
  ) {
    const record = start();
    vi.stubGlobal('fetch', async () =>
      Response.json(body, { status, headers: delay === undefined ? {} : { 'Retry-After': delay } }),
    );
    const result = await client.submitReport(record.frozenBody, {
      token: record.frozenToken,
      idempotencyKey: record.frozenKey,
      mode,
    });
    return applySubmitOutcome(record, 1, mode, result, 0, 0.5);
  }

  for (const [status, body, offset] of [
    [503, pause, 1],
    [429, throttle, 12],
  ] as const) {
    const variants = [
      ['valid refusal', {}],
      ['empty request ID', { request_id: '' }],
      ['blank request ID', { request_id: ' ' }],
      ['long request ID', { request_id: 'a'.repeat(4001) }],
      ['empty message', { message: '' }],
      ['blank message', { message: ' ' }],
      ['long message', { message: 'a'.repeat(4001) }],
      ['extra property', { unexpected: true }],
      ['missing request ID', { request_id: undefined }],
      ['numeric message', { message: 42 }],
      ['unknown code', { code: 'unknown' }],
    ] as const;
    variants.forEach(([name, patch], index) => {
      it(`EC${String(offset + index).padStart(3, '0')} HTTP ${status} ${name}`, async () => {
        const result = await reply(status, { ...body, ...patch }, '45');
        expect(result.intakeMode).toBe(index === 0 ? 'submit' : 'recover');
        expect(result.requiresManualResume).toBe(index === 0 && status === 503);
      });
    });
  }
  it.each([
    ['EC023', undefined],
    ['EC024', ''],
    ['EC025', '-1'],
    ['EC026', '1.5'],
    ['EC027', 'abc'],
    ['EC028', '2147483648'],
  ])('%s unusable Retry-After', async (_, delay) => {
    expect((await reply(429, throttle, delay)).intakeMode).toBe('recover');
  });
  it('EC029 honors the throttle deadline', async () => {
    expect((await reply(429, throttle, '45')).nextRetryAt).toBe('1970-01-01T00:00:45.000Z');
  });
  it('EC030 throttled recovery stays recovery', async () => {
    expect((await reply(429, throttle, '45', 'recover')).intakeMode).toBe('recover');
  });
  const lost = { ok: false, status: 0, networkError: true };
  it('EC031 a lost response requires recovery', () => {
    expect(applySubmitOutcome(start(), 1, 'submit', lost, 0).intakeMode).toBe('recover');
  });
  it('EC032 unresolved recovery never creates', async () => {
    expect(
      (await reply(409, { ...pause, code: 'recovery_unresolved' }, undefined, 'recover'))
        .intakeMode,
    ).toBe('recover');
  });
  it('EC033 unavailable history stops retries', async () => {
    expect((await reply(503, { ...pause, code: 'replay_unavailable' })).status).toBe(
      'needs_attention',
    );
  });
  it('EC034 retirement stops retries', async () => {
    expect((await reply(410, { ...pause, code: 'credential_retired' })).status).toBe(
      'needs_attention',
    );
  });
  it('EC035 ignores a late refusal', () => {
    const current = markAttemptStarting(start(), now).updated;
    expect(
      applySubmitOutcome(current, 1, 'submit', { ok: false, status: 503, error: pause }, 0),
    ).toEqual(current);
  });
  it('EC036 pauses after the fifth consecutive failure', () => {
    expect(
      applySubmitOutcome({ ...start(), consecutiveFailures: 4 }, 1, 'submit', lost, 0).status,
    ).toBe('needs_attention');
  });
  it('EC037 accepts a complete receipt', () => {
    expect(validReceipt(receipt)).toBe(true);
  });
  it.each([
    ['EC038 short ID', { receipt_id: 'a'.repeat(21) }],
    ['EC039 long ID', { receipt_id: 'a'.repeat(23) }],
    ['EC040 slash', { receipt_id: 'a'.repeat(21) + '/' }],
    ['EC041 nonexistent date', { received_at: '2027-02-30T00:00:00Z' }],
    ['EC042 extra field', { extra: true }],
    ['EC043 unknown state', { triage_state: 'unknown' }],
    ['EC044 missing time', { received_at: undefined }],
  ] as const)('%s rejects malformed receipt', (_, patch) => {
    expect(validReceipt({ ...receipt, ...patch })).toBe(false);
  });
  it('EC045 accepts a recovered receipt', async () => {
    expect((await reply(200, receipt, undefined, 'recover')).receipt).toEqual(receipt);
  });
  it('EC046 rejects creation during recovery', async () => {
    expect((await reply(201, receipt, undefined, 'recover')).receipt).toBeNull();
  });
  it('EC047 accepts the original receipt while recovery is pending', () => {
    const current = markAttemptStarting(start(), now).updated;
    const result = applySubmitOutcome(
      current,
      1,
      'submit',
      { ok: true, status: 201, data: receipt },
      0,
    );
    expect(result.status).toBe('received');
    expect(result.receipt).toEqual(receipt);
    expect(result.nextRetryAt).toBeNull();
  });
  it('EC048 preserves confirmation after a lost reply', () => {
    const confirmed = applySubmitOutcome(
      start(),
      1,
      'submit',
      { ok: true, status: 201, data: receipt },
      0,
    );
    expect(applySubmitOutcome(confirmed, 1, 'submit', lost, 0)).toEqual(confirmed);
  });
});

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
