import assert from 'node:assert/strict';
import { test } from 'node:test';
import { emailOk, explain, MSG, strength } from '../src/account/rules.ts';
import { applyRows, emptyRows, joinAccount, markSent, nothing, toRows, unsent } from '../src/account/merge.ts';

const T = (n) => new Date(Date.UTC(2026, 0, 1, 0, n)).toISOString();
const ex = (id, amount, at, more) => ({ id, amount, category: 'food', date: '2026-01-01', updatedAt: T(at), ...more });
const me = (name, at) => ({ name, avatarColor: '#FFF', monthlyBudget: 1000, payday: '1', watchedCategories: ['food'], currency: 'INR', updatedAt: T(at) });
const phone = (p) => ({ ...nothing(), ...p });
const rows = (p) => ({ ...emptyRows(), ...toRows(phone(p)) });

test('email and password rules follow the design', () => {
  assert.ok(emailOk(' a@b.co ') && !emailOk('a@b') && !emailOk('a b@c.co') && !emailOk(''));
  assert.deepEqual(strength(''), { bars: 0, text: 'Use at least 8 characters.' });
  assert.deepEqual(strength('abc'), { bars: 1, text: '5 more to go.' });
  assert.equal(strength('abcdefgh').bars, 2);
  assert.equal(strength('abcdefg1').bars, 3);
  assert.equal(strength('abcdefghijkl').bars, 3);
});

test('errors read like the design', () => {
  assert.equal(explain({ code: 'invalid_credentials', status: 400 }), MSG.login);
  assert.equal(explain({ code: 'otp_expired', status: 403 }), MSG.wrongCode);
  assert.equal(explain({ code: 'over_request_rate_limit', status: 429 }), MSG.tooMany);
  assert.equal(explain({ code: 'over_email_send_rate_limit', status: 429, message: 'email rate limit exceeded' }), MSG.mail);
  assert.equal(explain({ name: 'AuthRetryableFetchError', status: 0 }), MSG.offline);
  assert.equal(explain(new TypeError('Failed to fetch')), MSG.offline);
});

test('the latest change wins, whichever side it is on', () => {
  const local = phone({ expenses: [ex('a', 1, 5), ex('b', 2, 1)] });
  const next = applyRows(local, rows({ expenses: [ex('a', 10, 1), ex('b', 20, 5)] }));
  assert.deepEqual(next.expenses.map((e) => [e.id, e.amount]), [['a', 1], ['b', 20]]);
});

test('nothing on the phone disappears because the account lacks it', () => {
  const local = phone({ expenses: [ex('a', 1, 1)], profile: me('Me', 1) });
  assert.deepEqual(applyRows(local, emptyRows()), local);
});

test('a deletion travels both ways', () => {
  const gone = { ...ex('a', 1, 1), deletedAt: T(5) };
  const from = rows({ deleted: { expenses: { a: gone } } });
  assert.equal(from.expenses[0].deleted_at, T(5));
  assert.equal(applyRows(phone({ expenses: [ex('a', 1, 1)] }), from).expenses.length, 0);
  // and an older copy from another phone doesn't bring it back
  assert.equal(applyRows(phone({ deleted: { expenses: { a: gone } } }), rows({ expenses: [ex('a', 1, 1)] })).expenses.length, 0);
});

test('records from before accounts existed, with no time on them, are still sent once', () => {
  const p = phone({ expenses: [{ id: 'old', amount: 5, category: 'food', date: '2026-01-01' }] });
  const first = unsent(p, {});
  assert.equal(first.expenses.length, 1);
  assert.equal(unsent(p, { 'expenses/old': first.expenses[0].updated_at }).expenses.length, 0);
});

test('rows that came from the account are not sent back', () => {
  const got = rows({ expenses: [ex('a', 1, 1)] });
  got.expenses[0].updated_at = '2026-01-01T00:01:00+00:00';
  const next = applyRows(phone({}), got);
  assert.equal(unsent(next, markSent({}, next, got)).expenses.length, 0);
});

test('log in: adding combines expenses and keeps the account profile', () => {
  const local = phone({ expenses: [ex('p', 1, 9)], profile: me('Phone', 9) });
  const account = rows({ expenses: [ex('a', 2, 1)], profile: me('Account', 1) });
  const add = joinAccount(local, account, 'add');
  assert.deepEqual(add.expenses.map((e) => e.id).sort(), ['a', 'p']);
  assert.equal(add.profile.name, 'Account');
  const only = joinAccount(local, account, 'account');
  assert.deepEqual(only.expenses.map((e) => e.id), ['a']);
  assert.equal(joinAccount(local, emptyRows(), 'add').profile.name, 'Phone');
});

test('every kind of item survives the trip to the account and back', () => {
  const p = phone({
    limits: [{ category: 'food', limit: 0, updatedAt: T(1) }],
    bills: [{ id: 'b', name: 'Rent', amount: 9, dueDate: '2026-01-31', dueDay: 31, every: 'quarter', icon: 'home', color: '#FFF', autopay: true, paidAt: undefined, updatedAt: T(1) }],
    repeats: [{ id: 'r', kind: 'income', amount: 5, category: 'other', note: 'Pocket money', every: 'month', next: '2026-02-01', day: 1, updatedAt: T(1) }],
    incomes: [{ id: 'i', amount: 7, note: undefined, date: '2026-01-01', updatedAt: T(1) }],
    goals: [{ id: 'g', name: 'Phone', target: 100, saved: 0, color: '#FFF', updatedAt: T(1) }],
  });
  const next = applyRows(phone({}), toRows(p));
  for (const k of ['limits', 'bills', 'repeats', 'incomes', 'goals']) assert.deepEqual(next[k], p[k], k);
});

test('a deleted bill goes from the other phone, and can be put back', () => {
  const bill = { id: 'b', name: 'Rent', amount: 9, dueDate: '2026-01-31', icon: 'home', color: '#FFF', autopay: false, updatedAt: T(1) };
  const gone = rows({ deleted: { bills: { b: { ...bill, deletedAt: T(5) } } } });
  assert.equal(applyRows(phone({ bills: [bill] }), gone).bills.length, 0);
  const back = applyRows(phone({ deleted: { bills: { b: { ...bill, deletedAt: T(5) } } } }), rows({ bills: [{ ...bill, updatedAt: T(9) }] }));
  assert.equal(back.bills.length, 1);
  assert.deepEqual(back.deleted.bills, {});
});
