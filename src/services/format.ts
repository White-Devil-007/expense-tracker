/**
 * Currency formatting (INR) and local-timezone date utilities.
 * All monetary amounts are stored as integer paise (1 INR = 100 paise)
 * to eliminate IEEE-754 floating-point drift.
 */

export function formatInr(
  paise: number,
  options?: { forceDecimals?: boolean; showSign?: boolean }
): string {
  const isNegative = paise < 0;
  const absPaise = Math.abs(Math.round(paise));
  const rupees = absPaise / 100;
  const hasFractional = absPaise % 100 !== 0;
  const decimals = options?.forceDecimals || hasFractional ? 2 : 0;

  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(rupees);

  const prefix = isNegative ? '-' : options?.showSign && paise > 0 ? '+' : '';
  return `${prefix}₹${formatted}`;
}

export function parseRupeesToPaise(raw: string): number | null {
  const cleaned = raw.replace(/[₹,\s]/g, '').trim();
  if (!cleaned || !/^\d+(\.\d{1,2})?$/.test(cleaned)) {
    return null;
  }
  const value = Number(cleaned);
  if (!Number.isFinite(value) || value <= 0) {
    return null;
  }
  const paise = Math.round(value * 100);
  return paise > 0 ? paise : null;
}

export function paiseToInputString(paise: number): string {
  const rupees = Math.abs(Math.round(paise)) / 100;
  return paise % 100 === 0 ? String(rupees) : rupees.toFixed(2);
}

export function getTodayRangeMs(now: Date = new Date()): {
  startMs: number;
  endMs: number;
} {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
  return { startMs: start.getTime(), endMs: end.getTime() };
}

export interface WeekWindow {
  startMs: number;
  endMs: number;
  daysElapsed: number;
  daysRemaining: number;
}

/**
 * Returns the Monday–Sunday local calendar week window containing `now`.
 */
export function getWeekWindow(now: Date = new Date()): WeekWindow {
  const jsDay = now.getDay(); // 0 = Sun, 1 = Mon, ..., 6 = Sat
  const daysSinceMonday = (jsDay + 6) % 7;

  const start = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - daysSinceMonday,
    0,
    0,
    0,
    0
  );
  const end = new Date(
    start.getFullYear(),
    start.getMonth(),
    start.getDate() + 7,
    0,
    0,
    0,
    0
  );

  const daysElapsed = daysSinceMonday + 1;
  const daysRemaining = Math.max(1, 7 - daysSinceMonday);

  return {
    startMs: start.getTime(),
    endMs: end.getTime(),
    daysElapsed,
    daysRemaining,
  };
}

export function getCurrentYearMonth(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export interface MonthWindow {
  yearMonth: string;
  startMs: number;
  endMs: number;
  daysInMonth: number;
  daysElapsed: number;
  daysRemaining: number;
  isCurrentMonth: boolean;
}

export function getMonthWindow(yearMonth?: string, now: Date = new Date()): MonthWindow {
  const targetYm = yearMonth ?? getCurrentYearMonth(now);
  const [yStr, mStr] = targetYm.split('-');
  const year = Number(yStr);
  const monthIndex = Number(mStr) - 1;

  const start = new Date(year, monthIndex, 1, 0, 0, 0, 0);
  const end = new Date(year, monthIndex + 1, 1, 0, 0, 0, 0);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

  const currentYm = getCurrentYearMonth(now);
  const isCurrentMonth = targetYm === currentYm;

  let daysElapsed = daysInMonth;
  let daysRemaining = 0;

  if (isCurrentMonth) {
    daysElapsed = now.getDate();
    daysRemaining = Math.max(1, daysInMonth - daysElapsed + 1);
  } else if (targetYm > currentYm) {
    daysElapsed = 0;
    daysRemaining = daysInMonth;
  }

  return {
    yearMonth: targetYm,
    startMs: start.getTime(),
    endMs: end.getTime(),
    daysInMonth,
    daysElapsed,
    daysRemaining,
    isCurrentMonth,
  };
}

export function shiftYearMonth(yearMonth: string, deltaMonths: number): string {
  const [yStr, mStr] = yearMonth.split('-');
  const date = new Date(Number(yStr), Number(mStr) - 1 + deltaMonths, 1);
  return getCurrentYearMonth(date);
}

export function formatYearMonthLabel(yearMonth: string): string {
  const [yStr, mStr] = yearMonth.split('-');
  const date = new Date(Number(yStr), Number(mStr) - 1, 1);
  return date.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}

export function formatTimeShort(ms: number): string {
  return new Date(ms).toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export function isSameLocalDay(aMs: number, bMs: number): boolean {
  const a = new Date(aMs);
  const b = new Date(bMs);
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function buildTimestampForLocalDay(
  year: number,
  monthIndex: number,
  day: number,
  referenceMs?: number
): number {
  const ref = referenceMs ? new Date(referenceMs) : new Date();
  return new Date(
    year,
    monthIndex,
    day,
    ref.getHours(),
    ref.getMinutes(),
    ref.getSeconds(),
    ref.getMilliseconds()
  ).getTime();
}

export function formatShortDateChip(ms: number, now: Date = new Date()): string {
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const yesterdayStart = todayStart - 24 * 60 * 60 * 1000;
  const target = new Date(ms);
  const targetDayStart = new Date(
    target.getFullYear(),
    target.getMonth(),
    target.getDate()
  ).getTime();

  if (targetDayStart === todayStart) return 'Today';
  if (targetDayStart === yesterdayStart) return 'Yesterday';
  return target.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
  });
}

export function formatDateGroupLabel(ms: number, now: Date = new Date()): string {
  const target = new Date(ms);
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const yesterdayStart = todayStart - 24 * 60 * 60 * 1000;
  const targetDayStart = new Date(
    target.getFullYear(),
    target.getMonth(),
    target.getDate()
  ).getTime();

  if (targetDayStart === todayStart) return 'Today';
  if (targetDayStart === yesterdayStart) return 'Yesterday';

  return target.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}
