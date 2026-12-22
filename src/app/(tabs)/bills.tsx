import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { Text } from '../../components/Text';
import { Float, Squish } from '../../components/Motion';
import { Screen } from '../../components/Screen';
import { Empty } from '../../components/Form';
import { Icon, PillButton, Toggle } from '../../components/ui';
import { IconName } from '../../lib/categories';
import { dayLong, diffDays, fromISO, money, moneyA11y, today, todayISO } from '../../lib/format';
import { canRemind, turnOnReminders } from '../../lib/reminders';
import { BILL_IDEAS, untouchedExamples, useApp } from '../../store';
import { C, display, F, COLUMN_W } from '../../theme';

const DISCS: { left: number; top: number; rot: number; bg: string; icon: IconName; z: number; delay: number }[] = [
  { left: 0, top: 78, rot: -18, bg: C.tomato, icon: 'wifi', z: 1, delay: 0 },
  { left: 62, top: 22, rot: 10, bg: C.sunflower, icon: 'music', z: 2, delay: 1100 },
  { left: 124, top: 92, rot: -6, bg: C.sky, icon: 'phone', z: 3, delay: 2200 },
  { left: 186, top: 18, rot: 16, bg: C.mint, icon: 'gym', z: 2, delay: 500 },
  { left: 240, top: 84, rot: -12, bg: C.lilac, icon: 'cloud', z: 1, delay: 3000 },
];

export default function Bills() {
  const bills = useApp((s) => s.bills);
  const setPaid = useApp((s) => s.setBillPaid);
  const setAuto = useApp((s) => s.setBillAutopay);
  const reminders = useApp((s) => s.reminders);
  const setReminders = useApp((s) => s.setReminders);
  const kept = useApp((s) => s.keptExamples);
  const keep = useApp((s) => s.keepExamples);
  const remove = useApp((s) => s.remove);
  const examples = kept ? [] : untouchedExamples(bills);
  const [blocked, setBlocked] = useState(false);
  const remind = async (on: boolean) => {
    setBlocked(false);
    if (!on) setReminders(false);
    else if (!(await turnOnReminders())) setBlocked(true);
  };
  useApp((s) => s.day); // redraw when the date changes
  const t = today();
  // The cluster is drawn 363pt wide; it scales with the column and stays centred.
  const width = Math.min(useWindowDimensions().width, COLUMN_W);
  const k = Math.min(1.15, (width - 32) / 363);
  const tight = width < 360;

  const sorted = [...bills].sort((a, b) => (a.dueDate < b.dueDate ? -1 : 1));
  const auto = bills.filter((b) => b.autopay).length;
  const unpaid = bills.filter((b) => !b.paidAt && diffDays(fromISO(b.dueDate), t) <= 21);
  const due = unpaid.reduce((a, b) => a + b.amount, 0);

  return (
    <Screen bg={C.white} scroll padTop={16} padBottom={112} gap={18}>
      <View style={{ width: 363 * k, height: 230 * k, marginHorizontal: -4, alignSelf: 'center' }} aria-hidden>
        {DISCS.map((d) => (
          <View key={d.icon} style={{ position: 'absolute', left: d.left * k, top: d.top * k, zIndex: d.z, transform: [{ rotate: `${d.rot}deg` }] }}>
            <Float delay={d.delay}>
              <View
                style={{
                  width: 116 * k,
                  height: 116 * k,
                  borderRadius: 58 * k,
                  backgroundColor: d.bg,
                  borderWidth: 3,
                  borderColor: C.ink,
                  boxShadow: '7px 7px 0px #141414',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon name={d.icon} size={Math.round(48 * k)} stroke={2.2} />
              </View>
            </Float>
          </View>
        ))}
      </View>

      <View style={{ gap: 10 }}>
        <Text style={display(40, { lineHeight: 40 })} accessibilityRole="header">
          Bills &amp; subscriptions
        </Text>
        {bills.length > 0 && <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 5 }} accessible accessibilityLiveRegion="polite">
            <Text style={display(24)}>{unpaid.length ? money(due) : 'All paid.'}</Text>
            <Text style={{ fontFamily: F.medium, fontSize: 14, color: '#3D3832' }}>{unpaid.length ? 'due in 3 weeks' : 'Nothing due for 3 weeks. Nice.'}</Text>
          </View>
          <View style={{ height: 30, paddingHorizontal: 11, borderRadius: 15, backgroundColor: C.ink, justifyContent: 'center' }}>
            <Text style={{ fontFamily: F.bold, fontSize: 12, color: C.white }}>
              {auto} of {bills.length} on autopay
            </Text>
          </View>
        </View>}
      </View>

      {bills.length === 0 && (
        <View style={{ gap: 10 }}>
          <Empty bg={C.sunflower} title="Never miss one again." sub="Add what you pay for every month. Start with one of these, or add your own." />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {BILL_IDEAS.map((x) => (
              <Squish
                key={x.name}
                onPress={() => router.push({ pathname: '/bill', params: { idea: x.name } })}
                accessibilityRole="button"
                accessibilityLabel={`Add ${x.name}`}
                style={{ height: 48, borderRadius: 24, borderWidth: 2, borderColor: C.ink, backgroundColor: x.color, paddingLeft: 12, paddingRight: 16, flexDirection: 'row', alignItems: 'center', gap: 8 }}
              >
                <Icon name={x.icon as IconName} size={18} stroke={2.2} />
                <Text style={{ fontFamily: F.bold, fontSize: 14, color: C.ink }}>{x.name}</Text>
              </Squish>
            ))}
          </View>
        </View>
      )}
      {examples.length > 0 && (
        <View style={{ borderRadius: 22, backgroundColor: C.sunflower, borderWidth: 2, borderColor: C.ink, padding: 14, gap: 10 }}>
          <Text style={{ fontFamily: F.semibold, fontSize: 15, lineHeight: 21, color: C.ink }}>
            {examples.length === 1 ? `${examples[0].name} is an example` : `${examples.length} of these are examples`} that came with Kharcha. Clear {examples.length === 1 ? 'it' : 'them'} and add your own?
          </Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <PillButton title="Clear examples" height={48} style={{ flex: 1, paddingHorizontal: 8 }} textStyle={{ fontSize: 15 }} onPress={() => remove('bills', examples.map((b) => b.id))} />
            <PillButton title="They’re mine" variant="white" height={48} style={{ flex: 1, paddingHorizontal: 8 }} textStyle={{ fontSize: 15 }} onPress={keep} />
          </View>
        </View>
      )}
      <PillButton title="Add a bill" icon="plus" height={56} onPress={() => router.push('/bill')} />

      {canRemind && bills.length > 0 && (
        <View style={{ borderRadius: 20, backgroundColor: C.white, borderWidth: 2, borderColor: C.ink, paddingVertical: 8, paddingHorizontal: 16 }}>
          <Toggle value={reminders} onChange={remind} label="Remind me the day before a bill is due">
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: F.bold, fontSize: 15, color: C.ink }}>Remind me</Text>
              <Text style={{ fontFamily: F.body, fontSize: 13, lineHeight: 18, color: C.muted }}>
                {blocked ? 'Notifications are off for Kharcha. Allow them in your phone’s settings, then try again.' : 'The morning before each bill is due.'}
              </Text>
            </View>
          </Toggle>
        </View>
      )}

      <View style={{ gap: 10 }}>
        {sorted.map((b) => {
          const paid = !!b.paidAt;
          const days = diffDays(fromISO(b.dueDate), t);
          const chipBg = paid ? C.mint : days <= 3 ? C.tomato : days <= 7 ? C.sunflower : '#E9E3D9';
          const inDays = paid ? 'Paid ✓' : days < 0 ? `${-days} ${days === -1 ? 'day' : 'days'} late` : days === 0 ? 'today' : `in ${days} ${days === 1 ? 'day' : 'days'}`;
          return (
            <View key={b.id} style={{ borderRadius: 22, backgroundColor: paid ? C.mintPale : C.cream, padding: 14, gap: 12 }}>
              <Pressable onPress={() => router.push({ pathname: '/bill', params: { id: b.id } })} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }} accessibilityLabel={`${b.name}, ${moneyA11y(b.amount)}, ${paid ? 'paid' : 'due ' + dayLong(b.dueDate)}. Edit`}>
                <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: b.color, borderWidth: 2, borderColor: C.ink, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name={b.icon as IconName} size={22} stroke={2.2} />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={{ fontFamily: F.bold, fontSize: 16, color: C.ink }}>{b.name}</Text>
                  <Text style={{ fontFamily: F.body, fontSize: 13, color: C.muted }}>{paid ? (b.paidAt === todayISO() ? 'Paid today' : `Paid ${dayLong(b.paidAt!)}`) : 'Due ' + dayLong(b.dueDate)}</Text>
                </View>
                <Text style={display(19, { lineHeight: 24, textDecorationLine: paid ? 'line-through' : 'none' })}>{money(b.amount)}</Text>
                <Icon name="chevron" size={16} stroke={2.4} />
              </Pressable>
              <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', borderTopWidth: 1, borderTopColor: C.line, paddingTop: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                  <View style={{ height: 28, paddingHorizontal: tight ? 7 : 9, borderRadius: 14, backgroundColor: chipBg, justifyContent: 'center' }}>
                    <Text maxFontSizeMultiplier={1.1} style={{ fontFamily: F.bold, fontSize: 12, color: C.ink }}>{inDays}</Text>
                  </View>
                  <Pressable
                    onPress={() => setPaid(b.id, !paid)}
                    accessibilityRole="button"
                    accessibilityLabel={(paid ? 'Undo paid for ' : 'Mark paid: ') + b.name}
                    style={{ height: 44, paddingHorizontal: tight ? 5 : 8, justifyContent: 'center' }}
                  >
                    <Text maxFontSizeMultiplier={1.1} style={{ fontFamily: F.bold, fontSize: 13, color: C.ink, textDecorationLine: 'underline' }}>{paid ? 'Undo' : 'Mark paid'}</Text>
                  </Pressable>
                </View>
                <View style={{ marginLeft: 'auto' }}>
                <Toggle value={b.autopay} onChange={(v) => setAuto(b.id, v)} label={`Autopay for ${b.name}`}>
                  <Text maxFontSizeMultiplier={1.1} style={{ fontFamily: F.semibold, fontSize: 13, color: '#3D3832' }}>Autopay</Text>
                </Toggle>
                </View>
              </View>
            </View>
          );
        })}
      </View>
    </Screen>
  );
}
