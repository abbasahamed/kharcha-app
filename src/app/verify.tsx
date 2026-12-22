import { router } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { confirmCode, resendCode } from '../account/auth';
import { CODE_DIGITS, RESEND_SECONDS } from '../account/rules';
import { useAccount } from '../account/store';
import { AccountScreen, leaveTo, LinkText, MainButton, ProblemNote, useProblem } from '../components/Account';
import { CodeBoxes } from '../components/CodeBoxes';
import { Shake } from '../components/Motion';
import { Text } from '../components/Text';
import { C, F } from '../theme';

const secondsLeft = (sentAt = 0) => Math.max(0, Math.ceil(RESEND_SECONDS - (Date.now() - sentAt) / 1000));

export default function Verify() {
  const [email] = useState(() => useAccount.getState().pending?.email);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [ok, setOk] = useState(false);
  const [again, setAgain] = useState(false);
  const [left, setLeft] = useState(() => secondsLeft(useAccount.getState().pending?.sentAt));
  const sending = useRef(false);
  const problem = useProblem();

  // The sign up only lives in memory, so a browser reload starts it over.
  useEffect(() => {
    if (!email) router.replace('/sign-up');
  }, [email]);
  useEffect(() => {
    const t = setInterval(() => setLeft(secondsLeft(useAccount.getState().pending?.sentAt)), 500);
    return () => clearInterval(t);
  }, []);

  const change = () => (router.canGoBack() ? router.back() : router.replace('/sign-up'));

  const check = async (c: string) => {
    if (busy || ok) return;
    setBusy(true);
    const r = await confirmCode(c);
    setBusy(false);
    if ('error' in r) return problem.show(r.error);
    if (!('to' in r)) return;
    setOk(true);
    leaveTo(r.to);
  };
  const type = (t: string) => {
    if (busy || ok) return;
    const c = t.replace(/\D/g, '').slice(0, CODE_DIGITS);
    problem.clear();
    setCode(c);
    if (c.length === CODE_DIGITS && c !== code) check(c);
  };
  const resend = async () => {
    if (sending.current || busy) return;
    sending.current = true;
    const bad = await resendCode();
    sending.current = false;
    if (bad) return problem.show(bad);
    setCode('');
    problem.clear();
    setAgain(true);
    setLeft(RESEND_SECONDS);
  };

  return (
    <AccountScreen
      bg={C.sky}
      title={['Check your', 'email.']}
      size={44}
      sub={
        <>
          We sent 6 digits to <Text style={{ fontFamily: F.bold }}>{email}</Text>
        </>
      }
      onBack={change}
      bottom={
        <View style={{ gap: 6 }}>
          <MainButton title="Continue" busy={busy} onPress={() => check(code)} />
          <View style={{ alignItems: 'center' }}>
            <LinkText title="Wrong email? Change it" onPress={change} />
          </View>
        </View>
      }
    >
      <Shake trigger={problem.n}>
        <CodeBoxes
          value={code}
          onChange={type}
          length={CODE_DIGITS}
          state={ok ? 'ok' : problem.text ? 'bad' : undefined}
          label="6-digit code"
          input={{ inputMode: 'numeric', autoComplete: 'one-time-code', textContentType: 'oneTimeCode', autoFocus: true }}
        />
      </Shake>
      <ProblemNote problem={problem} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text accessibilityLiveRegion="polite" style={{ fontFamily: F.medium, fontSize: 15, color: C.ink }}>
          {again ? 'New code sent.' : 'Nothing yet? Check spam.'}
        </Text>
        <LinkText title={left ? `Resend in ${left}s` : 'Resend code'} weight="extrabold" disabled={left > 0} onPress={resend} />
      </View>
    </AccountScreen>
  );
}
