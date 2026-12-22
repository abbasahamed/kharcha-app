import { router } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import { Empty, FormScreen } from '../components/Form';
import { Squish } from '../components/Motion';
import { Text } from '../components/Text';
import { PillButton } from '../components/ui';
import { dayMonth, money, moneyA11y } from '../lib/format';
import { useBudget } from '../lib/hooks';
import { useApp } from '../store';
import { C, display, F } from '../theme';

/** Money in, money out and goals. */
export default function Savings() {
  const { state } = useBudget();
  const incomes = useApp((s) => s.incomes);
  const goals = useApp((s) => s.goals);
  const now = incomes.filter((i) => i.date >= state.period.start && i.date <= state.period.end);
  const total = now.reduce((a, i) => a + i.amount, 0);
  const left = total - state.spent;
  const tile = (label: string, v: number, bg: string) => (
    <View style={{ flex: 1, borderRadius: 16, backgroundColor: bg, paddingVertical: 10, paddingHorizontal: 12 }} accessible accessibilityLabel={`${label} ${moneyA11y(v)}`}>
      <Text style={{ fontFamily: F.semibold, fontSize: 13, color: C.ink }}>{label}</Text>
      <Text style={display(22, { lineHeight: 28 })} numberOfLines={1} adjustsFontSizeToFit>{money(v)}</Text>
    </View>
  );
  const head = (t: string) => (
    <Text style={display(26, { marginTop: 4 })} accessibilityRole="header">
      {t}
    </Text>
  );
  return (
    <FormScreen bg={C.mint} title="Income & savings">
      <View style={{ borderRadius: 28, backgroundColor: C.ink, padding: 18, gap: 12 }}>
        <View>
          <Text style={{ fontFamily: F.semibold, fontSize: 13, color: '#C9C9C9' }}>
            {total ? (left >= 0 ? `Left over from ${state.period.monthName}` : `Spent past your ${state.period.monthName} income`) : `No income added for ${state.period.monthName}`}
          </Text>
          <Text style={display(46, { color: total && left < 0 ? C.apricot : C.sunflower, lineHeight: 52 })} numberOfLines={1} adjustsFontSizeToFit>
            {total ? money(left) : '₹0'}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {tile('Came in', total, C.mint)}
          {tile('Went out', state.spent, C.apricot)}
        </View>
      </View>
      <PillButton title="Add income" icon="plus" height={56} onPress={() => router.push('/income')} />

      {head('Goals')}
      {!goals.length && <Empty title="Saving for something?" sub="A phone, a trip, an emergency fund. Set a target and add to it when you can." />}
      {goals.map((g) => {
        const pct = Math.min(100, Math.floor((g.saved / g.target) * 100));
        return (
          <Squish
            key={g.id}
            onPress={() => router.push({ pathname: '/goal', params: { id: g.id } })}
            accessibilityRole="button"
            accessibilityLabel={`${g.name}, ${moneyA11y(g.saved)} of ${moneyA11y(g.target)}, ${pct} percent. Open`}
            style={{ borderRadius: 24, backgroundColor: g.color, borderWidth: 2, borderColor: C.ink, padding: 16, gap: 10 }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Text style={[display(22, { lineHeight: 27 }), { flex: 1 }]} numberOfLines={2}>{g.name}</Text>
              <Text style={{ fontFamily: F.bold, fontSize: 14, color: C.ink }}>{pct >= 100 ? 'Done!' : `${pct}%`}</Text>
            </View>
            <View style={{ height: 14, borderRadius: 7, borderWidth: 2, borderColor: C.ink, backgroundColor: C.white, overflow: 'hidden' }}>
              <View style={{ width: `${pct}%`, height: '100%', backgroundColor: C.ink }} />
            </View>
            <Text style={{ fontFamily: F.semibold, fontSize: 14, color: C.ink }}>
              {money(g.saved)} of {money(g.target)}
            </Text>
          </Squish>
        );
      })}
      <PillButton title="New goal" icon="plus" variant="white" height={56} textStyle={{ fontSize: 16 }} onPress={() => router.push('/goal')} />

      {incomes.length > 0 && head('Money in')}
      <View style={{ gap: 6 }}>
        {incomes.slice(0, 60).map((i) => (
          <Squish
            key={i.id}
            onPress={() => router.push({ pathname: '/income', params: { id: i.id } })}
            accessibilityRole="button"
            accessibilityLabel={`${i.note || 'Income'}, ${dayMonth(i.date)}, ${moneyA11y(i.amount)}. Edit`}
            style={{ minHeight: 56, borderRadius: 18, backgroundColor: C.white, paddingVertical: 8, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}
          >
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={{ fontFamily: F.semibold, fontSize: 15, color: C.ink }} numberOfLines={1}>{i.note || 'Income'}</Text>
              <Text style={{ fontFamily: F.body, fontSize: 13, color: C.muted }}>{dayMonth(i.date)}</Text>
            </View>
            <Text style={display(17, { lineHeight: 22 })}>+{money(i.amount)}</Text>
          </Squish>
        ))}
      </View>
    </FormScreen>
  );
}
