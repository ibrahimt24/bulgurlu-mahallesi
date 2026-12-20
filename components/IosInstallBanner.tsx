"use client";

// DOKUNULMAZ (MASTER_SPEC): Yalnızca iOS Safari (!standalone) tekil kurulum uyarısı ve localStorage (bulgurlu_ios_install_dismissed) kapatma kalıcılığı korunur.
// Açıkça istenmedikçe değiştirme, yeniden formatlama veya sadeleştirme yapma.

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
        className={`pointer-events-auto relative flex w-full max-w-md items-start gap-2.5 rounded-2xl border border-white/15 bg-[#163026] p-3.5 pr-9 text-white/95 shadow-lg transition-all duration-300 ease-out ${
          isVisible ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
        }`}
      >
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#EA580C] text-white shadow-sm motion-safe:animate-[pulse_2.8s_ease-in-out_infinite]">
          <Share size={16} />
        </span>

        <p className="text-xs font-normal leading-relaxed text-white/95">
          Bulgurlu Mahallesi&apos;ni uygulama gibi kullanmak için alt kısımdaki{" "}
          <span className="font-bold text-white">Paylaş</span> simgesine dokunup{" "}
          <span className="font-bold text-white">Ana Ekrana Ekle</span>&apos;yi seçin.
        </p>

        <button
          type="button"
          onClick={kapat}
          aria-label="Kapat"
          className="absolute right-2.5 top-2.5 rounded-full p-1 text-white/70 transition hover:bg-white/10 hover:text-white active:scale-95"
        >
          <X size={15} />
        </button>
      </div>
    </div>
  );
}
