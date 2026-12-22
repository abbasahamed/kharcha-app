import { BricolageGrotesque_700Bold } from '@expo-google-fonts/bricolage-grotesque/700Bold';
import { BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque/800ExtraBold';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { Inter_800ExtraBold } from '@expo-google-fonts/inter/800ExtraBold';
import { JetBrainsMono_800ExtraBold } from '@expo-google-fonts/jetbrains-mono/800ExtraBold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { startAccounts } from '../account/sync';
import { GestureRoot } from '../components/GestureRoot';
import { MergeSheet } from '../components/MergeSheet';
import { seedDemoIfRequested } from '../demo';
import { startReminders } from '../lib/reminders';
import { hideBootSplash } from '../lib/pageColor';
import { useApp } from '../store';

SplashScreen.preventAutoHideAsync().catch(() => {});
seedDemoIfRequested();

export default function RootLayout() {
  const [loaded] = useFonts({
    BricolageGrotesque_700Bold,
    BricolageGrotesque_800ExtraBold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
    JetBrainsMono_800ExtraBold,
  });
  const refreshDay = useApp((s) => s.refreshDay);

  useEffect(() => {
    if (!loaded) return;
    SplashScreen.hideAsync().catch(() => {});
    hideBootSplash();
  }, [loaded]);
  useEffect(startAccounts, []);
  useEffect(startReminders, []);
  useEffect(() => {
    refreshDay();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && refreshDay());
    return () => sub.remove();
  }, [refreshDay]);

  if (!loaded) return null;
  return (
    <GestureRoot style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
          <Stack.Screen name="add" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="bill" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="income" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="story" options={{ animation: 'fade' }} />
        </Stack>
        <MergeSheet />
      </SafeAreaProvider>
    </GestureRoot>
  );
}
