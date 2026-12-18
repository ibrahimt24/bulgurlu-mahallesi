'use client';

import { useEffect } from 'react';

const UPDATE_THROTTLE_MS = 10 * 60 * 1000;

export default function SwUpdateBanner() {
  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      !window.isSecureContext ||
      typeof navigator === 'undefined' ||
      !('serviceWorker' in navigator)
    ) {
      return;
    }

    let registration: ServiceWorkerRegistration | null = null;
    let sonKontrolMs = 0;

    const mevcutSwAl = async () => {
      try {
        const reg = await navigator.serviceWorker.getRegistration('/');
        if (reg) {
          registration = reg;
        }
      } catch {
        // Sessizce geç
      }
    };

    const onVisibilityChange = () => {
      try {
        if (document.visibilityState !== 'visible') return;
        const simdi = Date.now();
        if (simdi - sonKontrolMs < UPDATE_THROTTLE_MS) return;
        sonKontrolMs = simdi;
        if (registration) {
          registration.update().catch(() => {});
        } else {
          mevcutSwAl();
        }
      } catch {
        // Yoksay
      }
    };

    mevcutSwAl();
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  return null;
}
