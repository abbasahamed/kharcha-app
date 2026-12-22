import { router } from 'expo-router';
import { goBack } from '../../lib/goBack';
import React, { useState } from 'react';
import { KeyboardAvoidingView, View } from 'react-native';
import { Text, TextInput } from '../../components/Text';
import { DateField } from '../../components/DateField';
import { Screen } from '../../components/Screen';
import { Chip, CircleButton, Icon, PillButton, s } from '../../components/ui';
import { addDays, dayMonth, toISO, today } from '../../lib/format';
import { useApp } from '../../store';
import { tripRepo } from '../../trips/repo';
import { C, display, F } from '../../theme';

const CURS: [string, string][] = [
  ['INR', '₹ INR'],
  ['USD', '$ USD'],
  ['EUR', '€ EUR'],
  ['THB', '฿ THB'],
];

export default function TripCreate() {
  const profile = useApp((x) => x.profile);
  const setActive = useApp((x) => x.setActiveTrip);
  const [name, setName] = useState('');
  const [from, setFrom] = useState(toISO(today()));
  const [to, setTo] = useState(toISO(addDays(today(), 4)));
  const [cur, setCur] = useState('INR');
  const [me, setMe] = useState(profile?.name ?? '');
  const [busy, setBusy] = useState(false);

  const ready = name.trim().length > 0 && me.trim().length > 0;
  const hint = !name.trim() ? 'Give the trip a name' : 'Add your name to continue';

  const create = async () => {
    if (!ready || busy) return;
    setBusy(true);
    try {
      const b = await tripRepo.createTrip({
        name: name.trim(),
        startDate: from,
        endDate: to < from ? from : to,
        currency: cur,
        myName: me.trim(),
        myColor: profile?.avatarColor ?? C.sunflower,
      });
      setActive(b.trip.id);
      router.replace('/trip/invite');
    } finally {
      setBusy(false);
    }
  };

  const dateBox = (which: 'from' | 'to', label: string, value: string) => (
    <View style={{ flex: 1, gap: 6 }}>
      <Text style={s.label}>{label}</Text>
      <DateField
        value={value}
        min={which === 'to' ? from : undefined}
        onChange={(iso) => {
          if (which === 'to') return setTo(iso);
          setFrom(iso);
          if (to < iso) setTo(iso);
        }}
        label={`${label} date, ${dayMonth(value)}. Change`}
        style={[s.input, { justifyContent: 'center' }]}
      >
        <Text style={{ fontFamily: F.semibold, fontSize: 16, color: C.ink }}>{dayMonth(value)}</Text>
      </DateField>
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="height">
      <Screen
        bg={C.sunflower}
        scroll
        gap={16}
        footer={
          ready ? (
            <PillButton title={busy ? 'Creating…' : 'Create trip & get code'} iconRight="arrow" onPress={create} />
          ) : (
            <PillButton title={hint} disabled bg="#F2C21A" fg="#4A3C00" textStyle={{ fontFamily: F.bold, fontSize: 16 }} />
          )
        }
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <CircleButton icon="back" label="Back" onPress={() => goBack()} />
          <Text style={{ fontFamily: F.bold, fontSize: 15, color: C.ink }}>Step 1 of 2</Text>
          <View style={{ width: 48 }} />
        </View>

        <Text style={display(44)} accessibilityRole="header">
          Where are you headed?
        </Text>

        <View style={{ gap: 6 }}>
          <Text style={s.label}>Trip name</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="e.g. Goa trip"
            placeholderTextColor="#8A8070"
            maxLength={28}
            accessibilityLabel="Trip name"
            style={[s.input, { height: 56, borderRadius: 18, backgroundColor: C.white, fontFamily: F.display, fontSize: 22 }]}
          />
        </View>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          {dateBox('from', 'From', from)}
          {dateBox('to', 'To', to)}
        </View>
        <View style={{ gap: 6 }}>
          <Text style={s.label}>Currency</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {CURS.map(([k, label]) => (
              <Chip key={k} label={label} on={cur === k} onPress={() => setCur(k)} flex />
            ))}
          </View>
        </View>

        <View style={{ gap: 6 }}>
          <Text style={s.label}>What should friends call you?</Text>
          <TextInput
            value={me}
            onChangeText={setMe}
            placeholder="Your first name"
            placeholderTextColor="#8A8070"
            maxLength={16}
            accessibilityLabel="What should friends call you?"
            style={s.input}
          />
        </View>

        <View style={{ borderRadius: 18, backgroundColor: C.sunflowerPale, paddingVertical: 12, paddingHorizontal: 14, flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
          <Icon name="shieldCheck" size={20} />
          <Text style={{ flex: 1, fontFamily: F.body, fontSize: 14, lineHeight: 20, color: C.ink }}>
            No sign-up. Your name only lives inside this trip, and you can lock it once everyone’s in.
          </Text>
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}
