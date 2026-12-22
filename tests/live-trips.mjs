/**
 * Privacy tests for shared trips: npm run test:live
 * Uses throwaway guests, and removes them and their trips afterwards.
 * KHARCHA_TEST_URL runs the same checks against a local copy instead of the real project.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { after, before, test } from 'node:test';
import { createClient } from '@supabase/supabase-js';

process.loadEnvFile('.env');
const local = process.env.KHARCHA_TEST_URL;
const url = local ?? process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = local ? 'local' : process.env.EXPO_PUBLIC_SUPABASE_KEY;
const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const people = [];
const guest = async () => {
  const c = createClient(url, key, opts);
  const { data, error } = await c.auth.signInAnonymously();
  assert.ifError(error);
  people.push(data.user.id);
  return c;
};
const now = () => new Date().toISOString();
const ok = ({ data, error }) => (assert.ifError(error), data);
const newTrip = (id = randomUUID()) => ({ id, name: 'Test trip', start_date: '2026-01-01', end_date: '2026-01-05', currency: 'INR', my_member: 'org', members: [{ id: 'org', name: 'Org', color: '#FFF' }, { id: 'spot', name: 'Saved', color: '#FFF' }] });
const expense = (trip_id, more) => ({ id: randomUUID(), trip_id, title: 'Lunch', amount: 300, kind: 'food', paid_by: 'org', split_among: ['org'], created_at: now(), updated_at: now(), deleted_at: null, ...more });

let org, friend, stranger, trip, code;
before(async () => {
  [org, friend, stranger] = await Promise.all([guest(), guest(), guest()]);
  trip = newTrip();
  code = ok(await org.rpc('trip_create', { p: trip }));
});
after(async () => {
  for (const c of [org, friend, stranger]) {
    const { data } = await c.from('trip_access').select('trip_id');
    for (const r of data ?? []) await c.rpc('trip_leave', { p_trip: r.trip_id });
  }
  if (local) return;
  const list = JSON.parse(execFileSync('supabase', ['projects', 'api-keys', '--project-ref', new URL(url).host.split('.')[0], '-o', 'json'], { stdio: ['ignore', 'pipe', 'ignore'] }));
  const admin = createClient(url, (Array.isArray(list) ? list : (list.keys ?? list.api_keys)).find((k) => k.name === 'service_role').api_key, opts);
  for (const id of people) await admin.auth.admin.deleteUser(id);
});

test('making a trip twice gives the same code', async () => {
  assert.match(code, /^[A-HJ-NP-Z2-9]{6}$/);
  assert.equal(ok(await org.rpc('trip_create', { p: trip })), code);
});

test('a stranger sees and changes nothing, even knowing the trip id', async () => {
  const e = expense(trip.id);
  ok(await org.from('trip_expenses').insert(e));
  for (const t of ['trips', 'trip_members', 'trip_access', 'trip_expenses', 'trip_settlements']) assert.equal(ok(await stranger.from(t).select('*')).length, 0, t);
  assert.ok((await stranger.from('trip_expenses').insert(expense(trip.id))).error);
  assert.equal(ok(await stranger.from('trip_expenses').update({ amount: 1 }).eq('id', e.id).select()).length, 0);
  assert.ok((await stranger.from('trip_expenses').upsert({ ...e, amount: 1 }, { onConflict: 'trip_id,id' })).error);
  for (const [f, a] of [['trip_lock', { p_trip: trip.id, p_locked: true }], ['trip_new_code', { p_trip: trip.id }], ['trip_add_spot', { p_trip: trip.id, p_id: 'x', p_name: 'x', p_color: '#FFF' }]]) assert.ok((await stranger.rpc(f, a)).error, f);
  assert.equal(ok(await stranger.rpc('trip_key', { p_trip: trip.id })), null);
  assert.equal(ok(await stranger.rpc('trip_reconnect', { p_trip: trip.id, p_key: 'guess' })), null);
  assert.ok((await stranger.rpc('trip_create', { p: trip })).error, 'cannot take over an existing trip');
  assert.ok((await createClient(url, key, opts).from('trips').select('*')).error, 'logged out: refused');
});

test('nobody can add themselves or edit the trip directly', async () => {
  const id = ok(await stranger.auth.getUser()).user.id;
  assert.ok((await stranger.from('trip_access').insert({ trip_id: trip.id, user_id: id, member_id: 'org' })).error);
  assert.ok((await org.from('trips').update({ locked: true }).eq('id', trip.id)).error);
  assert.ok((await org.from('trip_members').update({ name: 'x' }).eq('trip_id', trip.id)).error);
  assert.ok((await org.from('trip_expenses').delete().eq('trip_id', trip.id)).error, 'nobody hard-deletes');
});

test('a code shows the trip and its people, never the money', async () => {
  const r = ok(await friend.rpc('trip_find', { p_code: code }));
  assert.equal(r.status, 'ok');
  assert.deepEqual(Object.keys(r).sort(), ['members', 'my_member', 'status', 'trip']);
  assert.equal(r.trip.created_by, undefined);
});

test('joining: saved spot, once only; then both see the same', async () => {
  const j = ok(await friend.rpc('trip_join', { p_code: code, p_member: 'spot', p_name: null, p_color: '#000' }));
  assert.deepEqual([j.status, j.member_id], ['ok', 'spot']);
  assert.equal(ok(await friend.rpc('trip_join', { p_code: code, p_member: null, p_name: 'Again', p_color: '#000' })).member_id, 'spot', 'joining twice changes nothing');
  const other = await guest();
  assert.equal(ok(await other.rpc('trip_join', { p_code: code, p_member: 'spot', p_name: null, p_color: '#000' })).status, 'claimed');
  const e = expense(trip.id, { paid_by: 'spot', split_among: ['org', 'spot'], created_by: 'org' });
  ok(await friend.from('trip_expenses').upsert(e, { onConflict: 'trip_id,id' }));
  const seen = ok(await org.from('trip_expenses').select('*').eq('id', e.id).single());
  assert.equal(seen.created_by, 'spot', 'who added it cannot be faked');
  ok(await org.from('trip_expenses').upsert({ ...e, amount: 500, updated_at: now() }, { onConflict: 'trip_id,id' }));
  ok(await friend.from('trip_expenses').upsert({ ...e, amount: 1, updated_at: '2020-01-01T00:00:00Z' }, { onConflict: 'trip_id,id' }));
  assert.equal(Number(ok(await friend.from('trip_expenses').select('amount').eq('id', e.id).single()).amount), 500, 'an older change does not win');
});

test('an expense can only involve people on the trip', async () => {
  assert.ok((await org.from('trip_expenses').insert(expense(trip.id, { paid_by: 'nobody' }))).error);
  assert.ok((await org.from('trip_expenses').insert(expense(trip.id, { split_among: ['org', 'nobody'] }))).error);
  assert.ok((await org.from('trip_expenses').insert(expense(trip.id, { split_among: ['org', 'org'] }))).error);
  assert.ok((await org.from('trip_expenses').insert(expense(trip.id, { split_among: [] }))).error);
});

test('only the organiser locks and changes codes; a locked or old code stops working', async () => {
  assert.ok((await friend.rpc('trip_lock', { p_trip: trip.id, p_locked: true })).error);
  ok(await org.rpc('trip_lock', { p_trip: trip.id, p_locked: true }));
  const c = await guest();
  assert.equal(ok(await c.rpc('trip_find', { p_code: code })).status, 'locked');
  assert.equal(ok(await c.rpc('trip_join', { p_code: code, p_member: null, p_name: 'C', p_color: '#000' })).status, 'locked');
  ok(await org.rpc('trip_lock', { p_trip: trip.id, p_locked: false }));
  const next = ok(await org.rpc('trip_new_code', { p_trip: trip.id }));
  assert.equal(ok(await c.rpc('trip_find', { p_code: code })).status, 'not_found');
  code = next;
});

test('a phone gets back in with its key after the login changes', async () => {
  const k = ok(await friend.rpc('trip_key', { p_trip: trip.id }));
  const later = await guest();
  assert.equal(ok(await later.rpc('trip_reconnect', { p_trip: trip.id, p_key: k })), 'spot');
  assert.ok(ok(await later.from('trip_expenses').select('id')).length > 0);
});

test('guessing codes is cut off after 10 a minute', async () => {
  const c = await guest();
  const seen = [];
  for (let i = 0; i < 12; i++) seen.push(ok(await c.rpc('trip_find', { p_code: 'ZZZZZ' + (2 + (i % 8)) })).status);
  assert.deepEqual(seen.slice(10), ['rate_limited', 'rate_limited']);
});

test('leaving: access ends, the trip passes on, and the last one out removes it', async () => {
  const t = newTrip();
  const c = ok(await org.rpc('trip_create', { p: t }));
  ok(await friend.rpc('trip_join', { p_code: c, p_member: 'spot', p_name: null, p_color: '#000' }));
  const k = ok(await org.rpc('trip_key', { p_trip: t.id }));
  ok(await org.rpc('trip_leave', { p_trip: t.id }));
  assert.equal(ok(await org.from('trips').select('id').eq('id', t.id)).length, 0);
  assert.equal(ok(await org.rpc('trip_reconnect', { p_trip: t.id, p_key: k })), null, 'the old key is dead');
  assert.equal(ok(await friend.from('trips').select('organiser_id').eq('id', t.id).single()).organiser_id, 'spot');
  ok(await friend.rpc('trip_leave', { p_trip: t.id }));
  assert.equal(ok(await friend.rpc('trip_find', { p_code: c })).status, 'not_found');
});
