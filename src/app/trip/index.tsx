import { router } from 'expo-router';
import { goBack } from '../../lib/goBack';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { Text, TextInput } from '../../components/Text';
import { Enter, Smooth } from '../../components/Smooth';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bittu } from '../../components/Bittu';
import { Bob } from '../../components/Motion';
import { Screen } from '../../components/Screen';
import { Avatar, CircleButton, Icon, PillButton, Segmented, Toggle } from '../../components/ui';
import { TRIP_KIND } from '../../lib/categories';
import { dateRange, money, moneyA11y } from '../../lib/format';
import { useBackButton } from '../../lib/backButton';
import { useActiveTrip } from '../../lib/hooks';
import { LEAVE, useShown } from '../../lib/useShown';
import { splitExpense, tripSummary } from '../../lib/tripMath';
import type { Member, TripExpense } from '../../lib/types';
import { useApp } from '../../store';
import { ConfirmSheet } from '../../components/ConfirmSheet';
import { Sheet } from '../../components/Sheet';
import { tripRepo } from '../../trips/repo';
import { useTripLive, useTripStatus } from '../../trips/sync';
import { C, column, display, F, wordFit } from '../../theme';

export default function TripScreen() {
  const { bundle, myId, keepSeparate } = useActiveTrip();
  const { fontScale } = useWindowDimensions();
  const setKeep = useApp((s) => s.setKeepSeparate);
  const [tab, setTab] = useState<'expenses' | 'balances'>('expenses');
  const [open, setOpen] = useState<string | null>(null);
  // A split being added ('new') or changed.
  const [sheet, setSheet] = useState<'new' | TripExpense | null>(null);
  const [more, setMore] = useState(false);
  const [asking, setAsking] = useState<'leave' | TripExpense | null>(null);
  const waiting = useApp((s) => (bundle ? Object.keys(s.tripOutbox[bundle.trip.id] ?? {}).length : 0));
  const failed = useTripStatus((s) => !!bundle && !!s.failed[bundle.trip.id]);
  useTripLive(bundle?.trip.id, bundle?.shared);

  useEffect(() => {
    if (!bundle) router.replace('/trip/start');
  }, [bundle]);
  const split = useShown(!!sheet, sheet);
  useBackButton(!!sheet, useCallback(() => setSheet(null), []));

  const sum = useMemo(() => (bundle ? tripSummary(bundle, myId) : null), [bundle, myId]);
  if (!bundle || !sum) return null;

  const { trip, members } = bundle;
  const cur = trip.currency;
  const M: Record<string, Member> = Object.fromEntries(members.map((m) => [m.id, m]));
  const inUse = (id: string) => bundle.expenses.some((e) => e.paidBy === id || e.splitAmong.includes(id));
  const others = members.filter((m) => m.deviceId && m.id !== myId).length;
  const people = members.filter((m) => m.deviceId || m.id === myId || bundle.expenses.some((e) => e.paidBy === m.id || e.splitAmong.includes(m.id)));
  const nameOf = (id: string) => (id === myId ? 'You' : M[id]?.displayName ?? 'Someone');
  const maxAbs = Math.max(1, ...people.map((p) => Math.abs(sum.net[p.id] ?? 0)));
  // A long name gets the full width, with the faces below it.
  const longName = trip.name.length > 10;
  const title = (
    <Text style={display(wordFit(trip.name, trip.name.length > 18 ? 38 : longName ? 42 : 48, longName ? 340 : 230))} accessibilityRole="header">
      {trip.name}
    </Text>
  );
  const nameW = Math.min(96, Math.max(56, ...people.map((p) => nameOf(p.id).length * 8)) * Math.min(1.3, Math.max(1, fontScale)));
  const monthName = new Date().toLocaleString('en-IN', { month: 'long' });

  return (
    <Screen
      bg={C.sky}
      scroll
      footer={<PillButton title="Add a split" icon="plus" variant="tomato" onPress={() => setSheet('new')} textStyle={{ fontFamily: F.extrabold }} />}
      overlay={
        <>
          {split.mounted && split.last && myId && <SplitSheet key={split.n} shown={split.shown} tripId={trip.id} edit={split.last === 'new' ? undefined : split.last} people={members.filter((m) => m.deviceId || m.id === myId || (split.last !== 'new' && inUse(m.id)))} myId={myId} currency={cur} onClose={() => setSheet(null)} onSaved={(id) => {
            setSheet(null);
            setTab('expenses');
            setOpen(id);
          }} />}
          <Sheet open={more} onClose={() => setMore(false)} title={trip.name}>
            <PillButton title="All trips" icon="suitcase" variant="white" height={56} textStyle={{ fontSize: 16 }} onPress={() => { setMore(false); router.push('/trip/start'); }} />
            <PillButton title={others ? 'Leave trip' : 'Close trip'} variant="white" height={56} textStyle={{ fontSize: 16 }} onPress={() => { setMore(false); setAsking('leave'); }} />
          </Sheet>
          <ConfirmSheet
            open={asking === 'leave'}
            onClose={() => setAsking(null)}
            title={others ? `Leave ${trip.name}?` : `Close ${trip.name}?`}
            text={`${sum.myNet < 0 ? `You still owe ${money(sum.myNet, cur)}. ` : sum.myNet > 0 ? `You’re still owed ${money(sum.myNet, cur)}. ` : ''}${others ? 'Your friends keep the trip and everything you added.' : 'Nobody else is on it, so its code stops working and it can’t be reopened.'} Your share stays in your past spending.`}
            yes={others ? 'Leave trip' : 'Close trip'}
            no="Stay"
            onYes={async () => {
              await tripRepo.leave(trip.id);
              setAsking(null);
              router.dismissTo('/home');
            }}
          />
          <ConfirmSheet
            open={!!asking && asking !== 'leave'}
            onClose={() => setAsking(null)}
            title="Delete this split?"
            text={asking && asking !== 'leave' ? `${asking.title}, ${money(asking.amount, cur)}. ${bundle.shared ? 'It goes from everyone’s trip, and the balances change.' : 'The balances will change.'}` : ''}
            yes="Delete it"
            onYes={async () => {
              if (asking && asking !== 'leave') await tripRepo.removeExpense(trip.id, asking.id);
              setAsking(null);
            }}
          />
        </>
      }
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <CircleButton icon="back" label="Back to home" onPress={() => (router.canGoBack() ? goBack() : router.replace('/home'))} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Pressable
          onPress={() => router.push('/trip/invite')}
          accessibilityRole="button"
          style={{ height: 44, paddingLeft: 12, paddingRight: 16, borderRadius: 22, backgroundColor: C.ink, flexDirection: 'row', alignItems: 'center', gap: 8 }}
        >
          <Icon name="qr" size={18} color={C.white} />
          <Text style={{ fontFamily: F.bold, fontSize: 14, color: C.white }}>Invite</Text>
        </Pressable>
        <CircleButton icon="more" label="Trip options" onPress={() => setMore(true)} size={44} />
        </View>
      </View>

      {longName && title}
      <View style={{ flexDirection: 'row', alignItems: longName ? 'center' : 'flex-end', justifyContent: 'space-between', gap: 8, marginTop: longName ? -8 : 0 }}>
        <View style={{ gap: 4, flex: 1 }}>
          {!longName && title}
          <Text style={{ fontFamily: F.semibold, fontSize: 14, color: C.ink }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
            {dateRange(trip.startDate, trip.endDate)} · {people.length} {people.length === 1 ? 'person' : 'people'}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', paddingLeft: 10 }} accessible accessibilityLabel={`Members: ${people.map((p) => nameOf(p.id)).join(', ')}`}>
          {people.slice(0, 5).map((p) => (
            <Avatar key={p.id} name={p.displayName} color={p.color} size={38} style={{ marginLeft: -10 }} fontSize={15} />
          ))}
        </View>
      </View>

      {failed && (
        <View accessibilityLiveRegion="polite" style={{ borderRadius: 16, backgroundColor: C.sunflower, borderWidth: 2, borderColor: C.ink, paddingVertical: 9, paddingHorizontal: 14 }}>
          <Text style={{ fontFamily: F.semibold, fontSize: 14, lineHeight: 19, color: C.ink }}>
            {waiting ? `${waiting} ${waiting === 1 ? 'change' : 'changes'} saved on this phone. Your friends will see ${waiting === 1 ? 'it' : 'them'} once you’re online.` : 'You’re offline. This may not be the latest.'}
          </Text>
        </View>
      )}

      {/* hero */}
      <View style={{ borderRadius: 28, backgroundColor: C.ink, padding: 20, gap: 14, overflow: 'hidden' }}>
        <View style={{ gap: 2 }}>
          <Text style={{ fontFamily: F.semibold, fontSize: 13, color: '#C9C9C9' }}>Trip total</Text>
          <Text style={display(46, { color: C.sunflower, lineHeight: 50, marginRight: 76 })} numberOfLines={1} adjustsFontSizeToFit accessibilityLabel={`Trip total ${moneyA11y(sum.total, cur)}`}>
            {money(sum.total, cur)}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1, borderRadius: 16, backgroundColor: '#262626', paddingVertical: 10, paddingHorizontal: 12 }}>
            <Text style={{ fontFamily: F.body, fontSize: 12, color: '#C9C9C9' }}>Your share</Text>
            <Text style={display(20, { color: C.white, lineHeight: 24 })} numberOfLines={1} adjustsFontSizeToFit>{money(sum.myShare, cur)}</Text>
          </View>
          <View style={{ flex: 1, borderRadius: 16, backgroundColor: sum.myNet >= 0 ? C.mint : C.tomato, paddingVertical: 10, paddingHorizontal: 12 }}>
            <Text style={{ fontFamily: F.semibold, fontSize: 12, color: C.ink }}>{sum.myNet >= 0 ? 'You\u2019re owed' : 'You owe'}</Text>
            <Text style={display(20, { lineHeight: 24 })} numberOfLines={1} adjustsFontSizeToFit>{money(sum.myNet, cur)}</Text>
          </View>
        </View>
        <View style={{ position: 'absolute', right: 10, top: 8 }} aria-hidden>
          <Bob amp={6}>
            <Bittu mood="trip" size={84} shadow={false} />
          </Bob>
        </View>
      </View>

      <View style={{ borderRadius: 20, backgroundColor: C.white, borderWidth: 2, borderColor: C.ink, paddingVertical: 10, paddingRight: 10, paddingLeft: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: F.bold, fontSize: 15, color: C.ink }}>Keep trip separate</Text>
          <Text style={{ fontFamily: F.body, fontSize: 13, color: C.muted }}>
            {cur !== 'INR' ? `This trip isn’t in ₹, so it stays out of ${monthName}` : keepSeparate ? `Only your share counts toward ${monthName}` : `Every rupee you pay hits ${monthName}`}
          </Text>
        </View>
        {cur === 'INR' && <Toggle value={keepSeparate} onChange={(v) => setKeep(trip.id, v)} label="Keep trip expenses separate from monthly budget" />}
      </View>

      <Segmented
        label="View"
        options={[
          ['expenses', 'Expenses'],
          ['balances', 'Balances'],
        ]}
        value={tab}
        onChange={setTab}
        itemStyle={{ flex: 1 }}
      />

      {tab === 'expenses' && (
        <View style={{ gap: 8 }}>
          {bundle.expenses.length === 0 && (
            <View style={{ borderRadius: 20, backgroundColor: C.white, padding: 16 }}>
              <Text style={{ fontFamily: F.bold, fontSize: 15, color: C.ink }}>No splits yet.</Text>
              <Text style={{ fontFamily: F.body, fontSize: 13, color: C.muted, marginTop: 2 }}>Tap Add a split when someone pays for the group.</Text>
            </View>
          )}
          {bundle.expenses.map((e) => {
            const k = TRIP_KIND[e.kind] ?? TRIP_KIND.other;
            const isOpen = open === e.id;
            const lines = splitExpense(e);
            const everyone = e.splitAmong.length === people.length;
            const payer = nameOf(e.paidBy);
            return (
              <View key={e.id} style={{ borderRadius: 20, backgroundColor: C.white, overflow: 'hidden' }}>
                <Pressable
                  onPress={() => setOpen(isOpen ? null : e.id)}
                  accessibilityRole="button"
                  aria-expanded={isOpen}
                  accessibilityLabel={`${e.title}, ${moneyA11y(e.amount, cur)}, ${payer} paid, ${everyone ? 'split equally' : `split ${e.splitAmong.length} ways`}`}
                  style={{ padding: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }}
                >
                  <View style={{ width: 46, height: 46, borderRadius: 14, backgroundColor: k.tile, alignItems: 'center', justifyContent: 'center' }}>
                    <Icon name={k.icon} size={22} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                    <Text style={{ fontFamily: F.bold, fontSize: 15, color: C.ink }} numberOfLines={1}>
                      {e.title}
                    </Text>
                    <Text style={{ fontFamily: F.body, fontSize: 13, color: C.muted }}>
                      {payer} paid · {everyone ? 'split equally' : `split ${e.splitAmong.length} ways`}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 4 }}>
                    <Text style={display(17, { lineHeight: 22 })}>{money(e.amount, cur)}</Text>
                    <View style={{ flexDirection: 'row', paddingLeft: 6 }}>
                      {e.splitAmong.map((id) => (
                        <Avatar key={id} name={M[id]?.displayName ?? '?'} color={M[id]?.color ?? C.white} size={20} border={1.5} fontSize={10} style={{ marginLeft: -6 }} />
                      ))}
                    </View>
                  </View>
                </Pressable>
                {isOpen && (
                  <Enter style={{ marginHorizontal: 12, marginBottom: 12, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 14, backgroundColor: C.skyPale, gap: 6 }}>
                    {[e.paidBy, ...e.splitAmong.filter((id) => id !== e.paidBy)].map((id) => {
                      const share = lines.find((l) => l.memberId === id)?.share;
                      const isPayer = id === e.paidBy;
                      const text = isPayer
                        ? `paid ${money(e.amount, cur)}${share !== undefined ? ` · share ${money(share, cur)}` : ''}`
                        : `${id === myId ? 'owe' : 'owes'} ${payer === 'You' ? 'you' : payer} ${money(share ?? 0, cur)}`;
                      return (
                        <View key={id} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
                          <Text style={{ flexShrink: 1, fontFamily: F.semibold, fontSize: 14, color: C.ink }}>{nameOf(id)}</Text>
                          <Text style={{ flexShrink: 1, textAlign: 'right', fontFamily: F.semibold, fontSize: 14, color: isPayer ? C.greenText : C.redText }}>{text}</Text>
                        </View>
                      );
                    })}
                    <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
                      <PillButton title="Edit" variant="white" height={44} textStyle={{ fontSize: 14 }} style={{ flex: 1 }} a11yLabel={`Edit ${e.title}`} onPress={() => setSheet(e)} />
                      <PillButton title="Delete" variant="white" height={44} textStyle={{ fontSize: 14 }} style={{ flex: 1 }} a11yLabel={`Delete ${e.title}`} onPress={() => setAsking(e)} />
                    </View>
                  </Enter>
                )}
              </View>
            );
          })}
        </View>
      )}

      {tab === 'balances' && (
        <View style={{ gap: 12 }}>
          <View style={{ borderRadius: 20, backgroundColor: C.white, padding: 14, gap: 12 }}>
            <Text style={{ fontFamily: F.bold, fontSize: 15, color: C.ink }} accessibilityRole="header">
              Who’s up, who’s down
            </Text>
            {people.map((p) => {
              const v = Math.round(sum.net[p.id] ?? 0);
              return (
                <View
                  key={p.id}
                  accessible
                  accessibilityLabel={`${nameOf(p.id)}, ${v > 0 ? 'is owed' : v < 0 ? 'owes' : 'is square'} ${v ? moneyA11y(v, cur) : ''}`}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}
                >
                  <Avatar name={p.displayName} color={p.color} size={32} fontSize={13} />
                  <Text style={{ width: nameW, fontFamily: F.semibold, fontSize: 14, color: C.ink }} numberOfLines={1}>
                    {nameOf(p.id)}
                  </Text>
                  <View style={{ flex: 1, height: 14, flexDirection: 'row' }}>
                    <View style={{ flex: 1, alignItems: 'flex-end' }}>
                      <View style={{ height: '100%', width: `${v < 0 ? (-v / maxAbs) * 100 : 0}%`, backgroundColor: C.tomato, borderTopLeftRadius: 7, borderBottomLeftRadius: 7 }} />
                    </View>
                    <View style={{ width: 2, backgroundColor: C.ink }} />
                    <View style={{ flex: 1 }}>
                      <View style={{ height: '100%', width: `${v > 0 ? (v / maxAbs) * 100 : 0}%`, backgroundColor: C.green, borderTopRightRadius: 7, borderBottomRightRadius: 7 }} />
                    </View>
                  </View>
                  <Text style={display(15, { minWidth: 74, textAlign: 'right', lineHeight: 20 })} numberOfLines={1}>
                    {v > 0 ? '+' : v < 0 ? '−' : ''}
                    {money(v, cur)}
                  </Text>
                </View>
              );
            })}
          </View>

          <Text style={display(24, { marginTop: 4 })} accessibilityRole="header">
            Settle up
          </Text>
          {sum.plan.length === 0 && (
            <View style={{ padding: 16, borderRadius: 20, backgroundColor: C.mint }}>
              <Text style={{ fontFamily: F.bold, fontSize: 15, color: C.ink }}>Everyone’s square. Bittu approves.</Text>
            </View>
          )}
          {sum.plan.map((x) => (
            <SettleRow
              key={`${x.from}>${x.to}`}
              fromM={M[x.from]}
              toM={M[x.to]}
              text={x.from === myId ? `You pay ${nameOf(x.to)}` : x.to === myId ? `${nameOf(x.from)} pays you` : `${nameOf(x.from)} pays ${nameOf(x.to)}`}
              amount={money(x.amount, cur)}
              done={false}
              onPress={() => tripRepo.addSettlement(trip.id, { from: x.from, to: x.to, amount: x.amount })}
              myId={myId}
            />
          ))}
          {bundle.settlements.map((st) => (
            <SettleRow
              key={st.id}
              fromM={M[st.from]}
              toM={M[st.to]}
              text={st.from === myId ? `You paid ${nameOf(st.to)}` : st.to === myId ? `${nameOf(st.from)} paid you` : `${nameOf(st.from)} paid ${nameOf(st.to)}`}
              amount={money(st.amount, cur)}
              done
              onPress={() => tripRepo.removeSettlement(trip.id, st.id)}
              myId={myId}
            />
          ))}
        </View>
      )}
    </Screen>
  );
}

function SettleRow({ fromM, toM, text, amount, done, onPress, myId }: { fromM?: Member; toM?: Member; text: string; amount: string; done: boolean; onPress: () => void; myId?: string }) {
  const av = (m?: Member) => <Avatar name={m ? m.displayName : '?'} color={m?.color ?? C.white} size={28} fontSize={12} />;
  return (
    <View style={{ borderRadius: 20, backgroundColor: done ? '#D8F3E4' : C.white, paddingVertical: 12, paddingRight: 10, paddingLeft: 12, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }} aria-hidden>
        {av(fromM)}
        <Icon name="arrow" size={14} stroke={2.4} />
        {av(toM)}
      </View>
      <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 96, minWidth: 0 }}>
        <Text style={{ fontFamily: F.bold, fontSize: 14, color: C.ink, textDecorationLine: done ? 'line-through' : 'none' }}>
          {text}
        </Text>
        <Text style={display(18, { lineHeight: 22, textDecorationLine: done ? 'line-through' : 'none' })}>{amount}</Text>
      </View>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={done ? `Settled. Undo: ${text}` : `Mark settled: ${text} ${amount}`}
        style={{ height: 44, marginLeft: 'auto', paddingHorizontal: 10, borderRadius: 22, borderWidth: 2, borderColor: C.ink, backgroundColor: done ? C.mint : C.ink, justifyContent: 'center' }}
      >
        <Text maxFontSizeMultiplier={1.1} style={{ fontFamily: F.bold, fontSize: 13, color: done ? C.ink : C.white }}>{done ? 'Settled ✓' : 'Mark settled'}</Text>
      </Pressable>
    </View>
  );
}

function SplitSheet({
  shown,
  tripId,
  edit,
  people,
  myId,
  currency,
  onClose,
  onSaved,
}: {
  shown: boolean;
  tripId: string;
  edit?: TripExpense;
  people: Member[];
  myId: string;
  currency: string;
  onClose: () => void;
  onSaved: (id: string) => void;
}) {
  const ins = useSafeAreaInsets();
  const [what, setWhat] = useState(edit?.title ?? '');
  const [amt, setAmt] = useState(edit ? String(edit.amount) : '');
  const [paid, setPaid] = useState(edit?.paidBy ?? myId);
  const [among, setAmong] = useState(edit?.splitAmong ?? people.map((p) => p.id));
  const n = parseInt(amt, 10) || 0;
  const canSave = n > 0 && among.length > 0;
  const label = (p: Member) => (p.id === myId ? 'You' : p.displayName);
  const preview =
    among.length === 0
      ? 'Pick at least one person to split with.'
      : n > 0
        ? `${money(n / among.length, currency)} each, ${among.length} ${among.length === 1 ? 'person' : 'people'}`
        : 'Splits equally between everyone picked.';

  const save = async () => {
    if (!canSave) return;
    const e = { title: what.trim() || 'Trip expense', amount: n, kind: edit?.kind ?? 'other', paidBy: paid, splitAmong: among };
    if (edit) {
      await tripRepo.editExpense(tripId, edit.id, e);
      onSaved(edit.id);
    } else onSaved((await tripRepo.addExpense(tripId, e)).id);
  };

  const field = { height: 48, paddingHorizontal: 12, borderRadius: 14, borderWidth: 2, borderColor: C.ink, backgroundColor: C.skyPale, color: C.ink } as const;

  return (
    <KeyboardAvoidingView pointerEvents={shown ? 'auto' : 'none'} behavior="padding" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}>
      <Smooth ms={LEAVE} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(20,20,20,0.45)', opacity: shown ? 1 : 0 }} />
      <View style={{ flex: 1, justifyContent: 'flex-end', overflow: 'hidden' }}>
        <Pressable style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} onPress={onClose} accessibilityLabel="Close" accessibilityRole="button" />
        <Smooth
          ms={shown ? 320 : LEAVE}
          aria-modal
          style={{ ...column, transform: [{ translateY: shown ? '0%' : '100%' }], flexShrink: 1, marginTop: ins.top + 8, borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: C.white, borderTopWidth: 2, borderColor: C.ink, overflow: 'hidden' }}
        >
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: 20, paddingHorizontal: 20, paddingBottom: 24 + ins.bottom, gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={display(26)} accessibilityRole="header">
              {edit ? 'Edit split' : 'New split'}
            </Text>
            <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" style={{ width: 44, height: 44, marginRight: -8, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="close" size={22} stroke={2.4} />
            </Pressable>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1.4, gap: 4 }}>
              <Text style={{ fontFamily: F.bold, fontSize: 12, color: C.ink }}>What for</Text>
              <TextInput value={what} onChangeText={setWhat} placeholder="e.g. Beach lunch" placeholderTextColor="#6B7380" accessibilityLabel="What for" maxLength={40} style={[field, { fontFamily: F.medium, fontSize: 15 }]} />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={{ fontFamily: F.bold, fontSize: 12, color: C.ink }}>Amount ({currency === 'INR' ? '₹' : currency})</Text>
              <TextInput
                value={amt}
                onChangeText={(t) => setAmt(t.replace(/[^0-9]/g, '').slice(0, 7))}
                keyboardType="number-pad"
                placeholder="0"
                placeholderTextColor="#6B7380"
                accessibilityLabel="Amount"
                style={[field, { fontFamily: F.display, fontSize: 20 }]}
              />
            </View>
          </View>
          <Text style={{ fontFamily: F.bold, fontSize: 12, color: C.ink }}>Who paid</Text>
          <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }} accessibilityRole="radiogroup" accessibilityLabel="Who paid">
            {people.map((p) => {
              const on = paid === p.id;
              return (
                <Pressable
                  key={p.id}
                  onPress={() => setPaid(p.id)}
                  accessibilityRole="radio"
                  aria-checked={on}
                  style={{ flexGrow: 1, flexBasis: 70, height: 44, borderRadius: 22, borderWidth: 2, borderColor: C.ink, backgroundColor: on ? C.ink : C.white, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 }}
                >
                  <Text maxFontSizeMultiplier={1.1} style={{ fontFamily: F.bold, fontSize: 14, color: on ? C.white : C.ink }} numberOfLines={1}>
                    {label(p)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={{ fontFamily: F.bold, fontSize: 12, color: C.ink }}>Split between</Text>
          <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }} accessibilityLabel="Split between">
            {people.map((p) => {
              const on = among.includes(p.id);
              return (
                <Pressable
                  key={p.id}
                  onPress={() => setAmong(on ? among.filter((x) => x !== p.id) : people.map((q) => q.id).filter((id) => id === p.id || among.includes(id)))}
                  accessibilityRole="checkbox"
                  aria-checked={on}
                  style={{
                    flexGrow: 1,
                    height: 44,
                    borderRadius: 22,
                    borderWidth: 2,
                    borderColor: C.ink,
                    backgroundColor: on ? p.color : C.white,
                    opacity: on ? 1 : 0.7,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 5,
                    paddingHorizontal: 5,
                  }}
                >
                  <View style={{ width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: C.ink, backgroundColor: on ? C.ink : C.white }} />
                  <Text maxFontSizeMultiplier={1.1} style={{ fontFamily: F.bold, fontSize: 14, color: C.ink, flexShrink: 1 }} numberOfLines={1}>
                    {label(p)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Text accessibilityLiveRegion="polite" style={{ marginVertical: 2, fontFamily: F.semibold, fontSize: 15, color: C.ink }}>
            {preview}
          </Text>
          <PillButton title={edit ? 'Save changes' : 'Save split'} disabled={!canSave} onPress={save} bg={canSave ? C.ink : '#E3E8EF'} fg={canSave ? C.white : '#5E6670'} height={58} />
          </ScrollView>
        </Smooth>
      </View>
    </KeyboardAvoidingView>
  );
}
