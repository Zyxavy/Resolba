// @vitest-environment node

import { describe, expect, it, afterEach } from 'vitest';
import {
  canonicalBodyHashV1,
  canonicalizeJsonV1,
  parseStrictJson,
  StrictJsonError,
} from '../src/lib/canonical';
import {
  generateOperationKey,
  generateReceiptId,
  generateReportToken,
  isSecureRandomAvailable,
  isValidOperationKey,
  isValidReceiptId,
  isValidReportToken,
  setCryptoProviderForTest,
  setSimulateDisabledRandomness,
  sha256Hex,
} from '../src/lib/crypto';
import { parsePartnerLink, validateReturnUrl } from '../src/lib/partner-link';
import { buildObservedAtIso, formatPhilippineTime } from '../src/lib/time';

afterEach(() => {
  setCryptoProviderForTest(null);
  setSimulateDisabledRandomness(false);
});

describe('Canonical JSON v1 & strict JSON parsing (C03, offline-protocol.md)', () => {
  it('treats the two testing.md fixture bodies as canonical equals', async () => {
    const rawA =
      '{"category":"defect","description":"Loose railing","source_reference":{"dataset":"dpwh","project":"00042","portal":"example-portal"},"observed_at":"2026-12-20T08:00:00+08:00"}';
    const rawB = `{
      "observed_at": "2026-12-20T08:00:00+08:00",
      "source_reference": {"portal":"example-portal","project":"00042","dataset":"dpwh"},
      "description": "Loose railing",
      "category": "defect"
    }`;

    const a = await canonicalBodyHashV1(parseStrictJson(rawA));
    const b = await canonicalBodyHashV1(parseStrictJson(rawB));

    expect(a.version).toBe(1);
    expect(a.canonical).toBe(b.canonical);
    expect(a.hash).toBe(b.hash);
    expect(a.canonical).toContain('"project":"00042"');
  });

  it('distinguishes inner space, omitted field, and UTC vs +08:00 timestamp spelling', async () => {
    const base = {
      category: 'defect',
      description: 'Loose railing',
      source_reference: { dataset: 'dpwh', project: '00042', portal: 'example-portal' },
      observed_at: '2026-12-20T08:00:00+08:00',
    };
    const baseHash = (await canonicalBodyHashV1(base)).hash;

    const spaced = await canonicalBodyHashV1({ ...base, description: 'Loose  railing' });
    const noPortal = await canonicalBodyHashV1({
      ...base,
      source_reference: { dataset: 'dpwh', project: '00042' },
    });
    const utcSpelling = await canonicalBodyHashV1({
      ...base,
      observed_at: '2026-12-20T00:00:00Z',
    });

    expect(spaced.hash).not.toBe(baseHash);
    expect(noPortal.hash).not.toBe(baseHash);
    expect(utcSpelling.hash).not.toBe(baseHash);
  });

  it('escapes quotes, backslashes, and U+0000..U+001F as lowercase \\u00xx', () => {
    const out = canonicalizeJsonV1({ b: 'a"b\\c\nd\te', a: '00042' });
    expect(out).toBe('{"a":"00042","b":"a\\"b\\\\c\\u000ad\\u0009e"}');
  });

  it('rejects duplicate object keys at nested depth (C03 -> 400)', () => {
    const duplicateNested =
      '{"category":"defect","description":"Loose railing","source_reference":{"dataset":"dpwh","project":"00042","project":"00042"}}';
    expect(() => parseStrictJson(duplicateNested)).toThrowError(StrictJsonError);
  });

  it('rejects lone UTF-16 surrogates (invalid Unicode)', () => {
    expect(() => parseStrictJson('{"a":"\\uD800"}')).toThrowError(StrictJsonError);
  });
});

describe('Web Crypto credentials & strict validation (F03, Phase 6.5 Finding 2)', () => {
  it('generates 43-char unpadded base64url 256-bit tokens and valid operation keys', () => {
    const token = generateReportToken();
    const key = generateOperationKey();
    const receiptId = generateReceiptId();

    expect(token).toHaveLength(43);
    expect(isValidReportToken(token)).toBe(true);
    expect(isValidOperationKey(key)).toBe(true);
    expect(isValidReceiptId(receiptId)).toBe(true);
  });

  it('rejects malformed receipt IDs (21 chars, 23 chars, slash, whitespace)', () => {
    expect(isValidReceiptId('A'.repeat(21))).toBe(false);
    expect(isValidReceiptId('A'.repeat(23))).toBe(false);
    expect(isValidReceiptId('demo-receipt/000000001')).toBe(false);
    expect(isValidReceiptId('demo-receipt 000000001')).toBe(false);
    expect(isValidReceiptId('AbCdEfGhIjKlMnOpQr_0-9')).toBe(true);
  });

  it('refuses to fall back to weak secrets when Web Crypto randomness is unavailable', () => {
    setSimulateDisabledRandomness(true);
    expect(isSecureRandomAvailable()).toBe(false);
    expect(() => generateReportToken()).toThrow();
    expect(() => generateOperationKey()).toThrow();
  });

  it('computes known SHA-256 hex digest', async () => {
    const digest = await sha256Hex('abc');
    expect(digest).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });
});

describe('Partner link validation & anti-open-redirect (F01, C01, T08)', () => {
  it('preserves leading zeros, ignores untrusted title/amount, and blocks unapproved return URLs', () => {
    const parsed = parsePartnerLink(
      '?dataset=dpwh&project=00042&title=Fake+Title&amount=999999&return_to=https://evil.example/phish',
    );
    expect(parsed.dataset).toBe('dpwh');
    expect(parsed.projectKey).toBe('00042');
    expect(parsed.ignoredUntrustedParams).toEqual(['title', 'amount']);
    expect(parsed.approvedReturnUrl).toBeNull();
    expect(parsed.rejectedReturnUrl).toBe(true);
  });

  it('accepts approved HTTPS partner origin and rejects javascript: and http:', () => {
    expect(validateReturnUrl('https://transparency.bettergov.ph/projects/00042')).toBe(
      'https://transparency.bettergov.ph/projects/00042',
    );
    expect(validateReturnUrl('http://transparency.bettergov.ph/projects/00042')).toBeNull();
    expect(validateReturnUrl('javascript:alert(1)')).toBeNull();
    expect(validateReturnUrl('https://user:pass@transparency.bettergov.ph/')).toBeNull();
  });

  it('flags unsupported datasets cleanly', () => {
    const parsed = parsePartnerLink('?dataset=unknown_ds&project=123');
    expect(parsed.dataset).toBeNull();
    expect(parsed.unsupportedDataset).toBe('unknown_ds');
  });
});

describe('Philippine time formatting across midnight (N07, C24)', () => {
  it('converts 2026-12-20T16:15:00Z to 21 Dec 2026, 00:15 PHT', () => {
    expect(formatPhilippineTime('2026-12-20T16:15:00Z', 'en')).toBe('21 Dec 2026, 00:15 PHT');
  });

  it('builds explicit +08:00 timestamp and rejects half-filled inputs', () => {
    expect(buildObservedAtIso('2026-12-20', '08:00').value).toBe('2026-12-20T08:00:00+08:00');
    expect(buildObservedAtIso('2026-12-20', '').error).toBe(true);
    expect(buildObservedAtIso('', '').value).toBeUndefined();
  });
});
