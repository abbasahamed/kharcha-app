import { useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleProp, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePageColor } from '../lib/pageColor';
import { column } from '../theme';

/**
 * Browsers have no screen transitions; public/index.html fades a screen in when it comes to the front.
 * They also keep waiting tabs in the page, so those are hidden from sight, taps and screen readers.
 */
const WEB_FRONT = { dataSet: { enter: '1' } };
const WEB_BEHIND = { dataSet: { behind: '' }, 'aria-hidden': true };

/** Full-bleed coloured screen with safe-area padding. */
export function Screen({
  bg,
  children,
  scroll,
  padTop = 18,
  padBottom = 24,
  padH = 20,
  gap = 16,
  light,
  contentStyle,
  overlay,
  footer,
  typing,
}: {
  bg: string;
  children: React.ReactNode;
  scroll?: boolean;
  padTop?: number;
  padBottom?: number;
  padH?: number;
  gap?: number;
  /** light status-bar icons (dark screens) */
  light?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  /** absolutely positioned layer above the content (tab bar, sheets, sticky CTA) */
  overlay?: React.ReactNode;
  /** main action pinned under the content, always on screen */
  footer?: React.ReactNode;
  /** has fields to type in: on Android, everything moves up to stay above the keyboard */
  typing?: boolean;
}) {
  const ins = useSafeAreaInsets();
  const focused = useIsFocused();
  usePageColor(bg);
  const pad = { paddingTop: ins.top + padTop, paddingBottom: footer ? 4 : ins.bottom + padBottom, paddingHorizontal: padH, gap };
  const page = (
    <View {...(Platform.OS === 'web' ? (focused ? WEB_FRONT : WEB_BEHIND) : null)} style={{ flex: 1, backgroundColor: bg }}>
      {/* only the screen in front decides, not one waiting behind it */}
      {focused && <StatusBar style={light ? 'light' : 'dark'} />}
      {/* Without `scroll` the content fills the screen, but can still be scrolled if a small phone or large text needs it. */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[column, !scroll && { flexGrow: 1 }, pad, contentStyle]}
        showsVerticalScrollIndicator={false}
        overScrollMode={scroll ? 'auto' : 'never'}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
      {/* keeps scrolled content from showing through the clock and battery icons */}
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: ins.top, backgroundColor: bg }} />
      {footer && <View style={[column, { paddingHorizontal: padH, paddingTop: 8, paddingBottom: ins.bottom + 14 }]}>{footer}</View>}
      {overlay}
    </View>
  );
  return typing && Platform.OS === 'android' ? (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: bg }} behavior="height">
      {page}
    </KeyboardAvoidingView>
  ) : (
    page
  );
}
