// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  formatIndonesianDate,
  formatWibDateTime,
  getWibDaysRemaining,
  getWibTodayStartMs,
} from '../dateFormat';

describe('dateFormat utilities', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('formats YYYY-MM-DD expiry dates into Indonesian long format and handles fallbacks', () => {
    expect(formatIndonesianDate('2027-08-30')).toBe('30 Agustus 2027');
    expect(formatIndonesianDate('')).toBe('-');
    expect(formatIndonesianDate(null)).toBe('-');
    expect(formatIndonesianDate('  bukan-tanggal  ')).toBe('bukan-tanggal');
  });

  it('formats ISO timestamps in WIB (Asia/Jakarta) with WIB suffix', () => {
    const formatted = formatWibDateTime('2026-12-06T13:06:00Z');
    expect(formatted).toContain('6 Des 2026');
    expect(formatted).toMatch(/20[.:]06 WIB$/);
    expect(formatWibDateTime('')).toBe('-');
    expect(formatWibDateTime('invalid-iso')).toBe('invalid-iso');
  });

  it('computes WIB calendar day boundaries across UTC midnight rollovers', () => {
    // 2026-12-06T17:30:00Z is 2026-12-07 00:30 WIB (+07:00)
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-06T17:30:00.000Z'));

    const todayWibStart = getWibTodayStartMs();
    expect(new Date(todayWibStart).toISOString()).toBe('2026-12-06T17:00:00.000Z');
    expect(getWibDaysRemaining('2026-12-07', todayWibStart)).toBe(0);
    expect(getWibDaysRemaining('2026-12-08', todayWibStart)).toBe(1);
    expect(getWibDaysRemaining('2026-12-06', todayWibStart)).toBe(-1);
    expect(getWibDaysRemaining(null, todayWibStart)).toBeNull();
    expect(getWibDaysRemaining('invalid', todayWibStart)).toBeNull();
  });
});
