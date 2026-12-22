import { router } from 'expo-router';
import React, { memo } from 'react';
import { View } from 'react-native';
import { CAT } from '../lib/categories';
import { money, moneyA11y, relDay } from '../lib/format';
import type { Expense } from '../lib/types';
import { useApp } from '../store';
import { C, display, F } from '../theme';
import { Squish } from './Motion';
import { Text } from './Text';
import { Icon } from './ui';

/** One expense in a list. Tapping it opens it for editing, or its trip. */
export const ExpenseRow = memo(function ExpenseRow({ e, day = true }: { e: Expense; day?: boolean }) {
  const setActive = useApp((s) => s.setActiveTrip);
  const gone = useApp((s) => !!e.tripId && !!s.trips[e.tripId]?.left);
  const c = CAT[e.category];
  const kind = e.tripId ? 'Trip' : c.name;
  const open = () => {
    if (!e.tripId) return router.push({ pathname: '/add', params: { id: e.id } });
    if (gone) return;
    setActive(e.tripId);
    router.push('/trip');
  };
  return (
    <Squish
      onPress={open}
      disabled={gone}
      accessibilityRole="button"
      accessibilityLabel={`${e.note || c.name}, ${kind}, ${relDay(e.date)}, ${moneyA11y(e.amount)}. ${gone ? '' : e.tripId ? 'Opens the trip' : 'Edit'}`}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, paddingHorizontal: 10, borderRadius: 18, backgroundColor: C.white }}
    >
      <View style={{ width: 46, height: 46, borderRadius: 14, backgroundColor: c.tile, alignItems: 'center', justifyContent: 'center', borderWidth: c.tile === C.white ? 2 : 0 }}>
        <Icon name={c.icon} size={22} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={{ fontFamily: F.semibold, fontSize: 15, color: C.ink }} numberOfLines={1}>
          {e.note || c.name}
        </Text>
        <Text style={{ fontFamily: F.body, fontSize: 13, color: C.muted }}>{day ? `${kind} · ${relDay(e.date)}` : kind}</Text>
      </View>
      <Text style={display(17, { lineHeight: 22 })}>−{money(e.amount)}</Text>
    </Squish>
  );
});
