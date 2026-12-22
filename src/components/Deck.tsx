import React, { useEffect } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { Easing, type SharedValue, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { C } from '../theme';

export const CARD_H = 196;
export const SLOT_H = 214;
/** Let go past this many points, or flick faster than this many points a second, and the card changes. */
export const SWIPE = 60;
export const FLICK = 450;
const SETTLE = { duration: 380, easing: Easing.bezier(0.2, 0.8, 0.2, 1) };

export interface DeckItem {
  name: string;
  bg: string;
  style: StyleProp<ViewStyle>;
  body: React.ReactNode;
}
export interface DeckProps {
  card: number;
  onStep: (by: 1 | -1) => void;
  items: DeckItem[];
}

export const cardBox = {
  position: 'absolute',
  left: 0,
  right: 0,
  top: 0,
  height: CARD_H,
  borderRadius: 28,
  borderWidth: 2,
  borderColor: C.ink,
  overflow: 'hidden',
  transformOrigin: '50% 100%',
} as const;

/** One card in the stack. Position 0 is the front; only its coloured edge shows further back. */
function Card({ index, card, count, dx, held, item }: { index: number; card: number; count: number; dx: SharedValue<number>; /** the card under the finger; it keeps the drag offset while it glides back */ held: SharedValue<number>; item: DeckItem }) {
  const reduce = useReducedMotion();
  const pos = (index - card + count) % count;
  const front = pos === 0;
  const p = useSharedValue(pos);
  const shown = useSharedValue(front ? 1 : 0);

  useEffect(() => {
    p.set(reduce ? pos : withTiming(pos, SETTLE));
    shown.set(reduce ? (front ? 1 : 0) : withTiming(front ? 1 : 0, { duration: 200 }));
  }, [pos, front, reduce, p, shown]);

  const pose = useAnimatedStyle(() => {
    const x = held.get() === index ? dx.get() : 0;
    return { transform: [{ translateX: x }, { translateY: 9 * p.get() }, { rotate: `${x / 28}deg` }, { scale: 1 - 0.045 * p.get() }] };
  });
  const fade = useAnimatedStyle(() => ({ opacity: shown.get() }));

  return (
    <Animated.View
      accessibilityLabel={`${item.name}, ${index + 1} of ${count}`}
      aria-hidden={!front}
      pointerEvents={front ? 'auto' : 'none'}
      style={[cardBox, { backgroundColor: item.bg, zIndex: count - pos }, pose]}
    >
      <Animated.View style={[{ flex: 1 }, item.style, fade]}>{item.body}</Animated.View>
    </Animated.View>
  );
}

/** A looping stack of cards to swipe through. The browser version is Deck.web.tsx. */
export function Deck({ card, onStep, items }: DeckProps) {
  const reduce = useReducedMotion();
  const dx = useSharedValue(0);
  const held = useSharedValue(0);

  // Activating after 8px sideways cancels the touch on whatever was pressed, so a drag never also taps.
  // Vertical movement fails the gesture and leaves the page free to scroll.
  const pan = usePanGesture({
    activeOffsetX: [-8, 8],
    failOffsetY: [-12, 12],
    onActivate: () => {
      'worklet';
      held.set(card);
    },
    onUpdate: (e) => {
      'worklet';
      dx.set(e.translationX);
    },
    onDeactivate: (e) => {
      'worklet';
      const x = e.translationX;
      const v = e.velocityX;
      const flick = Math.abs(v) > FLICK && v * x > 0;
      // Changing your mind and flicking back cancels it.
      if (flick || (Math.abs(x) > SWIPE && !(Math.abs(v) > FLICK))) scheduleOnRN(onStep, x < 0 ? 1 : -1);
      // Carries on at the finger's speed instead of stopping dead.
      dx.set(reduce ? 0 : withSpring(0, { velocity: v, damping: 26, stiffness: 210, mass: 0.9 }));
    },
    onFinalize: (_e) => {
      'worklet';
      if (reduce) dx.set(0);
    },
  });

  return (
    <GestureDetector gesture={pan}>
      <View style={{ height: SLOT_H }} collapsable={false}>
        {items.map((it, i) => (
          <Card key={it.name} index={i} card={card} count={items.length} dx={dx} held={held} item={it} />
        ))}
      </View>
    </GestureDetector>
  );
}
