import { Alert, Platform } from 'react-native';

/** One-button message. React Native's Alert does nothing in a browser. */
export function notify(title: string, message: string) {
  if (Platform.OS === 'web') window.alert(`${title}\n\n${message}`);
  else Alert.alert(title, message);
}
