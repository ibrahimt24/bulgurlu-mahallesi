'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { RefreshCw, X } from 'lucide-react';
import type { AppUpdate } from '@/lib/types';

const STORAGE_KEY = 'bulgurlu_seen_version';
const PENDING_UPDATE_KEY = 'bulgurlu_pending_update';

export default function UpdatePrompt() {
  const pathname = usePathname();
  const adminSayfasi = pathname?.startsWith('/admin') ?? false;

  const initialBuildRef = useRef<string | null>(null);
  const [buildDegisti, setBuildDegisti] = useState(false);
  const [panelGuncelleme, setPanelGuncelleme] = useState<AppUpdate | null>(null);
  const [kapatildi, setKapatildi] = useState(false);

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
            setKapatildi(false);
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
        setPanelGuncelleme((prev) => {
          if (prev?.version !== aktif.version) {
            setKapatildi(false);
          }
          return aktif;
        });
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

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', kontrolEt);
    window.addEventListener('pageshow', kontrolEt);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', kontrolEt);
      window.removeEventListener('pageshow', kontrolEt);
    };
  }, [adminSayfasi, kontrolEt]);

  const hasUpdate = (buildDegisti || Boolean(panelGuncelleme)) && !kapatildi && !adminSayfasi;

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
      className="fixed bottom-[calc(8.75rem+env(safe-area-inset-bottom))] left-1/2 z-[55] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2"
    >
      <div className="flex items-center justify-between gap-2.5 rounded-2xl border border-[#FAF8F5]/20 bg-[#1B4332]/95 px-3.5 py-2.5 text-[#FAF8F5] shadow-xl backdrop-blur-md dark:border-white/15 dark:bg-[#16221C]/95">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <RefreshCw className="h-4 w-4 shrink-0 text-[#EA580C]" />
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
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={guncelle}
            className="whitespace-nowrap rounded-full bg-[#EA580C] px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#DC4C06] active:scale-95"
          >
            Güncelle
          </button>
          <button
            type="button"
            onClick={() => setKapatildi(true)}
            aria-label="Kapat"
            className="rounded-full p-1 text-[#FAF8F5]/70 transition hover:bg-white/10 hover:text-white"
          >
            <X size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}
