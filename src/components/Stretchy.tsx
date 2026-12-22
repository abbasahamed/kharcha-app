import React from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

/** A button that stretches toward a dragging finger and springs back with overshoot. The browser version is Stretchy.web.tsx. */
export function Stretchy({ label, onPress, style, children }: { label: string; onPress: () => void; style?: StyleProp<ViewStyle>; children: React.ReactNode }) {
  const reduce = useReducedMotion();
  const dx = useSharedValue(0);
  const dy = useSharedValue(0);
  const press = useSharedValue(1);
  const moved = useSharedValue(false);

  const pan = usePanGesture({
    minDistance: 0,
    onBegin: () => {
      'worklet';
      moved.value = false;
      press.value = withTiming(0.97, { duration: 90 });
    },
    onUpdate: (e) => {
      'worklet';
      const tx = e.translationX;
      const ty = e.translationY;
      if (Math.abs(tx) + Math.abs(ty) > 6) moved.value = true;
      if (reduce) return;
      dx.value = Math.max(-120, Math.min(120, tx));
      dy.value = Math.max(-80, Math.min(80, ty));
    },
    onFinalize: () => {
      'worklet';
      const spring = { damping: 7, stiffness: 180, mass: 0.7 };
      dx.value = withSpring(0, spring);
      dy.value = withSpring(0, spring);
      press.value = withSpring(1, spring);
      if (!moved.value) scheduleOnRN(onPress);
    },
  });

  const glass = useAnimatedStyle(() => {
    const ax = Math.abs(dx.value);
    const ay = Math.abs(dy.value);
    const sx = (1 + ax * 0.0022 - ay * 0.0012) * press.value;
    const sy = (1 + ay * 0.0035 - ax * 0.0012) * press.value;
    return { transform: [{ translateX: dx.value * 0.18 }, { translateY: dy.value * 0.22 }, { scaleX: sx }, { scaleY: sy }] };
  });

  return (
    <GestureDetector gesture={pan}>
      <Animated.View accessible accessibilityRole="button" accessibilityLabel={label} onAccessibilityTap={onPress} style={[style, glass]}>
        {children}
      </Animated.View>
    </GestureDetector>
  );
}
