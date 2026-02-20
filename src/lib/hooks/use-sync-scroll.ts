'use client';

import { useEffect, useRef } from 'react';

export function useSyncScroll(
  primaryRef: React.RefObject<HTMLDivElement | null>,
  secondaryRef: React.RefObject<HTMLDivElement | null>,
  enabled: boolean
) {
  const isSyncing = useRef(false);

  useEffect(() => {
    if (!enabled) return;
    const primary = primaryRef.current;
    const secondary = secondaryRef.current;
    if (!primary || !secondary) return;

    function getScrollPercent(el: HTMLElement): number {
      const max = el.scrollHeight - el.clientHeight;
      return max > 0 ? el.scrollTop / max : 0;
    }

    function setScrollPercent(el: HTMLElement, pct: number) {
      const max = el.scrollHeight - el.clientHeight;
      el.scrollTop = pct * max;
    }

    function onPrimaryScroll() {
      if (isSyncing.current) return;
      isSyncing.current = true;
      const pct = getScrollPercent(primary!);
      setScrollPercent(secondary!, pct);
      requestAnimationFrame(() => { isSyncing.current = false; });
    }

    function onSecondaryScroll() {
      if (isSyncing.current) return;
      isSyncing.current = true;
      const pct = getScrollPercent(secondary!);
      setScrollPercent(primary!, pct);
      requestAnimationFrame(() => { isSyncing.current = false; });
    }

    primary.addEventListener('scroll', onPrimaryScroll, { passive: true });
    secondary.addEventListener('scroll', onSecondaryScroll, { passive: true });

    return () => {
      primary.removeEventListener('scroll', onPrimaryScroll);
      secondary.removeEventListener('scroll', onSecondaryScroll);
    };
  }, [primaryRef, secondaryRef, enabled]);
}
