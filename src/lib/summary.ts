import { budgetState, last7, limitsFor, tripSpend } from './budget';
import { CAT, CATEGORIES } from './categories';
import { today } from './format';
import { tripSummary } from './tripMath';
import type { Bill, CategoryId, CategoryLimit, Expense, Profile, TripBundle } from './types';

/**
 * The one place totals, limits, pace, balances and bills are worked out.
 * Screens and widgets both read from here, so they can never disagree.
 */
export interface SummaryInput {
  profile?: Profile;
  expenses: Expense[];
  limits: CategoryLimit[];
  bills: Bill[];
  trips: Record<string, TripBundle>;
  myMember: Record<string, string>;
  keepSeparate: Record<string, boolean>;
  activeTripId?: string;
}

const FALLBACK: Profile = {
  name: 'friend',
  avatarColor: '#FFD43B',
  monthlyBudget: 18000,
  payday: '1',
  watchedCategories: [],
  currency: 'INR',
};

export interface CategoryRow {
  id: CategoryId;
  name: string;
  spent: number;
  /** 0 = no limit set */
  limit: number;
  /** limit − spent; negative when over */
  left: number;
  over: boolean;
  /** 0–100, capped */
  pct: number;
}

export type PaceState = 'over' | 'close' | 'ok';

/** Personal expenses plus the trip money that counts, newest first. */
export function countedExpenses(i: Pick<SummaryInput, 'expenses' | 'trips' | 'myMember' | 'keepSeparate'>): Expense[] {
  return [...i.expenses, ...tripSpend(Object.values(i.trips), i.myMember, i.keepSeparate)].sort((a, b) =>
    a.date < b.date ? 1 : a.date > b.date ? -1 : 0,
  );
}

export function categoryRow(id: CategoryId, spent: number, limit: number): CategoryRow {
  return {
    id,
    name: CAT[id].name,
    spent,
    limit,
    left: limit - spent,
    over: limit > 0 && spent > limit,
    pct: limit > 0 ? Math.min(100, Math.round((spent / limit) * 100)) : 0,
  };
}

/** Over-limit categories first, then the highest spend. */
export function rankCategories(rows: CategoryRow[], n = 4): CategoryRow[] {
  return [...rows].sort((a, b) => Number(b.over) - Number(a.over) || b.spent - a.spent).slice(0, n);
}

/** Past the month's pace or the daily allowance → over. Within 10% of either → close. */
export function paceState(s: { spent: number; pace: number; perDay: number }, todaySpent: number): PaceState {
  if (s.perDay <= 0 || s.spent > s.pace || todaySpent > s.perDay) return 'over';
  if (s.spent > s.pace * 0.9 || todaySpent > s.perDay * 0.9) return 'close';
  return 'ok';
}

export function budgetSummary(i: SummaryInput, ref = today()) {
  const profile = i.profile ?? FALLBACK;
  const all = countedExpenses(i);
  const limits = limitsFor(profile, i.limits);
  const state = budgetState(profile, all, limits, ref);
  const cats = [...CATEGORIES.map((c) => c.id), 'other' as CategoryId].map((id) => categoryRow(id, state.byCat[id] ?? 0, limits[id] ?? 0));
  const week = last7(all, ref);
  const weekTotal = week.reduce((a, d) => a + d.v, 0);
  const todaySpent = week[6].v;
  return {
    profile,
    all,
    limits,
    state,
    cats,
    topCats: rankCategories(cats),
    week,
    weekTotal,
    weekAverage: Math.round(weekTotal / 7),
    todaySpent,
    pace: paceState(state, todaySpent),
  };
}

/** Balances for the active trip, using the same settle-up plan as the Trip screen. */
export function activeTripSummary(i: Pick<SummaryInput, 'trips' | 'myMember' | 'activeTripId'>) {
  const bundle = i.activeTripId ? i.trips[i.activeTripId] : undefined;
  if (!bundle || bundle.left) return undefined;
  const me = i.myMember[bundle.trip.id];
  const sum = tripSummary(bundle, me);
  const owedToMe = sum.plan.filter((p) => p.to === me);
  const iOwe = sum.plan.filter((p) => p.from === me);
  const total = (l: typeof owedToMe) => l.reduce((a, p) => a + p.amount, 0);
  return { bundle, me, sum, owedToMe, iOwe, owedTotal: total(owedToMe), oweTotal: total(iOwe) };
}
