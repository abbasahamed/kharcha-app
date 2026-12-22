import React, { memo, useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleProp, StyleSheet, TextStyle, View, ViewStyle } from 'react-native';
import { Text } from './Text';
import Svg, { Path } from 'react-native-svg';
import { ICON, IconName } from '../lib/categories';
import { C, F } from '../theme';
import { Squish } from './Motion';
import { Smooth } from './Smooth';

export const Icon = memo(function Icon({
  name,
  size = 22,
  color = C.ink,
  stroke = 2,
  fill,
}: {
  name: IconName;
  size?: number;
  color?: string;
  stroke?: number;
  fill?: boolean;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
      <Path
        d={ICON[name]}
        stroke={fill ? 'none' : color}
        fill={fill ? color : 'none'}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
});

/** 48px round outlined icon button (back / close). */
export function CircleButton({
  icon,
  label,
  onPress,
  bg = C.white,
  color = C.ink,
  border = true,
  size = 48,
  disabled,
  style,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  bg?: string;
  color?: string;
  border?: boolean;
  size?: number;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Squish
      onPress={disabled ? undefined : onPress}
      disabled={disabled}
      aria-disabled={!!disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={4}
      style={[
        { width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' },
        border && { borderWidth: 2, borderColor: C.ink },
        disabled && { opacity: 0.35 },
        style,
      ]}
    >
      <Icon name={icon} size={20} color={color} stroke={2.4} />
    </Squish>
  );
}

type PillVariant = 'ink' | 'white' | 'tomato' | 'sunflower' | 'disabled';
const PILL: Record<PillVariant, { bg: string; fg: string }> = {
  ink: { bg: C.ink, fg: C.white },
  white: { bg: C.white, fg: C.ink },
  tomato: { bg: C.tomato, fg: C.ink },
  sunflower: { bg: C.sunflower, fg: C.ink },
  disabled: { bg: 'rgba(255,255,255,0.6)', fg: '#3D3832' },
};

/** Full-width pill CTA (60px). */
export function PillButton({
  title,
  onPress,
  variant = 'ink',
  disabled,
  busy,
  icon,
  iconRight,
  height = 60,
  bg,
  fg,
  border = true,
  style,
  textStyle,
  a11yLabel,
}: {
  title: string;
  onPress?: () => void;
  variant?: PillVariant;
  disabled?: boolean;
  /** shows a spinner and ignores taps */
  busy?: boolean;
  icon?: IconName;
  iconRight?: IconName;
  height?: number;
  bg?: string;
  fg?: string;
  border?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  a11yLabel?: string;
}) {
  const v = PILL[variant];
  const color = fg ?? v.fg;
  return (
    <Squish
      onPress={disabled || busy ? undefined : onPress}
      disabled={disabled || busy}
      accessibilityRole="button"
      accessibilityLabel={a11yLabel ?? (busy ? title : undefined)}
      aria-busy={!!busy}
      aria-disabled={!!disabled}
      style={[
        {
          height,
          borderRadius: height / 2,
          backgroundColor: bg ?? v.bg,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
          paddingHorizontal: 18,
        },
        border && { borderWidth: 2, borderColor: C.ink },
        style,
      ]}
    >
      {busy && <ActivityIndicator color={color} />}
      {!busy && icon && <Icon name={icon} size={20} color={color} stroke={2.4} />}
      {!busy && <Text style={[{ fontFamily: F.extrabold, fontSize: 17, color, flexShrink: 1 }, textStyle]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
        {title}
      </Text>}
      {!busy && iconRight && <Icon name={iconRight} size={20} color={color} stroke={2.4} />}
    </Squish>
  );
}

/** Pill option chip with selected = ink. */
export function Chip({
  label,
  on,
  onPress,
  flex,
  height = 44,
  tile,
  icon,
  offBg = C.white,
  style,
  a11yLabel,
}: {
  label: string;
  on: boolean;
  onPress: () => void;
  flex?: boolean;
  height?: number;
  tile?: string;
  icon?: IconName;
  offBg?: string;
  style?: StyleProp<ViewStyle>;
  a11yLabel?: string;
}) {
  return (
    <Squish
      onPress={onPress}
      accessibilityRole="button"
      aria-selected={on}
      accessibilityLabel={a11yLabel ?? label}
      style={[
        {
          height,
          borderRadius: height / 2,
          borderWidth: 2,
          borderColor: C.ink,
          backgroundColor: on ? C.ink : offBg,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          paddingLeft: tile ? 6 : 14,
          paddingRight: 14,
        },
        flex && { flex: 1, paddingHorizontal: 4 },
        style,
      ]}
    >
      {tile && icon && (
        <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: tile, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={icon} size={16} stroke={2.2} />
        </View>
      )}
      <Text style={{ fontFamily: F.bold, fontSize: 14, color: on ? C.white : C.ink, flexShrink: 1 }} numberOfLines={1} adjustsFontSizeToFit={flex} minimumFontScale={0.75}>
        {label}
      </Text>
    </Squish>
  );
}

/** Track 52×32 switch inside a 44px hit area; role=switch. */
export function Toggle({ value, onChange, label, children }: { value: boolean; onChange: (v: boolean) => void; label: string; children?: React.ReactNode }) {
  return (
    <Pressable
      onPress={() => onChange(!value)}
      accessibilityRole="switch"
      aria-checked={value}
      accessibilityLabel={label}
      style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8 }}
    >
      {children}
      <Smooth ms={200} style={{ width: 52, height: 32, borderRadius: 16, backgroundColor: value ? C.ink : C.switchOff, padding: 4 }}>
        <Smooth ms={200} style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: C.white, transform: [{ translateX: value ? 20 : 0 }] }} />
      </Smooth>
    </Pressable>
  );
}

export function Avatar({
  name,
  color,
  size = 38,
  border = 2,
  dashed,
  photoUri,
  fontSize,
  style,
}: {
  name: string;
  color: string;
  size?: number;
  border?: number;
  dashed?: boolean;
  photoUri?: string;
  fontSize?: number;
  style?: StyleProp<ViewStyle>;
}) {
  if (photoUri)
    return (
      <Image
        source={{ uri: photoUri }}
        accessibilityIgnoresInvertColors
        style={[{ width: size, height: size, borderRadius: size / 2, borderWidth: border, borderColor: C.ink }, style as any]}
      />
    );
  return (
    <View
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
          borderWidth: border,
          borderColor: C.ink,
          borderStyle: dashed ? 'dashed' : 'solid',
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
      ]}
    >
      <Text allowFontScaling={false} style={{ fontFamily: size > 60 ? F.display : F.extrabold, fontSize: fontSize ?? Math.round(size * 0.4), color: C.ink, includeFontPadding: false }}>
        {(name.trim()[0] ?? '?').toUpperCase()}
      </Text>
    </View>
  );
}

/** Rounded segmented control (Week/Month, Expenses/Balances). */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  onBg = C.ink,
  onFg = C.white,
  offFg = C.ink,
  bg = C.white,
  border = true,
  label,
  style,
  itemStyle,
}: {
  options: [T, string][];
  value: T;
  onChange: (v: T) => void;
  onBg?: string;
  onFg?: string;
  offFg?: string;
  bg?: string;
  border?: boolean;
  label: string;
  style?: StyleProp<ViewStyle>;
  itemStyle?: StyleProp<ViewStyle>;
}) {
  // Where each option sits, so the pill can slide between them.
  const [spots, setSpots] = useState<Partial<Record<T, { x: number; w: number }>>>({});
  const at = spots[value];
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={label}
      style={[{ flexDirection: 'row', padding: 4, borderRadius: 26, backgroundColor: bg }, border && { borderWidth: 2, borderColor: C.ink }, style]}
    >
      {at && <Smooth size ms={260} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 4, height: 44, width: at.w, borderRadius: 22, backgroundColor: onBg, transform: [{ translateX: at.x }] }} />}
      {options.map(([k, name]) => {
        const on = k === value;
        return (
          <Pressable
            key={k}
            onPress={() => onChange(k)}
            accessibilityRole="tab"
            aria-selected={on}
            onLayout={({ nativeEvent: { layout: l } }) => setSpots((s) => (s[k]?.x === l.x && s[k]?.w === l.width ? s : { ...s, [k]: { x: l.x, w: l.width } }))}
            style={[{ height: 44, borderRadius: 22, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: on && !at ? onBg : 'transparent' }, itemStyle]}
          >
            <Text maxFontSizeMultiplier={1.1} style={{ fontFamily: F.bold, fontSize: 14, color: on ? onFg : offFg }}>{name}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Tag({ children, bg = C.ink, fg = C.white, style }: { children: React.ReactNode; bg?: string; fg?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ height: 32, paddingHorizontal: 12, borderRadius: 16, backgroundColor: bg, alignSelf: 'flex-start', flexShrink: 1, justifyContent: 'center' }, style]}>
      <Text numberOfLines={1} maxFontSizeMultiplier={1.15} style={{ fontFamily: F.bold, fontSize: 13, color: fg }}>{children}</Text>
    </View>
  );
}

export const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  card: { borderRadius: 24, backgroundColor: C.white, borderWidth: 2, borderColor: C.ink },
  input: {
    height: 52,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: C.ink,
    backgroundColor: C.sunflowerPale,
    fontFamily: F.semibold,
    fontSize: 16,
    color: C.ink,
  },
  label: { fontFamily: F.bold, fontSize: 13, color: C.ink },
});
