/**
 * Local fictional OpenAPI 0.6.0 simulator for B04/B25 prototype testing and the January demonstration.
 *
 * Strictly local, in-memory, and fictional:
 * - Zero outbound network calls.
 * - Zero partner or agency deliveries (`outboundPartnerMessages` is always 0).
 * - Implements the exact intake replay processing order from
 *   docs/technical/offline-protocol.md#processing-order and testing.md#receipt-and-unmatched-intake-fixtures.
 */

import { canonicalBodyHashV1, parseStrictJson, StrictJsonError } from './canonical';
import {
  generateReceiptId,
  generateUuidV4,
  isValidOperationKey,
  isValidReceiptId,
  isValidReportToken,
  keyedTokenDigest,
  sha256Hex,
} from './crypto';
import { detectImageMagicMime, MAX_PHOTO_BYTES, MAX_PHOTOS_PER_REPORT } from './evidence';
import { EXPECTED_CSV_HEADER } from './exports';
import type { ResolbaApiClient, SubmitReportHeaders } from './api-client';
import type {
  ApiResponse,
  CaseExport,
  Dataset,
  ExportManifest,
  FollowUpInput,
  FollowUpResult,
  PrivateStatus,
  PublicCase,
  PublicCaseList,
  Receipt,
  Reference,
  ReportInput,
  TimelineEvent,
  TriageState,
  UploadCompletion,
  UploadInput,
  UploadStatus,
} from './types';

export interface FaultSimulationConfig {
  offline: boolean;
  dropNextSubmitReplyAfterCommit: boolean;
  intakePaused: boolean;
  replayUnavailable: boolean;
  throttleNextIntake: boolean;
  throttleRetryAfterSeconds: number;
  lookupUnavailable: boolean;
  sourceEdition: 'edition-A' | 'edition-B';
  retireCategoryDefect: boolean;
  failNextUpload: 'none' | 'interrupt' | 'expire' | 'reject_corrupt';
  withdrawnPublicIds: string[];
  exportEditionMismatch: boolean;
  simulatedDelayMs: number;
}

export function createDefaultFaultConfig(): FaultSimulationConfig {
  return {
    offline: false,
    dropNextSubmitReplyAfterCommit: false,
    intakePaused: false,
    replayUnavailable: false,
    throttleNextIntake: false,
    throttleRetryAfterSeconds: 5,
    lookupUnavailable: false,
    sourceEdition: 'edition-A',
    retireCategoryDefect: false,
    failNextUpload: 'none',
    withdrawnPublicIds: [],
    exportEditionMismatch: false,
    simulatedDelayMs: 0,
  };
}

interface StoredOperation {
  tokenDigest: string;
  idempotencyKey: string;
  canonicalVersion: number;
  bodyHash: string;
  receipt: Receipt;
  currentTriageState: TriageState;
  reportInput: ReportInput;
  timeline: TimelineEvent[];
  safeMessage?: string;
  publicCaseId?: string | null;
  processingState?: PrivateStatus['processing_state'];
  verificationState?: PrivateStatus['verification_state'];
  disposition?: PrivateStatus['disposition'];
  claimRef?: string;
  claims: Map<string, string>;
  revoked: boolean;
  deletedMarkerExpiresAtMs?: number;
  followUpKeys: Map<string, { result: FollowUpResult; input: FollowUpInput }>;
  uploads: Map<
    string,
    {
      input: UploadInput;
      status: UploadStatus;
      bytesReceived?: Uint8Array;
      reserveKey: string;
    }
  >;
}

const FICTIONAL_PUBLIC_CASES: PublicCase[] = [
  {
    public_id: 'bridge-one',
    summary: 'Loose railing reported at east entrance of Example Footbridge',
    source_reference: {
      source_system: 'example',
      dataset: 'dpwh',
      source_key: '00042',
      source_version: 'edition-A',
      stage: 'proposal',
    },
    responsible_organization: 'Example District Engineering Office',
    processing_state: 'triage',
    disposition: null,
    verification_state: 'not_applicable',
    overdue: null,
    publication_version: 1,
    events: [
      {
        type: 'review',
        recorded_at: '2026-12-20T08:00:00Z',
        summary: 'Report screened and grouped for review (fictional example).',
        organization: 'Resolba Review Desk (fictional)',
      },
    ],
  },
  {
    public_id: 'drainage-two',
    summary: 'Blocked storm drain outfall along Example Creek',
    source_reference: {
      source_system: 'example',
      dataset: 'dpwh',
      source_key: '00108',
      source_version: 'edition-A',
      stage: 'awarded_contract',
    },
    responsible_organization: 'Example District Engineering Office',
    processing_state: 'agency_closed',
    disposition: 'fixed',
    verification_state: 'pending',
    overdue: null,
    publication_version: 2,
    events: [
      {
        type: 'routed',
        recorded_at: '2026-12-18T02:30:00Z',
        summary: 'Referred to the responsible district office (fictional).',
        organization: 'Example District Engineering Office',
      },
      {
        type: 'agency_closed',
        recorded_at: '2026-12-20T16:15:00Z',
        summary: 'Office reported the drain cleared and submitted a photo for review.',
        organization: 'Example District Engineering Office',
      },
    ],
  },
  {
    public_id: 'crossing-three',
    summary: 'Duplicate report for Example Crossing pedestrian signals',
    responsible_organization: 'Example District Engineering Office',
    processing_state: 'agency_closed',
    disposition: 'duplicate',
    verification_state: 'not_applicable',
    overdue: null,
    publication_version: 1,
    events: [
      {
        type: 'agency_closed',
        recorded_at: '2026-12-19T05:00:00Z',
        summary: 'Closed administratively as duplicate of an earlier retained case.',
        organization: 'Example District Engineering Office',
      },
    ],
  },
];

function csvCell(val: string | number | boolean | null | undefined): string {
  if (val === null || val === undefined) return '';
  let text = String(val);
  // Neutralize spreadsheet formula prefixes if present (T07, C13)
  if (/^[=+\-@\t]/.test(text)) {
    text = `'${text}`;
  }
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export class SimulatedResolbaClient implements ResolbaApiClient {
  readonly isSimulated = true;
  readonly faults: FaultSimulationConfig;

  private readonly pepper = 'fictional-local-simulator-pepper-v1';
  private readonly operationsByTokenDigest = new Map<string, StoredOperation>();
  private readonly operationsByReceiptId = new Map<string, StoredOperation>();
  private readonly deletedMarkers = new Map<string, number>(); // tokenDigest -> expiresAtMs
  private readonly scopeLocks = new Map<string, Promise<void>>();
  private readonly dynamicPublicCases = new Map<string, PublicCase>();
  private requestCounter = 0;

  /** Sync hook called when simulated Publisher approves a public projection (C13). */
  upsertPublishedCase(projection: PublicCase): void {
    this.dynamicPublicCases.set(projection.public_id, structuredClone(projection));
    this.faults.withdrawnPublicIds = this.faults.withdrawnPublicIds.filter(
      (id) => id !== projection.public_id,
    );
  }

  /** Sync hook called when simulated Publisher withdraws a public case (C13, C40). */
  withdrawPublishedCase(publicId: string): void {
    this.dynamicPublicCases.delete(publicId);
    if (!this.faults.withdrawnPublicIds.includes(publicId)) {
      this.faults.withdrawnPublicIds = [...this.faults.withdrawnPublicIds, publicId];
    }
  }

  private getActivePublicCases(): PublicCase[] {
    const withdrawn = new Set(this.faults.withdrawnPublicIds);
    const merged = new Map<string, PublicCase>();
    for (const c of FICTIONAL_PUBLIC_CASES) {
      if (!withdrawn.has(c.public_id)) merged.set(c.public_id, c);
    }
    for (const [id, c] of this.dynamicPublicCases.entries()) {
      if (!withdrawn.has(id)) merged.set(id, c);
    }
    return Array.from(merged.values());
  }

  private async withScopeLock<T>(scopeKey: string, fn: () => Promise<T>): Promise<T> {
    const prev = this.scopeLocks.get(scopeKey) ?? Promise.resolve();
    let release!: () => void;
    const next = new Promise<void>((resolve) => {
      release = resolve;
    });
    const chained = prev.then(() => next);
    this.scopeLocks.set(scopeKey, chained);
    await prev;
    try {
      return await fn();
    } finally {
      release();
      if (this.scopeLocks.get(scopeKey) === chained) {
        this.scopeLocks.delete(scopeKey);
      }
    }
  }
  private outboundPartnerCount = 0;
  private nowProvider: () => number;

  constructor(
    initialFaults?: Partial<FaultSimulationConfig>,
    nowProvider: () => number = () => Date.now(),
  ) {
    this.faults = { ...createDefaultFaultConfig(), ...initialFaults };
    this.nowProvider = nowProvider;
  }

  private nextRequestId(): string {
    this.requestCounter += 1;
    return `sim-req-${this.requestCounter}`;
  }

  private async maybeDelay(): Promise<void> {
    if (this.faults.simulatedDelayMs > 0) {
      await new Promise((r) => setTimeout(r, this.faults.simulatedDelayMs));
    }
  }

  /** Total active stored reports in this local simulator (for January demo verification). */
  getReportCount(): number {
    return this.operationsByReceiptId.size;
  }

  /** Always zero: simulator never sends any request to an external agency or partner. */
  getOutboundPartnerMessageCount(): number {
    return this.outboundPartnerCount;
  }

  /** Resets all fictional reports while keeping fault settings controllable. */
  resetReports(): void {
    this.operationsByTokenDigest.clear();
    this.operationsByReceiptId.clear();
    this.deletedMarkers.clear();
  }

  /** Test helper: advance a report's triage/case state or add a fictional repair claim. */
  advanceReportForTest(
    receiptId: string,
    update: {
      triageState?: TriageState;
      safeMessage?: string;
      processingState?: PrivateStatus['processing_state'];
      verificationState?: PrivateStatus['verification_state'];
      disposition?: PrivateStatus['disposition'];
      claimRef?: string;
      eventSummary?: string;
    },
  ): boolean {
    const op = this.operationsByReceiptId.get(receiptId);
    if (!op) return false;
    if (update.triageState) op.currentTriageState = update.triageState;
    if (update.safeMessage !== undefined) op.safeMessage = update.safeMessage;
    if (update.processingState !== undefined) op.processingState = update.processingState;
    if (update.verificationState !== undefined) op.verificationState = update.verificationState;
    if (update.disposition !== undefined) op.disposition = update.disposition;
    if (update.claimRef !== undefined) {
      op.claimRef = update.claimRef;
      if (!op.claims.has(update.claimRef)) {
        op.claims.set(update.claimRef, new Date(this.nowProvider()).toISOString());
      }
    }
    if (op.processingState !== 'agency_closed' || op.disposition !== 'fixed')
      op.claimRef = undefined;
    if (update.eventSummary) {
      op.timeline.push({
        type: update.processingState === 'agency_closed' ? 'agency_closed' : 'review',
        recorded_at: new Date(this.nowProvider()).toISOString(),
        summary: update.eventSummary,
        organization: 'Example District Engineering Office',
      });
    }
    return true;
  }

  /** Test helper: revoke a report credential (C04, C28 -> 410 on replay, 404 on private status). */
  async revokeCredentialForTest(token: string): Promise<boolean> {
    const digest = await keyedTokenDigest(token, this.pepper);
    const op = this.operationsByTokenDigest.get(digest);
    if (!op) return false;
    op.revoked = true;
    return true;
  }

  /**
   * Test helper: simulate authorized deletion with a retained deletion marker (C28, C41).
   * Returns 410 while marker is active, then 409 `recovery_unresolved` after expiry.
   */
  async simulateAuthorizedDeletion(token: string, markerTtlMs: number): Promise<boolean> {
    const digest = await keyedTokenDigest(token, this.pepper);
    const op = this.operationsByTokenDigest.get(digest);
    if (!op) return false;
    this.operationsByTokenDigest.delete(digest);
    this.operationsByReceiptId.delete(op.receipt.receipt_id);
    this.deletedMarkers.set(digest, this.nowProvider() + markerTtlMs);
    return true;
  }

  /** Test helper: inspect stored private submission to verify source_version preservation. */
  getStoredReportInputForTest(receiptId: string): ReportInput | null {
    return this.operationsByReceiptId.get(receiptId)?.reportInput ?? null;
  }

  async resolveReference(dataset: Dataset, project: string): Promise<ApiResponse<Reference>> {
    await this.maybeDelay();
    if (this.faults.offline) return { ok: false, status: 0, networkError: true };
    if (this.faults.lookupUnavailable) {
      return {
        ok: false,
        status: 503,
        error: {
          code: 'lookup_unavailable',
          message:
            'Project lookup is temporarily unavailable. Your reference is preserved for review.',
          request_id: this.nextRequestId(),
        },
      };
    }

    if (dataset === 'dpwh' && project === '00042') {
      return {
        ok: true,
        status: 200,
        data: {
          source_system: 'example-budget',
          dataset: 'dpwh',
          source_key: '00042',
          source_version: this.faults.sourceEdition,
          stage: 'proposal',
          title: 'Example East Footbridge Rehabilitation (fictional)',
          mapping_state: 'approved',
          contract_id: null,
          source_notice: 'Budget proposal only — not yet a confirmed awarded contract (fictional).',
        },
      };
    }

    if (dataset === 'dpwh' && project === '00108') {
      return {
        ok: true,
        status: 200,
        data: {
          source_system: 'example-portal',
          dataset: 'dpwh',
          source_key: '00108',
          source_version: this.faults.sourceEdition,
          stage: 'awarded_contract',
          title: 'Example Creek Storm Drain Outfall (fictional)',
          mapping_state: 'approved',
          contract_id: '26EX0108',
          source_notice: 'Fictional local contract fixture for prototype walkthroughs.',
        },
      };
    }

    return {
      ok: false,
      status: 404,
      error: {
        code: 'reference_not_found',
        message: 'No matching project record was found in local fixtures.',
        request_id: this.nextRequestId(),
      },
    };
  }

  async listPublicCases(params?: {
    publicReference?: string;
    cursor?: string;
    limit?: number;
  }): Promise<ApiResponse<PublicCaseList>> {
    await this.maybeDelay();
    if (this.faults.offline) return { ok: false, status: 0, networkError: true };

    let items = this.getActivePublicCases();
    if (params?.publicReference) {
      items = items.filter((c) => c.source_reference?.source_key === params.publicReference);
    }
    return {
      ok: true,
      status: 200,
      data: { items, next_cursor: null },
    };
  }

  async getPublicCase(publicId: string): Promise<ApiResponse<PublicCase>> {
    await this.maybeDelay();
    if (this.faults.offline) return { ok: false, status: 0, networkError: true };

    const found = this.getActivePublicCases().find((c) => c.public_id === publicId);
    if (!found) {
      return {
        ok: false,
        status: 404,
        error: {
          code: 'not_found',
          message: 'This case is unavailable.',
          request_id: this.nextRequestId(),
        },
      };
    }
    return { ok: true, status: 200, data: found };
  }

  /**
   * Raw JSON entrypoint so C03 duplicate-key / invalid-Unicode checks can be exercised verbatim.
   */
  async submitReportRawJson(
    rawJson: string,
    headers: SubmitReportHeaders,
  ): Promise<ApiResponse<Receipt>> {
    await this.maybeDelay();
    if (this.faults.offline) return { ok: false, status: 0, networkError: true };

    // Step 1: check headers, JSON parsing (duplicate keys / invalid Unicode -> 400), throttling
    if (
      !isValidReportToken(headers.token) ||
      !isValidOperationKey(headers.idempotencyKey) ||
      (headers.mode !== 'submit' && headers.mode !== 'recover')
    ) {
      return {
        ok: false,
        status: 400,
        error: {
          code: 'invalid_headers',
          message: 'Required intake headers are missing or malformed.',
          request_id: this.nextRequestId(),
        },
      };
    }

    let parsed: unknown;
    try {
      parsed = parseStrictJson(rawJson);
    } catch (err) {
      const code = err instanceof StrictJsonError ? err.code : 'malformed_json';
      return {
        ok: false,
        status: 400,
        error: {
          code,
          message: 'Request body is malformed JSON or contains duplicate keys.',
          request_id: this.nextRequestId(),
        },
      };
    }

    if (this.faults.throttleNextIntake) {
      this.faults.throttleNextIntake = false;
      return {
        ok: false,
        status: 429,
        retryAfterSeconds: this.faults.throttleRetryAfterSeconds,
        error: {
          code: 'intake_throttled',
          message: 'Wait before trying this operation again.',
          request_id: this.nextRequestId(),
        },
      };
    }

    const tokenDigest = await keyedTokenDigest(headers.token, this.pepper);

    let bodyHashInfo: { version: number; canonical: string; hash: string };
    try {
      bodyHashInfo = await canonicalBodyHashV1(parsed);
    } catch {
      return {
        ok: false,
        status: 400,
        error: {
          code: 'invalid_unicode',
          message: 'Request body contains invalid characters.',
          request_id: this.nextRequestId(),
        },
      };
    }

    // Serialize access per keyed token digest so concurrent retries recheck committed state (C03)
    return this.withScopeLock(tokenDigest, async () => {
      // Step 2: check replay ledger availability & known retired/deleted credentials
      if (this.faults.replayUnavailable) {
        return {
          ok: false,
          status: 503,
          error: {
            code: 'replay_unavailable',
            message: 'Receipt recovery history is temporarily unavailable.',
            request_id: this.nextRequestId(),
          },
        };
      }

      const markerExpiry = this.deletedMarkers.get(tokenDigest);
      if (markerExpiry !== undefined) {
        if (this.nowProvider() <= markerExpiry) {
          return {
            ok: false,
            status: 410,
            error: {
              code: 'credential_retired',
              message: 'This report credential has expired or been removed.',
              request_id: this.nextRequestId(),
            },
          };
        }
        // Marker expired -> remove it; recover will yield 409 recovery_unresolved
        this.deletedMarkers.delete(tokenDigest);
      }

      const existing = this.operationsByTokenDigest.get(tokenDigest);
      if (existing?.revoked) {
        return {
          ok: false,
          status: 410,
          error: {
            code: 'credential_revoked',
            message: 'This report credential is no longer active.',
            request_id: this.nextRequestId(),
          },
        };
      }

      // Step 3: Existing operation check BEFORE intake_paused, retired categories, or lookup rules!
      if (existing) {
        if (
          existing.idempotencyKey !== headers.idempotencyKey ||
          existing.bodyHash !== bodyHashInfo.hash
        ) {
          return {
            ok: false,
            status: 409,
            error: {
              code: 'operation_conflict',
              message: 'The original request details are required to check this receipt.',
              request_id: this.nextRequestId(),
            },
          };
        }
        return {
          ok: true,
          status: 200,
          data: { ...existing.receipt },
        };
      }

      // Step 4: No existing record
      if (headers.mode === 'recover') {
        return {
          ok: false,
          status: 409,
          error: {
            code: 'recovery_unresolved',
            message: 'We could not find a receipt for this operation.',
            request_id: this.nextRequestId(),
          },
        };
      }

      if (this.faults.intakePaused) {
        return {
          ok: false,
          status: 503,
          error: {
            code: 'intake_paused',
            message: 'Resolba did not save this new submission. Try again when intake resumes.',
            request_id: this.nextRequestId(),
          },
        };
      }

      // Validate ReportInput schema & current category rules
      const validationErr = this.validateReportInput(parsed);
      if (validationErr) {
        return {
          ok: false,
          status: 422,
          error: {
            code: 'validation_error',
            message: validationErr,
            request_id: this.nextRequestId(),
          },
        };
      }

      const input = parsed as ReportInput;
      const receipt: Receipt = {
        receipt_id: generateReceiptId(),
        triage_state: 'received',
        received_at: new Date(this.nowProvider()).toISOString(),
      };

      const stored: StoredOperation = {
        tokenDigest,
        idempotencyKey: headers.idempotencyKey,
        canonicalVersion: bodyHashInfo.version,
        bodyHash: bodyHashInfo.hash,
        receipt,
        currentTriageState: 'received',
        reportInput: structuredClone(input),
        timeline: [],
        revoked: false,
        claims: new Map(),
        followUpKeys: new Map(),
        uploads: new Map(),
      };

      this.operationsByTokenDigest.set(tokenDigest, stored);
      this.operationsByReceiptId.set(receipt.receipt_id, stored);

      // Simulate reply dropped AFTER server commit (C03, C28, January Demo step 1)!
      if (this.faults.dropNextSubmitReplyAfterCommit) {
        this.faults.dropNextSubmitReplyAfterCommit = false;
        return {
          ok: false,
          status: 0,
          networkError: true,
        };
      }

      return {
        ok: true,
        status: 201,
        data: { ...receipt },
      };
    });
  }

  async submitReport(
    body: ReportInput,
    headers: SubmitReportHeaders,
  ): Promise<ApiResponse<Receipt>> {
    return this.submitReportRawJson(JSON.stringify(body), headers);
  }

  private validateReportInput(val: unknown): string | null {
    if (!val || typeof val !== 'object' || Array.isArray(val)) {
      return 'Report payload must be a JSON object.';
    }
    const o = val as Record<string, unknown>;
    const allowedKeys = new Set([
      'category',
      'description',
      'source_reference',
      'claimed_contract_ref',
      'site_context',
      'observed_at',
      'suggested_public_id',
    ]);
    for (const k of Object.keys(o)) {
      if (!allowedKeys.has(k)) return `Unexpected field: ${k}`;
    }

    if (typeof o.category !== 'string' || !/\S/.test(o.category)) {
      return 'Choose the issue that best describes what you saw.';
    }
    const validCategories = this.faults.retireCategoryDefect
      ? ['location_mismatch']
      : ['defect', 'location_mismatch'];
    if (!validCategories.includes(o.category)) {
      return 'Selected category is not open for new submissions.';
    }

    if (
      typeof o.description !== 'string' ||
      !/\S/.test(o.description) ||
      o.description.length < 5 ||
      o.description.length > 4000
    ) {
      return 'Describe the problem in at least five characters (maximum 4,000).';
    }

    const hasSite =
      typeof o.site_context === 'string' &&
      /\S/.test(o.site_context) &&
      o.site_context.length <= 500;
    const hasContract =
      typeof o.claimed_contract_ref === 'string' &&
      /\S/.test(o.claimed_contract_ref) &&
      o.claimed_contract_ref.length <= 100;
    const hasSourceRef = Boolean(
      o.source_reference &&
      typeof o.source_reference === 'object' &&
      typeof (o.source_reference as Record<string, unknown>).dataset === 'string' &&
      typeof (o.source_reference as Record<string, unknown>).project === 'string' &&
      /\S/.test(String((o.source_reference as Record<string, unknown>).project)),
    );

    if (!hasSite && !hasContract && !hasSourceRef) {
      return 'Describe the site or enter a project or contract reference.';
    }
    return null;
  }

  async getPrivateReportStatus(
    receiptId: string,
    token: string,
  ): Promise<ApiResponse<PrivateStatus>> {
    await this.maybeDelay();
    if (this.faults.offline) return { ok: false, status: 0, networkError: true };

    if (!isValidReceiptId(receiptId)) {
      return {
        ok: false,
        status: 400,
        error: {
          code: 'invalid_receipt_id',
          message: 'Receipt reference format is invalid.',
          request_id: this.nextRequestId(),
        },
      };
    }

    const op = this.operationsByReceiptId.get(receiptId);
    const tokenDigest = isValidReportToken(token) ? await keyedTokenDigest(token, this.pepper) : '';

    // Wrong token, revoked token, or unknown receipt all return generic 404 (C04, ux.md)
    if (!op || op.revoked || op.tokenDigest !== tokenDigest) {
      return {
        ok: false,
        status: 404,
        error: {
          code: 'not_found',
          message: 'We could not open this report. Check the reference and recovery code.',
          request_id: this.nextRequestId(),
        },
      };
    }

    const status: PrivateStatus = {
      receipt_id: op.receipt.receipt_id,
      triage_state: op.currentTriageState,
      timeline: [...op.timeline],
      ...(op.publicCaseId !== undefined ? { public_case_id: op.publicCaseId } : {}),
      ...(op.safeMessage ? { safe_message: op.safeMessage } : {}),
      ...(op.processingState ? { processing_state: op.processingState } : {}),
      ...(op.verificationState ? { verification_state: op.verificationState } : {}),
      ...(op.disposition !== undefined ? { disposition: op.disposition } : {}),
      ...(op.claimRef
        ? { claim_ref: op.claimRef, claim_recorded_at: op.claims.get(op.claimRef) }
        : {}),
    };

    return { ok: true, status: 200, data: status };
  }

  async addFollowUp(
    receiptId: string,
    token: string,
    idempotencyKey: string,
    input: FollowUpInput,
  ): Promise<ApiResponse<FollowUpResult>> {
    await this.maybeDelay();
    if (this.faults.offline) return { ok: false, status: 0, networkError: true };
    if (!isValidReceiptId(receiptId) || !isValidOperationKey(idempotencyKey)) {
      return {
        ok: false,
        status: 400,
        error: {
          code: 'invalid_request',
          message: 'Invalid receipt reference or operation key.',
          request_id: this.nextRequestId(),
        },
      };
    }

    const op = this.operationsByReceiptId.get(receiptId);
    const tokenDigest = isValidReportToken(token) ? await keyedTokenDigest(token, this.pepper) : '';
    if (!op || op.revoked || op.tokenDigest !== tokenDigest) {
      return {
        ok: false,
        status: 404,
        error: {
          code: 'not_found',
          message: 'Report not found.',
          request_id: this.nextRequestId(),
        },
      };
    }

    if (!input.text || !/\S/.test(input.text)) {
      return {
        ok: false,
        status: 422,
        error: {
          code: 'validation_error',
          message: 'Enter your observation before submitting.',
          request_id: this.nextRequestId(),
        },
      };
    }

    // Confirmation / dispute require matching claim_ref (Phase 6.5 Finding 5, OpenAPI 0.6.0)
    if (input.kind === 'confirmation' || input.kind === 'dispute') {
      if (!input.claim_ref) {
        return {
          ok: false,
          status: 422,
          error: {
            code: 'missing_claim_ref',
            message: 'A repair claim reference is required for confirmation or dispute.',
            request_id: this.nextRequestId(),
          },
        };
      }
      if (!op.claims.has(input.claim_ref)) {
        return {
          ok: false,
          status: 404,
          error: {
            code: 'claim_not_found',
            message: 'That repair claim reference is no longer active for this report.',
            request_id: this.nextRequestId(),
          },
        };
      }
    }

    const existingFollowUp = op.followUpKeys.get(idempotencyKey);
    if (existingFollowUp) {
      if (JSON.stringify(input) !== JSON.stringify(existingFollowUp.input)) {
        return { ok: false, status: 409 };
      }
      return { ok: true, status: 200, data: existingFollowUp.result };
    }

    const result: FollowUpResult = {
      follow_up_id: generateUuidV4(),
      state: 'pending_review',
    };
    op.followUpKeys.set(idempotencyKey, { result, input: structuredClone(input) });
    op.timeline.push({
      type: 'follow_up',
      recorded_at: new Date(this.nowProvider()).toISOString(),
      summary: `Resident submitted a private ${input.kind} (pending review).`,
    });

    return { ok: true, status: 200, data: result };
  }

  private async authorizeReportOperation(
    receiptId: string,
    token: string,
  ): Promise<StoredOperation | null> {
    if (!isValidReceiptId(receiptId) || !isValidReportToken(token)) return null;
    const op = this.operationsByReceiptId.get(receiptId);
    if (!op || op.revoked) return null;
    const digest = await keyedTokenDigest(token, this.pepper);
    return op.tokenDigest === digest ? op : null;
  }

  async reserveUpload(
    receiptId: string,
    token: string,
    idempotencyKey: string,
    input: UploadInput,
  ): Promise<ApiResponse<UploadStatus>> {
    await this.maybeDelay();
    if (this.faults.offline) return { ok: false, status: 0, networkError: true };
    if (!isValidOperationKey(idempotencyKey)) return { ok: false, status: 400 };

    const op = await this.authorizeReportOperation(receiptId, token);
    if (!op) {
      return {
        ok: false,
        status: 404,
        error: {
          code: 'not_found',
          message: 'Report not found.',
          request_id: this.nextRequestId(),
        },
      };
    }

    if (input.bytes > MAX_PHOTO_BYTES) {
      return {
        ok: false,
        status: 413,
        error: {
          code: 'payload_too_large',
          message: 'Photo exceeds the 10 MB limit.',
          request_id: this.nextRequestId(),
        },
      };
    }
    if (input.mime !== 'image/jpeg' && input.mime !== 'image/png') {
      return {
        ok: false,
        status: 415,
        error: {
          code: 'unsupported_media_type',
          message: 'Only JPEG and PNG files are allowed.',
          request_id: this.nextRequestId(),
        },
      };
    }

    const existing = op.uploads.get(input.client_evidence_id);
    if (existing) {
      // Unchanged file bytes/metadata -> allow renewal if expired or replay status (C29)
      if (
        existing.input.sha256 !== input.sha256 ||
        existing.input.bytes !== input.bytes ||
        existing.input.mime !== input.mime
      ) {
        return {
          ok: false,
          status: 409,
          error: {
            code: 'evidence_conflict',
            message: 'A replacement photo requires a new file identity.',
            request_id: this.nextRequestId(),
          },
        };
      }
      if (existing.status.state === 'expired') {
        existing.status = {
          ...existing.status,
          state: 'reserved',
          expires_at: new Date(this.nowProvider() + 15 * 60 * 1000).toISOString(),
        };
      }
      return { ok: true, status: 200, data: { ...existing.status } };
    }

    if (op.uploads.size >= MAX_PHOTOS_PER_REPORT) {
      return {
        ok: false,
        status: 422,
        error: {
          code: 'evidence_limit_exceeded',
          message: 'Up to three photos are allowed per report.',
          request_id: this.nextRequestId(),
        },
      };
    }

    const status: UploadStatus = {
      client_evidence_id: input.client_evidence_id,
      state: 'reserved',
      expires_at: new Date(this.nowProvider() + 15 * 60 * 1000).toISOString(),
      received_bytes: 0,
    };
    op.uploads.set(input.client_evidence_id, { input, status, reserveKey: idempotencyKey });
    return { ok: true, status: 200, data: { ...status } };
  }

  async getUpload(
    receiptId: string,
    clientEvidenceId: string,
    token: string,
  ): Promise<ApiResponse<UploadStatus>> {
    await this.maybeDelay();
    if (this.faults.offline) return { ok: false, status: 0, networkError: true };
    const op = await this.authorizeReportOperation(receiptId, token);
    if (!op) return { ok: false, status: 404 };
    const entry = op.uploads.get(clientEvidenceId);
    if (!entry) return { ok: false, status: 404 };
    return { ok: true, status: 200, data: { ...entry.status } };
  }

  async transferEvidence(
    receiptId: string,
    clientEvidenceId: string,
    token: string,
    idempotencyKey: string,
    bytes: Uint8Array,
    mime: 'image/jpeg' | 'image/png',
  ): Promise<ApiResponse<UploadStatus>> {
    await this.maybeDelay();
    if (this.faults.offline) return { ok: false, status: 0, networkError: true };
    if (!isValidOperationKey(idempotencyKey)) return { ok: false, status: 400 };

    const op = await this.authorizeReportOperation(receiptId, token);
    if (!op) return { ok: false, status: 404 };
    const entry = op.uploads.get(clientEvidenceId);
    if (!entry) return { ok: false, status: 404 };

    if (this.faults.failNextUpload === 'expire') {
      this.faults.failNextUpload = 'none';
      entry.status.state = 'expired';
      return {
        ok: false,
        status: 410,
        error: {
          code: 'upload_expired',
          message: 'Upload session expired.',
          request_id: this.nextRequestId(),
        },
      };
    }

    if (this.faults.failNextUpload === 'interrupt') {
      this.faults.failNextUpload = 'none';
      return { ok: false, status: 0, networkError: true };
    }

    if (this.faults.failNextUpload === 'reject_corrupt') {
      this.faults.failNextUpload = 'none';
      entry.status.state = 'rejected';
      entry.status.error_code = 'corrupt_image';
      return {
        ok: false,
        status: 422,
        error: {
          code: 'corrupt_image',
          message: 'Uploaded photo failed quarantine decoding checks.',
          request_id: this.nextRequestId(),
        },
      };
    }

    const magic = detectImageMagicMime(bytes);
    if (!magic || magic !== mime || mime !== entry.input.mime) {
      entry.status.state = 'rejected';
      entry.status.error_code = 'unsupported_media_type';
      return {
        ok: false,
        status: 415,
        error: {
          code: 'unsupported_media_type',
          message: 'Uploaded bytes are not a valid matching JPEG or PNG image.',
          request_id: this.nextRequestId(),
        },
      };
    }

    const digest = await sha256Hex(bytes);
    if (bytes.byteLength !== entry.input.bytes || digest !== entry.input.sha256) {
      return {
        ok: false,
        status: 409,
        error: {
          code: 'digest_mismatch',
          message: 'Uploaded bytes do not match the reserved digest or length.',
          request_id: this.nextRequestId(),
        },
      };
    }

    entry.bytesReceived = bytes;
    entry.status = {
      ...entry.status,
      state: 'transferred',
      received_bytes: bytes.byteLength,
      received_sha256: digest,
    };
    return { ok: true, status: 200, data: { ...entry.status } };
  }

  async completeUpload(
    receiptId: string,
    clientEvidenceId: string,
    token: string,
    idempotencyKey: string,
    input: UploadCompletion,
  ): Promise<ApiResponse<UploadStatus>> {
    await this.maybeDelay();
    if (this.faults.offline) return { ok: false, status: 0, networkError: true };
    if (!isValidOperationKey(idempotencyKey)) return { ok: false, status: 400 };

    const op = await this.authorizeReportOperation(receiptId, token);
    if (!op) return { ok: false, status: 404 };
    const entry = op.uploads.get(clientEvidenceId);
    if (!entry) return { ok: false, status: 404 };

    if (entry.status.state === 'expired') {
      return {
        ok: false,
        status: 410,
        error: {
          code: 'upload_expired',
          message: 'Upload session expired.',
          request_id: this.nextRequestId(),
        },
      };
    }

    if (
      entry.status.received_bytes !== input.bytes ||
      entry.status.received_sha256 !== input.sha256
    ) {
      return {
        ok: false,
        status: 422,
        error: {
          code: 'digest_mismatch',
          message: 'Completion digest or byte count does not match transferred bytes.',
          request_id: this.nextRequestId(),
        },
      };
    }

    entry.status = {
      ...entry.status,
      state: 'quarantined',
      evidence_id: entry.status.evidence_id ?? generateUuidV4(),
    };
    return { ok: true, status: 200, data: { ...entry.status } };
  }

  private buildExportArtifacts(): {
    datasetVersion: string;
    generatedAt: string;
    items: PublicCase[];
    jsonText: string;
    csvText: string;
  } {
    const items = this.getActivePublicCases();
    const generatedAt = '2026-12-20T08:00:00Z';
    const datasetVersion =
      this.faults.withdrawnPublicIds.length > 0 || this.dynamicPublicCases.size > 0
        ? `2026.12.20-rev${2 + this.dynamicPublicCases.size}`
        : '2026.12.20-rev1';

    const caseExport: CaseExport = {
      schema_version: '1.0',
      generated_at: generatedAt,
      items,
    };
    const jsonText = JSON.stringify(caseExport, null, 2);

    const rows = [EXPECTED_CSV_HEADER];
    for (const c of items) {
      rows.push(
        [
          '1.0',
          generatedAt,
          c.public_id,
          c.publication_version,
          c.summary,
          c.source_reference?.source_system ?? '',
          c.source_reference?.dataset ?? '',
          c.source_reference?.source_key ?? '',
          c.source_reference?.source_version ?? '',
          c.source_reference?.stage ?? '',
          c.responsible_organization ?? '',
          c.processing_state,
          c.disposition ?? '',
          c.verification_state,
          c.overdue === null || c.overdue === undefined ? '' : String(c.overdue),
        ]
          .map(csvCell)
          .join(','),
      );
    }
    const csvText = `${rows.join('\n')}\n`;

    return { datasetVersion, generatedAt, items, jsonText, csvText };
  }

  async getExportManifest(): Promise<ApiResponse<ExportManifest>> {
    await this.maybeDelay();
    if (this.faults.offline) return { ok: false, status: 0, networkError: true };

    const { datasetVersion, generatedAt, items, jsonText, csvText } = this.buildExportArtifacts();
    const [jsonSha, csvSha] = await Promise.all([sha256Hex(jsonText), sha256Hex(csvText)]);

    return {
      ok: true,
      status: 200,
      data: {
        dataset_version: datasetVersion,
        schema_version: '1.0',
        generated_at: generatedAt,
        row_count: items.length,
        json_sha256: jsonSha,
        csv_sha256: csvSha,
        correction_instructions:
          'Compare Dataset-Version and SHA-256 checksums before use. Re-download both files when a new edition replaces an earlier release.',
        withdrawal_instructions:
          'Delete any local copy of withdrawn cases immediately when a replacement edition omits them.',
      },
    };
  }

  async getCaseExport(format: 'json' | 'csv'): Promise<ApiResponse<string>> {
    await this.maybeDelay();
    if (this.faults.offline) return { ok: false, status: 0, networkError: true };

    const { datasetVersion, jsonText, csvText } = this.buildExportArtifacts();
    const rawText = format === 'json' ? jsonText : csvText;
    return {
      ok: true,
      status: 200,
      data: rawText,
      rawText,
      datasetVersion: this.faults.exportEditionMismatch
        ? `${datasetVersion}-stale`
        : datasetVersion,
    };
  }
}
