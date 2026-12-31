/**
 * Resolba core TypeScript types aligned with specs/openapi.yaml (draft 0.6.0)
 * and docs/technical/offline-protocol.md.
 */

export type Language = 'en' | 'fil';

export type Dataset = 'dpwh' | 'fmr' | 'hfep' | 'nia';

export const ALLOWED_DATASETS: readonly Dataset[] = ['dpwh', 'fmr', 'hfep', 'nia'] as const;

export type PrototypeCategory = 'defect' | 'location_mismatch';

export type IntakeMode = 'submit' | 'recover';

export type TriageState =
  | 'received'
  | 'under_review'
  | 'linked'
  | 'needs_information'
  | 'rejected'
  | 'referred';

export type ProcessingState =
  | 'triage'
  | 'ready_to_route'
  | 'routed'
  | 'acknowledged'
  | 'in_progress'
  | 'agency_closed';

export type Disposition =
  | 'fixed'
  | 'no_defect_found'
  | 'not_in_scope'
  | 'referred_external'
  | 'duplicate'
  | 'insufficient_information'
  | 'other'
  | null;

export type VerificationState =
  | 'pending'
  | 'confirmed'
  | 'inconclusive'
  | 'not_available'
  | 'not_applicable';

export interface SubmittedReference {
  dataset: Dataset;
  project: string;
  portal?: string;
  source_version?: string;
}

export interface Reference {
  source_system: string;
  dataset: string;
  source_key: string;
  source_version?: string | null;
  stage: string;
  title?: string;
  mapping_state: 'pending' | 'approved' | 'rejected';
  contract_id?: string | null;
  source_notice?: string;
}

export interface ReportInput {
  category: string;
  description: string;
  source_reference?: SubmittedReference;
  claimed_contract_ref?: string;
  site_context?: string;
  observed_at?: string;
  suggested_public_id?: string;
}

export interface Receipt {
  receipt_id: string;
  triage_state: TriageState;
  received_at: string;
}

export interface TimelineEvent {
  type: string;
  recorded_at: string;
  summary: string;
  organization?: string | null;
}

export interface PrivateStatus {
  receipt_id: string;
  triage_state: TriageState;
  timeline: TimelineEvent[];
  public_case_id?: string | null;
  safe_message?: string;
  claim_ref?: string;
  claim_recorded_at?: string;
  processing_state?: ProcessingState;
  verification_state?: VerificationState;
  disposition?: Disposition;
}

export type FollowUpKind = 'clarification' | 'correction' | 'confirmation' | 'appeal' | 'dispute';

export interface FollowUpInput {
  kind: FollowUpKind;
  text: string;
  claim_ref?: string;
  evidence_ids?: string[];
}

export interface FollowUpResult {
  follow_up_id: string;
  state: 'pending_review';
}

export type EvidenceRepresentation = 'client_processed' | 'original';

export interface UploadInput {
  client_evidence_id: string;
  representation: EvidenceRepresentation;
  bytes: number;
  mime: 'image/jpeg' | 'image/png';
  sha256: string;
  transformation?: string;
}

export interface UploadCompletion {
  bytes: number;
  sha256: string;
}

export type UploadServerState =
  | 'reserved'
  | 'transferred'
  | 'quarantined'
  | 'validated'
  | 'rejected'
  | 'expired';

export interface UploadStatus {
  client_evidence_id: string;
  state: UploadServerState;
  expires_at: string;
  received_bytes: number;
  evidence_id?: string;
  received_sha256?: string;
  error_code?: string;
}

export interface PublicReference {
  source_system: string;
  dataset: string;
  source_key: string;
  source_version: string;
  stage: string;
}

export interface PublicMedia {
  media_id: string;
  version: number;
}

export interface PublicCase {
  public_id: string;
  summary: string;
  source_reference?: PublicReference;
  media?: PublicMedia[];
  responsible_organization?: string | null;
  processing_state: ProcessingState;
  disposition?: Disposition;
  verification_state: VerificationState;
  overdue?: boolean | null;
  publication_version: number;
  events: TimelineEvent[];
}

export interface PublicCaseList {
  items: PublicCase[];
  next_cursor?: string | null;
}

export interface ExportManifest {
  dataset_version: string;
  schema_version: '1.0';
  generated_at: string;
  row_count: number;
  json_sha256: string;
  csv_sha256: string;
  correction_instructions: string;
  withdrawal_instructions: string;
}

export interface CaseExport {
  schema_version: '1.0';
  generated_at: string;
  items: PublicCase[];
}

export interface ApiErrorBody {
  code: string;
  message: string;
  request_id: string;
}

export interface ApiResponse<T> {
  ok: boolean;
  status: number;
  data?: T;
  error?: ApiErrorBody;
  retryAfterSeconds?: number;
  datasetVersion?: string;
  rawText?: string;
  networkError?: boolean;
}

/**
 * Device-local reporting and synchronization state machine (ux.md + offline-protocol.md)
 */
export type DeviceItemStatus =
  | 'editing'
  | 'draft'
  | 'queued'
  | 'sending'
  | 'confirmed_refusal'
  | 'result_unknown'
  | 'needs_attention'
  | 'received';

export type LocalPhotoTransferState =
  | 'pending'
  | 'reserving'
  | 'uploading'
  | 'reconciling'
  | 'completing'
  | 'received'
  | 'failed'
  | 'paused';

export interface LocalEvidenceMeta {
  clientEvidenceId: string;
  fileName: string;
  originalBytes: number;
  bytes: number;
  mime: 'image/jpeg' | 'image/png';
  sha256: string;
  width: number;
  height: number;
  representation: EvidenceRepresentation;
  transformation: string;
  transferState: LocalPhotoTransferState;
  consecutiveFailures: number;
  progressPercent: number;
  serverState?: UploadServerState;
  evidenceId?: string;
  lastError?: string;
}

export interface DraftFormFields {
  siteContext: string;
  claimedContractRef: string;
  dataset: Dataset | '';
  projectKey: string;
  portal: string;
  sourceVersion: string;
  resolvedReference: Reference | null;
  category: PrototypeCategory | '';
  description: string;
  observedDate: string;
  observedTime: string;
  suggestedPublicId: string;
}

export interface DraftRecord {
  id: string;
  schemaVersion: number;
  createdAt: string;
  updatedAt: string;
  fields: DraftFormFields;
  evidenceIds: string[];
}

export interface OutboxRecord {
  sourceDraftId?: string;
  id: string;
  schemaVersion: number;
  status: Exclude<DeviceItemStatus, 'editing' | 'draft'>;
  intakeMode: IntakeMode;
  /** Once true, the request may have reached the server; never silently downgrade to submit. */
  hasAttempted: boolean;
  /** Requires explicit "Resume sending" after a confirmed 503 intake_paused refusal. */
  requiresManualResume: boolean;
  attemptNumber: number;
  consecutiveFailures: number;
  nextRetryAt: string | null;
  queueConsent: boolean;
  credentialConsent: boolean;
  retainCredentialAfterSync: boolean;
  /** Frozen immutable submission payload and credentials. */
  frozenBody: ReportInput;
  frozenToken: string;
  frozenKey: string;
  createdAt: string;
  updatedAt: string;
  receipt: Receipt | null;
  lastErrorCode: string | null;
  lastMessage: string | null;
  evidence: LocalEvidenceMeta[];
}

export interface EvidenceBlobRecord {
  meta?: LocalEvidenceMeta;
  clientEvidenceId: string;
  ownerId: string;
  mime: 'image/jpeg' | 'image/png';
  bytes: number;
  sha256: string;
  blob: Blob;
  createdAt: string;
}
