import { router } from 'expo-router';
import React, { useRef, useState } from 'react';
import { startSignUp, withGoogle } from '../account/auth';
import { useAccount } from '../account/store';
import { AccountScreen, AltButton, AskLine, Card, EmailField, leaveTo, MainButton, Or, PasswordField, ProblemNote, StrengthMeter, useProblem } from '../components/Account';
import { Squish } from '../components/Motion';
import type { Eyes } from '../components/Peek';
import { Text, TextInput } from '../components/Text';
import { goBack } from '../lib/goBack';
import { useApp } from '../store';
import { C, F } from '../theme';

export default function SignUp() {
  const [email, setEmail] = useState(() => useAccount.getState().pending?.email ?? '');
  const [pw, setPw] = useState('');
  const [eyes, setEyes] = useState<Eyes>('open');
  const [busy, setBusy] = useState<'email' | 'google'>();
  const problem = useProblem();
  const pwRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const create = async () => {
    if (busy) return;
    setBusy('email');
    const bad = await startSignUp(email, pw);
    setBusy(undefined);
    if (bad) problem.show(bad);
    else router.push('/verify');
  };
  const google = async () => {
    if (busy) return;
    setBusy('google');
    const r = await withGoogle();
    setBusy(undefined);
    if ('error' in r) problem.show(r.error);
    else if ('to' in r) leaveTo(r.to);
  };

  const under = { textDecorationLine: 'underline' } as const;
  return (
    <AccountScreen
      bg={C.pink}
      title={['Keep it', 'safe.']}
      sub="Sign up so a lost phone doesn’t lose your kharcha."
      eyes={eyes}
      corner={
        <Squish
          onPress={() => (useApp.getState().onboarded ? goBack() : router.push('/setup'))}
          accessibilityRole="button"
          style={{ height: 44, paddingHorizontal: 16, borderRadius: 22, borderWidth: 2, borderColor: C.ink, backgroundColor: C.white, justifyContent: 'center' }}
        >
          <Text style={{ fontFamily: F.bold, fontSize: 14, color: C.ink }}>Skip for now</Text>
        </Squish>
      }
      bottom={<AskLine ask="Been here before?" title="Log in" onPress={() => router.replace('/log-in')} />}
    >
      <Card problem={problem}>
        <EmailField value={email} onChange={(t) => (problem.clear(), setEmail(t))} returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => pwRef.current?.focus()} />
        <PasswordField ref={pwRef} isNew value={pw} onChange={(t) => (problem.clear(), setPw(t))} onEyes={setEyes} returnKeyType="go" onSubmitEditing={create} />
        <StrengthMeter password={pw} />
      </Card>
      <ProblemNote problem={problem} />
      <MainButton title="Create account" busy={busy === 'email'} onPress={create} />
      <Or />
      <AltButton title="Continue with Google" busy={busy === 'google'} onPress={google} />
      <Text style={{ textAlign: 'center', fontFamily: F.body, fontSize: 13, lineHeight: 18, color: C.ink }}>
        By signing up you agree to our <Text style={under}>Terms</Text> and <Text style={under}>Privacy Policy</Text>.
      </Text>
    </AccountScreen>
  );
}
