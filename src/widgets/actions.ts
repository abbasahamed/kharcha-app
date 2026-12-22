import { MAIN_CATS } from '../lib/categories';
import { todayISO } from '../lib/format';
import { activeTripSummary } from '../lib/summary';
import type { CategoryId } from '../lib/types';
import { useApp } from '../store';
import { tripRepo } from '../trips/repo';
import { BUDGET_VIEWS, nextView, QUICK_AMOUNTS, quickModel, SMALL_VIEWS } from './model';

/**
 * Every tap a widget can send. Each one re-checks the current data first, so a
 * double tap, or a tap on a widget that hasn't redrawn yet, never applies twice.
 */
export async function runWidgetAction(action: string, data: Record<string, unknown> = {}) {
  const s = useApp.getState();
  const id = typeof data.id === 'string' ? data.id : '';
  switch (action) {
    case 'SMALL_NEXT':
      return s.patchWidget({ smallView: nextView(SMALL_VIEWS, s.widget.smallView) });
    case 'BUDGET_NEXT':
      return s.patchWidget({ budgetView: nextView<string>(BUDGET_VIEWS, s.widget.budgetView) as 'month' | CategoryId });
    case 'PICK_DAY':
      return s.patchWidget({ selectedDay: id });

    case 'QUICK_CATEGORY':
      if (MAIN_CATS.includes(id as CategoryId)) s.patchWidget({ quickCategory: id as CategoryId });
      return;
    case 'QUICK_AMOUNT': {
      const v = Number(data.value);
      if (QUICK_AMOUNTS.includes(v)) s.patchWidget({ quickAmount: s.widget.quickAmount === v ? 0 : v });
      return;
    }
    case 'QUICK_LOG': {
      const { quickAmount, quickCategory } = s.widget;
      if (!quickAmount || quickModel(s).logged) return;
      const e = s.addExpense({ amount: quickAmount, category: quickCategory, date: todayISO() });
      return s.patchWidget({ lastQuickAddExpenseId: e.id, quickAmount: 0 });
    }
    case 'QUICK_UNDO':
      if (s.widget.lastQuickAddExpenseId !== id) return;
      s.removeExpense(id);
      return s.patchWidget({ lastQuickAddExpenseId: undefined });
    case 'QUICK_AGAIN':
      return s.patchWidget({ lastQuickAddExpenseId: undefined, quickAmount: 0 });

    case 'BILL_PAID':
      return s.setBillPaid(id, data.paid === true);
    case 'BILLS_UNDO':
      return String(data.ids ?? '')
        .split(',')
        .forEach((b) => s.setBillPaid(b, false));

    case 'TRIP_SETTLE': {
      const t = activeTripSummary(s);
      const p = t?.sum.plan.find((x) => x.from === data.from && x.to === data.to && x.amount === data.amount);
      if (!t || !p || (p.from !== t.me && p.to !== t.me)) return;
      const tripId = t.bundle.trip.id;
      await tripRepo.addSettlement(tripId, p);
      const made = useApp.getState().trips[tripId].settlements.at(-1);
      if (!made) return;
      const prev = s.widget.settled;
      const ids = prev?.day === todayISO() && prev.tripId === tripId ? prev.ids : [];
      return s.patchWidget({ settled: { day: todayISO(), tripId, ids: [...ids, made.id] } });
    }
    case 'TRIP_UNSETTLE': {
      const mine = s.widget.settled;
      if (!mine?.ids.includes(id)) return;
      await tripRepo.removeSettlement(mine.tripId, id);
      return s.patchWidget({ settled: { ...mine, ids: mine.ids.filter((x) => x !== id) } });
    }
    case 'TRIP_UNDO_ALL': {
      const mine = s.widget.settled;
      if (!mine) return;
      for (const x of mine.ids) await tripRepo.removeSettlement(mine.tripId, x);
      return s.patchWidget({ settled: undefined });
    }
  }
}
