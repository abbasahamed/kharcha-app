import { useEffect, useLayoutEffect, useRef, useState } from 'react';

/** How long sheets take to slide away. */
export const LEAVE = 240;

/**
 * Keeps something on screen just long enough to animate out.
 * `mounted`: draw it. `shown`: where it should be heading. `last`: what it showed when it was open.
 * `n` goes up on each opening, for use as a key.
 */
export function useShown<T>(open: boolean, value: T) {
  const [was, setWas] = useState(open);
  const [mounted, setMounted] = useState(open);
  const [shown, setShown] = useState(false);
  const [n, setN] = useState(0);
  if (open !== was) {
    setWas(open);
    if (open) {
      setMounted(true);
      setN(n + 1);
    }
  }
  const last = useRef(value);
  useLayoutEffect(() => {
    if (open) last.current = value;
  });
  useEffect(() => {
    if (open) {
      // Two frames: the first draws it in its starting place, so there is something to move from.
      let b = 0;
      const a = requestAnimationFrame(() => (b = requestAnimationFrame(() => setShown(true))));
      return () => {
        cancelAnimationFrame(a);
        cancelAnimationFrame(b);
        setShown(false);
      };
    }
    const t = setTimeout(() => setMounted(false), LEAVE);
    return () => clearTimeout(t);
  }, [open]);
  // eslint-disable-next-line react-hooks/refs -- only read once it has closed, when nothing writes to it
  return { mounted: mounted || open, shown: shown && open, last: open ? value : last.current, n };
}
