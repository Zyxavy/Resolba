import { isValidOperationKey, isValidReportToken } from './crypto';
import type { DraftRecord, EvidenceBlobRecord, OutboxRecord } from './types';

export const DB_NAME = 'resolba-device-db';
export const DB_VERSION = 2;
export const ABANDONED_DRAFT_DAYS = 7;

export const STORE_DRAFTS = 'drafts';
export const STORE_OUTBOX = 'outbox';
export const STORE_EVIDENCE_BLOBS = 'evidence_blobs';

let simulatedStorageDenied = false;

export function setSimulateStorageDenied(denied: boolean): void {
  simulatedStorageDenied = denied;
}

export function isStorageDeniedSimulated(): boolean {
  return simulatedStorageDenied;
}

export class DeviceStorageError extends Error {
  readonly code: 'storage_denied' | 'quota_exceeded' | 'schema_unsupported' | 'tx_failed';

  constructor(
    message: string,
    code: 'storage_denied' | 'quota_exceeded' | 'schema_unsupported' | 'tx_failed',
  ) {
    super(message);
    this.name = 'DeviceStorageError';
    this.code = code;
  }
}

/**
 * Normalizes any legacy outbox record on upgrade: if send history is missing or
 * unknown, treat it conservatively as an uncertain attempt (`recover` only).
 */
export function migrateLegacyOutboxRecord(raw: Record<string, unknown>): OutboxRecord {
  const rec: Partial<OutboxRecord> = raw;
  const body = rec.frozenBody;
  if (
    !rec.id ||
    !body ||
    typeof body.description !== 'string' ||
    typeof body.category !== 'string' ||
    !rec.frozenToken ||
    !isValidReportToken(rec.frozenToken) ||
    !rec.frozenKey ||
    !isValidOperationKey(rec.frozenKey) ||
    rec.queueConsent !== true ||
    rec.credentialConsent !== true
  ) {
    throw new DeviceStorageError(
      'Keep the original queue for manual recovery.',
      'schema_unsupported',
    );
  }
  const refused =
    rec.status === 'confirmed_refusal' &&
    rec.lastErrorCode === 'intake_paused' &&
    rec.requiresManualResume === true &&
    rec.hasAttempted === false &&
    rec.intakeMode === 'submit';
  const unsent =
    rec.status === 'queued' &&
    rec.hasAttempted === false &&
    rec.intakeMode === 'submit' &&
    rec.attemptNumber === 0 &&
    rec.requiresManualResume === false;
  const hasAttempted = !refused && !unsent;
  const intakeMode = hasAttempted ? 'recover' : 'submit';
  const status =
    rec.status === 'received' && rec.receipt
      ? 'received'
      : refused
        ? 'confirmed_refusal'
        : unsent
          ? 'queued'
          : 'result_unknown';

  return {
    id: rec.id,
    schemaVersion: DB_VERSION,
    status,
    intakeMode,
    hasAttempted,
    requiresManualResume: refused,
    attemptNumber: typeof rec.attemptNumber === 'number' ? rec.attemptNumber : hasAttempted ? 1 : 0,
    consecutiveFailures: typeof rec.consecutiveFailures === 'number' ? rec.consecutiveFailures : 0,
    nextRetryAt: rec.nextRetryAt ?? null,
    queueConsent: Boolean(rec.queueConsent),
    credentialConsent: Boolean(rec.credentialConsent),
    retainCredentialAfterSync: Boolean(rec.retainCredentialAfterSync),
    frozenBody: body,
    frozenToken: rec.frozenToken,
    frozenKey: rec.frozenKey,
    createdAt: rec.createdAt ?? new Date().toISOString(),
    updatedAt: rec.updatedAt ?? new Date().toISOString(),
    receipt: rec.receipt ?? null,
    lastErrorCode: rec.lastErrorCode ?? null,
    lastMessage: rec.lastMessage ?? null,
    evidence: Array.isArray(rec.evidence) ? rec.evidence : [],
  };
}

function getIndexedDB(): IDBFactory {
  if (simulatedStorageDenied) {
    throw new DeviceStorageError(
      'Browser storage is unavailable or blocked on this device.',
      'storage_denied',
    );
  }
  if (typeof indexedDB === 'undefined') {
    throw new DeviceStorageError('IndexedDB is not available in this browser.', 'storage_denied');
  }
  return indexedDB;
}

export async function openDeviceDb(dbName = DB_NAME): Promise<IDBDatabase> {
  const idb = getIndexedDB();
  return new Promise((resolve, reject) => {
    let request: IDBOpenDBRequest;
    try {
      request = idb.open(dbName, DB_VERSION);
    } catch (err) {
      reject(
        new DeviceStorageError(
          err instanceof Error ? err.message : 'Unable to open browser storage.',
          'storage_denied',
        ),
      );
      return;
    }

    let migrationFailed = false;
    request.onupgradeneeded = (event) => {
      const db = request.result;
      const tx = request.transaction;
      if (!db.objectStoreNames.contains(STORE_DRAFTS)) {
        db.createObjectStore(STORE_DRAFTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_OUTBOX)) {
        db.createObjectStore(STORE_OUTBOX, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_EVIDENCE_BLOBS)) {
        const blobs = db.createObjectStore(STORE_EVIDENCE_BLOBS, { keyPath: 'clientEvidenceId' });
        blobs.createIndex('ownerId', 'ownerId', { unique: false });
      }

      // Migrate v1 -> v2 in the same upgrade transaction without losing drafts or outbox items (C27)
      if (event.oldVersion > 0 && event.oldVersion < 2 && tx) {
        const outboxStore = tx.objectStore(STORE_OUTBOX);
        const cursorReq = outboxStore.openCursor();
        cursorReq.onsuccess = () => {
          const cursor = cursorReq.result;
          if (!cursor) return;
          try {
            cursor.update(migrateLegacyOutboxRecord(cursor.value));
          } catch {
            migrationFailed = true;
            tx.abort();
            return;
          }
          cursor.continue();
        };

        const draftStore = tx.objectStore(STORE_DRAFTS);
        const draftCursorReq = draftStore.openCursor();
        draftCursorReq.onsuccess = () => {
          const cursor = draftCursorReq.result;
          if (!cursor) return;
          const val = cursor.value as DraftRecord;
          cursor.update({ ...val, schemaVersion: DB_VERSION });
          cursor.continue();
        };
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      const err = request.error;
      if (migrationFailed) {
        reject(
          new DeviceStorageError(
            'Upgrade stopped. Keep the original queue for manual recovery.',
            'schema_unsupported',
          ),
        );
      } else if (err && err.name === 'VersionError') {
        reject(
          new DeviceStorageError(
            'Stored database schema is newer than this app version.',
            'schema_unsupported',
          ),
        );
      } else {
        reject(
          new DeviceStorageError(
            err?.message ?? 'Browser storage could not be opened.',
            'storage_denied',
          ),
        );
      }
    };
  });
}

function wrapTxError(err: DOMException | null): DeviceStorageError {
  if (err?.name === 'QuotaExceededError') {
    return new DeviceStorageError('Device storage quota exceeded.', 'quota_exceeded');
  }
  return new DeviceStorageError(err?.message ?? 'Device storage write failed.', 'tx_failed');
}

function plainClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export class DeviceStorage {
  private readonly dbName: string;

  constructor(dbName = DB_NAME) {
    this.dbName = dbName;
  }

  async requestPersistentStorage(): Promise<boolean> {
    if (simulatedStorageDenied) return false;
    try {
      if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
        return await navigator.storage.persist();
      }
    } catch {
      return false;
    }
    return false;
  }

  async listDrafts(): Promise<DraftRecord[]> {
    const db = await openDeviceDb(this.dbName);
    try {
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_DRAFTS, 'readonly');
        const req = tx.objectStore(STORE_DRAFTS).getAll();
        req.onsuccess = () => {
          const items = (req.result as DraftRecord[]).sort((a, b) =>
            b.updatedAt.localeCompare(a.updatedAt),
          );
          resolve(items);
        };
        req.onerror = () => reject(wrapTxError(req.error));
      });
    } finally {
      db.close();
    }
  }

  private replacePhotos(store: IDBObjectStore, ownerId: string, blobs: EvidenceBlobRecord[]) {
    const keys = store.index('ownerId').getAllKeys(ownerId);
    keys.onsuccess = () => {
      for (const key of keys.result) store.delete(key);
      for (const blob of blobs) store.put(blob);
    };
  }

  async saveDraft(draft: DraftRecord, blobs: EvidenceBlobRecord[] = []): Promise<void> {
    const cleanDraft = plainClone({ ...draft, schemaVersion: DB_VERSION });
    const db = await openDeviceDb(this.dbName);
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction([STORE_DRAFTS, STORE_EVIDENCE_BLOBS], 'readwrite');
        tx.objectStore(STORE_DRAFTS).put(cleanDraft);
        this.replacePhotos(tx.objectStore(STORE_EVIDENCE_BLOBS), draft.id, blobs);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(wrapTxError(tx.error));
        tx.onabort = () => reject(wrapTxError(tx.error));
      });
    } finally {
      db.close();
    }
  }

  async deleteDraft(draftId: string): Promise<void> {
    const db = await openDeviceDb(this.dbName);
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction([STORE_DRAFTS, STORE_EVIDENCE_BLOBS], 'readwrite');
        tx.objectStore(STORE_DRAFTS).delete(draftId);
        const blobStore = tx.objectStore(STORE_EVIDENCE_BLOBS);
        const index = blobStore.index('ownerId');
        const req = index.openCursor(IDBKeyRange.only(draftId));
        req.onsuccess = () => {
          const cursor = req.result;
          if (cursor) {
            cursor.delete();
            cursor.continue();
          }
        };
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(wrapTxError(tx.error));
        tx.onabort = () => reject(wrapTxError(tx.error));
      });
    } finally {
      db.close();
    }
  }

  async listOutbox(): Promise<OutboxRecord[]> {
    const db = await openDeviceDb(this.dbName);
    try {
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_OUTBOX, 'readonly');
        const req = tx.objectStore(STORE_OUTBOX).getAll();
        req.onsuccess = () => {
          const items = (req.result as OutboxRecord[]).sort((a, b) =>
            b.updatedAt.localeCompare(a.updatedAt),
          );
          resolve(items);
        };
        req.onerror = () => reject(wrapTxError(req.error));
      });
    } finally {
      db.close();
    }
  }

  async getOutboxItem(id: string): Promise<OutboxRecord | null> {
    const db = await openDeviceDb(this.dbName);
    try {
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_OUTBOX, 'readonly');
        const req = tx.objectStore(STORE_OUTBOX).get(id);
        req.onsuccess = () => resolve((req.result as OutboxRecord | undefined) ?? null);
        req.onerror = () => reject(wrapTxError(req.error));
      });
    } finally {
      db.close();
    }
  }

  /**
   * Saves an outbox record atomically with its evidence blobs.
   * Refuses to persist a reporter token without explicit `credentialConsent` (security.md).
   */
  async saveOutbox(record: OutboxRecord, blobs: EvidenceBlobRecord[] = []): Promise<void> {
    if (!record.queueConsent || !record.credentialConsent) {
      throw new DeviceStorageError(
        'Explicit consent is required before saving a report credential on this device.',
        'storage_denied',
      );
    }
    const cleanRecord = plainClone({ ...record, schemaVersion: DB_VERSION });
    const db = await openDeviceDb(this.dbName);
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction([STORE_OUTBOX, STORE_EVIDENCE_BLOBS], 'readwrite');
        tx.objectStore(STORE_OUTBOX).put(cleanRecord);
        const blobStore = tx.objectStore(STORE_EVIDENCE_BLOBS);
        for (const b of blobs) {
          blobStore.put(b);
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(wrapTxError(tx.error));
        tx.onabort = () => reject(wrapTxError(tx.error));
      });
    } finally {
      db.close();
    }
  }

  /**
   * Converts a draft into a queued outbox record in ONE atomic IndexedDB transaction,
   * removing the draft and re-assigning any evidence blobs to the outbox ID.
   */
  async promoteDraftToOutbox(
    draftId: string,
    record: OutboxRecord,
    blobs: EvidenceBlobRecord[] = [],
  ): Promise<void> {
    if (!record.queueConsent || !record.credentialConsent) {
      throw new DeviceStorageError(
        'Separate consent for queueing and credential storage is required.',
        'storage_denied',
      );
    }
    const cleanRecord = plainClone({ ...record, schemaVersion: DB_VERSION });
    const db = await openDeviceDb(this.dbName);
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction([STORE_DRAFTS, STORE_OUTBOX, STORE_EVIDENCE_BLOBS], 'readwrite');
        const drafts = tx.objectStore(STORE_DRAFTS);
        const original = drafts.getKey(draftId);
        original.onsuccess = () => {
          if (original.result === undefined) {
            tx.abort();
            return;
          }
          drafts.delete(draftId);
          tx.objectStore(STORE_OUTBOX).add(cleanRecord);
          this.replacePhotos(tx.objectStore(STORE_EVIDENCE_BLOBS), draftId, blobs);
        };
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(wrapTxError(tx.error));
        tx.onabort = () => reject(wrapTxError(tx.error));
      });
    } finally {
      db.close();
    }
  }

  /**
   * Cancels a queued item BEFORE any send attempt and restores it as a plain draft.
   * Refuses if `hasAttempted` is true (once an attempt starts, local cancellation cannot
   * undo a possible server record).
   */
  async cancelQueuedToDraft(outboxId: string, restoredDraft: DraftRecord): Promise<void> {
    const cleanDraft = plainClone({ ...restoredDraft, schemaVersion: DB_VERSION });
    const db = await openDeviceDb(this.dbName);
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction([STORE_DRAFTS, STORE_OUTBOX, STORE_EVIDENCE_BLOBS], 'readwrite');
        const outbox = tx.objectStore(STORE_OUTBOX);
        const current = outbox.get(outboxId);
        current.onsuccess = () => {
          if (
            !current.result ||
            current.result.hasAttempted ||
            current.result.status !== 'queued'
          ) {
            tx.abort();
            return;
          }
          outbox.delete(outboxId);
          tx.objectStore(STORE_DRAFTS).put(cleanDraft);
        };
        const blobStore = tx.objectStore(STORE_EVIDENCE_BLOBS);
        const idx = blobStore.index('ownerId');
        const req = idx.openCursor(IDBKeyRange.only(outboxId));
        req.onsuccess = () => {
          const cursor = req.result;
          if (cursor) {
            const val = cursor.value as EvidenceBlobRecord;
            cursor.update({ ...val, ownerId: restoredDraft.id });
            cursor.continue();
          }
        };
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(wrapTxError(tx.error));
        tx.onabort = () => reject(wrapTxError(tx.error));
      });
    } finally {
      db.close();
    }
  }

  async deleteOutboxItem(outboxId: string): Promise<void> {
    const db = await openDeviceDb(this.dbName);
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction([STORE_OUTBOX, STORE_EVIDENCE_BLOBS], 'readwrite');
        tx.objectStore(STORE_OUTBOX).delete(outboxId);
        const blobStore = tx.objectStore(STORE_EVIDENCE_BLOBS);
        const idx = blobStore.index('ownerId');
        const req = idx.openCursor(IDBKeyRange.only(outboxId));
        req.onsuccess = () => {
          const cursor = req.result;
          if (cursor) {
            cursor.delete();
            cursor.continue();
          }
        };
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(wrapTxError(tx.error));
        tx.onabort = () => reject(wrapTxError(tx.error));
      });
    } finally {
      db.close();
    }
  }

  async beginAttempt(next: OutboxRecord) {
    const db = await openDeviceDb(this.dbName);
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_OUTBOX, 'readwrite');
        const store = tx.objectStore(STORE_OUTBOX);
        const request = store.get(next.id);
        request.onsuccess = () => {
          const previous: OutboxRecord | undefined = request.result;
          if (
            !previous?.queueConsent ||
            !previous.credentialConsent ||
            previous.receipt ||
            previous.attemptNumber + 1 !== next.attemptNumber
          ) {
            tx.abort();
            return;
          }
          store.put(plainClone(next));
        };
        tx.oncomplete = () => resolve();
        tx.onabort = () => reject(wrapTxError(tx.error));
      });
    } finally {
      db.close();
    }
  }

  async reconcile(record: OutboxRecord): Promise<void> {
    const db = await openDeviceDb(this.dbName);
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction([STORE_OUTBOX, STORE_EVIDENCE_BLOBS], 'readwrite');
        const outbox = tx.objectStore(STORE_OUTBOX);
        const blobs = tx.objectStore(STORE_EVIDENCE_BLOBS);
        const existing = outbox.get(record.id);
        existing.onsuccess = () => {
          if (!existing.result || existing.result.attemptNumber !== record.attemptNumber) return;
          const evidence = record.evidence.map((photo) =>
            ['reserving', 'reconciling', 'uploading', 'completing'].includes(photo.transferState)
              ? { ...photo, transferState: 'failed' as const }
              : photo,
          );
          const pending = evidence.filter((photo) => photo.transferState !== 'received');
          if (record.receipt && !pending.length) {
            outbox.delete(record.id);
          } else {
            outbox.put(plainClone({ ...record, evidence }));
          }
          const keys = blobs.index('ownerId').getAllKeys(record.id);
          keys.onsuccess = () => {
            for (const key of keys.result) {
              if (!pending.some((photo) => photo.clientEvidenceId === key)) blobs.delete(key);
            }
          };
        };
        tx.oncomplete = () => resolve();
        tx.onabort = () => reject(wrapTxError(tx.error));
      });
    } finally {
      db.close();
    }
  }

  async getEvidenceBlob(clientEvidenceId: string): Promise<EvidenceBlobRecord | null> {
    const db = await openDeviceDb(this.dbName);
    try {
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_EVIDENCE_BLOBS, 'readonly');
        const req = tx.objectStore(STORE_EVIDENCE_BLOBS).get(clientEvidenceId);
        req.onsuccess = () => resolve((req.result as EvidenceBlobRecord | undefined) ?? null);
        req.onerror = () => reject(wrapTxError(req.error));
      });
    } finally {
      db.close();
    }
  }

  /**
   * Clears all locally saved drafts, outbox records, and evidence blobs.
   * Does not withdraw any report already received by Resolba.
   */
  async clearAllLocalData(): Promise<void> {
    const db = await openDeviceDb(this.dbName);
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction([STORE_DRAFTS, STORE_OUTBOX, STORE_EVIDENCE_BLOBS], 'readwrite');
        tx.objectStore(STORE_DRAFTS).clear();
        tx.objectStore(STORE_OUTBOX).clear();
        tx.objectStore(STORE_EVIDENCE_BLOBS).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(wrapTxError(tx.error));
        tx.onabort = () => reject(wrapTxError(tx.error));
      });
    } finally {
      db.close();
    }
  }

  /**
   * Identifies unsent drafts older than 7 days (data-governance.md).
   */
  findAbandonedDrafts(drafts: DraftRecord[], nowMs = Date.now()): DraftRecord[] {
    const cutoff = nowMs - ABANDONED_DRAFT_DAYS * 24 * 60 * 60 * 1000;
    return drafts.filter((d) => Date.parse(d.updatedAt) < cutoff);
  }
}
