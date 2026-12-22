import { useIsFocused } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Pressable, PressableProps, StyleProp, ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

const SOFT = Easing.bezier(0.2, 0.8, 0.2, 1);

/** Gentle vertical loop (Bittu bob / floating coins). Stops under Reduce Motion and while another screen is in front. */
export function Float({
  children,
  amp = 10,
  duration = 4000,
  delay = 0,
  rotate = 0,
  style,
}: {
  children: React.ReactNode;
  amp?: number;
  duration?: number;
  delay?: number;
  rotate?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const reduce = useReducedMotion();
  const focused = useIsFocused();
  const p = useSharedValue(0);
  useEffect(() => {
    if (reduce || !focused) return;
    p.value = withDelay(
      delay,
      withRepeat(withTiming(1, { duration: duration / 2, easing: Easing.inOut(Easing.ease) }), -1, true),
    );
    return () => cancelAnimation(p);
  }, [reduce, focused, delay, duration, p]);
  const a = useAnimatedStyle(() => ({
    transform: [{ translateY: -amp * p.value }, { rotate: `${rotate ? -rotate + 2 * rotate * p.value : 0}deg` }],
  }));
  return <Animated.View style={[style, a]}>{children}</Animated.View>;
}

export const Bob = (props: Omit<React.ComponentProps<typeof Float>, 'duration'> & { duration?: number }) => (
  <Float amp={6} duration={3200} {...props} />
);

/** Pressable that squishes to 0.96 while pressed. */
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function Squish({
  style,
  children,
  scaleTo = 0.96,
  ...rest
}: PressableProps & { style?: StyleProp<ViewStyle>; scaleTo?: number; children?: React.ReactNode }) {
  const reduce = useReducedMotion();
  const s = useSharedValue(1);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <AnimatedPressable
      {...rest}
      style={[style, a]}
      onPressIn={(e) => {
        if (!reduce) s.set(withTiming(scaleTo, { duration: 80, easing: SOFT }));
        rest.onPressIn?.(e);
      }}
      onPressOut={(e) => {
        s.set(withSpring(1, { damping: 15, stiffness: 320, mass: 0.6 }));
        rest.onPressOut?.(e);
      }}
    >
      {children}
    </AnimatedPressable>
  );
}

/** Blinks every ~4s; returns true while the eyes are shut. */
export function useBlink(enabled = true, every = 4200) {
  const reduce = useReducedMotion();
  const focused = useIsFocused();
  const [shut, setShut] = useState(false);
  useEffect(() => {
    if (!enabled || reduce || !focused) return;
    let t2: ReturnType<typeof setTimeout>;
    const t = setInterval(() => {
      setShut(true);
      t2 = setTimeout(() => setShut(false), 140);
    }, every);
    return () => {
      clearInterval(t);
      clearTimeout(t2);
    };
  }, [enabled, every, reduce, focused]);
  return shut;
}

/** Shakes its children whenever `trigger` changes to a new truthy value. */
export function Shake({ trigger, children, style }: { trigger: number; children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const reduce = useReducedMotion();
  const x = useSharedValue(0);
  useEffect(() => {
    if (!trigger || reduce) return;
    const d = 75;
    x.value = withSequence(
      withTiming(-8, { duration: d }),
      withTiming(8, { duration: d * 2 }),
      withTiming(-8, { duration: d * 2 }),
      withTiming(8, { duration: d * 2 }),
      withTiming(0, { duration: d }),
    );
  }, [trigger, reduce, x]);
  const a = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return <Animated.View style={[style, a]}>{children}</Animated.View>;
}

/** Slides up and down by `distance`, for the scanner's line. */
export function Sweep({ distance, style }: { distance: number; style?: StyleProp<ViewStyle> }) {
  const reduce = useReducedMotion();
  const y = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    y.set(withRepeat(withTiming(distance, { duration: 1300, easing: Easing.inOut(Easing.ease) }), -1, true));
    return () => cancelAnimation(y);
  }, [reduce, distance, y]);
  const a = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }] }));
  return <Animated.View style={[style, a]} />;
}
