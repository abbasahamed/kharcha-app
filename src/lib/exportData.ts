import { useApp } from '../store';
import { notify } from './alert';
import { toCsv } from './csv';
import { todayISO } from './format';
import { saveFile } from './saveFile';
import { countedExpenses } from './summary';

export async function exportSpending() {
  const s = useApp.getState();
  try {
    await saveFile(`kharcha-${todayISO()}.csv`, toCsv(countedExpenses(s), s.incomes, s.trips), 'text/csv');
  } catch {
    notify('Couldn’t export', 'The file couldn’t be made. Please try again.');
  }
}
