import { CAT } from './categories';
import type { Expense } from './types';

/** True when every word typed is in the note or category, or starts the amount. */
export function matches(e: Expense, q: string): boolean {
  const text = `${e.note ?? ''} ${CAT[e.category].name} ${e.tripId ? 'trip' : ''}`.toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => text.includes(w) || (/^[₹\d,.]+$/.test(w) && String(e.amount).startsWith(w.replace(/[₹,]/g, ''))));
}
