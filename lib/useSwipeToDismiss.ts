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
  const maxDragRef = useRef(0);

  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [closing, setClosing] = useState(false);
  const [openSettled, setOpenSettled] = useState(false);

  useEffect(() => {
    setDragY(0);
    setDragging(false);
    setClosing(false);
    setOpenSettled(false);
    maxDragRef.current = 0;

    if (openTimerRef.current) clearTimeout(openTimerRef.current);
    if (enabled) {
      openTimerRef.current = setTimeout(() => {
        setOpenSettled(true);
      }, 980);
    }

    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
      if (openTimerRef.current) clearTimeout(openTimerRef.current);
    };
  }, [enabled]);

  const dismiss = useCallback(() => {
    if (closing) return;
    if (openTimerRef.current) clearTimeout(openTimerRef.current);
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    setOpenSettled(true);
    setDragging(false);
    setClosing(true);
    closeTimerRef.current = setTimeout(() => {
      closeTimerRef.current = null;
      onClose();
    }, 520);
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
          setDragging(true);
          setDragY(dy);
        }
        return;
      }

      const clamped = Math.max(0, dy);
      maxDragRef.current = Math.max(maxDragRef.current, clamped);
      setDragY(clamped);
    },
    [enabled, closing, dragging]
  );

  const onTouchEnd = useCallback(() => {
    if (!swipeRef.current) return;
    const startTime = swipeRef.current.startTime;
    swipeRef.current = null;

    if (!dragging) return;

    const dt = Math.max(1, Date.now() - startTime);
    const velocity = dragY / dt;

    if (dragY > 110 || (dragY > 45 && velocity > 0.45)) {
      dismiss();
    } else {
      setDragging(false);
      setDragY(0);
    }
  }, [dragging, dragY, dismiss]);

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
        '--start-y': `${dragY}px`,
        animation: 'sheetDismiss 520ms cubic-bezier(0.4, 0, 0.2, 1) both',
        opacity: 1,
        willChange: 'transform',
        backfaceVisibility: 'hidden',
        touchAction: 'pan-y',
      } as React.CSSProperties)
    : isOpening
      ? {
          animation: 'sheetOpen 980ms cubic-bezier(0.28, 0.78, 0.38, 1) both',
          opacity: 1,
          willChange: 'transform',
          backfaceVisibility: 'hidden',
          touchAction: 'pan-y',
        }
      : {
          transform: `translateY(${dragY}px)`,
          transition: dragging ? 'none' : 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1)',
          opacity: 1,
          willChange: 'transform',
          backfaceVisibility: 'hidden',
          touchAction: 'pan-y',
        };

  const backdropStyle: React.CSSProperties = closing
    ? ({
        '--start-opacity': Math.max(0.45, 1 - dragY / 560),
        animation: 'backdropDismiss 520ms cubic-bezier(0.4, 0, 0.2, 1) both',
        pointerEvents: 'none',
      } as React.CSSProperties)
    : isOpening
      ? {
          animation: 'backdropOpen 420ms ease-out both',
        }
      : {
          opacity: Math.max(0.45, 1 - dragY / 560),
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
