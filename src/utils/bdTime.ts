import type { Language } from '../types';
import { toLocalDigits } from '../i18n';

export const BD_TIMEZONE = 'Asia/Dhaka';
export const SHIFT_OPEN_HOUR_BD = 6; // 6:00 AM Bangladesh Time
export const SHIFT_CLOSE_HOUR_BD = 24; // 12:00 AM (Midnight) Bangladesh Time

export interface BdDateTimeParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  dateKey: string; // YYYY-MM-DD in Asia/Dhaka
}

export function getBdParts(input: Date | string = new Date()): BdDateTimeParts {
  const date = typeof input === 'string' ? new Date(input) : input;
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: BD_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((p) => p.type === type)?.value ?? 0);

  const year = read('year');
  const month = read('month');
  const day = read('day');
  let hour = read('hour');
  if (hour === 24) hour = 0;
  const minute = read('minute');
  const second = read('second');

  const dateKey = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  return { year, month, day, hour, minute, second, dateKey };
}

export function getBdTodayKey(): string {
  return getBdParts(new Date()).dateKey;
}

export function getBdDateKeyFromIso(iso: string): string {
  return getBdParts(iso).dateKey;
}

/**
 * Returns true if current Bangladesh time (Asia/Dhaka) is within
 * 6:00 AM – 11:59:59 PM (i.e. 6:00 AM to 12:00 AM midnight).
 */
export function isWithinBdShiftWindow(input: Date | string = new Date()): boolean {
  const { hour } = getBdParts(input);
  return hour >= SHIFT_OPEN_HOUR_BD && hour < SHIFT_CLOSE_HOUR_BD;
}

export function formatBdTime(input: Date | string, lang: Language): string {
  const { hour, minute } = getBdParts(input);
  const h12 = hour % 12 || 12;
  const mm = String(minute).padStart(2, '0');
  const suffix =
    lang === 'bn'
      ? hour >= 18
        ? 'রাত'
        : hour >= 15
          ? 'বিকাল'
          : hour >= 12
            ? 'দুপুর'
            : 'সকাল'
      : hour >= 12
        ? 'PM'
        : 'AM';
  return lang === 'bn'
    ? `${suffix} ${toLocalDigits(`${h12}:${mm}`, 'bn')}`
    : `${h12}:${mm} ${suffix}`;
}
