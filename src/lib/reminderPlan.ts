import { addDays, fromISO, money, nextDate, toISO } from './format';
import type { Bill } from './types';

export interface Reminder {
  id: string;
  at: Date;
  title: string;
  body: string;
}

/** One reminder at 9 in the morning, the day before each bill, for its next two dates. */
export function planReminders(bills: Bill[], now: Date, hideAmounts = false): Reminder[] {
  const out: Reminder[] = [];
  for (const b of bills) {
    let due = b.dueDate;
    for (let i = 0; i < 2; i++) {
      const at = addDays(fromISO(due), -1);
      at.setHours(9, 0, 0, 0);
      if (at > now && !(i === 0 && b.paidAt))
        out.push({
          id: `bill-${b.id}-${due}`,
          at,
          title: `${b.name} is due tomorrow`,
          body: `${hideAmounts ? 'It' : money(b.amount)} ${b.autopay ? 'goes out by itself. Keep enough in your account.' : 'to pay. Tap to mark it paid when you’re done.'}`.replace(/^It to pay\. /, ''),
        });
      due = nextDate(due, b.every ?? 'month', b.dueDay ?? fromISO(b.dueDate).getDate());
    }
  }
  // Phones limit how many can wait at once; the soonest matter most.
  return out.sort((a, b) => a.at.getTime() - b.at.getTime()).slice(0, 50);
}
export const planKey = (list: Reminder[]) => list.map((r) => `${r.id}@${toISO(r.at)}|${r.title}|${r.body}`).join('\n');
