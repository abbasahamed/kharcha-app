import { create } from 'zustand';
import { kv } from '../lib/kv';
import type { Profile } from '../lib/types';
import type { Sent } from './merge';

export interface Account {
  /** Same ID before and after signing up. */
  userId: string;
  isAnonymous: boolean;
  email?: string;
  provider?: 'email' | 'google';
  lastSyncedAt?: string;
}

/** What this phone knows about its account. Saved outside the login session, which lives in secure storage. */
interface SyncState {
  /** whose data is on this phone */
  owner?: string;
  sent: Sent;
  /** This phone's earlier details, offered as a starting point when a new account goes through Setup. */
  draft?: Profile;
  cursor?: string;
  lastSyncedAt?: string;
}

const KEY = 'kharcha-sync';
const load = (): SyncState => {
  try {
    return { sent: {}, ...JSON.parse(kv.get(KEY) ?? '{}') };
  } catch {
    return { sent: {} };
  }
};

export const syncState = {
  value: load(),
  set(p: Partial<SyncState>) {
    this.value = { ...this.value, ...p };
    kv.set(KEY, JSON.stringify(this.value));
  },
  reset(owner?: string) {
    this.value = { owner, sent: {} };
    kv.set(KEY, JSON.stringify(this.value));
  },
};

/** Sign up in progress. In memory only: the password is never written anywhere. */
export interface PendingSignUp {
  email: string;
  password: string;
  sentAt: number;
  /** The email already has an account; its owner was emailed and this screen gives nothing away. */
  taken: boolean;
}

interface AccountStore {
  account?: Account;
  pending?: PendingSignUp;
  /** Open while asking what to do with this phone's expenses. */
  ask?: { count: number; trips: number; answer: (a: 'add' | 'account' | 'cancel') => void };
}
export const useAccount = create<AccountStore>(() => ({}));

export const signedIn = () => {
  const a = useAccount.getState().account;
  return !!a && !a.isAnonymous;
};
