import { Tabs, router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { Text } from '../../components/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Squish } from '../../components/Motion';
import { Smooth } from '../../components/Smooth';
import { Icon } from '../../components/ui';
import { IconName } from '../../lib/categories';
import { C, COLUMN_W, F } from '../../theme';

const ITEMS: { name: string; label: string; icon: IconName }[] = [
  { name: 'home', label: 'Home', icon: 'home' },
  { name: 'insights', label: 'Insights', icon: 'insights' },
  { name: 'bills', label: 'Bills', icon: 'receipt' },
];

/** Floating pill tab bar + round tomato (+). Inverts to white on the dark Insights screen. */
function TabBar({ state }: any) {
  const ins = useSafeAreaInsets();
  const current = state.routes[state.index].name as string;
  const dark = current === 'insights';
  const barBg = dark ? C.white : C.ink;
  const onFg = dark ? C.ink : C.white;
  const offFg = dark ? '#6B6B6B' : '#A3A3A3';
  return (
    <View
      pointerEvents="box-none"
      style={{ position: 'absolute', alignSelf: 'center', bottom: Math.max(20, ins.bottom + 8), width: '100%', maxWidth: COLUMN_W, paddingHorizontal: 20, flexDirection: 'row', gap: 10, alignItems: 'center' }}
    >
      <Smooth
        accessibilityRole="tablist"
        style={{ flex: 1, height: 64, borderRadius: 32, backgroundColor: barBg, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingHorizontal: 8 }}
      >
        {ITEMS.map((it) => {
          const on = current === it.name;
          return (
            <Pressable
              key={it.name}
              accessibilityRole="tab"
              aria-selected={on}
              accessibilityLabel={it.label}
              onPress={() => !on && router.navigate(`/${it.name}` as '/home')}
              style={{ minWidth: 64, height: 52, alignItems: 'center', justifyContent: 'center', gap: 3 }}
            >
              <Icon name={it.icon} size={22} color={on ? onFg : offFg} />
              <Text maxFontSizeMultiplier={1.15} numberOfLines={1} style={{ fontFamily: on ? F.bold : F.semibold, fontSize: 11, color: on ? onFg : offFg }}>{it.label}</Text>
            </Pressable>
          );
        })}
      </Smooth>
      <Squish
        onPress={() => router.push('/add')}
        accessibilityRole="button"
        accessibilityLabel="Add expense"
        style={{
          width: 64,
          height: 64,
          borderRadius: 32,
          backgroundColor: C.tomato,
          borderWidth: dark ? 0 : 2,
          borderColor: C.ink,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon name="plus" size={28} stroke={2.6} />
      </Squish>
    </View>
  );
}

export default function TabsLayout() {
  // The other tabs are drawn quietly once Home has settled, so the first tap on them is instant too.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setReady(true), 1200);
    return () => clearTimeout(t);
  }, []);
  return (
    <Tabs screenOptions={{ headerShown: false, lazy: !ready, animation: Platform.OS === 'web' ? 'none' : 'fade' }} tabBar={(p) => <TabBar {...p} />}>
      <Tabs.Screen name="home" />
      <Tabs.Screen name="insights" />
      <Tabs.Screen name="bills" />
    </Tabs>
  );
}
