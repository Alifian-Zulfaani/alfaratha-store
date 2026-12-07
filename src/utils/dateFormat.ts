const WIB_TIMEZONE = 'Asia/Jakarta';
const WIB_OFFSET_MS = 7 * 3_600_000;
const YMD_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const INDONESIAN_LONG_DATE_FMT = new Intl.DateTimeFormat('id-ID', {
  timeZone: WIB_TIMEZONE,
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

const WIB_DATETIME_FMT = new Intl.DateTimeFormat('id-ID', {
  timeZone: WIB_TIMEZONE,
  dateStyle: 'medium',
  timeStyle: 'short',
});

const WIB_BANNER_DATE_FMT = new Intl.DateTimeFormat('id-ID', {
  timeZone: WIB_TIMEZONE,
  weekday: 'long',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

/**
 * Returns UTC epoch milliseconds representing 00:00:00 WIB (UTC+7) today.
 */
export function getWibTodayStartMs(): number {
  const shifted = new Date(Date.now() + WIB_OFFSET_MS);
  return (
    Date.UTC(
      shifted.getUTCFullYear(),
      shifted.getUTCMonth(),
      shifted.getUTCDate(),
      0,
      0,
      0,
      0
    ) - WIB_OFFSET_MS
  );
}

/**
 * Computes remaining whole calendar days until a `YYYY-MM-DD` expiry date in WIB.
 */
export function getWibDaysRemaining(
  ymd?: string | null,
  todayMidnightMs: number = getWibTodayStartMs()
): number | null {
  const clean = (ymd || '').trim();
  if (!clean) return null;
  const iso = YMD_PATTERN.test(clean) ? `${clean}T00:00:00+07:00` : clean;
  const expMs = new Date(iso).getTime();
  if (Number.isNaN(expMs)) return null;
  return Math.ceil((expMs - todayMidnightMs) / 86_400_000);
}

/**
 * Formats a `YYYY-MM-DD` date string into Indonesian long format, e.g. `30 Agustus 2027`.
 */
export function formatIndonesianDate(ymd?: string | null): string {
  const clean = (ymd || '').trim();
  if (!clean) return '-';
  const parsed = YMD_PATTERN.test(clean)
    ? new Date(`${clean}T00:00:00+07:00`)
    : new Date(clean);
  if (Number.isNaN(parsed.getTime())) {
    return clean;
  }
  return INDONESIAN_LONG_DATE_FMT.format(parsed);
}

/**
 * Formats an ISO timestamp consistently in WIB (`Asia/Jakarta`), e.g. `6 Des 2026, 20.06 WIB`.
 */
export function formatWibDateTime(iso?: string | null): string {
  const clean = (iso || '').trim();
  if (!clean) return '-';
  const parsed = new Date(clean);
  if (Number.isNaN(parsed.getTime())) {
    return clean;
  }
  return `${WIB_DATETIME_FMT.format(parsed)} WIB`;
}

/**
 * Formats the current WIB calendar date for workspace header display.
 */
export function formatWibTodayBanner(): string {
  return WIB_BANNER_DATE_FMT.format(new Date());
}
