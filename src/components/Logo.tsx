import React from 'react';
import { View } from 'react-native';
import { Text } from './Text';
import { SvgXml } from 'react-native-svg';
import { C, F } from '../theme';

/** Exact contents of assets/logo/kharcha-mark.svg. Don't edit: the logo never changes (Bittu's moods live in <Bittu />). */
const MARK = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect x="31" y="43" width="150" height="136" rx="40" fill="#141414" stroke="#141414" stroke-width="11"/>
<rect x="19" y="29" width="150" height="136" rx="40" fill="#FFD43B" stroke="#141414" stroke-width="11"/>
<path d="M19 77V69a40 40 0 0 1 40-40h70a40 40 0 0 1 40 40v8Z" fill="#FF5A36" stroke="#141414" stroke-width="11" stroke-linejoin="round"/>
<circle cx="138" cy="77" r="13" fill="#FFFFFF" stroke="#141414" stroke-width="10"/>
<ellipse cx="66" cy="111" rx="8.5" ry="11" fill="#141414"/><path d="M103 113q10-12 20 0" fill="none" stroke="#141414" stroke-width="9" stroke-linecap="round"/>
<path d="M76 134q18 18 36 0" fill="none" stroke="#141414" stroke-width="9" stroke-linecap="round"/></svg>`;

/** The winking-wallet mark. 24 is the smallest allowed size; on ink, place it on a mint tile. */
export function Logo({ size = 32, label }: { size?: number; label?: string }) {
  return (
    <View accessible={!!label} accessibilityRole={label ? 'image' : undefined} accessibilityLabel={label}>
      <SvgXml xml={MARK} width={size} height={size} />
    </View>
  );
}

/** Mark plus a name, in the logo guide's proportions. Read as one image. */
export function Wordmark({ size = 32, text = 'kharcha', label = 'Kharcha' }: { size?: number; text?: string; label?: string }) {
  const fontSize = size * 0.77;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} style={{ flexDirection: 'row', alignItems: 'center', gap: size * 0.18 }}>
      <Logo size={size} />
      <Text style={{ fontFamily: F.display, fontSize, lineHeight: Math.round(fontSize * 1.2), letterSpacing: -0.05 * fontSize, color: C.ink, includeFontPadding: false, transform: [{ translateY: -0.05 * size }] }}>{text}</Text>
    </View>
  );
}
