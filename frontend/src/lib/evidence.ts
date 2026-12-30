/**
 * Client-side photo validation, EXIF-stripping resized preview, and independent
 * per-file upload transfer pipeline (F04, F24, C05, C29, T04, ux.md, verification.md).
 */

import { generateOperationKey, generateUuidV4, sha256Hex } from './crypto';
import type { ResolbaApiClient } from './api-client';
import type { LocalEvidenceMeta } from './types';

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

/**
 * Inspects file magic bytes (not just MIME/extension) to enforce JPEG/PNG-only intake (T04).
 * Rejects SVG, HTML, scripts, archives, and disguised polyglots.
 */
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

/**
 * Validates a user-selected image file, generates a smaller EXIF-stripped preview copy
 * (max 1600px longest edge, JPEG quality 0.75) in browser environments, and computes
 * its SHA-256 digest and stable `client_evidence_id` (ux.md, verification.md).
 */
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

  let outputBlob: Blob = new Blob([rawBytes], { type: initialCheck.detectedMime });
  let outputMime: 'image/jpeg' | 'image/png' = initialCheck.detectedMime;
  let width = 0;
  let height = 0;
  let transformation = 'client-validated-copy-v1';

  // Resize & re-encode via Canvas in real browser environments (automatically strips EXIF metadata)
  if (
    typeof document !== 'undefined' &&
    typeof createImageBitmap === 'function'
  ) {
    try {
      const bitmap = await createImageBitmap(outputBlob);
      width = bitmap.width;
      height = bitmap.height;

      if (width * height > MAX_PHOTO_MEGAPIXELS) {
        bitmap.close();
        return { ok: false, error: 'Photos must be 25 megapixels or smaller after decoding.' };
      }

      const longest = Math.max(width, height);
      const scale = longest > DEFAULT_MAX_LONGEST_EDGE ? DEFAULT_MAX_LONGEST_EDGE / longest : 1;
      const targetW = Math.max(1, Math.round(width * scale));
      const targetH = Math.max(1, Math.round(height * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(bitmap, 0, 0, targetW, targetH);
        const encoded = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, 'image/jpeg', DEFAULT_JPEG_QUALITY),
        );
        if (encoded && encoded.size > 0 && encoded.size <= MAX_PHOTO_BYTES) {
          outputBlob = encoded;
          outputMime = 'image/jpeg';
          width = targetW;
          height = targetH;
          transformation = `resize-${DEFAULT_MAX_LONGEST_EDGE}-q75-exif-stripped-v1`;
        }
      }
      bitmap.close();
    } catch {
      // Fallback to validated raw copy if image decoding is unsupported in headless test DOM
      const pngDims = readPngDimensions(rawBytes);
      if (pngDims) {
        width = pngDims.width;
        height = pngDims.height;
      }
    }
  } else {
    const pngDims = readPngDimensions(rawBytes);
    if (pngDims) {
      width = pngDims.width;
      height = pngDims.height;
    }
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
    mime: outputMime,
    sha256: digest,
    width,
    height,
    representation: 'client_processed',
    transformation,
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
}): Promise<LocalEvidenceMeta> {
  const { client, receiptId, token, blob, onUpdate } = params;
  let current: LocalEvidenceMeta = { ...params.meta };

  const emit = (patch: Partial<LocalEvidenceMeta>) => {
    current = { ...current, ...patch };
    onUpdate(current);
  };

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

  try {
    let needReserve = true;
    let needTransfer = true;

    // Reconcile existing session before retrying an interrupted transfer (ux.md, C29)
    if (current.transferState === 'failed' || current.transferState === 'reconciling' || current.transferState === 'paused') {
      emit({ transferState: 'reconciling', lastError: undefined });
      const statusRes = await client.getUpload(receiptId, current.clientEvidenceId, token);
      if (statusRes.ok && statusRes.data) {
        const s = statusRes.data;
        emit({ serverState: s.state, evidenceId: s.evidence_id });
        if (s.state === 'quarantined' || s.state === 'validated') {
          emit({
            transferState: 'received',
            progressPercent: 100,
            consecutiveFailures: 0,
            lastError: undefined,
          });
          return current;
        }
        if (s.state === 'rejected') {
          emit({
            transferState: 'failed',
            lastError: s.error_code ?? 'Photo was rejected by quarantine checks.',
          });
          return current;
        }
        if (s.state === 'transferred' && s.received_bytes === current.bytes) {
          needReserve = false;
          needTransfer = false;
        } else if (s.state === 'reserved') {
          needReserve = false;
        } else if (s.state === 'expired') {
          needReserve = true;
        }
      } else if (statusRes.networkError || statusRes.status >= 500 || statusRes.status === 429) {
        return failTransient(statusRes.error?.message ?? 'Could not check upload status.');
      }
    }

    if (needReserve) {
      emit({ transferState: 'reserving', progressPercent: 10, lastError: undefined });
      const res = await client.reserveUpload(
        receiptId,
        token,
        generateOperationKey(),
        {
          client_evidence_id: current.clientEvidenceId,
          representation: current.representation,
          bytes: current.bytes,
          mime: current.mime,
          sha256: current.sha256,
          transformation: current.transformation,
        },
      );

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
      emit({ serverState: res.data.state, progressPercent: 25 });
      if (res.data.state === 'quarantined' || res.data.state === 'validated') {
        emit({ transferState: 'received', progressPercent: 100, consecutiveFailures: 0 });
        return current;
      }
      if (res.data.state === 'transferred' && res.data.received_bytes === current.bytes) {
        needTransfer = false;
      }
    }

    if (needTransfer) {
      emit({ transferState: 'uploading', progressPercent: 50 });
      const bytes = await readBlobBytes(blob);
      const transferRes = await client.transferEvidence(
        receiptId,
        current.clientEvidenceId,
        token,
        generateOperationKey(),
        bytes,
        current.mime,
      );

      if (!transferRes.ok || !transferRes.data) {
        if (transferRes.status === 410) {
          // Expired upload session -> renew under the SAME client_evidence_id on retry
          return failTransient('Upload session expired. Retry to renew with the same photo.');
        }
        if (transferRes.status === 413 || transferRes.status === 415 || transferRes.status === 422) {
          emit({
            transferState: 'failed',
            lastError: transferRes.error?.message ?? 'Photo failed validation checks.',
          });
          return current;
        }
        return failTransient(transferRes.error?.message ?? 'Photo upload was interrupted.');
      }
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

    if (completeRes.data.state === 'rejected') {
      emit({
        transferState: 'failed',
        serverState: 'rejected',
        lastError: completeRes.data.error_code ?? 'Photo was rejected during quarantine checks.',
      });
      return current;
    }

    emit({
      transferState: 'received',
      serverState: completeRes.data.state,
      evidenceId: completeRes.data.evidence_id,
      progressPercent: 100,
      consecutiveFailures: 0,
      lastError: undefined,
    });
    return current;
  } catch (err) {
    return failTransient(err instanceof Error ? err.message : 'Unexpected upload interruption.');
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
