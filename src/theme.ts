import { Dimensions, Platform, type TextStyle } from 'react-native';

export const C = {
  ink: '#141414',
  paper: '#FAF6EF',
  cream: '#F6F3EE',
  white: '#FFFFFF',
  tomato: '#FF5A36',
  sunflower: '#FFD43B',
  sunflowerDark: '#F2B200',
  sunflowerPale: '#FFF3B8',
  mint: '#7ED6A5',
  mintPale: '#E4F6EC',
  sky: '#8EC5FF',
  skyPale: '#F2F7FF',
  lilac: '#C3B5FF',
  pink: '#FF9EC4',
  apricot: '#FFB36B',
  blush: '#FF8A7A',
  muted: '#5E574E',
  mutedOnDark: '#B8B8B8',
  line: '#E6E0D6',
  switchOff: '#BDB5A8',
  green: '#2FA866',
  greenText: '#1F7A4A',
  redText: '#B8361A',
} as const;

export const F = {
  display: 'BricolageGrotesque_800ExtraBold',
  displayBold: 'BricolageGrotesque_700Bold',
  body: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  extrabold: 'Inter_800ExtraBold',
  mono: 'JetBrainsMono_800ExtraBold',
} as const;

const { width } = Dimensions.get('window');
/** Scale for big display type so 390pt designs fit smaller/larger phones. */
export const typeScale = Math.max(0.82, Math.min(1.12, width / 390));
export const ds = (n: number) => Math.round(n * typeScale);

/** Tablets and browsers: screens keep a phone-width column, centred on the full-width colour. */
export const COLUMN_W = 480;
export const column = { width: '100%', maxWidth: COLUMN_W, alignSelf: 'center' } as const;

/** Largest headline size (up to `size`) at which the longest word still fits one line, so names never split mid-word. */
export function wordFit(text: string, size: number, room = 340) {
  const longest = Math.max(1, ...text.split(/\s+/).map((w) => w.length));
  return Math.min(size, Math.max(22, Math.floor(room / (longest * 0.58))));
}

/** Display text: Bricolage 800, tight tracking (~-2px at 48–60, -0.5 at 24). */
export function display(size: number, extra?: TextStyle): TextStyle {
  const s = ds(size);
  const tracking = size >= 44 ? -size * 0.04 : size >= 30 ? -size * 0.035 : -size * 0.022;
  const style: TextStyle = {
    fontFamily: F.display,
    fontSize: s,
    letterSpacing: tracking * typeScale,
    lineHeight: Math.round(s * (size >= 36 ? 1.0 : 1.12)),
    color: C.ink,
    includeFontPadding: false,
    ...extra,
  };
  // Android and browsers cut descenders (g, y, p) off when leading is tighter than the glyphs.
  if (Platform.OS !== 'ios' && size >= 30) {
    const floor = Math.round(s * 1.15);
    if ((style.lineHeight ?? 0) < floor) return { ...style, lineHeight: floor };
  }
  return style;
}

export const T = {
  label: { fontFamily: F.bold, fontSize: 13, color: C.ink } as TextStyle,
  body: { fontFamily: F.medium, fontSize: 16, lineHeight: 22, color: C.ink } as TextStyle,
  small: { fontFamily: F.body, fontSize: 13, color: C.muted } as TextStyle,
};

export const hardShadow = (n = 6) => ({
  // Rendered as an offset ink block behind the element (see <HardShadow>), no blur.
  offset: n,
});
