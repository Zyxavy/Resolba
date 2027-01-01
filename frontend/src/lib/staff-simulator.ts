/**
 * Local fictional Staff & RBAC simulator implementing B09, B11, B13 acceptance rules:
 * - C06/C07: report screening, safe messages, reviewed grouping (split/merge)
 * - C08/C09: cross-office denial (T01), optimistic version conflict (409), reassignment revoking prior office
 * - C10/C11: repair closure vs administrative closure, independent verification blocking resolving office,
 *            accepted dispute atomically reopening case to `in_progress`
 * - C13/C40: separate publication approval starting from clean summary & immediate withdrawal
 * - C23: administrator self-grant rejection, second-reviewer publisher approval, immediate revocation
 *
 * All accounts, organizations, and cases are fictional. No external delivery occurs.
 */

import { generateUuidV4, isValidOperationKey, isValidPathId } from './crypto';
import type { ApiResponse, PublicCase } from './types';
import type {
  AgencyAllowedAction,
  AgencyCase,
  AssessmentInput,
  AssignmentInput,
  CaseItem,
  CaseUpdateInput,
  GroupingInput,
  GroupResult,
  MembershipDecisionInput,
  MembershipGrantInput,
  MembershipRecord,
  MutationResult,
  OfficeEvent,
  PublicationInput,
  PublicationResult,
  ReportItem,
  ReviewInput,
  ReviewResult,
  StaffCase,
  StaffReport,
  StaffFollowUp,
  StaffRole,
  StaffSession,
  TransitionInput,
  WithdrawalInput,
} from './staff-types';

export const FICTIONAL_ORGS = {
  cfmc: { id: '00000000-0000-4000-8000-000000000101', name: 'Fictional CFMC Review Desk' },
  deoNorth: { id: '00000000-0000-4000-8000-000000000102', name: 'Example North District Office' },
  deoSouth: { id: '00000000-0000-4000-8000-000000000103', name: 'Example South District Office' },
  verifier: { id: '00000000-0000-4000-8000-000000000104', name: 'Example Independent Monitor Org' },
  publisher: {
    id: '00000000-0000-4000-8000-000000000105',
    name: 'Resolba Publication Desk (Fictional)',
  },
  admin: { id: '00000000-0000-4000-8000-000000000106', name: 'Resolba Operator Admin (Fictional)' },
} as const;

export const FICTIONAL_STAFF_ACCOUNTS: readonly Omit<StaffSession, 'sessionId' | 'expiresAt'>[] = [
  {
    userId: '00000000-0000-4000-8000-000000001001',
    displayName: 'Reviewer A (CFMC)',
    orgId: FICTIONAL_ORGS.cfmc.id,
    orgName: FICTIONAL_ORGS.cfmc.name,
    role: 'reviewer',
    mfaVerified: true,
  },
  {
    userId: '00000000-0000-4000-8000-000000001002',
    displayName: 'Officer A (North DEO — assigned)',
    orgId: FICTIONAL_ORGS.deoNorth.id,
    orgName: FICTIONAL_ORGS.deoNorth.name,
    role: 'agency',
    mfaVerified: true,
  },
  {
    userId: '00000000-0000-4000-8000-000000001003',
    displayName: 'Officer B (South DEO — unrelated)',
    orgId: FICTIONAL_ORGS.deoSouth.id,
    orgName: FICTIONAL_ORGS.deoSouth.name,
    role: 'agency',
    mfaVerified: true,
  },
  {
    userId: '00000000-0000-4000-8000-000000001004',
    displayName: 'Verifier C (Independent)',
    orgId: FICTIONAL_ORGS.verifier.id,
    orgName: FICTIONAL_ORGS.verifier.name,
    role: 'verifier',
    mfaVerified: true,
  },
  {
    userId: '00000000-0000-4000-8000-000000001005',
    displayName: 'Publisher D (Publication)',
    orgId: FICTIONAL_ORGS.publisher.id,
    orgName: FICTIONAL_ORGS.publisher.name,
    role: 'publisher',
    mfaVerified: true,
  },
  {
    userId: '00000000-0000-4000-8000-000000001006',
    displayName: 'Admin E (Access MFA)',
    orgId: FICTIONAL_ORGS.admin.id,
    orgName: FICTIONAL_ORGS.admin.name,
    role: 'administrator',
    mfaVerified: true,
  },
  {
    userId: '00000000-0000-4000-8000-000000001007',
    displayName: 'Admin F (Second Reviewer)',
    orgId: FICTIONAL_ORGS.admin.id,
    orgName: FICTIONAL_ORGS.admin.name,
    role: 'administrator',
    mfaVerified: true,
  },
] as const;

interface InternalCaseRecord {
  staffCase: StaffCase;
  approvedDescription: string;
  instructions: string;
  history: OfficeEvent[];
  observations?: StaffFollowUp[];
  pastObservations?: StaffFollowUp[];
  assessments?: AssessmentInput[];
  dueAt?: string;
  publishedProjection?: PublicCase;
  withdrawn: boolean;
}

export interface PublicationSyncHooks {
  onPublish?: (projection: PublicCase) => void;
  onWithdraw?: (publicId: string) => void;
}

export class SimulatedStaffBackend {
  private readonly reports = new Map<string, StaffReport>();
  private readonly cases = new Map<string, InternalCaseRecord>();
  private readonly memberships = new Map<string, MembershipRecord>();
  private readonly revokedUserIds = new Set<string>();
  private readonly revokedSessionIds = new Set<string>();
  private readonly idempotencyCache = new Map<string, unknown>();
  private readonly hooks: PublicationSyncHooks;
  private reqCounter = 0;
  public offline = false;

  constructor(hooks: PublicationSyncHooks = {}) {
    this.hooks = hooks;
    this.seedFictionalFixtures();
  }

  private nextReqId(): string {
    this.reqCounter += 1;
    return `staff-sim-${this.reqCounter}`;
  }

  private err<T>(status: number, code: string, message: string): ApiResponse<T> {
    return {
      ok: false,
      status,
      error: { code, message, request_id: this.nextReqId() },
    };
  }

  /** Creates a fictional in-memory staff session (never stored in browser storage). */
  signInAsFictionalPersona(userId: string): StaffSession | null {
    if (this.revokedUserIds.has(userId)) return null;
    const acct = FICTIONAL_STAFF_ACCOUNTS.find((a) => a.userId === userId);
    if (!acct) return null;
    return {
      ...acct,
      sessionId: `mem-sess-${generateUuidV4()}`,
      expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
    };
  }

  revokeSession(sessionId: string): void {
    this.revokedSessionIds.add(sessionId);
  }

  /** Test helper: simulate a concurrent staff write bumping a case version to trigger 409 (C09). */
  bumpCaseVersionForConflictTest(caseId: string): boolean {
    const rec = this.cases.get(caseId);
    if (!rec) return false;
    rec.staffCase.item.version += 1;
    rec.staffCase.item.updated_at = new Date().toISOString();
    return true;
  }

  private validateSession(
    session: StaffSession | null,
    allowedRoles: StaffRole[],
  ): ApiResponse<never> | null {
    if (this.offline) {
      return { ok: false, status: 0, networkError: true };
    }
    if (!session) {
      return this.err(401, 'unauthenticated', 'Sign in with an authorized staff account.');
    }
    if (
      this.revokedSessionIds.has(session.sessionId) ||
      this.revokedUserIds.has(session.userId) ||
      Date.parse(session.expiresAt) <= Date.now()
    ) {
      return this.err(401, 'session_revoked', 'Your staff session has expired or been revoked.');
    }
    if (!allowedRoles.includes(session.role)) {
      return this.err(
        403,
        'forbidden',
        'Your active role is not permitted to perform this action.',
      );
    }
    return null;
  }

  private seedFictionalFixtures(): void {
    const caseRailingId = '00000000-0000-4000-8000-000000002001';
    const caseDrainId = '00000000-0000-4000-8000-000000002002';
    const reportRailing1 = '00000000-0000-4000-8000-000000003001';
    const reportRailing2 = '00000000-0000-4000-8000-000000003002';
    const reportStep = '00000000-0000-4000-8000-000000003003';

    // Three fictional reports on one footbridge (2 railing defects + 1 separate broken step, C39)
    this.reports.set(reportRailing1, {
      item: {
        report_id: reportRailing1,
        version: 1,
        category: 'defect',
        received_at: '2026-12-20T08:00:00Z',
        triage_state: 'linked',
        flags: ['project_match_pending'],
      },
      description: 'Loose metal railing at the east footbridge entrance.',
      site_context: 'East entrance of Example Footbridge',
      submitted_reference: { dataset: 'dpwh', project: '00042', source_version: 'edition-A' },
      linked_case_id: caseRailingId,
      evidence_ids: [],
      suggestions: [],
      follow_ups: [],
    });

    this.reports.set(reportRailing2, {
      item: {
        report_id: reportRailing2,
        version: 1,
        category: 'defect',
        received_at: '2026-12-20T09:15:00Z',
        triage_state: 'received',
        flags: ['possible_duplicate', 'project_match_pending'],
      },
      description: 'Second resident noticed the same east railing shaking when held.',
      site_context: 'East ramp handrail, Example Footbridge',
      submitted_reference: { dataset: 'dpwh', project: '00042', source_version: 'edition-A' },
      evidence_ids: [],
      suggestions: [
        {
          case_id: caseRailingId,
          version: 2,
          reason: 'Same asset reference (00042) and defect category (railing at east entrance).',
        },
      ],
      follow_ups: [],
    });

    this.reports.set(reportStep, {
      item: {
        report_id: reportStep,
        version: 1,
        category: 'defect',
        received_at: '2026-12-20T10:30:00Z',
        triage_state: 'received',
        flags: ['unmatched_site', 'different_defect_location'],
      },
      description: 'Broken concrete step on the west staircase of the footbridge.',
      site_context: 'West stairs of Example Footbridge',
      evidence_ids: [],
      suggestions: [
        {
          case_id: caseRailingId,
          version: 2,
          reason: 'Same footbridge mentioned in site text.',
          conflicting_details:
            'Existing case covers the east railing; this report describes a broken west step — matching the bridge alone is insufficient.',
        },
      ],
      follow_ups: [],
    });

    // Case 1: Active case assigned to North DEO (routed -> ready for acknowledgment / work)
    this.cases.set(caseRailingId, {
      staffCase: {
        item: {
          case_id: caseRailingId,
          version: 2,
          category: 'defect',
          processing_state: 'routed',
          updated_at: '2026-12-20T08:30:00Z',
          organization_id: FICTIONAL_ORGS.deoNorth.id,
        },
        disposition: null,
        verification_state: 'not_applicable',
        report_ids: [reportRailing1],
        evidence_ids: [],
        assignment_id: '00000000-0000-4000-8000-000000004001',
        publication_version: 0,
        public_id: 'footbridge-railing-01',
        internal_summary: 'Internal reviewer note: verify welds on east railing (private).',
        approved_site: 'East entrance of Example Footbridge',
        source_reference: {
          source_system: 'example-budget',
          dataset: 'dpwh',
          source_key: '00042',
          source_version: 'edition-A',
          stage: 'proposal',
        },
      },
      approvedDescription:
        'Inspect the loose handrail along the east entrance of Example Footbridge.',
      instructions: 'Inspect the railing welds and report findings with dated evidence.',
      history: [
        {
          event_id: '00000000-0000-4000-8000-000000005001',
          type: 'routed',
          summary: 'Confirmed referral delivered to Example North District Office (fictional).',
          occurred_at: '2026-12-20T08:25:00Z',
          recorded_at: '2026-12-20T08:30:00Z',
        },
      ],
      withdrawn: false,
    });

    // Case 2: Agency reports fixed, awaiting independent verification (C10)
    this.cases.set(caseDrainId, {
      staffCase: {
        item: {
          case_id: caseDrainId,
          version: 4,
          category: 'defect',
          processing_state: 'agency_closed',
          updated_at: '2026-12-20T16:15:00Z',
          organization_id: FICTIONAL_ORGS.deoNorth.id,
        },
        cycle_id: '00000000-0000-4000-8000-000000006001',
        disposition: 'fixed',
        verification_state: 'pending',
        report_ids: [],
        evidence_ids: [],
        assignment_id: '00000000-0000-4000-8000-000000004002',
        publication_version: 2,
        public_id: 'drainage-two',
        internal_summary: 'Private note: check outfall grate after heavy rain.',
        approved_site: 'Example Creek storm drain outfall',
        source_reference: {
          source_system: 'example-portal',
          dataset: 'dpwh',
          source_key: '00108',
          source_version: 'edition-A',
          stage: 'awarded_contract',
        },
      },
      observations: ['7001', '7002'].map((suffix, index) => ({
        follow_up_id: '00000000-0000-4000-8000-00000000' + suffix,
        received_at: index ? '2026-12-22T02:00:00Z' : '2026-12-21T02:00:00Z',
        observation: {
          kind: 'dispute',
          text: 'The grate remains blocked.',
          claim_ref: 'drain-claim-A',
        },
      })),
      approvedDescription: 'Blocked storm drain outfall along Example Creek.',
      instructions: 'Clear debris and inspect grate alignment.',
      history: [
        {
          event_id: '00000000-0000-4000-8000-000000005002',
          type: 'agency_closed',
          summary:
            'Example North District Office closed case as fixed (pending independent check).',
          occurred_at: '2026-12-20T16:10:00Z',
          recorded_at: '2026-12-20T16:15:00Z',
        },
      ],
      withdrawn: false,
    });

    // Seed memberships (including one active publisher & one pending publisher awaiting second reviewer)
    const activeReviewerMem: MembershipRecord = {
      membership_id: '00000000-0000-4000-8000-000000007001',
      version: 1,
      grant: {
        user_id: FICTIONAL_STAFF_ACCOUNTS[0].userId,
        org_id: FICTIONAL_ORGS.cfmc.id,
        role: 'reviewer',
        expires_at: '2027-04-01T00:00:00Z',
        reason: 'Pilot triage reviewer (fictional)',
      },
      state: 'active',
      requested_by: FICTIONAL_STAFF_ACCOUNTS[5].userId,
      approved_by: FICTIONAL_STAFF_ACCOUNTS[6].userId,
    };

    const pendingPublisherMem: MembershipRecord = {
      membership_id: '00000000-0000-4000-8000-000000007002',
      version: 1,
      grant: {
        user_id: FICTIONAL_STAFF_ACCOUNTS[4].userId,
        org_id: FICTIONAL_ORGS.publisher.id,
        role: 'publisher',
        expires_at: '2027-04-01T00:00:00Z',
        reason: 'Pending second-reviewer approval for publication desk (fictional)',
      },
      state: 'pending',
      requested_by: FICTIONAL_STAFF_ACCOUNTS[5].userId,
    };

    this.memberships.set(activeReviewerMem.membership_id, activeReviewerMem);
    this.memberships.set(pendingPublisherMem.membership_id, pendingPublisherMem);
  }

  // --- Reports (Reviewer only; Administrator alone gets NO report access per staff-screens.md) ---

  async listReports(session: StaffSession | null): Promise<ApiResponse<{ items: ReportItem[] }>> {
    const authErr = this.validateSession(session, ['reviewer']);
    if (authErr) return authErr;
    const items = Array.from(this.reports.values()).map((r) => structuredClone(r.item));
    return { ok: true, status: 200, data: { items } };
  }

  async getStaffReport(
    session: StaffSession | null,
    reportId: string,
  ): Promise<ApiResponse<StaffReport>> {
    const authErr = this.validateSession(session, ['reviewer']);
    if (authErr) return authErr;
    const found = this.reports.get(reportId);
    if (!found) return this.err(404, 'not_found', 'Report not found.');
    return { ok: true, status: 200, data: structuredClone(found) };
  }

  async reviewReport(
    session: StaffSession | null,
    reportId: string,
    idempotencyKey: string,
    input: ReviewInput,
  ): Promise<ApiResponse<ReviewResult>> {
    const authErr = this.validateSession(session, ['reviewer']);
    if (authErr) return authErr;
    if (!isValidOperationKey(idempotencyKey))
      return this.err(400, 'invalid_key', 'Invalid operation key.');

    const cacheKey = `${session!.userId}:review:${reportId}:${idempotencyKey}`;
    if (this.idempotencyCache.has(cacheKey)) {
      return {
        ok: true,
        status: 200,
        data: structuredClone(this.idempotencyCache.get(cacheKey) as ReviewResult),
      };
    }

    const report = this.reports.get(reportId);
    if (!report) return this.err(404, 'not_found', 'Report not found.');
    if (report.item.version !== input.expected_version) {
      return this.err(
        409,
        'stale_version',
        'Someone changed this report. Review the latest version before saving.',
      );
    }
    if (!/\S/.test(input.reason)) {
      return this.err(422, 'reason_required', 'An internal review reason is required.');
    }
    if (
      (input.action === 'request_information' ||
        input.action === 'reject' ||
        input.action === 'refer') &&
      (!input.message || !/\S/.test(input.message))
    ) {
      return this.err(
        422,
        'safe_message_required',
        'A safe explanation for the resident is required for this action.',
      );
    }

    let linkedCaseVersion: { case_id: string; version: number } | undefined;

    if (input.action === 'create_case') {
      const newCaseId = generateUuidV4();
      const publicId = `case-${newCaseId.slice(0, 8)}`;
      const newCase: InternalCaseRecord = {
        staffCase: {
          item: {
            case_id: newCaseId,
            version: 1,
            category: report.item.category,
            processing_state: 'triage',
            updated_at: new Date().toISOString(),
          },
          disposition: null,
          verification_state: 'not_applicable',
          report_ids: [reportId],
          evidence_ids: [...report.evidence_ids],
          publication_version: 0,
          public_id: publicId,
          internal_summary: `Created from report ${reportId}: ${input.reason}`,
          approved_site: report.site_context ?? 'Site pending review',
        },
        approvedDescription: report.description,
        instructions: 'Review submitted issue and verify site.',
        history: [],
        withdrawn: false,
      };
      this.cases.set(newCaseId, newCase);
      report.linked_case_id = newCaseId;
      report.item.triage_state = 'linked';
      linkedCaseVersion = { case_id: newCaseId, version: 1 };
    } else if (input.action === 'link') {
      if (!input.target) return this.err(422, 'target_required', 'Select a target case to link.');
      const target = this.cases.get(input.target.case_id);
      if (!target) return this.err(404, 'not_found', 'Target case not found.');
      if (target.staffCase.item.version !== input.target.version) {
        return this.err(
          409,
          'stale_version',
          'Someone changed this case. Review the latest version before saving.',
        );
      }
      if (!target.staffCase.report_ids.includes(reportId)) {
        target.staffCase.report_ids.push(reportId);
      }
      target.staffCase.item.version += 1;
      target.staffCase.item.updated_at = new Date().toISOString();
      report.linked_case_id = target.staffCase.item.case_id;
      report.item.triage_state = 'linked';
      linkedCaseVersion = {
        case_id: target.staffCase.item.case_id,
        version: target.staffCase.item.version,
      };
    } else if (input.action === 'unlink') {
      if (report.linked_case_id) {
        const prev = this.cases.get(report.linked_case_id);
        if (prev) {
          prev.staffCase.report_ids = prev.staffCase.report_ids.filter((id) => id !== reportId);
          prev.staffCase.item.version += 1;
        }
      }
      report.linked_case_id = undefined;
      report.item.triage_state = 'under_review';
    } else if (input.action === 'request_information') {
      report.item.triage_state = 'needs_information';
    } else if (input.action === 'reject') {
      report.item.triage_state = 'rejected';
    } else if (input.action === 'refer') {
      report.item.triage_state = 'referred';
    } else if (input.action === 'restrict') {
      report.item.triage_state = 'under_review';
      if (!report.item.flags.includes('restricted')) report.item.flags.push('restricted');
    }

    report.item.version += 1;
    const result: ReviewResult = {
      report_id: reportId,
      version: report.item.version,
      triage_state: report.item.triage_state,
      ...(linkedCaseVersion ? { case: linkedCaseVersion } : {}),
    };
    this.idempotencyCache.set(cacheKey, result);
    return { ok: true, status: 200, data: structuredClone(result) };
  }

  // --- Cases (scoped by role & organization) ---

  async listStaffCases(session: StaffSession | null): Promise<ApiResponse<{ items: CaseItem[] }>> {
    const authErr = this.validateSession(session, ['reviewer', 'agency', 'verifier', 'publisher']);
    if (authErr) return authErr;

    let recs = Array.from(this.cases.values());
    if (session!.role === 'agency') {
      // Cross-office isolation (T01, C09): officer sees ONLY cases assigned to their office
      recs = recs.filter((c) => c.staffCase.item.organization_id === session!.orgId);
    } else if (session!.role === 'verifier') {
      // Verifier focuses on agency_closed repair claims (never their own office)
      recs = recs.filter(
        (c) =>
          c.staffCase.item.processing_state === 'agency_closed' &&
          c.staffCase.disposition === 'fixed',
      );
    }

    return {
      ok: true,
      status: 200,
      data: { items: recs.map((r) => structuredClone(r.staffCase.item)) },
    };
  }

  async getStaffCase(
    session: StaffSession | null,
    caseId: string,
  ): Promise<ApiResponse<StaffCase>> {
    // Agency officers MUST use getAgencyCase — never get raw reviewer case detail (staff-screens.md)
    const authErr = this.validateSession(session, ['reviewer', 'verifier', 'publisher']);
    if (authErr) return authErr;
    const rec = this.cases.get(caseId);
    if (!rec) return this.err(404, 'not_found', 'Case not found.');
    const copy = structuredClone(rec.staffCase);
    // Scoped read: verifiers and publishers should not see raw report_ids or internal reviewer notes
    if (session!.role === 'verifier' || session!.role === 'publisher') {
      copy.report_ids = [];
      copy.internal_summary = '';
    }
    return { ok: true, status: 200, data: copy };
  }

  async getAgencyCase(
    session: StaffSession | null,
    caseId: string,
  ): Promise<ApiResponse<AgencyCase>> {
    const authErr = this.validateSession(session, ['agency']);
    if (authErr) return authErr;
    const rec = this.cases.get(caseId);
    // Cross-office denial (T01, C09): hide/deny cases not assigned to the caller's office
    if (!rec || rec.staffCase.item.organization_id !== session!.orgId) {
      return this.err(403, 'forbidden', 'This case is not assigned to your office.');
    }

    const allowed: AgencyAllowedAction[] = [];
    const st = rec.staffCase.item.processing_state;
    if (st === 'routed') {
      allowed.push('acknowledge');
    } else if (st === 'acknowledged') {
      allowed.push('start_work', 'agency_reply', 'progress_update', 'close');
    } else if (st === 'in_progress') {
      allowed.push('agency_reply', 'progress_update', 'close');
    } else if (st === 'agency_closed') {
      allowed.push('reopen');
    }

    return {
      ok: true,
      status: 200,
      data: {
        item: {
          ...structuredClone(rec.staffCase.item),
          organization_id: rec.staffCase.item.organization_id!,
        },
        approved_description: rec.approvedDescription,
        approved_site: rec.staffCase.approved_site,
        source_reference: rec.staffCase.source_reference
          ? structuredClone(rec.staffCase.source_reference)
          : undefined,
        instructions: rec.instructions,
        evidence_ids: [...rec.staffCase.evidence_ids],
        due_at: rec.dueAt,
        disposition: rec.staffCase.disposition,
        verification_state: rec.staffCase.verification_state,
        allowed_actions: allowed,
        history: structuredClone(rec.history),
      },
    };
  }

  async changeGrouping(
    session: StaffSession | null,
    caseId: string,
    idempotencyKey: string,
    input: GroupingInput,
  ): Promise<ApiResponse<GroupResult>> {
    const authErr = this.validateSession(session, ['reviewer']);
    if (authErr) return authErr;
    if (!isValidOperationKey(idempotencyKey))
      return this.err(400, 'invalid_key', 'Invalid operation key.');
    const source = this.cases.get(caseId);
    if (!source) return this.err(404, 'not_found', 'Source case not found.');
    if (source.staffCase.item.version !== input.expected_version) {
      return this.err(
        409,
        'stale_version',
        'Someone changed this case. Review the latest version before saving.',
      );
    }
    if (!/\S/.test(input.reason) || input.report_ids.length === 0) {
      return this.err(422, 'validation_error', 'Select at least one report and supply a reason.');
    }

    if (input.action === 'split') {
      const destId = generateUuidV4();
      source.staffCase.report_ids = source.staffCase.report_ids.filter(
        (id) => !input.report_ids.includes(id),
      );
      source.staffCase.item.version += 1;
      source.staffCase.item.updated_at = new Date().toISOString();

      const dest: InternalCaseRecord = {
        staffCase: {
          item: {
            case_id: destId,
            version: 1,
            category: source.staffCase.item.category,
            processing_state: 'triage',
            updated_at: new Date().toISOString(),
          },
          disposition: null,
          verification_state: 'not_applicable',
          report_ids: [...input.report_ids],
          evidence_ids: [],
          publication_version: 0,
          public_id: `split-${destId.slice(0, 8)}`,
          internal_summary: `Split from ${caseId}: ${input.reason}`,
          approved_site: source.staffCase.approved_site,
        },
        approvedDescription: source.approvedDescription,
        instructions: source.instructions,
        history: [],
        withdrawn: false,
      };
      this.cases.set(destId, dest);
      for (const rId of input.report_ids) {
        const rep = this.reports.get(rId);
        if (rep) rep.linked_case_id = destId;
      }
      return {
        ok: true,
        status: 200,
        data: {
          source: { case_id: caseId, version: source.staffCase.item.version },
          destination: { case_id: destId, version: 1 },
          event_id: generateUuidV4(),
        },
      };
    }

    // Merge
    if (!input.target)
      return this.err(422, 'target_required', 'Target case is required for merge.');
    if (input.target.case_id === caseId) {
      return this.err(422, 'circular_target', 'Cannot merge a case into itself.');
    }
    const dest = this.cases.get(input.target.case_id);
    if (!dest) return this.err(404, 'not_found', 'Target case not found.');
    if (dest.staffCase.item.version !== input.target.version) {
      return this.err(
        409,
        'stale_version',
        'Someone changed the target case. Refresh both cases before merging.',
      );
    }
    for (const rId of input.report_ids) {
      if (!dest.staffCase.report_ids.includes(rId)) dest.staffCase.report_ids.push(rId);
      const rep = this.reports.get(rId);
      if (rep) rep.linked_case_id = dest.staffCase.item.case_id;
    }
    source.staffCase.report_ids = source.staffCase.report_ids.filter(
      (id) => !input.report_ids.includes(id),
    );
    source.staffCase.item.version += 1;
    dest.staffCase.item.version += 1;
    return {
      ok: true,
      status: 200,
      data: {
        source: { case_id: caseId, version: source.staffCase.item.version },
        destination: { case_id: dest.staffCase.item.case_id, version: dest.staffCase.item.version },
        event_id: generateUuidV4(),
      },
    };
  }

  async assignOffice(
    session: StaffSession | null,
    caseId: string,
    idempotencyKey: string,
    input: AssignmentInput,
  ): Promise<ApiResponse<MutationResult>> {
    const authErr = this.validateSession(session, ['reviewer']);
    if (authErr) return authErr;
    if (!isValidOperationKey(idempotencyKey))
      return this.err(400, 'invalid_key', 'Invalid operation key.');

    const rec = this.cases.get(caseId);
    if (!rec) return this.err(404, 'not_found', 'Case not found.');
    if (rec.staffCase.item.version !== input.expected_version) {
      return this.err(
        409,
        'stale_version',
        'Someone changed this case. Review the latest version before saving.',
      );
    }
    if (!/\S/.test(input.reason)) {
      return this.err(422, 'reason_required', 'A routing reason is required.');
    }

    // Reassignment immediately strips the former office's write scope & moves state to ready_to_route (C09)
    rec.staffCase.item.organization_id = input.organization_id;
    rec.staffCase.assignment_id = generateUuidV4();
    rec.staffCase.item.processing_state = 'ready_to_route';
    rec.staffCase.item.version += 1;
    rec.staffCase.item.updated_at = new Date().toISOString();

    const eventId = generateUuidV4();
    return {
      ok: true,
      status: 200,
      data: {
        case_id: caseId,
        version: rec.staffCase.item.version,
        processing_state: rec.staffCase.item.processing_state,
        event_id: eventId,
      },
    };
  }

  async recordCaseUpdate(
    session: StaffSession | null,
    caseId: string,
    idempotencyKey: string,
    input: CaseUpdateInput,
  ): Promise<ApiResponse<MutationResult>> {
    const authErr = this.validateSession(session, ['agency']);
    if (authErr) return authErr;
    if (!isValidOperationKey(idempotencyKey))
      return this.err(400, 'invalid_key', 'Invalid operation key.');

    const rec = this.cases.get(caseId);
    if (!rec || rec.staffCase.item.organization_id !== session!.orgId) {
      return this.err(403, 'forbidden', 'This case is not assigned to your office.');
    }
    if (rec.staffCase.item.version !== input.expected_version) {
      return this.err(
        409,
        'stale_version',
        'Someone changed this case. Review the latest version before saving.',
      );
    }
    if (!/\S/.test(input.summary)) {
      return this.err(422, 'summary_required', 'Enter an update summary.');
    }

    const now = new Date().toISOString();
    const eventId = generateUuidV4();
    rec.history.push({
      event_id: eventId,
      type: input.type,
      summary: input.summary.trim(),
      occurred_at: input.occurred_at || now,
      recorded_at: now,
    });
    // Office replies and progress updates keep the case state unchanged (case-rules.md)
    rec.staffCase.item.version += 1;
    rec.staffCase.item.updated_at = now;

    return {
      ok: true,
      status: 200,
      data: {
        case_id: caseId,
        version: rec.staffCase.item.version,
        processing_state: rec.staffCase.item.processing_state,
        event_id: eventId,
      },
    };
  }

  async transitionCase(
    session: StaffSession | null,
    caseId: string,
    idempotencyKey: string,
    input: TransitionInput,
  ): Promise<ApiResponse<MutationResult>> {
    const authErr = this.validateSession(session, ['agency', 'reviewer']);
    if (authErr) return authErr;
    if (!isValidOperationKey(idempotencyKey))
      return this.err(400, 'invalid_key', 'Invalid operation key.');

    const rec = this.cases.get(caseId);
    if (!rec) return this.err(404, 'not_found', 'Case not found.');
    if (session!.role === 'agency' && rec.staffCase.item.organization_id !== session!.orgId) {
      return this.err(403, 'forbidden', 'This case is not assigned to your office.');
    }
    if (rec.staffCase.item.version !== input.expected_version) {
      return this.err(
        409,
        'stale_version',
        'Someone changed this case. Review the latest version before saving.',
      );
    }
    if (!/\S/.test(input.reason)) {
      return this.err(422, 'reason_required', 'A reason is required for this transition.');
    }

    const from = rec.staffCase.item.processing_state;
    const to = input.next_state;

    // Enforce state transitions per case-rules.md
    const valid =
      (from === 'routed' && to === 'acknowledged') ||
      (from === 'acknowledged' && (to === 'in_progress' || to === 'agency_closed')) ||
      (from === 'in_progress' && to === 'agency_closed') ||
      (from === 'agency_closed' && to === 'in_progress') ||
      (session!.role === 'reviewer' && from === 'ready_to_route' && to === 'routed');

    if (!valid) {
      return this.err(422, 'invalid_transition', `Cannot transition case from ${from} to ${to}.`);
    }

    if (to === 'agency_closed') {
      if (!input.disposition) {
        return this.err(422, 'disposition_required', 'Choose a closure disposition.');
      }
      const hasEvidence = Boolean(input.evidence_ids && input.evidence_ids.length > 0);
      const hasUnavailableReason = Boolean(
        input.evidence_unavailable_reason && /\S/.test(input.evidence_unavailable_reason),
      );
      if (!hasEvidence && !hasUnavailableReason) {
        return this.err(
          422,
          'evidence_or_reason_required',
          'Attach supporting evidence or explain why evidence is unavailable.',
        );
      }
      if (input.disposition === 'duplicate') {
        if (!input.retained_case || input.retained_case.case_id === caseId) {
          return this.err(
            422,
            'retained_case_required',
            'Duplicate closure requires a distinct retained case ID and version.',
          );
        }
        const retained = this.cases.get(input.retained_case.case_id);
        if (!retained || retained.staffCase.item.version !== input.retained_case.version) {
          return this.err(
            409,
            'stale_version',
            'Retained target case version is stale or missing.',
          );
        }
      }
      rec.staffCase.disposition = input.disposition;
      rec.staffCase.cycle_id = generateUuidV4();
      // Only a `fixed` claim opens independent verification (C11)
      rec.staffCase.verification_state =
        input.disposition === 'fixed' ? 'pending' : 'not_applicable';
    } else if (from === 'agency_closed' && to === 'in_progress') {
      (rec.pastObservations ??= []).push(...(rec.observations ?? []));
      rec.observations = [];
      delete rec.staffCase.cycle_id;
      rec.staffCase.disposition = null;
      rec.staffCase.verification_state = 'not_applicable';
    }

    const now = new Date().toISOString();
    rec.staffCase.item.processing_state = to;
    rec.staffCase.item.version += 1;
    rec.staffCase.item.updated_at = now;
    const eventId = generateUuidV4();
    rec.history.push({
      event_id: eventId,
      type:
        to === 'agency_closed'
          ? 'agency_closed'
          : to === 'acknowledged'
            ? 'acknowledged'
            : from === 'agency_closed'
              ? 'reopened'
              : 'progress_update',
      summary: `State changed to ${to}${to === 'agency_closed' ? ` (${input.disposition})` : ''}: ${input.reason}`,
      occurred_at: now,
      recorded_at: now,
    });

    return {
      ok: true,
      status: 200,
      data: {
        case_id: caseId,
        version: rec.staffCase.item.version,
        processing_state: to,
        event_id: eventId,
      },
    };
  }

  // --- Independent Verification (C10, C11) ---

  // Fictional verifier view only. A live scoped read still needs partner approval.
  reviewContext(session: StaffSession | null, caseId: string) {
    if (this.validateSession(session, ['verifier'])) return null;
    const rec = this.cases.get(caseId);
    if (!rec || rec.staffCase.item.organization_id === session!.orgId) return null;
    return structuredClone({
      observations: rec.observations ?? [],
      pastObservations: rec.pastObservations ?? [],
      assessments: rec.assessments ?? [],
    });
  }

  async assessResolution(
    session: StaffSession | null,
    caseId: string,
    idempotencyKey: string,
    input: AssessmentInput,
  ): Promise<ApiResponse<MutationResult>> {
    const authErr = this.validateSession(session, ['verifier']);
    if (authErr) return authErr;
    if (!isValidOperationKey(idempotencyKey))
      return this.err(400, 'invalid_key', 'Invalid operation key.');

    const rec = this.cases.get(caseId);
    if (!rec) return this.err(404, 'not_found', 'Case not found.');
    // Responsible office can NEVER verify its own repair (C10, case-rules.md)
    if (rec.staffCase.item.organization_id === session!.orgId) {
      return this.err(
        403,
        'conflict_of_interest',
        'An office cannot independently verify its own work.',
      );
    }
    if (rec.staffCase.item.version !== input.expected_version) {
      return this.err(
        409,
        'stale_version',
        'Someone changed this case. Review the latest version before saving.',
      );
    }
    if (
      rec.staffCase.item.processing_state !== 'agency_closed' ||
      rec.staffCase.disposition !== 'fixed'
    ) {
      return this.err(
        422,
        'not_a_repair_claim',
        'Independent verification applies only to an agency repair claim.',
      );
    }
    if (!rec.staffCase.cycle_id || rec.staffCase.cycle_id !== input.cycle_id) {
      return this.err(
        409,
        'stale_cycle',
        'Repair cycle changed; refresh before recording assessment.',
      );
    }
    if (!/\S/.test(input.rationale)) {
      return this.err(422, 'rationale_required', 'Provide a rationale for this assessment.');
    }

    const now = new Date().toISOString();
    const eventId = generateUuidV4();

    const ids = input.follow_up_ids;
    if (
      !Array.isArray(ids) ||
      new Set(ids).size !== ids.length ||
      ids.some((id) => !rec.observations?.some((o) => o.follow_up_id === id))
    ) {
      return this.err(422, 'invalid_observation', 'Select observations for this repair only.');
    }
    (rec.assessments ??= []).push({
      ...input,
      follow_up_ids: [...ids],
      evidence_ids: [...input.evidence_ids],
    });
    if (input.outcome === 'disputed') {
      rec.staffCase.item.processing_state = 'in_progress';
      rec.staffCase.disposition = null;
      rec.staffCase.verification_state = 'not_applicable';
      delete rec.staffCase.cycle_id;
      (rec.pastObservations ??= []).push(...(rec.observations ?? []));
      rec.observations = [];
      rec.history.push({
        event_id: eventId,
        type: 'reopened',
        summary: 'Reopened after independent review.',
        occurred_at: now,
        recorded_at: now,
      });
      rec.withdrawn = true;
      rec.publishedProjection = undefined;
      rec.staffCase.publication_version++;
      this.hooks.onWithdraw?.(rec.staffCase.public_id);
    } else {
      rec.staffCase.verification_state = input.outcome;
      const reviewed = rec.observations?.filter((o) => ids.includes(o.follow_up_id)) ?? [];
      (rec.pastObservations ??= []).push(...reviewed);
      rec.observations = rec.observations?.filter((o) => !ids.includes(o.follow_up_id));
    }

    rec.staffCase.item.version += 1;
    rec.staffCase.item.updated_at = now;

    return {
      ok: true,
      status: 200,
      data: {
        case_id: caseId,
        version: rec.staffCase.item.version,
        processing_state: rec.staffCase.item.processing_state,
        event_id: eventId,
      },
    };
  }

  // --- Publication & Withdrawal (C13, C40) ---

  async publishCase(
    session: StaffSession | null,
    caseId: string,
    idempotencyKey: string,
    input: PublicationInput,
  ): Promise<ApiResponse<PublicationResult>> {
    const authErr = this.validateSession(session, ['publisher']);
    if (authErr) return authErr;
    if (!isValidOperationKey(idempotencyKey))
      return this.err(400, 'invalid_key', 'Invalid operation key.');

    const rec = this.cases.get(caseId);
    if (!rec) return this.err(404, 'not_found', 'Case not found.');
    if (
      rec.staffCase.item.version !== input.expected_version ||
      rec.staffCase.publication_version !== input.expected_publication_version
    ) {
      return this.err(
        409,
        'stale_version',
        'Someone changed this case or publication revision. Refresh the preview before publishing.',
      );
    }
    if (!/\S/.test(input.projection.summary)) {
      return this.err(422, 'summary_required', 'Enter an approved, redacted public summary.');
    }

    if (
      !isValidPathId(input.projection.public_id) ||
      input.projection.public_id !== rec.staffCase.public_id ||
      input.media_approvals.some((media) => !isValidPathId(media.media_id))
    ) {
      return this.err(422, 'invalid_public_id', 'Check the public case and media references.');
    }
    const nextPubVersion = rec.staffCase.publication_version + 1;
    const projection: PublicCase = {
      ...structuredClone(input.projection),
      publication_version: nextPubVersion,
    };

    rec.staffCase.publication_version = nextPubVersion;
    rec.staffCase.item.version += 1;
    rec.staffCase.item.updated_at = new Date().toISOString();
    rec.publishedProjection = projection;
    rec.withdrawn = false;
    this.hooks.onPublish?.(projection);

    return {
      ok: true,
      status: 200,
      data: {
        public_id: projection.public_id,
        publication_version: nextPubVersion,
        version: rec.staffCase.item.version,
        state: 'published',
      },
    };
  }

  async withdrawCase(
    session: StaffSession | null,
    caseId: string,
    idempotencyKey: string,
    input: WithdrawalInput,
  ): Promise<ApiResponse<PublicationResult>> {
    const authErr = this.validateSession(session, ['publisher']);
    if (authErr) return authErr;
    if (!isValidOperationKey(idempotencyKey))
      return this.err(400, 'invalid_key', 'Invalid operation key.');

    const rec = this.cases.get(caseId);
    if (!rec) return this.err(404, 'not_found', 'Case not found.');
    if (
      rec.staffCase.item.version !== input.expected_version ||
      rec.staffCase.publication_version !== input.publication_version
    ) {
      return this.err(
        409,
        'stale_version',
        'Case or publication version changed before withdrawal.',
      );
    }
    if (!/\S/.test(input.reason_code) || !/\S/.test(input.correction_instructions)) {
      return this.err(
        422,
        'withdrawal_details_required',
        'Reason code and correction instructions are required for withdrawal.',
      );
    }

    rec.withdrawn = true;
    rec.publishedProjection = undefined;
    rec.staffCase.item.version += 1;
    rec.staffCase.item.updated_at = new Date().toISOString();
    this.hooks.onWithdraw?.(rec.staffCase.public_id);

    return {
      ok: true,
      status: 200,
      data: {
        public_id: rec.staffCase.public_id,
        publication_version: rec.staffCase.publication_version,
        version: rec.staffCase.item.version,
        state: 'withdrawn',
      },
    };
  }

  // --- Access Administration (C23: MFA, no self-grant, second reviewer for publisher, immediate revocation) ---

  async listMemberships(
    session: StaffSession | null,
  ): Promise<ApiResponse<{ items: MembershipRecord[] }>> {
    const authErr = this.validateSession(session, ['administrator']);
    if (authErr) return authErr;
    if (!session!.mfaVerified) {
      return this.err(
        403,
        'mfa_required',
        'Multifactor authentication is required for access administration.',
      );
    }
    return {
      ok: true,
      status: 200,
      data: { items: Array.from(this.memberships.values()).map((m) => structuredClone(m)) },
    };
  }

  async requestMembership(
    session: StaffSession | null,
    idempotencyKey: string,
    input: MembershipGrantInput,
  ): Promise<ApiResponse<MembershipRecord>> {
    const authErr = this.validateSession(session, ['administrator']);
    if (authErr) return authErr;
    if (!session!.mfaVerified) {
      return this.err(403, 'mfa_required', 'Multifactor authentication is required.');
    }
    if (!isValidOperationKey(idempotencyKey))
      return this.err(400, 'invalid_key', 'Invalid operation key.');

    // Reject self-grants (C23, staff-screens.md)
    if (input.user_id === session!.userId) {
      return this.err(
        403,
        'self_grant_forbidden',
        'Administrators cannot grant roles to themselves.',
      );
    }
    if (!/\S/.test(input.reason)) {
      return this.err(422, 'reason_required', 'A reason is required for access grants.');
    }

    const record: MembershipRecord = {
      membership_id: generateUuidV4(),
      version: 1,
      grant: structuredClone(input),
      // Publisher role ALWAYS requires a second independent reviewer to approve (C23)
      state: input.role === 'publisher' ? 'pending' : 'active',
      requested_by: session!.userId,
      ...(input.role !== 'publisher' ? { approved_by: session!.userId } : {}),
    };
    this.memberships.set(record.membership_id, record);
    return { ok: true, status: 200, data: structuredClone(record) };
  }

  async decideMembership(
    session: StaffSession | null,
    membershipId: string,
    idempotencyKey: string,
    input: MembershipDecisionInput,
  ): Promise<ApiResponse<MembershipRecord>> {
    const authErr = this.validateSession(session, ['administrator']);
    if (authErr) return authErr;
    if (!session!.mfaVerified) {
      return this.err(403, 'mfa_required', 'Multifactor authentication is required.');
    }
    if (!isValidOperationKey(idempotencyKey))
      return this.err(400, 'invalid_key', 'Invalid operation key.');

    const rec = this.memberships.get(membershipId);
    if (!rec) return this.err(404, 'not_found', 'Membership record not found.');
    if (rec.version !== input.expected_version) {
      return this.err(409, 'stale_version', 'Membership record changed; refresh and try again.');
    }
    if (!/\S/.test(input.reason)) {
      return this.err(422, 'reason_required', 'Provide a reason for this access decision.');
    }

    if (input.action === 'approve') {
      // Independent second reviewer check (C23)
      if (rec.requested_by === session!.userId || rec.grant.user_id === session!.userId) {
        return this.err(
          403,
          'independent_reviewer_required',
          'A different authorized reviewer must approve this publisher grant.',
        );
      }
      rec.state = 'active';
      rec.approved_by = session!.userId;
      this.revokedUserIds.delete(rec.grant.user_id);
    } else {
      rec.state = 'revoked';
      // Immediate revocation takes effect across active views and subsequent actions (C23)
      this.revokedUserIds.add(rec.grant.user_id);
    }

    rec.version += 1;
    return { ok: true, status: 200, data: structuredClone(rec) };
  }
}
