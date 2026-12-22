import React from 'react';
import { KeyboardAvoidingView, Platform, View, type StyleProp, type ViewStyle } from 'react-native';
import { goBack } from '../lib/goBack';
import { C, display, F } from '../theme';
import { Screen } from './Screen';
import { Text, TextInput } from './Text';
import { CircleButton, s } from './ui';

/** A coloured screen with a back button, a headline and the main action pinned at the bottom. */
export function FormScreen({ bg, title, sub, corner, footer, light, children }: { bg: string; title: string; sub?: string; corner?: React.ReactNode; footer?: React.ReactNode; light?: boolean; children: React.ReactNode }) {
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="height" enabled={Platform.OS === 'android'}>
      <Screen bg={bg} light={light} scroll gap={16} footer={footer}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <CircleButton icon="back" label="Back" onPress={goBack} />
          {corner}
        </View>
        <View style={{ gap: 6 }}>
          <Text style={display(42)} accessibilityRole="header">
            {title}
          </Text>
          {!!sub && <Text style={{ fontFamily: F.medium, fontSize: 15, lineHeight: 21, color: C.ink }}>{sub}</Text>}
        </View>
        {children}
      </Screen>
    </KeyboardAvoidingView>
  );
}

export function Field({ label, children, style }: { label: string; children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ gap: 6 }, style]}>
      <Text style={s.label}>{label}</Text>
      {children}
    </View>
  );
}

/** ₹ amount, typed with the phone's number keys. */
export function AmountInput({ value, onChange, label, placeholder = '0', big }: { value: string; onChange: (t: string) => void; label: string; placeholder?: string; big?: boolean }) {
  return (
    <View style={[s.input, { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.white }, big && { height: 64, borderRadius: 20 }]}>
      <Text style={{ fontFamily: F.display, fontSize: big ? 28 : 18, color: C.ink }}>₹</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        keyboardType="decimal-pad"
        placeholder={placeholder}
        placeholderTextColor={C.muted}
        accessibilityLabel={label}
        maxLength={11}
        style={{ flex: 1, minWidth: 0, height: '100%', padding: 0, fontFamily: F.display, fontSize: big ? 30 : 18, color: C.ink }}
      />
    </View>
  );
}

export function NoteInput(props: React.ComponentProps<typeof TextInput>) {
  return <TextInput placeholderTextColor={C.muted} maxLength={40} {...props} style={[s.input, { backgroundColor: C.white }]} />;
}

export function Empty({ title, sub, bg = C.white }: { title: string; sub: string; bg?: string }) {
  return (
    <View style={{ padding: 16, borderRadius: 20, backgroundColor: bg, borderWidth: 2, borderColor: C.ink }}>
      <Text style={{ fontFamily: F.bold, fontSize: 16, color: C.ink }}>{title}</Text>
      <Text style={{ fontFamily: F.body, fontSize: 14, lineHeight: 20, color: C.muted, marginTop: 2 }}>{sub}</Text>
    </View>
  );
}
