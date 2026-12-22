import React, { useState } from 'react';
import { View } from 'react-native';
import { ConfirmSheet } from '../components/ConfirmSheet';
import { Empty, FormScreen } from '../components/Form';
import { Text } from '../components/Text';
import { Icon, PillButton } from '../components/ui';
import { CAT } from '../lib/categories';
import { dayLong, money } from '../lib/format';
import type { Repeat } from '../lib/types';
import { useApp } from '../store';
import { C, display, F } from '../theme';

/** Expenses and income that log themselves, and a way to stop each one. */
export default function Repeats() {
  const repeats = useApp((s) => s.repeats);
  const remove = useApp((s) => s.remove);
  const [stop, setStop] = useState<Repeat | null>(null);
  const name = (r: Repeat) => r.note || (r.kind === 'income' ? 'Income' : CAT[r.category].name);
  return (
    <>
      <FormScreen bg={C.apricot} title="Repeating" sub="Kharcha logs these for you on the day.">
        {!repeats.length && <Empty title="Nothing repeats yet." sub="When you add an expense, tap the circling arrow beside the note to repeat it every week or month." />}
        {[...repeats]
          .sort((a, b) => (a.next < b.next ? -1 : 1))
          .map((r) => (
            <View key={r.id} style={{ borderRadius: 22, backgroundColor: C.white, borderWidth: 2, borderColor: C.ink, padding: 14, gap: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ width: 46, height: 46, borderRadius: 14, backgroundColor: r.kind === 'income' ? C.mint : CAT[r.category].tile, borderWidth: 2, borderColor: C.ink, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name={r.kind === 'income' ? 'download' : CAT[r.category].icon} size={22} />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={{ fontFamily: F.bold, fontSize: 16, color: C.ink }} numberOfLines={1}>{name(r)}</Text>
                  <Text style={{ fontFamily: F.body, fontSize: 13, color: C.muted }}>
                    Every {r.every} · next {dayLong(r.next)}
                  </Text>
                </View>
                <Text style={display(19, { lineHeight: 24 })}>
                  {r.kind === 'income' ? '+' : ''}
                  {money(r.amount)}
                </Text>
              </View>
              <PillButton title="Stop repeating" variant="white" height={44} textStyle={{ fontSize: 14 }} a11yLabel={`Stop repeating ${name(r)}`} onPress={() => setStop(r)} />
            </View>
          ))}
      </FormScreen>
      <ConfirmSheet
        open={!!stop}
        onClose={() => setStop(null)}
        title="Stop repeating?"
        text={`${stop ? name(stop) : 'It'} won’t be logged again. Everything already logged stays.`}
        yes="Stop it"
        no="Keep repeating"
        onYes={() => {
          if (stop) remove('repeats', [stop.id]);
          setStop(null);
        }}
      />
    </>
  );
}
