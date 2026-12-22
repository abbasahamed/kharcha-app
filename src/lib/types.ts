export type CategoryId = 'food' | 'groceries' | 'travel' | 'bills' | 'shopping' | 'fun' | 'study' | 'health' | 'other';
export type Payday = '1' | '5' | '10' | 'varies';

export interface Profile {
  name: string;
  photoUri?: string;
  avatarColor: string;
  dob?: string;
  /** Whole rupees. All amounts in the app are whole currency units (decimals allowed on personal expenses). */
  monthlyBudget: number;
  payday: Payday;
  watchedCategories: CategoryId[];
  currency: string;
  /** where the photo is stored in the account's private storage */
  photoPath?: string;
  updatedAt?: string;
}

export interface Expense {
  id: string;
  amount: number;
  category: CategoryId;
  note?: string;
  date: string;
  tripId?: string;
  updatedAt?: string;
}

export interface CategoryLimit {
  category: CategoryId;
  limit: number;
  updatedAt?: string;
}

export type BillEvery = 'week' | 'month' | 'quarter' | 'year';

export interface Bill {
  id: string;
  name: string;
  amount: number;
  dueDate: string;
  icon: string;
  color: string;
  autopay: boolean;
  paidAt?: string;
  /** missing = monthly */
  every?: BillEvery;
  /** Day of the month it falls on, so the 31st survives shorter months. */
  dueDay?: number;
  updatedAt?: string;
}

/** An expense or income that logs itself. */
export interface Repeat {
  id: string;
  kind: 'expense' | 'income';
  amount: number;
  category: CategoryId;
  note?: string;
  every: 'week' | 'month';
  /** the next date it will be logged */
  next: string;
  day: number;
  updatedAt?: string;
}

export interface Income {
  id: string;
  amount: number;
  note?: string;
  date: string;
  updatedAt?: string;
}

export interface Goal {
  id: string;
  name: string;
  target: number;
  saved: number;
  color: string;
  updatedAt?: string;
}

/** Everything personal that comes as a list, by its table in the account. */
export interface Lists {
  expenses: Expense;
  category_limits: CategoryLimit;
  bills: Bill;
  repeats: Repeat;
  incomes: Income;
  goals: Goal;
}
/** Deleted items, kept so the deletion reaches the account and other phones. */
export type Deleted = { [K in keyof Lists]?: Record<string, Lists[K] & { deletedAt: string }> };

/** What the phone widgets are showing. Local only, never synced. */
export interface WidgetState {
  smallView: 'today' | 'week' | 'month';
  budgetView: 'month' | CategoryId;
  /** ISO date picked in the Week widget */
  selectedDay?: string;
  quickCategory: CategoryId;
  /** 0 = nothing chosen yet */
  quickAmount: number;
  /** For Undo in Quick add */
  lastQuickAddExpenseId?: string;
  /** Settlements made from the Trip widget, so they can stay visible (and be undone) for the day. */
  settled?: { day: string; tripId: string; ids: string[] };
}

// ---- shared trip data (synced when a backend is plugged in) ----
export interface Trip {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  currency: string;
  joinCode: string;
  locked: boolean;
  organiserMemberId: string;
}
export interface Member {
  id: string;
  tripId: string;
  displayName: string;
  color: string;
  /** undefined = a spot the organiser pre-added, not yet claimed */
  deviceId?: string;
  /** joined once, then left */
  left?: boolean;
  joinedAt?: string;
}
export interface TripExpense {
  id: string;
  tripId: string;
  title: string;
  amount: number;
  kind: string;
  paidBy: string;
  splitAmong: string[];
  createdBy: string;
  createdAt: string;
}
export interface Settlement {
  id: string;
  tripId: string;
  from: string;
  to: string;
  amount: number;
  settledAt: string;
}

/** A change to a shared trip that hasn't reached the others yet. */
export interface OutRow {
  table: 'trip_expenses' | 'trip_settlements';
  row: { id: string; trip_id: string; updated_at: string; deleted_at: string | null } & Record<string, unknown>;
}

export interface TripBundle {
  /** online, so others can join and see changes */
  shared?: boolean;
  /** This person left (or it was closed): hidden from the lists, still counted in past spending. */
  left?: boolean;
  trip: Trip;
  members: Member[];
  expenses: TripExpense[];
  settlements: Settlement[];
}
