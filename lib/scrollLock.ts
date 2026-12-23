'use client';

import { useEffect } from 'react';

let lockCount = 0;
let prevHtmlOverflow = '';
let prevHtmlPaddingRight = '';
let prevBodyOverscroll = '';

export function acquireScrollLock() {
  if (typeof document === 'undefined') return;
  if (lockCount === 0) {
    prevHtmlOverflow = document.documentElement.style.overflow;
    prevHtmlPaddingRight = document.documentElement.style.paddingRight;
    prevBodyOverscroll = document.body.style.overscrollBehavior;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    if (scrollbarWidth > 0) {
      document.documentElement.style.paddingRight = `${scrollbarWidth}px`;
    }
    // Yalnızca kök <html> üzerinde overflow kilitle; <body>'ye overflow: hidden vermek
    // <body>'yi ikinci bir scroll container yapıp sticky header'ı yukarı zıplatır.
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overscrollBehavior = 'contain';
  }
  lockCount += 1;
}

export function releaseScrollLock() {
  if (typeof document === 'undefined') return;
  lockCount = Math.max(0, lockCount - 1);
  if (lockCount === 0) {
    document.documentElement.style.overflow = prevHtmlOverflow;
    document.documentElement.style.paddingRight = prevHtmlPaddingRight;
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
