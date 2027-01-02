/**
 * Resolba API client interface & local HTTP client aligned with specs/openapi.yaml (0.6.0).
 *
 * Security invariants:
 * - Send `X-Report-Token` ONLY in the dedicated request header (never URLs/query strings).
 * - Validate 22-char case-sensitive ReceiptId before issuing private path lookups (Phase 6.5 Finding 2).
 * - Use `cache: 'no-store'` on every private and public dynamic request so withdrawals take effect.
 */

import { isValidReceiptId, isValidOperationKey, isValidPathId } from './crypto';
import type {
  ApiErrorBody,
  ApiResponse,
  Dataset,
  ExportManifest,
  FollowUpInput,
  FollowUpResult,
  IntakeMode,
  PrivateStatus,
  PublicCase,
  PublicCaseList,
  Receipt,
  Reference,
  ReportInput,
  UploadCompletion,
  UploadInput,
  UploadStatus,
} from './types';

export interface SubmitReportHeaders {
  token: string;
  idempotencyKey: string;
  mode: IntakeMode;
}

export interface ResolbaApiClient {
  readonly isSimulated: boolean;
  resolveReference(dataset: Dataset, project: string): Promise<ApiResponse<Reference>>;
  listPublicCases(params?: {
    publicReference?: string;
    cursor?: string;
    limit?: number;
  }): Promise<ApiResponse<PublicCaseList>>;
  getPublicCase(publicId: string): Promise<ApiResponse<PublicCase>>;
  submitReport(body: ReportInput, headers: SubmitReportHeaders): Promise<ApiResponse<Receipt>>;
  getPrivateReportStatus(receiptId: string, token: string): Promise<ApiResponse<PrivateStatus>>;
  addFollowUp(
    receiptId: string,
    token: string,
    idempotencyKey: string,
    input: FollowUpInput,
  ): Promise<ApiResponse<FollowUpResult>>;
  reserveUpload(
    receiptId: string,
    token: string,
    idempotencyKey: string,
    input: UploadInput,
  ): Promise<ApiResponse<UploadStatus>>;
  getUpload(
    receiptId: string,
    clientEvidenceId: string,
    token: string,
  ): Promise<ApiResponse<UploadStatus>>;
  transferEvidence(
    receiptId: string,
    clientEvidenceId: string,
    token: string,
    idempotencyKey: string,
    bytes: Uint8Array,
    mime: 'image/jpeg' | 'image/png',
  ): Promise<ApiResponse<UploadStatus>>;
  completeUpload(
    receiptId: string,
    clientEvidenceId: string,
    token: string,
    idempotencyKey: string,
    input: UploadCompletion,
  ): Promise<ApiResponse<UploadStatus>>;
  getExportManifest(): Promise<ApiResponse<ExportManifest>>;
  getCaseExport(format: 'json' | 'csv'): Promise<ApiResponse<string>>;
}

function parseRetryAfter(headerVal: string | null): number | undefined {
  if (!headerVal) return undefined;
  if (!/^\d+$/.test(headerVal.trim())) return undefined;
  const parsed = Number(headerVal);
  return Number.isSafeInteger(parsed) && parsed <= 2_147_483_647 ? parsed : undefined;
}

function isRequiredText(value: string): boolean {
  return /^.{1,4000}$/su.test(value) && /\S/.test(value);
}

function isSafeErrorBody(val: unknown, path: string, status: number): val is ApiErrorBody {
  if (!val || typeof val !== 'object') return false;
  const { code, message, request_id } = val as Record<string, unknown>;
  if (typeof code !== 'string' || typeof message !== 'string' || typeof request_id !== 'string')
    return false;

  if (path !== '/reports' || (status !== 429 && status !== 503)) return true;
  if (Object.keys(val).length !== 3 || !isRequiredText(message) || !isRequiredText(request_id))
    return false;
  return status === 429
    ? code === 'intake_throttled'
    : code === 'intake_paused' || code === 'replay_unavailable';
}

/**
 * Validates an optional configured API base URL (B07 local integration guardrail, T08).
 * Accepts relative same-origin paths (e.g. `/api/v1`) or local loopback HTTP URLs
 * (`http://127.0.0.1:*` / `http://localhost:*`), or explicit HTTPS origins.
 * Rejects non-local plain HTTP, javascript:/data: schemes, and credentialed URLs.
 */
export function resolveConfiguredApiBaseUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed.replace(/\/+$/, '') || '/';
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.username || parsed.password) return null;
  const isLoopback = parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost';
  if (parsed.protocol === 'http:' && !isLoopback) return null;
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;

  return parsed.toString().replace(/\/+$/, '');
}

/**
 * Local HTTP client ready for B07 integration against a local FastAPI instance.
 * Never enabled against any live agency endpoint.
 */
export class HttpResolbaClient implements ResolbaApiClient {
  readonly isSimulated = false;
  readonly baseUrl: string;

  constructor(baseUrl = '/api/v1') {
    const validated = resolveConfiguredApiBaseUrl(baseUrl);
    if (!validated) {
      throw new Error('Refusing unsafe or non-local plain-HTTP API base URL.');
    }
    this.baseUrl = validated;
  }

  private async requestJson<T>(path: string, init: RequestInit): Promise<ApiResponse<T>> {
    try {
      const res = await fetch(`${this.baseUrl}${path}`, {
        ...init,
        cache: 'no-store',
      });
      const retryAfterSeconds = parseRetryAfter(res.headers.get('Retry-After'));
      let payload: unknown = null;
      try {
        payload = await res.json();
      } catch {
        payload = null;
      }

      if (res.ok) {
        return {
          ok: true,
          status: res.status,
          data: payload as T,
          retryAfterSeconds,
        };
      }
      return {
        ok: false,
        status: res.status,
        error: isSafeErrorBody(payload, path, res.status) ? payload : undefined,
        retryAfterSeconds,
      };
    } catch {
      return {
        ok: false,
        status: 0,
        networkError: true,
      };
    }
  }

  resolveReference(dataset: Dataset, project: string): Promise<ApiResponse<Reference>> {
    const qs = new URLSearchParams({ dataset, project }).toString();
    return this.requestJson<Reference>(`/references/resolve?${qs}`, { method: 'GET' });
  }

  listPublicCases(params?: {
    publicReference?: string;
    cursor?: string;
    limit?: number;
  }): Promise<ApiResponse<PublicCaseList>> {
    const qs = new URLSearchParams();
    if (params?.publicReference) qs.set('public_reference', params.publicReference);
    if (params?.cursor) qs.set('cursor', params.cursor);
    if (params?.limit) qs.set('limit', String(params.limit));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return this.requestJson<PublicCaseList>(`/public/cases${suffix}`, { method: 'GET' });
  }

  getPublicCase(publicId: string): Promise<ApiResponse<PublicCase>> {
    if (!isValidPathId(publicId)) return Promise.resolve({ ok: false, status: 400 });
    return this.requestJson<PublicCase>(`/public/cases/${encodeURIComponent(publicId)}`, {
      method: 'GET',
    });
  }

  submitReport(body: ReportInput, headers: SubmitReportHeaders): Promise<ApiResponse<Receipt>> {
    if (!isValidOperationKey(headers.idempotencyKey))
      return Promise.resolve({ ok: false, status: 400 });
    return this.requestJson<Receipt>('/reports', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Report-Token': headers.token,
        'Idempotency-Key': headers.idempotencyKey,
        'Intake-Mode': headers.mode,
      },
      body: JSON.stringify(body),
    });
  }

  async getPrivateReportStatus(
    receiptId: string,
    token: string,
  ): Promise<ApiResponse<PrivateStatus>> {
    if (!isValidReceiptId(receiptId)) {
      return {
        ok: false,
        status: 400,
        error: {
          code: 'invalid_receipt_id',
          message: 'Receipt reference must be 22 valid characters.',
          request_id: 'client-validation',
        },
      };
    }
    return this.requestJson<PrivateStatus>(`/reports/${receiptId}`, {
      method: 'GET',
      headers: { 'X-Report-Token': token },
    });
  }

  async addFollowUp(
    receiptId: string,
    token: string,
    idempotencyKey: string,
    input: FollowUpInput,
  ): Promise<ApiResponse<FollowUpResult>> {
    if (!isValidReceiptId(receiptId) || !isValidOperationKey(idempotencyKey)) {
      return {
        ok: false,
        status: 400,
        error: {
          code: 'invalid_receipt_id',
          message: 'Receipt reference must be 22 valid characters.',
          request_id: 'client-validation',
        },
      };
    }
    return this.requestJson<FollowUpResult>(`/reports/${receiptId}/follow-ups`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Report-Token': token,
        'Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify(input),
    });
  }

  async reserveUpload(
    receiptId: string,
    token: string,
    idempotencyKey: string,
    input: UploadInput,
  ): Promise<ApiResponse<UploadStatus>> {
    if (!isValidReceiptId(receiptId) || !isValidOperationKey(idempotencyKey)) {
      return { ok: false, status: 400 };
    }
    return this.requestJson<UploadStatus>(`/reports/${receiptId}/evidence`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Report-Token': token,
        'Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify(input),
    });
  }

  async getUpload(
    receiptId: string,
    clientEvidenceId: string,
    token: string,
  ): Promise<ApiResponse<UploadStatus>> {
    if (!isValidReceiptId(receiptId) || !isValidPathId(clientEvidenceId)) {
      return { ok: false, status: 400 };
    }
    return this.requestJson<UploadStatus>(
      `/reports/${receiptId}/evidence/${encodeURIComponent(clientEvidenceId)}`,
      {
        method: 'GET',
        headers: { 'X-Report-Token': token },
      },
    );
  }

  async transferEvidence(
    receiptId: string,
    clientEvidenceId: string,
    token: string,
    idempotencyKey: string,
    bytes: Uint8Array,
    mime: 'image/jpeg' | 'image/png',
  ): Promise<ApiResponse<UploadStatus>> {
    if (
      !isValidReceiptId(receiptId) ||
      !isValidOperationKey(idempotencyKey) ||
      !isValidPathId(clientEvidenceId)
    ) {
      return { ok: false, status: 400 };
    }
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    return this.requestJson<UploadStatus>(
      `/reports/${receiptId}/evidence/${encodeURIComponent(clientEvidenceId)}`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': mime,
          'X-Report-Token': token,
          'Idempotency-Key': idempotencyKey,
        },
        body: new Blob([copy], { type: mime }),
      },
    );
  }

  async completeUpload(
    receiptId: string,
    clientEvidenceId: string,
    token: string,
    idempotencyKey: string,
    input: UploadCompletion,
  ): Promise<ApiResponse<UploadStatus>> {
    if (
      !isValidReceiptId(receiptId) ||
      !isValidOperationKey(idempotencyKey) ||
      !isValidPathId(clientEvidenceId)
    ) {
      return { ok: false, status: 400 };
    }
    return this.requestJson<UploadStatus>(
      `/reports/${receiptId}/evidence/${encodeURIComponent(clientEvidenceId)}/complete`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Report-Token': token,
          'Idempotency-Key': idempotencyKey,
        },
        body: JSON.stringify(input),
      },
    );
  }

  getExportManifest(): Promise<ApiResponse<ExportManifest>> {
    return this.requestJson<ExportManifest>('/public/exports/cases/manifest', { method: 'GET' });
  }

  async getCaseExport(format: 'json' | 'csv'): Promise<ApiResponse<string>> {
    try {
      const res = await fetch(`${this.baseUrl}/public/exports/cases`, {
        method: 'GET',
        cache: 'no-store',
        headers: {
          Accept: format === 'json' ? 'application/json' : 'text/csv',
        },
      });
      const rawText = await res.text();
      if (!res.ok) {
        return { ok: false, status: res.status };
      }
      return {
        ok: true,
        status: res.status,
        data: rawText,
        rawText,
        datasetVersion: res.headers.get('Dataset-Version') ?? undefined,
      };
    } catch {
      return { ok: false, status: 0, networkError: true };
    }
  }
}
