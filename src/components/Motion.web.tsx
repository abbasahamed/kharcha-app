import { useIsFocused } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, type PressableProps, type StyleProp, View, type ViewStyle } from 'react-native';

/**
 * Browser versions of Motion.tsx. These hand the movement to the browser, which runs it on the graphics
 * chip, so it stays smooth on iPhones even while the page is busy.
 */
type Box = React.ComponentRef<typeof View>;
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const dom = (ref: React.RefObject<Box | null>) => ref.current as unknown as HTMLElement | null;

export function Float({ children, amp = 10, duration = 4000, delay = 0, rotate = 0, style }: { children: React.ReactNode; amp?: number; duration?: number; delay?: number; rotate?: number; style?: StyleProp<ViewStyle> }) {
  const focused = useIsFocused();
  const ref = useRef<Box>(null);
  const run = useRef<Animation | undefined>(undefined);
  useEffect(() => {
    if (still()) return;
    const a = dom(ref)?.animate([{ transform: `translateY(0) rotate(${-rotate}deg)` }, { transform: `translateY(${-amp}px) rotate(${rotate}deg)` }], {
      duration: duration / 2,
      delay,
      direction: 'alternate',
      iterations: Infinity,
      easing: 'ease-in-out',
      fill: 'backwards',
    });
    run.current = a;
    return () => a?.cancel();
  }, [amp, duration, delay, rotate]);
  // Pauses behind other screens to save battery, and carries on from the same spot.
  useEffect(() => {
    if (focused) run.current?.play();
    else run.current?.pause();
  }, [focused]);
  return (
    <View ref={ref} style={[style, !!rotate && { transform: [{ rotate: `${-rotate}deg` }] }]}>
      {children}
    </View>
  );
}

export const Bob = (props: Omit<React.ComponentProps<typeof Float>, 'duration'> & { duration?: number }) => <Float amp={6} duration={3200} {...props} />;

/** Pressable that squishes while pressed (`data-squish` in public/index.html). */
export function Squish({ style, children, ...rest }: PressableProps & { style?: StyleProp<ViewStyle>; children?: React.ReactNode }) {
  return (
    <Pressable {...rest} {...{ dataSet: { squish: '' } }} style={style}>
      {children}
    </Pressable>
  );
}

/** Blinks every ~4s; returns true while the eyes are shut. */
export function useBlink(enabled = true, every = 4200) {
  const focused = useIsFocused();
  const [shut, setShut] = useState(false);
  useEffect(() => {
    if (!enabled || !focused || still()) return;
    let t2: ReturnType<typeof setTimeout>;
    const t = setInterval(() => {
      setShut(true);
      t2 = setTimeout(() => setShut(false), 140);
    }, every);
    return () => {
      clearInterval(t);
      clearTimeout(t2);
      setShut(false);
    };
  }, [enabled, every, focused]);
  return shut;
}

/** Shakes its children whenever `trigger` changes to a new truthy value. */
export function Shake({ trigger, children, style }: { trigger: number; children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const ref = useRef<Box>(null);
  useEffect(() => {
    if (trigger && !still())
      dom(ref)?.animate(
        [0, -8, 8, -7, 5, 0].map((x) => ({ transform: `translateX(${x}px)`, easing: 'ease-in-out' })),
        420,
      );
  }, [trigger]);
  return (
    <View ref={ref} style={style}>
      {children}
    </View>
  );
}

/** Slides up and down by `distance`, for the scanner's line. */
export function Sweep({ distance, style }: { distance: number; style?: StyleProp<ViewStyle> }) {
  const ref = useRef<Box>(null);
  useEffect(() => {
    if (still()) return;
    const a = dom(ref)?.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${distance}px)` }], { duration: 1300, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out' });
    return () => a?.cancel();
  }, [distance]);
  return <View ref={ref} style={style} />;
}
