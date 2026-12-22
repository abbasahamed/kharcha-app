import { syncState, useAccount } from '../account/store';
import { leaveTo } from '../components/Account';
import { goBack } from '../lib/goBack';
import React, { useCallback, useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { Text, TextInput } from '../components/Text';
import { Bittu } from '../components/Bittu';
import { Bob } from '../components/Motion';
import { DateField } from '../components/DateField';
import { Screen } from '../components/Screen';
import { Stage } from '../components/Stage';
import { Avatar, Chip, CircleButton, Icon, PillButton, s } from '../components/ui';
import { CATEGORIES, SETUP_COLORS } from '../lib/categories';
import { ageFrom, fromISO, money, MONTH_FULL, toISO, today } from '../lib/format';
import type { CategoryId, Payday } from '../lib/types';
import { useBackButton } from '../lib/backButton';
import { pickProfilePhoto } from '../lib/photo';
import { useApp } from '../store';
import { C, display, F, wordFit } from '../theme';

const BG = { 1: C.sunflower, 2: C.mint, 3: C.tomato } as const;
type Budget = 10000 | 18000 | 25000 | 'custom';
const PAYDAYS: [Payday, string][] = [
  ['1', '1st'],
  ['5', '5th'],
  ['10', '10th'],
  ['varies', 'Varies'],
];

export default function Setup() {
  const finish = useApp((x) => x.finishSetup);
  const backedUp = useAccount((x) => !!x.account && !x.account.isAnonymous);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  // Opened from Profile to change something, rather than the first time.
  const [editing] = useState(() => useApp.getState().onboarded);
  // Details this phone already has are filled in, ready to change.
  const [was] = useState(() => useApp.getState().profile ?? syncState.value.draft);
  const preset = !was || was.monthlyBudget === 10000 || was.monthlyBudget === 18000 || was.monthlyBudget === 25000;
  const [name, setName] = useState(was?.name ?? '');
  const [photo, setPhoto] = useState(was?.photoUri);
  const [color, setColor] = useState<string>(was?.avatarColor ?? C.pink);
  const [dob, setDob] = useState(was?.dob);
  const [budget, setBudget] = useState<Budget>(preset ? ((was?.monthlyBudget ?? 18000) as Budget) : 'custom');
  const [custom, setCustom] = useState(preset ? '' : String(was.monthlyBudget));
  const [payday, setPayday] = useState<Payday>(was?.payday ?? '1');
  const [cats, setCats] = useState<CategoryId[]>(was?.watchedCategories ?? ['food', 'travel']);

  const narrow = useWindowDimensions().width < 360;
  const dot = narrow ? 26 : 32;
  const nm = name.trim();
  const amount = budget === 'custom' ? parseInt(custom, 10) || 0 : budget;
  const canNext = step === 1 ? nm.length > 0 : amount > 0;

  const back = () => (step === 1 ? goBack() : setStep((step - 1) as 1 | 2));
  // Android back button follows the in-screen steps.
  useBackButton(step > 1, useCallback(() => setStep((n) => (n - 1) as 1 | 2), []));

  const pickPhoto = async () => {
    const uri = await pickProfilePhoto();
    if (uri) setPhoto(uri);
  };

  const done = () => {
    finish({
      name: nm,
      photoUri: photo,
      photoPath: photo && photo === was?.photoUri ? was.photoPath : undefined,
      avatarColor: color,
      dob,
      monthlyBudget: amount,
      payday,
      watchedCategories: cats,
      currency: 'INR',
    });
    if (syncState.value.draft) syncState.set({ draft: undefined });
    if (editing) goBack();
    else leaveTo('/home');
  };

  const age = dob ? ageFrom(dob) : null;
  const dobNice = dob ? `${fromISO(dob).getDate()} ${MONTH_FULL[fromISO(dob).getMonth()]} ${fromISO(dob).getFullYear()}` : '';
  const picked = CATEGORIES.filter((c) => cats.includes(c.id)).map((c) => c.name);

  const header = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
      <CircleButton icon="back" label={step === 1 ? editing ? 'Back' : 'Back to welcome' : 'Previous step'} onPress={back} />
      <View style={{ flex: 1, flexDirection: 'row', gap: 6 }} accessible accessibilityLabel={`Step ${step} of 3`}>
        {[1, 2, 3].map((i) => (
          <View key={i} style={{ flex: 1, height: 8, borderRadius: 4, borderWidth: 2, borderColor: C.ink, backgroundColor: i <= step ? C.ink : C.white }} />
        ))}
      </View>
      <Text style={{ fontFamily: F.bold, fontSize: 14, color: C.ink }}>{step} of 3</Text>
    </View>
  );

  const nextBtn =
    step < 3 ? (
      <View>
        <PillButton
          title={canNext ? 'Next' : step === 1 ? 'Type your name to continue' : 'Set a budget to continue'}
          iconRight={canNext ? 'arrow' : undefined}
          variant={canNext ? 'ink' : 'disabled'}
          disabled={!canNext}
          onPress={() => setStep((step + 1) as 2 | 3)}
        />
      </View>
    ) : null;

  return (
    <Screen typing bg={BG[step]} scroll={step < 3} gap={18} footer={nextBtn}>
      {header}

      {step === 1 && (
        <>
          <Text style={display(46)} accessibilityRole="header">
            Let’s get to know{'\u00A0'}you
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: narrow ? 14 : 18 }}>
            <Pressable onPress={pickPhoto} accessibilityRole="button" accessibilityLabel={photo ? 'Change profile photo' : 'Choose a profile photo'}>
              <View style={{ boxShadow: '5px 5px 0px #141414', borderRadius: 58 }}>
                <Avatar name={nm || '?'} color={color} photoUri={photo} size={narrow ? 100 : 116} border={3} fontSize={narrow ? 44 : 52} />
              </View>
              <View
                style={{
                  position: 'absolute',
                  right: -2,
                  bottom: -2,
                  width: 38,
                  height: 38,
                  borderRadius: 19,
                  backgroundColor: C.ink,
                  borderWidth: 2,
                  borderColor: C.white,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon name="camera" size={18} color={C.white} />
              </View>
            </Pressable>
            <View style={{ flex: 1, gap: 4 }}>
              <PillButton title={photo ? 'Change photo' : 'Add photo'} height={48} onPress={pickPhoto} border={false} textStyle={{ fontSize: 15, fontFamily: F.bold }} />
              {photo ? (
                <Pressable onPress={() => setPhoto(undefined)} accessibilityRole="button" style={{ height: 44, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ fontFamily: F.bold, fontSize: 14, textDecorationLine: 'underline', color: C.ink }}>Remove photo</Text>
                </Pressable>
              ) : (
                <View style={{ flexDirection: 'row' }} accessibilityLabel="Avatar colour">
                  {SETUP_COLORS.map(([c, label]) => {
                    const on = c === color;
                    return (
                      <Pressable
                        key={c}
                        onPress={() => setColor(c)}
                        accessibilityRole="button"
                        accessibilityLabel={`${label} avatar`}
                        aria-selected={on}
                        style={{ flex: 1, height: 44, alignItems: 'center', justifyContent: 'center' }}
                      >
                        <View
                          style={{
                            width: dot,
                            height: dot,
                            borderRadius: dot / 2,
                            borderWidth: 2,
                            borderColor: C.ink,
                            backgroundColor: c,
                            boxShadow: on ? '0px 0px 0px 2px #FFFFFF, 0px 0px 0px 4px #141414' : undefined,
                          }}
                        />
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </View>
          </View>

          <View style={{ gap: 6 }}>
            <Text style={s.label}>Your name</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="What should Bittu call you?"
              placeholderTextColor="#8A8070"
              maxLength={20}
              autoComplete="given-name"
              accessibilityLabel="Your name"
              style={[s.input, { height: 56, borderRadius: 18, backgroundColor: C.white, fontFamily: F.display, fontSize: name ? 22 : 18 }]}
            />
          </View>

          <View style={{ gap: 6 }}>
            <Text style={s.label}>
              Date of birth <Text style={{ fontFamily: F.medium }}>· optional</Text>
            </Text>
            <DateField
              value={dob}
              openAt="2000-01-01"
              min="1920-01-01"
              max={toISO(today())}
              onChange={setDob}
              label={dob ? `Date of birth, ${dobNice}. Change` : 'Pick your date of birth'}
              style={[s.input, { height: 56, borderRadius: 18, justifyContent: 'center' }]}
            >
              <Text style={{ fontFamily: F.semibold, fontSize: 17, color: dob ? C.ink : '#8A8070' }}>{dob ? dobNice : 'dd / mm / yyyy'}</Text>
            </DateField>
            <Text style={{ fontFamily: F.medium, fontSize: 13, color: C.ink }}>
              {age !== null && age >= 0 ? `Bittu will plan a birthday treat budget. You\u2019re ${age}.` : 'For a birthday treat budget. Never shared.'}
            </Text>
          </View>
        </>
      )}

      {step === 2 && (
        <>
          <Text style={display(wordFit(nm + ',.', 44))} accessibilityRole="header">
            {nm ? `Nice, ${nm}. How much a month?` : 'How much a month?'}
          </Text>
          <View style={{ gap: 8 }}>
            <Text style={s.label}>Monthly budget</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {([10000, 18000, 25000, 'custom'] as Budget[]).map((v) => {
                const on = budget === v;
                return (
                  <Pressable
                    key={String(v)}
                    onPress={() => setBudget(v)}
                    accessibilityRole="button"
                    aria-selected={on}
                    style={{
                      flexGrow: 1,
                      flexBasis: '40%',
                      height: 56,
                      borderRadius: 18,
                      borderWidth: 2,
                      borderColor: C.ink,
                      backgroundColor: on ? C.ink : C.white,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text style={display(20, { color: on ? C.white : C.ink, lineHeight: 24 })}>{v === 'custom' ? 'Custom' : money(v)}</Text>
                  </Pressable>
                );
              })}
            </View>
            {budget === 'custom' && (
              <TextInput
                value={custom}
                onChangeText={(t) => setCustom(t.replace(/[^0-9]/g, '').slice(0, 7))}
                keyboardType="number-pad"
                autoFocus
                accessibilityLabel="Custom monthly budget in rupees"
                placeholder="Type an amount, e.g. 15000"
                placeholderTextColor="#6F6A60"
                style={[s.input, { backgroundColor: C.white, fontFamily: F.display, fontSize: 20 }]}
              />
            )}
            <Text style={{ fontFamily: F.semibold, fontSize: 13, color: C.ink }}>
              {amount > 0 ? `About ${money(amount / 30)} a day.` : 'Type how much you want to spend each month.'}
            </Text>
          </View>

          <View style={{ gap: 8 }}>
            <Text style={s.label}>Money comes in on</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {PAYDAYS.map(([k, label]) => (
                <Chip key={k} label={label} on={payday === k} onPress={() => setPayday(k)} flex />
              ))}
            </View>
          </View>

          <View style={{ gap: 8 }}>
            <Text style={s.label}>
              Where does most of it go? <Text style={{ fontFamily: F.medium }}>· pick any</Text>
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {CATEGORIES.map((c) => {
                const on = cats.includes(c.id);
                return (
                  <Chip
                    key={c.id}
                    label={c.name}
                    on={on}
                    tile={c.tile}
                    icon={c.icon}
                    onPress={() => setCats(on ? cats.filter((x) => x !== c.id) : [...cats, c.id])}
                  />
                );
              })}
            </View>
          </View>
        </>
      )}

      {step === 3 && (
        <>
          <Stage max={200}>
            {(size) => (
              <Bob amp={10}>
                <Bittu mood="cheering" size={size} label="Bittu the wallet, cheering" />
              </Bob>
            )}
          </Stage>
          <Text style={display(wordFit(nm + '!', 50))} accessibilityRole="header">
            {editing ? 'Looking good' : 'Welcome'}, {nm || 'friend'}!
          </Text>
          <View style={[s.card, { boxShadow: '6px 6px 0px #141414', padding: 14, gap: 12 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Avatar name={nm || '?'} color={color} photoUri={photo} size={52} fontSize={24} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: F.extrabold, fontSize: 17, color: C.ink }}>{nm || 'Friend'}</Text>
                <Text style={{ fontFamily: F.body, fontSize: 13, color: C.muted }}>{dobNice ? `Born ${dobNice}` : 'Birthday not added'}</Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <SummaryBox label="Budget" value={money(amount)} />
              <SummaryBox label="Resets on" value={payday === 'varies' ? 'Day 1' : PAYDAYS.find((p) => p[0] === payday)![1]} />
            </View>
            <Text style={{ fontFamily: F.semibold, fontSize: 13, color: C.ink }}>
              {picked.length ? `Watching: ${picked.join(', ')}` : 'No favourite categories yet'}
            </Text>
          </View>
          <PillButton title={editing ? 'Save' : 'Take me home'} iconRight="arrow" onPress={done} border={false} />
          <Text style={{ textAlign: 'center', fontFamily: F.semibold, fontSize: 13, color: C.ink }}>{backedUp ? 'Backed up to your account.' : 'Saved on this phone.'} Change it any time in Profile.</Text>
        </>
      )}
    </Screen>
  );
}

function SummaryBox({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, borderRadius: 14, backgroundColor: C.cream, paddingVertical: 8, paddingHorizontal: 10 }}>
      <Text style={{ fontFamily: F.body, fontSize: 12, color: C.muted }}>{label}</Text>
      <Text style={display(18, { lineHeight: 22 })}>{value}</Text>
    </View>
  );
}
