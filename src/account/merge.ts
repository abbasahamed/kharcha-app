import type { Bill, BillEvery, CategoryId, CategoryLimit, Deleted, Expense, Goal, Income, Lists, Payday, Profile, Repeat } from '../lib/types';

/** Pure sync rules: what to send, what to keep. No network, so they can be tested. */
export type ListTable = keyof Lists;
export type Table = 'profiles' | ListTable;
export const LISTS: ListTable[] = ['expenses', 'category_limits', 'bills', 'repeats', 'incomes', 'goals'];
export const TABLES: Table[] = ['profiles', ...LISTS];

/** The personal data an account backs up. */
export interface Personal {
  profile?: Profile;
  expenses: Expense[];
  limits: CategoryLimit[];
  bills: Bill[];
  repeats: Repeat[];
  incomes: Income[];
  goals: Goal[];
  deleted: Deleted;
}
export type Row = { id: string; updated_at: string; deleted_at: string | null; synced_at?: string } & Record<string, unknown>;
export type Rows = Record<Table, Row[]>;
/** `table/id` -> the updatedAt that the account already has. */
export type Sent = Record<string, string>;

export const emptyRows = () => Object.fromEntries(TABLES.map((t) => [t, []])) as unknown as Rows;
export const nothing = (): Personal => ({ expenses: [], limits: [], bills: [], repeats: [], incomes: [], goals: [], deleted: {} });
const EPOCH = '1970-01-01T00:00:00.000Z';
const time = (s?: string | null) => Date.parse(s ?? EPOCH) || 0;
const base = (id: string, updatedAt?: string, deletedAt?: string) => ({ id, updated_at: deletedAt ?? updatedAt ?? EPOCH, deleted_at: deletedAt ?? null });
const opt = <T,>(v: unknown) => (v ?? undefined) as T | undefined;

/** How each list is stored: its place in the app, its id, and the columns both ways. */
type Spec<T> = { key: Exclude<keyof Personal, 'profile' | 'deleted'>; id: (x: T) => string; to: (x: T) => Record<string, unknown>; from: (r: Row) => T };
export const SPEC: { [K in ListTable]: Spec<Lists[K]> } = {
  expenses: {
    key: 'expenses',
    id: (e) => e.id,
    to: (e) => ({ amount: e.amount, category: e.category, note: e.note ?? null, date: e.date, trip_id: e.tripId ?? null }),
    from: (r) => ({ id: r.id, amount: Number(r.amount), category: r.category as CategoryId, note: opt(r.note), date: r.date as string, tripId: opt(r.trip_id), updatedAt: r.updated_at }),
  },
  category_limits: {
    key: 'limits',
    id: (l) => l.category,
    to: (l) => ({ amount: l.limit }),
    from: (r) => ({ category: r.id as CategoryId, limit: Number(r.amount), updatedAt: r.updated_at }),
  },
  bills: {
    key: 'bills',
    id: (b) => b.id,
    to: (b) => ({
      name: b.name,
      amount: b.amount,
      due_date: b.dueDate,
      icon: b.icon,
      color: b.color,
      autopay: b.autopay,
      paid_at: b.paidAt ?? null,
      every: b.every ?? 'month',
      due_day: b.dueDay ?? null,
    }),
    from: (r) => ({
      id: r.id,
      name: r.name as string,
      amount: Number(r.amount),
      dueDate: r.due_date as string,
      icon: r.icon as string,
      color: r.color as string,
      autopay: !!r.autopay,
      paidAt: opt(r.paid_at),
      every: opt<BillEvery>(r.every),
      dueDay: opt(r.due_day),
      updatedAt: r.updated_at,
    }),
  },
  repeats: {
    key: 'repeats',
    id: (x) => x.id,
    to: (x) => ({ kind: x.kind, amount: x.amount, category: x.category, note: x.note ?? null, every: x.every, next_date: x.next, day: x.day }),
    from: (r) => ({
      id: r.id,
      kind: r.kind as Repeat['kind'],
      amount: Number(r.amount),
      category: r.category as CategoryId,
      note: opt(r.note),
      every: r.every as Repeat['every'],
      next: r.next_date as string,
      day: Number(r.day),
      updatedAt: r.updated_at,
    }),
  },
  incomes: {
    key: 'incomes',
    id: (x) => x.id,
    to: (x) => ({ amount: x.amount, note: x.note ?? null, date: x.date }),
    from: (r) => ({ id: r.id, amount: Number(r.amount), note: opt(r.note), date: r.date as string, updatedAt: r.updated_at }),
  },
  goals: {
    key: 'goals',
    id: (x) => x.id,
    to: (x) => ({ name: x.name, target: x.target, saved: x.saved, color: x.color }),
    from: (r) => ({ id: r.id, name: r.name as string, target: Number(r.target), saved: Number(r.saved), color: r.color as string, updatedAt: r.updated_at }),
  },
};
type Item = { updatedAt?: string };
type Gone = Record<string, Item & { deletedAt: string }>;
/** The table's rules without its exact item type, for code that treats every list the same. */
const spec = (t: ListTable) => SPEC[t] as unknown as Spec<Item>;
const listOf = (p: Personal, t: ListTable) => p[spec(t).key] as unknown as Item[];

export function toRows(p: Personal): Rows {
  const rows = emptyRows();
  if (p.profile)
    rows.profiles = [
      {
        ...base('me', p.profile.updatedAt),
        name: p.profile.name,
        photo_path: p.profile.photoPath ?? null,
        avatar_color: p.profile.avatarColor,
        dob: p.profile.dob ?? null,
        monthly_budget: p.profile.monthlyBudget,
        payday: p.profile.payday,
        watched_categories: p.profile.watchedCategories,
        currency: p.profile.currency,
      },
    ];
  for (const t of LISTS) {
    const s = spec(t);
    rows[t] = [
      ...listOf(p, t).map((x) => ({ ...base(s.id(x), x.updatedAt), ...s.to(x) })),
      ...Object.entries((p.deleted[t] ?? {}) as Gone).map(([id, x]) => ({ ...base(id, x.updatedAt, x.deletedAt), ...s.to(x) })),
    ];
  }
  return rows;
}

/** Rows the account doesn't have yet. */
export function unsent(p: Personal, sent: Sent): Rows {
  const rows = toRows(p);
  const out = emptyRows();
  for (const t of TABLES) out[t] = rows[t].filter((r) => sent[`${t}/${r.id}`] !== r.updated_at);
  return out;
}

function fromProfile(r: Row, local?: Profile): Profile {
  const photoPath = opt<string>(r.photo_path);
  return {
    name: r.name as string,
    photoPath,
    // the file itself is fetched afterwards when it isn't on this phone
    photoUri: photoPath && photoPath === local?.photoPath ? local?.photoUri : undefined,
    avatarColor: r.avatar_color as string,
    dob: opt(r.dob),
    monthlyBudget: Number(r.monthly_budget),
    payday: r.payday as Payday,
    watchedCategories: r.watched_categories as CategoryId[],
    currency: r.currency as string,
    updatedAt: r.updated_at,
  };
}

function mergeList(local: Item[], rows: Row[], s: Spec<Item>): Item[] {
  const at = new Map(local.map((x, i) => [s.id(x), i]));
  const out: (Item | null)[] = [...local];
  for (const r of rows) {
    const i = at.get(r.id);
    const mine = i === undefined ? undefined : local[i];
    if (mine && time(mine.updatedAt) > time(r.updated_at)) continue; // changed here more recently
    if (r.deleted_at) {
      if (i !== undefined) out[i] = null;
    } else if (i === undefined) out.push(s.from(r));
    else out[i] = s.from(r);
  }
  return out.filter((x) => x !== null);
}

/** Applies rows from the account to this phone's data. The latest change wins; nothing is dropped just for being missing. */
export function applyRows(p: Personal, rows: Rows): Personal {
  const pr = rows.profiles[0];
  const next: Personal = {
    ...p,
    profile: pr && !(p.profile && time(p.profile.updatedAt) > time(pr.updated_at)) ? fromProfile(pr, p.profile) : p.profile,
    deleted: { ...p.deleted },
  };
  for (const t of LISTS) {
    if (!rows[t].length) continue;
    const gone = { ...next.deleted[t] } as Gone;
    const live = rows[t].filter((r) => {
      const g = gone[r.id];
      if (!g) return true;
      if (time(g.deletedAt) >= time(r.updated_at)) return false;
      delete gone[r.id];
      return true;
    });
    Object.assign(next.deleted, { [t]: gone });
    Object.assign(next, { [spec(t).key]: mergeList(listOf(p, t), live, spec(t)) });
  }
  const newest = (a: { date: string }, b: { date: string }) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0);
  if (next.expenses !== p.expenses) next.expenses.sort(newest);
  if (next.incomes !== p.incomes) next.incomes.sort(newest);
  return next;
}

/** Same moment, whatever the format ("...Z" here, "...+00:00" from the database). */
export function markSent(sent: Sent, p: Personal, rows: Rows): Sent {
  const mine = toRows(p);
  const next = { ...sent };
  for (const t of TABLES) {
    const local = new Map(mine[t].map((r) => [r.id, r.updated_at]));
    for (const r of rows[t]) {
      const u = local.get(r.id);
      if (u !== undefined && time(u) <= time(r.updated_at)) next[`${t}/${r.id}`] = u;
    }
  }
  return next;
}

/** What a phone holds after logging in to an account that may already have data. */
export function joinAccount(local: Personal, account: Rows, choice: 'add' | 'account'): Personal {
  const known = account.profiles.length > 0;
  // An account that finished Setup keeps its own profile, limits and bills. What this phone logged is combined.
  const start: Personal =
    choice === 'account' ? nothing() : known ? { ...nothing(), expenses: local.expenses, repeats: local.repeats, incomes: local.incomes, goals: local.goals } : local;
  return applyRows(start, account);
}
