'use client';

import { useEffect } from 'react';

let lockCount = 0;
let prevBodyOverflow = '';
let prevHtmlOverflow = '';
let prevBodyOverscroll = '';

export function acquireScrollLock() {
  if (typeof document === 'undefined') return;
  if (lockCount === 0) {
    prevBodyOverflow = document.body.style.overflow;
    prevHtmlOverflow = document.documentElement.style.overflow;
    prevBodyOverscroll = document.body.style.overscrollBehavior;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overscrollBehavior = 'contain';
  }
  lockCount += 1;
}

export function releaseScrollLock() {
  if (typeof document === 'undefined') return;
  lockCount = Math.max(0, lockCount - 1);
  if (lockCount === 0) {
    document.body.style.overflow = prevBodyOverflow;
    document.documentElement.style.overflow = prevHtmlOverflow;
    document.body.style.overscrollBehavior = prevBodyOverscroll;
  }
}

/**
 * Modal/bottom sheet açıkken arka plan kaydırmasını referans sayacıyla kilitler.
 * İç içe birden fazla modal açıldığında yalnızca son modal kapanınca kilidi kaldırır.
 */
export function useScrollLock(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    acquireScrollLock();
    return () => {
      releaseScrollLock();
    };
  }, [enabled]);
}
