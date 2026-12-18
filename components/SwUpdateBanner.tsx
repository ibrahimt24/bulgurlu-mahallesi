'use client';

import { useEffect } from 'react';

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

    const registerSw = async () => {
      try {
        const reg = await navigator.serviceWorker.register('/sw.js', {
          scope: '/',
          updateViaCache: 'none',
        });
        registration = reg;
      } catch {
        // Service worker kaydı başarısız olursa sessizce geç
      }
    };

    const onVisibilityChange = () => {
      try {
        if (document.visibilityState === 'visible' && registration) {
          registration.update().catch(() => {});
        }
      } catch {
        // Yoksay
      }
    };

    registerSw();
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  return null;
}
