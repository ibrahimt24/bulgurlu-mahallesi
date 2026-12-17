'use client';

import { useEffect, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';

export default function SwUpdateBanner() {
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);
  const refreshingRef = useRef(false);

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
    let aktif = true;

    const onControllerChange = () => {
      try {
        try {
          window.localStorage.removeItem('bulgurlu_pending_update');
        } catch {
          // Yoksay
        }
        const w = window as Window & { __bulgurluBuildDegisti?: boolean; __bulgurluSwWaiting?: boolean };
        w.__bulgurluBuildDegisti = false;
        w.__bulgurluSwWaiting = false;
        if (refreshingRef.current) return;
        refreshingRef.current = true;
        window.location.reload();
      } catch {
        // Güvenli yenileme hatası sessizce geçilir
      }
    };

    const trackInstalling = (worker: ServiceWorker | null) => {
      if (!worker) return;
      try {
        worker.addEventListener('statechange', () => {
          try {
            if (aktif && worker.state === 'installed' && navigator.serviceWorker?.controller) {
              const w = window as Window & { __bulgurluBuildDegisti?: boolean; __bulgurluSwWaiting?: boolean };
              w.__bulgurluBuildDegisti = true;
              w.__bulgurluSwWaiting = true;
              try {
                window.localStorage.setItem('bulgurlu_pending_update', 'sw-waiting');
              } catch {
                // Yoksay
              }
              window.dispatchEvent(new Event('bulgurlu:build-degisti'));
              setWaitingWorker(worker);
            }
          } catch {
            // Yoksay
          }
        });
      } catch {
        // Yoksay
      }
    };

    const registerSw = async () => {
      try {
        if (!window.isSecureContext || !('serviceWorker' in navigator)) return;
        const reg = await navigator.serviceWorker.register('/sw.js', {
          scope: '/',
          updateViaCache: 'none',
        });
        registration = reg;

        if (aktif && reg.waiting && navigator.serviceWorker.controller) {
          const w = window as Window & { __bulgurluBuildDegisti?: boolean; __bulgurluSwWaiting?: boolean };
          w.__bulgurluBuildDegisti = true;
          w.__bulgurluSwWaiting = true;
          try {
            window.localStorage.setItem('bulgurlu_pending_update', 'sw-waiting');
          } catch {
            // Yoksay
          }
          window.dispatchEvent(new Event('bulgurlu:build-degisti'));
          setWaitingWorker(reg.waiting);
        }

        if (reg.installing) {
          trackInstalling(reg.installing);
        }

        reg.addEventListener('updatefound', () => {
          trackInstalling(reg.installing);
        });
      } catch {
        // Service worker kaydı başarısız olursa (ör. HTTP yerel IP) sessizce geç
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

    try {
      navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);

      if (document.readyState === 'complete') {
        registerSw();
      } else {
        window.addEventListener('load', registerSw, { once: true });
      }

      document.addEventListener('visibilitychange', onVisibilityChange);
    } catch {
      // Güvenli olmayan bağlamda sessizce atla
    }

    return () => {
      aktif = false;
      try {
        navigator.serviceWorker?.removeEventListener('controllerchange', onControllerChange);
        window.removeEventListener('load', registerSw);
        document.removeEventListener('visibilitychange', onVisibilityChange);
      } catch {
        // Yoksay
      }
    };
  }, []);

  if (!waitingWorker) return null;

  const handleRefresh = () => {
    try {
      window.localStorage.removeItem('bulgurlu_pending_update');
      window.sessionStorage.setItem('bulgurlu_reloaded_for_update', '1');
    } catch {
      // Yoksay
    }
    const w = window as Window & { __bulgurluBuildDegisti?: boolean; __bulgurluSwWaiting?: boolean };
    w.__bulgurluBuildDegisti = false;
    w.__bulgurluSwWaiting = false;
    try {
      waitingWorker.postMessage({ type: 'SKIP_WAITING' });
    } catch {
      try {
        window.location.reload();
      } catch {
        // Yoksay
      }
    }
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
