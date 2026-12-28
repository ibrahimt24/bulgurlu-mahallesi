"use client";

// DOKUNULMAZ (MASTER_SPEC): iOS Safari ile Android/masaüstü ayrımı, tekil kurulum uyarısı kuralı ve iOS Safari'de PwaInstallBar gizlenmesi korunur.
// Açıkça istenmedikçe değiştirme, yeniden formatlama veya sadeleştirme yapma.

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Download, MoreVertical, PlusSquare, Share, Smartphone, X } from "lucide-react";
import { useSwipeToDismiss } from "@/lib/useSwipeToDismiss";
import { iosSafariStandaloneDegilMi } from "@/components/IosInstallBanner";
import DragHandle from "@/components/DragHandle";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

declare global {
  interface Window {
    __deferredInstallPrompt?: BeforeInstallPromptEvent | null;
  }
}

export default function PwaInstallBar() {
  const pathname = usePathname();
  const adminSayfasi = pathname?.startsWith("/admin") ?? false;
  const [tarayiciModu, setTarayiciModu] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [rehberAcik, setRehberAcik] = useState(false);
  const [iosMu, setIosMu] = useState(false);
  const swipe = useSwipeToDismiss(() => setRehberAcik(false), rehberAcik);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (adminSayfasi) {
      setTarayiciModu(false);
      setRehberAcik(false);
      return;
    }

    try {
      const standalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        (window.navigator as Navigator & { standalone?: boolean }).standalone === true;

      if (standalone) return;
    } catch {
      // matchMedia desteklenmiyorsa tarayıcı modu varsay
    }

    if (iosSafariStandaloneDegilMi()) return;

    setTarayiciModu(true);

    const ua = window.navigator.userAgent;
    const isIos = /iPad|iPhone|iPod/.test(ua) && !(window as Window & { MSStream?: unknown }).MSStream;
    setIosMu(isIos);

    if (window.__deferredInstallPrompt) {
      setDeferredPrompt(window.__deferredInstallPrompt);
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      window.__deferredInstallPrompt = e as BeforeInstallPromptEvent;
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleInstalled = () => {
      window.__deferredInstallPrompt = null;
      setDeferredPrompt(null);
      setTarayiciModu(false);
      setRehberAcik(false);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, [adminSayfasi]);

  if (adminSayfasi || !tarayiciModu) return null;

  const yukleTikla = async () => {
    const promptEvent = deferredPrompt ?? window.__deferredInstallPrompt ?? null;
    if (promptEvent) {
      try {
        await promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        if (choice.outcome === "accepted") {
          setTarayiciModu(false);
        }
        window.__deferredInstallPrompt = null;
        setDeferredPrompt(null);
        return;
      } catch {
        // Yerel kurulum penceresi açılamazsa rehbere geç
      }
    }
    setRehberAcik(true);
  };

  return (
    <>
      <div className="flex items-center justify-between gap-2.5 border-b border-white/10 bg-[#1B4332] px-4 py-2.5 text-white">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#EA580C]">
            <Smartphone size={17} />
          </span>
          <p className="text-xs font-semibold leading-snug text-white/95">
            Tarayıcı yerine uygulamayı cihazınıza yükleyin
          </p>
        </div>

        <button
          type="button"
          onClick={yukleTikla}
          className="shrink-0 rounded-full bg-[#EA580C] px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition-transform active:scale-95 hover:bg-[#DC4E07]"
        >
          Şimdi Yükle
        </button>
      </div>

      {rehberAcik && (
        <div
          style={swipe.backdropStyle}
          className="fixed inset-0 z-[9990] flex items-end justify-center bg-black/60 p-4 backdrop-blur-sm sm:items-center"
          onClick={swipe.dismiss}
        >
          <div
            {...swipe.sheetProps}
            className="w-full max-w-md rounded-3xl border border-slate-200/80 bg-[#FAF8F5] p-5 text-[#1B4332] shadow-2xl dark:border-white/10 dark:bg-[#16221C] dark:text-[#FAF8F5]"
            onClick={(e) => e.stopPropagation()}
          >
            <DragHandle onClick={swipe.handleClick} className="sm:hidden" />
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2.5 py-0.5 text-[11px] font-bold text-[#EA580C]">
                  <Download size={12} /> Cihaza Kurulum
                </span>
                <h2 className="mt-2 text-base font-semibold text-[#1B4332]">
                  Bulgurlu Mahallesi Uygulamasını Yükleyin
                </h2>
                <p className="mt-0.5 text-xs text-slate-600">
                  {iosMu
                    ? "iOS Safari üzerinden 2 adımda ana ekranınıza ekleyin:"
                    : "Tarayıcınız üzerinden 2 adımda cihazınıza kurun:"}
                </p>
              </div>

              <button
                type="button"
                onClick={swipe.dismiss}
                aria-label="Kapat"
                className="rounded-full bg-white p-1.5 text-slate-500 shadow-sm backdrop-blur-sm transition-transform active:scale-95 hover:text-[#1B4332] dark:border dark:border-white/15 dark:bg-black/55 dark:text-white dark:hover:bg-black/75"
              >
                <X size={18} />
              </button>
            </div>

            {iosMu ? (
              <div className="mt-4 space-y-2.5">
                <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1B4332] text-xs font-extrabold text-white">
                    1
                  </span>
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                    <Share size={16} className="shrink-0 text-[#EA580C]" />
                    <span>Alt menüdeki Paylaş (kare-ok) simgesine dokunun.</span>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EA580C] text-xs font-extrabold text-white">
                    2
                  </span>
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                    <PlusSquare size={16} className="shrink-0 text-[#1B4332]" />
                    <span>&apos;Ana Ekrana Ekle&apos; seçeneğini seçin.</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-2.5">
                <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1B4332] text-xs font-extrabold text-white">
                    1
                  </span>
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                    <MoreVertical size={16} className="shrink-0 text-[#EA580C]" />
                    <span>Tarayıcı sağ üst menüsünden (⋮) menüyü açın.</span>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EA580C] text-xs font-extrabold text-white">
                    2
                  </span>
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                    <Download size={16} className="shrink-0 text-[#1B4332]" />
                    <span>&apos;Uygulamayı Yükle&apos; veya &apos;Ana Ekrana Ekle&apos; seçeneğine tıklayın.</span>
                  </div>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setRehberAcik(false)}
              className="mt-4 w-full rounded-full bg-[#1B4332] py-2.5 text-xs font-bold text-white transition-transform active:scale-95 hover:bg-[#153527]"
            >
              Anladım
            </button>
          </div>
        </div>
      )}
    </>
  );
}
