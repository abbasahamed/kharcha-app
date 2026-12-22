import { router } from 'expo-router';
import React, { useRef, useState } from 'react';
import { logIn, withGoogle } from '../account/auth';
import { AccountScreen, AltButton, AskLine, Card, EmailField, leaveTo, LinkText, MainButton, Or, PasswordField, ProblemNote, useProblem } from '../components/Account';
import type { Eyes } from '../components/Peek';
import { TextInput } from '../components/Text';
import { C } from '../theme';

export default function LogIn() {
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [eyes, setEyes] = useState<Eyes>('open');
  const [busy, setBusy] = useState<'email' | 'google'>();
  const problem = useProblem();
  const pwRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const go = async (how: 'email' | 'google') => {
    if (busy) return;
    setBusy(how);
    const r = await (how === 'email' ? logIn(email, pw) : withGoogle());
    setBusy(undefined);
    if ('error' in r) problem.show(r.error);
    else if ('to' in r) leaveTo(r.to);
  };

  return (
    <AccountScreen
      bg={C.lilac}
      title={['Oh, it’s', 'you!']}
      sub="Log in and pick up where you left off."
      eyes={eyes}
      bottom={<AskLine ask="New here?" title="Sign up" onPress={() => router.replace('/sign-up')} />}
    >
      <Card problem={problem}>
        <EmailField value={email} onChange={(t) => (problem.clear(), setEmail(t))} returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => pwRef.current?.focus()} />
        <PasswordField
          ref={pwRef}
          value={pw}
          onChange={(t) => (problem.clear(), setPw(t))}
          onEyes={setEyes}
          side={<LinkText title="Forgot?" size={14} onPress={() => router.push('/forgot')} />}
          returnKeyType="go"
          onSubmitEditing={() => go('email')}
        />
      </Card>
      <ProblemNote problem={problem} />
      <MainButton title="Log in" busy={busy === 'email'} onPress={() => go('email')} />
      <Or />
      <AltButton title="Continue with Google" busy={busy === 'google'} onPress={() => go('google')} />
    </AccountScreen>
  );
}
