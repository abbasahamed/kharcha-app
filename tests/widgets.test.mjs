import assert from 'node:assert/strict';
import test from 'node:test';
import { billsModel, budgetModel, quickModel, todayModel, tripModel, weekModel } from '../src/widgets/model.ts';

const ref = new Date(2026, 11, 21);
let n = 0;
const e = (amount, category, day, note) => ({ id: `e${n++}`, amount, category, note, date: `2026-12-${String(day).padStart(2, '0')}` });
const bill = (name, amount, dueDate, paidAt) => ({ id: name, name, amount, dueDate, icon: '', color: '#fff', autopay: false, paidAt });
const ids = ['me', 'arjun', 'meera', 'kabir'];
const te = (amount, paidBy, splitAmong) => ({ id: `${amount}${paidBy}`, tripId: 't', title: '', amount, kind: 'other', paidBy, splitAmong, createdBy: paidBy, createdAt: '2026-11-15T00:00:00Z' });
const bundle = {
  trip: { id: 't', name: 'Goa trip', currency: 'INR' },
  members: ids.map((id) => ({ id, tripId: 't', displayName: id, color: '#fff' })),
  expenses: [te(1200, 'me', ids), te(3600, 'arjun', ids.slice(1)), te(800, 'kabir', ['me', 'arjun']), te(3600, 'meera', ids), te(2400, 'arjun', ids), te(12000, 'me', ids)],
  settlements: [],
};
const base = {
  profile: { name: 'Rohan', avatarColor: '#fff', monthlyBudget: 18000, payday: '1', watchedCategories: [], currency: 'INR' },
  expenses: [
    e(486, 'groceries', 21), e(92, 'travel', 21), e(348, 'food', 20), e(420, 'fun', 20), e(1840, 'bills', 19), e(500, 'travel', 19), e(1962, 'groceries', 18),
    e(860, 'food', 17), e(1499, 'shopping', 16), e(1240, 'groceries', 12), e(1148, 'bills', 9), e(1872, 'food', 7), e(310, 'travel', 5), e(119, 'fun', 3),
  ],
  limits: Object.entries({ groceries: 4000, food: 3000, bills: 3500, shopping: 2500, travel: 2000, fun: 1500 }).map(([category, limit]) => ({ category, limit })),
  bills: [bill('Gym', 1200, '2027-01-05'), bill('Phone', 349, '2027-01-02'), bill('Wi-Fi', 799, '2026-12-24'), bill('Music', 119, '2026-12-28')],
  trips: { t: bundle }, myMember: { t: 'me' }, keepSeparate: { t: true }, activeTripId: 't', hideAmounts: false,
  widget: { smallView: 'today', budgetView: 'month', quickCategory: 'food', quickAmount: 0 },
};
const w = (p) => ({ ...base, widget: { ...base.widget, ...p } });

test('W1a: each view', () => {
  const t = todayModel(base, ref);
  assert.deepEqual([t.label, t.amount, t.sub, t.mood], ['Today', '₹578', '₹48 over your ₹530/day', 'worried']);
  const wk = todayModel(w({ smallView: 'week' }), ref);
  assert.deepEqual([wk.amount, wk.sub], ['₹8,007', '₹1,144 a day on average']);
  const m = todayModel(w({ smallView: 'month' }), ref);
  assert.deepEqual([m.label, m.amount, m.sub], ['December', '₹12,696', '₹5,304 left · 10 days']);
});

test('W1b: left, over, capped ring', () => {
  const f = (v) => { const b = budgetModel(w({ budgetView: v }), ref); return [b.title, b.amount, b.word, b.pct]; };
  assert.deepEqual(f('month'), ['December', '₹5,304', 'left', 71]);
  assert.deepEqual(f('food'), ['Food', '₹80', 'over', 100]);
  assert.deepEqual(f('groceries'), ['Groceries', '₹312', 'left', 92]);
  assert.deepEqual(f('travel'), ['Travel', '₹1,098', 'left', 45]);
});

test('W2: success view lasts only while the expense exists and is from today', () => {
  assert.equal(quickModel(base, ref).logged, undefined);
  const x = { ...e(200, 'food', 21), id: 'q' };
  const s = { ...w({ lastQuickAddExpenseId: 'q' }), expenses: [x, ...base.expenses] };
  assert.equal(quickModel(s, ref).logged.text, '₹200 · Food');
  assert.equal(quickModel(s, ref).today, '₹778');
  assert.equal(quickModel(s, new Date(2026, 11, 22)).logged, undefined);
});

test('W4: day selection, two largest and +N more', () => {
  const v = weekModel(w({ selectedDay: '2026-12-19' }), ref);
  assert.deepEqual([v.total, v.average, v.dayName, v.dayAmount], ['₹8,007', '₹1,144 a day', 'Sat 19', '₹2,340']);
  assert.equal(weekModel(w({ selectedDay: '2026-12-15' }), ref).rows.length, 0);
  assert.equal(weekModel(w({ selectedDay: '2026-11-01' }), ref).dayName, 'Today');
  const busy = weekModel({ ...base, expenses: [e(10, 'fun', 21), e(900, 'food', 21), ...base.expenses] }, ref);
  assert.deepEqual([busy.rows.map((r) => r.amount), busy.more], [['−₹900', '−₹486'], 2]);
});

test('W5: owed, settled rows stay put, all square, owing, no trip', () => {
  const v = tripModel(base, ref);
  assert.deepEqual([v.total, v.owing, v.rows.map((r) => r.value)], ['₹8,000', false, [5200, 2400, 400]]);
  const settle = (list) => ({ ...w({ settled: { day: '2026-12-21', tripId: 't', ids: list.map((s) => s.id) } }), trips: { t: { ...bundle, settlements: list } } });
  const s = (from, amount) => ({ id: from, tripId: 't', from, to: 'me', amount, settledAt: '' });
  const one = tripModel(settle([s('meera', 2400)]), ref);
  assert.deepEqual([one.total, one.rows.map((r) => [r.name, r.paid])], ['₹5,600', [['kabir', false], ['meera', true], ['arjun', false]]]);
  const all = tripModel(settle([s('kabir', 5200), s('meera', 2400), s('arjun', 400)]), ref);
  assert.deepEqual([all.square, all.canUndo], [true, true]);
  const owe = tripModel({ ...base, myMember: { t: 'kabir' } }, ref);
  assert.deepEqual([owe.owing, owe.total, owe.rows[0].name], [true, '₹5,200', 'me']);
  assert.equal(tripModel({ ...base, activeTripId: undefined }, ref), undefined);
});

test('W6: ticked bills keep their place, then all paid', () => {
  const v = billsModel(base, ref);
  assert.deepEqual([v.head, v.total, v.rows.map((r) => r.when)], ['3 bills due soon', '₹1,267', ['in 3d', 'in 7d', 'in 12d']]);
  const pay = (names) => ({ ...base, bills: base.bills.map((b) => (names.includes(b.name) ? { ...b, paidAt: '2026-12-21' } : b)) });
  const one = billsModel(pay(['Music']), ref);
  assert.deepEqual([one.head, one.total, one.rows.map((r) => r.name)], ['2 bills due soon', '₹1,148', ['Wi-Fi', 'Music', 'Phone']]);
  const all = billsModel(pay(['Wi-Fi', 'Music', 'Phone']), ref);
  assert.deepEqual([all.allPaid, all.allPaidText, all.undoIds.length], [true, 'All paid till 5 Jan.', 3]);
});

test('Hide amounts leaves no figures behind', () => {
  const h = { ...base, hideAmounts: true };
  const text = JSON.stringify([todayModel(h, ref).amount, todayModel(h, ref).sub, budgetModel(h, ref).amount, quickModel(h, ref).today, weekModel(h, ref).total, weekModel(h, ref).average, weekModel(h, ref).bars.map((b) => b.label), weekModel(h, ref).rows.map((r) => r.amount), tripModel(h, ref).total, tripModel(h, ref).rows.map((r) => r.amount), billsModel(h, ref).total, billsModel(h, ref).rows.map((r) => r.amount)]);
  assert.doesNotMatch(text, /₹\d/);
});
