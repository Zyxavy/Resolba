/**
 * Version 1 canonical JSON serializer & strict JSON parser implementing
 * docs/technical/offline-protocol.md#when-two-submissions-match.
 *
 * Rules:
 * - Compare complete ReportInput before defaults or source lookups.
 * - Reject malformed JSON, duplicate member names at any depth, and invalid Unicode (400).
 * - Compare decoded strings exactly: preserve spaces inside strings, case, leading zeros,
 *   and timestamp spelling. Omission differs from an empty string.
 * - Serialize as compact UTF-8 JSON with keys sorted recursively in ascending Unicode code point order.
 * - Escape `"` and `\` with a backslash, and U+0000..U+001F as lowercase 4-digit `\u00xx`.
 * - Leave all other characters literal.
 */

import { sha256Hex } from './crypto';

export const CANONICAL_COMPARISON_VERSION = 1 as const;

export class StrictJsonError extends Error {
  readonly code: string;

  constructor(message: string, code = 'malformed_json') {
    super(message);
    this.name = 'StrictJsonError';
    this.code = code;
  }
}

function hasInvalidUnicode(str: string): boolean {
  for (let i = 0; i < str.length; i += 1) {
    const code = str.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff) {
      if (i + 1 >= str.length) return true;
      const next = str.charCodeAt(i + 1);
      if (next < 0xdc00 || next > 0xdfff) return true;
      i += 1;
    } else if (code >= 0xdc00 && code <= 0xdfff) {
      return true;
    }
  }
  return false;
}

function compareCodePoints(a: string, b: string): number {
  const iterA = a[Symbol.iterator]();
  const iterB = b[Symbol.iterator]();
  while (true) {
    const nextA = iterA.next();
    const nextB = iterB.next();
    if (nextA.done && nextB.done) return 0;
    if (nextA.done) return -1;
    if (nextB.done) return 1;
    const cpA = nextA.value.codePointAt(0)!;
    const cpB = nextB.value.codePointAt(0)!;
    if (cpA !== cpB) return cpA - cpB;
  }
}

function serializeCanonicalString(value: string): string {
  if (hasInvalidUnicode(value)) {
    throw new StrictJsonError('Invalid Unicode surrogate in string.', 'invalid_unicode');
  }
  let out = '"';
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code === 0x22) {
      out += '\\"';
    } else if (code === 0x5c) {
      out += '\\\\';
    } else if (code <= 0x1f) {
      out += `\\u${code.toString(16).padStart(4, '0')}`;
    } else {
      out += value[i];
    }
  }
  out += '"';
  return out;
}

/**
 * Serializes a JSON-compatible value according to Resolba v1 canonical rules.
 */
export function canonicalizeJsonV1(value: unknown): string {
  if (value === null) return 'null';
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      throw new StrictJsonError('Non-finite numbers are not valid JSON.');
    }
    return Object.is(value, -0) ? '0' : String(value);
  }
  if (typeof value === 'string') {
    return serializeCanonicalString(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalizeJsonV1(item)).join(',')}]`;
  }
  if (typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const keys = Object.keys(record)
      .filter((k) => record[k] !== undefined)
      .sort(compareCodePoints);
    const parts = keys.map(
      (k) => `${serializeCanonicalString(k)}:${canonicalizeJsonV1(record[k])}`,
    );
    return `{${parts.join(',')}}`;
  }
  throw new StrictJsonError(`Unsupported JSON value type: ${typeof value}`);
}

export async function canonicalBodyHashV1(value: unknown): Promise<{
  version: typeof CANONICAL_COMPARISON_VERSION;
  canonical: string;
  hash: string;
}> {
  const canonical = canonicalizeJsonV1(value);
  const hash = await sha256Hex(canonical);
  return { version: CANONICAL_COMPARISON_VERSION, canonical, hash };
}

/**
 * Strict recursive-descent JSON parser that rejects duplicate object member names
 * at any nesting depth and rejects lone UTF-16 surrogates (invalid Unicode).
 */
export function parseStrictJson(raw: string): unknown {
  if (hasInvalidUnicode(raw)) {
    throw new StrictJsonError('Raw JSON contains invalid Unicode.', 'invalid_unicode');
  }

  let idx = 0;
  const len = raw.length;

  function skipWs(): void {
    while (idx < len) {
      const c = raw.charCodeAt(idx);
      if (c === 0x20 || c === 0x09 || c === 0x0a || c === 0x0d) {
        idx += 1;
      } else {
        break;
      }
    }
  }

  function parseString(): string {
    if (raw[idx] !== '"') {
      throw new StrictJsonError('Expected opening quote.');
    }
    idx += 1;
    let out = '';
    while (idx < len) {
      const ch = raw[idx];
      const code = raw.charCodeAt(idx);
      if (ch === '"') {
        idx += 1;
        if (hasInvalidUnicode(out)) {
          throw new StrictJsonError('Decoded string contains invalid Unicode.', 'invalid_unicode');
        }
        return out;
      }
      if (code <= 0x1f) {
        throw new StrictJsonError('Unescaped control character in JSON string.');
      }
      if (ch === '\\') {
        idx += 1;
        if (idx >= len) throw new StrictJsonError('Unterminated escape sequence.');
        const esc = raw[idx];
        idx += 1;
        switch (esc) {
          case '"':
            out += '"';
            break;
          case '\\':
            out += '\\';
            break;
          case '/':
            out += '/';
            break;
          case 'b':
            out += '\b';
            break;
          case 'f':
            out += '\f';
            break;
          case 'n':
            out += '\n';
            break;
          case 'r':
            out += '\r';
            break;
          case 't':
            out += '\t';
            break;
          case 'u': {
            const hex = raw.slice(idx, idx + 4);
            if (!/^[0-9a-fA-F]{4}$/.test(hex)) {
              throw new StrictJsonError('Invalid \\uXXXX escape sequence.');
            }
            idx += 4;
            out += String.fromCharCode(parseInt(hex, 16));
            break;
          }
          default:
            throw new StrictJsonError(`Invalid escape character: \\${esc}`);
        }
      } else {
        out += ch;
        idx += 1;
      }
    }
    throw new StrictJsonError('Unterminated JSON string.');
  }

  function parseNumber(): number {
    const start = idx;
    if (raw[idx] === '-') idx += 1;
    if (raw[idx] === '0') {
      idx += 1;
    } else if (raw[idx] >= '1' && raw[idx] <= '9') {
      while (raw[idx] >= '0' && raw[idx] <= '9') idx += 1;
    } else {
      throw new StrictJsonError('Invalid JSON number.');
    }
    if (raw[idx] === '.') {
      idx += 1;
      if (!(raw[idx] >= '0' && raw[idx] <= '9')) {
        throw new StrictJsonError('Invalid decimal fraction in JSON number.');
      }
      while (raw[idx] >= '0' && raw[idx] <= '9') idx += 1;
    }
    if (raw[idx] === 'e' || raw[idx] === 'E') {
      idx += 1;
      if (raw[idx] === '+' || raw[idx] === '-') idx += 1;
      if (!(raw[idx] >= '0' && raw[idx] <= '9')) {
        throw new StrictJsonError('Invalid exponent in JSON number.');
      }
      while (raw[idx] >= '0' && raw[idx] <= '9') idx += 1;
    }
    const num = Number(raw.slice(start, idx));
    if (!Number.isFinite(num)) {
      throw new StrictJsonError('JSON number out of range.');
    }
    return num;
  }

  function parseArray(): unknown[] {
    idx += 1; // skip '['
    const arr: unknown[] = [];
    skipWs();
    if (raw[idx] === ']') {
      idx += 1;
      return arr;
    }
    while (true) {
      skipWs();
      arr.push(parseValue());
      skipWs();
      if (raw[idx] === ']') {
        idx += 1;
        return arr;
      }
      if (raw[idx] !== ',') {
        throw new StrictJsonError('Expected "," or "]" in array.');
      }
      idx += 1;
    }
  }

  function parseObject(): Record<string, unknown> {
    idx += 1; // skip '{'
    const obj: Record<string, unknown> = Object.create(null);
    const seen = new Set<string>();
    skipWs();
    if (raw[idx] === '}') {
      idx += 1;
      return { ...obj };
    }
    while (true) {
      skipWs();
      const key = parseString();
      if (seen.has(key)) {
        throw new StrictJsonError(`Duplicate JSON member name: "${key}"`, 'duplicate_json_member');
      }
      seen.add(key);
      skipWs();
      if (raw[idx] !== ':') {
        throw new StrictJsonError('Expected ":" after object key.');
      }
      idx += 1;
      skipWs();
      obj[key] = parseValue();
      skipWs();
      if (raw[idx] === '}') {
        idx += 1;
        return { ...obj };
      }
      if (raw[idx] !== ',') {
        throw new StrictJsonError('Expected "," or "}" in object.');
      }
      idx += 1;
    }
  }

  function parseValue(): unknown {
    skipWs();
    if (idx >= len) throw new StrictJsonError('Unexpected end of JSON input.');
    const ch = raw[idx];
    if (ch === '{') return parseObject();
    if (ch === '[') return parseArray();
    if (ch === '"') return parseString();
    if (ch === '-' || (ch >= '0' && ch <= '9')) return parseNumber();
    if (raw.startsWith('true', idx)) {
      idx += 4;
      return true;
    }
    if (raw.startsWith('false', idx)) {
      idx += 5;
      return false;
    }
    if (raw.startsWith('null', idx)) {
      idx += 4;
      return null;
    }
    throw new StrictJsonError(`Unexpected token "${ch}" at position ${idx}.`);
  }

  const result = parseValue();
  skipWs();
  if (idx !== len) {
    throw new StrictJsonError('Trailing characters after JSON value.');
  }
  return result;
}
