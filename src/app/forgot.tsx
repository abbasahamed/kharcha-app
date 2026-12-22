import { router } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';
import { sendReset } from '../account/auth';
import { AccountScreen, AskLine, Card, EmailField, LinkText, MainButton, ProblemNote, useProblem } from '../components/Account';
import { Text } from '../components/Text';
import { C, F } from '../theme';

export default function Forgot() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const problem = useProblem();
  const toLogin = () => (router.canGoBack() ? router.back() : router.replace('/log-in'));
  const remembered = <AskLine ask="Remembered it?" title="Log in" onPress={toLogin} />;

  const send = async () => {
    if (busy) return;
    setBusy(true);
    const bad = await sendReset(email);
    setBusy(false);
    if (bad) problem.show(bad);
    else setSent(true);
  };

  if (sent)
    return (
      <AccountScreen bg={C.apricot} title={['Link on', 'its way.']} size={44} sub="Valid for 30 minutes." onBack={toLogin} bottom={remembered}>
        <Card>
          <Text accessibilityLiveRegion="polite" style={{ fontFamily: F.medium, fontSize: 16, lineHeight: 23, color: C.ink }}>
            If <Text style={{ fontFamily: F.bold }}>{email.trim()}</Text> has a Kharcha account, the link will arrive in a minute. Check spam too.
          </Text>
        </Card>
        <View style={{ alignItems: 'center' }}>
          <LinkText title="Use a different email" onPress={() => setSent(false)} />
        </View>
      </AccountScreen>
    );
  return (
    <AccountScreen bg={C.apricot} title={['Forgot it?', 'Happens.']} size={44} sub="We’ll email you a link to set a new one." onBack={toLogin} bottom={remembered}>
      <Card problem={problem}>
        <EmailField value={email} onChange={(t) => (problem.clear(), setEmail(t))} returnKeyType="send" onSubmitEditing={send} />
      </Card>
      <ProblemNote problem={problem} />
      <MainButton title="Send reset link" busy={busy} onPress={send} />
    </AccountScreen>
  );
}
