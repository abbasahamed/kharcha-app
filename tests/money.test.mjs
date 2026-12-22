import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pastPeriod, tripSpend } from '../src/lib/budget.ts';
import { cell, toCsv } from '../src/lib/csv.ts';
import { cleanAmount, fromISO, nextDate, toAmount } from '../src/lib/format.ts';
import { planReminders } from '../src/lib/reminderPlan.ts';
import { matches } from '../src/lib/search.ts';
import { expenseRow, outKey, toBundle } from '../src/trips/rows.ts';

test('dates come back on the right day, through short months and leap years', () => {
  assert.equal(nextDate('2026-01-31', 'month', 31), '2026-02-28');
  assert.equal(nextDate('2026-02-28', 'month', 31), '2026-03-31');
  assert.equal(nextDate('2028-01-31', 'month', 31), '2028-02-29');
  assert.equal(nextDate('2026-12-15', 'month'), '2027-01-15');
  assert.equal(nextDate('2026-11-30', 'quarter', 30), '2027-02-28');
  assert.equal(nextDate('2028-02-29', 'year', 29), '2029-02-28');
  assert.equal(nextDate('2026-12-28', 'week'), '2027-01-04');
});

test('typed amounts', () => {
  assert.equal(cleanAmount('₹12,50.5.55'), '1250.55');
  assert.equal(cleanAmount('007'), '7');
  assert.equal(cleanAmount('0.5'), '0.5');
  assert.equal(cleanAmount('123456789'), '1234567');
  assert.equal(toAmount(''), 0);
  assert.equal(toAmount('.'), 0);
  assert.equal(toAmount('10.'), 10);
});

test('earlier months follow the reset day with no gaps', () => {
  const ref = fromISO('2026-03-03');
  const p = [0, 1, 2].map((n) => pastPeriod('5', n, ref));
  assert.deepEqual(p.map((x) => [x.start, x.end]), [['2026-02-05', '2026-03-04'], ['2026-01-05', '2026-02-04'], ['2025-12-05', '2026-01-04']]);
});

test('search finds notes, categories and amounts', () => {
  const e = { id: 'a', amount: 1250.5, category: 'food', note: 'Biryani with Meera', date: '2026-01-01' };
  for (const q of ['biry', 'MEERA food', '1250', '₹1,250', ' ']) assert.ok(matches(e, q), q);
  for (const q of ['pizza', '250', 'biryani pizza']) assert.ok(!matches(e, q), q);
});

test('export is safe to open in a spreadsheet', () => {
  assert.equal(cell('a "b", c'), '"a ""b"", c"');
  assert.equal(cell('=1+1'), "'=1+1");
  const csv = toCsv([{ id: '1', amount: 5, category: 'food', note: 'x', date: '2026-01-02' }, { id: 't', amount: 9, category: 'travel', date: '2026-01-01', tripId: 'g' }], [{ id: 'i', amount: 7, date: '2026-01-03' }], { g: { trip: { name: 'Goa' } } });
  assert.deepEqual(csv.trim().split('\r\n').slice(1), ['2026-01-03,Income,,,,7', '2026-01-02,Expense,Food,x,,5', '2026-01-01,Trip,Travel,,Goa,9']);
});

test('reminders come the morning before, skip paid bills and never the past', () => {
  const bill = { id: 'b', name: 'Rent', amount: 9000, dueDate: '2026-01-31', dueDay: 31, every: 'month', autopay: false };
  const now = new Date(2026, 0, 10, 12);
  const days = (l) => l.map((r) => [r.at.getMonth() + 1, r.at.getDate(), r.at.getHours()]);
  assert.deepEqual(days(planReminders([bill], now)), [[1, 30, 9], [2, 27, 9]]);
  assert.deepEqual(days(planReminders([{ ...bill, paidAt: '2026-01-09' }], now)), [[2, 27, 9]]);
  assert.deepEqual(days(planReminders([bill], new Date(2026, 0, 30, 10))), [[2, 27, 9]]);
  assert.ok(!planReminders([bill], now, true)[0].body.includes('9,000'));
});

test('trip money in another currency stays out of a rupee budget', () => {
  const trip = (currency) => ({ trip: { id: 't', currency }, members: [], settlements: [], expenses: [{ id: 'e', title: 'x', amount: 100, paidBy: 'a', splitAmong: ['a', 'b'], createdAt: '2026-01-01T10:00:00Z' }] });
  assert.equal(tripSpend([trip('INR')], { t: 'a' }, {})[0].amount, 50);
  assert.equal(tripSpend([trip('USD')], { t: 'a' }, {}).length, 0);
});

test('waiting trip changes sit on top of what the server has', () => {
  const e = (id, amount) => ({ id, tripId: 't', title: id, amount, kind: 'other', paidBy: 'a', splitAmong: ['a'], createdBy: 'a', createdAt: '2026-01-01T00:00:00.000Z' });
  const at = '2026-01-02T00:00:00.000Z';
  const server = { trip: { id: 't' }, members: [], settlements: [], expenses: [expenseRow(e('one', 1), at).row, expenseRow(e('two', 2), at).row] };
  const out = Object.fromEntries([expenseRow(e('one', 10), at), expenseRow(e('two', 2), at, true), expenseRow(e('three', 3), at)].map((o) => [outKey(o), o]));
  assert.deepEqual(toBundle(server, out).expenses.map((x) => [x.title, x.amount]).sort(), [['one', 10], ['three', 3]]);
  assert.equal(toBundle(server).expenses.length, 2);
});
