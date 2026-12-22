import { useEffect } from 'react';
import { BackHandler, Platform } from 'react-native';

/** While `active`, Android's back button runs `onBack` instead of leaving the screen. */
export function useBackButton(active: boolean, onBack: () => void) {
  useEffect(() => {
    if (!active || Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => sub.remove();
  }, [active, onBack]);
}
