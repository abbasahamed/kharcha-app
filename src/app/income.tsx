import { useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';
import { ConfirmSheet } from '../components/ConfirmSheet';
import { DateField } from '../components/DateField';
import { AmountInput, Field, FormScreen, NoteInput } from '../components/Form';
import { Text } from '../components/Text';
import { Chip, CircleButton, PillButton, s } from '../components/ui';
import { cleanAmount, dayLong, fromISO, nextDate, toAmount, todayISO, uid } from '../lib/format';
import { goBack } from '../lib/goBack';
import { useApp } from '../store';
import { C, F } from '../theme';

export default function IncomeScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const put = useApp((x) => x.put);
  const remove = useApp((x) => x.remove);
  const [was] = useState(() => useApp.getState().incomes.find((i) => i.id === id));
  const [amount, setAmount] = useState(was ? String(was.amount) : '');
  const [note, setNote] = useState(was?.note ?? '');
  const [date, setDate] = useState(was?.date ?? todayISO());
  const [monthly, setMonthly] = useState(false);
  const [sure, setSure] = useState(false);
  const n = toAmount(amount);

  const save = () => {
    if (!n) return;
    const text = note.trim() || undefined;
    put('incomes', { id: was?.id ?? uid(), amount: n, note: text, date });
    if (monthly) {
      const day = fromISO(date).getDate();
      put('repeats', { id: uid(), kind: 'income', amount: n, category: 'other', note: text, every: 'month', next: nextDate(date, 'month', day), day });
      useApp.getState().runRepeats();
    }
    goBack();
  };

  return (
    <>
      <FormScreen
        bg={C.sunflower}
        title={was ? 'Edit income' : 'Money in'}
        corner={was && <CircleButton icon="trash" label="Delete income" onPress={() => setSure(true)} />}
        footer={<PillButton title={n ? (was ? 'Save changes' : 'Add income') : 'Type an amount'} variant={n ? 'ink' : 'disabled'} disabled={!n} onPress={save} />}
      >
        <Field label="How much?">
          <AmountInput big value={amount} onChange={(t) => setAmount(cleanAmount(t))} label="Income amount" />
        </Field>
        <Field label="Where from?">
          <NoteInput value={note} onChangeText={setNote} placeholder="e.g. Pocket money, salary" accessibilityLabel="Where the money came from" />
        </Field>
        <Field label="When?">
          <DateField value={date} max={todayISO()} onChange={setDate} label={`Date ${dayLong(date)}. Change`} style={[s.input, { justifyContent: 'center', backgroundColor: C.white }]}>
            <Text style={{ fontFamily: F.semibold, fontSize: 16, color: C.ink }}>{dayLong(date)}</Text>
          </DateField>
        </Field>
        {!was && (
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Chip label="Just this once" on={!monthly} onPress={() => setMonthly(false)} flex height={48} />
            <Chip label="Every month" on={monthly} onPress={() => setMonthly(true)} flex height={48} />
          </View>
        )}
      </FormScreen>
      <ConfirmSheet
        open={sure}
        onClose={() => setSure(false)}
        title="Delete this income?"
        text="This can’t be undone."
        yes="Delete it"
        onYes={() => {
          setSure(false);
          remove('incomes', [was!.id]);
          goBack();
        }}
      />
    </>
  );
}
