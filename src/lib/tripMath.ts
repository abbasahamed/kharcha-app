import type { Member, Settlement, TripBundle, TripExpense } from './types';

export interface ShareLine {
  memberId: string;
  share: number;
}

/**
 * Equal split in whole units. Any remainder is absorbed by the payer
 * ("put any 1-rupee remainder on the payer").
 */
export function splitExpense(e: Pick<TripExpense, 'amount' | 'paidBy' | 'splitAmong'>): ShareLine[] {
  const n = e.splitAmong.length;
  if (!n) return [];
  const each = Math.floor(e.amount / n);
  const rem = e.amount - each * n;
  return e.splitAmong.map((m) => ({ memberId: m, share: each + (m === e.paidBy ? rem : 0) }));
}

/** Net per member: positive = owed, negative = owes. Settlements applied when given. */
export function computeNets(members: Member[], expenses: TripExpense[], settlements: Settlement[] = []) {
  const net: Record<string, number> = {};
  const share: Record<string, number> = {};
  members.forEach((m) => {
    net[m.id] = 0;
    share[m.id] = 0;
  });
  let total = 0;
  for (const e of expenses) {
    total += e.amount;
    net[e.paidBy] = (net[e.paidBy] ?? 0) + e.amount;
    const lines = splitExpense(e);
    // If the payer is not in the split, they still absorb any remainder.
    const assigned = lines.reduce((a, l) => a + l.share, 0);
    if (assigned !== e.amount) net[e.paidBy] -= e.amount - assigned;
    for (const l of lines) {
      net[l.memberId] = (net[l.memberId] ?? 0) - l.share;
      share[l.memberId] = (share[l.memberId] ?? 0) + l.share;
    }
  }
  for (const s of settlements) {
    net[s.from] = (net[s.from] ?? 0) + s.amount;
    net[s.to] = (net[s.to] ?? 0) - s.amount;
  }
  return { net, share, total };
}

export interface Transfer {
  from: string;
  to: string;
  amount: number;
}

/** Fewest transfers: repeatedly match the largest debtor with the largest creditor. */
export function settleUp(net: Record<string, number>): Transfer[] {
  const cred = Object.entries(net)
    .map(([id, v]) => ({ id, v: Math.round(v) }))
    .filter((x) => x.v > 0);
  const debt = Object.entries(net)
    .map(([id, v]) => ({ id, v: -Math.round(v) }))
    .filter((x) => x.v > 0);
  const out: Transfer[] = [];
  while (cred.length && debt.length) {
    cred.sort((a, b) => b.v - a.v);
    debt.sort((a, b) => b.v - a.v);
    const c = cred[0];
    const d = debt[0];
    const pay = Math.min(c.v, d.v);
    if (pay > 0) out.push({ from: d.id, to: c.id, amount: pay });
    c.v -= pay;
    d.v -= pay;
    if (c.v <= 0) cred.shift();
    if (d.v <= 0) debt.shift();
  }
  return out;
}

export function tripSummary(b: TripBundle, myId?: string) {
  const { net, share, total } = computeNets(b.members, b.expenses, b.settlements);
  const plan = settleUp(net);
  return {
    total,
    net,
    share,
    plan,
    myShare: myId ? share[myId] ?? 0 : 0,
    myNet: myId ? Math.round(net[myId] ?? 0) : 0,
  };
}
