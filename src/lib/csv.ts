import { CAT } from './categories';
import type { Expense, Income, TripBundle } from './types';

/** A cell that spreadsheets show as typed: quoted when needed, and never run as a formula. */
export function cell(v: string | number): string {
  if (typeof v === 'number') return String(v);
  const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** Everything spent and received, newest first. Trip rows are this person's counted share. */
export function toCsv(expenses: Expense[], incomes: Income[], trips: Record<string, TripBundle>): string {
  const rows = [
    ...expenses.map((e) => [e.date, e.tripId ? 'Trip' : 'Expense', CAT[e.category].name, e.note ?? '', e.tripId ? (trips[e.tripId]?.trip.name ?? '') : '', e.amount]),
    ...incomes.map((i) => [i.date, 'Income', '', i.note ?? '', '', i.amount]),
  ].sort((a, b) => (a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : 0));
  // The mark at the start makes Excel read ₹ and other letters correctly.
  return '\uFEFF' + [['Date', 'Type', 'Category', 'Note', 'Trip', 'Amount (INR)'], ...rows].map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
}
