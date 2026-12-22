import { CAT, CATEGORIES } from './categories';
import { addDays, dayShort, diffDays, fromISO, money, MONTH_FULL, toISO, today, WEEKDAY } from './format';
import { splitExpense } from './tripMath';
import type { CategoryId, CategoryLimit, Expense, Profile, TripBundle } from './types';

/** The current budget period, resetting on the chosen pay day. */
export function period(payday: Profile['payday'], ref = today()) {
  const day = payday === 'varies' ? 1 : Number(payday);
  let start = new Date(ref.getFullYear(), ref.getMonth(), day);
  if (start > ref) start = new Date(ref.getFullYear(), ref.getMonth() - 1, day);
  const next = new Date(start.getFullYear(), start.getMonth() + 1, day);
  const last = addDays(next, -1);
  const daysInPeriod = diffDays(next, start);
  const dayOfPeriod = diffDays(ref, start) + 1;
  // Design: 21 Dec of a 31-day month → "10 days left".
  const daysLeft = Math.max(1, diffDays(last, ref));
  // Name the period after the month it mostly covers.
  const mid = addDays(start, Math.floor(daysInPeriod / 2));
  return {
    start: toISO(start),
    end: toISO(last),
    daysInPeriod,
    dayOfPeriod,
    daysLeft,
    monthName: MONTH_FULL[mid.getMonth()],
  };
}

/** The period `back` periods before the one containing `ref` (0 = current). */
export function pastPeriod(payday: Profile['payday'], back: number, ref = today()) {
  let p = period(payday, ref);
  for (let i = 0; i < back; i++) p = period(payday, addDays(fromISO(p.start), -1));
  return p;
}

/**
 * Trip money that counts toward the personal budget.
 * Keep separate ON → only my share. OFF → every rupee I paid.
 * Trip spend is filed under Travel, dated by when it was added.
 */
export function tripSpend(trips: TripBundle[], myMember: Record<string, string>, keepSeparate: Record<string, boolean>, currency = 'INR'): Expense[] {
  const out: Expense[] = [];
  for (const b of trips) {
    const me = myMember[b.trip.id];
    // dollars can't be added to a budget in rupees
    if (!me || b.trip.currency !== currency) continue;
    const sep = keepSeparate[b.trip.id] ?? true;
    for (const e of b.expenses) {
      let amt = 0;
      if (sep) amt = splitExpense(e).find((l) => l.memberId === me)?.share ?? 0;
      else if (e.paidBy === me) amt = e.amount;
      if (amt > 0)
        out.push({ id: 'trip:' + e.id, amount: amt, category: 'travel', note: e.title, date: toISO(new Date(e.createdAt)), tripId: b.trip.id });
    }
  }
  return out;
}

export function limitsFor(profile: Profile, custom: CategoryLimit[]): Record<CategoryId, number> {
  const out = {} as Record<CategoryId, number>;
  for (const c of CATEGORIES) out[c.id] = Math.round((profile.monthlyBudget * c.limitShare) / 10) * 10;
  out.other = 0;
  for (const l of custom) out[l.category] = l.limit;
  return out;
}

export function inRange(e: Expense, start: string, end: string) {
  return e.date >= start && e.date <= end;
}

export function totalsByCat(list: Expense[]) {
  const t = {} as Record<CategoryId, number>;
  for (const e of list) t[e.category] = (t[e.category] ?? 0) + e.amount;
  return t;
}

export function budgetState(profile: Profile, all: Expense[], limits: Record<CategoryId, number>, ref = today()) {
  const p = period(profile.payday, ref);
  const list = all.filter((e) => inRange(e, p.start, p.end));
  const spent = list.reduce((a, e) => a + e.amount, 0);
  const budget = profile.monthlyBudget;
  const left = budget - spent;
  const perDay = left / p.daysLeft;
  const pace = (budget * p.dayOfPeriod) / p.daysInPeriod;
  const overPace = spent > pace;
  const byCat = totalsByCat(list);
  const over = CATEGORIES.filter((c) => limits[c.id] > 0 && (byCat[c.id] ?? 0) > limits[c.id]).map((c) => ({
    id: c.id,
    name: c.name,
    by: (byCat[c.id] ?? 0) - limits[c.id],
    limit: limits[c.id],
  }));
  return { period: p, list, spent, budget, left, perDay, pace, overPace, byCat, over };
}

export type BudgetState = ReturnType<typeof budgetState>;

/** Bittu's tips on Home, all computed from data. */
export function tips(s: BudgetState, limits: Record<CategoryId, number>, watched: CategoryId[]): string[] {
  const out: string[] = [];
  for (const o of s.over) out.push(`${o.name} is ${money(o.by)} over its limit!`);
  if (s.left > 0) out.push(`${money(s.perDay)} a day keeps you safe.`);
  else out.push(`You're ${money(-s.left)} past the budget. Easy does it.`);
  const watchList = (watched.length ? watched : (['food', 'groceries'] as CategoryId[])).filter((id) => limits[id] > 0);
  for (const id of watchList) {
    const left = limits[id] - (s.byCat[id] ?? 0);
    if (left > 0) out.push(`${CAT[id].name}: ${money(left)} left.`);
  }
  if (s.spent === 0) out.unshift('Nothing logged yet. Tap + to start!');
  out.push('Tap me for more tips.');
  return out;
}

export function last7(list: Expense[], t = today()) {
  return Array.from({ length: 7 }, (_, i) => {
    const d = addDays(t, i - 6);
    const iso = toISO(d);
    const v = list.filter((e) => e.date === iso).reduce((a, e) => a + e.amount, 0);
    return { iso, letter: WEEKDAY[d.getDay()][0], full: i === 6 ? 'Today' : dayShort(iso), v };
  });
}

export interface InsightCard {
  title: string;
  sub: string;
}

/** Insights for a period. All text derived from data. */
export function insights(list: Expense[], kind: 'week' | 'month', limits: Record<CategoryId, number>) {
  const total = list.reduce((a, e) => a + e.amount, 0);
  const byCat = totalsByCat(list);
  const cats = [...CATEGORIES, CAT.other].filter((c) => (byCat[c.id] ?? 0) > 0).sort((a, b) => byCat[b.id] - byCat[a.id]);
  const word = kind;
  if (!total) return { total, byCat, cats, card1: null as InsightCard | null, card2: null as InsightCard | null };
  const top = cats[0];
  const biggest = list.reduce((a, e) => (e.amount > a.amount ? e : a), list[0]);
  const card1: InsightCard = {
    title: `${top.name} ate ${Math.round((byCat[top.id] / total) * 100)}% of your ${word}.`,
    sub: `Biggest single spend: ${biggest.note || CAT[biggest.category].name}, ${money(biggest.amount)} on ${dayShort(biggest.date)}.`,
  };
  let card2: InsightCard | null = null;
  const over = CATEGORIES.filter((c) => limits[c.id] > 0 && (byCat[c.id] ?? 0) > limits[c.id]).sort(
    (a, b) => byCat[b.id] - limits[b.id] - (byCat[a.id] - limits[a.id]),
  );
  if (kind === 'month' && over.length) {
    const o = over[0];
    const n = list.filter((e) => e.category === o.id).length;
    card2 = {
      title: `${o.name} is ${money(byCat[o.id] - limits[o.id])} over its ${money(limits[o.id])} limit.`,
      sub: `${n} ${o.name.toLowerCase()} ${n === 1 ? 'entry' : 'entries'} so far. Trimming the next one or two would cover it.`,
    };
  } else {
    const wk = list.filter((e) => {
      const d = fromISO(e.date).getDay();
      return d === 0 || d === 6;
    });
    const wkTotal = wk.reduce((a, e) => a + e.amount, 0);
    if (wkTotal > 0) {
      const days: Record<string, number> = {};
      wk.forEach((e) => (days[e.date] = (days[e.date] ?? 0) + e.amount));
      const [bigDay, bigAmt] = Object.entries(days).sort((a, b) => b[1] - a[1])[0];
      const dName = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][fromISO(bigDay).getDay()];
      card2 = {
        title: `The weekend${kind === 'month' ? 's' : ''} took ${money(wkTotal)}.`,
        sub: `That's ${Math.round((wkTotal / total) * 100)}% of the ${word}${kind === 'week' ? ' in two days' : ''}. ${dName} ${fromISO(bigDay).getDate()} alone was ${money(bigAmt)}.`,
      };
    } else {
      card2 = { title: 'Weekends stayed quiet.', sub: `Nothing spent on a Saturday or Sunday this ${word}. Nice.` };
    }
  }
  return { total, byCat, cats, card1, card2 };
}
