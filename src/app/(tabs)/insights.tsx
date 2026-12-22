import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { Text } from '../../components/Text';
import Svg, { Circle } from 'react-native-svg';
import { Screen } from '../../components/Screen';
import { CircleButton, Icon, Segmented } from '../../components/ui';
import { insights, pastPeriod } from '../../lib/budget';
import { addDays, dateRange, dayMonth, fromISO, money, moneyA11y, toISO, today, MONTH } from '../../lib/format';
import { useBudget } from '../../lib/hooks';
import type { CategoryId } from '../../lib/types';
import { C, display, F } from '../../theme';

// Fun is tomato in the donut (apricot is too close to sunflower on ink).
const DONUT_COLOR: Partial<Record<CategoryId, string>> = { fun: C.tomato };

export default function Insights() {
  const { all, limits, state, profile } = useBudget();
  const [back, setBack] = useState(0);
  const [periodKind, setPeriodKind] = useState<'week' | 'month'>('month');
  const [sel, setSel] = useState<CategoryId | null>(null);

  const narrow = useWindowDimensions().width < 360;
  const t = today();
  const weekStart = toISO(addDays(t, -6));
  const p = pastPeriod(profile.payday, back);
  const oldest = all.length ? all[all.length - 1].date : p.start;
  const list = useMemo(
    () => (periodKind === 'month' ? (back ? all.filter((e) => e.date >= p.start && e.date <= p.end) : state.list) : all.filter((e) => e.date >= weekStart && e.date <= toISO(t))),
    [periodKind, back, p.start, p.end, state.list, all, weekStart, t],
  );
  const ins = useMemo(() => insights(list, periodKind, limits), [list, periodKind, limits]);
  const total = ins.total;

  const R = 88;
  const CIRC = 2 * Math.PI * R;
  const GAP = ins.cats.length > 1 ? 5 : 0;
  const lens = ins.cats.map((c) => (ins.byCat[c.id] / total) * CIRC);
  const segs = ins.cats.map((c, i) => {
    const start = lens.slice(0, i).reduce((a, b) => a + b, 0);
    return { id: c.id, color: DONUT_COLOR[c.id] ?? c.tile, dash: `${Math.max(0, lens[i] - GAP)} ${CIRC}`, offset: -start };
  });
  const selCat = sel ? ins.cats.find((c) => c.id === sel) : undefined;
  const range =
    periodKind === 'month' && back
      ? dateRange(p.start, p.end)
      : periodKind === 'month'
      ? `${fromISO(state.period.start).getDate()} – ${t.getDate()} ${MONTH[t.getMonth()]}`
      : `${dayMonth(weekStart).split(' ')[0]} – ${t.getDate()} ${MONTH[t.getMonth()]}`;

  return (
    <Screen bg={C.ink} light scroll padTop={26} padBottom={112} gap={22}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12 }}>
        <Text style={display(40, { color: C.white, lineHeight: 39 })} accessibilityRole="header">
          Where it{'\n'}went
        </Text>
        <Segmented
          label="Period"
          options={[
            ['week', 'Week'],
            ['month', 'Month'],
          ]}
          value={periodKind}
          onChange={(v) => {
            setPeriodKind(v);
            setSel(null);
            setBack(0);
          }}
          bg="#262626"
          border={false}
          onBg={C.sunflower}
          onFg={C.ink}
          offFg={C.white}
          itemStyle={narrow && { paddingHorizontal: 10 }}
        />
      </View>

      {periodKind === 'month' && (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, marginBottom: -8 }}>
          <CircleButton icon="back" label="Earlier month" size={44} bg="#262626" color={C.white} border={false} disabled={p.start <= oldest} onPress={() => (setSel(null), setBack((n) => n + 1))} />
          <Text style={{ minWidth: 132, textAlign: 'center', fontFamily: F.bold, fontSize: 17, color: C.white }} accessibilityLiveRegion="polite">
            {p.monthName}
            {fromISO(p.start).getFullYear() !== t.getFullYear() ? ` ${fromISO(p.start).getFullYear()}` : ''}
          </Text>
          <CircleButton icon="arrow" label="Later month" size={44} bg="#262626" color={C.white} border={false} disabled={back === 0} onPress={() => (setSel(null), setBack((n) => n - 1))} />
        </View>
      )}

      <View style={{ width: 260, height: 260, alignSelf: 'center' }}>
        <Svg
          width={260}
          height={260}
          viewBox="0 0 240 240"
          accessible
          accessibilityRole="image"
          accessibilityLabel={`Spending by category this ${periodKind}, total ${moneyA11y(total)}`}
        >
          <Circle cx={120} cy={120} r={R} fill="none" stroke="#202020" strokeWidth={36} />
          {segs.map((g) => (
            <Circle
              key={g.id}
              cx={120}
              cy={120}
              r={R}
              fill="none"
              stroke={g.color}
              strokeWidth={sel === g.id ? 44 : 36}
              strokeDasharray={g.dash}
              strokeDashoffset={g.offset}
              opacity={sel && sel !== g.id ? 0.25 : 1}
              transform="rotate(-90 120 120)"
            />
          ))}
        </Svg>
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
          <Text style={{ fontFamily: F.semibold, fontSize: 13, color: C.mutedOnDark }}>{selCat ? selCat.name : 'Total spent'}</Text>
          <Text style={display(34, { color: C.white, lineHeight: 38, maxWidth: 116 })} numberOfLines={1} adjustsFontSizeToFit>{money(selCat ? ins.byCat[selCat.id] : total)}</Text>
          <Text style={{ fontFamily: F.semibold, fontSize: 13, color: C.mutedOnDark }}>
            {selCat ? `${Math.round((ins.byCat[selCat.id] / total) * 100)}% of the ${periodKind}` : range}
          </Text>
        </View>
      </View>

      <View style={{ gap: 4 }}>
        {ins.cats.length === 0 && (
          <Text style={{ fontFamily: F.medium, fontSize: 15, color: C.mutedOnDark, textAlign: 'center' }}>Nothing logged this {periodKind} yet.</Text>
        )}
        {ins.cats.map((c) => {
          const on = sel === c.id;
          return (
            <Pressable
              key={c.id}
              onPress={() => setSel(on ? null : c.id)}
              accessibilityRole="button"
              aria-selected={on}
              accessibilityLabel={`${c.name}, ${Math.round((ins.byCat[c.id] / total) * 100)} percent, ${moneyA11y(ins.byCat[c.id])}`}
              style={{ minHeight: 52, paddingHorizontal: 14, borderRadius: 16, backgroundColor: on ? '#2A2A2A' : 'transparent', flexDirection: 'row', alignItems: 'center', gap: 12 }}
            >
              <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: DONUT_COLOR[c.id] ?? c.tile }} />
              <Text style={{ flex: 1, fontFamily: F.semibold, fontSize: 15, color: C.white }}>{c.name}</Text>
              <Text style={{ fontFamily: F.semibold, fontSize: 13, color: C.mutedOnDark }}>{Math.round((ins.byCat[c.id] / total) * 100)}%</Text>
              <Text style={display(16, { color: C.white, width: 84, textAlign: 'right', lineHeight: 20 })} numberOfLines={1} adjustsFontSizeToFit>{money(ins.byCat[c.id])}</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={{ gap: 10 }}>
        {back === 0 && <Pressable
          onPress={() => router.push('/story')}
          accessibilityRole="button"
          accessibilityLabel={`Your ${state.period.monthName}, wrapped. Opens a story`}
          style={{ borderRadius: 24, backgroundColor: C.lilac, paddingVertical: 18, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}
        >
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ fontFamily: F.bold, fontSize: 13, color: C.ink }}>New</Text>
            <Text style={display(24, { lineHeight: 27 })}>Your {state.period.monthName}, wrapped</Text>
          </View>
          <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="play" size={20} color={C.white} fill />
          </View>
        </Pressable>}
        {ins.card1 && <InsightCard bg={C.tomato} {...ins.card1} />}
        {ins.card2 && <InsightCard bg={C.sunflower} {...ins.card2} />}
      </View>
    </Screen>
  );
}

function InsightCard({ bg, title, sub }: { bg: string; title: string; sub: string }) {
  return (
    <View style={{ borderRadius: 24, backgroundColor: bg, padding: 20, gap: 6 }} accessible>
      <Text style={display(26, { lineHeight: 29 })}>{title}</Text>
      <Text style={{ fontFamily: F.medium, fontSize: 14, lineHeight: 19, color: C.ink }}>{sub}</Text>
    </View>
  );
}
