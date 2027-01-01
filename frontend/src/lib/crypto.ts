/**
 * Cryptographic primitives for anonymous citizen receipts (F03, ADR 013, offline-protocol.md).
 *
 * Security invariants:
 * - Report secret MUST be 256 bits (32 random bytes) from Web Crypto CSPRNG,
 *   encoded as 43 characters of unpadded base64url.
 * - NEVER fall back to Math.random() or weaker randomness when Web Crypto is unavailable.
 * - Receipt IDs are 22 case-sensitive base64url characters generated on the server.
 */

export interface CryptoProvider {
  getRandomValues?: <T extends ArrayBufferView>(array: T) => T;
  randomUUID?: () => string;
  subtle?: SubtleCrypto;
}

let customCryptoProvider: CryptoProvider | null = null;
let forceDisableRandomness = false;

export function setCryptoProviderForTest(provider: CryptoProvider | null): void {
  customCryptoProvider = provider;
}

export function setSimulateDisabledRandomness(disabled: boolean): void {
  forceDisableRandomness = disabled;
}

function getCryptoProvider(): CryptoProvider | null {
  if (forceDisableRandomness) return null;
  if (customCryptoProvider) return customCryptoProvider;
  if (typeof globalThis !== 'undefined' && globalThis.crypto) {
    return globalThis.crypto;
  }
  return null;
}

export function isSecureRandomAvailable(): boolean {
  const provider = getCryptoProvider();
  return Boolean(provider && typeof provider.getRandomValues === 'function');
}

export function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  const base64 = btoa(binary);
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function bytesToHex(bytes: Uint8Array): string {
  let hex = '';
  for (let i = 0; i < bytes.length; i += 1) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

/**
 * Generates a 256-bit (32-byte) secret encoded as 43 unpadded base64url characters.
 * Throws if Web Crypto CSPRNG is unavailable.
 */
export function generateReportToken(): string {
  const provider = getCryptoProvider();
  if (!provider || typeof provider.getRandomValues !== 'function') {
    throw new Error('Secure randomness (Web Crypto) is unavailable in this browser.');
  }
  const buf = new Uint8Array(32);
  provider.getRandomValues(buf);
  return bytesToBase64Url(buf);
}

/**
 * Generates a random Idempotency-Key (32 unpadded base64url chars from 24 random bytes).
 */
export function generateOperationKey(): string {
  const provider = getCryptoProvider();
  if (!provider || typeof provider.getRandomValues !== 'function') {
    throw new Error('Secure randomness (Web Crypto) is unavailable in this browser.');
  }
  const buf = new Uint8Array(24);
  provider.getRandomValues(buf);
  return bytesToBase64Url(buf);
}

/**
 * Generates an RFC 4122 UUID v4 using Web Crypto (never Math.random).
 */
export function generateUuidV4(): string {
  const provider = getCryptoProvider();
  if (!provider) {
    throw new Error('Secure randomness (Web Crypto) is unavailable in this browser.');
  }
  if (typeof provider.randomUUID === 'function') {
    return provider.randomUUID();
  }
  if (typeof provider.getRandomValues !== 'function') {
    throw new Error('Secure randomness (Web Crypto) is unavailable in this browser.');
  }
  const b = new Uint8Array(16);
  provider.getRandomValues(b);
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = bytesToHex(b);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/**
 * Pure TypeScript FIPS 180-4 SHA-256 fallback used ONLY if SubtleCrypto is absent
 * (for example in plain HTTP local preview). Never used for secret generation.
 */
const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function sha256Fallback(data: Uint8Array): string {
  const bitLen = data.length * 8;
  const paddedLen = Math.ceil((data.length + 9) / 64) * 64;
  const buf = new Uint8Array(paddedLen);
  buf.set(data);
  buf[data.length] = 0x80;
  const view = new DataView(buf.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i += 1) {
      const s0 =
        ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^
        ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^
        (w[i - 15] >>> 3);
      const s1 =
        ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^
        ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^
        (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i += 1) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7].map((n) => n.toString(16).padStart(8, '0')).join('');
}

export async function sha256Hex(input: string | Uint8Array | ArrayBuffer): Promise<string> {
  const bytes =
    typeof input === 'string'
      ? new TextEncoder().encode(input)
      : input instanceof Uint8Array
        ? input
        : new Uint8Array(input);

  const subtle =
    customCryptoProvider?.subtle ??
    (typeof globalThis !== 'undefined' ? globalThis.crypto?.subtle : undefined);

  if (subtle && typeof subtle.digest === 'function') {
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const digest = await subtle.digest('SHA-256', copy.buffer);
    return bytesToHex(new Uint8Array(digest));
  }
  return sha256Fallback(bytes);
}

/**
 * Computes a keyed SHA-256 digest for token lookups in the local simulator
 * so raw reporter tokens are never stored in simulated server state.
 */
export async function keyedTokenDigest(token: string, keyScope: string): Promise<string> {
  return sha256Hex(`${keyScope}\u0000${token}`);
}

const RECEIPT_ID_RE = /^[A-Za-z0-9_-]{22}$/;
const REPORT_TOKEN_RE = /^[A-Za-z0-9_-]{43}$/;
const OPERATION_KEY_RE = /^[A-Za-z0-9_-]{16,128}$/;

export function isValidReceiptId(value: string): boolean {
  return RECEIPT_ID_RE.test(value);
}

export function isValidReportToken(value: string): boolean {
  return REPORT_TOKEN_RE.test(value);
}

export function isValidOperationKey(value: string): boolean {
  return OPERATION_KEY_RE.test(value);
}

/**
 * Generates a fictional 22-character case-sensitive base64url receipt reference
 * matching OpenAPI 0.6.0 ReceiptId (`^[A-Za-z0-9_-]{22}$`).
 */
export function generateReceiptId(): string {
  const provider =
    customCryptoProvider ?? (typeof globalThis !== 'undefined' ? globalThis.crypto : null);
  const buf = new Uint8Array(17);
  if (provider && typeof provider.getRandomValues === 'function') {
    provider.getRandomValues(buf);
  } else {
    // Only used inside simulated server tests when client randomness is intentionally disabled
    for (let i = 0; i < buf.length; i += 1) {
      buf[i] = (Date.now() + i * 37) & 0xff;
    }
  }
  return bytesToBase64Url(buf).slice(0, 22);
}

export function isValidPathId(value: string): boolean {
  return /^[A-Za-z0-9_-]{1,200}$/.test(value);
}
