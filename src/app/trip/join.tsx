import { router, useLocalSearchParams } from 'expo-router';
import { goBack } from '../../lib/goBack';
import React, { useEffect, useState } from 'react';
import { Keyboard, View } from 'react-native';
import { CodeBoxes } from '../../components/CodeBoxes';
import { Text } from '../../components/Text';
import { Shake } from '../../components/Motion';
import { Screen } from '../../components/Screen';
import { TripPreviewText } from '../../components/TripPreview';
import { CircleButton, Icon, PillButton } from '../../components/ui';
import { cleanCode, CODE_LENGTH } from '../../lib/codes';
import type { TripBundle } from '../../lib/types';
import { useApp } from '../../store';
import { LOOKUP_MSG, tripRepo } from '../../trips/repo';
import { usePendingJoin } from '../../trips/pending';
import { C, display, F } from '../../theme';

type Status = { kind: 'idle' } | { kind: 'checking' } | { kind: 'found'; bundle: TripBundle; mine?: boolean } | { kind: 'error'; msg: string; retry?: boolean };

export default function TripJoin() {
  const params = useLocalSearchParams<{ code?: string }>();
  const setPending = usePendingJoin((s) => s.set);
  const [code, setCode] = useState(cleanCode(params.code ?? ''));
  // The lookup result, tagged with the code it answers, so status is derived rather than reset in an effect.
  const [result, setResult] = useState<{ code: string; status: Status } | null>(null);
  const status: Status =
    code.length < CODE_LENGTH ? { kind: 'idle' } : result?.code === code ? result.status : { kind: 'checking' };
  const [shake, setShake] = useState(0);
  const [tries, setTries] = useState(0);
  const setActive = useApp((s) => s.setActiveTrip);

  useEffect(() => {
    if (code.length < CODE_LENGTH) return;
    let live = true;
    tripRepo.findByCode(code).then((r) => {
      if (!live) return;
      if (r.ok) {
        Keyboard.dismiss(); // so Continue isn't behind it
        setResult({ code, status: { kind: 'found', bundle: r.bundle, mine: r.mine } });
      } else {
        setResult({ code, status: {
          kind: 'error',
          msg: LOOKUP_MSG[r.reason],
          retry: r.reason === 'offline' || r.reason === 'rate_limited',
        } });
        setShake((n) => n + 1);
      }
    });
    return () => {
      live = false;
    };
  }, [code, tries]);

  const ok = status.kind === 'found';
  const bad = status.kind === 'error';

  return (
    <Screen bg={C.pink} gap={18}>
      <CircleButton icon="back" label="Back" onPress={() => goBack()} />
      <View style={{ gap: 8 }}>
        <Text style={display(52)} accessibilityRole="header">
          Got a code?
        </Text>
        <Text style={{ fontFamily: F.body, fontSize: 16, lineHeight: 22, color: C.ink }}>Ask whoever started the trip. It’s 6 letters and numbers.</Text>
      </View>

      <Shake trigger={shake}>
        <CodeBoxes
          value={code}
          onChange={(t) => setCode(cleanCode(t))}
          length={CODE_LENGTH}
          state={ok ? 'ok' : bad ? 'bad' : undefined}
          label="Trip code, 6 characters"
          height={72}
          gap={7}
          ring={4}
          thick
          split
          input={{ autoFocus: !params.code, autoCapitalize: 'characters', autoComplete: 'off', keyboardType: 'visible-password', maxLength: CODE_LENGTH }}
        />
      </Shake>

      {bad && (
        <View accessibilityRole="alert" style={{ borderRadius: 18, backgroundColor: C.white, borderWidth: 2, borderColor: C.ink, paddingVertical: 12, paddingHorizontal: 14, flexDirection: 'row', gap: 10, alignItems: 'center' }}>
          <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: C.tomato, borderWidth: 2, borderColor: C.ink, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: F.extrabold, color: C.ink }}>!</Text>
          </View>
          <Text style={{ flex: 1, fontFamily: F.semibold, fontSize: 14, lineHeight: 19, color: C.ink }}>{status.msg}</Text>
        </View>
      )}
      {bad && status.retry && (
        <PillButton
          title="Try again"
          height={56}
          onPress={() => {
            setResult(null);
            setTries((n) => n + 1);
          }}
        />
      )}

      {/* No entrance animation: it can get lost while the keyboard closes, leaving the card invisible. */}
      {ok && (
        <View style={{ borderRadius: 24, backgroundColor: C.white, borderWidth: 2, borderColor: C.ink, boxShadow: '6px 6px 0px #141414', padding: 16, gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: C.sky, borderWidth: 2, borderColor: C.ink, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="suitcase" size={26} />
            </View>
            <TripPreviewText b={status.bundle} big={24} />
          </View>
          <PillButton
            title={status.mine ? 'Open trip' : 'Continue'}
            iconRight="arrow"
            height={56}
            border={false}
            onPress={() => {
              if (status.mine) {
                setActive(status.bundle.trip.id);
                return router.replace('/trip');
              }
              setPending(status.bundle);
              router.replace('/trip/name');
            }}
          />
        </View>
      )}

      {(status.kind === 'idle' || status.kind === 'checking') && (
        <Text style={{ fontFamily: F.semibold, fontSize: 14, color: C.ink }}>
          {status.kind === 'checking' ? 'Looking for that trip…' : code.length === 0 ? 'Tap the boxes to type.' : `${CODE_LENGTH - code.length} more to go.`}
        </Text>
      )}

      <View style={{ marginTop: 'auto', gap: 10 }}>
        <PillButton title="Scan QR instead" icon="qr" variant="white" height={56} onPress={() => router.replace('/trip/scan')} textStyle={{ fontSize: 16 }} />
        <Text style={{ textAlign: 'center', fontFamily: F.medium, fontSize: 13, color: C.ink }}>Codes work until the organiser locks the trip.</Text>
      </View>
    </Screen>
  );
}
