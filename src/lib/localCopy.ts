import { kv } from './kv';

const KEY = 'kharcha-copies';
const DAYS = 30;
interface Copy {
  savedAt: string;
  data: unknown;
}
const read = (): Copy[] => {
  try {
    return JSON.parse(kv.get(KEY) ?? '[]');
  } catch {
    return [];
  }
};
const fresh = (c: Copy) => Date.now() - Date.parse(c.savedAt) < DAYS * 86400000;

/** Keeps this phone's data for 30 days before a login changes it. */
export function saveLocalCopy(data: unknown) {
  kv.set(KEY, JSON.stringify([...read().filter(fresh), { savedAt: new Date().toISOString(), data }]));
}
export function dropOldCopies() {
  const all = read();
  const keep = all.filter(fresh);
  if (keep.length === all.length) return;
  if (keep.length) kv.set(KEY, JSON.stringify(keep));
  else kv.remove(KEY);
}
