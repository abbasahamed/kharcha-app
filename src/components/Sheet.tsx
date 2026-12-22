import React from 'react';
import { Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LEAVE, useShown } from '../lib/useShown';
import { C, display } from '../theme';
import { Smooth } from './Smooth';
import { Text } from './Text';
import { Icon } from './ui';

/** Titled bottom sheet that slides up and away. A Modal, so it also covers the tab bar. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  const ins = useSafeAreaInsets();
  // Its words stay put while it leaves, even if the screen has already moved on.
  const { mounted, shown, last } = useShown(open, { title, children });
  if (!mounted) return null;
  return (
    <Modal visible transparent animationType="none" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <View style={{ flex: 1, justifyContent: 'flex-end', overflow: 'hidden' }} pointerEvents={open ? 'auto' : 'none'}>
        <Smooth ms={LEAVE} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(20,20,20,0.45)', opacity: shown ? 1 : 0 }}>
          <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" style={{ flex: 1 }} />
        </Smooth>
        <Smooth
          ms={shown ? 320 : LEAVE}
          aria-modal
          style={{ width: '100%', maxWidth: 480, alignSelf: 'center', paddingTop: 20, paddingHorizontal: 20, paddingBottom: 24 + ins.bottom, borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: C.white, borderTopWidth: 2, borderColor: C.ink, gap: 12, transform: [{ translateY: shown ? '0%' : '100%' }] }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={display(26, { flexShrink: 1 })} accessibilityRole="header">
              {last.title}
            </Text>
            <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" style={{ width: 44, height: 44, marginRight: -8, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="close" size={22} stroke={2.4} />
            </Pressable>
          </View>
          {last.children}
        </Smooth>
      </View>
    </Modal>
  );
}
