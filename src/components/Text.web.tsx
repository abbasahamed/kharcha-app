import React, { useLayoutEffect, useRef } from 'react';
import { StyleSheet, Text as RNText, TextInput as RNTextInput, type TextInputProps, type TextProps } from 'react-native';

/** Browsers have no adjustsFontSizeToFit: shrink one-line text until it fits its box. */
function useFit(on: boolean | undefined, base: number, min: number) {
  const ref = useRef<React.ComponentRef<typeof RNText>>(null);
  useLayoutEffect(() => {
    const el = ref.current as unknown as HTMLElement | null;
    if (!on || !el) return;
    const fit = () => {
      let size = base;
      el.style.fontSize = `${size}px`;
      for (let i = 0; i < 4 && el.scrollWidth > el.clientWidth + 1 && size > base * min; i++) {
        size = Math.max(base * min, Math.floor(((size * el.clientWidth) / el.scrollWidth) * 10) / 10);
        el.style.fontSize = `${size}px`;
      }
      // a fraction of a pixel too wide would still draw "…"
      el.style.textOverflow = el.scrollWidth <= el.clientWidth + 1 ? 'clip' : 'ellipsis';
    };
    fit();
    const box = new ResizeObserver(fit);
    if (el.parentElement) box.observe(el.parentElement);
    return () => box.disconnect();
  });
  return ref;
}

export function Text({ adjustsFontSizeToFit, minimumFontScale = 0.4, maxFontSizeMultiplier: _m, allowFontScaling: _a, ...props }: TextProps) {
  const ref = useFit(adjustsFontSizeToFit, StyleSheet.flatten(props.style)?.fontSize ?? 14, minimumFontScale);
  return <RNText ref={ref} {...props} style={[props.style, adjustsFontSizeToFit && { minWidth: 0, maxWidth: '100%' }]} />;
}

export function TextInput(props: TextInputProps & { ref?: React.Ref<React.ComponentRef<typeof RNTextInput>> }) {
  return <RNTextInput {...props} style={[{ paddingVertical: 0, minWidth: 0, outlineStyle: 'none' as 'solid' }, props.style]} />;
}
