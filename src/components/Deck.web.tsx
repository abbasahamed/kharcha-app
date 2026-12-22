import React, { useLayoutEffect, useRef } from 'react';
import { View } from 'react-native';
import { C } from '../theme';
import type { DeckProps } from './Deck';
import { Smooth } from './Smooth';

const CARD_H = 196;
const SLOT_H = 214;
const SWIPE = 60;
/** points per millisecond */
const FLICK = 0.45;

const cardBox = { position: 'absolute', left: 0, right: 0, top: 0, height: CARD_H, borderRadius: 28, borderWidth: 2, borderColor: C.ink, overflow: 'hidden', transformOrigin: '50% 100%' } as const;
const pose = (pos: number, x = 0) => `translateX(${x}px) translateY(${9 * pos}px) rotate(${x / 28}deg) scale(${1 - 0.045 * pos})`;
type Box = React.ComponentRef<typeof View>;
const dom = (v: Box | null) => v as unknown as HTMLElement | null;

/** Browser version of Deck.tsx: the finger moves the card directly, and the browser glides it home. */
export function Deck({ card, onStep, items }: DeckProps) {
  const n = items.length;
  const slot = useRef<Box>(null);
  const cards = useRef<(Box | null)[]>([]);
  const now = useRef({ card, onStep });

  useLayoutEffect(() => {
    now.current = { card, onStep };
    cards.current.forEach((v, i) => {
      const el = dom(v);
      if (el) el.style.transform = pose((i - card + n) % n);
    });
  }, [card, onStep, n]);

  useLayoutEffect(() => {
    const el = dom(slot.current);
    if (!el) return;
    let id: number | undefined;
    let x0 = 0;
    let y0 = 0;
    let dragging = false;
    let dropClick = false;
    let x = 0;
    let frame = 0;
    /** the last few places of the finger, for its speed */
    let trail: { x: number; t: number }[] = [];
    const front = () => dom(cards.current[now.current.card]);
    const draw = () => {
      frame = 0;
      const f = front();
      if (dragging && f) f.style.transform = pose(0, x);
    };
    const down = (e: PointerEvent) => {
      if (id !== undefined || (e.pointerType === 'mouse' && e.button !== 0)) return;
      id = e.pointerId;
      x0 = e.clientX;
      y0 = e.clientY;
      dropClick = false;
      trail = [{ x: 0, t: e.timeStamp }];
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      x = e.clientX - x0;
      if (!dragging) {
        if (Math.abs(e.clientY - y0) > 12) return void (id = undefined);
        if (Math.abs(x) < 8) return;
        dragging = true;
        el.setPointerCapture(e.pointerId);
        const f = front();
        if (f) f.style.transitionDuration = '0ms';
      }
      trail = [...trail.slice(-5), { x, t: e.timeStamp }];
      if (!frame) frame = requestAnimationFrame(draw);
    };
    const end = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      id = undefined;
      if (!dragging) return;
      dragging = false;
      dropClick = true;
      setTimeout(() => (dropClick = false), 60);
      cancelAnimationFrame(frame);
      frame = 0;
      const f = front();
      if (f) {
        f.style.transitionDuration = '380ms';
        f.style.transform = pose(0);
      }
      if (e.type === 'pointercancel') return;
      const recent = trail.filter((p) => e.timeStamp - p.t < 100);
      const a = recent[0];
      const v = a && e.timeStamp > a.t ? (x - a.x) / (e.timeStamp - a.t) : 0;
      const fast = Math.abs(v) > FLICK;
      if (fast ? v * x > 0 : Math.abs(x) > SWIPE) now.current.onStep(x < 0 ? 1 : -1);
    };
    // A drag that ends on a button must not also press it.
    const click = (e: MouseEvent) => {
      if (!dropClick) return;
      dropClick = false;
      e.stopPropagation();
      e.preventDefault();
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('click', click, true);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', end);
      el.removeEventListener('pointercancel', end);
      el.removeEventListener('click', click, true);
    };
  }, []);

  return (
    <View ref={slot} style={{ height: SLOT_H, touchAction: 'pan-y' } as object}>
      {items.map((it, i) => {
        const pos = (i - card + n) % n;
        return (
          <View
            key={it.name}
            ref={(v) => {
              cards.current[i] = v;
            }}
            {...{ dataSet: { card: '' } }}
            accessibilityLabel={`${it.name}, ${i + 1} of ${n}`}
            aria-hidden={pos !== 0}
            pointerEvents={pos === 0 ? 'auto' : 'none'}
            style={[cardBox, { backgroundColor: it.bg, zIndex: n - pos }]}
          >
            <Smooth ms={200} style={[{ flex: 1 }, it.style, { opacity: pos === 0 ? 1 : 0 }]}>
              {it.body}
            </Smooth>
          </View>
        );
      })}
    </View>
  );
}
