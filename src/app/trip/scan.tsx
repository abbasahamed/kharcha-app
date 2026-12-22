import { router } from 'expo-router';
import { goBack } from '../../lib/goBack';
import { StatusBar } from 'expo-status-bar';
import React, { useRef, useState } from 'react';
import { Linking, Platform, Pressable, useWindowDimensions, View } from 'react-native';
import { Screen } from '../../components/Screen';
import { Text } from '../../components/Text';
import { Bob, Sweep } from '../../components/Motion';
import { Enter } from '../../components/Smooth';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Faces, TripPreviewText } from '../../components/TripPreview';
import { CircleButton, Icon, PillButton } from '../../components/ui';
import { Scanner, useCameraAccess } from '../../components/Scanner';
import { usePageColor } from '../../lib/pageColor';
import { codeFromScan } from '../../lib/codes';
import type { TripBundle } from '../../lib/types';
import { useApp } from '../../store';
import { LOOKUP_MSG, tripRepo } from '../../trips/repo';
import { usePendingJoin } from '../../trips/pending';
import { C, display, F, column, COLUMN_W } from '../../theme';

const FRAME = 250;

function ScanLine() {
  return <Sweep distance={FRAME - 24} style={{ position: 'absolute', left: 14, right: 14, top: 10, height: 4, borderRadius: 2, backgroundColor: C.sunflower, boxShadow: '0px 0px 14px 2px rgba(255,212,59,0.7)' }} />;
}

function Corner({ pos }: { pos: 'tl' | 'tr' | 'bl' | 'br' }) {
  const t = pos[0] === 't';
  const l = pos[1] === 'l';
  return (
    <View
      style={{
        position: 'absolute',
        width: 46,
        height: 46,
        [t ? 'top' : 'bottom']: -4,
        [l ? 'left' : 'right']: -4,
        borderColor: C.sunflower,
        [t ? 'borderTopWidth' : 'borderBottomWidth']: 7,
        [l ? 'borderLeftWidth' : 'borderRightWidth']: 7,
        [`border${t ? 'Top' : 'Bottom'}${l ? 'Left' : 'Right'}Radius`]: 22,
      }}
    />
  );
}

export default function TripScan() {
  const ins = useSafeAreaInsets();
  const win = useWindowDimensions();
  const width = Platform.OS === 'web' ? Math.min(win.width, COLUMN_W) : win.width;
  const height = win.height;
  const cam = useCameraAccess();
  const [hasTorch, setHasTorch] = useState(true);
  usePageColor(cam.granted ? '#1F1D1B' : C.ink);
  const setPending = usePendingJoin((s) => s.set);
  const [torch, setTorch] = useState(false);
  const [found, setFound] = useState<TripBundle | null>(null);
  const [mine, setMine] = useState(false);
  const setActive = useApp((x) => x.setActiveTrip);
  const [msg, setMsg] = useState('');
  const busy = useRef(false);
  const lastBad = useRef('');
  // The camera reads the same code many times a second; ask about it once every few seconds at most.
  const asked = useRef({ code: '', at: 0 });

  const onScan = async (data: string) => {
    if (busy.current || found) return;
    const code = codeFromScan(data);
    if (!code) {
      if (lastBad.current !== data) setMsg('That QR isn\u2019t a Kharcha trip code.');
      lastBad.current = data;
      return;
    }
    if (asked.current.code === code && Date.now() - asked.current.at < 5000) return;
    busy.current = true;
    const r = await tripRepo.findByCode(code);
    busy.current = false;
    asked.current = { code, at: Date.now() };
    if (r.ok) {
      setMsg('');
      setMine(!!r.mine);
      setFound(r.bundle);
    } else {
      lastBad.current = '';
      setMsg(LOOKUP_MSG[r.reason]);
    }
  };

  // (a) permission explainer
  if (!cam.granted) {
    const web = Platform.OS === 'web';
    return (
      <Screen bg={C.ink} light gap={18}>
        <CircleButton icon="back" label="Back" onPress={() => goBack()} bg="#2A2A2A" color={C.white} border={false} />
        <View style={{ flexGrow: 1, minHeight: 176, alignItems: 'center', justifyContent: 'center' }}>
          <Bob amp={8}>
            <View style={{ width: 150, height: 150, borderRadius: 75, backgroundColor: C.sunflower, borderWidth: 4, borderColor: C.white, boxShadow: '8px 8px 0px #FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="camera" size={70} stroke={1.8} />
            </View>
          </Bob>
        </View>
        <Text style={display(48, { color: C.white })} accessibilityRole="header">
          Scan a trip QR
        </Text>
        <Text style={{ fontFamily: F.body, fontSize: 17, lineHeight: 25, color: '#D6D6D6' }}>
          {web && cam.blocked
            ? 'The camera is off for Kharcha. Allow it when asked, or turn it on in your phone\u2019s Settings under Safari, Camera. You can also type the code.'
            : 'Kharcha needs the camera to read your friend\u2019s code. It\u2019s only on while this screen is open, and nothing is recorded.'}
        </Text>
        <PillButton
          title={web && cam.blocked ? 'Try again' : cam.blocked ? 'Open settings' : 'Allow camera'}
          variant="sunflower"
          border={false}
          onPress={() => (cam.blocked && !web ? Linking.openSettings() : cam.request())}
        />
        <Pressable onPress={() => router.replace('/trip/join')} accessibilityRole="link" style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: F.semibold, fontSize: 15, color: C.white, textDecorationLine: 'underline' }}>Not now, I’ll type the code</Text>
        </Pressable>
      </Screen>
    );
  }

  // (b) viewfinder
  const fx = (width - FRAME) / 2;
  const fy = Math.min(214 + ins.top, height * 0.28);
  const dim = 'rgba(0,0,0,0.6)';
  return (
    <View style={{ flex: 1, backgroundColor: '#1F1D1B' }}>
      <StatusBar style="light" />
      <Scanner active={!found} torch={torch} onScan={onScan} onTorchAvailable={setHasTorch} />
      {/* dim everything outside the frame */}
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: fy, backgroundColor: dim }} />
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: fy + FRAME, bottom: 0, backgroundColor: dim }} />
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, width: fx, top: fy, height: FRAME, backgroundColor: dim }} />
      <View pointerEvents="none" style={{ position: 'absolute', right: 0, width: fx, top: fy, height: FRAME, backgroundColor: dim }} />
      <View pointerEvents="none" style={{ position: 'absolute', left: fx, top: fy, width: FRAME, height: FRAME }}>
        <Corner pos="tl" />
        <Corner pos="tr" />
        <Corner pos="bl" />
        <Corner pos="br" />
        {!found && <ScanLine />}
      </View>

      <View style={{ position: 'absolute', left: 20, right: 20, top: ins.top + 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <CircleButton icon="close" label="Close scanner" onPress={() => goBack()} bg="rgba(255,255,255,0.16)" color={C.white} border={false} />
        <Text style={{ fontFamily: F.bold, fontSize: 16, color: C.white }}>Scan trip QR</Text>
        {hasTorch ? <Pressable
          onPress={() => setTorch(!torch)}
          accessibilityRole="button"
          accessibilityLabel="Flashlight"
          aria-selected={torch}
          style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: torch ? C.sunflower : 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' }}
        >
          <Icon name="torch" size={20} color={torch ? C.ink : C.white} stroke={2.2} />
        </Pressable> : <View style={{ width: 48 }} />}
      </View>

      <View style={{ position: 'absolute', left: 24, right: 24, top: fy + FRAME + 26, alignItems: 'center', gap: 8 }}>
        <Text style={{ fontFamily: F.semibold, fontSize: 16, color: C.white, textAlign: 'center' }}>Point at the QR on your friend’s phone</Text>
        {!!msg && (
          <Text accessibilityLiveRegion="polite" style={{ fontFamily: F.bold, fontSize: 14, color: C.sunflower, textAlign: 'center' }}>
            {msg}
          </Text>
        )}
      </View>

      <View style={{ position: 'absolute', alignSelf: 'center', width: '100%', maxWidth: COLUMN_W, paddingHorizontal: 20, bottom: ins.bottom + 24 }}>
        <PillButton title="Enter code instead" icon="keyboard" variant="white" height={56} border={false} onPress={() => router.replace('/trip/join')} textStyle={{ fontSize: 16 }} />
      </View>

      {/* (c) trip found */}
      {found && (
        <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}>
          <Enter kind="fade" style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' }}>
            <Pressable style={{ flex: 1 }} onPress={() => setFound(null)} accessibilityLabel="Scan a different code" />
          </Enter>
          <Enter
            kind="sheet"
            aria-modal
            style={{ ...column, paddingTop: 22, paddingHorizontal: 20, paddingBottom: ins.bottom + 24, borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: C.white, borderTopWidth: 2, borderColor: C.ink, gap: 14 }}
          >
            <View style={{ alignSelf: 'flex-start', height: 30, paddingHorizontal: 12, borderRadius: 15, backgroundColor: C.mint, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Icon name="check" size={14} stroke={3} />
              <Text style={{ fontFamily: F.extrabold, fontSize: 13, color: C.ink }}>Trip found</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <TripPreviewText b={found} />
              <Faces b={found} />
            </View>
            <PillButton
              title={mine ? 'Open trip' : 'Join this trip'}
              border={false}
              onPress={() => {
                if (mine) {
                  setActive(found.trip.id);
                  return router.replace('/trip');
                }
                setPending(found);
                router.replace('/trip/name');
              }}
            />
            <Pressable onPress={() => setFound(null)} accessibilityRole="button" style={{ height: 48, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontFamily: F.bold, fontSize: 15, color: C.ink, textDecorationLine: 'underline' }}>Scan a different code</Text>
            </Pressable>
          </Enter>
        </View>
      )}
    </View>
  );
}
