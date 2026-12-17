"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { CheckCircle2, Sparkles, X } from "lucide-react";
import { useSwipeToDismiss } from "@/lib/useSwipeToDismiss";
import DragHandle from "@/components/DragHandle";
import type { AppUpdate } from "@/lib/types";

const STORAGE_KEY = "bulgurlu_seen_version";
const PENDING_UPDATE_KEY = "bulgurlu_pending_update";

export default function WhatsNewModal() {
  const pathname = usePathname();
  const adminSayfasi = pathname?.startsWith("/admin") ?? false;
  const [guncelleme, setGuncelleme] = useState<AppUpdate | null>(null);
  const [buildBekliyor, setBuildBekliyor] = useState(false);
  const swipe = useSwipeToDismiss(() => {
    if (guncelleme && typeof window !== "undefined") {
      try {
        localStorage.setItem(STORAGE_KEY, guncelleme.version);
      } catch {
        // yoksay
      }
    }
    setGuncelleme(null);
  }, Boolean(guncelleme));

  useEffect(() => {
    if (typeof window === "undefined") return;
    const w = window as Window & { __bulgurluBuildDegisti?: boolean; __bulgurluSwWaiting?: boolean };
    let pendingVar = false;
    try {
      pendingVar = Boolean(window.localStorage.getItem(PENDING_UPDATE_KEY));
    } catch {
      // yoksay
    }
    if (w.__bulgurluBuildDegisti || w.__bulgurluSwWaiting || pendingVar) {
      setBuildBekliyor(true);
      setGuncelleme(null);
    }
    const onBuildDegisti = () => {
      setBuildBekliyor(true);
      setGuncelleme(null);
    };
    const onBuildTemizlendi = () => {
      setBuildBekliyor(false);
    };
    window.addEventListener("bulgurlu:build-degisti", onBuildDegisti);
    window.addEventListener("bulgurlu:build-temizlendi", onBuildTemizlendi);
    return () => {
      window.removeEventListener("bulgurlu:build-degisti", onBuildDegisti);
      window.removeEventListener("bulgurlu:build-temizlendi", onBuildTemizlendi);
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || adminSayfasi || buildBekliyor) return;

    const w = window as Window & { __bulgurluBuildDegisti?: boolean; __bulgurluSwWaiting?: boolean };
    if (w.__bulgurluBuildDegisti || w.__bulgurluSwWaiting) return;
    try {
      if (window.localStorage.getItem(PENDING_UPDATE_KEY)) return;
    } catch {
      // yoksay
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!supabaseUrl || !supabaseKey) return;

    let iptal = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const bekleyenSwVarMi = async (): Promise<boolean> => {
      if (w.__bulgurluBuildDegisti || w.__bulgurluSwWaiting) return true;
      try {
        if (window.localStorage.getItem(PENDING_UPDATE_KEY)) return true;
      } catch {
        // yoksay
      }
      try {
        if ("serviceWorker" in navigator) {
          const reg = await navigator.serviceWorker.getRegistration("/");
          if (reg?.waiting && navigator.serviceWorker.controller) return true;
        }
      } catch {
        // yoksay
      }
      return false;
    };

    const guncellemeKontrolEt = async () => {
      if (iptal || (await bekleyenSwVarMi())) return;
      try {
        const res = await fetch(
          `${supabaseUrl}/rest/v1/app_updates?select=id,version,title,features,is_active,created_at&is_active=eq.true&order=created_at.desc&limit=1`,
          {
            headers: {
              apikey: supabaseKey,
              Authorization: `Bearer ${supabaseKey}`,
            },
            cache: "no-store",
          }
        );
        if (!res.ok || iptal || (await bekleyenSwVarMi())) return;

        const rows = (await res.json()) as AppUpdate[];
        const aktif = Array.isArray(rows) ? rows[0] : undefined;
        if (!aktif || !aktif.version || iptal) return;

        let gorulen: string | null = null;
        try {
          gorulen = window.localStorage.getItem(STORAGE_KEY);
        } catch {
          return;
        }

        if (gorulen === aktif.version) return;
        if (await bekleyenSwVarMi()) return;

        const maddeler = Array.isArray(aktif.features)
          ? aktif.features.map((m) => String(m).trim()).filter(Boolean)
          : [];

        setGuncelleme({
          ...aktif,
          features: maddeler,
        });
      } catch {
        // Tablo henüz oluşturulmamışsa veya ağ hatası varsa sessizce geç
      }
    };

    const zamanla = (gecikmeMs: number) => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(guncellemeKontrolEt, gecikmeMs);
    };

    zamanla(1500);

    const onResume = () => {
      if (document.visibilityState === "visible") {
        zamanla(900);
      }
    };

    document.addEventListener("visibilitychange", onResume);
    window.addEventListener("focus", onResume);
    window.addEventListener("pageshow", onResume);

    return () => {
      iptal = true;
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", onResume);
      window.removeEventListener("focus", onResume);
      window.removeEventListener("pageshow", onResume);
    };
  }, [adminSayfasi, buildBekliyor]);

  const kapat = () => {
    if (guncelleme?.version) {
      try {
        window.localStorage.setItem(STORAGE_KEY, guncelleme.version);
      } catch {
        // yoksay
      }
    }
    setGuncelleme(null);
  };

  let pendingKilitli = false;
  if (typeof window !== "undefined") {
    const w = window as Window & { __bulgurluBuildDegisti?: boolean; __bulgurluSwWaiting?: boolean };
    try {
      pendingKilitli = Boolean(
        w.__bulgurluBuildDegisti || w.__bulgurluSwWaiting || window.localStorage.getItem(PENDING_UPDATE_KEY)
      );
    } catch {
      pendingKilitli = Boolean(w.__bulgurluBuildDegisti || w.__bulgurluSwWaiting);
    }
  }

  if (adminSayfasi || buildBekliyor || pendingKilitli || !guncelleme || typeof document === "undefined") return null;

  return createPortal(
    <div
      style={swipe.backdropStyle}
      className="fixed inset-0 z-[99999] flex items-end justify-center bg-black/60 p-4 backdrop-blur-sm sm:items-center"
      onClick={swipe.dismiss}
    >
      <div
        {...swipe.sheetProps}
        role="dialog"
        aria-modal="true"
        aria-labelledby="whats-new-title"
        className="w-full max-w-md rounded-3xl border border-[#EAE5DC] bg-[#FAF8F5] p-5 text-[#1B4332] shadow-2xl dark:border-white/10 dark:bg-[#16221C] dark:text-[#FAF8F5]"
        onClick={(e) => e.stopPropagation()}
      >
        <DragHandle onClick={swipe.handleClick} className="sm:hidden" />
        <div className="flex items-start justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1B4332] px-3 py-1 text-[11px] font-bold tracking-wide text-white">
            <Sparkles size={12} className="text-[#EA580C]" />
            YENİ GÜNCELLEME • {guncelleme.version}
          </span>

          <button
            type="button"
            onClick={swipe.dismiss}
            aria-label="Kapat"
            className="rounded-full bg-white p-1.5 text-slate-500 shadow-sm transition-transform active:scale-95 hover:text-[#1B4332] dark:bg-white/10 dark:text-stone-300 dark:hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        <h2
          id="whats-new-title"
          className="mt-3 text-lg font-extrabold tracking-tight text-[#1B4332] dark:text-[#FAF8F5]"
        >
          {guncelleme.title}
        </h2>

        {guncelleme.features.length > 0 && (
          <div className="mt-4 space-y-2">
            {guncelleme.features.map((madde, idx) => (
              <div
                key={`${idx}-${madde.slice(0, 16)}`}
                className="flex items-start gap-2.5 rounded-2xl border border-[#EAE5DC] bg-white p-3 shadow-sm dark:border-white/10 dark:bg-white/5"
              >
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 size={15} />
                </span>
                <p className="text-xs font-medium leading-relaxed text-slate-700 dark:text-stone-200">
                  {madde}
                </p>
              </div>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={kapat}
          className="mt-5 w-full rounded-full bg-[#EA580C] py-3 text-sm font-bold text-white shadow-md transition-transform active:scale-95 hover:bg-[#DC4E07]"
        >
          Keşfetmeye Başla
        </button>
      </div>
    </div>,
    document.body
  );
}
