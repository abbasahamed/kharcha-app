import { AppState, Platform } from 'react-native';
import { dropOldCopies, saveLocalCopy } from '../lib/localCopy';
import { readPhoto, storePhoto } from '../lib/photo';
import { useApp } from '../store';
import { syncTrips } from '../trips/sync';
import { accountsReady, supabase } from './client';
import { applyRows, emptyRows, joinAccount, LISTS, markSent, SPEC, TABLES, unsent, type Personal, type Row, type Rows } from './merge';
import { signedIn, syncState, useAccount } from './store';

/**
 * Background backup. Screens only ever read this phone's data; this file copies changes to the
 * account and brings changes back. Any failure is quiet and retried later.
 */
const PAGE = 1000;
const BATCH = 500;

const personal = (): Personal => {
  const { profile, expenses, limits, bills, repeats, incomes, goals, deleted } = useApp.getState();
  return { profile, expenses, limits, bills, repeats, incomes, goals, deleted };
};

async function pull(since?: string): Promise<{ rows: Rows; cursor?: string }> {
  const rows = emptyRows();
  let cursor = since;
  // Look back a little, in case two phones saved at the same moment.
  const from = since ? new Date(Date.parse(since) - 60_000).toISOString() : undefined;
  await Promise.all(
    TABLES.map(async (t) => {
      for (let at = 0; ; at += PAGE) {
        let q = supabase.from(t).select('*').order('synced_at').order('id').range(at, at + PAGE - 1);
        if (from) q = q.gt('synced_at', from);
        const { data, error } = await q;
        if (error) throw error;
        rows[t].push(...(data as Row[]));
        if (data.length < PAGE) break;
      }
    }),
  );
  for (const t of TABLES) for (const r of rows[t]) if (r.synced_at && (!cursor || Date.parse(r.synced_at) > Date.parse(cursor))) cursor = r.synced_at;
  return { rows, cursor };
}

async function push(owner: string) {
  const rows = unsent(personal(), syncState.value.sent);
  for (const t of TABLES)
    for (let i = 0; i < rows[t].length; i += BATCH) {
      const part = rows[t].slice(i, i + BATCH);
      const { error } = await supabase.from(t).upsert(part, { onConflict: 'user_id,id' });
      if (error) throw error;
      if (syncState.value.owner !== owner) return;
      syncState.set({ sent: { ...syncState.value.sent, ...Object.fromEntries(part.map((r) => [`${t}/${r.id}`, r.updated_at])) } });
    }
}

async function sendPhoto(owner: string) {
  const p = useApp.getState().profile;
  if (!p?.photoUri || p.photoPath) return;
  const path = `${owner}/${Date.now()}.jpg`;
  const { error } = await supabase.storage.from('avatars').upload(path, await readPhoto(p.photoUri), { contentType: 'image/jpeg' });
  if (error) throw error;
  const now = useApp.getState().profile;
  if (now?.photoUri === p.photoUri) useApp.setState({ profile: { ...now, photoPath: path, updatedAt: new Date().toISOString() } });
}

async function fetchPhoto() {
  const p = useApp.getState().profile;
  if (!p?.photoPath || p.photoUri) return;
  const { data, error } = await supabase.storage.from('avatars').download(p.photoPath);
  if (error) throw error;
  const uri = await storePhoto(await new Response(data).arrayBuffer());
  const now = useApp.getState().profile;
  if (now?.photoPath === p.photoPath) useApp.setState({ profile: { ...now, photoUri: uri } });
}

const quiet = (p: Promise<unknown>) => p.catch(() => {});

let running: Promise<boolean> | null = null;
let again = false;

/** Sends and fetches changes. Resolves to false if it couldn't finish. */
export function syncNow(): Promise<boolean> {
  if (running) {
    again = true;
    return running;
  }
  const owner = useAccount.getState().account?.userId;
  if (!signedIn() || !owner || syncState.value.owner !== owner) return Promise.resolve(false);
  running = (async () => {
    try {
      await quiet(sendPhoto(owner)); // a photo problem must not hold up the money
      await push(owner);
      const { rows, cursor } = await pull(syncState.value.cursor);
      if (syncState.value.owner !== owner) return false;
      if (TABLES.some((t) => rows[t].length)) {
        const next = applyRows(personal(), rows);
        useApp.setState({ ...next, onboarded: useApp.getState().onboarded || !!next.profile });
        syncState.set({ sent: markSent(syncState.value.sent, next, rows) });
      }
      const lastSyncedAt = new Date().toISOString();
      syncState.set({ cursor, lastSyncedAt });
      useAccount.setState((s) => (s.account ? { account: { ...s.account, lastSyncedAt } } : s));
      await quiet(fetchPhoto());
      return true;
    } catch {
      return false;
    }
  })();
  return running.then((ok) => {
    running = null;
    if (again) {
      again = false;
      later();
    }
    return ok;
  });
}

let timer: ReturnType<typeof setTimeout> | undefined;
function later(ms = 2500) {
  clearTimeout(timer);
  timer = setTimeout(() => {
    syncNow().then((ok) => {
      if (!ok && signedIn()) later(60_000);
    });
  }, ms);
}

/** Sends the person through Setup, starting from what this phone already knew. */
function askSetup() {
  const draft = useApp.getState().profile;
  syncState.set({ draft });
  useApp.setState({ profile: undefined, onboarded: false });
}

/** Connects this phone's data to an account that just signed up or logged in. False if the person backed out. */
export async function attach(userId: string, how: 'signup' | 'login'): Promise<boolean> {
  if (syncState.value.owner === userId) {
    later(0);
    void syncTrips();
    return true;
  }
  if (how === 'signup') {
    // A brand new account: this phone's expenses go with it, but the person is asked who they are.
    syncState.reset(userId);
    askSetup();
    later(0);
    void syncTrips();
    return true;
  }
  const { rows, cursor } = await pull();
  const s = useApp.getState();
  const count = s.expenses.length;
  const trips = Object.values(s.trips).filter((b) => !b.left).length;
  const more = s.incomes.length + s.goals.length + s.repeats.length > 0;
  let choice: 'add' | 'account' | 'cancel' = 'add';
  if (count || trips || more) {
    choice = await new Promise((answer) => useAccount.setState({ ask: { count, trips, answer } }));
    useAccount.setState({ ask: undefined });
    if (choice === 'cancel') return false;
  }
  const local = personal();
  if (local.profile || count || trips) saveLocalCopy({ ...local, trips: s.trips, myMember: s.myMember, tripOutbox: s.tripOutbox });
  const next = joinAccount(local, rows, choice);
  syncState.reset(userId);
  syncState.set({ cursor, sent: markSent({}, next, rows) });
  useApp.setState({ ...next, onboarded: !!next.profile });
  // Another person's account must not pick up the trips on this phone.
  if (choice === 'account') useApp.setState({ trips: {}, myMember: {}, keepSeparate: {}, tripOutbox: {}, activeTripId: undefined });
  if (!rows.profiles.length) askSetup(); // the account never finished Setup
  later(0);
  void syncTrips();
  return true;
}

let started = false;
/** Called once at launch: restores the login and keeps the backup going. */
export function startAccounts() {
  if (started || !accountsReady) return;
  started = true;
  dropOldCopies();
  supabase.auth.onAuthStateChange((event, session) => {
    const u = session?.user;
    if (event === 'INITIAL_SESSION' && u && !u.is_anonymous && syncState.value.owner !== u.id) {
      // The app was closed partway through logging in, before this phone's data was matched to the account.
      setTimeout(() => supabase.auth.signOut({ scope: 'local' }), 0);
      return;
    }
    useAccount.setState({
      account: u && {
        userId: u.id,
        isAnonymous: !!u.is_anonymous,
        email: u.email || undefined,
        provider: u.app_metadata?.provider === 'google' ? 'google' : 'email',
        lastSyncedAt: syncState.value.owner === u.id ? syncState.value.lastSyncedAt : undefined,
      },
    });
    if (u && !u.is_anonymous) later(500);
  });
  useApp.subscribe((s, was) => {
    if (s.profile !== was.profile || s.deleted !== was.deleted || LISTS.some((t) => s[SPEC[t].key] !== was[SPEC[t].key])) later();
  });
  AppState.addEventListener('change', (s) => {
    if (s !== 'active') return;
    later(300);
    void syncTrips();
  });
  if (Platform.OS === 'web')
    window.addEventListener('online', () => {
      later(300);
      void syncTrips();
    });
  void syncTrips();
}
