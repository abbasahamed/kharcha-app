import { router } from 'expo-router';

/** Back, or home when there is nothing behind this screen (a browser reload or an opened link). */
export function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}
