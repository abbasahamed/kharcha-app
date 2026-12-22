import { createClient, processLock } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';
import { secret } from '../lib/secret';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const key = process.env.EXPO_PUBLIC_SUPABASE_KEY ?? '';

/** False when the app was built without a Supabase project. Everything except accounts still works. */
export const accountsReady = !!url && !!key;

export const supabase = createClient(url || 'http://localhost', key || 'none', {
  auth: { storage: secret, persistSession: true, autoRefreshToken: accountsReady, detectSessionInUrl: false, flowType: 'pkce', ...(Platform.OS === 'web' ? null : { lock: processLock }) },
});

if (accountsReady && Platform.OS !== 'web')
  AppState.addEventListener('change', (s) => (s === 'active' ? supabase.auth.startAutoRefresh() : supabase.auth.stopAutoRefresh()));

// Trips work without an account, through a guest login. Signing up later keeps that login's ID.
let flight: Promise<string> | undefined;
/** Above zero while someone is signing up, logging in or out, when a new guest would get in the way. */
let busy = 0;

export async function guest(): Promise<string> {
  flight ??= supabase.auth
    .signInAnonymously()
    .then(({ data, error }) => {
      if (error) throw error;
      return data.user!.id;
    })
    .finally(() => (flight = undefined));
  return flight;
}

/** The current login's ID, starting a guest login if there is none. */
export async function session(): Promise<string> {
  if (!accountsReady) throw new Error('No server');
  const { data, error } = await supabase.auth.getSession();
  // A login that couldn't be refreshed (no signal) is still a login: never replace it with a guest.
  if (error) throw error;
  if (data.session) return data.session.user.id;
  if (busy) throw new Error('Busy');
  return guest();
}

/** Runs an account step with no guest login starting underneath it. */
export async function alone<T>(f: () => Promise<T>): Promise<T> {
  busy++;
  try {
    await flight?.catch(() => {});
    return await f();
  } finally {
    busy--;
  }
}

/** Google can only be offered once it is set up in Supabase. */
export async function googleReady(): Promise<boolean> {
  const r = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } });
  return !!(await r.json()).external?.google;
}
