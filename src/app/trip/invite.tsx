import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { goBack } from '../../lib/goBack';
import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Pressable, Share, View } from 'react-native';
import { Text, TextInput } from '../../components/Text';
import { Screen } from '../../components/Screen';
import { Avatar, CircleButton, Icon, PillButton, Toggle } from '../../components/ui';
import { joinLink } from '../../lib/codes';
import { dateRange } from '../../lib/format';
import { useActiveTrip } from '../../lib/hooks';
import { notify } from '../../lib/alert';
import { tripRepo } from '../../trips/repo';
import { useTripLive } from '../../trips/sync';
import { C, F, display } from '../../theme';

/** Loaded when this screen opens, to keep the app itself light. Without it the code above still works. */
const QRCode = lazy(() => import('react-native-qrcode-svg').catch(() => ({ default: (() => null) as unknown as typeof import('react-native-qrcode-svg').default })));

export default function TripInvite() {
  const { bundle, myId } = useActiveTrip();
  const [toast, setToast] = useState('');
  const [copied, setCopied] = useState(false);
  const [spot, setSpot] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const id = bundle?.trip.id;
  const shared = !!bundle?.shared;
  useTripLive(id, shared);
  // Opening the invite is what puts a trip online.
  const [problem, setProblem] = useState('');
  const [tries, setTries] = useState(0);
  useEffect(() => {
    if (!id || shared) return;
    let on = true;
    tripRepo.share(id).catch((e: Error) => on && setProblem(e.message));
    return () => {
      on = false;
    };
  }, [id, shared, tries]);

  if (!bundle) return null;
  const { trip, members } = bundle;
  const code = trip.joinCode;
  const locked = trip.locked;
  const isOrganiser = trip.organiserMemberId === myId;
  const here = members.filter((m) => !m.left);
  const joined = here.filter((m) => m.deviceId).length;
  const attempt = (f: Promise<unknown>) => f.catch((e: Error) => notify('Couldn’t do that', e.message));

  const say = (msg: string) => {
    clearTimeout(timer.current);
    setToast(msg);
    timer.current = setTimeout(() => {
      setToast('');
      setCopied(false);
    }, 2600);
  };

  const copy = async () => {
    await Clipboard.setStringAsync(code);
    setCopied(true);
    say(`Code ${code} copied`);
  };
  const share = async () => {
    try {
      await Share.share({
        message: `Join "${trip.name}" on Kharcha. No sign-up needed.\nCode: ${code}\n${joinLink(code)}`,
      });
    } catch (e: any) {
      if (e?.name !== 'AbortError') say(`Link: ${joinLink(code)}`);
    }
  };
  const regen = () => attempt(tripRepo.regenerateCode(trip.id).then(() => say('New code ready. The old one no longer works.')));
  const addSpot = async () => {
    const name = spot.trim();
    if (!name) return;
    setSpot('');
    await tripRepo.addSpot(trip.id, name).catch((e: Error) => {
      setSpot(name);
      notify('Couldn’t add that spot', e.message);
    });
  };

  return (
    <Screen
      typing
      bg={C.mint}
      scroll
      footer={
        <View>
          <PillButton title="Go to trip" iconRight="arrow" onPress={() => (router.canDismiss() ? router.dismissTo('/trip') : router.replace('/trip'))} />
        </View>
      }
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <CircleButton icon="back" label="Back" onPress={() => goBack()} />
        <Text style={{ fontFamily: F.bold, fontSize: 15, color: C.ink }}>Step 2 of 2</Text>
        <View style={{ width: 48 }} />
      </View>

      <View style={{ gap: 6 }}>
        <Text style={display(44)} accessibilityRole="header">
          Invite your crew
        </Text>
        <Text style={{ fontFamily: F.medium, fontSize: 15, color: C.ink }}>
          {trip.name} · {dateRange(trip.startDate, trip.endDate)}
        </Text>
      </View>

      {shared ? (
        <>
      <View
        style={{
          borderRadius: 28,
          backgroundColor: C.white,
          borderWidth: 2,
          borderColor: C.ink,
          boxShadow: '6px 6px 0px #141414',
          padding: 20,
          alignItems: 'center',
          gap: 14,
          opacity: locked ? 0.45 : 1,
        }}
      >
        <View accessible accessibilityRole="image" accessibilityLabel={`QR code to join ${trip.name}, code ${code.split('').join(' ')}`}>
          <View style={{ width: 228, height: 228 }}>
            <Suspense>
              <QRCode value={joinLink(code)} size={216} ecl="H" color={C.ink} backgroundColor={C.white} quietZone={6} />
            </Suspense>
          </View>
          {/* ₹ coin in the centre; level-H error correction keeps it scannable */}
          <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }} pointerEvents="none">
            <View style={{ width: 46, height: 46, borderRadius: 10, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: C.sunflower, borderWidth: 2.5, borderColor: C.ink, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontFamily: F.display, fontSize: 18, color: C.ink, includeFontPadding: false }}>₹</Text>
              </View>
            </View>
          </View>
        </View>
        <View style={{ alignSelf: 'stretch', justifyContent: 'center', flexDirection: 'row', alignItems: 'center', gap: 6 }} accessible accessibilityLabel={`Join code ${code.split('').join(' ')}`}>
          {code.split('').map((ch, i) => (
            <View
              key={i}
              style={{
                flex: 1,
                maxWidth: 40,
                height: 52,
                borderRadius: 12,
                backgroundColor: i < 3 ? C.sunflower : C.white,
                borderWidth: 2,
                borderColor: C.ink,
                alignItems: 'center',
                justifyContent: 'center',
                marginLeft: i === 3 ? 10 : 0,
              }}
            >
              <Text allowFontScaling={false} style={{ fontFamily: F.mono, fontSize: 25, color: C.ink }}>{ch}</Text>
            </View>
          ))}
        </View>
        <Text style={{ fontFamily: F.semibold, fontSize: 13, color: '#3D3832', textAlign: 'center' }}>
          {locked ? 'Trip locked. Nobody new can join.' : 'Scan with the camera or type the code in Kharcha'}
        </Text>
      </View>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <PillButton title={copied ? 'Copied ✓' : 'Copy code'} icon="copy" variant="white" height={52} onPress={copy} style={{ flex: 1, paddingHorizontal: 8 }} textStyle={{ fontSize: 15, fontFamily: F.bold }} />
        <PillButton title="Share link" icon="share" variant="white" height={52} onPress={share} style={{ flex: 1, paddingHorizontal: 8 }} textStyle={{ fontSize: 15, fontFamily: F.bold }} />
      </View>
        </>
      ) : (
        <View style={{ borderRadius: 28, backgroundColor: C.white, borderWidth: 2, borderColor: C.ink, boxShadow: '6px 6px 0px #141414', padding: 20, gap: 12 }} accessibilityLiveRegion="polite">
          <Text style={display(26)}>{problem ? 'No code yet' : 'Getting your code…'}</Text>
          <Text style={{ fontFamily: F.body, fontSize: 15, lineHeight: 21, color: C.muted }}>
            {problem ? `${problem} Your trip is saved on this phone, so you can already add splits.` : 'This puts the trip online so your friends can join.'}
          </Text>
          {!!problem && (
            <PillButton
              title="Try again"
              height={56}
              onPress={() => {
                setProblem('');
                setTries((n) => n + 1);
              }}
            />
          )}
        </View>
      )}
      <Text accessibilityLiveRegion="polite" style={{ minHeight: 18, marginTop: -8, textAlign: 'center', fontFamily: F.semibold, fontSize: 13, color: C.ink }}>
        {toast}
      </Text>

      {isOrganiser && shared && (
        <View style={{ borderRadius: 22, backgroundColor: C.white, paddingVertical: 6, paddingHorizontal: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, borderBottomWidth: 1, borderBottomColor: C.line }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: F.bold, fontSize: 15, color: C.ink }}>Lock trip</Text>
              <Text style={{ fontFamily: F.body, fontSize: 13, color: C.muted }}>{locked ? 'Code and QR are paused' : 'Stop new people joining'}</Text>
            </View>
            <Toggle value={locked} onChange={(v) => attempt(tripRepo.setLocked(trip.id, v))} label="Lock trip to new people" />
          </View>
          <Pressable onPress={regen} accessibilityRole="button" style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View>
              <Text style={{ fontFamily: F.bold, fontSize: 15, color: C.ink }}>Get a new code</Text>
              <Text style={{ fontFamily: F.body, fontSize: 13, color: C.muted }}>The old code and QR stop working</Text>
            </View>
            <Icon name="refresh" size={20} stroke={2.2} />
          </Pressable>
        </View>
      )}

      <View style={{ gap: 8 }}>
        <Text style={{ fontFamily: F.bold, fontSize: 15, color: C.ink }} accessibilityRole="header">
          {joined} of {here.length} joined
        </Text>
        {here.map((m) => {
          const isJoined = !!m.deviceId;
          const name = m.id === myId ? `You${m.id === trip.organiserMemberId ? ' (organiser)' : ''}` : m.displayName;
          return (
            <View key={m.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, paddingLeft: 8, paddingRight: 12, borderRadius: 18, backgroundColor: isJoined ? C.white : 'rgba(255,255,255,0.45)' }}>
              <Avatar name={m.displayName} color={isJoined ? m.color : C.white} dashed={!isJoined} />
              <Text style={{ flex: 1, fontFamily: F.semibold, fontSize: 15, color: C.ink }}>{name}</Text>
              <Text style={{ fontFamily: F.bold, fontSize: 13, color: C.ink }}>{isJoined ? 'Joined ✓' : 'Invite pending'}</Text>
            </View>
          );
        })}
        {isOrganiser && !locked && (
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <TextInput
              value={spot}
              onChangeText={setSpot}
              onSubmitEditing={addSpot}
              placeholder="Save a spot for a friend"
              placeholderTextColor="#4F6B5C"
              maxLength={16}
              accessibilityLabel="Save a spot for a friend, name"
              style={{ flex: 1, height: 48, paddingHorizontal: 14, borderRadius: 16, borderWidth: 2, borderColor: C.ink, borderStyle: 'dashed', backgroundColor: 'rgba(255,255,255,0.55)', fontFamily: F.semibold, fontSize: 15, color: C.ink }}
            />
            <CircleButton icon="plus" label="Add spot" onPress={addSpot} bg={spot.trim() ? C.ink : C.white} color={spot.trim() ? C.white : C.ink} />
          </View>
        )}
      </View>
    </Screen>
  );
}
