import { router } from 'expo-router';
import React, { memo, useDeferredValue, useMemo, useState } from 'react';
import { FlatList, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { ExpenseRow } from '../components/ExpenseRow';
import { Empty } from '../components/Form';
import { Text, TextInput } from '../components/Text';
import { Chip, CircleButton, Icon } from '../components/ui';
import { pastPeriod } from '../lib/budget';
import { CAT, CATEGORIES } from '../lib/categories';
import { exportSpending } from '../lib/exportData';
import { dayLong, dateRange, diffDays, fromISO, money, relDay, today } from '../lib/format';
import { goBack } from '../lib/goBack';
import { useBudget } from '../lib/hooks';
import { usePageColor } from '../lib/pageColor';
import { matches } from '../lib/search';
import type { CategoryId, Expense } from '../lib/types';
import { C, column, display, F } from '../theme';

type Line = { day: string; total: number } | { e: Expense };

const dayName = (iso: string) => {
  const old = fromISO(iso).getFullYear() !== today().getFullYear();
  return diffDays(today(), fromISO(iso)) < 2 ? relDay(iso) : dayLong(iso) + (old ? ` ${fromISO(iso).getFullYear()}` : '');
};

const DayHead = memo(function DayHead({ day, total }: { day: string; total: number }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10, paddingTop: 12, paddingBottom: 6, paddingHorizontal: 4 }}>
      <Text style={{ fontFamily: F.bold, fontSize: 14, color: C.ink }} accessibilityRole="header">{dayName(day)}</Text>
      <Text style={{ fontFamily: F.semibold, fontSize: 14, color: C.muted }}>{money(total)}</Text>
    </View>
  );
});

const renderLine = ({ item }: { item: Line }) =>
  'e' in item ? (
    <View style={{ marginBottom: 6 }}>
      <ExpenseRow e={item.e} day={false} />
    </View>
  ) : (
    <DayHead {...item} />
  );

/** Every expense, month by month, and search across all of them. */
export default function Spending() {
  const { all, profile } = useBudget();
  const ins = useSafeAreaInsets();
  usePageColor(C.paper);
  const [back, setBack] = useState(0);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<'all' | CategoryId>('all');

  const p = pastPeriod(profile.payday, back);
  const oldest = all.length ? all[all.length - 1].date : p.start;
  const searching = !!q.trim();
  // The box shows each letter at once; the list catches up a moment later, so typing never stutters.
  const wanted = useDeferredValue(q);
  const list = useMemo(
    () => all.filter((e) => (cat === 'all' || e.category === cat) && (wanted.trim() ? matches(e, wanted) : e.date >= p.start && e.date <= p.end)),
    [all, cat, wanted, p.start, p.end],
  );
  const total = list.reduce((a, e) => a + e.amount, 0);
  const lines = useMemo(() => {
    const out: Line[] = [];
    let head: { day: string; total: number } | undefined;
    for (const e of list) {
      if (head?.day !== e.date) out.push((head = { day: e.date, total: 0 }));
      head.total += e.amount;
      out.push({ e });
    }
    return out;
  }, [list]);
  const used = useMemo(() => CATEGORIES.concat(CAT.other).filter((c) => all.some((e) => e.category === c.id)), [all]);
  return (
    <View style={{ flex: 1, backgroundColor: C.paper }}>
      <StatusBar style="dark" />
      <FlatList
        data={lines}
        keyExtractor={(x) => ('e' in x ? x.e.id : x.day)}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        initialNumToRender={14}
        contentContainerStyle={[column, { paddingTop: ins.top + 18, paddingBottom: ins.bottom + 28, paddingHorizontal: 20 }]}
        ListHeaderComponent={
          <View style={{ gap: 14, marginBottom: 4 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <CircleButton icon="back" label="Back" onPress={goBack} />
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <CircleButton icon="refresh" label="Repeating expenses" onPress={() => router.push('/repeats')} />
                <CircleButton icon="download" label="Export to a spreadsheet" onPress={exportSpending} />
              </View>
            </View>
            <Text style={display(42)} accessibilityRole="header">
              All spending
            </Text>
            <View style={{ height: 52, borderRadius: 26, borderWidth: 2, borderColor: C.ink, backgroundColor: C.white, flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingRight: 2, gap: 10 }}>
              <Icon name="search" size={20} stroke={2.4} />
              <TextInput
                value={q}
                onChangeText={setQ}
                placeholder="Search every month"
                placeholderTextColor={C.muted}
                accessibilityLabel="Search your expenses"
                autoCorrect={false}
                returnKeyType="search"
                maxLength={40}
                style={{ flex: 1, minWidth: 0, height: '100%', padding: 0, fontFamily: F.semibold, fontSize: 16, color: C.ink }}
              />
              {searching && <CircleButton icon="close" label="Clear search" size={44} border={false} onPress={() => setQ('')} />}
            </View>
            {used.length > 1 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }} keyboardShouldPersistTaps="handled">
                <Chip label="All" on={cat === 'all'} onPress={() => setCat('all')} tile={C.white} icon="all" />
                {used.map((c) => (
                  <Chip key={c.id} label={c.name} on={cat === c.id} onPress={() => setCat(c.id)} tile={c.tile} icon={c.icon} />
                ))}
              </ScrollView>
            )}
            <View style={{ borderRadius: 24, borderWidth: 2, borderColor: C.ink, backgroundColor: C.sunflower, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              {!searching && <CircleButton icon="back" label="Earlier month" size={44} onPress={() => setBack((n) => n + 1)} disabled={p.start <= oldest} />}
              <View style={{ flex: 1, minWidth: 0, alignItems: searching ? 'flex-start' : 'center' }} accessible accessibilityLiveRegion="polite">
                <Text style={{ fontFamily: F.semibold, fontSize: 13, color: C.ink }} numberOfLines={1} adjustsFontSizeToFit>
                  {searching ? `${list.length} found` : `${p.monthName} · ${dateRange(p.start, p.end)}`}
                </Text>
                <Text style={display(30, { lineHeight: 36 })} numberOfLines={1} adjustsFontSizeToFit>
                  {money(total)}
                </Text>
              </View>
              {!searching && <CircleButton icon="arrow" label="Later month" size={44} onPress={() => setBack((n) => n - 1)} disabled={back === 0} />}
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={{ marginTop: 10 }}>
            <Empty title={searching ? 'Nothing found.' : 'Nothing logged here.'} sub={searching ? 'Try a shorter word, a category or an amount.' : 'Expenses from this month will show up here.'} />
          </View>
        }
        renderItem={renderLine}
        maxToRenderPerBatch={8}
        windowSize={9}
      />
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: ins.top, backgroundColor: C.paper }} />
    </View>
  );
}
