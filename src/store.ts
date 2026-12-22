import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { SPEC, type ListTable } from './account/merge';
import { C } from './theme';
import { kv } from './lib/kv';
import { savedOnce } from './lib/storage';
import { addDays, fromISO, nextDate, toISO, today, uid } from './lib/format';
import type { Bill, CategoryId, CategoryLimit, Deleted, Expense, Goal, Income, Lists, OutRow, Profile, Repeat, TripBundle, WidgetState } from './lib/types';

const now = () => new Date().toISOString();

export interface AppState {
  deviceId: string;
  onboarded: boolean;
  profile?: Profile;
  expenses: Expense[];
  limits: CategoryLimit[];
  bills: Bill[];
  repeats: Repeat[];
  incomes: Income[];
  goals: Goal[];
  /** Deleted items, kept so the deletion also reaches the account. */
  deleted: Deleted;
  /** This phone's copy of each trip. Shared ones are kept up to date by src/trips/sync.ts. */
  trips: Record<string, TripBundle>;
  /** Changes to shared trips still waiting to be sent, by trip, then `table/id`. */
  tripOutbox: Record<string, Record<string, OutRow>>;
  myMember: Record<string, string>;
  keepSeparate: Record<string, boolean>;
  activeTripId?: string;
  widget: WidgetState;
  /** Widgets show ₹••• instead of figures. */
  hideAmounts: boolean;
  /** Notify the day before a bill is due. Per phone. */
  reminders: boolean;
  /** The person said the example bills are really theirs. */
  keptExamples: boolean;
  /** Today (ISO). Not saved; refreshed when the app comes back to the front, so totals follow the date. */
  day: string;

  finishSetup: (p: Profile) => void;
  /** Adds an item, or replaces the one with the same id. */
  put: <K extends ListTable>(table: K, item: Lists[K]) => void;
  remove: (table: ListTable, ids: string[]) => void;
  addExpense: (e: Omit<Expense, 'id'>) => Expense;
  removeExpense: (id: string) => void;
  setBillPaid: (id: string, paid: boolean) => void;
  setBillAutopay: (id: string, on: boolean) => void;
  rollBills: () => void;
  runRepeats: () => void;
  refreshDay: () => void;
  setKeepSeparate: (tripId: string, on: boolean) => void;
  setActiveTrip: (tripId?: string) => void;
  setHideAmounts: (on: boolean) => void;
  setReminders: (on: boolean) => void;
  keepExamples: () => void;
  patchWidget: (p: Partial<WidgetState>) => void;
  /** Internal: used by the trip repository. */
  _putTrip: (b: TripBundle) => void;
  _setMyMember: (tripId: string, memberId: string) => void;
}

/** What earlier versions filled the Bills screen with, and what the empty screen now suggests. */
export const BILL_IDEAS = [
  { name: 'Wi-Fi', amount: 799, color: C.tomato, icon: 'wifi' },
  { name: 'Music streaming', amount: 119, color: C.sunflower, icon: 'music' },
  { name: 'Phone recharge', amount: 349, color: C.sky, icon: 'phone' },
  { name: 'Gym membership', amount: 1200, color: C.mint, icon: 'gym' },
  { name: 'Cloud storage', amount: 130, color: C.lilac, icon: 'cloud' },
];
/** Bills that came with the app and were never changed. */
export const untouchedExamples = (bills: Bill[]) =>
  bills.filter((b) => !b.autopay && !b.paidAt && !b.dueDay && BILL_IDEAS.some((x) => x.name === b.name && x.amount === b.amount));

export function exampleBills(): Bill[] {
  return BILL_IDEAS.map((x, i) => ({ ...x, id: uid(), dueDate: toISO(addDays(today(), [3, 7, 12, 15, 18][i])), autopay: false, updatedAt: now() }));
}

export const useApp = create<AppState>()(
  persist(
    (set, get) => ({
      deviceId: uid() + uid(),
      onboarded: false,
      expenses: [],
      limits: [],
      bills: [],
      repeats: [],
      incomes: [],
      goals: [],
      deleted: {},
      trips: {},
      tripOutbox: {},
      myMember: {},
      keepSeparate: {},
      widget: { smallView: 'today', budgetView: 'month', quickCategory: 'food', quickAmount: 0 },
      hideAmounts: false,
      reminders: false,
      keptExamples: false,
      day: toISO(today()),

      finishSetup: (p) => set({ profile: { ...p, updatedAt: now() }, onboarded: true }),
      put: (table, item) =>
        set((s) => {
          const { key, id } = SPEC[table];
          const full = { ...item, updatedAt: now() };
          const list = s[key] as (typeof item)[];
          const has = list.some((x) => id(x) === id(item));
          const gone: Record<string, unknown> = { ...s.deleted[table] };
          delete gone[id(item)];
          return { [key]: has ? list.map((x) => (id(x) === id(item) ? full : x)) : [full, ...list], deleted: { ...s.deleted, [table]: gone } };
        }),
      remove: (table, ids) =>
        set((s) => {
          const { key } = SPEC[table];
          const id = SPEC[table].id as (x: unknown) => string;
          const list = s[key] as unknown[];
          const out = list.filter((x) => ids.includes(id(x)));
          if (!out.length) return s;
          const deletedAt = now();
          const gone = Object.fromEntries(out.map((x) => [id(x), { ...(x as object), deletedAt }]));
          return { [key]: list.filter((x) => !ids.includes(id(x))), deleted: { ...s.deleted, [table]: { ...s.deleted[table], ...gone } } };
        }),
      addExpense: (e) => {
        const full = { ...e, id: uid(), updatedAt: now() };
        set((s) => ({ expenses: [full, ...s.expenses] }));
        return full;
      },
      removeExpense: (id) => get().remove('expenses', [id]),
      setBillPaid: (id, paid) =>
        set((s) => ({ bills: s.bills.map((b) => (b.id === id ? { ...b, paidAt: paid ? toISO(today()) : undefined, updatedAt: now() } : b)) })),
      setBillAutopay: (id, on) => set((s) => ({ bills: s.bills.map((b) => (b.id === id ? { ...b, autopay: on, updatedAt: now() } : b)) })),
      /** Once the due date has passed, a bill that was paid (or pays itself) moves to its next date. */
      rollBills: () => {
        const t = toISO(today());
        const done = (b: Bill) => (b.paidAt || b.autopay) && b.dueDate < t;
        if (!get().bills.some(done)) return;
        set((s) => ({
          bills: s.bills.map((b) => {
            if (!done(b)) return b;
            const day = b.dueDay ?? fromISO(b.dueDate).getDate();
            let next = b.dueDate;
            while (next < t) next = nextDate(next, b.every ?? 'month', day);
            return { ...b, dueDate: next, dueDay: day, paidAt: undefined, updatedAt: now() };
          }),
        }));
      },
      /** Logs every repeating expense and income whose date has come, including any missed while the app was closed. */
      runRepeats: () => {
        const t = toISO(today());
        const { repeats, expenses, incomes, deleted } = get();
        if (!repeats.some((r) => r.next <= t)) return;
        const newExpenses: Expense[] = [];
        const newIncomes: Income[] = [];
        const known = new Set([...expenses, ...incomes].map((x) => x.id).concat(Object.keys(deleted.expenses ?? {}), Object.keys(deleted.incomes ?? {})));
        const moved = repeats.map((r) => {
          let next = r.next;
          for (; next <= t; next = nextDate(next, r.every, r.day)) {
            // The same id on every phone, so two phones never log it twice. Dated early, so any later edit or deletion wins.
            const id = `r-${r.id}-${next}`;
            if (known.has(id)) continue;
            const x = { id, amount: r.amount, note: r.note, date: next, updatedAt: `${next}T00:00:00.000Z` };
            if (r.kind === 'income') newIncomes.push(x);
            else newExpenses.push({ ...x, category: r.category as CategoryId });
          }
          return next === r.next ? r : { ...r, next, updatedAt: now() };
        });
        set({ repeats: moved, expenses: [...newExpenses.reverse(), ...expenses], incomes: [...newIncomes.reverse(), ...incomes] });
      },
      refreshDay: () => {
        const day = toISO(today());
        if (day !== get().day) set({ day });
        get().rollBills();
        get().runRepeats();
      },
      setKeepSeparate: (tripId, on) => set((s) => ({ keepSeparate: { ...s.keepSeparate, [tripId]: on } })),
      setActiveTrip: (tripId) => set({ activeTripId: tripId }),
      setHideAmounts: (on) => set({ hideAmounts: on }),
      setReminders: (on) => set({ reminders: on }),
      keepExamples: () => set({ keptExamples: true }),
      patchWidget: (p) => set((s) => ({ widget: { ...s.widget, ...p } })),
      _putTrip: (b) => set((s) => ({ trips: { ...s.trips, [b.trip.id]: b } })),
      _setMyMember: (tripId, memberId) => set((s) => ({ myMember: { ...s.myMember, [tripId]: memberId } })),
    }),
    {
      name: 'kharcha-state',
      version: 3,
      migrate: (old, from) => {
        const s = { ...(old as AppState) };
        // v1 switched autopay on for some example bills; nobody had asked for it.
        if (from < 2) s.bills = (s.bills ?? []).map((b) => ({ ...b, autopay: false }));
        // v3 keeps deletions for every kind of item, not only expenses.
        if (from < 3) s.deleted = { expenses: (s.deleted ?? {}) as Deleted['expenses'] };
        return s;
      },
      storage: savedOnce(kv),
      partialize: (s) => ({
        deviceId: s.deviceId,
        onboarded: s.onboarded,
        profile: s.profile,
        expenses: s.expenses,
        limits: s.limits,
        bills: s.bills,
        repeats: s.repeats,
        incomes: s.incomes,
        goals: s.goals,
        deleted: s.deleted,
        trips: s.trips,
        tripOutbox: s.tripOutbox,
        myMember: s.myMember,
        keepSeparate: s.keepSeparate,
        activeTripId: s.activeTripId,
        widget: s.widget,
        hideAmounts: s.hideAmounts,
        reminders: s.reminders,
        keptExamples: s.keptExamples,
      }),
    },
  ),
);
