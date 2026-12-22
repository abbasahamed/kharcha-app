import React from 'react';
import { Platform, View } from 'react-native';
import { C, F } from '../theme';
import { Text } from './Text';

/** True in Safari and other iPhone browsers, false once opened from the Home Screen. */
export function needsInstall(): boolean {
  if (Platform.OS !== 'web') return false;
  const nav = navigator as Navigator & { standalone?: boolean };
  const apple = /iPhone|iPad|iPod/.test(nav.userAgent) || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1);
  return apple && !nav.standalone && !window.matchMedia('(display-mode: standalone)').matches;
}

const STEPS = ['Tap the Share button in your browser.', 'Choose Add to Home Screen, then Add.', 'Open Kharcha from your Home Screen.'];

export function InstallSteps() {
  return (
    <View style={{ gap: 10 }}>
      {STEPS.map((t, i) => (
        <View key={t} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 32, height: 32, borderRadius: 16, borderWidth: 2, borderColor: C.ink, backgroundColor: C.sunflower, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: F.extrabold, fontSize: 15, color: C.ink }}>{i + 1}</Text>
          </View>
          <Text style={{ flex: 1, fontFamily: F.semibold, fontSize: 15, lineHeight: 20, color: C.ink }}>{t}</Text>
        </View>
      ))}
    </View>
  );
}
