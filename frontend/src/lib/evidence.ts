/**
 * Client-side photo validation, EXIF-stripping resized preview, and independent
 * per-file upload transfer pipeline (F04, F24, C05, C29, T04, ux.md, verification.md).
 */

import { generateOperationKey, generateUuidV4, sha256Hex } from './crypto';
import type { ResolbaApiClient } from './api-client';
import type { LocalEvidenceMeta, UploadStatus } from './types';

export const MAX_PHOTOS_PER_REPORT = 3;
export const MAX_PHOTO_BYTES = 10_000_000; // 10 MB
export const MAX_PHOTO_MEGAPIXELS = 25_000_000; // 25 MP
export const DEFAULT_MAX_LONGEST_EDGE = 1600;
export const DEFAULT_JPEG_QUALITY = 0.75;
export const MAX_UPLOAD_FAILURES_BEFORE_PAUSE = 5;

export interface PhotoValidationResult {
  valid: boolean;
  detectedMime?: 'image/jpeg' | 'image/png';
  errorCode?: 'unsupported_type' | 'oversized_bytes' | 'oversized_pixels' | 'corrupt_file';
  message?: string;
}

export function detectImageMagicMime(bytes: Uint8Array): 'image/jpeg' | 'image/png' | null {
  if (bytes.length < 8) return null;
  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png';
  }
  return null;
}

/**
 * Reads PNG IHDR dimensions directly from bytes when canvas decoding is unavailable (e.g. unit tests).
 */
export function readPngDimensions(bytes: Uint8Array): { width: number; height: number } | null {
  if (bytes.length < 24 || detectImageMagicMime(bytes) !== 'image/png') return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const width = view.getUint32(16, false);
  const height = view.getUint32(20, false);
  if (width === 0 || height === 0) return null;
  return { width, height };
}

export function validatePhotoBytes(
  bytes: Uint8Array,
  declaredMime: string,
  dimensions?: { width: number; height: number } | null,
): PhotoValidationResult {
  if (bytes.byteLength === 0) {
    return {
      valid: false,
      errorCode: 'corrupt_file',
      message: 'This file is empty or unreadable.',
    };
  }
  if (bytes.byteLength > MAX_PHOTO_BYTES) {
    return {
      valid: false,
      errorCode: 'oversized_bytes',
      message: 'Photos must be 10 MB or smaller.',
    };
  }

  const magicMime = detectImageMagicMime(bytes);
  if (!magicMime) {
    return {
      valid: false,
      errorCode: 'unsupported_type',
      message: 'Only JPEG and PNG photos are supported.',
    };
  }

  if (declaredMime && declaredMime !== magicMime) {
    return {
      valid: false,
      errorCode: 'unsupported_type',
      message: 'The file content does not match its declared JPEG or PNG type.',
    };
  }

  const dims = dimensions ?? readPngDimensions(bytes);
  if (dims && dims.width * dims.height > MAX_PHOTO_MEGAPIXELS) {
    return {
      valid: false,
      errorCode: 'oversized_pixels',
      message: 'Photos must be 25 megapixels or smaller after decoding.',
    };
  }

  return { valid: true, detectedMime: magicMime };
}

export interface PreparedPhoto {
  meta: LocalEvidenceMeta;
  blob: Blob;
  previewUrl: string | null;
}

export async function readBlobBytes(blob: Blob): Promise<Uint8Array<ArrayBuffer>> {
  if (typeof blob.arrayBuffer === 'function') {
    return new Uint8Array(await blob.arrayBuffer());
  }
  if (typeof FileReader !== 'undefined') {
    const buffer = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error ?? new Error('Unable to read blob bytes.'));
      reader.readAsArrayBuffer(blob);
    });
    return new Uint8Array(buffer);
  }
  return new Uint8Array(await new Response(blob).arrayBuffer());
}

export async function preparePhotoForReport(file: File): Promise<{
  ok: boolean;
  prepared?: PreparedPhoto;
  error?: string;
}> {
  const rawBytes = await readBlobBytes(file);

  const initialCheck = validatePhotoBytes(rawBytes, file.type);
  if (!initialCheck.valid || !initialCheck.detectedMime) {
    return { ok: false, error: initialCheck.message ?? 'Unsupported photo file.' };
  }

  const failed = {
    ok: false,
    error: 'Could not prepare a private copy. The original photo was not added.',
  };
  let bitmap: ImageBitmap | undefined;
  let outputBlob: Blob;
  let width: number;
  let height: number;
  try {
    bitmap = await createImageBitmap(file);
    if (bitmap.width * bitmap.height > MAX_PHOTO_MEGAPIXELS) {
      return { ok: false, error: 'Photos must be 25 megapixels or smaller after decoding.' };
    }
    const scale = Math.min(1, DEFAULT_MAX_LONGEST_EDGE / Math.max(bitmap.width, bitmap.height));
    width = Math.max(1, Math.round(bitmap.width * scale));
    height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) return failed;
    context.drawImage(bitmap, 0, 0, width, height);
    const encoded = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', DEFAULT_JPEG_QUALITY),
    );
    if (!encoded?.size || encoded.type !== 'image/jpeg') return failed;
    outputBlob = encoded;
  } catch {
    return failed;
  } finally {
    bitmap?.close();
  }

  const finalBytes = await readBlobBytes(outputBlob);
  if (finalBytes.byteLength > MAX_PHOTO_BYTES) {
    return { ok: false, error: 'Processed photo still exceeds the 10 MB limit.' };
  }

  const digest = await sha256Hex(finalBytes);
  const clientEvidenceId = generateUuidV4();
  const previewUrl =
    typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function'
      ? URL.createObjectURL(outputBlob)
      : null;

  const meta: LocalEvidenceMeta = {
    clientEvidenceId,
    fileName: file.name || 'photo.jpg',
    originalBytes: rawBytes.byteLength,
    bytes: finalBytes.byteLength,
    mime: 'image/jpeg',
    sha256: digest,
    width,
    height,
    representation: 'client_processed',
    transformation: 'resize-1600-q75-exif-stripped-v1',
    transferState: 'pending',
    consecutiveFailures: 0,
    progressPercent: 0,
  };

  return {
    ok: true,
    prepared: { meta, blob: outputBlob, previewUrl },
  };
}

/**
 * Transfers ONE photo independently after the written report receipt exists (C29, F24).
 *
 * Protocol:
 * 1. If previously interrupted (`reconciling` / `failed`), call `getUpload` first to reconcile.
 * 2. Reserve (or renew with the SAME `client_evidence_id` if expired for unchanged bytes).
 * 3. PUT bytes to quarantine (`transferEvidence`).
 * 4. Finalize with `completeUpload` verifying exact byte count and SHA-256 digest.
 * 5. Pause automatic retries after 5 consecutive transient failures without affecting text receipt.
 */
export async function transferSinglePhoto(params: {
  client: ResolbaApiClient;
  receiptId: string;
  token: string;
  meta: LocalEvidenceMeta;
  blob: Blob;
  onUpdate: (next: LocalEvidenceMeta) => void;
  isCurrent?: () => boolean;
}): Promise<LocalEvidenceMeta> {
  const { client, receiptId, token, blob, onUpdate, isCurrent = () => true } = params;
  let current: LocalEvidenceMeta = { ...params.meta };

  const emit = (patch: Partial<LocalEvidenceMeta>) => {
    current = { ...current, ...patch };
    onUpdate(current);
  };

  if (current.transformation === 'client-validated-copy-v1') {
    emit({
      transferState: 'failed',
      lastError: 'Unprocessed photo. Remove it and choose a new copy.',
    });
    return current;
  }

  const failTransient = (message: string): LocalEvidenceMeta => {
    const failures = current.consecutiveFailures + 1;
    const paused = failures >= MAX_UPLOAD_FAILURES_BEFORE_PAUSE;
    emit({
      transferState: paused ? 'paused' : 'failed',
      consecutiveFailures: failures,
      lastError: message,
    });
    return current;
  };

  function matchesPhoto(status: UploadStatus): boolean {
    if (
      status.client_evidence_id !== current.clientEvidenceId ||
      typeof status.expires_at !== 'string' ||
      !Number.isFinite(Date.parse(status.expires_at)) ||
      !Number.isInteger(status.received_bytes) ||
      status.received_bytes < 0 ||
      status.received_bytes > current.bytes ||
      (status.received_sha256 !== undefined && status.received_sha256 !== current.sha256)
    )
      return false;
    if (['transferred', 'quarantined', 'validated'].includes(status.state)) {
      return status.received_bytes === current.bytes;
    }
    return ['reserved', 'rejected', 'expired'].includes(status.state);
  }

  function finish(status: UploadStatus): LocalEvidenceMeta {
    if (status.state === 'rejected') {
      emit({
        transferState: 'failed',
        serverState: 'rejected',
        lastError: status.error_code ?? 'Photo was rejected during quarantine checks.',
      });
    } else if (status.state === 'quarantined' || status.state === 'validated') {
      emit({
        transferState: 'received',
        serverState: status.state,
        evidenceId: status.evidence_id,
        progressPercent: 100,
        consecutiveFailures: 0,
        lastError: undefined,
      });
    } else {
      return failTransient('The server has not confirmed this photo. Retry to check its status.');
    }
    return current;
  }

  const unconfirmed = () =>
    failTransient(
      'Could not verify the upload response for this photo. Retry to check its status.',
    );
  try {
    let needReserve = true;
    let needTransfer = true;

    // Reconcile existing session before retrying an interrupted transfer (ux.md, C29)
    if (
      current.transferState === 'failed' ||
      current.transferState === 'reconciling' ||
      current.transferState === 'paused'
    ) {
      emit({ transferState: 'reconciling', lastError: undefined });
      const statusRes = await client.getUpload(receiptId, current.clientEvidenceId, token);
      if (!isCurrent()) return current;
      if (statusRes.ok) {
        const s = statusRes.data;
        if (statusRes.status !== 200 || !s || !matchesPhoto(s)) return unconfirmed();
        emit({ serverState: s.state, evidenceId: s.evidence_id });
        if (['quarantined', 'validated', 'rejected'].includes(s.state)) return finish(s);
        needReserve = s.state === 'expired';
        needTransfer = s.state !== 'transferred';
      } else if (statusRes.status !== 404 && statusRes.status !== 410) {
        return failTransient(statusRes.error?.message ?? 'Could not check upload status.');
      }
    }

    if (needReserve) {
      emit({ transferState: 'reserving', progressPercent: 10, lastError: undefined });
      const res = await client.reserveUpload(receiptId, token, generateOperationKey(), {
        client_evidence_id: current.clientEvidenceId,
        representation: current.representation,
        bytes: current.bytes,
        mime: current.mime,
        sha256: current.sha256,
        transformation: current.transformation,
      });

      if (!isCurrent()) return current;
      if (!res.ok || !res.data) {
        if (res.status === 413 || res.status === 415 || res.status === 422 || res.status === 409) {
          emit({
            transferState: 'failed',
            lastError: res.error?.message ?? 'This photo could not be accepted.',
          });
          return current;
        }
        return failTransient(res.error?.message ?? 'Upload reservation failed.');
      }
      if (res.status !== 200 || !matchesPhoto(res.data)) return unconfirmed();
      emit({ serverState: res.data.state, progressPercent: 25 });
      if (res.data.state !== 'reserved' && res.data.state !== 'transferred')
        return finish(res.data);
      needTransfer = res.data.state === 'reserved';
    }

    if (needTransfer) {
      emit({ transferState: 'uploading', progressPercent: 50 });
      const bytes = await readBlobBytes(blob);
      if (!isCurrent()) return current;
      const transferRes = await client.transferEvidence(
        receiptId,
        current.clientEvidenceId,
        token,
        generateOperationKey(),
        bytes,
        current.mime,
      );

      if (!isCurrent()) return current;
      if (!transferRes.ok || !transferRes.data) {
        if (transferRes.status === 410) {
          // Expired upload session -> renew under the SAME client_evidence_id on retry
          return failTransient('Upload session expired. Retry to renew with the same photo.');
        }
        if (
          transferRes.status === 413 ||
          transferRes.status === 415 ||
          transferRes.status === 422
        ) {
          emit({
            transferState: 'failed',
            lastError: transferRes.error?.message ?? 'Photo failed validation checks.',
          });
          return current;
        }
        return failTransient(transferRes.error?.message ?? 'Photo upload was interrupted.');
      }
      if (transferRes.status !== 200 || !matchesPhoto(transferRes.data)) return unconfirmed();
      if (transferRes.data.state !== 'transferred') return finish(transferRes.data);
      emit({ serverState: transferRes.data.state, progressPercent: 80 });
    }

    emit({ transferState: 'completing', progressPercent: 90 });
    const completeRes = await client.completeUpload(
      receiptId,
      current.clientEvidenceId,
      token,
      generateOperationKey(),
      {
        bytes: current.bytes,
        sha256: current.sha256,
      },
    );

    if (!isCurrent()) return current;
    if (!completeRes.ok || !completeRes.data) {
      if (completeRes.status === 410) {
        return failTransient('Upload session expired before completion. Retry to renew.');
      }
      if (completeRes.status === 422 || completeRes.status === 409) {
        emit({
          transferState: 'failed',
          lastError: completeRes.error?.message ?? 'Photo integrity check failed.',
        });
        return current;
      }
      return failTransient(completeRes.error?.message ?? 'Could not finalize photo upload.');
    }

    if (completeRes.status !== 200 || !matchesPhoto(completeRes.data)) return unconfirmed();
    return finish(completeRes.data);
  } catch (err) {
    return failTransient(err instanceof Error ? err.message : 'Unexpected upload interruption.');
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
