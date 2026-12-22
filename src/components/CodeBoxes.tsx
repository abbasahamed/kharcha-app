import React, { useRef, useState } from 'react';
import { Pressable, type TextInputProps, View } from 'react-native';
import { C, F } from '../theme';
import { Text, TextInput } from './Text';

/** Six boxes over one real field, so paste, autofill and screen readers treat the code as one value. */
export function CodeBoxes({
  value,
  onChange,
  length = 6,
  state,
  label,
  height = 68,
  gap = 8,
  ring = 3,
  thick,
  split,
  input,
}: {
  value: string;
  onChange: (t: string) => void;
  length?: number;
  state?: 'ok' | 'bad';
  label: string;
  height?: number;
  gap?: number;
  ring?: number;
  /** heavier outline on the active and answered boxes */
  thick?: boolean;
  /** extra space halfway */
  split?: boolean;
  input?: TextInputProps;
}) {
  const ref = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(false);
  const active = focused ? Math.min(value.length, length - 1) : -1;
  return (
    <Pressable onPress={() => ref.current?.focus()} accessible={false} style={{ height }}>
      <View aria-hidden style={{ flexDirection: 'row', gap, justifyContent: 'center' }}>
        {Array.from({ length }, (_, i) => (
          <View
            key={i}
            style={{
              flex: 1,
              height,
              borderRadius: 16,
              backgroundColor: C.white,
              borderWidth: thick && (state || i === active) ? 3 : 2,
              borderColor: C.ink,
              marginLeft: split && i === length / 2 ? 8 : 0,
              boxShadow:
                state === 'ok' ? `0px 0px 0px ${ring}px ${C.mint}` : state === 'bad' ? `0px 0px 0px ${ring}px ${C.tomato}` : i === active ? `4px 4px 0px ${C.ink}` : undefined,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text allowFontScaling={false} style={{ fontFamily: F.mono, fontSize: 30, color: C.ink }}>
              {value[i] ?? ''}
            </Text>
          </View>
        ))}
      </View>
      <TextInput
        ref={ref}
        value={value}
        onChangeText={onChange}
        autoCorrect={false}
        accessibilityLabel={label}
        caretHidden
        selectionColor="transparent"
        {...input}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, opacity: 0.01, color: 'transparent', fontSize: 16 }}
      />
    </Pressable>
  );
}
