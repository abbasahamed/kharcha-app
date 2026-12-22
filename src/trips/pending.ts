import { create } from 'zustand';
import type { TripBundle } from '../lib/types';

/** The trip found by scan or code, waiting for "Who are you on this trip?". Not persisted. */
export const usePendingJoin = create<{ bundle?: TripBundle; set: (b?: TripBundle) => void }>((set) => ({
  bundle: undefined,
  set: (bundle) => set({ bundle }),
}));
