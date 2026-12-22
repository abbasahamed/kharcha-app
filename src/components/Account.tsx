import { router } from 'expo-router';
import React, { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, type TextInputProps, View } from 'react-native';
import { strength } from '../account/rules';
import { goBack } from '../lib/goBack';
import { invite } from '../trips/invite';
import { C, display, F } from '../theme';
import { Shake } from './Motion';
import { type Eyes, Peek } from './Peek';
import { Screen } from './Screen';
import { Text, TextInput } from './Text';
import { CircleButton, PillButton } from './ui';

/** Shared pieces of the five account screens (Design Update 03). */

/** Leaves the account screens behind, so Back can't return to them. */
export function leaveTo(path: '/home' | '/setup') {
  if (router.canDismiss()) router.dismissAll();
  router.replace(path);
  // They came from a friend's invite, so take them to that trip, with Home behind it.
  const code = path === '/home' && invite.take();
  if (code) router.push({ pathname: '/trip/join', params: { code } });
}

export function AccountScreen({
  bg,
  title,
  size = 48,
  sub,
  eyes,
  corner,
  bottom,
  onBack = goBack,
  children,
}: {
  bg: string;
  title: [string, string];
  size?: number;
  sub: React.ReactNode;
  eyes?: Eyes;
  corner?: React.ReactNode;
  bottom?: React.ReactNode;
  onBack?: () => void;
  children?: React.ReactNode;
}) {
  const line = display(size, { letterSpacing: -2 });
  // Lines are set 0.95 apart, but each keeps a full-height box so Android doesn't clip g, y and p.
  const spare = (line.lineHeight ?? size) - (line.fontSize ?? size) * 0.95;
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="height" enabled={Platform.OS === 'android'}>
      <Screen bg={bg} padBottom={20}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <CircleButton icon="back" label="Back" onPress={onBack} />
          {corner}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <View style={{ flex: 1, gap: 8 }}>
            <View accessible accessibilityRole="header" accessibilityLabel={title.join(' ')} style={{ marginVertical: -spare / 2 }}>
              <Text style={line} numberOfLines={1}>{title[0]}</Text>
              <Text style={[line, { marginTop: -spare }]} numberOfLines={1}>{title[1]}</Text>
            </View>
            <Text style={{ fontFamily: F.medium, fontSize: 15, lineHeight: 21, color: C.ink }}>{sub}</Text>
          </View>
          <Peek eyes={eyes} />
        </View>
        {children}
        {bottom && <View style={{ marginTop: 'auto' }}>{bottom}</View>}
      </Screen>
    </KeyboardAvoidingView>
  );
}

/** An error message plus a count that makes the card shake each time. */
export function useProblem() {
  const [p, setP] = useState({ text: '', n: 0 });
  return {
    text: p.text,
    n: p.n,
    show: (text: string) => setP((x) => ({ text, n: x.n + 1 })),
    clear: () => setP((x) => (x.text ? { ...x, text: '' } : x)),
  };
}
export type Problem = ReturnType<typeof useProblem>;

export function Card({ problem, children }: { problem?: Problem; children: React.ReactNode }) {
  return (
    <Shake trigger={problem?.n ?? 0}>
      <View style={{ borderRadius: 26, backgroundColor: C.white, borderWidth: 2, borderColor: C.ink, boxShadow: `6px 6px 0px ${C.ink}`, padding: 18, gap: 14 }}>{children}</View>
    </Shake>
  );
}

export function ProblemNote({ problem }: { problem: Problem }) {
  if (!problem.text) return null;
  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="assertive"
      style={{ borderRadius: 16, backgroundColor: C.white, borderWidth: 2, borderColor: C.ink, paddingVertical: 9, paddingHorizontal: 12, flexDirection: 'row', gap: 10, alignItems: 'center' }}
    >
      <View aria-hidden style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: C.tomato, borderWidth: 2, borderColor: C.ink, alignItems: 'center', justifyContent: 'center' }}>
        <Text allowFontScaling={false} style={{ fontFamily: F.extrabold, fontSize: 14, color: C.ink }}>!</Text>
      </View>
      <Text style={{ flex: 1, fontFamily: F.semibold, fontSize: 14, lineHeight: 19, color: C.ink }}>{problem.text}</Text>
    </View>
  );
}

const label = { fontFamily: F.bold, fontSize: 14, color: C.ink } as const;
const field = {
  height: 52,
  borderRadius: 16,
  borderWidth: 2,
  borderColor: C.ink,
  backgroundColor: C.paper,
  paddingHorizontal: 14,
  fontFamily: F.semibold,
  fontSize: 16,
  color: C.ink,
} as const;

export function EmailField({ value, onChange, ...rest }: { value: string; onChange: (t: string) => void } & Omit<TextInputProps, 'value' | 'onChange'>) {
  const ref = useRef<React.ComponentRef<typeof TextInput>>(null);
  return (
    <View style={{ gap: 6 }}>
      <Text aria-hidden style={label} onPress={() => ref.current?.focus()}>Email</Text>
      <TextInput
        ref={ref}
        value={value}
        onChangeText={onChange}
        accessibilityLabel="Email"
        placeholder="you@example.com"
        placeholderTextColor="#6E665C"
        inputMode="email"
        autoComplete="email"
        textContentType="username"
        autoCapitalize="none"
        autoCorrect={false}
        spellCheck={false}
        maxLength={254}
        {...rest}
        style={[field, !value && { fontFamily: F.medium }]}
      />
    </View>
  );
}

export function PasswordField({
  value,
  onChange,
  onEyes,
  title = 'Password',
  isNew,
  side,
  ref: outer,
  ...rest
}: {
  value: string;
  onChange: (t: string) => void;
  onEyes: (e: Eyes) => void;
  title?: string;
  isNew?: boolean;
  side?: React.ReactNode;
  ref?: React.RefObject<React.ComponentRef<typeof TextInput> | null>;
} & Omit<TextInputProps, 'value' | 'onChange'>) {
  const own = useRef<React.ComponentRef<typeof TextInput>>(null);
  const ref = outer ?? own;
  const [shown, setShown] = useState(false);
  const showing = useRef(false); // onFocus runs before the new state is drawn
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text aria-hidden style={label} onPress={() => ref.current?.focus()}>{title}</Text>
        {side && <View style={{ marginVertical: -14 }}>{side}</View>}
      </View>
      <View>
        <TextInput
          ref={ref}
          value={value}
          onChangeText={onChange}
          accessibilityLabel={title}
          secureTextEntry={!shown}
          autoComplete={isNew ? 'new-password' : 'current-password'}
          textContentType={isNew ? 'newPassword' : 'password'}
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
          {...rest}
          onFocus={() => onEyes(showing.current ? 'peek' : 'shut')}
          onBlur={() => onEyes('open')}
          style={[field, { paddingRight: 74 }]}
        />
        <Pressable
          onPress={() => {
            showing.current = !shown;
            setShown(!shown);
            onEyes(shown ? 'shut' : 'peek');
            ref.current?.focus();
          }}
          accessibilityRole="button"
          accessibilityLabel={shown ? 'Hide password' : 'Show password'}
          style={{ position: 'absolute', right: 4, top: 4, height: 44, paddingHorizontal: 14, justifyContent: 'center' }}
        >
          <Text style={[label, { textDecorationLine: 'underline' }]}>{shown ? 'Hide' : 'Show'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const BAR = ['#E9E3D9', C.tomato, C.sunflower, C.mint] as const;

export function StrengthMeter({ password }: { password: string }) {
  const s = strength(password);
  return (
    <View accessibilityLiveRegion="polite" style={{ gap: 6 }}>
      <View aria-hidden style={{ flexDirection: 'row', gap: 5 }}>
        {[1, 2, 3].map((i) => (
          <View key={i} style={{ flex: 1, height: 8, borderRadius: 4, borderWidth: 1.5, borderColor: C.ink, backgroundColor: s.bars >= i ? BAR[s.bars] : BAR[0] }} />
        ))}
      </View>
      <Text style={{ fontFamily: F.semibold, fontSize: 13, color: C.ink }}>{s.text}</Text>
    </View>
  );
}

/** The ink button. Always tappable; shows a spinner and ignores taps while it works. */
export const MainButton = (p: { title: string; busy?: boolean; onPress: () => void }) => <PillButton {...p} iconRight="arrow" height={56} />;
export const AltButton = (p: { title: string; busy?: boolean; onPress: () => void }) => <PillButton {...p} variant="white" height={56} textStyle={{ fontSize: 16 }} />;

const rule = { flex: 1, height: 2, backgroundColor: C.ink } as const;
export const Or = () => (
  <View aria-hidden style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
    <View style={rule} />
    <Text style={{ fontFamily: F.bold, fontSize: 13, color: C.ink }}>or</Text>
    <View style={rule} />
  </View>
);

export function LinkText({ title, onPress, weight = 'bold', size = 15, height = 44, disabled }: { title: string; onPress: () => void; weight?: 'bold' | 'extrabold'; size?: number; height?: number; disabled?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" hitSlop={(44 - height) / 2} style={{ minHeight: height, justifyContent: 'center' }}>
      <Text style={{ fontFamily: F[weight], fontSize: size, color: C.ink, textDecorationLine: disabled ? 'none' : 'underline' }}>{title}</Text>
    </Pressable>
  );
}

export const AskLine = ({ ask, title, onPress }: { ask: string; title: string; onPress: () => void }) => (
  <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6 }}>
    <Text style={{ fontFamily: F.medium, fontSize: 15, color: C.ink }}>{ask}</Text>
    <LinkText title={title} weight="extrabold" onPress={onPress} />
  </View>
);
