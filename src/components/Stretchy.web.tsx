import React, { useLayoutEffect, useRef } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

type Box = React.ComponentRef<typeof View>;

/** Browser version of Stretchy.tsx. `data-stretchy` in public/index.html is the springy way back. */
export function Stretchy({ label, onPress, style, children }: { label: string; onPress: () => void; style?: StyleProp<ViewStyle>; children: React.ReactNode }) {
  const ref = useRef<Box>(null);
  const moved = useRef(false);
  useLayoutEffect(() => {
    const el = ref.current as unknown as HTMLElement | null;
    if (!el) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let id: number | undefined;
    let x0 = 0;
    let y0 = 0;
    let dx = 0;
    let dy = 0;
    let frame = 0;
    const draw = () => {
      frame = 0;
      const ax = Math.abs(dx);
      const ay = Math.abs(dy);
      el.style.transform = `translate(${dx * 0.18}px, ${dy * 0.22}px) scale(${(1 + ax * 0.0022 - ay * 0.0012) * 0.97}, ${(1 + ay * 0.0035 - ax * 0.0012) * 0.97})`;
    };
    const down = (e: PointerEvent) => {
      if (id !== undefined) return;
      id = e.pointerId;
      x0 = e.clientX;
      y0 = e.clientY;
      dx = dy = 0;
      moved.current = false;
      el.setPointerCapture(e.pointerId);
      el.style.transition = 'transform 90ms ease-out';
      if (!reduce) draw();
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      const tx = e.clientX - x0;
      const ty = e.clientY - y0;
      if (Math.abs(tx) + Math.abs(ty) > 6) moved.current = true;
      if (reduce) return;
      dx = Math.max(-120, Math.min(120, tx));
      dy = Math.max(-80, Math.min(80, ty));
      if (!frame) frame = requestAnimationFrame(draw);
    };
    const end = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      id = undefined;
      cancelAnimationFrame(frame);
      frame = 0;
      el.style.transition = '';
      el.style.transform = 'none';
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', end);
      el.removeEventListener('pointercancel', end);
    };
  }, []);
  // Browsers send a click for taps, keyboards and VoiceOver alike, and also after a drag, which must not count.
  const click = {
    dataSet: { stretchy: '' },
    onClick: () => {
      if (!moved.current) onPress();
      moved.current = false;
    },
  };
  return (
    <View ref={ref} accessible accessibilityRole="button" accessibilityLabel={label} {...click} style={[style, { touchAction: 'none', cursor: 'pointer' } as object]}>
      {children}
    </View>
  );
}
