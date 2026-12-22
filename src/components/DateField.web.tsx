import React from 'react';
import { View } from 'react-native';
import type { DateFieldProps } from './DateField';

/** The visible field is ours; an invisible date input on top opens the iPhone's own date picker. */
export function DateField({ value, min, max, onChange, onOpen, label, style, children }: DateFieldProps) {
  return (
    <View style={style}>
      {children}
      <input
        type="date"
        aria-label={label}
        value={value ?? ''}
        min={min}
        max={max}
        onChange={(e) => {
          const v = e.target.value;
          if (v && (!min || v >= min) && (!max || v <= max)) onChange(v);
        }}
        onClick={(e) => {
          onOpen?.();
          try {
            e.currentTarget.showPicker();
          } catch {
            // older iPhones open it by themselves
          }
        }}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', margin: 0, padding: 0, border: 0, opacity: 0, fontSize: 16, cursor: 'pointer' }}
      />
    </View>
  );
}
