'use client';

import { useEffect, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';

export default function SwUpdateBanner() {
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);
  const [headerH, setHeaderH] = useState(82);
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

    const headerEl = document.querySelector('header');
    const olc = () => {
      const h = headerEl?.getBoundingClientRect().height;
      if (h && h > 0) setHeaderH(Math.ceil(h));
    };
    olc();
    const ro = headerEl ? new ResizeObserver(olc) : null;
    if (headerEl && ro) ro.observe(headerEl);
    window.addEventListener('resize', olc);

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
      ro?.disconnect();
      window.removeEventListener('resize', olc);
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
      style={{ top: `${headerH + 8}px` }}
      className="fixed left-1/2 z-40 w-[calc(100%-2rem)] max-w-md -translate-x-1/2"
    >
      <div className="animate-update-breathe flex items-center justify-between gap-2.5 rounded-2xl border border-[#FAF8F5]/20 bg-[#1B4332]/95 px-3.5 py-2 text-[#FAF8F5] shadow-lg backdrop-blur-md dark:border-white/15 dark:bg-[#16221C]/95">
        <div className="flex min-w-0 items-center gap-2">
          <RefreshCw className="h-3.5 w-3.5 shrink-0 text-[#EA580C]" />
          <span className="truncate text-xs font-medium">Yeni sürüm hazır</span>
        </div>
        <button
          type="button"
          onClick={handleRefresh}
          className="shrink-0 whitespace-nowrap rounded-full bg-[#EA580C] px-3.5 py-1 text-xs font-semibold text-white shadow-sm transition hover:bg-[#DC4C06] active:scale-95"
        >
          Yenile
        </button>
      </div>
    </div>
  );
}
