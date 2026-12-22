import React from 'react';
import { View } from 'react-native';
import { Text } from './Text';
import Svg, { Circle, Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { C, F } from '../theme';
import { Float } from './Motion';
import { Stretchy } from './Stretchy';
import { Icon } from './ui';

/** A coin seen through frosted glass. Drawn soft rather than blurred live: Android's backdrop blur turns grey on some phones. */
function SoftCoin({ id, size, color }: { id: string; size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <RadialGradient id={id} cx="50" cy="50" r="50" gradientUnits="userSpaceOnUse">
          <Stop offset="0.6" stopColor={color} stopOpacity={0.95} />
          <Stop offset="0.78" stopColor={C.ink} stopOpacity={0.4} />
          <Stop offset="1" stopColor={C.ink} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={50} cy={50} r={50} fill={`url(#${id})`} />
    </Svg>
  );
}

/**
 * Liquid-glass pill (Welcome only): translucent fill, bright rim, top sheen,
 * soft drop shadow and coins drifting behind. Drag to stretch it toward your finger;
 * it springs back with overshoot.
 */
export function GlassButton({ label, onPress, bg }: { label: string; onPress: () => void; bg: string }) {
  return (
    <View style={{ height: 64 }}>
      <Stretchy
          label={label}
          onPress={onPress}
          style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: 0,
              bottom: 0,
              borderRadius: 32,
              overflow: 'hidden',
              backgroundColor: bg,
              boxShadow: '0px 16px 32px -10px rgba(20,20,20,0.45)',
          }}
        >
          <Float delay={300} duration={4200} amp={10} style={{ position: 'absolute', left: 16, top: 8 }}>
            <SoftCoin id="coinA" size={60} color={C.sunflower} />
          </Float>
          <Float delay={1400} duration={4200} amp={10} style={{ position: 'absolute', right: 20, top: 16 }}>
            <SoftCoin id="coinB" size={48} color={C.white} />
          </Float>
          <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(255,255,255,0.22)' }} />
          {/* top sheen */}
          <Svg style={{ position: 'absolute', left: 0, top: 0 }} width="100%" height="100%" preserveAspectRatio="none">
            <Defs>
              <LinearGradient id="sheen" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#fff" stopOpacity={0.55} />
                <Stop offset="0.46" stopColor="#fff" stopOpacity={0.1} />
                <Stop offset="0.54" stopColor="#fff" stopOpacity={0} />
                <Stop offset="1" stopColor="#fff" stopOpacity={0.14} />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width="100%" height="100%" fill="url(#sheen)" />
          </Svg>
          {/* bright 1.5px rim */}
          <View
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: 0,
              bottom: 0,
              borderRadius: 32,
              borderWidth: 1.5,
              borderColor: 'rgba(255,255,255,0.9)',
              borderBottomColor: 'rgba(255,255,255,0.45)',
            }}
          />
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
            <Text style={{ fontFamily: F.bold, fontSize: 18, letterSpacing: -0.2, color: C.ink }}>{label}</Text>
            <Icon name="arrow" size={20} stroke={2.4} />
          </View>
      </Stretchy>
    </View>
  );
}
