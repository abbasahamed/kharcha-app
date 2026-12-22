import { useApp, exampleBills } from './store';
import { addDays, toISO, today, uid } from './lib/format';
import type { Expense, Member, TripBundle, TripExpense } from './lib/types';
import { C } from './theme';

/**
 * Sample data for development only (EXPO_PUBLIC_DEMO=1 on a fresh install).
 * Mirrors the numbers in the design so screens can be compared side by side.
 */
export function seedDemoIfRequested() {
  if (process.env.EXPO_PUBLIC_DEMO !== '1') return;
  const s = useApp.getState();
  if (s.onboarded) return;
  const t = today();
  const d = (n: number) => toISO(addDays(t, -n));
  const ex = (amount: number, category: Expense['category'], note: string, daysAgo: number): Expense => ({
    id: uid(),
    amount,
    category,
    note,
    date: d(daysAgo),
  });
  const expenses: Expense[] = [
    ex(486, 'groceries', 'Zepto', 0),
    ex(92, 'travel', 'Rapido bike', 0),
    ex(348, 'food', 'Swiggy', 1),
    ex(420, 'fun', 'Movie tickets', 1),
    ex(1840, 'bills', 'Electricity bill', 2),
    ex(500, 'travel', 'Metro card top-up', 2),
    ex(1962, 'groceries', 'D-Mart', 3),
    ex(860, 'food', 'Biryani with friends', 4),
    ex(1499, 'shopping', 'Myntra', 5),
    ex(1240, 'groceries', 'Weekly veggies', 9),
    ex(1148, 'bills', 'Phone + internet', 12),
    ex(1872, 'food', 'Team lunch', 14),
    ex(310, 'travel', 'Auto rides', 16),
    ex(119, 'fun', 'Music', 18),
  ].filter((e) => e.date >= toISO(new Date(t.getFullYear(), t.getMonth(), 1)));

  const tripId = uid();
  const mk = (name: string, color: string, mine = false): Member => ({
    id: uid(),
    tripId,
    displayName: name,
    color,
    deviceId: mine ? s.deviceId : 'other-' + name,
    joinedAt: new Date().toISOString(),
  });
  const me = mk('Rohan', C.sunflower, true);
  const arjun = mk('Arjun', C.pink);
  const meera = mk('Meera', C.mint);
  const kabir = mk('Kabir', C.apricot);
  const all = [me.id, arjun.id, meera.id, kabir.id];
  const te = (title: string, amount: number, paidBy: string, splitAmong: string[], kind: string, daysAgo: number): TripExpense => ({
    id: uid(),
    tripId,
    title,
    amount,
    kind,
    paidBy,
    splitAmong,
    createdBy: paidBy,
    // The design's December total (₹12,696) leaves the trip out, so the sample trip spend is dated in an earlier month.
    createdAt: addDays(t, -daysAgo - 35).toISOString(),
  });
  const trip: TripBundle = {
    trip: { id: tripId, name: 'Goa trip', startDate: d(3), endDate: toISO(addDays(t, 1)), currency: 'INR', joinCode: 'BEACH7', locked: false, organiserMemberId: arjun.id },
    members: [me, arjun, meera, kabir, { id: uid(), tripId, displayName: 'Priya', color: C.lilac }],
    expenses: [
      te('Breakfast café', 1200, me.id, all, 'cafe', 0),
      te('Parasailing', 3600, arjun.id, [arjun.id, meera.id, kabir.id], 'fun', 1),
      te('Fuel', 800, kabir.id, [me.id, arjun.id], 'fuel', 1),
      te('Seafood dinner', 3600, meera.id, all, 'food', 2),
      te('Scooter rentals', 2400, arjun.id, all, 'ride', 3),
      te('Villa stay, 4 nights', 12000, me.id, all, 'stay', 3),
    ],
    settlements: [],
  };

  useApp.setState({
    onboarded: true,
    profile: {
      name: 'Rohan',
      avatarColor: C.mint,
      dob: '2006-08-14',
      monthlyBudget: 18000,
      payday: '1',
      watchedCategories: ['food', 'groceries'],
      currency: 'INR',
    },
    expenses,
    // Limits from the design's sample table (Design Update 02, section 3).
    limits: [
      { category: 'groceries', limit: 4000 },
      { category: 'food', limit: 3000 },
      { category: 'bills', limit: 3500 },
      { category: 'shopping', limit: 2500 },
      { category: 'travel', limit: 2000 },
      { category: 'fun', limit: 1500 },
    ],
    bills: exampleBills(),
    trips: { [tripId]: trip },
    myMember: { [tripId]: me.id },
    keepSeparate: { [tripId]: true },
    activeTripId: tripId,
  });
}
