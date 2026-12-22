import { goBack } from '../lib/goBack';
import React, { useMemo, useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { Text } from '../components/Text';
import { Enter, Smooth } from '../components/Smooth';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Bittu } from '../components/Bittu';
import { Wordmark } from '../components/Logo';
import { Bob } from '../components/Motion';
import { Stage } from '../components/Stage';
import { Icon, PillButton } from '../components/ui';
import { CAT } from '../lib/categories';
import { dayShort, money } from '../lib/format';
import { usePageColor } from '../lib/pageColor';
import { useBudget } from '../lib/hooks';
import { C, display, F, COLUMN_W } from '../theme';

interface Slide {
  bg: string;
  kicker: string;
  big?: string;
  title: string;
  body: string;
  bittu?: boolean;
}

export default function Story() {
  const ins = useSafeAreaInsets();
  const { state } = useBudget();
  const { height } = useWindowDimensions();
  const short = height < 480;
  const small = height < 640;
  const [i, setI] = useState(0);
  const month = state.period.monthName;

  const slides = useMemo<Slide[]>(() => {
    const list = state.list;
    const n = list.length;
    const out: Slide[] = [
      {
        bg: C.lilac,
        kicker: 'Your month',
        title: `${month}, wrapped.`,
        body: n
          ? `${state.period.dayOfPeriod} days, ${n} ${n === 1 ? 'expense' : 'expenses'} and one wallet that held on. Here\u2019s how it went.`
          : `${state.period.dayOfPeriod} days in and nothing logged yet. Bittu is saving the confetti.`,
        bittu: true,
      },
    ];
    if (n) {
      const top = Object.entries(state.byCat).sort((a, b) => b[1] - a[1])[0];
      const topCat = CAT[top[0] as keyof typeof CAT];
      const inTop = list.filter((e) => e.category === topCat.id);
      const biggestInTop = inTop.reduce((a, e) => (e.amount > a.amount ? e : a), inTop[0]);
      out.push({
        bg: C.sunflower,
        kicker: 'Top category',
        big: money(top[1]),
        title: `went on ${topCat.name.toLowerCase()}.`,
        body: `${inTop.length} ${inTop.length === 1 ? 'spend' : 'spends'}. ${biggestInTop.note || topCat.name} was the big one at ${money(biggestInTop.amount)}.`,
      });
      const byDay: Record<string, number> = {};
      list.forEach((e) => (byDay[e.date] = (byDay[e.date] ?? 0) + e.amount));
      const [bigDay, bigAmt] = Object.entries(byDay).sort((a, b) => b[1] - a[1])[0];
      const onDay = list.filter((e) => e.date === bigDay).sort((a, b) => b.amount - a.amount);
      const names = onDay.slice(0, 2).map((e) => (e.note || CAT[e.category].name).toLowerCase());
      out.push({
        bg: C.tomato,
        kicker: 'Biggest day',
        big: dayShort(bigDay),
        title: `${money(bigAmt)} in one go.`,
        body:
          names.length > 1
            ? `The ${names[0]} and the ${names[1]} landed on the same day.`
            : `Mostly the ${names[0]}.`,
      });
    }
    const left = state.left;
    out.push({
      bg: C.mint,
      kicker: `Next ${state.period.daysLeft} ${state.period.daysLeft === 1 ? 'day' : 'days'}`,
      big: left > 0 ? money(state.perDay) : money(0),
      title: left > 0 ? 'a day and you finish on budget.' : 'a day left to spend.',
      body:
        left > 0
          ? `You have ${money(left)} left for ${month}. Bittu believes in you.`
          : `${month} went ${money(-left)} over. Fresh start on the next pay day.`,
    });
    return out;
  }, [state, month]);

  const sl = slides[i];
  usePageColor(sl.bg);
  const last = i === slides.length - 1;

  return (
    <Smooth ms={320} style={{ flex: 1, backgroundColor: sl.bg }}>
      <StatusBar style="dark" />
      {/* tap zones */}
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, flexDirection: 'row', zIndex: 1 }}>
        <Pressable style={{ width: '35%' }} onPress={() => setI(Math.max(0, i - 1))} accessibilityRole="button" accessibilityLabel="Previous slide" />
        <Pressable style={{ width: '65%' }} onPress={() => setI(Math.min(slides.length - 1, i + 1))} accessibilityRole="button" accessibilityLabel="Next slide" />
      </View>

      <View pointerEvents="none" style={{ position: 'absolute', alignSelf: 'center', width: '100%', maxWidth: COLUMN_W, paddingHorizontal: 16, top: ins.top + 14, flexDirection: 'row', gap: 6, zIndex: 2 }}>
        {slides.map((_, k) => (
          <View key={k} style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: 'rgba(20,20,20,0.2)', overflow: 'hidden' }}>
            <Smooth ms={300} style={{ height: '100%', width: '100%', transform: [{ translateX: k <= i ? '0%' : '-101%' }], backgroundColor: C.ink, borderRadius: 3 }} />
          </View>
        ))}
      </View>

      <View style={{ position: 'absolute', alignSelf: 'center', width: '100%', maxWidth: COLUMN_W, paddingLeft: 20, paddingRight: 12, top: ins.top + 30, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', zIndex: 3 }}>
        <Wordmark size={26} text={`kharcha · ${month}`} label={`Kharcha, ${month}`} />
        <Pressable
          onPress={() => goBack()}
          accessibilityRole="button"
          accessibilityLabel="Close story"
          style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}
        >
          <Icon name="close" size={24} stroke={2.4} />
        </Pressable>
      </View>

      <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, top: ins.top + (short ? 80 : 96), bottom: ins.bottom + (short ? 16 : 36), zIndex: 2 }}>
        <View pointerEvents="box-none" style={{ flex: 1, alignSelf: 'center', width: '100%', maxWidth: COLUMN_W, paddingHorizontal: 24 }}>
        <View pointerEvents="none" style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          {sl.bittu && !short && (
            <Stage max={230} style={{ alignSelf: 'stretch' }}>
              {(size) => (
                <Bob amp={10}>
                  <Bittu mood="cool" size={size} label="Bittu the wallet in sunglasses" />
                </Bob>
              )}
            </Stage>
          )}
          {sl.big && (
            <Enter key={'b' + i} style={{ maxWidth: '100%' }}>
              <Text maxFontSizeMultiplier={1} style={display(short ? 64 : 112, { letterSpacing: short ? -3 : -6, lineHeight: short ? 68 : 116, textAlign: 'center', paddingHorizontal: 6 })} adjustsFontSizeToFit numberOfLines={1}>
              {sl.big}
              </Text>
            </Enter>
          )}
        </View>
        <Enter key={'t' + i} pointerEvents="box-none" style={{ gap: short ? 8 : 14 }}>
          <View pointerEvents="none" style={{ alignSelf: 'flex-start', height: 32, paddingHorizontal: 14, borderRadius: 16, backgroundColor: C.ink, justifyContent: 'center' }}>
            <Text style={{ fontFamily: F.bold, fontSize: 13, color: C.white }}>{sl.kicker}</Text>
          </View>
          <Text pointerEvents="none" style={display(short ? 34 : small ? 42 : 52, { lineHeight: short ? 36 : small ? 42 : 52 })} accessibilityRole="header">
            {sl.title}
          </Text>
          <Text pointerEvents="none" style={{ fontFamily: F.medium, fontSize: 18, lineHeight: 25, color: C.ink }}>
            {sl.body}
          </Text>
          {last ? (
            <View style={{ zIndex: 4, marginTop: 6 }}>
              <PillButton title="Back to insights" onPress={() => goBack()} border={false} />
            </View>
          ) : (
            <Text pointerEvents="none" style={{ marginTop: 6, fontFamily: F.semibold, fontSize: 14, color: C.ink, opacity: 0.75 }}>
              Tap to continue
            </Text>
          )}
        </Enter>
        </View>
      </View>
    </Smooth>
  );
}
