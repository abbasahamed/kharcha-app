import * as Linking from 'expo-linking';
import { Platform } from 'react-native';

/**
 * When Android has closed the app in the background, a widget link reaches the restarting app as a
 * "new intent", before Expo Router listens for links, and would open Home instead. expo-linking keeps
 * that link, so prefer it on start. Clear it once used, or the next plain launch would reopen it.
 */
export function redirectSystemPath({ path, initial }: { path: string; initial: boolean }) {
  // Google's answer is read by the log in screen that opened it, so it isn't a page to show.
  if (/^kharcha:\/\/\/?auth\b/.test(path)) return initial ? '/' : '';
  if (Platform.OS !== 'android') return path;
  try {
    const latest = initial ? Linking.getLinkingURL() : null;
    Linking.clearInitialURL();
    return latest || path;
  } catch {
    return path;
  }
}
