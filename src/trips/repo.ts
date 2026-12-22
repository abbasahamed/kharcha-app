import { session, supabase } from '../account/client';
import { uid } from '../lib/format';
import type { Member, OutRow, Settlement, TripBundle, TripExpense } from '../lib/types';
import { useApp } from '../store';
import { tripKeys } from './keys';
import { expenseRow, fromMember, outKey, settlementRow, toTrip } from './rows';
import { latestTrip, syncTrip } from './sync';

export type LookupResult =
  /** `mine`: this phone is already on the trip */
  { ok: true; bundle: TripBundle; mine?: boolean } | { ok: false; reason: 'not_found' | 'locked' | 'rate_limited' | 'offline' };

export const LOOKUP_MSG = {
  not_found: 'No trip with that code. Check for typos, or ask for a fresh one.',
  locked: 'This trip is locked, so nobody new can join. Ask the organiser to unlock it.',
  rate_limited: 'Too many tries. Wait a minute, then try again.',
  offline: 'Can’t reach Kharcha right now. Check your internet, then try again.',
};
const JOIN_MSG: Record<string, string> = { ...LOOKUP_MSG, claimed: 'Someone already took that spot. Pick another.', full: 'This trip is full.' };

type SplitInput = Pick<TripExpense, 'title' | 'amount' | 'kind' | 'paidBy' | 'splitAmong'>;

const now = () => new Date().toISOString();
const app = () => useApp.getState();
const get = (tripId: string): TripBundle => {
  const b = app().trips[tripId];
  if (!b) throw new Error('Trip not found');
  return b;
};

/** Changes this phone's copy at once, and queues the change for the others if the trip is shared. */
function change(tripId: string, edit: (b: TripBundle) => TripBundle, out: OutRow) {
  useApp.setState((s) => {
    const b = s.trips[tripId];
    if (!b) return s;
    const trips = { ...s.trips, [tripId]: edit(b) };
    if (!b.shared) return { trips };
    return { trips, tripOutbox: { ...s.tripOutbox, [tripId]: { ...s.tripOutbox[tripId], [outKey(out)]: out } } };
  });
  if (app().trips[tripId]?.shared) void syncTrip(tripId);
}

/** For the organiser's controls, which need the server's answer. */
async function ask<T>(f: () => PromiseLike<{ data: any; error: unknown }>): Promise<T> {
  let r: { data: any; error: unknown };
  try {
    await session();
    r = await f();
  } catch {
    throw new Error(LOOKUP_MSG.offline);
  }
  if (r.error) throw new Error((r.error as { code?: string }).code ? 'That didn’t work. Try again in a moment.' : LOOKUP_MSG.offline);
  return r.data;
}

const sharing = new Map<string, Promise<void>>();

/** Everything the trip screens can do to a trip. */
export const tripRepo = {
  /** Made on this phone first, so it works with no signal. It goes online when its invite is opened. */
  async createTrip(i: { name: string; startDate: string; endDate: string; currency: string; myName: string; myColor: string }) {
    const tripId = uid();
    const me: Member = { id: uid(), tripId, displayName: i.myName, color: i.myColor, deviceId: 'joined', joinedAt: now() };
    const b: TripBundle = {
      trip: { id: tripId, name: i.name, startDate: i.startDate, endDate: i.endDate, currency: i.currency, joinCode: '', locked: false, organiserMemberId: me.id },
      members: [me],
      expenses: [],
      settlements: [],
    };
    app()._putTrip(b);
    app()._setMyMember(tripId, me.id);
    return b;
  },

  /** Puts the trip online so it has a working code. Does nothing if it already is. */
  share(tripId: string): Promise<void> {
    const b = get(tripId);
    if (b.shared || b.left) return Promise.resolve();
    const going = sharing.get(tripId);
    if (going) return going;
    const p = (async () => {
      const mine = app().myMember[tripId];
      const code = await ask<string>(() =>
        supabase.rpc('trip_create', {
          p: {
            id: tripId,
            name: b.trip.name,
            start_date: b.trip.startDate,
            end_date: b.trip.endDate,
            currency: b.trip.currency,
            my_member: mine,
            members: b.members.map((m) => ({ id: m.id, name: m.displayName, color: m.color })),
          },
        }),
      );
      const at = now();
      useApp.setState((s) => {
        const cur = s.trips[tripId];
        if (!cur) return s;
        const out = [...cur.expenses.map((e) => expenseRow(e, at)), ...cur.settlements.map((x) => settlementRow(x, at))];
        return {
          trips: { ...s.trips, [tripId]: { ...cur, shared: true, trip: { ...cur.trip, joinCode: code, locked: false, organiserMemberId: mine } } },
          tripOutbox: { ...s.tripOutbox, [tripId]: Object.fromEntries(out.map((o) => [outKey(o), o])) },
        };
      });
      void syncTrip(tripId);
    })().finally(() => sharing.delete(tripId));
    sharing.set(tripId, p);
    return p;
  },

  async findByCode(code: string): Promise<LookupResult> {
    const here = Object.values(app().trips).find((x) => x.trip.joinCode === code && !x.left && app().myMember[x.trip.id]);
    if (here) return { ok: true, bundle: here, mine: true };
    let r: any;
    try {
      await session();
      const { data, error } = await supabase.rpc('trip_find', { p_code: code });
      if (error) throw error;
      r = data;
    } catch {
      return { ok: false, reason: 'offline' };
    }
    if (r.status !== 'ok') return { ok: false, reason: r.status };
    const bundle: TripBundle = { shared: true, trip: toTrip(r.trip), members: r.members.map(fromMember), expenses: [], settlements: [] };
    if (!r.my_member) return { ok: true, bundle };
    await syncTrip(bundle.trip.id);
    return { ok: true, bundle, mine: true };
  },

  async join(code: string, who: { claimMemberId?: string; name?: string }, color: string): Promise<string> {
    const r = await ask<any>(() => supabase.rpc('trip_join', { p_code: code, p_member: who.claimMemberId ?? null, p_name: who.name?.trim() ?? null, p_color: color }));
    if (r.status !== 'ok') throw new Error(JOIN_MSG[r.status] ?? 'Please try again.');
    // Joining again after leaving: start from the server's copy.
    useApp.setState((s) => {
      const trips = { ...s.trips };
      delete trips[r.trip_id];
      return { trips };
    });
    if (!(await syncTrip(r.trip_id)) || !app().trips[r.trip_id]) throw new Error('You’re in, but the trip couldn’t load. Check your internet and try again.');
    return r.trip_id;
  },

  async addSpot(tripId: string, name: string) {
    const b = get(tripId);
    const palette = ['#FF9EC4', '#C3B5FF', '#FFB36B', '#8EC5FF', '#7ED6A5', '#FFFFFF'];
    const m: Member = { id: uid(), tripId, displayName: name.trim(), color: palette[b.members.length % palette.length] };
    if (b.shared) {
      await ask(() => supabase.rpc('trip_add_spot', { p_trip: tripId, p_id: m.id, p_name: m.displayName, p_color: m.color }));
      await syncTrip(tripId);
    } else app()._putTrip({ ...b, members: [...b.members, m] });
  },

  async addExpense(tripId: string, e: SplitInput) {
    const full: TripExpense = { ...e, id: uid(), tripId, createdAt: now(), createdBy: app().myMember[tripId] ?? '' };
    change(tripId, (b) => ({ ...b, expenses: [full, ...b.expenses] }), expenseRow(full, now()));
    return full;
  },
  async editExpense(tripId: string, id: string, e: SplitInput) {
    const old = get(tripId).expenses.find((x) => x.id === id);
    if (!old) return;
    const full = { ...old, ...e };
    change(tripId, (b) => ({ ...b, expenses: b.expenses.map((x) => (x.id === id ? full : x)) }), expenseRow(full, now()));
  },
  async removeExpense(tripId: string, id: string) {
    const old = get(tripId).expenses.find((x) => x.id === id);
    if (old) change(tripId, (b) => ({ ...b, expenses: b.expenses.filter((x) => x.id !== id) }), expenseRow(old, now(), true));
  },

  async addSettlement(tripId: string, s: Pick<Settlement, 'from' | 'to' | 'amount'>) {
    const full: Settlement = { from: s.from, to: s.to, amount: s.amount, id: uid(), tripId, settledAt: now() };
    change(tripId, (b) => ({ ...b, settlements: [...b.settlements, full] }), settlementRow(full, now()));
  },
  async removeSettlement(tripId: string, id: string) {
    const old = app().trips[tripId]?.settlements.find((x) => x.id === id);
    if (old) change(tripId, (b) => ({ ...b, settlements: b.settlements.filter((x) => x.id !== id) }), settlementRow(old, now(), true));
  },

  async setLocked(tripId: string, locked: boolean) {
    await ask(() => supabase.rpc('trip_lock', { p_trip: tripId, p_locked: locked }));
    const b = get(tripId);
    app()._putTrip({ ...b, trip: { ...b.trip, locked } });
  },
  async regenerateCode(tripId: string) {
    const joinCode = await ask<string>(() => supabase.rpc('trip_new_code', { p_trip: tripId }));
    const b = get(tripId);
    app()._putTrip({ ...b, trip: { ...b.trip, joinCode } });
  },

  /** What this person paid or owed stays in their own past spending. */
  async leave(tripId: string) {
    const b = get(tripId);
    if (b.shared) {
      // Anything not sent yet goes first, so the others keep it.
      if (Object.keys(app().tripOutbox[tripId] ?? {}).length && !(await syncTrip(tripId))) throw new Error(LOOKUP_MSG.offline);
      await ask(() => supabase.rpc('trip_leave', { p_trip: tripId }));
      await tripKeys.drop(tripId).catch(() => {});
    }
    useApp.setState((s) => {
      const tripOutbox = { ...s.tripOutbox };
      delete tripOutbox[tripId];
      return { tripOutbox, trips: { ...s.trips, [tripId]: { ...s.trips[tripId], shared: false, left: true } } };
    });
    app().setActiveTrip(latestTrip());
  },
};
