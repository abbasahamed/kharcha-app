import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { Text } from '../../components/Text';
import { BillNudge } from '../../components/BillNudge';
import { ExpenseRow } from '../../components/ExpenseRow';
import { HomeDeck } from '../../components/HomeDeck';
import { Squish } from '../../components/Motion';
import { Screen } from '../../components/Screen';
import { Avatar, Chip, Icon } from '../../components/ui';
import { tips } from '../../lib/budget';
import { CAT, MAIN_CATS } from '../../lib/categories';
import { today, WEEKDAY_FULL, MONTH } from '../../lib/format';
import { useActiveTrip, useBudget } from '../../lib/hooks';
import type { CategoryId } from '../../lib/types';
import { C, display, F } from '../../theme';

export default function Home() {
  const sum = useBudget();
  const { profile, limits, state } = sum;
  const { bundle } = useActiveTrip();
  const [cat, setCat] = useState<'all' | CategoryId>('all');

  const { width, fontScale } = useWindowDimensions();
  const iconOnly = (width < 350 || (width < 400 && fontScale > 1.15)) && !!bundle && bundle.trip.name.length > 5;
  const t = today();
  const tipList = useMemo(() => tips(state, limits, profile.watchedCategories), [state, limits, profile.watchedCategories]);
  const recent = state.list.filter((e) => cat === 'all' || e.category === cat).slice(0, 30);

  return (
    <Screen bg={C.paper} scroll padTop={8} padBottom={112} gap={10}>
      {/* header */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <View style={{ gap: 2, flexGrow: 1, flexShrink: 1 }}>
          <Text style={{ fontFamily: F.medium, fontSize: 14, color: C.muted }} numberOfLines={1} adjustsFontSizeToFit>
            {WEEKDAY_FULL[t.getDay()]}, {t.getDate()} {MONTH[t.getMonth()]}
          </Text>
          <Text style={display(34, { lineHeight: 36 })} accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit>
            {state.period.monthName}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 20, minWidth: 104 }}>
          <Squish
            onPress={() => router.push(bundle ? '/trip' : '/trip/start')}
            accessibilityRole="button"
            accessibilityLabel={bundle ? `Open ${bundle.trip.name} in travel mode` : 'Start or join a trip'}
            style={{
              height: 48,
              paddingLeft: 12,
              paddingRight: 14,
              borderRadius: 24,
              backgroundColor: bundle ? C.sky : C.white,
              borderWidth: 2,
              borderColor: C.ink,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              maxWidth: 136,
              flexShrink: 1,
              minWidth: 48,
              justifyContent: 'center',
            }}
          >
            <Icon name={bundle ? 'suitcase' : 'plus'} size={18} stroke={2.2} />
            {/* no room for a useful piece of a long name on the narrowest phones: the suitcase says it */}
            {!iconOnly && (
              <Text style={{ fontFamily: F.bold, fontSize: 14, color: C.ink, flexShrink: 1 }} numberOfLines={1}>
                {bundle ? bundle.trip.name : 'Trip'}
              </Text>
            )}
          </Squish>
          <Squish
            onPress={() => router.push('/profile')}
            accessibilityRole="button"
            accessibilityLabel="Profile"
          >
            <Avatar name={profile.name || '?'} color={profile.avatarColor} photoUri={profile.photoUri} size={48} fontSize={20} />
          </Squish>
        </View>
      </View>

      <HomeDeck sum={sum} tips={tipList} filter={cat} onFilter={setCat} />

      <BillNudge />

      {/* recent */}
      <View style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginVertical: -8 }}>
          <Text style={{ fontFamily: F.bold, fontSize: 17, color: C.ink }} accessibilityRole="header">
            Recent
          </Text>
          <Pressable onPress={() => router.push('/spending')} accessibilityRole="button" accessibilityLabel="Search and see all spending" style={{ height: 44, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icon name="search" size={16} stroke={2.6} />
            <Text style={{ fontFamily: F.bold, fontSize: 14, color: C.ink }}>See all</Text>
          </Pressable>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}>
          <Chip label="All" on={cat === 'all'} onPress={() => setCat('all')} tile={C.white} icon="all" />
          {MAIN_CATS.map((id) => (
            <Chip key={id} label={CAT[id].name} on={cat === id} onPress={() => setCat(id)} tile={CAT[id].tile} icon={CAT[id].icon} />
          ))}
        </ScrollView>
        <View style={{ gap: 6 }}>
          {recent.length === 0 && (
            <View style={{ padding: 16, borderRadius: 18, backgroundColor: C.white }}>
              <Text style={{ fontFamily: F.semibold, fontSize: 15, color: C.ink }}>
                {cat === 'all' ? 'No expenses yet this month.' : `No ${CAT[cat].name.toLowerCase()} spends this month.`}
              </Text>
              <Text style={{ fontFamily: F.body, fontSize: 13, color: C.muted, marginTop: 2 }}>Tap the + to log one in three taps.</Text>
            </View>
          )}
          {recent.map((e) => (
            <ExpenseRow key={e.id} e={e} />
          ))}
        </View>
      </View>
    </Screen>
  );
}
