import { useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';
import { ConfirmSheet } from '../components/ConfirmSheet';
import { DateField } from '../components/DateField';
import { AmountInput, Field, FormScreen, NoteInput } from '../components/Form';
import { Squish } from '../components/Motion';
import { Text } from '../components/Text';
import { Chip, CircleButton, Icon, PillButton, s, Toggle } from '../components/ui';
import type { IconName } from '../lib/categories';
import { cleanAmount, dayLong, fromISO, toAmount, todayISO, uid } from '../lib/format';
import { goBack } from '../lib/goBack';
import type { BillEvery } from '../lib/types';
import { BILL_IDEAS, useApp } from '../store';
import { C, F } from '../theme';

const EVERY: [BillEvery, string][] = [
  ['week', 'Week'],
  ['month', 'Month'],
  ['quarter', '3 months'],
  ['year', 'Year'],
];
const ICONS: [IconName, string, string][] = [
  ['wifi', 'Internet', C.tomato],
  ['phone', 'Phone', C.sky],
  ['bills', 'Electricity', C.sunflower],
  ['water', 'Water', C.sky],
  ['home', 'Rent', C.apricot],
  ['tv', 'TV', C.pink],
  ['music', 'Music', C.sunflower],
  ['gym', 'Gym', C.mint],
  ['cloud', 'Storage', C.lilac],
  ['receipt', 'Something else', C.apricot],
];

/** Add a bill (optionally from a suggestion) or change one. */
export default function BillScreen() {
  const { id, idea } = useLocalSearchParams<{ id?: string; idea?: string }>();
  const put = useApp((x) => x.put);
  const remove = useApp((x) => x.remove);
  const [was] = useState(() => useApp.getState().bills.find((b) => b.id === id));
  const from = was ?? BILL_IDEAS.find((b) => b.name === idea);
  const [name, setName] = useState(from?.name ?? '');
  // A suggestion fills in the name and icon; only the person knows the price.
  const [amount, setAmount] = useState(was ? String(was.amount) : '');
  const [due, setDue] = useState(was?.dueDate ?? todayISO());
  const [every, setEvery] = useState<BillEvery>(was?.every ?? 'month');
  const [icon, setIcon] = useState<IconName>((from?.icon as IconName) ?? 'receipt');
  const [autopay, setAutopay] = useState(was?.autopay ?? false);
  const [sure, setSure] = useState(false);

  const n = toAmount(amount);
  const ready = !!name.trim() && n > 0;
  const save = () => {
    if (!ready) return;
    const kept = was?.icon === icon ? was.color : undefined;
    put('bills', {
      ...was,
      id: was?.id ?? uid(),
      name: name.trim(),
      amount: n,
      dueDate: due,
      dueDay: was && was.dueDate === due && was.dueDay ? was.dueDay : fromISO(due).getDate(),
      every,
      icon,
      color: kept ?? ICONS.find((x) => x[0] === icon)?.[2] ?? C.apricot,
      autopay,
      paidAt: was?.dueDate === due ? was.paidAt : undefined,
    });
    useApp.getState().rollBills();
    goBack();
  };

  return (
    <>
      <FormScreen
        bg={C.mint}
        title={was ? 'Edit bill' : 'New bill'}
        corner={was && <CircleButton icon="trash" label="Delete bill" onPress={() => setSure(true)} />}
        footer={<PillButton title={ready ? (was ? 'Save changes' : 'Add bill') : name.trim() ? 'Type the amount' : 'Name the bill'} variant={ready ? 'ink' : 'disabled'} disabled={!ready} onPress={save} />}
      >
        <Field label="What is it?">
          <NoteInput value={name} onChangeText={setName} placeholder="e.g. Rent" accessibilityLabel="Bill name" />
        </Field>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Field label="Amount" style={{ flex: 1 }}>
            <AmountInput value={amount} onChange={(t) => setAmount(cleanAmount(t))} label="Bill amount" />
          </Field>
          <Field label="Next due" style={{ flex: 1 }}>
            <DateField value={due} onChange={setDue} label={`Next due ${dayLong(due)}. Change`} style={[s.input, { justifyContent: 'center', backgroundColor: C.white }]}>
              <Text style={{ fontFamily: F.semibold, fontSize: 16, color: C.ink }} numberOfLines={1} adjustsFontSizeToFit>
                {dayLong(due)}
              </Text>
            </DateField>
          </Field>
        </View>
        <Field label="Comes back every">
          <View style={{ gap: 8 }}>
            {[EVERY.slice(0, 2), EVERY.slice(2)].map((row, i) => (
              <View key={i} style={{ flexDirection: 'row', gap: 8 }}>
                {row.map(([k, label]) => (
                  <Chip key={k} label={label} on={every === k} onPress={() => setEvery(k)} flex a11yLabel={`Every ${label}`} />
                ))}
              </View>
            ))}
          </View>
        </Field>
        <Field label="Icon">
          <View style={{ gap: 8 }}>
            {[ICONS.slice(0, 5), ICONS.slice(5)].map((row, i) => (
              <View key={i} style={{ flexDirection: 'row', gap: 8 }}>
                {row.map(([k, label, color]) => (
                  <Squish
                    key={k}
                    onPress={() => setIcon(k)}
                    accessibilityRole="radio"
                    aria-checked={icon === k}
                    accessibilityLabel={label}
                    style={{ flex: 1, height: 52, borderRadius: 16, borderWidth: 2, borderColor: C.ink, backgroundColor: icon === k ? C.ink : color, alignItems: 'center', justifyContent: 'center' }}
                  >
                    <Icon name={k} size={22} color={icon === k ? C.white : C.ink} stroke={2.2} />
                  </Squish>
                ))}
              </View>
            ))}
          </View>
        </Field>
        <View style={{ borderRadius: 20, backgroundColor: C.white, borderWidth: 2, borderColor: C.ink, paddingVertical: 8, paddingHorizontal: 16 }}>
          <Toggle value={autopay} onChange={setAutopay} label="Paid automatically">
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: F.bold, fontSize: 15, color: C.ink }}>It’s on autopay</Text>
              <Text style={{ fontFamily: F.body, fontSize: 13, lineHeight: 18, color: C.muted }}>Moves to the next date by itself. Kharcha never pays anything.</Text>
            </View>
          </Toggle>
        </View>
      </FormScreen>
      <ConfirmSheet
        open={sure}
        onClose={() => setSure(false)}
        title="Delete this bill?"
        text={`${was?.name ?? 'It'} goes from your list and its reminders stop.`}
        yes="Delete it"
        onYes={() => {
          setSure(false);
          remove('bills', [was!.id]);
          goBack();
        }}
      />
    </>
  );
}
