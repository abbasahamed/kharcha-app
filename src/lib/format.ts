/** Indian digit grouping without relying on Intl (12,34,567). */
export function groupIN(n: number): string {
  const neg = n < 0;
  const s = Math.round(Math.abs(n)).toString();
  let out: string;
  if (s.length <= 3) out = s;
  else {
    const last3 = s.slice(-3);
    let rest = s.slice(0, -3);
    const parts: string[] = [];
    while (rest.length > 2) {
      parts.unshift(rest.slice(-2));
      rest = rest.slice(0, -2);
    }
    if (rest) parts.unshift(rest);
    out = parts.join(',') + ',' + last3;
  }
  return (neg ? '-' : '') + out;
}

export const CURRENCY_SYMBOL: Record<string, string> = { INR: '₹', USD: '$', EUR: '€', THB: '฿' };
const CURRENCY_WORD: Record<string, [string, string]> = {
  INR: ['rupee', 'rupees'],
  USD: ['dollar', 'dollars'],
  EUR: ['euro', 'euros'],
  THB: ['baht', 'baht'],
};

export function money(n: number, currency = 'INR'): string {
  const sym = CURRENCY_SYMBOL[currency] ?? '';
  const v = Math.round(Math.abs(n));
  return sym + (currency === 'INR' ? groupIN(v) : v.toLocaleString('en-US'));
}

/** Screen-reader friendly amount, e.g. "12696 rupees" (TalkBack reads numbers in full). */
export function moneyA11y(n: number, currency = 'INR'): string {
  const v = Math.round(Math.abs(n));
  const [one, many] = CURRENCY_WORD[currency] ?? ['', ''];
  return `${v} ${v === 1 ? one : many}`;
}

// ---------- dates (local, ISO yyyy-mm-dd) ----------
const pad = (n: number) => (n < 10 ? '0' + n : '' + n);
export const toISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromISO = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
/** Development only: EXPO_PUBLIC_TODAY=2026-12-21 pins the clock so screens match the design's sample data. */
export const today = () => {
  const pinned = process.env.EXPO_PUBLIC_TODAY;
  if (pinned) return fromISO(pinned);
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
};
export const todayISO = () => toISO(today());
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const diffDays = (a: Date, b: Date) => Math.round((a.getTime() - b.getTime()) / 86400000);

const inMonth = (y: number, m: number, day: number) => new Date(y, m, Math.min(day, new Date(y, m + 1, 0).getDate()));
/** The next date after `iso`. `day` keeps the 31st through shorter months. */
export function nextDate(iso: string, every: 'week' | 'month' | 'quarter' | 'year', day = fromISO(iso).getDate()): string {
  const d = fromISO(iso);
  if (every === 'week') return toISO(addDays(d, 7));
  return toISO(inMonth(d.getFullYear(), d.getMonth() + { month: 1, quarter: 3, year: 12 }[every], day));
}

export const WEEKDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const WEEKDAY_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const MONTH_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "Today" / "Yesterday" / "Sat 19" */
export function relDay(iso: string): string {
  const d = fromISO(iso);
  const n = diffDays(today(), d);
  if (n === 0) return 'Today';
  if (n === 1) return 'Yesterday';
  return `${WEEKDAY[d.getDay()]} ${d.getDate()}`;
}
export const dayShort = (iso: string) => {
  const d = fromISO(iso);
  return `${WEEKDAY[d.getDay()]} ${d.getDate()}`;
};
export const dayMonth = (iso: string) => {
  const d = fromISO(iso);
  return `${d.getDate()} ${MONTH[d.getMonth()]}`;
};
export const dayLong = (iso: string) => {
  const d = fromISO(iso);
  return `${WEEKDAY[d.getDay()]} ${d.getDate()} ${MONTH[d.getMonth()]}`;
};
/** "18 – 22 Dec" or "28 Dec – 2 Jan" */
export function dateRange(a?: string, b?: string): string {
  if (!a && !b) return 'Dates not set';
  if (!a || !b) return dayMonth((a || b)!);
  const da = fromISO(a);
  const db = fromISO(b);
  if (da.getMonth() === db.getMonth() && da.getFullYear() === db.getFullYear())
    return `${da.getDate()} – ${db.getDate()} ${MONTH[db.getMonth()]}`;
  return `${dayMonth(a)} – ${dayMonth(b)}`;
}

export function ageFrom(dobISO: string): number {
  const d = fromISO(dobISO);
  const t = today();
  let age = t.getFullYear() - d.getFullYear();
  if (t.getMonth() < d.getMonth() || (t.getMonth() === d.getMonth() && t.getDate() < d.getDate())) age--;
  return age;
}

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

/** Typed amount: digits and one decimal point, at most 2 decimals. */
export function cleanAmount(t: string, digits = 7): string {
  const [i, ...d] = t.replace(/[^0-9.]/g, '').split('.');
  return i.replace(/^0+(?=\d)/, '').slice(0, digits) + (d.length ? '.' + d.join('').slice(0, 2) : '');
}
export const toAmount = (t: string) => Math.round((parseFloat(t) || 0) * 100) / 100;
