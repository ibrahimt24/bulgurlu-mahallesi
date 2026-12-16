'use client';

import { useEffect, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';

export default function SwUpdateBanner() {
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);
  const refreshingRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
      return;
    }

    let registration: ServiceWorkerRegistration | null = null;

    const onControllerChange = () => {
      if (refreshingRef.current) return;
      refreshingRef.current = true;
      window.location.reload();
    };

    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);

    const trackInstalling = (worker: ServiceWorker | null) => {
      if (!worker) return;
      worker.addEventListener('statechange', () => {
        if (worker.state === 'installed' && navigator.serviceWorker.controller) {
          setWaitingWorker(worker);
        }
      });
    };

    const registerSw = async () => {
      try {
        const reg = await navigator.serviceWorker.register('/sw.js', {
          scope: '/',
          updateViaCache: 'none',
        });
        registration = reg;

        if (reg.waiting && navigator.serviceWorker.controller) {
          setWaitingWorker(reg.waiting);
        }

        if (reg.installing) {
          trackInstalling(reg.installing);
        }

        reg.addEventListener('updatefound', () => {
          trackInstalling(reg.installing);
        });
      } catch {
        // Service worker kaydı başarısız olursa sessizce geç
      }
    };

    if (document.readyState === 'complete') {
      registerSw();
    } else {
      window.addEventListener('load', registerSw, { once: true });
    }

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible' && registration) {
        registration.update().catch(() => {});
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
      window.removeEventListener('load', registerSw);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  if (!waitingWorker) return null;

  const handleRefresh = () => {
    waitingWorker.postMessage({ type: 'SKIP_WAITING' });
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] left-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2"
    >
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#FAF8F5]/20 bg-[#1B4332]/95 px-4 py-2.5 text-[#FAF8F5] shadow-xl backdrop-blur-md dark:border-white/15 dark:bg-[#16221C]/95">
        <div className="flex min-w-0 items-center gap-2">
          <RefreshCw className="h-4 w-4 shrink-0 text-[#EA580C]" />
          <span className="truncate text-xs font-medium">Yeni sürüm hazır</span>
        </div>
        <button
          type="button"
          onClick={handleRefresh}
          className="shrink-0 whitespace-nowrap rounded-full bg-[#EA580C] px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#DC4C06] active:scale-95"
        >
          Yenile
        </button>
      </div>
    </div>
  );
}
