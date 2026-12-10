// Swipe left or right anywhere on a tab's page to move to the next or previous tab.
import { useRef } from 'react';
import type { GestureResponderEvent } from 'react-native';
import { router, usePathname } from 'expo-router';

export const TAB_ORDER = ['/', '/calculator', '/stats', '/tickets', '/learn', '/settings'] as const;

export function useTabSwipe() {
  const path = usePathname();
  const start = useRef<{ x: number; y: number; t: number } | null>(null);
  const i = TAB_ORDER.findIndex((p) => p === (path === '' ? '/' : path));

  // On lift-off, browsers report the finger in changedTouches rather than on the event itself.
  const point = (e: GestureResponderEvent) => {
    const n = e.nativeEvent as GestureResponderEvent['nativeEvent'] & { changedTouches?: { pageX: number; pageY: number }[] };
    const t = n.changedTouches?.[0];
    return t ? { x: t.pageX, y: t.pageY } : { x: n.pageX, y: n.pageY };
  };
  const onTouchStart = (e: GestureResponderEvent) => {
    const { x, y } = point(e);
    start.current = { x, y, t: Date.now() };
  };
  const onTouchEnd = (e: GestureResponderEvent) => {
    const s = start.current;
    start.current = null;
    if (!s || i < 0) return;
    const end = point(e);
    const dx = end.x - s.x;
    const dy = end.y - s.y;
    if (!Number.isFinite(dx) || !Number.isFinite(dy)) return;
    // A quick, mostly sideways flick; scrolling up and down is left alone.
    if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 2 || Date.now() - s.t > 700) return;
    const next = dx < 0 ? i + 1 : i - 1;
    if (next < 0 || next >= TAB_ORDER.length) return;
    router.navigate(TAB_ORDER[next]);
  };
  return { onTouchStart, onTouchEnd };
}
