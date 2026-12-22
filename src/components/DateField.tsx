import DateTimePicker from '@react-native-community/datetimepicker';
import React, { useState } from 'react';
import { Pressable, StyleProp, ViewStyle } from 'react-native';
import { fromISO, toISO } from '../lib/format';

export interface DateFieldProps {
  /** ISO dates throughout */
  value?: string;
  /** where the picker opens when there is no value yet */
  openAt?: string;
  min?: string;
  max?: string;
  onChange: (iso: string) => void;
  label: string;
  onOpen?: () => void;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/** A field that opens the phone's own date picker. */
export function DateField({ value, openAt, min, max, onChange, onOpen, label, style, children }: DateFieldProps) {
  const [open, setOpen] = useState(false);
  const start = value ?? openAt;
  return (
    <>
      <Pressable onPress={() => {
          onOpen?.();
          setOpen(true);
        }} accessibilityRole="button" accessibilityLabel={label} style={style}>
        {children}
      </Pressable>
      {open && (
        <DateTimePicker
          mode="date"
          value={start ? fromISO(start) : new Date()}
          minimumDate={min ? fromISO(min) : undefined}
          maximumDate={max ? fromISO(max) : undefined}
          onChange={(e, d) => {
            setOpen(false);
            if (e.type === 'set' && d) onChange(toISO(d));
          }}
        />
      )}
    </>
  );
}
