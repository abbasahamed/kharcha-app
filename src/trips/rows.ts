import type { Member, OutRow, Settlement, TripBundle, TripExpense } from '../lib/types';

/** How shared trips look in the database, and back. No network, so it can be tested. */
type Row = Record<string, any>;
export interface TripRows {
  trip: Row;
  members: Row[];
  expenses: Row[];
  settlements: Row[];
}

const iso = (s: string) => new Date(s).toISOString();

export const fromMember = (r: Row): Member => ({
  id: r.id,
  tripId: r.trip_id,
  displayName: r.name,
  color: r.color,
  deviceId: r.claimed_at && !r.left_at ? 'joined' : undefined,
  joinedAt: r.claimed_at ?? undefined,
  left: !!r.left_at || undefined,
});
const fromExpense = (r: Row): TripExpense => ({
  id: r.id,
  tripId: r.trip_id,
  title: r.title,
  amount: Number(r.amount),
  kind: r.kind,
  paidBy: r.paid_by,
  splitAmong: r.split_among,
  createdBy: r.created_by ?? '',
  createdAt: iso(r.created_at),
});
const fromSettlement = (r: Row): Settlement => ({ id: r.id, tripId: r.trip_id, from: r.from_id, to: r.to_id, amount: Number(r.amount), settledAt: iso(r.settled_at) });

export const expenseRow = (e: TripExpense, at: string, deleted = false): OutRow => ({
  table: 'trip_expenses',
  row: {
    id: e.id,
    trip_id: e.tripId,
    title: e.title,
    amount: e.amount,
    kind: e.kind,
    paid_by: e.paidBy,
    split_among: e.splitAmong,
    created_by: e.createdBy || null,
    created_at: e.createdAt,
    updated_at: at,
    deleted_at: deleted ? at : null,
  },
});
export const settlementRow = (s: Settlement, at: string, deleted = false): OutRow => ({
  table: 'trip_settlements',
  row: { id: s.id, trip_id: s.tripId, from_id: s.from, to_id: s.to, amount: s.amount, settled_at: s.settledAt, updated_at: at, deleted_at: deleted ? at : null },
});
export const outKey = (o: OutRow) => `${o.table}/${o.row.id}`;

export const toTrip = (r: Row): TripBundle['trip'] => ({
  id: r.id,
  name: r.name,
  startDate: r.start_date,
  endDate: r.end_date,
  currency: r.currency,
  joinCode: r.join_code,
  locked: r.locked,
  organiserMemberId: r.organiser_id,
});

/** The trip as the server has it, with this phone's unsent changes on top. */
export function toBundle(server: TripRows, waiting: Record<string, OutRow> = {}): TripBundle {
  const mix = (rows: Row[], table: OutRow['table']) => {
    const byId = new Map(rows.filter((r) => !r.deleted_at).map((r) => [r.id as string, r]));
    for (const o of Object.values(waiting)) {
      if (o.table !== table) continue;
      if (o.row.deleted_at) byId.delete(o.row.id);
      else byId.set(o.row.id, o.row);
    }
    return [...byId.values()];
  };
  return {
    shared: true,
    trip: toTrip(server.trip),
    members: [...server.members].sort((a, b) => (a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : a.id < b.id ? -1 : 1)).map(fromMember),
    expenses: mix(server.expenses, 'trip_expenses')
      .map(fromExpense)
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0)),
    settlements: mix(server.settlements, 'trip_settlements')
      .map(fromSettlement)
      .sort((a, b) => (a.settledAt < b.settledAt ? -1 : a.settledAt > b.settledAt ? 1 : 0)),
  };
}
