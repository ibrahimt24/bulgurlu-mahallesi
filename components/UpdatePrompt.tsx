'use client';

import { useCallback, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { RefreshCw } from 'lucide-react';
import type { AppUpdate } from '@/lib/types';

const STORAGE_KEY = 'bulgurlu_seen_version';
const PENDING_UPDATE_KEY = 'bulgurlu_pending_update';
const PENDING_CHANGELOG_KEY = 'bulgurlu_pending_changelog';

export default function UpdatePrompt() {
  const pathname = usePathname();
  const adminSayfasi = pathname?.startsWith('/admin') ?? false;

  const [panelGuncelleme, setPanelGuncelleme] = useState<AppUpdate | null>(null);
  const [headerH, setHeaderH] = useState(82);

  const kontrolEt = useCallback(async () => {
    if (typeof window === 'undefined' || adminSayfasi) return;

    let standalone = false;
    try {
      standalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        (navigator as Navigator & { standalone?: boolean }).standalone === true;
    } catch {
      standalone = false;
    }
    if (!standalone) {
      setPanelGuncelleme(null);
      return;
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
        try {
          window.localStorage.removeItem(PENDING_UPDATE_KEY);
        } catch {
          // Yoksay
        }
        (window as Window & { __bulgurluBuildDegisti?: boolean }).__bulgurluBuildDegisti = false;
        return;
      }

      const gorulen = window.localStorage.getItem(STORAGE_KEY);
      if (!gorulen) {
        try {
          window.localStorage.setItem(STORAGE_KEY, aktif.version);
        } catch {
          // Yoksay
        }
        setPanelGuncelleme(null);
        return;
      }

      let bekleyenChangelogVersion: string | null = null;
      try {
        const ham = window.localStorage.getItem(PENDING_CHANGELOG_KEY);
        if (ham) {
          const parsed = JSON.parse(ham) as Partial<AppUpdate>;
          if (typeof parsed?.version === 'string') bekleyenChangelogVersion = parsed.version;
        }
      } catch {
        // Yoksay
      }
      if (gorulen !== aktif.version && bekleyenChangelogVersion !== aktif.version) {
        setPanelGuncelleme(aktif);
      } else {
        setPanelGuncelleme(null);
        try {
          window.localStorage.removeItem(PENDING_UPDATE_KEY);
        } catch {
          // Yoksay
        }
        (window as Window & { __bulgurluBuildDegisti?: boolean }).__bulgurluBuildDegisti = false;
      }
    } catch {
      // Ağ hatasında sessizce geç
    }
  }, [adminSayfasi]);

  useEffect(() => {
    if (typeof window === 'undefined' || adminSayfasi) return;

    try {
      window.localStorage.removeItem(PENDING_UPDATE_KEY);
    } catch {
      // Yoksay
    }
    (window as Window & { __bulgurluBuildDegisti?: boolean }).__bulgurluBuildDegisti = false;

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

  const hasUpdate = Boolean(panelGuncelleme) && !adminSayfasi;

  if (!hasUpdate) return null;

  const guncelle = () => {
    try {
      window.localStorage.removeItem(PENDING_UPDATE_KEY);
      if (panelGuncelleme) {
        window.localStorage.setItem(PENDING_CHANGELOG_KEY, JSON.stringify(panelGuncelleme));
      }
      window.sessionStorage.setItem('bulgurlu_reloaded_for_update', panelGuncelleme?.version || '1');
    } catch {
      // Yoksay
    }
    (window as Window & { __bulgurluBuildDegisti?: boolean }).__bulgurluBuildDegisti = false;
    window.location.reload();
  };

  return (
    <div
      role="status"
      aria-live="polite"
      style={{ top: `${headerH + 8}px` }}
      className="fixed left-1/2 z-[45] w-[calc(100%-2rem)] max-w-md -translate-x-1/2"
    >
      <div className="animate-update-breathe flex items-center justify-between gap-2.5 rounded-2xl border border-[#FAF8F5]/20 bg-[#1B4332]/95 px-3.5 py-2 text-[#FAF8F5] shadow-lg backdrop-blur-md dark:border-white/15 dark:bg-[#16221C]/95">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <RefreshCw className="h-3.5 w-3.5 shrink-0 text-[#EA580C]" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold leading-tight">
              {panelGuncelleme?.version
                ? `Yeni sürüm mevcut (${panelGuncelleme.version})`
                : 'Yeni bir güncelleme mevcut'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={guncelle}
          className="shrink-0 whitespace-nowrap rounded-full bg-[#EA580C] px-3.5 py-1 text-xs font-semibold text-white shadow-sm transition hover:bg-[#DC4C06] active:scale-95"
        >
          Güncelle
        </button>
      </div>
    </div>
  );
}
