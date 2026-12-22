import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, View } from 'react-native';
import { finishGoogle } from '../account/auth';
import { AccountScreen, leaveTo, MainButton } from '../components/Account';
import { C } from '../theme';

let handled: string | undefined;

/** Where Google sends the browser back to. In the app, the log in screen finishes this itself. */
export default function AuthReturn() {
  const { code } = useLocalSearchParams<{ code?: string }>();
  const [error, setError] = useState<string>();
  useEffect(() => {
    if (Platform.OS !== 'web') return router.replace('/');
    if (!code) return router.replace('/log-in');
    if (handled === code) return; // the code works once
    handled = code;
    finishGoogle(code).then((r) => {
      if ('error' in r) setError(r.error);
      else if ('to' in r) leaveTo(r.to);
      else router.replace('/log-in');
    });
  }, [code]);
  if (error)
    return (
      <AccountScreen bg={C.lilac} title={['That didn’t', 'work.']} size={44} sub={error} onBack={() => router.replace('/log-in')}>
        <MainButton title="Back to log in" onPress={() => router.replace('/log-in')} />
      </AccountScreen>
    );
  return (
    <View style={{ flex: 1, backgroundColor: C.lilac, alignItems: 'center', justifyContent: 'center' }}>
      <ActivityIndicator size="large" color={C.ink} accessibilityLabel="Logging in" />
    </View>
  );
}
