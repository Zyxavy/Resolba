/**
 * Public export manifest verification & CSV/JSON integrity checks
 * implementing docs/technical/api.md#case-exports (C13, C40).
 */

import { sha256Hex } from './crypto';
import type { CaseExport, ExportManifest } from './types';

export const EXPECTED_CSV_HEADER =
  'schema_version,generated_at,public_id,publication_version,summary,source_system,dataset,source_key,source_version,stage,responsible_organization,processing_state,disposition,verification_state,overdue';

export interface ExportVerificationResult {
  valid: boolean;
  reason?: string;
  computedSha256: string;
  rowCount: number;
}

/**
 * Counts logical CSV rows excluding the header, handling double-quoted fields containing newlines.
 */
export function countCsvDataRows(csvText: string): { header: string; rowCount: number } {
  const normalized = csvText.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const rows: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < normalized.length; i += 1) {
    const ch = normalized[i];
    if (ch === '"') {
      if (inQuotes && normalized[i + 1] === '"') {
        current += '""';
        i += 1;
      } else {
        inQuotes = !inQuotes;
        current += ch;
      }
    } else if (ch === '\n' && !inQuotes) {
      rows.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.length > 0) {
    rows.push(current);
  }

  const nonEmpty = rows.filter((line, idx) => idx === 0 || line.length > 0);
  if (nonEmpty.length === 0) return { header: '', rowCount: 0 };
  return { header: nonEmpty[0], rowCount: Math.max(0, nonEmpty.length - 1) };
}

/**
 * Verifies a downloaded export against the current ExportManifest:
 * - Dataset-Version header must match manifest.dataset_version
 * - Exact byte SHA-256 must match manifest.json_sha256 or manifest.csv_sha256
 * - Row count must match manifest.row_count
 * - CSV must match the exact 15-column header order from api.md
 */
export async function verifyCaseExport(params: {
  format: 'json' | 'csv';
  rawText: string;
  headerDatasetVersion?: string;
  manifest: ExportManifest;
}): Promise<ExportVerificationResult> {
  const { format, rawText, headerDatasetVersion, manifest } = params;
  const computedSha256 = await sha256Hex(rawText);

  if (!headerDatasetVersion || headerDatasetVersion !== manifest.dataset_version) {
    return {
      valid: false,
      reason: 'Dataset edition changed during download. Fetch the current manifest and try again.',
      computedSha256,
      rowCount: 0,
    };
  }

  const expectedSha = format === 'json' ? manifest.json_sha256 : manifest.csv_sha256;
  if (computedSha256 !== expectedSha) {
    return {
      valid: false,
      reason:
        'Export checksum did not match the manifest. Discard this file and reload the manifest.',
      computedSha256,
      rowCount: 0,
    };
  }

  if (format === 'json') {
    let parsed: CaseExport;
    try {
      parsed = JSON.parse(rawText) as CaseExport;
    } catch {
      return {
        valid: false,
        reason: 'Downloaded JSON export could not be parsed.',
        computedSha256,
        rowCount: 0,
      };
    }
    const count = Array.isArray(parsed.items) ? parsed.items.length : -1;
    if (count !== manifest.row_count) {
      return {
        valid: false,
        reason: 'JSON row count does not match the manifest.',
        computedSha256,
        rowCount: count,
      };
    }
    return { valid: true, computedSha256, rowCount: count };
  }

  const { header, rowCount } = countCsvDataRows(rawText);
  if (header !== EXPECTED_CSV_HEADER) {
    return {
      valid: false,
      reason: 'CSV header columns do not match schema version 1.0.',
      computedSha256,
      rowCount,
    };
  }
  if (rowCount !== manifest.row_count) {
    return {
      valid: false,
      reason: 'CSV row count does not match the manifest.',
      computedSha256,
      rowCount,
    };
  }
  return { valid: true, computedSha256, rowCount };
}
