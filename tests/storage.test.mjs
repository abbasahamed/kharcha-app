import assert from 'node:assert/strict';
import { test } from 'node:test';
import { savedOnce } from '../src/lib/storage.ts';

const setup = () => {
  const data = {};
  const log = [];
  const kv = { get: (k) => data[k] ?? null, set: (k, v) => (log.push(v), (data[k] = v)), remove: (k) => delete data[k] };
  return { data, log, s: savedOnce(kv) };
};
const tick = () => new Promise((r) => queueMicrotask(r));

test('several changes in one go are written once, with the last value', async () => {
  const { log, s } = setup();
  s.setItem('a', { state: { x: 1 }, version: 3 });
  s.setItem('a', { state: { x: 2 }, version: 3 });
  assert.equal(log.length, 0);
  await tick();
  assert.deepEqual(log.map((v) => JSON.parse(v)), [{ state: { x: 2 }, version: 3 }]);
});

test('a change to nothing that is kept is not written', async () => {
  const { log, s } = setup();
  const list = [1];
  s.setItem('a', { state: { list }, version: 3 });
  await tick();
  s.setItem('a', { state: { list }, version: 3 });
  await tick();
  assert.equal(log.length, 1);
  s.setItem('a', { state: { list: [1] }, version: 3 });
  await tick();
  assert.equal(log.length, 2);
});

test('reading sees a change that is still waiting, and removing drops it', async () => {
  const { data, s } = setup();
  s.setItem('a', { state: { x: 1 }, version: 3 });
  assert.equal(s.getItem('a').state.x, 1);
  s.setItem('a', { state: { x: 2 }, version: 3 });
  s.removeItem('a');
  await tick();
  assert.equal(data.a, undefined);
});

test('a write that fails is tried again on the next change', async () => {
  let fail = true;
  const got = [];
  const s = savedOnce({ get: () => null, set: (_k, v) => { if (fail) throw new Error('full'); got.push(v); }, remove() {} });
  const state = { x: 1 };
  s.setItem('a', { state, version: 3 });
  assert.throws(() => s.getItem('a'));
  fail = false;
  s.setItem('a', { state, version: 3 });
  await tick();
  assert.equal(got.length, 1);
});
