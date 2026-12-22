import { useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useApp } from '../store';
import { fromISO } from './format';
import { budgetSummary } from './summary';

/** Several screens ask for the same totals at once (Home, Insights and Add are all open); they are worked out once. */
let last: { key: unknown[]; sum: ReturnType<typeof budgetSummary> } | undefined;
function shared(key: unknown[], work: () => ReturnType<typeof budgetSummary>) {
  if (!last || last.key.some((v, i) => v !== key[i])) last = { key, sum: work() };
  return last.sum;
}

/** Personal expenses + the trip money that counts toward the budget, with derived budget state. */
export function useBudget() {
  const { profile, expenses, limits, trips, myMember, keepSeparate, day } = useApp(
    useShallow((s) => ({
      profile: s.profile,
      expenses: s.expenses,
      limits: s.limits,
      trips: s.trips,
      myMember: s.myMember,
      keepSeparate: s.keepSeparate,
      day: s.day,
    })),
  );
  return useMemo(
    () =>
      shared([profile, expenses, limits, trips, myMember, keepSeparate, day], () =>
        budgetSummary({ profile, expenses, limits, bills: [], trips, myMember, keepSeparate }, fromISO(day)),
      ),
    [profile, expenses, limits, trips, myMember, keepSeparate, day],
  );
}

export function useActiveTrip() {
  return useApp(
    useShallow((s) => {
      const id = s.activeTripId;
      const found = id ? s.trips[id] : undefined;
      const bundle = found?.left ? undefined : found;
      return { bundle, myId: id ? s.myMember[id] : undefined, keepSeparate: id ? s.keepSeparate[id] ?? true : true };
    }),
  );
}
