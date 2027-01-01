/**
 * Staff screen & RBAC TypeScript types aligned with specs/openapi.yaml (0.6.0)
 * and docs/technical/staff-screens.md (B09, B11, B13).
 */

import type {
  Disposition,
  FollowUpInput,
  ProcessingState,
  PublicCase,
  PublicReference,
  SubmittedReference,
  TriageState,
  VerificationState,
} from './types';

export type StaffRole = 'reviewer' | 'agency' | 'verifier' | 'publisher' | 'administrator';

export interface StaffSession {
  /** Strictly in-memory session identifier — NEVER persisted to IndexedDB or localStorage (security.md). */
  sessionId: string;
  userId: string;
  displayName: string;
  orgId: string;
  orgName: string;
  role: StaffRole;
  mfaVerified: boolean;
  expiresAt: string;
}

export interface ReportItem {
  report_id: string;
  version: number;
  category: string;
  received_at: string;
  triage_state: TriageState;
  flags: string[];
}

export interface Suggestion {
  case_id: string;
  version: number;
  reason: string;
  conflicting_details?: string;
}

export interface StaffFollowUp {
  follow_up_id: string;
  received_at: string;
  observation: FollowUpInput;
}

export interface StaffReport {
  item: ReportItem;
  description: string;
  site_context?: string;
  submitted_reference?: SubmittedReference;
  claimed_contract_ref?: string;
  linked_case_id?: string;
  observed_at?: string;
  evidence_ids: string[];
  suggestions: Suggestion[];
  follow_ups: StaffFollowUp[];
}

export type ReviewAction =
  | 'request_information'
  | 'restrict'
  | 'reject'
  | 'refer'
  | 'create_case'
  | 'link'
  | 'unlink';

export interface CaseVersion {
  case_id: string;
  version: number;
}

export interface ReviewInput {
  expected_version: number;
  action: ReviewAction;
  reason: string;
  target?: CaseVersion;
  message?: string;
}

export interface ReviewResult {
  report_id: string;
  version: number;
  triage_state: TriageState;
  case?: CaseVersion;
}

export interface CaseItem {
  case_id: string;
  version: number;
  category: string;
  processing_state: ProcessingState;
  updated_at: string;
  organization_id?: string;
}

export interface StaffCase {
  item: CaseItem;
  cycle_id?: string;
  disposition?: Disposition;
  verification_state: VerificationState;
  report_ids: string[];
  evidence_ids: string[];
  assignment_id?: string;
  publication_version: number;
  public_id: string;
  delivery_id?: string;
  /** Internal reviewer context (NEVER exposed to AgencyCase). */
  internal_summary: string;
  approved_site: string;
  source_reference?: PublicReference;
}

export interface GroupingInput {
  expected_version: number;
  action: 'merge' | 'split';
  reason: string;
  report_ids: string[];
  target?: CaseVersion;
}

export interface GroupResult {
  source: CaseVersion;
  destination: CaseVersion;
  event_id: string;
}

export interface AssignmentInput {
  expected_version: number;
  organization_id: string;
  routing_policy_id: string;
  reason: string;
}

export interface OfficeEvent {
  event_id: string;
  type:
    | 'agency_reply'
    | 'progress_update'
    | 'routed'
    | 'acknowledged'
    | 'agency_closed'
    | 'reopened';
  summary: string;
  occurred_at: string;
  recorded_at: string;
  related_event_id?: string;
}

export type AgencyAllowedAction =
  | 'acknowledge'
  | 'start_work'
  | 'agency_reply'
  | 'progress_update'
  | 'close'
  | 'reopen';

export interface AgencyCase {
  item: CaseItem & { organization_id: string };
  approved_description: string;
  approved_site: string;
  source_reference?: PublicReference;
  instructions: string;
  evidence_ids: string[];
  due_at?: string;
  disposition?: Disposition;
  verification_state: VerificationState;
  allowed_actions: AgencyAllowedAction[];
  history: OfficeEvent[];
}

export interface CaseUpdateInput {
  expected_version: number;
  type: 'agency_reply' | 'progress_update';
  occurred_at: string;
  summary: string;
}

export interface TransitionInput {
  expected_version: number;
  next_state: ProcessingState;
  reason: string;
  disposition?: Disposition;
  evidence_unavailable_reason?: string;
  retained_case?: CaseVersion;
  evidence_ids?: string[];
}

export interface MutationResult {
  case_id: string;
  version: number;
  processing_state: ProcessingState;
  event_id: string;
}

export interface AssessmentInput {
  follow_up_ids: string[];
  cycle_id: string;
  expected_version: number;
  outcome: 'confirmed' | 'disputed' | 'inconclusive' | 'not_available';
  rationale: string;
  evidence_ids: string[];
}

export interface PublicationInput {
  expected_version: number;
  expected_publication_version: number;
  projection: PublicCase;
  media_approvals: Array<{ evidence_id: string; derivative_version: number; media_id: string }>;
}

export interface WithdrawalInput {
  expected_version: number;
  publication_version: number;
  reason_code: string;
  correction_instructions: string;
}

export interface PublicationResult {
  public_id: string;
  publication_version: number;
  version: number;
  state: 'published' | 'withdrawn';
}

export interface MembershipGrantInput {
  user_id: string;
  org_id: string;
  role: StaffRole;
  expires_at: string;
  reason: string;
}

export interface MembershipRecord {
  membership_id: string;
  version: number;
  grant: MembershipGrantInput;
  state: 'pending' | 'active' | 'revoked' | 'expired';
  requested_by: string;
  approved_by?: string;
}

export interface MembershipDecisionInput {
  expected_version: number;
  action: 'approve' | 'revoke';
  reason: string;
}
