import React from 'react';
import { StyleSheet, Text as RNText, TextInput as RNTextInput, type TextInputProps, type TextProps } from 'react-native';

/**
 * Text follows the phone's font size, up to a point: small text may grow 30%, headlines
 * (already large) barely, so fixed-height pills and cards never clip their labels.
 */
const cap = (style: TextProps['style']) => ((StyleSheet.flatten(style)?.fontSize ?? 14) >= 30 ? 1.05 : 1.3);

export function Text(props: TextProps) {
  return <RNText maxFontSizeMultiplier={cap(props.style)} {...props} />;
}

export function TextInput(props: TextInputProps & { ref?: React.Ref<React.ComponentRef<typeof RNTextInput>> }) {
  return <RNTextInput maxFontSizeMultiplier={1.3} {...props} style={[{ paddingVertical: 0, textAlignVertical: 'center', includeFontPadding: false }, props.style]} />;
}
