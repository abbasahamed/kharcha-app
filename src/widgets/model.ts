import { CAT, MAIN_CATS } from '../lib/categories';
import { dayMonth, diffDays, fromISO, money, today, toISO } from '../lib/format';
import { activeTripSummary, budgetSummary, type SummaryInput } from '../lib/summary';
import type { Bill, WidgetState } from '../lib/types';
import { C } from '../theme';

/** What each widget shows. Pure, so the numbers can be tested without a phone. */
export interface WidgetInput extends SummaryInput {
  widget: WidgetState;
  hideAmounts: boolean;
}

export const HIDDEN = '₹•••';
export const SMALL_VIEWS = ['today', 'week', 'month'] as const;
export const BUDGET_VIEWS = ['month', 'food', 'groceries', 'travel'] as const;
export const QUICK_AMOUNTS = [100, 200, 500];

const masker = (i: WidgetInput) => (n: number, currency?: string) => (i.hideAmounts ? HIDDEN : money(n, currency));

export const nextView = <T,>(views: readonly T[], now: T): T => views[(views.indexOf(now) + 1) % views.length];

/** W1a. Colour and mood follow pace, whichever view is showing. */
export function todayModel(i: WidgetInput, ref = today()) {
  const s = budgetSummary(i, ref);
  const m = masker(i);
  const { state } = s;
  const look = {
    over: { bg: C.apricot, mood: 'worried' },
    close: { bg: C.sunflower, mood: 'neutral' },
    ok: { bg: C.mint, mood: 'happy' },
  } as const;
  const days = `${state.period.daysLeft} ${state.period.daysLeft === 1 ? 'day' : 'days'}`;
  const gap = Math.round(state.perDay) - s.todaySpent;
  const view = i.widget.smallView;
  const text =
    view === 'today'
      ? {
          label: 'Today',
          amount: m(s.todaySpent),
          sub: state.perDay <= 0 ? 'Budget is used up' : gap < 0 ? `${m(-gap)} over your ${m(state.perDay)}/day` : `${m(gap)} left of your ${m(state.perDay)}/day`,
        }
      : view === 'week'
        ? { label: 'Last 7 days', amount: m(s.weekTotal), sub: `${m(s.weekAverage)} a day on average` }
        : { label: state.period.monthName, amount: m(state.spent), sub: `${m(state.left)} ${state.left < 0 ? 'over' : 'left'} · ${days}` };
  return { ...text, ...look[s.pace], index: SMALL_VIEWS.indexOf(view) };
}

/** W1b */
export function budgetModel(i: WidgetInput, ref = today()) {
  const s = budgetSummary(i, ref);
  const m = masker(i);
  const view = i.widget.budgetView;
  const cat = view === 'month' ? undefined : s.cats.find((c) => c.id === view);
  const spent = cat ? cat.spent : s.state.spent;
  const cap = cat ? cat.limit : s.state.budget;
  const title = cat ? cat.name : s.state.period.monthName;
  if (cap <= 0) return { title, amount: m(spent), word: 'spent', over: false, pct: 0, ring: C.ink as string };
  const left = cap - spent;
  const ring: Partial<Record<typeof view, string>> = { groceries: C.green, travel: '#3D8BE0' };
  return {
    title,
    amount: m(left),
    word: left < 0 ? 'over' : 'left',
    over: left < 0,
    pct: Math.min(100, Math.round((spent / cap) * 100)),
    ring: left < 0 ? C.tomato : (ring[view] ?? C.ink),
  };
}

/** W2 */
export function quickModel(i: WidgetInput, ref = today()) {
  const m = masker(i);
  const { quickCategory, quickAmount, lastQuickAddExpenseId } = i.widget;
  const last = i.expenses.find((e) => e.id === lastQuickAddExpenseId && e.date === toISO(ref));
  return {
    today: m(budgetSummary(i, ref).todaySpent),
    category: quickCategory,
    categoryName: CAT[quickCategory].name,
    cats: MAIN_CATS,
    amount: quickAmount,
    amountText: money(quickAmount),
    logged: last && { id: last.id, text: `${m(last.amount)} · ${CAT[last.category].name}` },
  };
}

/** W4 */
export function weekModel(i: WidgetInput, ref = today()) {
  const s = budgetSummary(i, ref);
  const m = masker(i);
  const max = Math.max(1, ...s.week.map((d) => d.v));
  const day = s.week.find((d) => d.iso === i.widget.selectedDay) ?? s.week[6];
  const list = s.all.filter((e) => e.date === day.iso).sort((a, b) => b.amount - a.amount);
  return {
    total: m(s.weekTotal),
    average: `${m(s.weekAverage)} a day`,
    bars: s.week.map((d) => ({ iso: d.iso, letter: d.letter, label: `${d.full}, ${m(d.v)}`, share: d.v / max, empty: d.v === 0, on: d.iso === day.iso })),
    dayName: day.full,
    dayAmount: m(day.v),
    rows: list.slice(0, 2).map((e) => ({ id: e.id, name: e.note || CAT[e.category].name, color: CAT[e.category].tile, amount: '−' + m(e.amount) })),
    more: Math.max(0, list.length - 2),
  };
}

export interface TripRow {
  key: string;
  name: string;
  color: string;
  amount: string;
  paid: boolean;
  /** Settled rows carry the settlement to undo; open rows carry the transfer to record. */
  settlementId?: string;
  from: string;
  to: string;
  value: number;
}

/** W5. Uses the Trip screen's settle-up plan; rows settled from the widget today stay visible so they can be undone. */
export function tripModel(i: WidgetInput, ref = today()) {
  const t = activeTripSummary(i);
  if (!t) return undefined;
  const m = masker(i);
  const { bundle, me } = t;
  const mine = i.widget.settled;
  const ids = mine && mine.day === toISO(ref) && mine.tripId === bundle.trip.id ? mine.ids : [];
  const undoable = bundle.settlements.filter((s) => ids.includes(s.id));
  const owing = t.iOwe.length > 0 || (t.owedToMe.length === 0 && undoable.some((s) => s.from === me));
  const row = (from: string, to: string, value: number, settlementId?: string): TripRow => {
    const other = bundle.members.find((x) => x.id === (owing ? to : from));
    return {
      key: settlementId ?? from + to,
      name: other?.displayName ?? '',
      color: other?.color ?? C.white,
      amount: m(value, bundle.trip.currency),
      paid: !!settlementId,
      settlementId,
      from,
      to,
      value,
    };
  };
  const open = (owing ? t.iOwe : t.owedToMe).map((p) => row(p.from, p.to, p.amount));
  const done = undoable.filter((s) => (owing ? s.from === me : s.to === me)).map((s) => row(s.from, s.to, s.amount, s.id));
  return {
    name: bundle.trip.name,
    owing,
    total: m(owing ? t.oweTotal : t.owedTotal, bundle.trip.currency),
    // Open rows get the space first; biggest amount first so rows don't jump when one is ticked.
    rows: [...open, ...done].slice(0, 3).sort((a, b) => b.value - a.value),
    more: Math.max(0, open.length - 3),
    square: open.length === 0,
    canUndo: undoable.length > 0,
  };
}

function when(b: Bill, ref: Date) {
  const n = diffDays(fromISO(b.dueDate), ref);
  return n < 0 ? 'late' : n === 0 ? 'today' : `in ${n}d`;
}

/** W6. Bills ticked today keep their place until tomorrow, so a tick can be undone. */
export function billsModel(i: WidgetInput, ref = today()) {
  const m = masker(i);
  const iso = toISO(ref);
  const shown = i.bills.filter((b) => !b.paidAt || b.paidAt === iso).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const next = shown.slice(0, 3);
  const unpaid = next.filter((b) => !b.paidAt);
  const later = i.bills.filter((b) => !b.paidAt).sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];
  return {
    head: unpaid.length ? `${unpaid.length} ${unpaid.length === 1 ? 'bill' : 'bills'} due soon` : 'Bills',
    total: m(unpaid.reduce((a, b) => a + b.amount, 0)),
    rows: next.map((b) => ({ id: b.id, name: b.name, color: b.color, paid: !!b.paidAt, when: b.paidAt ? 'paid' : when(b, ref), amount: m(b.amount) })),
    allPaid: unpaid.length === 0,
    allPaidText: !i.bills.length ? 'No bills added yet.' : later ? `All paid till ${dayMonth(later.dueDate)}.` : 'All paid.',
    undoIds: next.filter((b) => b.paidAt).map((b) => b.id),
  };
}

