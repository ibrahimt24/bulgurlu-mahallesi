"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { CheckCircle2, Sparkles, X } from "lucide-react";
import { useSwipeToDismiss } from "@/lib/useSwipeToDismiss";
import DragHandle from "@/components/DragHandle";
import type { AppUpdate } from "@/lib/types";

const STORAGE_KEY = "bulgurlu_seen_version";
const PENDING_CHANGELOG_KEY = "bulgurlu_pending_changelog";
const PENDING_UPDATE_KEY = "bulgurlu_pending_update";

function gorulduAnahtari(u: Pick<AppUpdate, "id" | "version">): string {
  return `${u.id}:${u.version}`;
}

function pwaStandaloneMi(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return (
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true
    );
  } catch {
    return false;
  }
}

export default function WhatsNewModal() {
  const pathname = usePathname();
  const adminSayfasi = pathname?.startsWith("/admin") ?? false;
  const [guncelleme, setGuncelleme] = useState<AppUpdate | null>(null);

  const kapat = useCallback(() => {
    try {
      window.localStorage.removeItem(PENDING_CHANGELOG_KEY);
      window.localStorage.removeItem(PENDING_UPDATE_KEY);
      if (guncelleme?.id && guncelleme?.version) {
        window.localStorage.setItem(STORAGE_KEY, gorulduAnahtari(guncelleme));
      }
    } catch {
      // yoksay
    }
    setGuncelleme(null);
  }, [guncelleme]);

  const swipe = useSwipeToDismiss(kapat, Boolean(guncelleme));

  const kontrolEt = useCallback(async () => {
    if (typeof window === "undefined" || adminSayfasi || !pwaStandaloneMi()) {
      setGuncelleme(null);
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
          cache: "no-store",
        }
      );
      if (!res.ok) return;

      const rows = (await res.json()) as AppUpdate[];
      const aktif = Array.isArray(rows) ? rows[0] : undefined;
      if (!aktif?.id || !aktif?.version) {
        setGuncelleme(null);
        return;
      }

      let gorulen: string | null = null;
      try {
        gorulen = window.localStorage.getItem(STORAGE_KEY);
      } catch {
        gorulen = null;
      }

      if (gorulen === gorulduAnahtari(aktif)) {
        setGuncelleme(null);
        return;
      }

      const maddeler = Array.isArray(aktif.features)
        ? aktif.features.map((m) => String(m).trim()).filter(Boolean)
        : [];

      setGuncelleme({
        ...aktif,
        features: maddeler,
      });
    } catch {
      // Ağ hatasında sessizce geç
    }
  }, [adminSayfasi]);

  useEffect(() => {
    if (typeof window === "undefined" || adminSayfasi) return;

    try {
      window.localStorage.removeItem(PENDING_CHANGELOG_KEY);
      window.localStorage.removeItem(PENDING_UPDATE_KEY);
    } catch {
      // yoksay
    }

    kontrolEt();

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        kontrolEt();
      }
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [adminSayfasi, kontrolEt]);

  if (adminSayfasi || !guncelleme || typeof document === "undefined") return null;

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
          className="mt-3 text-lg font-semibold tracking-tight text-[#1B4332] dark:text-[#FAF8F5]"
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
