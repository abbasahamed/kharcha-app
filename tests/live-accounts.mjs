/**
 * Privacy tests against the real database: npm run test:live
 * Makes two throwaway accounts and a guest, tries to cross the line in every way, then removes them.
 * Needs the Supabase CLI signed in. The admin key is read when needed and never saved.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { after, before, test } from 'node:test';
import { createClient } from '@supabase/supabase-js';

process.loadEnvFile('.env');
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_KEY;
const keys = JSON.parse(execFileSync('supabase', ['projects', 'api-keys', '--project-ref', new URL(url).host.split('.')[0], '-o', 'json'], { stdio: ['ignore', 'pipe', 'ignore'] }));
const list = Array.isArray(keys) ? keys : (keys.keys ?? keys.api_keys);
const adminKey = list.find((k) => k.name === 'service_role').api_key;
const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(url, adminKey, opts);
const client = () => createClient(url, key, opts);
const now = () => new Date().toISOString();
const ROW = {
  profiles: () => ({ id: 'me', name: 'Test', avatar_color: '#FFF', monthly_budget: 1, payday: '1', updated_at: now() }),
  expenses: () => ({ id: 'e1', amount: 10, category: 'food', date: '2026-01-01', updated_at: now() }),
  category_limits: () => ({ id: 'food', amount: 10, updated_at: now() }),
  bills: () => ({ id: 'b1', name: 'Rent', amount: 10, due_date: '2026-01-01', icon: 'home', color: '#FFF', updated_at: now() }),
  repeats: () => ({ id: 'r1', kind: 'expense', amount: 10, category: 'food', every: 'month', next_date: '2026-01-01', day: 1, updated_at: now() }),
  incomes: () => ({ id: 'i1', amount: 10, date: '2026-01-01', updated_at: now() }),
  goals: () => ({ id: 'g1', name: 'Phone', target: 10, saved: 1, color: '#FFF', updated_at: now() }),
};
const TABLES = Object.keys(ROW);
const people = [];
let a, b, guest;

async function person() {
  const email = `test-${randomBytes(6).toString('hex')}@example.com`;
  const password = randomBytes(12).toString('hex');
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  assert.ifError(error);
  people.push(data.user.id);
  const c = client();
  assert.ifError((await c.auth.signInWithPassword({ email, password })).error);
  return { c, id: data.user.id };
}
before(async () => {
  [a, b] = await Promise.all([person(), person()]);
  const c = client();
  const { data, error } = await c.auth.signInAnonymously();
  assert.ifError(error);
  people.push(data.user.id);
  guest = { c, id: data.user.id };
});
after(async () => {
  await admin.storage.from('avatars').remove([`${a?.id}/t.jpg`]);
  for (const id of people) await admin.auth.admin.deleteUser(id);
});

for (const t of TABLES)
  test(`${t}: only the owner can read or change a row`, async () => {
    assert.ifError((await a.c.from(t).insert(ROW[t]())).error);
    assert.equal((await a.c.from(t).select('*')).data.length, 1);
    assert.equal((await b.c.from(t).select('*')).data.length, 0, 'B reads nothing');
    assert.equal((await b.c.from(t).select('*').eq('user_id', a.id)).data.length, 0, 'even when asking for A');
    assert.ok((await b.c.from(t).insert({ ...ROW[t](), user_id: a.id, id: t === 'profiles' || t === 'category_limits' ? ROW[t]().id : 'x' })).error, 'B cannot write as A');
    assert.equal((await b.c.from(t).update({ updated_at: now() }).eq('user_id', a.id).select()).data.length, 0, 'B cannot change A');
    assert.ok((await a.c.from(t).update({ user_id: b.id }).eq('user_id', a.id)).error, 'A cannot give a row to B');
    assert.ok((await a.c.from(t).delete().eq('user_id', a.id)).error, 'nobody hard-deletes');
    assert.ok((await client().from(t).select('*')).error, 'logged out: refused');
  });

test('guests can store nothing', async () => {
  for (const t of TABLES) assert.ok((await guest.c.from(t).insert(ROW[t]())).error, t);
});

test('an older change does not overwrite a newer one', async () => {
  const save = (amount, updated_at) => b.c.from('expenses').upsert({ ...ROW.expenses(), id: 'race', amount, updated_at }, { onConflict: 'user_id,id' });
  assert.ifError((await save(2, now())).error);
  assert.ifError((await save(1, '2020-01-01T00:00:00Z')).error);
  assert.equal((await b.c.from('expenses').select('amount').eq('id', 'race').single()).data.amount, 2);
});

test('photos: private, one folder per person', async () => {
  const jpg = new Blob([Buffer.from([0xff, 0xd8, 0xff, 0xd9])], { type: 'image/jpeg' });
  const path = `${a.id}/t.jpg`;
  assert.ifError((await a.c.storage.from('avatars').upload(path, jpg)).error);
  assert.ifError((await a.c.storage.from('avatars').download(path)).error);
  assert.ok((await b.c.storage.from('avatars').download(path)).error, 'B cannot open it');
  assert.ok((await b.c.storage.from('avatars').upload(`${a.id}/b.jpg`, jpg)).error, 'B cannot add to it');
  assert.ok((await guest.c.storage.from('avatars').upload(`${guest.id}/g.jpg`, jpg)).error, 'guests cannot upload');
  assert.notEqual((await fetch(`${url}/storage/v1/object/public/avatars/${path}`)).status, 200, 'no public link');
});
