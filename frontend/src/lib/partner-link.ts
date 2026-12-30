/**
 * Partner link parsing and return-URL allowlist (F01, C01, T08, ux.md).
 *
 * Security invariants:
 * - Preserve leading zeros on `project`.
 * - Ignore untrusted `title`, `amount`, or status query parameters supplied in the URL.
 * - Validate `return_to` strictly against an explicit allowlist of HTTPS origins;
 *   reject open redirects, javascript:/data: schemes, credentialed URLs, and private IPs.
 */

import { ALLOWED_DATASETS, type Dataset } from './types';

export const APPROVED_PARTNER_ORIGINS: readonly string[] = [
  'https://transparency.bettergov.ph',
  'https://bettergov.ph',
  'https://bisto.ph',
] as const;

export interface ParsedPartnerLink {
  hasPartnerParams: boolean;
  dataset: Dataset | null;
  unsupportedDataset: string | null;
  projectKey: string | null;
  portal: string | null;
  approvedReturnUrl: string | null;
  rejectedReturnUrl: boolean;
  ignoredUntrustedParams: string[];
}

export function validateReturnUrl(
  rawReturnTo: string | null,
  allowedOrigins: readonly string[] = APPROVED_PARTNER_ORIGINS,
): string | null {
  if (!rawReturnTo) return null;
  const trimmed = rawReturnTo.trim();
  if (!trimmed || trimmed.startsWith('//')) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:') return null;
  if (parsed.username || parsed.password) return null;
  if (!allowedOrigins.includes(parsed.origin)) return null;

  return parsed.toString();
}

export function parsePartnerLink(
  search: string,
  allowedOrigins: readonly string[] = APPROVED_PARTNER_ORIGINS,
): ParsedPartnerLink {
  const params = new URLSearchParams(search);
  const rawDataset = params.get('dataset')?.trim() ?? '';
  const rawProject = params.get('project') ?? '';
  const rawPortal = params.get('portal')?.trim() ?? '';
  const rawReturnTo = params.get('return_to');

  const ignoredUntrustedParams: string[] = [];
  for (const key of ['title', 'amount', 'budget', 'status', 'contractor', 'office']) {
    if (params.has(key)) ignoredUntrustedParams.push(key);
  }

  const hasPartnerParams = Boolean(rawDataset || rawProject || rawPortal || rawReturnTo);

  let dataset: Dataset | null = null;
  let unsupportedDataset: string | null = null;
  if (rawDataset) {
    if ((ALLOWED_DATASETS as readonly string[]).includes(rawDataset)) {
      dataset = rawDataset as Dataset;
    } else {
      unsupportedDataset = rawDataset;
    }
  }

  // Preserve leading zeros and exact spelling; reject blank-only keys
  const projectKey = rawProject.trim().length > 0 ? rawProject.trim() : null;
  const portal = rawPortal.length > 0 ? rawPortal.slice(0, 100) : null;
  const approvedReturnUrl = validateReturnUrl(rawReturnTo, allowedOrigins);
  const rejectedReturnUrl = Boolean(rawReturnTo && !approvedReturnUrl);

  return {
    hasPartnerParams,
    dataset,
    unsupportedDataset,
    projectKey,
    portal,
    approvedReturnUrl,
    rejectedReturnUrl,
    ignoredUntrustedParams,
  };
}
