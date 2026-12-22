import React from 'react';
import type { StyleProp, ViewProps, ViewStyle } from 'react-native';
import Animated, { cubicBezier, Easing, FadeIn, FadeInDown, SlideInDown, useReducedMotion, ZoomIn } from 'react-native-reanimated';

/** Leaves quickly, lands softly. Every movement in the app uses this curve; the web copy is in public/index.html. */
const OUT = Easing.bezier(0.2, 0.8, 0.2, 1);
const CURVE = cubicBezier(0.2, 0.8, 0.2, 1);
const LOOK = ['transform', 'opacity', 'backgroundColor'] as const;
const SIZE = [...LOOK, 'width', 'height'] as const;

export interface SmoothProps extends ViewProps {
  ms?: number;
  /** also glide `width` and `height`; only for small things with nothing around them to push */
  size?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * A View that glides to its new look when `transform`, `opacity` or its colour changes.
 * Android animates it off the JavaScript thread, so it stays smooth while the app is busy.
 */
export function Smooth({ ms = 220, size, style, ...rest }: SmoothProps) {
  const reduce = useReducedMotion();
  return <Animated.View {...rest} style={[style, { transitionProperty: [...(size ? SIZE : LOOK)], transitionDuration: reduce ? 0 : ms, transitionTimingFunction: CURVE }]} />;
}

const ENTER = {
  fade: FadeIn.duration(200),
  rise: FadeInDown.duration(360).easing(OUT),
  pop: ZoomIn.springify().damping(16).stiffness(260).mass(0.7),
  sheet: SlideInDown.duration(320).easing(OUT),
};
export type EnterKind = keyof typeof ENTER;

/** A View that animates in when it appears. */
export function Enter({ kind = 'rise', ...rest }: ViewProps & { kind?: EnterKind }) {
  return <Animated.View {...rest} entering={ENTER[kind]} />;
}
