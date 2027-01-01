/**
 * Timezone utilities (N07, C24):
 * - Store timestamps in UTC / ISO-8601 with explicit offset.
 * - Display Philippine Standard Time (Asia/Manila, UTC+08:00), verified across midnight.
 */

const PHT_OFFSET_MS = 8 * 60 * 60 * 1000;
const MONTH_NAMES_EN = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
const MONTH_NAMES_FIL = [
  'Ene',
  'Peb',
  'Mar',
  'Abr',
  'May',
  'Hun',
  'Hul',
  'Ago',
  'Set',
  'Okt',
  'Nob',
  'Dis',
];

/**
 * Formats an ISO timestamp in Philippine Standard Time (UTC+08:00) deterministically
 * regardless of the device or test runner's system timezone.
 */
export function formatPhilippineTime(iso: string, lang: 'en' | 'fil' = 'en'): string {
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return iso;
  const pht = new Date(parsed + PHT_OFFSET_MS);
  const year = pht.getUTCFullYear();
  const month = (lang === 'fil' ? MONTH_NAMES_FIL : MONTH_NAMES_EN)[pht.getUTCMonth()];
  const day = String(pht.getUTCDate()).padStart(2, '0');
  const hours = String(pht.getUTCHours()).padStart(2, '0');
  const minutes = String(pht.getUTCMinutes()).padStart(2, '0');
  return `${day} ${month} ${year}, ${hours}:${minutes} PHT`;
}

/**
 * Builds an ISO-8601 timestamp with explicit Philippine offset (+08:00) from date and time fields.
 * Returns null if both are empty, or throws if only one is supplied.
 */
export function buildObservedAtIso(
  dateStr: string,
  timeStr: string,
): {
  value?: string;
  error?: boolean;
} {
  const d = dateStr.trim();
  const t = timeStr.trim();
  if (!d && !t) return {};
  if (!d || !t) return { error: true };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || !/^\d{2}:\d{2}(:\d{2})?$/.test(t)) {
    return { error: true };
  }
  const timeWithSeconds = t.length === 5 ? `${t}:00` : t;
  const candidate = `${d}T${timeWithSeconds}+08:00`;
  if (Number.isNaN(Date.parse(candidate))) {
    return { error: true };
  }
  return { value: candidate };
}
