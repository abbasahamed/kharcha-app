import { router } from 'expo-router';
import { goBack } from '../../lib/goBack';
import React from 'react';
import { View } from 'react-native';
import { Text } from '../../components/Text';
import { BittuSuitcase } from '../../components/Bittu';
import { Bob, Squish } from '../../components/Motion';
import { Screen } from '../../components/Screen';
import { Stage } from '../../components/Stage';
import { CircleButton, Icon, Tag } from '../../components/ui';
import { dateRange } from '../../lib/format';
import { useApp } from '../../store';
import { C, display, F } from '../../theme';

export default function TripStart() {
  const trips = useApp((s) => s.trips);
  const setActive = useApp((s) => s.setActiveTrip);
  const mine = Object.values(trips)
    .filter((b) => !b.left)
    .sort((a, b) => (a.trip.startDate < b.trip.startDate ? 1 : -1));
  return (
    <Screen bg={C.sky} gap={16}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <CircleButton icon="back" label="Back to home" onPress={() => goBack()} />
        <Tag style={{ alignSelf: 'center' }}>No account needed</Tag>
      </View>

      <View accessibilityRole="header" accessibilityLabel="Trips, together." style={{ marginTop: 4 }}>
        <Text style={display(58, { lineHeight: 54 })}>Trips,</Text>
        <View
          style={{
            alignSelf: 'flex-start',
            marginTop: 6,
            paddingHorizontal: 12,
            paddingBottom: 6,
            borderRadius: 14,
            backgroundColor: C.sunflower,
            borderWidth: 3,
            borderColor: C.ink,
            transform: [{ rotate: '-2deg' }],
          }}
        >
          <Text style={display(58, { lineHeight: 60 })}>together.</Text>
        </View>
      </View>
      <Text style={{ fontFamily: F.medium, fontSize: 17, lineHeight: 24, color: C.ink }}>
        Start a trip or hop into a friend’s with a code. No sign-up, no phone number.
      </Text>

      <Stage max={230} min={130} ratio={200 / 240}>
        {(width) => (
          <Bob amp={8}>
            <BittuSuitcase width={width} />
          </Bob>
        )}
      </Stage>

      <Squish
        onPress={() => router.push('/trip/create')}
        accessibilityRole="button"
        accessibilityLabel="Start a new trip. Get a code and QR to share"
        style={{ minHeight: 84, paddingVertical: 16, paddingHorizontal: 18, borderRadius: 24, backgroundColor: C.ink, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}
      >
        <View style={{ gap: 2, flex: 1 }}>
          <Text style={display(24, { color: C.white, lineHeight: 28 })}>Start a new trip</Text>
          <Text style={{ fontFamily: F.body, fontSize: 14, color: '#D0D0D0' }}>Get a code and QR to share</Text>
        </View>
        <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: C.sunflower, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="plus" size={24} stroke={2.6} />
        </View>
      </Squish>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        {(
          [
            ['Scan QR', 'qr', '/trip/scan'],
            ['Enter code', 'keyboard', '/trip/join'],
          ] as const
        ).map(([label, icon, href]) => (
          <Squish
            key={label}
            onPress={() => router.push(href)}
            accessibilityRole="button"
            accessibilityLabel={label}
            style={{ flex: 1, height: 104, padding: 14, borderRadius: 24, backgroundColor: C.white, borderWidth: 2, borderColor: C.ink, justifyContent: 'space-between' }}
          >
            <Icon name={icon} size={30} />
            <Text style={{ fontFamily: F.extrabold, fontSize: 17, color: C.ink }}>{label}</Text>
          </Squish>
        ))}
      </View>

      {mine.length > 0 && (
        <View style={{ gap: 8 }}>
          <Text style={display(24, { marginTop: 4 })} accessibilityRole="header">
            Your trips
          </Text>
          {mine.map((b) => (
            <Squish
              key={b.trip.id}
              onPress={() => {
                setActive(b.trip.id);
                router.dismissTo('/trip');
              }}
              accessibilityRole="button"
              accessibilityLabel={`Open ${b.trip.name}, ${dateRange(b.trip.startDate, b.trip.endDate)}`}
              style={{ minHeight: 68, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 20, backgroundColor: C.white, borderWidth: 2, borderColor: C.ink, flexDirection: 'row', alignItems: 'center', gap: 12 }}
            >
              <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: C.sunflower, borderWidth: 2, borderColor: C.ink, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="suitcase" size={22} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={{ fontFamily: F.bold, fontSize: 16, color: C.ink }} numberOfLines={1}>{b.trip.name}</Text>
                <Text style={{ fontFamily: F.body, fontSize: 13, color: C.muted }}>{dateRange(b.trip.startDate, b.trip.endDate)}</Text>
              </View>
              <Icon name="chevron" size={18} stroke={2.4} />
            </Squish>
          ))}
        </View>
      )}
    </Screen>
  );
}
