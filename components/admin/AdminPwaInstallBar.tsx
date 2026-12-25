"use client";

import { useEffect, useState } from "react";
import { Download, MoreVertical, PlusSquare, Share, Smartphone, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

declare global {
  interface Window {
    __deferredInstallPrompt?: BeforeInstallPromptEvent | null;
  }
}

export default function AdminPwaInstallBar() {
  const [goster, setGoster] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [rehberAcik, setRehberAcik] = useState(false);
  const [iosMu, setIosMu] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      const standalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
      if (standalone) return;
    } catch {
      // matchMedia desteklenmiyorsa tarayıcı modu varsay
    }

    setGoster(true);

    const ua = window.navigator.userAgent || "";
    const isIos =
      /iPad|iPhone|iPod/i.test(ua) ||
      (window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1);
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
      setGoster(false);
      setRehberAcik(false);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  if (!goster) return null;

  const yukleTikla = async () => {
    const promptEvent = deferredPrompt ?? window.__deferredInstallPrompt ?? null;
    if (promptEvent) {
      try {
        await promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        if (choice.outcome === "accepted") {
          setGoster(false);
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
      <div className="flex items-center justify-between gap-2.5 border-b border-white/10 bg-[#1B4332] px-4 py-2 text-white">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/10 text-[#EA580C]">
            <Smartphone size={15} />
          </span>
          <p className="text-xs font-semibold leading-snug text-white/95">
            Yönetici panelini ana ekrana ekleyin
          </p>
        </div>

        <button
          type="button"
          onClick={yukleTikla}
          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#EA580C] px-3 py-1.5 text-xs font-bold text-white shadow-sm transition-transform hover:bg-[#DC4E07] active:scale-95"
        >
          <Download size={13} />
          Admin Kısayolunu Ekle
        </button>
      </div>

      {rehberAcik && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Admin Kısayolunu Ekle"
          className="fixed inset-0 z-[100000] flex items-end justify-center bg-black/50 p-3 backdrop-blur-sm sm:items-center"
          onClick={() => setRehberAcik(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-4 text-lacivert shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#1B4332]">Admin Kısayolunu Ekle</h3>
              <button
                type="button"
                onClick={() => setRehberAcik(false)}
                aria-label="Kapat"
                className="rounded-full bg-gumus p-1.5 text-lacivert"
              >
                <X size={16} />
              </button>
            </div>

            {iosMu ? (
              <ol className="space-y-2.5 text-xs leading-relaxed text-slate-700">
                <li className="flex items-start gap-2">
                  <Share size={15} className="mt-0.5 shrink-0 text-[#EA580C]" />
                  <span>
                    Safari alt çubuğundaki <strong>Paylaş</strong> simgesine dokunun.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <PlusSquare size={15} className="mt-0.5 shrink-0 text-[#1B4332]" />
                  <span>
                    Listeden <strong>Ana Ekrana Ekle</strong> seçeneğine dokunup <strong>Ekle</strong> deyin.
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="space-y-2.5 text-xs leading-relaxed text-slate-700">
                <li className="flex items-start gap-2">
                  <MoreVertical size={15} className="mt-0.5 shrink-0 text-[#EA580C]" />
                  <span>
                    Tarayıcının sağ üstündeki menü (<strong>⋮</strong>) simgesine dokunun.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <Download size={15} className="mt-0.5 shrink-0 text-[#1B4332]" />
                  <span>
                    <strong>Uygulamayı yükle</strong> veya <strong>Ana ekrana ekle</strong> seçeneğini seçin.
                  </span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setRehberAcik(false)}
              className="mt-4 w-full rounded-xl bg-[#1B4332] py-2 text-xs font-bold text-white transition active:scale-95"
            >
              Tamam
            </button>
          </div>
        </div>
      )}
    </>
  );
}
