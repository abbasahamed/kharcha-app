import * as SecureStore from 'expo-secure-store';

/** Login session storage in the phone's keystore. Values are split up because each entry should stay under 2 KB. */
const PART = 1800;
const key = (k: string, i: number | 'n') => `${k.replace(/[^\w.-]/g, '_')}.${i}`;

export const secret = {
  async getItem(k: string) {
    const n = Number(await SecureStore.getItemAsync(key(k, 'n')));
    if (!n) return null;
    const parts = await Promise.all(Array.from({ length: n }, (_, i) => SecureStore.getItemAsync(key(k, i))));
    return parts.some((p) => p === null) ? null : parts.join('');
  },
  async setItem(k: string, v: string) {
    const before = Number(await SecureStore.getItemAsync(key(k, 'n'))) || 0;
    const n = Math.ceil(v.length / PART);
    for (let i = 0; i < n; i++) await SecureStore.setItemAsync(key(k, i), v.slice(i * PART, (i + 1) * PART));
    await SecureStore.setItemAsync(key(k, 'n'), String(n));
    for (let i = n; i < before; i++) await SecureStore.deleteItemAsync(key(k, i));
  },
  async removeItem(k: string) {
    const n = Number(await SecureStore.getItemAsync(key(k, 'n'))) || 0;
    await SecureStore.deleteItemAsync(key(k, 'n'));
    for (let i = 0; i < n; i++) await SecureStore.deleteItemAsync(key(k, i));
  },
};
