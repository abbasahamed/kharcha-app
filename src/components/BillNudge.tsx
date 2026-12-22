import { router } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import { diffDays, fromISO, money } from '../lib/format';
import { untouchedExamples, useApp } from '../store';
import { C, F } from '../theme';
import { Squish } from './Motion';
import { Text } from './Text';
import { Icon } from './ui';

/** On Home when a bill is due by tomorrow, or late. */
export function BillNudge() {
  const bills = useApp((s) => s.bills);
  const kept = useApp((s) => s.keptExamples);
  const day = useApp((s) => s.day);
  const examples = kept ? [] : untouchedExamples(bills);
  const soon = bills
    .filter((b) => !examples.includes(b) && !b.paidAt && !b.autopay && diffDays(fromISO(b.dueDate), fromISO(day)) <= 1)
    .sort((a, b) => (a.dueDate < b.dueDate ? -1 : 1));
  if (!soon.length) return null;
  const n = diffDays(fromISO(soon[0].dueDate), fromISO(day));
  const text =
    soon.length > 1
      ? `${soon.length} bills need paying · ${money(soon.reduce((a, b) => a + b.amount, 0))}`
      : `${soon[0].name} ${n < 0 ? 'is late' : n === 0 ? 'is due today' : 'is due tomorrow'} · ${money(soon[0].amount)}`;
  return (
    <Squish
      onPress={() => router.navigate('/bills')}
      accessibilityRole="button"
      accessibilityLabel={`${text}. Open bills`}
      style={{ minHeight: 52, borderRadius: 18, borderWidth: 2, borderColor: C.ink, backgroundColor: C.sunflower, paddingHorizontal: 14, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 10 }}
    >
      <Icon name="bell" size={20} stroke={2.4} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={{ fontFamily: F.bold, fontSize: 14, color: C.ink }}>{text}</Text>
      </View>
      <Icon name="chevron" size={16} stroke={2.6} />
    </Squish>
  );
}
