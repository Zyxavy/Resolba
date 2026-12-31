/**
 * Versioned IndexedDB device storage (`drafts`, `outbox`, `evidence_blobs`)
 * implementing docs/technical/offline-protocol.md and docs/technical/data-governance.md.
 *
 * Privacy & safety invariants:
 * - Saving is OFF by default (memory-only for shared phones).
 * - Separate explicit consent required for saving drafts vs persisting credentials & queueing.
 * - Handles storage denial / private browsing / QuotaExceededError gracefully.
 * - Migrates legacy v1 outbox records conservatively (unknown send history -> `recover`).
 * - Never stores staff sessions or staff bearer tokens in IndexedDB or localStorage.
 * - Device-local sync lease prevents two tabs from sending the same item concurrently.
 */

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
  const rec = raw as unknown as Partial<OutboxRecord>;
  const hasKnownAttemptFlag = typeof rec.hasAttempted === 'boolean';
  const hasAttempted = hasKnownAttemptFlag ? rec.hasAttempted! : true;
  const intakeMode = hasAttempted ? 'recover' : (rec.intakeMode ?? 'submit');
  const status =
    rec.status === 'received'
      ? 'received'
      : hasAttempted && rec.status === 'queued'
        ? 'result_unknown'
        : (rec.status ?? 'result_unknown');

  return {
    id: rec.id ?? 'migrated-item',
    schemaVersion: DB_VERSION,
    status,
    intakeMode,
    hasAttempted,
    requiresManualResume: Boolean(rec.requiresManualResume),
    attemptNumber: typeof rec.attemptNumber === 'number' ? rec.attemptNumber : hasAttempted ? 1 : 0,
    consecutiveFailures: typeof rec.consecutiveFailures === 'number' ? rec.consecutiveFailures : 0,
    nextRetryAt: rec.nextRetryAt ?? null,
    queueConsent: Boolean(rec.queueConsent),
    credentialConsent: Boolean(rec.credentialConsent),
    retainCredentialAfterSync: Boolean(rec.retainCredentialAfterSync),
    frozenBody: rec.frozenBody!,
    frozenToken: rec.frozenToken ?? '',
    frozenKey: rec.frozenKey ?? '',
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
          const migrated = migrateLegacyOutboxRecord(cursor.value as Record<string, unknown>);
          cursor.update(migrated);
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
      if (err && err.name === 'VersionError') {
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

  async saveDraft(draft: DraftRecord, blobs: EvidenceBlobRecord[] = []): Promise<void> {
    const cleanDraft = plainClone({ ...draft, schemaVersion: DB_VERSION });
    const db = await openDeviceDb(this.dbName);
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction([STORE_DRAFTS, STORE_EVIDENCE_BLOBS], 'readwrite');
        tx.objectStore(STORE_DRAFTS).put(cleanDraft);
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
    if (record.frozenToken && !record.credentialConsent) {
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
  async promoteDraftToOutbox(draftId: string, record: OutboxRecord): Promise<void> {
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
        tx.objectStore(STORE_DRAFTS).delete(draftId);
        tx.objectStore(STORE_OUTBOX).put(cleanRecord);
        const blobStore = tx.objectStore(STORE_EVIDENCE_BLOBS);
        const idx = blobStore.index('ownerId');
        const req = idx.openCursor(IDBKeyRange.only(draftId));
        req.onsuccess = () => {
          const cursor = req.result;
          if (cursor) {
            const val = cursor.value as EvidenceBlobRecord;
            cursor.update({ ...val, ownerId: record.id });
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

  /**
   * Cancels a queued item BEFORE any send attempt and restores it as a plain draft.
   * Refuses if `hasAttempted` is true (once an attempt starts, local cancellation cannot
   * undo a possible server record).
   */
  async cancelQueuedToDraft(outboxId: string, restoredDraft: DraftRecord): Promise<void> {
    const existing = await this.getOutboxItem(outboxId);
    if (!existing) return;
    if (existing.hasAttempted) {
      throw new DeviceStorageError(
        'Cannot cancel into a plain draft after a send attempt has started.',
        'tx_failed',
      );
    }
    const cleanDraft = plainClone({ ...restoredDraft, schemaVersion: DB_VERSION });
    const db = await openDeviceDb(this.dbName);
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction([STORE_DRAFTS, STORE_OUTBOX, STORE_EVIDENCE_BLOBS], 'readwrite');
        tx.objectStore(STORE_OUTBOX).delete(outboxId);
        tx.objectStore(STORE_DRAFTS).put(cleanDraft);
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

  async deleteEvidenceBlob(clientEvidenceId: string): Promise<void> {
    const db = await openDeviceDb(this.dbName);
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_EVIDENCE_BLOBS, 'readwrite');
        tx.objectStore(STORE_EVIDENCE_BLOBS).delete(clientEvidenceId);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(wrapTxError(tx.error));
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

/**
 * Short device-local lease so two open tabs avoid sending the same operation concurrently
 * (offline-protocol.md#how-we-retry-remove-local-data-and-update-the-app).
 * Stores ONLY opaque lease IDs and expiry timestamps — never tokens or report text.
 */
const LEASE_PREFIX = 'resolba_sync_lease_';

export function acquireTabSyncLease(operationId: string, tabId: string, ttlMs = 15_000): boolean {
  try {
    if (typeof localStorage === 'undefined') return true;
    const key = `${LEASE_PREFIX}${operationId}`;
    const now = Date.now();
    const raw = localStorage.getItem(key);
    if (raw) {
      const existing = JSON.parse(raw) as { tabId: string; expiresAt: number };
      if (existing.expiresAt > now && existing.tabId !== tabId) {
        return false;
      }
    }
    localStorage.setItem(key, JSON.stringify({ tabId, expiresAt: now + ttlMs }));
    return true;
  } catch {
    return true;
  }
}

export function releaseTabSyncLease(operationId: string, tabId: string): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const key = `${LEASE_PREFIX}${operationId}`;
    const raw = localStorage.getItem(key);
    if (!raw) return;
    const existing = JSON.parse(raw) as { tabId: string; expiresAt: number };
    if (existing.tabId === tabId) {
      localStorage.removeItem(key);
    }
  } catch {
    // ignore storage errors on cleanup
  }
}
