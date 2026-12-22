import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Linking, Platform } from 'react-native';
import { saveNewPassword } from '../account/auth';
import { AccountScreen, AltButton, Card, leaveTo, MainButton, PasswordField, ProblemNote, StrengthMeter, useProblem } from '../components/Account';
import type { Eyes } from '../components/Peek';
import { Text } from '../components/Text';
import { C, F } from '../theme';

/** Email links open the website; on Android, offer to carry on in the app. */
const canOpenApp = Platform.OS === 'web' && /Android/i.test(navigator.userAgent);

export default function NewPassword() {
  const { token_hash: token } = useLocalSearchParams<{ token_hash?: string }>();
  const [pw, setPw] = useState('');
  const [eyes, setEyes] = useState<Eyes>('open');
  const [busy, setBusy] = useState(false);
  const [dead, setDead] = useState(!token);
  const problem = useProblem();
  const toLogin = () => router.replace('/log-in');

  const save = async () => {
    if (busy || !token) return;
    setBusy(true);
    const r = await saveNewPassword(token, pw);
    setBusy(false);
    if ('dead' in r) setDead(true);
    else if ('error' in r) problem.show(r.error);
    else leaveTo('to' in r ? r.to : '/home');
  };

  if (dead)
    return (
      <AccountScreen bg={C.mint} title={['Link’s', 'done.']} sub="It expired or was already used." onBack={toLogin}>
        <Card>
          <Text style={{ fontFamily: F.medium, fontSize: 16, lineHeight: 23, color: C.ink }}>Reset links work once, for 30 minutes. We can send you a new one.</Text>
        </Card>
        <MainButton title="Send a new link" onPress={() => router.replace('/forgot')} />
      </AccountScreen>
    );
  return (
    <AccountScreen bg={C.mint} title={['Fresh', 'start.']} sub="Pick a new password. This logs out your other devices." eyes={eyes} onBack={toLogin}>
      <Card problem={problem}>
        <PasswordField title="New password" isNew value={pw} onChange={(t) => (problem.clear(), setPw(t))} onEyes={setEyes} returnKeyType="go" onSubmitEditing={save} />
        <StrengthMeter password={pw} />
      </Card>
      <ProblemNote problem={problem} />
      <MainButton title="Save and log in" busy={busy} onPress={save} />
      {canOpenApp && <AltButton title="Open in the app" onPress={() => Linking.openURL(`kharcha://new-password?token_hash=${encodeURIComponent(token!)}`)} />}
    </AccountScreen>
  );
}
