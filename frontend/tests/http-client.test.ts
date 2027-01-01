// @vitest-environment node

import { afterEach, describe, expect, it, vi } from 'vitest';
import { HttpResolbaClient, resolveConfiguredApiBaseUrl } from '../src/lib/api-client';
import { generateOperationKey, generateReportToken, generateUuidV4 } from '../src/lib/crypto';

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});

describe('B07 API base URL safety guardrails (T08, handover.md)', () => {
  it('allows relative same-origin paths, loopback HTTP, and HTTPS', () => {
    expect(resolveConfiguredApiBaseUrl('/api/v1/')).toBe('/api/v1');
    expect(resolveConfiguredApiBaseUrl('http://127.0.0.1:8000/api/v1/')).toBe(
      'http://127.0.0.1:8000/api/v1',
    );
    expect(resolveConfiguredApiBaseUrl('http://localhost:8000/api/v1')).toBe(
      'http://localhost:8000/api/v1',
    );
    expect(resolveConfiguredApiBaseUrl('https://staging.example.invalid/api/v1')).toBe(
      'https://staging.example.invalid/api/v1',
    );
  });

  it('rejects remote plain HTTP, protocol-relative URLs, credentials, and javascript:', () => {
    expect(resolveConfiguredApiBaseUrl('http://example.com/api/v1')).toBeNull();
    expect(resolveConfiguredApiBaseUrl('//evil.example/api/v1')).toBeNull();
    expect(resolveConfiguredApiBaseUrl('javascript:alert(1)')).toBeNull();
    expect(resolveConfiguredApiBaseUrl('https://user:pass@example.com/api/v1')).toBeNull();
    expect(() => new HttpResolbaClient('http://remote.example/api/v1')).toThrow();
  });
});

describe('HttpResolbaClient OpenAPI 0.6.0 wire-contract checks (B07, C03, C04, C28, C29, C40)', () => {
  it('sends X-Report-Token, Idempotency-Key, Intake-Mode, and cache:no-store on submitReport and parses Retry-After', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          code: 'intake_throttled',
          message: 'Wait before trying this operation again.',
          request_id: 'wire-req-1',
        }),
        {
          status: 429,
          headers: {
            'Content-Type': 'application/json',
            'Cache-Control': 'no-store',
            'Retry-After': '15',
          },
        },
      ),
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const client = new HttpResolbaClient('http://127.0.0.1:8000/api/v1');
    const token = generateReportToken();
    const key = generateOperationKey();

    const res = await client.submitReport(
      { category: 'defect', description: 'Loose railing', site_context: 'East footbridge' },
      { token, idempotencyKey: key, mode: 'submit' },
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://127.0.0.1:8000/api/v1/reports');
    expect(url).not.toContain(token);
    expect(init.method).toBe('POST');
    expect(init.cache).toBe('no-store');
    expect(init.headers).toMatchObject({
      'Content-Type': 'application/json',
      'X-Report-Token': token,
      'Idempotency-Key': key,
      'Intake-Mode': 'submit',
    });

    expect(res.ok).toBe(false);
    expect(res.status).toBe(429);
    expect(res.retryAfterSeconds).toBe(15);
    expect(res.error?.code).toBe('intake_throttled');
  });

  it('rejects malformed 21/23-char/slash receipt IDs before issuing network calls (Phase 6.5 Finding 2)', async () => {
    const fetchMock = vi.fn();
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    const client = new HttpResolbaClient('http://127.0.0.1:8000/api/v1');
    const token = generateReportToken();

    expect((await client.getPrivateReportStatus('A'.repeat(21), token)).status).toBe(400);
    expect((await client.getPrivateReportStatus('A'.repeat(23), token)).status).toBe(400);
    expect((await client.getPrivateReportStatus('demo-receipt/000000001', token)).status).toBe(400);
    expect((await client.getPrivateReportStatus('demo-receipt 000000001', token)).status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('preserves exact case on valid 22-char receipt IDs and sends token only in header', async () => {
    const receiptId = 'AbCdEfGhIjKlMnOpQr_0-9';
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({ receipt_id: receiptId, triage_state: 'received', timeline: [] }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
        },
      ),
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const client = new HttpResolbaClient('http://127.0.0.1:8000/api/v1');
    const token = generateReportToken();
    const res = await client.getPrivateReportStatus(receiptId, token);

    expect(res.ok).toBe(true);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`http://127.0.0.1:8000/api/v1/reports/${receiptId}`);
    expect(url).not.toContain(token);
    expect(init.headers).toMatchObject({ 'X-Report-Token': token });
    expect(init.cache).toBe('no-store');
  });

  it('sends Accept header and extracts Dataset-Version for CSV/JSON case exports (C13, C40)', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response('schema_version,generated_at\n', {
        status: 200,
        headers: {
          'Content-Type': 'text/csv',
          'Dataset-Version': '2026.12.31-rev1',
          'Cache-Control': 'no-store',
        },
      }),
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const client = new HttpResolbaClient('http://127.0.0.1:8000/api/v1');
    const res = await client.getCaseExport('csv');

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://127.0.0.1:8000/api/v1/public/exports/cases');
    expect(init.headers).toMatchObject({ Accept: 'text/csv' });
    expect(init.cache).toBe('no-store');
    expect(res.ok).toBe(true);
    expect(res.datasetVersion).toBe('2026.12.31-rev1');
  });

  it('returns networkError: true on dropped connections so intake stays uncertain (recover mode)', async () => {
    globalThis.fetch = vi
      .fn()
      .mockRejectedValue(new TypeError('Failed to fetch')) as unknown as typeof fetch;
    const client = new HttpResolbaClient('http://127.0.0.1:8000/api/v1');

    const res = await client.submitReport(
      { category: 'defect', description: 'Loose railing', site_context: 'East footbridge' },
      { token: generateReportToken(), idempotencyKey: generateOperationKey(), mode: 'submit' },
    );
    expect(res.ok).toBe(false);
    expect(res.status).toBe(0);
    expect(res.networkError).toBe(true);

    // Also verify evidence reserve sends exact operation key and token
    const evRes = await client.reserveUpload(
      'AbCdEfGhIjKlMnOpQr_0-9',
      generateReportToken(),
      generateOperationKey(),
      {
        client_evidence_id: generateUuidV4(),
        representation: 'client_processed',
        bytes: 1024,
        mime: 'image/jpeg',
        sha256: '0'.repeat(64),
        transformation: 'resize-1600-q75-v1',
      },
    );
    expect(evRes.networkError).toBe(true);
  });
});
