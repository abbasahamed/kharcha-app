import React, { memo, useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';
import { money, moneyA11y } from '../lib/format';
import type { budgetSummary } from '../lib/summary';
import type { CategoryId } from '../lib/types';
import { C, display, F } from '../theme';
import { Bittu } from './Bittu';
import { Deck } from './Deck';
import { Bob } from './Motion';
import { Enter, Smooth } from './Smooth';
import { Text } from './Text';
import { Icon } from './ui';

const N = 3;
const NAMES = ['Spent so far', 'Last 7 days', "Where it's going"];

type Summary = ReturnType<typeof budgetSummary>;
type Filter = 'all' | CategoryId;

const SpentCard = memo(function SpentCard({ sum, tips }: { sum: Summary; tips: string[] }) {
  const [tip, setTip] = useState(0);
  const { state } = sum;
  const pct = Math.min(100, (state.spent / Math.max(1, state.budget)) * 100);
  const worried = state.overPace || state.over.length > 0;
  return (
    <>
      <Text style={{ fontFamily: F.bold, fontSize: 14, color: C.ink }}>Spent so far</Text>
      <Text style={display(46, { lineHeight: 50, marginRight: 126 })} numberOfLines={1} adjustsFontSizeToFit accessibilityLabel={moneyA11y(state.spent)}>
        {money(state.spent)}
      </Text>
      <Text style={{ fontFamily: F.medium, fontSize: 14, lineHeight: 18, color: C.ink, marginRight: 88 }} maxFontSizeMultiplier={1.15} numberOfLines={2}>
        of {money(state.budget)} · {`${state.period.daysLeft}\u00A0${state.period.daysLeft === 1 ? 'day' : 'days'}\u00A0left`}
      </Text>
      <Pressable
        onPress={() => setTip(tip + 1)}
        accessibilityRole="button"
        accessibilityLabel="Next tip from Bittu"
        style={{ position: 'absolute', right: 6, top: 56, width: 100, height: 100, alignItems: 'center' }}
      >
        <Bob amp={5} duration={3000}>
          <Bittu mood={worried ? 'worried' : 'happy'} size={98} shadow={false} />
        </Bob>
      </Pressable>
      <View
        accessible
        accessibilityRole="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct)}
        accessibilityLabel="Budget used"
        style={{ marginTop: 'auto', height: 14, borderRadius: 7, backgroundColor: 'rgba(20,20,20,0.18)' }}
      >
        <Smooth size ms={500} style={{ width: `${pct}%`, height: '100%', borderRadius: 7, backgroundColor: C.ink }} />
      </View>
      <Enter
        key={tip}
        kind="pop"
        pointerEvents="none"
        accessibilityLiveRegion="polite"
        style={{
          position: 'absolute',
          right: 12,
          top: 12,
          maxWidth: 122,
          paddingVertical: 7,
          paddingHorizontal: 11,
          borderRadius: 14,
          borderBottomRightRadius: 4,
          backgroundColor: C.white,
          borderWidth: 2,
          borderColor: C.ink,
        }}
      >
        <Text maxFontSizeMultiplier={1.1} style={{ fontFamily: F.bold, fontSize: 12, lineHeight: 15.6, color: C.ink }}>{tips[tip % tips.length]}</Text>
      </Enter>
    </>
  );
});

const heading = { fontFamily: F.bold, fontSize: 16, color: C.ink } as const;

const WeekCard = memo(function WeekCard({ sum }: { sum: Summary }) {
  const [day, setDay] = useState(6);
  const max = Math.max(1, ...sum.week.map((d) => d.v));
  const sel = sum.week[day];
  return (
    <>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <Text style={heading} accessibilityRole="header">
          Last 7 days
        </Text>
        <Text style={display(16, { lineHeight: 21 })} accessibilityLiveRegion="polite">
          {sel.full} · {money(sel.v)}
        </Text>
      </View>
      <View style={{ flex: 1, flexDirection: 'row', gap: 6 }}>
        {sum.week.map((d, i) => {
          const on = i === day;
          return (
            <Pressable
              key={d.iso}
              onPress={() => setDay(i)}
              accessibilityRole="button"
              aria-selected={on}
              accessibilityLabel={`${d.full}, ${moneyA11y(d.v)}`}
              style={{ flex: 1, justifyContent: 'flex-end', alignItems: 'center', gap: 6 }}
            >
              <Smooth
                size
                ms={320}
                style={{
                  width: '100%',
                  borderRadius: 9,
                  height: Math.max(6, Math.round((d.v / max) * 96)),
                  backgroundColor: on ? C.ink : d.v === 0 ? '#EFE8DC' : '#E3D9C9',
                }}
              />
              <Text style={{ fontFamily: F.bold, fontSize: 12, lineHeight: 15, color: on ? C.ink : '#6E665C' }}>{d.letter}</Text>
            </Pressable>
          );
        })}
      </View>
    </>
  );
});

function CategoriesCard({ sum, filter, onFilter }: { sum: Summary; filter: Filter; onFilter: (f: Filter) => void }) {
  return (
    <>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 2 }}>
        <Text style={heading} accessibilityRole="header">
          Where it’s going
        </Text>
        <Text style={{ fontFamily: F.bold, fontSize: 12, color: C.ink }}>Tap to filter ↓</Text>
      </View>
      {sum.topCats.map((r) => {
        const on = filter === r.id;
        const row = { fontFamily: F.bold, fontSize: 13, lineHeight: 17, color: C.ink } as const;
        return (
          <Pressable
            key={r.id}
            onPress={() => onFilter(on ? 'all' : r.id)}
            accessibilityRole="button"
            aria-selected={on}
            accessibilityLabel={`${r.name}, ${moneyA11y(r.spent)}${r.limit > 0 ? ` of ${moneyA11y(r.limit)}` : ''}${r.over ? ', over limit' : ''}. Show in Recent`}
            style={{
              flex: 1,
              justifyContent: 'center',
              paddingHorizontal: 8,
              marginHorizontal: -8,
              borderRadius: 12,
              gap: 4,
              backgroundColor: on ? 'rgba(255,255,255,0.55)' : 'transparent',
            }}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <Text style={[row, { flexShrink: 1 }]} numberOfLines={1}>{r.over ? `${r.name} · over!` : r.name}</Text>
              <Text style={row}>{r.limit > 0 ? `${money(r.spent)} / ${money(r.limit)}` : money(r.spent)}</Text>
            </View>
            {r.limit > 0 && (
              <View style={{ height: 8, borderRadius: 4, backgroundColor: 'rgba(20,20,20,0.15)', overflow: 'hidden' }}>
                <Smooth size ms={500} style={{ width: `${r.pct}%`, height: '100%', borderRadius: 4, backgroundColor: r.over ? C.tomato : C.ink }} />
              </View>
            )}
          </Pressable>
        );
      })}
    </>
  );
}

/** Home's swipeable stack: Spent so far → Last 7 days → Where it's going, looping. */
export function HomeDeck({
  sum,
  tips,
  filter,
  onFilter,
}: {
  sum: Summary;
  tips: string[];
  filter: Filter;
  onFilter: (f: Filter) => void;
}) {
  const [card, setCard] = useState(0);
  const step = useCallback((by: number) => setCard((c) => (c + by + N) % N), []);

  return (
    <View style={{ gap: 0 }}>
      <Deck
        card={card}
        onStep={step}
        items={[
          { name: NAMES[0], bg: C.tomato, style: { paddingVertical: 18, paddingHorizontal: 20, gap: 4 }, body: <SpentCard sum={sum} tips={tips} /> },
          { name: NAMES[1], bg: C.white, style: { paddingVertical: 14, paddingHorizontal: 16, gap: 10 }, body: <WeekCard sum={sum} /> },
          { name: NAMES[2], bg: C.lilac, style: { paddingTop: 14, paddingBottom: 10, paddingHorizontal: 16, gap: 2 }, body: <CategoriesCard sum={sum} filter={filter} onFilter={onFilter} /> },
        ]}
      />

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 44, marginVertical: -7 }}>
        <View style={{ flexDirection: 'row', marginLeft: -11 }}>
          {NAMES.map((n, i) => (
            <Pressable
              key={n}
              onPress={() => setCard(i)}
              accessibilityRole="button"
              aria-selected={card === i}
              accessibilityLabel={`Show card ${i + 1}: ${n}`}
              style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
            >
              <Smooth size ms={300} style={{ width: card === i ? 22 : 8, height: 8, borderRadius: 4, backgroundColor: card === i ? C.ink : '#CFC4B3' }} />
            </Pressable>
          ))}
        </View>
        <Pressable
          onPress={() => step(1)}
          accessibilityRole="button"
          accessibilityLabel={`Next card: ${NAMES[(card + 1) % N]}`}
          style={{ height: 44, paddingHorizontal: 4, flexDirection: 'row', alignItems: 'center', gap: 4 }}
        >
          <Text style={{ fontFamily: F.bold, fontSize: 13, color: C.muted }}>{NAMES[(card + 1) % N].replace("'", '’')}</Text>
          <Icon name="chevron" size={14} stroke={2.6} color={C.muted} />
        </Pressable>
      </View>
    </View>
  );
}
