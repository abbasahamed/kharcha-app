import React from 'react';
import { View } from 'react-native';
import { Text } from './Text';
import { dateRange } from '../lib/format';
import type { TripBundle } from '../lib/types';
import { C, F } from '../theme';
import { Avatar } from './ui';

export function tripLine(b: TripBundle) {
  const org = b.members.find((m) => m.id === b.trip.organiserMemberId);
  const joined = b.members.filter((m) => m.deviceId).length;
  return `${dateRange(b.trip.startDate, b.trip.endDate)} · started by ${org?.displayName ?? 'a friend'} · ${joined} in`;
}

export function Faces({ b, size = 34 }: { b: TripBundle; size?: number }) {
  const joined = b.members.filter((m) => m.deviceId).slice(0, 5);
  return (
    <View style={{ flexDirection: 'row', paddingLeft: 10 }} aria-hidden>
      {joined.map((m) => (
        <Avatar key={m.id} name={m.displayName} color={m.color} size={size} style={{ marginLeft: -10 }} fontSize={13} />
      ))}
    </View>
  );
}

export function TripPreviewText({ b, big = 34 }: { b: TripBundle; big?: number }) {
  return (
    <View style={{ flex: 1, gap: 2 }}>
      <Text style={{ fontFamily: F.display, fontSize: big, letterSpacing: -big * 0.035, color: C.ink }} numberOfLines={1}>
        {b.trip.name}
      </Text>
      <Text style={{ fontFamily: F.body, fontSize: 14, color: C.muted }}>{tripLine(b)}</Text>
    </View>
  );
}
