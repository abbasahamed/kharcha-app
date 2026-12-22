import assert from 'node:assert/strict';
import test from 'node:test';
import { activeTripSummary, budgetSummary, paceState } from '../src/lib/summary.ts';

// Sample numbers from Design Update 02, section 3.
const ref = new Date(2026, 11, 21);
const e = (amount, category, day) => ({ id: `${category}${day}${amount}`, amount, category, date: `2026-12-${String(day).padStart(2, '0')}` });
const expenses = [
  e(486, 'groceries', 21), e(92, 'travel', 21), e(348, 'food', 20), e(420, 'fun', 20), e(1840, 'bills', 19), e(500, 'travel', 19),
  e(1962, 'groceries', 18), e(860, 'food', 17), e(1499, 'shopping', 16), e(1240, 'groceries', 12), e(1148, 'bills', 9),
  e(1872, 'food', 7), e(310, 'travel', 5), e(119, 'fun', 3),
];
const limits = Object.entries({ groceries: 4000, food: 3000, bills: 3500, shopping: 2500, travel: 2000, fun: 1500 }).map(([category, limit]) => ({ category, limit }));
const base = {
  profile: { name: 'Rohan', avatarColor: '#fff', monthlyBudget: 18000, payday: '1', watchedCategories: [], currency: 'INR' },
  expenses, limits, bills: [], trips: {}, myMember: {}, keepSeparate: {},
};
const b = budgetSummary(base, ref);

test('budget, days left and safe per day', () => {
  assert.equal(b.state.spent, 12696);
  assert.equal(b.state.left, 5304);
  assert.equal(b.state.period.daysLeft, 10);
  assert.equal(Math.round(b.state.perDay), 530);
});

test('last 7 days', () => {
  assert.deepEqual(b.week.map((d) => d.v), [0, 1499, 860, 1962, 2340, 768, 578]);
  assert.equal(b.weekTotal, 8007);
  assert.equal(b.weekAverage, 1144);
  assert.equal(b.todaySpent, 578);
});

test('category limits', () => {
  const row = Object.fromEntries(b.cats.map((c) => [c.id, [c.spent, c.limit, c.left]]));
  assert.deepEqual(row.groceries, [3688, 4000, 312]);
  assert.deepEqual(row.food, [3080, 3000, -80]);
  assert.deepEqual(row.bills, [2988, 3500, 512]);
  assert.deepEqual(row.shopping, [1499, 2500, 1001]);
  assert.deepEqual(row.travel, [902, 2000, 1098]);
  assert.deepEqual(row.fun, [539, 1500, 961]);
});

test('card 3 shows over-limit first, then highest spend', () => {
  assert.deepEqual(b.topCats.map((c) => c.id), ['food', 'groceries', 'bills', 'shopping']);
  assert.equal(b.topCats[0].over, true);
  assert.equal(b.topCats[0].pct, 100);
});

test('a category without a limit is never over', () => {
  const s = budgetSummary({ ...base, limits: [{ category: 'food', limit: 0 }] }, ref);
  const food = s.cats.find((c) => c.id === 'food');
  assert.equal(food.over, false);
  assert.equal(food.limit, 0);
});

test('pace states', () => {
  assert.equal(b.pace, 'over');
  assert.equal(paceState({ spent: 950, pace: 1000, perDay: 100 }, 0), 'close');
  assert.equal(paceState({ spent: 500, pace: 1000, perDay: 100 }, 95), 'close');
  assert.equal(paceState({ spent: 500, pace: 1000, perDay: 100 }, 0), 'ok');
  assert.equal(paceState({ spent: 500, pace: 1000, perDay: 100 }, 101), 'over');
});

const ids = ['me', 'arjun', 'meera', 'kabir'];
const te = (amount, paidBy, splitAmong) => ({ id: `${amount}${paidBy}`, tripId: 't', title: '', amount, kind: 'other', paidBy, splitAmong, createdBy: paidBy, createdAt: '2026-11-15T00:00:00Z' });
const bundle = {
  trip: { id: 't', name: 'Goa trip', currency: 'INR' },
  members: ids.map((id) => ({ id, tripId: 't', displayName: id, color: '#fff' })),
  expenses: [te(1200, 'me', ids), te(3600, 'arjun', ids.slice(1)), te(800, 'kabir', ['me', 'arjun']), te(3600, 'meera', ids), te(2400, 'arjun', ids), te(12000, 'me', ids)],
  settlements: [],
};
const withTrip = { ...base, trips: { t: bundle }, myMember: { t: 'me' }, activeTripId: 't' };

test('owed on the Goa trip', () => {
  const t = activeTripSummary(withTrip);
  assert.deepEqual(t.owedToMe.map((p) => [p.from, p.amount]), [['kabir', 5200], ['meera', 2400], ['arjun', 400]]);
  assert.equal(t.owedTotal, 8000);
  assert.equal(t.oweTotal, 0);
});

test('a settlement clears that person', () => {
  const settlements = [{ id: 's', tripId: 't', from: 'kabir', to: 'me', amount: 5200, settledAt: '' }];
  assert.equal(activeTripSummary({ ...withTrip, trips: { t: { ...bundle, settlements } } }).owedTotal, 2800);
});

test('trip share counts toward the month when it is dated in it', () => {
  const dated = { ...bundle, expenses: bundle.expenses.map((x) => ({ ...x, createdAt: '2026-12-19T00:00:00Z' })) };
  assert.equal(budgetSummary({ ...withTrip, trips: { t: dated } }, ref).state.spent, 12696 + 5200);
});
