import { router } from 'expo-router';
import { goBack } from '../../lib/goBack';
import React, { useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { Text, TextInput } from '../../components/Text';
import { Screen } from '../../components/Screen';
import { Avatar, CircleButton, Icon, PillButton, s, Tag } from '../../components/ui';
import { AVATAR_COLORS } from '../../lib/categories';
import { useApp } from '../../store';
import { tripRepo } from '../../trips/repo';
import { usePendingJoin } from '../../trips/pending';
import { notify } from '../../lib/alert';
import { C, display, F } from '../../theme';

export default function TripName() {
  const dot = useWindowDimensions().width < 360 ? 44 : 48;
  const pending = usePendingJoin((x) => x.bundle);
  const setPending = usePendingJoin((x) => x.set);
  const profile = useApp((x) => x.profile);
  const setActive = useApp((x) => x.setActiveTrip);
  // re-read live trip data so a spot claimed meanwhile disappears
  const live = useApp((x) => (pending ? x.trips[pending.trip.id] : undefined)) ?? pending;
  const spots = (live?.members ?? []).filter((m) => !m.deviceId && !m.left);
  const [spot, setSpot] = useState<string>(() => {
    // a spot saved under this person's own name comes first
    const mine = profile?.name.trim().toLowerCase();
    return (spots.find((m) => m.displayName.trim().toLowerCase() === mine) ?? spots[0])?.id ?? 'new';
  });
  const [newName, setNewName] = useState(profile?.name ?? '');
  const [color, setColor] = useState<string>(C.mint);
  const [busy, setBusy] = useState(false);

  if (!live) {
    return (
      <Screen bg={C.lilac}>
        <CircleButton icon="back" label="Back" onPress={() => goBack()} />
        <Text style={display(34)}>Find a trip first</Text>
        <PillButton title="Enter a code" onPress={() => router.replace('/trip/join')} />
      </Screen>
    );
  }

  const org = live.members.find((m) => m.id === live.trip.organiserMemberId);
  const isNew = spot === 'new';
  const name = isNew ? newName.trim() : spots.find((p) => p.id === spot)?.displayName ?? '';
  const ready = name.length > 0;

  const join = async () => {
    if (!ready || busy) return;
    setBusy(true);
    try {
      const tripId = await tripRepo.join(live.trip.joinCode, isNew ? { name } : { claimMemberId: spot }, color);
      setActive(tripId);
      setPending(undefined);
      if (router.canDismiss()) {
        router.dismissAll();
        router.replace('/home');
        router.push('/trip');
      } else {
        // opened from an invite link: nothing is behind this screen
        router.replace('/trip');
      }
    } catch (e: any) {
      notify('Couldn\u2019t join', e?.message ?? 'Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen typing bg={C.lilac} scroll gap={16}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <CircleButton icon="back" label="Back" onPress={() => goBack()} />
        <Tag style={{ alignSelf: 'center' }}>Joining {live.trip.name}</Tag>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={{ boxShadow: '5px 5px 0px #141414', borderRadius: 42 }}>
          <Avatar name={ready ? name : '?'} color={color} size={84} border={3} fontSize={40} />
        </View>
        <Text style={display(38, { flex: 1 })} accessibilityRole="header">
          Who are you on this trip?
        </Text>
      </View>

      <View style={{ gap: 8 }}>
        {spots.length > 0 && <Text style={s.label}>{org?.displayName ?? 'The organiser'} saved a spot for</Text>}
        {[...spots.map((p) => ({ id: p.id, name: p.displayName, note: 'Not claimed yet' })), { id: 'new', name: 'I\u2019m not on the list', note: '' }].map((p) => {
          const on = spot === p.id;
          return (
            <Pressable
              key={p.id}
              onPress={() => setSpot(p.id)}
              accessibilityRole="radio"
              aria-checked={on}
              style={{ minHeight: 56, paddingHorizontal: 14, borderRadius: 18, borderWidth: 2, borderColor: C.ink, backgroundColor: on ? C.ink : C.white, flexDirection: 'row', alignItems: 'center', gap: 12 }}
            >
              <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: on ? C.white : C.ink, alignItems: 'center', justifyContent: 'center' }}>
                {on && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: C.sunflower }} />}
              </View>
              <Text style={{ flex: 1, fontFamily: F.bold, fontSize: 16, color: on ? C.white : C.ink }}>{p.name}</Text>
              {!!p.note && <Text style={{ fontFamily: F.semibold, fontSize: 12, color: on ? C.white : C.ink, opacity: 0.85 }}>{p.note}</Text>}
            </Pressable>
          );
        })}
      </View>

      {isNew && (
        <View style={{ gap: 6 }}>
          <Text style={s.label}>Your name on this trip</Text>
          <TextInput
            value={newName}
            onChangeText={setNewName}
            placeholder="First name or nickname"
            placeholderTextColor="#5E5490"
            maxLength={16}
            accessibilityLabel="Your name on this trip"
            style={[s.input, { backgroundColor: C.white }]}
          />
        </View>
      )}

      <View style={{ gap: 8 }}>
        <Text style={s.label}>Pick your colour</Text>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {AVATAR_COLORS.map(([c, label]) => {
            const on = c === color;
            return (
              <Pressable
                key={c}
                onPress={() => setColor(c)}
                accessibilityRole="radio"
                aria-checked={on}
                accessibilityLabel={label}
                style={{
                  width: dot,
                  height: dot,
                  borderRadius: dot / 2,
                  borderWidth: 3,
                  borderColor: C.ink,
                  backgroundColor: c,
                  boxShadow: on ? '0px 0px 0px 3px #FFFFFF, 0px 0px 0px 6px #141414' : undefined,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {on && <Icon name="check" size={18} stroke={3.2} />}
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={{ marginTop: 'auto', gap: 12, paddingTop: 8 }}>
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
          <Icon name="shield" size={18} />
          <Text style={{ flex: 1, fontFamily: F.body, fontSize: 13, lineHeight: 18, color: C.ink }}>No account, email or phone number. Friends only see your name and colour.</Text>
        </View>
        {ready ? (
          <PillButton title={busy ? 'Joining…' : `Join as ${name}`} onPress={join} border={false} />
        ) : (
          <PillButton title="Type your name to join" disabled bg="#ADA0EE" fg="#2A2350" textStyle={{ fontFamily: F.bold, fontSize: 16 }} />
        )}
      </View>
    </Screen>
  );
}
