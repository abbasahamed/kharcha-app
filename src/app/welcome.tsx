import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { Text } from '../components/Text';
import { Enter } from '../components/Smooth';
import { Bittu } from '../components/Bittu';
import { GlassButton } from '../components/GlassButton';
import { Wordmark } from '../components/Logo';
import { Bob, Float } from '../components/Motion';
import { Screen } from '../components/Screen';
import { Stage } from '../components/Stage';
import { InstallSteps, needsInstall } from '../components/InstallSteps';
import { Sheet } from '../components/Sheet';
import { C, display, F } from '../theme';

const LINES = [
  'Hi! I\u2019m Bittu, your pocket accountant.',
  'Every rupee gets a home with me.',
  'Psst. That second chai counts too.',
  'Okay okay, tap Get started!',
];

function Coin({ size, bg, rotate, border = 4, symbol = true }: { size: number; bg: string; rotate: number; border?: number; symbol?: boolean }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: bg,
        borderWidth: border,
        borderColor: C.ink,
        alignItems: 'center',
        justifyContent: 'center',
        transform: [{ rotate: `${rotate}deg` }],
      }}
    >
      {symbol && <Text style={{ fontFamily: F.display, fontSize: size * 0.45, color: C.ink, includeFontPadding: false }}>₹</Text>}
    </View>
  );
}

export default function Welcome() {
  const [i, setI] = useState(0);
  const [install, setInstall] = useState(needsInstall);
  const { height } = useWindowDimensions();
  const compact = height < 830;
  const small = height < 640;
  const big = small ? 44 : compact ? 54 : 62;
  return (
    <Screen bg={C.tomato} padTop={compact ? 16 : 28} padBottom={10} padH={24} gap={0} contentStyle={{ justifyContent: 'space-between' }}
      overlay={
        <Sheet open={install} onClose={() => setInstall(false)} title="Add Kharcha first">
          <InstallSteps />
          <Text style={{ fontFamily: F.body, fontSize: 14, lineHeight: 20, color: C.muted }}>
            Do this before you set up. What you log in the browser stays in the browser.
          </Text>
        </Sheet>
      }
    >
      <View style={{ gap: small ? 6 : compact ? 14 : 22 }}>
        <Wordmark size={32} />
        <View accessibilityRole="header" accessibilityLabel="Spend like you mean it.">
          <Text style={display(big, { lineHeight: big - 2 })}>Spend</Text>
          <Text style={display(big, { lineHeight: big - 2 })}>like you</Text>
          <View
            style={{
              alignSelf: 'flex-start',
              marginTop: 8,
              paddingHorizontal: 14,
              paddingTop: 2,
              paddingBottom: 8,
              borderRadius: 16,
              backgroundColor: C.ink,
              transform: [{ rotate: '-2deg' }],
            }}
          >
            <Text style={display(big, { color: C.sunflower, lineHeight: big + 2 })}>mean it.</Text>
          </View>
        </View>
      </View>

      <View style={{ flexGrow: 1, flexShrink: 0, maxHeight: 330, minHeight: small ? 150 : 190, marginTop: small ? 8 : 14 }}>
        {/* The speech bubble has its own row, so Bittu can never cover it. */}
        <View style={{ minHeight: small ? 62 : 70, alignItems: 'flex-end' }}>
          <Enter
            key={i}
            kind="pop"
            accessibilityLiveRegion="polite"
            style={{
              maxWidth: 236,
              paddingVertical: 10,
              paddingHorizontal: 16,
              borderRadius: 20,
              borderBottomLeftRadius: 6,
              backgroundColor: C.white,
              borderWidth: 3,
              borderColor: C.ink,
            }}
          >
            <Text style={{ fontFamily: F.bold, fontSize: 15, lineHeight: 20, color: C.ink }}>{LINES[i % LINES.length]}</Text>
          </Enter>
        </View>

        <Stage max={230} min={small ? 84 : 120} style={{ justifyContent: 'flex-end' }}>
          {(size) => (
            <>
              <Float style={{ position: 'absolute', left: 0, top: 14 }}>
                <Coin size={40} bg={C.sunflower} rotate={-12} />
              </Float>
              <Float delay={1600} style={{ position: 'absolute', right: 10, bottom: 50 }}>
                <Coin size={34} bg={C.white} rotate={14} />
              </Float>
              <Float delay={2400} style={{ position: 'absolute', left: 22, bottom: 6 }}>
                <Coin size={26} bg={C.sunflower} rotate={0} border={3} symbol={false} />
              </Float>
              <Pressable onPress={() => setI(i + 1)} accessibilityRole="button" accessibilityLabel="Poke Bittu">
                <Bob amp={8}>
                  <Bittu mood="happy" coin size={size} />
                </Bob>
              </Pressable>
            </>
          )}
        </Stage>
      </View>

      <View style={{ gap: small ? 6 : 12, marginTop: small ? 6 : 12 }}>
        <Text style={{ fontFamily: F.medium, fontSize: compact ? 16 : 18, lineHeight: compact ? 22 : 25, color: C.ink, marginBottom: 4 }}>
          Log any expense in three taps. Bittu does the maths, you keep the change.
        </Text>
        <GlassButton label="Get started" bg={C.tomato} onPress={() => router.push('/sign-up')} />
        <Pressable
          accessibilityRole="link"
          onPress={() => router.push('/log-in')}
          style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center' }}
        >
          <Text style={{ fontFamily: F.semibold, fontSize: 15, color: C.ink, textDecorationLine: 'underline' }}>I already have an account</Text>
        </Pressable>
      </View>
    </Screen>
  );
}
