import { router } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';
import { logOut } from '../account/auth';
import { accountsReady } from '../account/client';
import { useAccount } from '../account/store';
import { C, F } from '../theme';
import { ProblemNote, useProblem } from './Account';
import { Text } from './Text';
import { PillButton } from './ui';

const when = (iso?: string) => {
  if (!iso) return 'Backing up…';
  const d = new Date(iso);
  const today = d.toDateString() === new Date().toDateString();
  return `Last backed up ${today ? `at ${d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}` : `on ${d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`}.`;
};

/** Backup and log out, on the Profile screen. */
export function AccountPanel() {
  const account = useAccount((s) => s.account);
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const problem = useProblem();
  const head = { fontFamily: F.bold, fontSize: 16, color: C.ink } as const;
  const note = { fontFamily: F.body, fontSize: 14, lineHeight: 20, color: C.muted } as const;
  const small = { fontSize: 16 } as const;
  if (!accountsReady) return null;

  if (!account || account.isAnonymous)
    return (
      <View style={{ gap: 10 }}>
        <Text style={note}>Your kharcha is only on this phone. With an account, a lost phone doesn’t lose it.</Text>
        <PillButton
          title="Back up my kharcha"
          iconRight="arrow"
          height={56}
          onPress={() => router.push('/sign-up')}
        />
      </View>
    );

  const leave = async () => {
    if (busy) return;
    setBusy(true);
    const bad = await logOut();
    setBusy(false);
    if (bad) problem.show(bad);
    else setSure(false);
  };
  if (sure)
    return (
      <View style={{ gap: 10 }}>
        <Text style={head}>Log out?</Text>
        <Text style={note}>Everything stays on this phone, so anyone using it can still see it. New expenses won’t be backed up until you log in again.</Text>
        <ProblemNote problem={problem} />
        <PillButton title="Log out" height={56} busy={busy} onPress={leave} />
        <PillButton title="Stay logged in" variant="white" height={56} textStyle={small} onPress={() => (problem.clear(), setSure(false))} />
      </View>
    );
  return (
    <View style={{ gap: 10 }}>
      <View>
        <Text style={head} numberOfLines={1}>{account.email ?? 'Your account'}</Text>
        <Text style={note}>{when(account.lastSyncedAt)} Shared trips are kept with your account too.</Text>
      </View>
      <PillButton title="Log out" variant="white" height={56} textStyle={small} onPress={() => setSure(true)} />
    </View>
  );
}
