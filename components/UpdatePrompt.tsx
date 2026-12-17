'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { RefreshCw } from 'lucide-react';
import type { AppUpdate } from '@/lib/types';

const STORAGE_KEY = 'bulgurlu_seen_version';
const PENDING_UPDATE_KEY = 'bulgurlu_pending_update';

export default function UpdatePrompt() {
  const pathname = usePathname();
  const adminSayfasi = pathname?.startsWith('/admin') ?? false;

  const initialBuildRef = useRef<string | null>(null);
  const [buildDegisti, setBuildDegisti] = useState(false);
  const [panelGuncelleme, setPanelGuncelleme] = useState<AppUpdate | null>(null);
  const [headerH, setHeaderH] = useState(82);

  const kontrolEt = useCallback(async () => {
    if (typeof window === 'undefined' || adminSayfasi) return;

    try {
      const res = await fetch(`/api/version?t=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) {
        const json = (await res.json()) as { version?: string };
        const gelen = json?.version;
        if (gelen) {
          let pending: string | null = null;
          try {
            pending = window.localStorage.getItem(PENDING_UPDATE_KEY);
          } catch {
            // Yoksay
          }
          const w = window as Window & { __bulgurluBuildDegisti?: boolean };

          if (initialBuildRef.current === null) {
            initialBuildRef.current = gelen;
            if (pending && pending === gelen) {
              try {
                window.localStorage.removeItem(PENDING_UPDATE_KEY);
              } catch {
                // Yoksay
              }
              w.__bulgurluBuildDegisti = false;
              setBuildDegisti(false);
              window.dispatchEvent(new CustomEvent('bulgurlu:build-temizlendi'));
            } else if (pending) {
              w.__bulgurluBuildDegisti = true;
              window.dispatchEvent(new CustomEvent('bulgurlu:build-degisti'));
              setBuildDegisti(true);
            }
          } else if (initialBuildRef.current !== gelen) {
            try {
              window.localStorage.setItem(PENDING_UPDATE_KEY, gelen);
            } catch {
              // Yoksay
            }
            w.__bulgurluBuildDegisti = true;
            window.dispatchEvent(new CustomEvent('bulgurlu:build-degisti'));
            setBuildDegisti(true);
          }
        }
      }
    } catch {
      // Ağ hatasında sessizce geç
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!supabaseUrl || !supabaseKey) return;

    try {
      const res = await fetch(
        `${supabaseUrl}/rest/v1/app_updates?select=id,version,title,features,is_active,created_at&is_active=eq.true&order=created_at.desc&limit=1`,
        {
          headers: {
            apikey: supabaseKey,
            Authorization: `Bearer ${supabaseKey}`,
          },
          cache: 'no-store',
        }
      );
      if (!res.ok) return;

      const rows = (await res.json()) as AppUpdate[];
      const aktif = Array.isArray(rows) ? rows[0] : undefined;
      if (!aktif?.version) {
        setPanelGuncelleme(null);
        return;
      }

      const gorulen = window.localStorage.getItem(STORAGE_KEY);
      let yeniYenilendi = false;
      try {
        const reloaded = window.sessionStorage.getItem('bulgurlu_reloaded_for_update');
        yeniYenilendi = Boolean(reloaded && (reloaded === '1' || reloaded === aktif.version));
      } catch {
        // Yoksay
      }
      if (gorulen !== aktif.version && !yeniYenilendi) {
        setPanelGuncelleme(aktif);
      } else {
        setPanelGuncelleme(null);
      }
    } catch {
      // Ağ hatasında sessizce geç
    }
  }, [adminSayfasi]);

  useEffect(() => {
    if (typeof window === 'undefined' || adminSayfasi) return;

    try {
      if (window.localStorage.getItem(PENDING_UPDATE_KEY)) {
        (window as Window & { __bulgurluBuildDegisti?: boolean }).__bulgurluBuildDegisti = true;
        window.dispatchEvent(new CustomEvent('bulgurlu:build-degisti'));
        setBuildDegisti(true);
      }
    } catch {
      // Yoksay
    }

    kontrolEt();

    const interval = setInterval(kontrolEt, 90 * 1000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        kontrolEt();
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
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', kontrolEt);
    window.addEventListener('pageshow', kontrolEt);
    return () => {
      clearInterval(interval);
      ro?.disconnect();
      window.removeEventListener('resize', olc);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', kontrolEt);
      window.removeEventListener('pageshow', kontrolEt);
    };
  }, [adminSayfasi, kontrolEt]);

  const hasUpdate = (buildDegisti || Boolean(panelGuncelleme)) && !adminSayfasi;

  useEffect(() => {
    if (!hasUpdate || typeof window === 'undefined') return;
    (window as Window & { __bulgurluBuildDegisti?: boolean }).__bulgurluBuildDegisti = true;
    try {
      if (!window.localStorage.getItem(PENDING_UPDATE_KEY)) {
        window.localStorage.setItem(PENDING_UPDATE_KEY, panelGuncelleme?.version || '1');
      }
    } catch {
      // Yoksay
    }
    window.dispatchEvent(new Event('bulgurlu:build-degisti'));
  }, [hasUpdate, panelGuncelleme?.version]);

  if (!hasUpdate) return null;

  const guncelle = () => {
    try {
      window.localStorage.removeItem(PENDING_UPDATE_KEY);
      window.sessionStorage.setItem('bulgurlu_reloaded_for_update', panelGuncelleme?.version || '1');
    } catch {
      // Yoksay
    }
    (window as Window & { __bulgurluBuildDegisti?: boolean }).__bulgurluBuildDegisti = false;
    window.location.reload();
  };

  const kisaNot =
    panelGuncelleme?.title ||
    (Array.isArray(panelGuncelleme?.features) && panelGuncelleme.features[0]
      ? String(panelGuncelleme.features[0])
      : null);

  return (
    <div
      role="status"
      aria-live="polite"
      style={{ top: `${headerH + 8}px` }}
      className="fixed left-1/2 z-[45] w-[calc(100%-2rem)] max-w-md -translate-x-1/2"
    >
      <div className="flex items-center justify-between gap-2.5 rounded-2xl border border-[#FAF8F5]/20 bg-[#1B4332]/95 px-3.5 py-2 text-[#FAF8F5] shadow-lg backdrop-blur-md dark:border-white/15 dark:bg-[#16221C]/95">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <RefreshCw className="h-3.5 w-3.5 shrink-0 text-[#EA580C]" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold leading-tight">
              {panelGuncelleme?.version
                ? `Yeni sürüm mevcut (${panelGuncelleme.version})`
                : 'Yeni bir güncelleme mevcut'}
            </p>
            {kisaNot && (
              <p className="mt-0.5 truncate text-[11px] text-[#FAF8F5]/75">{kisaNot}</p>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={guncelle}
          className="animate-update-breathe shrink-0 whitespace-nowrap rounded-full bg-[#EA580C] px-3.5 py-1 text-xs font-semibold text-white shadow-sm transition hover:bg-[#DC4C06] active:scale-95"
        >
          Güncelle
        </button>
      </div>
    </div>
  );
}
