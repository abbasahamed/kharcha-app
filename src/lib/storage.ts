import type { PersistStorage, StorageValue } from 'zustand/middleware';

interface Kv {
  get: (k: string) => string | null;
  set: (k: string, v: string) => void;
  remove: (k: string) => void;
}

/**
 * Saves the store to the phone. Two things keep it from slowing taps down, without ever leaving data unsaved for later:
 * a change that touches nothing worth keeping isn't written, and several changes made by one tap are written once,
 * as soon as that tap's code finishes.
 */
export function savedOnce<T extends object>(kv: Kv): PersistStorage<T> {
  let done: T | undefined;
  let next: { name: string; value: StorageValue<T> } | undefined;
  const same = (a: T, b: T) => {
    const keys = Object.keys(b) as (keyof T)[];
    return keys.length === Object.keys(a).length && keys.every((k) => Object.is(a[k], b[k]));
  };
  const write = () => {
    if (!next) return;
    const { name, value } = next;
    next = undefined;
    if (done && same(done, value.state)) return;
    kv.set(name, JSON.stringify(value));
    done = value.state;
  };
  return {
    getItem: (name) => {
      write();
      const raw = kv.get(name);
      return raw ? (JSON.parse(raw) as StorageValue<T>) : null;
    },
    setItem: (name, value) => {
      if (!next) queueMicrotask(write);
      next = { name, value };
    },
    removeItem: (name) => {
      next = undefined;
      done = undefined;
      kv.remove(name);
    },
  };
}
