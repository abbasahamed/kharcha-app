import { SQLiteStorage } from 'expo-sqlite/kv-store';

/** Where the app's data lives on the phone. The web version is kv.web.ts. */
const db = new SQLiteStorage('kharcha.db');

export const kv = {
  get: (k: string) => db.getItemSync(k),
  set: (k: string, v: string) => db.setItemSync(k, v),
  remove: (k: string) => {
    db.removeItemSync(k);
  },
};
