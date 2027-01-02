// @vitest-environment node

import { afterEach, describe, expect, it } from 'vitest';
import {
  generateOperationKey,
  generateReportToken,
  generateUuidV4,
  sha256Hex,
} from '../src/lib/crypto';
import { detectImageMagicMime, transferSinglePhoto, validatePhotoBytes } from '../src/lib/evidence';
import { verifyCaseExport } from '../src/lib/exports';
import { SimulatedResolbaClient } from '../src/lib/simulator';
import {
  DeviceStorage,
  DeviceStorageError,
  migrateLegacyOutboxRecord,
  openDeviceDb,
  setSimulateStorageDenied,
  STORE_DRAFTS,
  STORE_OUTBOX,
} from '../src/lib/storage';
import type { DraftRecord, LocalEvidenceMeta, OutboxRecord } from '../src/lib/types';

function makeValidPngBytes(width = 16, height = 16): Uint8Array {
  const bytes = new Uint8Array(32);
  // PNG magic header
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  // IHDR chunk length (13) + 'IHDR'
  bytes.set([0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52], 8);
  const view = new DataView(bytes.buffer);
  view.setUint32(16, width, false);
  view.setUint32(20, height, false);
  return bytes;
}

afterEach(() => {
  setSimulateStorageDenied(false);
});

describe('IndexedDB device storage, consent & migration (C25, C26, C27)', () => {
  it('saves drafts and outbox items in transactions and refuses credential storage without consent', async () => {
    const dbName = `resolba-test-${Date.now()}-${Math.random()}`;
    const storage = new DeviceStorage(dbName);

    const draft: DraftRecord = {
      id: 'draft-1',
      schemaVersion: 2,
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z',
      fields: {
        siteContext: 'East footbridge',
        claimedContractRef: '',
        dataset: '',
        projectKey: '',
        portal: '',
        sourceVersion: '',
        resolvedReference: null,
        category: 'defect',
        description: 'Loose railing',
        observedDate: '',
        observedTime: '',
        suggestedPublicId: '',
      },
      evidenceIds: [],
    };

    await storage.saveDraft(draft);
    const loaded = await storage.listDrafts();
    expect(loaded).toHaveLength(1);
    expect(loaded[0].fields.siteContext).toBe('East footbridge');

    // Abandoned draft (> 7 days old) detected
    const abandoned = storage.findAbandonedDrafts(loaded, Date.parse('2026-12-20T00:00:00Z'));
    expect(abandoned.map((d) => d.id)).toEqual(['draft-1']);

    // Outbox without credentialConsent MUST be rejected
    const badOutbox: OutboxRecord = {
      id: 'out-1',
      schemaVersion: 2,
      status: 'queued',
      intakeMode: 'submit',
      hasAttempted: false,
      requiresManualResume: false,
      attemptNumber: 0,
      consecutiveFailures: 0,
      nextRetryAt: null,
      queueConsent: true,
      credentialConsent: false,
      retainCredentialAfterSync: false,
      frozenBody: {
        category: 'defect',
        description: 'Loose railing',
        site_context: 'East footbridge',
      },
      frozenToken: generateReportToken(),
      frozenKey: generateOperationKey(),
      createdAt: '2026-12-20T00:00:00Z',
      updatedAt: '2026-12-20T00:00:00Z',
      receipt: null,
      lastErrorCode: null,
      lastMessage: null,
      evidence: [],
    };
    await expect(storage.saveOutbox(badOutbox)).rejects.toThrowError(DeviceStorageError);

    // Promote draft atomically with explicit consent
    const validOutbox: OutboxRecord = { ...badOutbox, credentialConsent: true };
    await storage.promoteDraftToOutbox('draft-1', validOutbox);
    await expect(
      storage.promoteDraftToOutbox('draft-1', {
        ...validOutbox,
        id: 'second-tab',
        frozenToken: generateReportToken(),
      }),
    ).rejects.toThrow(DeviceStorageError);
    expect(await storage.listDrafts()).toHaveLength(0);
    expect(await storage.listOutbox()).toHaveLength(1);

    await storage.clearAllLocalData();
    expect(await storage.listOutbox()).toHaveLength(0);
  });

  it('migrates v1 database to v2 without losing drafts and treats unknown send history as uncertain (C27)', async () => {
    const dbName = `resolba-migrate-${Date.now()}-${Math.random()}`;
    // Create a v1 database manually
    await new Promise<void>((resolve, reject) => {
      const req = indexedDB.open(dbName, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        db.createObjectStore(STORE_DRAFTS, { keyPath: 'id' });
        db.createObjectStore(STORE_OUTBOX, { keyPath: 'id' });
      };
      req.onsuccess = () => {
        const db = req.result;
        const tx = db.transaction([STORE_DRAFTS, STORE_OUTBOX], 'readwrite');
        tx.objectStore(STORE_DRAFTS).put({
          id: 'legacy-draft',
          schemaVersion: 1,
          createdAt: '2026-12-10T00:00:00Z',
          updatedAt: '2026-12-10T00:00:00Z',
          fields: { siteContext: 'Old bridge', description: 'Cracked rail' },
          evidenceIds: [],
        });
        // Legacy outbox record missing `hasAttempted`
        tx.objectStore(STORE_OUTBOX).put({
          id: 'legacy-outbox',
          status: 'queued',
          queueConsent: true,
          credentialConsent: true,
          frozenBody: { category: 'defect', description: 'Old crack', site_context: 'Old bridge' },
          frozenToken: generateReportToken(),
          frozenKey: generateOperationKey(),
        });
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => reject(tx.error);
      };
      req.onerror = () => reject(req.error);
    });

    const db = await openDeviceDb(dbName);
    db.close();

    const storage = new DeviceStorage(dbName);
    const drafts = await storage.listDrafts();
    const outbox = await storage.listOutbox();
    expect(drafts).toHaveLength(1);
    expect(drafts[0].schemaVersion).toBe(2);
    expect(outbox).toHaveLength(1);
    // Conservative migration: unknown send history MUST become `recover` / `result_unknown`
    expect(outbox[0].hasAttempted).toBe(true);
    expect(outbox[0].intakeMode).toBe('recover');
    expect(outbox[0].status).toBe('result_unknown');

    expect(() =>
      migrateLegacyOutboxRecord({
        id: 'x',
        status: 'queued',
        frozenBody: { category: 'defect', description: 'abcde', site_context: 'x' },
      }),
    ).toThrow(DeviceStorageError);
  });

  it('surfaces DeviceStorageError gracefully when browser storage is denied (C26)', async () => {
    setSimulateStorageDenied(true);
    const storage = new DeviceStorage('denied-db');
    await expect(storage.listDrafts()).rejects.toThrowError(DeviceStorageError);
  });
});

describe('Evidence validation & independent upload reconciliation (C05, C29, T04, F24)', () => {
  it('rejects SVG disguised as PNG, oversized files, and >25MP images', () => {
    const svgBytes = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
    expect(detectImageMagicMime(svgBytes)).toBeNull();
    expect(validatePhotoBytes(svgBytes, 'image/png').valid).toBe(false);

    const hugePng = makeValidPngBytes(6000, 5000); // 30 MP > 25 MP
    expect(validatePhotoBytes(hugePng, 'image/png').errorCode).toBe('oversized_pixels');

    const validPng = makeValidPngBytes(800, 600);
    expect(validatePhotoBytes(validPng, 'image/png').valid).toBe(true);
  });

  it('renews an expired upload with the SAME client_evidence_id and reconciles interrupted transfers', async () => {
    const sim = new SimulatedResolbaClient();
    const token = generateReportToken();
    const receiptRes = await sim.submitReport(
      { category: 'defect', description: 'Loose railing', site_context: 'East footbridge' },
      { token, idempotencyKey: generateOperationKey(), mode: 'submit' },
    );
    const receiptId = receiptRes.data!.receipt_id;

    const pngBytes = makeValidPngBytes(100, 100);
    const sha = await sha256Hex(pngBytes);
    const blob = new Blob([new Uint8Array(pngBytes)], { type: 'image/png' });
    const clientEvidenceId = generateUuidV4();

    let meta: LocalEvidenceMeta = {
      clientEvidenceId,
      fileName: 'railing.png',
      originalBytes: pngBytes.byteLength,
      bytes: pngBytes.byteLength,
      mime: 'image/png',
      sha256: sha,
      width: 100,
      height: 100,
      representation: 'client_processed',
      transformation: 'fictional-processed-png',
      transferState: 'pending',
      consecutiveFailures: 0,
      progressPercent: 0,
    };

    const legacy = await transferSinglePhoto({
      client: sim,
      receiptId,
      token,
      blob,
      meta: { ...meta, transformation: 'client-validated-copy-v1' },
      onUpdate: () => {},
    });
    expect(legacy.transferState).toBe('failed');
    expect((await sim.getUpload(receiptId, clientEvidenceId, token)).status).toBe(404);

    // First attempt expires (410)
    sim.faults.failNextUpload = 'expire';
    meta = await transferSinglePhoto({
      client: sim,
      receiptId,
      token,
      meta,
      blob,
      onUpdate: (next) => (meta = next),
    });
    expect(meta.transferState).toBe('failed');
    expect(meta.clientEvidenceId).toBe(clientEvidenceId);

    // Retry renews session under SAME client_evidence_id and succeeds
    meta = await transferSinglePhoto({
      client: sim,
      receiptId,
      token,
      meta,
      blob,
      onUpdate: (next) => (meta = next),
    });
    expect(meta.transferState).toBe('received');
    expect(meta.serverState).toBe('quarantined');
    expect(meta.evidenceId).toBeTruthy();

    // Trying to reuse the same client_evidence_id with DIFFERENT bytes returns 409
    const otherPng = makeValidPngBytes(120, 120);
    const conflict = await sim.reserveUpload(receiptId, token, generateOperationKey(), {
      client_evidence_id: clientEvidenceId,
      representation: 'client_processed',
      transformation: 'v1',
      bytes: otherPng.byteLength,
      mime: 'image/png',
      sha256: await sha256Hex(otherPng),
    });
    expect(conflict.status).toBe(409);
  });
});

describe('Public export manifest verification (C13, C40, api.md)', () => {
  it('verifies matching JSON and CSV exports and rejects edition mismatch after withdrawal', async () => {
    const sim = new SimulatedResolbaClient();
    const manifestRes = await sim.getExportManifest();
    expect(manifestRes.ok).toBe(true);
    const manifest = manifestRes.data!;

    const jsonRes = await sim.getCaseExport('json');
    const csvRes = await sim.getCaseExport('csv');

    const jsonCheck = await verifyCaseExport({
      format: 'json',
      rawText: jsonRes.rawText!,
      headerDatasetVersion: jsonRes.datasetVersion,
      manifest,
    });
    const csvCheck = await verifyCaseExport({
      format: 'csv',
      rawText: csvRes.rawText!,
      headerDatasetVersion: csvRes.datasetVersion,
      manifest,
    });
    expect(jsonCheck.valid).toBe(true);
    expect(csvCheck.valid).toBe(true);
    expect(jsonCheck.rowCount).toBe(manifest.row_count);
    expect(csvCheck.rowCount).toBe(manifest.row_count);

    // Withdraw bridge-one between manifest fetch and export download -> version mismatch rejected!
    sim.faults.withdrawnPublicIds = ['bridge-one'];
    const staleDownload = await sim.getCaseExport('csv');
    const mismatchCheck = await verifyCaseExport({
      format: 'csv',
      rawText: staleDownload.rawText!,
      headerDatasetVersion: staleDownload.datasetVersion,
      manifest,
    });
    expect(mismatchCheck.valid).toBe(false);
  });
});
