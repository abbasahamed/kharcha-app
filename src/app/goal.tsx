import { useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';
import { ConfirmSheet } from '../components/ConfirmSheet';
import { AmountInput, Field, FormScreen, NoteInput } from '../components/Form';
import { Squish } from '../components/Motion';
import { Text } from '../components/Text';
import { CircleButton, PillButton } from '../components/ui';
import { cleanAmount, money, toAmount, uid } from '../lib/format';
import { goBack } from '../lib/goBack';
import { useApp } from '../store';
import { C, display, F } from '../theme';

const COLORS: [string, string][] = [
  [C.pink, 'Pink'],
  [C.sunflower, 'Yellow'],
  [C.sky, 'Sky'],
  [C.lilac, 'Lilac'],
  [C.apricot, 'Apricot'],
];

/** Make a goal, or add to, take from and change one. */
export default function GoalScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const put = useApp((x) => x.put);
  const remove = useApp((x) => x.remove);
  const was = useApp((x) => x.goals.find((g) => g.id === id));
  const [name, setName] = useState(was?.name ?? '');
  const [target, setTarget] = useState(was ? String(was.target) : '');
  const [color, setColor] = useState<string>(was?.color ?? C.pink);
  const [move, setMove] = useState('');
  const [sure, setSure] = useState(false);
  const goal = toAmount(target);
  const ready = !!name.trim() && goal > 0;
  const m = toAmount(move);

  const save = () => {
    if (!ready) return;
    put('goals', { id: was?.id ?? uid(), name: name.trim(), target: goal, saved: was?.saved ?? 0, color });
    goBack();
  };
  const shift = (by: number) => {
    if (!was || !by) return;
    put('goals', { ...was, saved: Math.max(0, Math.round((was.saved + by) * 100) / 100) });
    setMove('');
  };

  return (
    <>
      <FormScreen
        bg={C.lilac}
        title={was ? was.name : 'New goal'}
        corner={was && <CircleButton icon="trash" label="Delete goal" onPress={() => setSure(true)} />}
        footer={<PillButton title={ready ? (was ? 'Save changes' : 'Start saving') : name.trim() ? 'Set a target' : 'Name your goal'} variant={ready ? 'ink' : 'disabled'} disabled={!ready} onPress={save} />}
      >
        {was && (
          <View style={{ borderRadius: 26, backgroundColor: C.white, borderWidth: 2, borderColor: C.ink, boxShadow: `6px 6px 0px ${C.ink}`, padding: 18, gap: 12 }}>
            <View accessible accessibilityLiveRegion="polite">
              <Text style={{ fontFamily: F.semibold, fontSize: 13, color: C.muted }}>{was.saved >= was.target ? 'You did it! Saved' : 'Saved so far'}</Text>
              <Text style={display(38, { lineHeight: 44 })} numberOfLines={1} adjustsFontSizeToFit>{money(was.saved)}</Text>
              <Text style={{ fontFamily: F.semibold, fontSize: 14, color: C.ink }}>{was.saved >= was.target ? `Your target was ${money(was.target)}.` : `${money(was.target - was.saved)} to go`}</Text>
            </View>
            <AmountInput value={move} onChange={(t) => setMove(cleanAmount(t))} label="Amount to add or take out" />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <PillButton title="Add" icon="plus" height={52} style={{ flex: 1 }} disabled={!m} bg={m ? C.ink : '#E9E3D9'} fg={m ? C.white : C.muted} onPress={() => shift(m)} />
              <PillButton title="Take out" variant="white" height={52} style={{ flex: 1 }} textStyle={{ fontSize: 16 }} disabled={!m || !was.saved} fg={m && was.saved ? C.ink : C.muted} onPress={() => shift(-m)} />
            </View>
          </View>
        )}
        <Field label="What are you saving for?">
          <NoteInput value={name} onChangeText={setName} placeholder="e.g. New phone" accessibilityLabel="Goal name" />
        </Field>
        <Field label="Target">
          <AmountInput value={target} onChange={(t) => setTarget(cleanAmount(t))} label="Goal target" />
        </Field>
        <Field label="Colour">
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {COLORS.map(([c, label]) => (
              <Squish
                key={c}
                onPress={() => setColor(c)}
                accessibilityRole="radio"
                aria-checked={color === c}
                accessibilityLabel={label}
                style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: c, borderWidth: 3, borderColor: C.ink, boxShadow: color === c ? '0px 0px 0px 3px #FFFFFF, 0px 0px 0px 6px #141414' : undefined }}
              />
            ))}
          </View>
        </Field>
      </FormScreen>
      <ConfirmSheet
        open={sure}
        onClose={() => setSure(false)}
        title="Delete this goal?"
        text={`${was?.name ?? 'It'} and its saved amount go from your list. This can’t be undone.`}
        yes="Delete it"
        onYes={() => {
          setSure(false);
          remove('goals', [was!.id]);
          goBack();
        }}
      />
    </>
  );
}
