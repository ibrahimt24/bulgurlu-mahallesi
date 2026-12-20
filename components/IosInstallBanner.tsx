"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Share, X } from "lucide-react";

const DISMISS_KEY = "bulgurlu_ios_install_dismissed";

export function iosSafariStandaloneDegilMi(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (standalone) return false;

    const ua = window.navigator.userAgent || "";
    const iosMu =
      /iPhone|iPad|iPod/i.test(ua) ||
      (window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1);
    if (!iosMu) return false;

    const disTarayici =
      /CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo|Instagram|FBAN|FBAV|WhatsApp|Line\/|Twitter/i.test(ua);
    if (disTarayici) return false;

    return /Safari/i.test(ua);
  } catch {
    return false;
  }
}

function iosSafariVeKuruluDegilMi(): boolean {
  if (!iosSafariStandaloneDegilMi()) return false;
  try {
    return window.localStorage.getItem(DISMISS_KEY) !== "1";
  } catch {
    return false;
  }
}

export default function IosInstallBanner() {
  const pathname = usePathname();
  const adminSayfasi = pathname?.startsWith("/admin") ?? false;
  const [goster, setGoster] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (adminSayfasi) {
      setGoster(false);
      setIsVisible(false);
      return;
    }

    let raf1 = 0;
    let raf2 = 0;

    const ac = () => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
      setGoster(true);
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => {
          setIsVisible(true);
        });
      });
    };

    if (iosSafariVeKuruluDegilMi()) {
      ac();
    }

    const onManuelAc = () => {
      if (iosSafariStandaloneDegilMi()) {
        ac();
      }
    };

    window.addEventListener("open-ios-install-banner", onManuelAc);
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      window.removeEventListener("open-ios-install-banner", onManuelAc);
    };
  }, [adminSayfasi]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  if (adminSayfasi || !goster) return null;

  const kapat = () => {
    try {
      window.localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // yoksay
    }
    setIsVisible(false);
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      setGoster(false);
    }, 240);
  };

  return (
    <div
      role="region"
      aria-label="Ana Ekrana Ekle yönlendirmesi"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(74px+env(safe-area-inset-bottom))] z-40 flex justify-center px-3 sm:bottom-4"
    >
      <div
        className={`pointer-events-auto relative flex w-full max-w-md items-start gap-2.5 rounded-2xl border border-[#EAE5DC] bg-white p-3.5 pr-9 text-[#1B4332] shadow-lg transition-all duration-300 ease-out dark:border-white/15 dark:bg-[#16221C] dark:text-[#FAF8F5] dark:shadow-[0_14px_36px_rgba(0,0,0,0.55)] ${
          isVisible ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
        }`}
      >
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#1B4332]/10 text-[#1B4332] motion-safe:animate-[pulse_2.8s_ease-in-out_infinite] dark:bg-white/10 dark:text-[#FAF8F5]">
          <Share size={16} />
        </span>

        <p className="text-xs font-medium leading-relaxed text-[#1B4332] dark:text-stone-200">
          Bulgurlu Mahallesi&apos;ni uygulama gibi kullanmak için alt kısımdaki{" "}
          <span className="font-semibold">Paylaş</span> simgesine dokunup{" "}
          <span className="font-semibold">Ana Ekrana Ekle</span>&apos;yi seçin.
        </p>

        <button
          type="button"
          onClick={kapat}
          aria-label="Kapat"
          className="absolute right-2.5 top-2.5 rounded-full p-1 text-slate-500 transition hover:bg-black/5 hover:text-[#1B4332] active:scale-95 dark:text-stone-400 dark:hover:bg-white/10 dark:hover:text-white"
        >
          <X size={15} />
        </button>
      </div>
    </div>
  );
}
