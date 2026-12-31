import type { Language } from '../types';
import { toLocalDigits } from '../i18n';

export const BD_TIMEZONE = 'Asia/Dhaka';
const BD_OFFSET_MS = 6 * 60 * 60 * 1000; // Bangladesh is permanently UTC+6 (no DST)
export const SHIFT_OPEN_HOUR_BD = 6; // 6:00 AM Bangladesh Time
export const SHIFT_CLOSE_HOUR_BD = 24; // 12:00 AM (Midnight) Bangladesh Time

export interface BdDateTimeParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  dateKey: string; // YYYY-MM-DD in Asia/Dhaka (UTC+6)
}

function toSafeDate(input: Date | string = new Date()): Date {
  const d = typeof input === 'string' ? new Date(input) : input;
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

/**
 * Pure UTC+6 arithmetic — completely immune to browser Intl.DateTimeFormat
 * locale/hour12/hourCycle quirks across Android, iOS, and Desktop browsers.
 */
export function getBdParts(input: Date | string = new Date()): BdDateTimeParts {
  const date = toSafeDate(input);
  const bd = new Date(date.getTime() + BD_OFFSET_MS);

  const year = bd.getUTCFullYear();
  const month = bd.getUTCMonth() + 1;
  const day = bd.getUTCDate();
  const hour = bd.getUTCHours(); // Guaranteed 0..23
  const minute = bd.getUTCMinutes();
  const second = bd.getUTCSeconds();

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
 * Returns true if Bangladesh time (UTC+6) is within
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
            : hour >= 5
              ? 'সকাল'
              : 'রাত'
      : hour >= 12
        ? 'PM'
        : 'AM';
  return lang === 'bn'
    ? `${suffix} ${toLocalDigits(`${h12}:${mm}`, 'bn')}`
    : `${h12}:${mm} ${suffix}`;
}
