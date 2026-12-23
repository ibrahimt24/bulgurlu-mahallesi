'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useScrollLock } from '@/lib/scrollLock';

interface SwipeState {
  startX: number;
  startY: number;
  startTime: number;
  startedOnHandle: boolean;
  aborted: boolean;
}

export function useSwipeToDismiss(onClose: () => void, enabled = true) {
  useScrollLock(enabled);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const swipeRef = useRef<SwipeState | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rafRef = useRef<number | null>(null);
  const dragYRef = useRef<number>(0);
  const maxDragRef = useRef(0);

  const [dragging, setDragging] = useState(false);
  const [closing, setClosing] = useState(false);
  const [openSettled, setOpenSettled] = useState(false);

  const backdropElGetir = () => {
    const prev = sheetRef.current?.previousElementSibling;
    return prev instanceof HTMLElement && prev.getAttribute('aria-hidden') === 'true' ? prev : null;
  };

  useEffect(() => {
    dragYRef.current = 0;
    setDragging(false);
    setClosing(false);
    setOpenSettled(false);
    maxDragRef.current = 0;

    if (openTimerRef.current) clearTimeout(openTimerRef.current);
    if (enabled) {
      openTimerRef.current = setTimeout(() => {
        setOpenSettled(true);
      }, 950);
    }

    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
      if (openTimerRef.current) clearTimeout(openTimerRef.current);
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [enabled]);

  const dismiss = useCallback(() => {
    if (closing) return;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (openTimerRef.current) clearTimeout(openTimerRef.current);
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    setOpenSettled(true);
    setDragging(false);
    setClosing(true);
    closeTimerRef.current = setTimeout(() => {
      closeTimerRef.current = null;
      onClose();
    }, 950);
  }, [closing, onClose]);

  const onTouchStart = useCallback(
    (e: React.TouchEvent) => {
      if (!enabled || e.touches.length !== 1) return;
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
        setClosing(false);
      } else if (closing) {
        return;
      }
      maxDragRef.current = 0;
      const target = e.target as HTMLElement | null;
      const startedOnHandle = Boolean(target?.closest('[data-drag-handle="true"]'));
      if (!startedOnHandle && target?.closest('textarea, select, input[type="range"]')) {
        swipeRef.current = null;
        return;
      }
      if (!startedOnHandle && target && sheetRef.current) {
        let el: HTMLElement | null = target;
        while (el && el !== sheetRef.current) {
          const style = window.getComputedStyle(el);
          const kaydirilabilir =
            (style.overflowY === 'auto' || style.overflowY === 'scroll') &&
            el.scrollHeight > el.clientHeight + 1;
          if (kaydirilabilir) {
            swipeRef.current = null;
            return;
          }
          el = el.parentElement;
        }
      }
      const touch = e.touches[0];
      swipeRef.current = {
        startX: touch.clientX,
        startY: touch.clientY,
        startTime: Date.now(),
        startedOnHandle,
        aborted: false,
      };
    },
    [enabled, closing]
  );

  const onTouchMove = useCallback(
    (e: React.TouchEvent) => {
      if (!enabled || closing || !swipeRef.current || swipeRef.current.aborted || e.touches.length !== 1) {
        return;
      }
      const touch = e.touches[0];
      const dy = touch.clientY - swipeRef.current.startY;
      const dx = touch.clientX - swipeRef.current.startX;

      if (!dragging) {
        if (dy < -6 || Math.abs(dx) > Math.abs(dy) * 1.1) {
          swipeRef.current.aborted = true;
          return;
        }
        const scrollEl =
          sheetRef.current?.querySelector<HTMLElement>('[data-sheet-body="true"]') ?? sheetRef.current;
        const scrollTop = scrollEl?.scrollTop ?? 0;
        if (dy > 8 && (swipeRef.current.startedOnHandle || scrollTop <= 0)) {
          if (openTimerRef.current) clearTimeout(openTimerRef.current);
          setOpenSettled(true);
          maxDragRef.current = Math.max(maxDragRef.current, dy);
          dragYRef.current = dy;
          setDragging(true);
          if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
          rafRef.current = requestAnimationFrame(() => {
            rafRef.current = null;
            if (sheetRef.current) {
              sheetRef.current.style.transition = 'none';
              sheetRef.current.style.transform = `translateY(${dragYRef.current}px)`;
            }
            const backdropEl = backdropElGetir();
            if (backdropEl) {
              backdropEl.style.transition = 'none';
              backdropEl.style.opacity = String(Math.max(0.45, 1 - dragYRef.current / 560));
            }
          });
        }
        return;
      }

      const clamped = Math.max(0, dy);
      maxDragRef.current = Math.max(maxDragRef.current, clamped);
      dragYRef.current = clamped;

      const yukseklik = sheetRef.current?.offsetHeight ?? 0;
      const otoKapanisEsigi = yukseklik > 0 ? yukseklik * 0.5 : 280;
      if (clamped > otoKapanisEsigi) {
        if (rafRef.current !== null) {
          cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
        swipeRef.current = null;
        dismiss();
        return;
      }

      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        if (sheetRef.current) {
          sheetRef.current.style.transition = 'none';
          sheetRef.current.style.transform = `translateY(${dragYRef.current}px)`;
        }
        const backdropEl = backdropElGetir();
        if (backdropEl) {
          backdropEl.style.transition = 'none';
          backdropEl.style.opacity = String(Math.max(0.45, 1 - dragYRef.current / 560));
        }
      });
    },
    [enabled, closing, dragging, dismiss]
  );

  const onTouchEnd = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (!swipeRef.current) return;
    const startTime = swipeRef.current.startTime;
    swipeRef.current = null;

    if (!dragging) return;

    const currentDragY = dragYRef.current;
    const dt = Math.max(1, Date.now() - startTime);
    const velocity = currentDragY / dt;

    if (currentDragY > 90 || (currentDragY > 40 && velocity > 0.4)) {
      dismiss();
    } else {
      dragYRef.current = 0;
      if (sheetRef.current) {
        sheetRef.current.style.transition = 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1)';
        sheetRef.current.style.transform = 'translateY(0px)';
      }
      const backdropEl = backdropElGetir();
      if (backdropEl) {
        backdropEl.style.transition = 'opacity 260ms ease-out';
        backdropEl.style.opacity = '1';
      }
      setDragging(false);
    }
  }, [dragging, dismiss]);

  const handleClick = useCallback(
    (e: React.MouseEvent | React.KeyboardEvent) => {
      e.stopPropagation();
      if (maxDragRef.current >= 6) {
        maxDragRef.current = 0;
        return;
      }
      dismiss();
    },
    [dismiss]
  );

  const isOpening = enabled && !closing && !openSettled && !dragging;

  const sheetStyle: React.CSSProperties = closing
    ? ({
        '--start-y': `${dragYRef.current}px`,
        animation: 'sheetDismiss 950ms cubic-bezier(0.45, 0, 0.55, 1) both',
        opacity: 1,
        willChange: 'transform',
        backfaceVisibility: 'hidden',
        touchAction: 'pan-y',
      } as React.CSSProperties)
    : isOpening
      ? {
          animation: 'sheetOpen 950ms cubic-bezier(0.45, 0, 0.55, 1) both',
          opacity: 1,
          willChange: 'transform',
          backfaceVisibility: 'hidden',
          touchAction: 'pan-y',
        }
      : {
          transform: `translateY(${dragging ? dragYRef.current : 0}px)`,
          transition: dragging ? 'none' : 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1)',
          opacity: 1,
          willChange: 'transform',
          backfaceVisibility: 'hidden',
          touchAction: 'pan-y',
        };

  const backdropStyle: React.CSSProperties = closing
    ? ({
        '--start-opacity': Math.max(0.45, 1 - dragYRef.current / 560),
        animation: 'backdropDismiss 950ms ease-in-out both',
        pointerEvents: 'none',
      } as React.CSSProperties)
    : isOpening
      ? {
          animation: 'backdropOpen 950ms ease-in-out both',
        }
      : {
          opacity: dragging ? Math.max(0.45, 1 - dragYRef.current / 560) : 1,
          transition: dragging ? 'none' : 'opacity 260ms ease-out',
        };

  return {
    sheetRef,
    sheetProps: {
      ref: sheetRef,
      style: sheetStyle,
      onTouchStart,
      onTouchMove,
      onTouchEnd,
      onTouchCancel: onTouchEnd,
    },
    backdropStyle,
    closing,
    dismiss,
    handleClick,
  };
}
