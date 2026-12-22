import { C } from '../theme';
import type { CategoryId } from './types';

/** 24×24, 2px-stroke line-icon paths (one set throughout). */
export const ICON = {
  all: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  food: 'M4 11h16a8 8 0 0 1-16 0zM9 7c0-2 2-2 2-4M14 7c0-2 2-2 2-4',
  groceries: 'M3 4h2l2.5 11h11L21 7H6.5M9 20h.01M18 20h.01',
  travel: 'M6 4h12a2 2 0 0 1 2 2v10H4V6a2 2 0 0 1 2-2zM4 11h16M7 19v-3M17 19v-3',
  bills: 'M13 2L4 14h7l-1 8 9-12h-7z',
  shopping: 'M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2',
  fun: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.5 2.9 1-6.1L3.2 9.5l6.1-.9z',
  study: 'M3 7l9-4 9 4-9 4zM7 9v5c0 1.5 2.5 3 5 3s5-1.5 5-3V9',
  health: 'M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z',
  other: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  home: 'M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z',
  insights: 'M12 3v9h9A9 9 0 1 1 12 3zM15 3.5A9 9 0 0 1 20.5 9H15z',
  receipt: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  plus: 'M12 5v14M5 12h14',
  close: 'M6 6l12 12M18 6L6 18',
  chevron: 'M9 5l7 7-7 7',
  back: 'M19 12H5M11 6l-6 6 6 6',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  bell: 'M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9zM10 20a2 2 0 0 0 4 0',
  suitcase: 'M4 8h16v11H4zM9 8V5h6v3M9 12v3M15 12v3',
  qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM18 14h2M14 18h2',
  keyboard: 'M3 7h18v10H3zM7 11h.01M11 11h.01M15 11h.01M8 14h8',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
  shieldCheck: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4',
  camera: 'M3 8a2 2 0 0 1 2-2h2.5l1.5-2h6l1.5 2H19a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0z',
  torch: 'M7 2h10v5l-3 4v11h-4V11L7 7zM12 14v2',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  share: 'M12 3v12M7 8l5-5 5 5M5 14v6h14v-6',
  refresh: 'M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7',
  check: 'M5 12l5 5 9-10',
  play: 'M8 5.5v13l10.5-6.5z',
  backspace: 'M9 5h11v14H9l-6-7zM12.5 9.5l5 5M17.5 9.5l-5 5',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5',
  piggy: 'M4 13a6 6 0 0 1 6-6h5l3-2v3.5a6 6 0 0 1 1.5 2.5H21v4h-2a7 7 0 0 1-2 2v3h-3v-2h-4v2H7v-3.2A6 6 0 0 1 4 13zM15.5 11.5h.01',
  download: 'M12 4v11M7 11l5 5 5-5M5 20h14',
  gauge: 'M4 18a9 9 0 1 1 16 0M12 15l4-5',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  tv: 'M4 5h16v11H4zM9 20h6',
  water: 'M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z',
  // bills
  wifi: 'M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 19.5h.01',
  music: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  phone: 'M7 2h10a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1zM11 18h2',
  gym: 'M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12',
  cloud: 'M7 18h10a4 4 0 0 0 .5-7.97A6 6 0 0 0 6 11a3.5 3.5 0 0 0 1 7z',
  // trip kinds
  stay: 'M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z',
  ride: 'M5 17a2 2 0 1 0 4 0 2 2 0 0 0-4 0zM15 17a2 2 0 1 0 4 0 2 2 0 0 0-4 0zM9 17h6l-2-7h-3M13 10l2-4h3M5 17l3-7',
  fuel: 'M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z',
  cafe: 'M4 8h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM16 10h2a2 2 0 0 1 0 4h-2M8 3v2M12 3v2',
} as const;
export type IconName = keyof typeof ICON;

export interface CategoryDef {
  id: CategoryId;
  name: string;
  tile: string;
  icon: IconName;
  /** share of monthly budget used as the default limit */
  limitShare: number;
}

export const CATEGORIES: CategoryDef[] = [
  { id: 'food', name: 'Food', tile: C.sunflower, icon: 'food', limitShare: 1 / 6 },
  { id: 'groceries', name: 'Groceries', tile: C.mint, icon: 'groceries', limitShare: 2 / 9 },
  { id: 'travel', name: 'Travel', tile: C.sky, icon: 'travel', limitShare: 1 / 12 },
  { id: 'bills', name: 'Bills', tile: C.lilac, icon: 'bills', limitShare: 1 / 6 },
  { id: 'shopping', name: 'Shopping', tile: C.pink, icon: 'shopping', limitShare: 1 / 9 },
  { id: 'fun', name: 'Fun', tile: C.apricot, icon: 'fun', limitShare: 1 / 18 },
  { id: 'study', name: 'Study', tile: C.white, icon: 'study', limitShare: 1 / 18 },
  { id: 'health', name: 'Health', tile: C.blush, icon: 'health', limitShare: 1 / 18 },
];
export const OTHER: CategoryDef = { id: 'other', name: 'Other', tile: '#E9E3D9', icon: 'other', limitShare: 0 };

export const CAT: Record<CategoryId, CategoryDef> = Object.fromEntries(
  [...CATEGORIES, OTHER].map((c) => [c.id, c]),
) as Record<CategoryId, CategoryDef>;

/** The six shown in Add expense / Home chips. */
export const MAIN_CATS: CategoryId[] = ['food', 'groceries', 'travel', 'bills', 'shopping', 'fun'];

export const TRIP_KIND: Record<string, { tile: string; icon: IconName }> = {
  stay: { tile: C.lilac, icon: 'stay' },
  ride: { tile: C.sky, icon: 'ride' },
  food: { tile: C.sunflower, icon: 'food' },
  fuel: { tile: C.apricot, icon: 'fuel' },
  fun: { tile: C.pink, icon: 'fun' },
  cafe: { tile: C.mint, icon: 'cafe' },
  other: { tile: '#E9E3D9', icon: 'other' },
};

export const AVATAR_COLORS: [string, string][] = [
  [C.mint, 'Mint'],
  [C.sunflower, 'Yellow'],
  [C.pink, 'Pink'],
  [C.sky, 'Sky'],
  [C.apricot, 'Apricot'],
  [C.white, 'White'],
];
export const SETUP_COLORS: [string, string][] = [
  [C.pink, 'Pink'],
  [C.sunflower, 'Yellow'],
  [C.mint, 'Mint'],
  [C.sky, 'Sky'],
  [C.lilac, 'Lilac'],
];
