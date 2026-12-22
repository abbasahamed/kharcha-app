import { useEffect } from 'react';
import { create } from 'zustand';
import { accountsReady, session, supabase } from '../account/client';
import type { OutRow } from '../lib/types';
import { useApp } from '../store';
import { tripKeys } from './keys';
import { outKey, toBundle, type TripRows } from './rows';

/**
 * Keeps shared trips the same on everyone's phones. Screens read this phone's copy; changes wait in
 * the outbox until they are sent, so everything works with no signal.
 */

/** Trips whose last try to reach the server failed. */
export const useTripStatus = create<{ failed: Record<string, boolean> }>(() => ({ failed: {} }));

const PAGE = 1000;
async function all(table: string, tripId: string): Promise<Record<string, any>[]> {
  const out: Record<string, any>[] = [];
  for (let at = 0; ; at += PAGE) {
    let q = supabase.from(table).select('*').eq('trip_id', tripId);
    if (table !== 'trip_members') q = q.is('deleted_at', null);
    const { data, error } = await q.order('id').range(at, at + PAGE - 1);
    if (error) throw error;
    out.push(...data);
    if (data.length < PAGE) return out;
  }
}

async function fetchTrip(tripId: string): Promise<TripRows | null> {
  const [trip, members, expenses, settlements] = await Promise.all([
    supabase.from('trips').select('*').eq('id', tripId).maybeSingle(),
    all('trip_members', tripId),
    all('trip_expenses', tripId),
    all('trip_settlements', tripId),
  ]);
  if (trip.error) throw trip.error;
  return trip.data && { trip: trip.data, members, expenses, settlements };
}

/** Which member this login is on the trip. After a login change, the phone's key gets it back in. */
async function whoAmI(tripId: string): Promise<string | null> {
  const { data, error } = await supabase.from('trip_access').select('member_id').eq('trip_id', tripId).maybeSingle();
  if (error) throw error;
  const key = await tripKeys.get(tripId);
  if (data) {
    if (!key) {
      const made = await supabase.rpc('trip_key', { p_trip: tripId });
      if (made.data) await tripKeys.set(tripId, made.data);
    }
    return data.member_id;
  }
  if (!key) return null;
  const back = await supabase.rpc('trip_reconnect', { p_trip: tripId, p_key: key });
  if (back.error) throw back.error;
  return back.data;
}

async function send(tripId: string) {
  const box = useApp.getState().tripOutbox[tripId] ?? {};
  const sent: OutRow[] = [];
  for (const table of ['trip_expenses', 'trip_settlements'] as const) {
    const rows = Object.values(box).filter((o) => o.table === table);
    if (!rows.length) continue;
    const put = (r: OutRow[]) => supabase.from(table).upsert(r.map((o) => o.row), { onConflict: 'trip_id,id' });
    const { error } = await put(rows);
    if (!error) sent.push(...rows);
    else if (!error.code) throw error; // no connection
    // One change the server won't take must not hold up the others. It stays in the outbox.
    else for (const r of rows) if (!(await put([r])).error) sent.push(r);
  }
  if (!sent.length) return;
  useApp.setState((s) => {
    const left = { ...s.tripOutbox[tripId] };
    // Changed again meanwhile? Then the newer change still has to go.
    for (const o of sent) if (left[outKey(o)] === o) delete left[outKey(o)];
    return { tripOutbox: { ...s.tripOutbox, [tripId]: left } };
  });
}

async function run(tripId: string): Promise<boolean> {
  try {
    await session();
    const mine = await whoAmI(tripId);
    const known = useApp.getState().trips[tripId];
    if (!mine) {
      // Left on another phone, or the trip was closed. This copy stays, for past spending.
      if (known?.shared) useApp.getState()._putTrip({ ...known, shared: false, left: true });
      return true;
    }
    await send(tripId);
    const rows = await fetchTrip(tripId);
    if (rows)
      useApp.setState((s) => {
        // left on this phone while the answer was on its way
        if (known && !s.trips[tripId]?.shared) return s;
        return { trips: { ...s.trips, [tripId]: toBundle(rows, s.tripOutbox[tripId]) }, myMember: { ...s.myMember, [tripId]: mine } };
      });
    useTripStatus.setState((s) => ({ failed: { ...s.failed, [tripId]: false } }));
    return true;
  } catch {
    useTripStatus.setState((s) => ({ failed: { ...s.failed, [tripId]: true } }));
    return false;
  }
}

const running = new Map<string, Promise<boolean>>();
const again = new Set<string>();

/** Sends and fetches one trip. Calls during a run lead to exactly one more run. */
export function syncTrip(tripId: string): Promise<boolean> {
  const now = running.get(tripId);
  if (now) {
    again.add(tripId);
    return now;
  }
  const p = run(tripId).then((ok) => {
    running.delete(tripId);
    if (again.delete(tripId)) return syncTrip(tripId);
    return ok;
  });
  running.set(tripId, p);
  return p;
}

/** Every trip this login belongs to, including ones joined on another phone. */
export async function syncTrips(): Promise<void> {
  if (!accountsReady) return;
  const shared = () =>
    Object.values(useApp.getState().trips)
      .filter((b) => b.shared)
      .map((b) => b.trip.id);
  try {
    // Nobody gets a guest login just for opening the app.
    if (!shared().length && !(await supabase.auth.getSession()).data.session) return;
    await session();
    const { data, error } = await supabase.from('trip_access').select('trip_id');
    if (error) return;
    await Promise.all([...new Set([...shared(), ...data.map((r) => r.trip_id as string)])].map(syncTrip));
    const s = useApp.getState();
    if (!s.activeTripId || !s.trips[s.activeTripId] || s.trips[s.activeTripId].left) s.setActiveTrip(latestTrip());
  } catch {
    // no signal; tried again when the app is next opened or online
  }
}

/** The trip to show when none is picked: the one that starts last, unless it ended over a week ago. */
export function latestTrip(): string | undefined {
  const week = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
  return Object.values(useApp.getState().trips)
    .filter((b) => !b.left && b.trip.endDate >= week)
    .sort((a, b) => (a.trip.startDate < b.trip.startDate ? 1 : -1))[0]?.trip.id;
}

/** While a trip is on screen, others' changes appear within a moment. */
export function useTripLive(tripId?: string, shared?: boolean) {
  useEffect(() => {
    if (!tripId || !shared || !accountsReady) return;
    let on = true;
    let channel: ReturnType<typeof supabase.channel> | undefined;
    void syncTrip(tripId).then(() => {
      if (!on) return;
      channel = supabase
        .channel(`trip-${tripId}-${Math.random().toString(36).slice(2)}`)
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'trips', filter: `id=eq.${tripId}` }, () => void syncTrip(tripId))
        .subscribe();
    });
    // In case the live connection is blocked or dropped.
    const timer = setInterval(() => void syncTrip(tripId), 20_000);
    return () => {
      on = false;
      clearInterval(timer);
      if (channel) void supabase.removeChannel(channel);
    };
  }, [tripId, shared]);
}
