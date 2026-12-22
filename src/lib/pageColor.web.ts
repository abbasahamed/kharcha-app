import { useIsFocused } from 'expo-router';
import { useLayoutEffect } from 'react';

/** Paints the page and the iPhone status bar in the colour of the screen in front. */
export function usePageColor(color: string) {
  const focused = useIsFocused();
  useLayoutEffect(() => {
    if (!focused) return;
    document.body.style.backgroundColor = color;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color);
  }, [focused, color]);
}

/** Removes the launch picture that public/index.html shows while the app loads. */
export function hideBootSplash() {
  const el = document.getElementById('boot');
  if (!el) return;
  el.style.opacity = '0';
  setTimeout(() => el.remove(), 250);
}
