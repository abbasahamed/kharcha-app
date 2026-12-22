import { router, useLocalSearchParams } from 'expo-router';
import { goBack } from '../lib/goBack';
import React, { useCallback, useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { Text, TextInput } from '../components/Text';
import { Enter } from '../components/Smooth';
import { Bittu } from '../components/Bittu';
import { Bob, Float, Squish } from '../components/Motion';
import { Screen } from '../components/Screen';
import { ConfirmSheet } from '../components/ConfirmSheet';
import { DateField } from '../components/DateField';
import { Keypad } from '../components/Keypad';
import { Sheet } from '../components/Sheet';
import { Stage } from '../components/Stage';
import { CircleButton, Icon, PillButton } from '../components/ui';
import { CAT, MAIN_CATS } from '../lib/categories';
import { addDays, dayLong, fromISO, groupIN, money, moneyA11y, nextDate, toISO, today, uid } from '../lib/format';
import { useBudget } from '../lib/hooks';
import type { CategoryId } from '../lib/types';
import { useApp } from '../store';
import { C, display, F } from '../theme';

const rowsOf3 = <T,>(list: readonly T[]) => [0, 3, 6, 9].map((i) => list.slice(i, i + 3)).filter((r) => r.length);

function fmt(entry: string) {
  if (!entry) return '0';
  const [i, d] = entry.split('.');
  return groupIN(parseInt(i || '0', 10)) + (d !== undefined ? '.' + d : '');
}

/** The amount after pressing a key: up to 7 digits, and 2 after the point. */
function typed(e: string, k: string) {
  if (k === 'back') return e.slice(0, -1);
  const [i, d] = e.split('.');
  if (k === '.') return d === undefined ? (e || '0') + '.' : e;
  if (d !== undefined ? d.length >= 2 : i.length >= 7) return e;
  return (e === '0' ? '' : e) + k;
}

/** Opened from a widget there is no screen behind this one. */
const leave = () => (router.canGoBack() ? goBack() : router.replace('/home'));

export default function AddExpense() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const add = useApp((s) => s.addExpense);
  const put = useApp((s) => s.put);
  const remove = useApp((s) => s.removeExpense);
  // Opened from a list to change an expense, rather than add one.
  const [was] = useState(() => useApp.getState().expenses.find((e) => e.id === id));
  const { limits, state } = useBudget();
  const win = useWindowDimensions();
  const labelSize = win.width < 380 ? 13 : 14;
  // Short screens: the amount moves up beside Close, so every key stays visible.
  const short = win.height < 680;
  const [entry, setEntry] = useState(was ? String(was.amount) : '');
  const [cat, setCat] = useState<CategoryId>(was?.category ?? 'food');
  const [note, setNote] = useState(was?.note ?? '');
  const [repeat, setRepeat] = useState<'week' | 'month' | undefined>();
  const [sheet, setSheet] = useState<'repeat' | 'delete' | null>(null);
  const [done, setDone] = useState<null | { amt: string; cat: string; note: string; when: string }>(null);

  const t = today();
  const cats = !was || MAIN_CATS.includes(was.category) ? MAIN_CATS : [...MAIN_CATS.slice(0, 5), was.category];
  const near = [0, -1].map((n) => toISO(addDays(t, n)));
  const [date, setDate] = useState(was?.date ?? near[0]);
  // The third button holds any other day; tapping it opens the calendar.
  const [other, setOther] = useState(was && !near.includes(was.date) ? was.date : toISO(addDays(t, -2)));
  const when = near.includes(date) ? near.indexOf(date) : 2;
  const whens = [
    { label: 'Today', iso: toISO(t), word: 'today' },
    { label: 'Yesterday', iso: toISO(addDays(t, -1)), word: 'yesterday' },
    { label: dayLong(other), iso: other, word: dayLong(other) },
  ];

  const press = useCallback((k: string) => setEntry((e) => typed(e, k)), []);

  const amt = parseFloat(entry) || 0;
  const c = CAT[cat];
  const limit = limits[cat];
  // While editing, the old amount shouldn't count twice.
  const wasHere = was && was.category === cat && was.date >= state.period.start && was.date <= state.period.end ? was.amount : 0;
  const spentInCat = (state.byCat[cat] ?? 0) - wasHere;
  const leftNow = limit - spentInCat;
  const after = leftNow - amt;
  let impact: string;
  if (amt <= 0) impact = leftNow >= 0 ? `${money(leftNow)} left for ${c.name} this month` : `${c.name} is already ${money(-leftNow)} over`;
  else impact = after >= 0 ? `${money(after)} left for ${c.name} after this` : `Takes ${c.name} ${money(-after)} over budget`;

  const save = () => {
    if (amt <= 0) return;
    const e = { amount: Math.round(amt * 100) / 100, category: cat, note: note.trim() || undefined, date };
    if (was) {
      put('expenses', { ...was, ...e });
      return leave();
    }
    add(e);
    if (repeat) {
      const day = fromISO(date).getDate();
      put('repeats', { id: uid(), kind: 'expense', amount: e.amount, category: cat, note: e.note, every: repeat, next: nextDate(date, repeat, day), day });
      useApp.getState().runRepeats(); // an earlier date may already have come round again
    }
    setDone({ amt: fmt(entry), cat: c.name, note: note.trim(), when: whens[when].word });
  };

  if (done)
    return (
      <Screen bg={C.mint} padTop={24} padH={24} padBottom={28} gap={0} contentStyle={{ justifyContent: 'space-between' }}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Float style={{ position: 'absolute', left: 22, top: 70 }}>
            <View style={{ width: 22, height: 22, backgroundColor: C.tomato, borderWidth: 3, borderColor: C.ink, transform: [{ rotate: '20deg' }] }} />
          </Float>
          <Float delay={1200} style={{ position: 'absolute', right: 34, top: 110 }}>
            <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: C.sunflower, borderWidth: 3, borderColor: C.ink }} />
          </Float>
          <Float delay={2000} style={{ position: 'absolute', left: 60, bottom: 60 }}>
            <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: C.white, borderWidth: 3, borderColor: C.ink }} />
          </Float>
          <Float delay={600} style={{ position: 'absolute', right: 56, bottom: 90 }}>
            <View style={{ width: 26, height: 10, borderRadius: 5, backgroundColor: C.lilac, borderWidth: 3, borderColor: C.ink, transform: [{ rotate: '-30deg' }] }} />
          </Float>
          <Stage max={240} style={{ alignSelf: 'stretch' }}>
            {(size) => (
              <Enter kind="pop">
                <Bob amp={10}>
                  <Bittu mood="cheering" size={size} label="Bittu the wallet, cheering" />
                </Bob>
              </Enter>
            )}
          </Stage>
        </View>
        <View style={{ gap: 12 }}>
          <Text style={display(64, { lineHeight: 62 })} accessibilityRole="header">
            Logged!
          </Text>
          <Text style={{ fontFamily: F.medium, fontSize: 18, lineHeight: 25, color: C.ink, marginBottom: 8 }}>
            ₹{done.amt}
            {done.note ? ` for ${done.note}` : ''}, filed under {done.cat} for {done.when}. {repeat ? `It’ll repeat every ${repeat}.` : 'Bittu is on it.'}
          </Text>
          <PillButton
            title="Add another"
            onPress={() => {
              setDone(null);
              setEntry('');
              setNote('');
              setDate(near[0]);
              setRepeat(undefined);
            }}
          />
          <PillButton title="Back to home" variant="white" height={56} onPress={() => router.dismissTo('/home')} />
        </View>
      </Screen>
    );

  const chip = win.width < 350 ? 18 : 22;
  const amount = (
    <View style={{ alignItems: 'center', gap: short ? 0 : 2, flexShrink: 1 }}>
      <View
        style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}
        accessible
        accessibilityLiveRegion="polite"
        accessibilityLabel={`Amount ${moneyA11y(amt)}`}
      >
        <Text style={display(short ? 26 : 34, { color: amt > 0 ? C.ink : '#8A7420', lineHeight: short ? 30 : 40 })}>₹</Text>
        <Text style={display(short ? 44 : 68, { color: amt > 0 ? C.ink : '#8A7420', letterSpacing: short ? -2 : -3, lineHeight: short ? 48 : 74, flexShrink: 1 })} adjustsFontSizeToFit numberOfLines={1}>
          {fmt(entry)}
        </Text>
      </View>
      <Text style={{ fontFamily: F.semibold, fontSize: 14, color: C.ink, textAlign: 'center' }} numberOfLines={short ? 1 : undefined} adjustsFontSizeToFit={short}>{impact}</Text>
    </View>
  );

  return (
    <Screen
      bg={C.sunflower}
      padTop={8}
      gap={short ? 6 : 11}
      footer={
        <PillButton
          title={amt > 0 && was ? 'Save changes' : amt > 0 ? `Save ₹${fmt(entry)} to ${c.name}` : 'Type an amount'}
          disabled={amt <= 0}
          bg={amt > 0 ? C.ink : '#F2C21A'}
          fg={amt > 0 ? C.white : '#5C4A00'}
          onPress={save}
          textStyle={{ fontFamily: F.bold }}
        />
      }
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <CircleButton icon="close" label="Close" onPress={leave} />
        {short ? (
          amount
        ) : (
          <Text style={{ fontFamily: F.bold, fontSize: 17, color: C.ink }} accessibilityRole="header">
            {was ? 'Edit expense' : 'New expense'}
          </Text>
        )}
        {was ? <CircleButton icon="trash" label="Delete expense" onPress={() => setSheet('delete')} /> : <View style={{ width: 48 }} />}
      </View>

      {!short && amount}

      <View style={{ gap: 8 }} accessibilityLabel="Category">
        {rowsOf3(cats).map((row) => (
          <View key={row[0]} style={{ flexDirection: 'row', gap: 8 }}>
            {row.map((id) => {
              const on = id === cat;
              const d = CAT[id];
              return (
                <Squish
                  key={id}
                  onPress={() => setCat(id)}
                  accessibilityRole="button"
                  aria-selected={on}
                  accessibilityLabel={d.name}
                  style={{
                    flex: 1,
                    height: short ? 44 : 48,
                    paddingHorizontal: 3,
                    borderRadius: 16,
                    borderWidth: 2,
                    borderColor: C.ink,
                    backgroundColor: on ? C.ink : C.white,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 5,
                  }}
                >
                  <View style={{ width: chip, height: chip, borderRadius: chip / 2, backgroundColor: d.tile, alignItems: 'center', justifyContent: 'center' }}>
                    <Icon name={d.icon} size={13} stroke={2.4} />
                  </View>
                  <Text maxFontSizeMultiplier={1} style={{ fontFamily: F.bold, fontSize: labelSize, letterSpacing: -0.2, color: on ? C.white : C.ink, flexShrink: 1 }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                    {d.name}
                  </Text>
                </Squish>
              );
            })}
          </View>
        ))}
      </View>

      <View style={{ flexDirection: 'row', gap: 8 }} accessibilityLabel="When">
        {whens.map((w, i) => {
          const on = i === when;
          const box = { flex: 1, height: 44, borderRadius: 22, borderWidth: 2, borderColor: C.ink, backgroundColor: on ? C.ink : 'transparent', alignItems: 'center', justifyContent: 'center' } as const;
          const label = (
            <Text maxFontSizeMultiplier={1.1} style={{ fontFamily: F.bold, fontSize: labelSize, color: on ? C.white : C.ink }} numberOfLines={1}>
              {w.label}
            </Text>
          );
          if (i === 2)
            return (
              <DateField
                key="other"
                value={other}
                max={near[0]}
                onOpen={() => setDate(other)}
                onChange={(iso) => {
                  setDate(iso);
                  if (!near.includes(iso)) setOther(iso);
                }}
                label={`Another day, ${w.label}${on ? ', selected' : ''}`}
                style={box}
              >
                {label}
              </DateField>
            );
          return (
            <Pressable key={w.label} onPress={() => setDate(w.iso)} accessibilityRole="button" aria-selected={on} style={box}>
              {label}
            </Pressable>
          );
        })}
      </View>

      <View style={{ flexDirection: 'row', gap: 8 }}>
      <TextInput
        value={note}
        onChangeText={setNote}
        placeholder="What was it? e.g. chai with friends"
        placeholderTextColor="#7A6A2A"
        accessibilityLabel="What was it?"
        maxLength={40}
        style={{ flex: 1, minWidth: 0, height: short ? 44 : 48, paddingHorizontal: 16, borderRadius: 16, borderWidth: 2, borderColor: C.ink, backgroundColor: C.sunflowerPale, fontFamily: F.body, fontSize: 15, color: C.ink }}
      />
        {!was && (
          <CircleButton
            icon="refresh"
            label={repeat ? `Repeats every ${repeat}. Change` : 'Repeat this expense'}
            size={short ? 44 : 48}
            bg={repeat ? C.ink : C.white}
            color={repeat ? C.white : C.ink}
            onPress={() => setSheet('repeat')}
          />
        )}
      </View>

      {/* The keypad takes the height that is left, so Save stays on screen. */}
      <Keypad onKey={press} gap={short ? 6 : 8} />
      <Sheet open={sheet === 'repeat'} onClose={() => setSheet(null)} title="Repeat this?">
        <Text style={{ fontFamily: F.body, fontSize: 15, lineHeight: 21, color: C.muted }}>Good for rent, hostel fees or a weekly pass. Kharcha logs it again by itself.</Text>
        {([[undefined, 'Just this once'], ['week', 'Every week'], ['month', 'Every month']] as const).map(([k, label]) => (
          <PillButton
            key={label}
            title={label}
            height={56}
            variant={repeat === k ? 'ink' : 'white'}
            textStyle={{ fontSize: 16 }}
            onPress={() => {
              setRepeat(k);
              setSheet(null);
            }}
          />
        ))}
      </Sheet>
      <ConfirmSheet
        open={sheet === 'delete'}
        onClose={() => setSheet(null)}
        title="Delete this expense?"
        text={`${was?.note || c.name}, ${money(was?.amount ?? 0)}. This can’t be undone.`}
        yes="Delete it"
        onYes={() => {
          setSheet(null);
          remove(was!.id);
          leave();
        }}
      />
    </Screen>
  );
}
