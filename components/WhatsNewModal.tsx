"use client";

import { useEffect, useState } from "react";
import { MapPin, Smartphone, Sparkles, X } from "lucide-react";

const APP_VERSION = "1.2.0";
const STORAGE_KEY = "bulgurlu_seen_version";

const YENILIKLER = [
  {
    ikon: Sparkles,
    baslik: "Daha Sıcak ve Modern Arayüz",
    aciklama: "Koyu orman yeşili ve krem tonlarıyla göz yormayan yeni tasarım.",
  },
  {
    ikon: MapPin,
    baslik: "Geliştirilmiş Mahalle Haritası",
    aciklama: "Sokak isimlerinin net göründüğü sade harita ve hızlı kategori filtreleri.",
  },
  {
    ikon: Smartphone,
    baslik: "Hızlı Uygulama Deneyimi",
    aciklama: "Açılış yükleme ekranı ve tek dokunuşla cihaza kurulum desteği.",
  },
];

export default function WhatsNewModal() {
  const [acik, setAcik] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    let gorulenSurum: string | null = null;
    try {
      gorulenSurum = window.localStorage.getItem(STORAGE_KEY);
    } catch {
      return;
    }

    if (gorulenSurum === APP_VERSION) return;

    let acilisTimer: ReturnType<typeof setTimeout> | null = null;
    let acildi = false;

    const ac = (gecikmeMs: number) => {
      if (acildi) return;
      if (acilisTimer) clearTimeout(acilisTimer);
      acilisTimer = setTimeout(() => {
        acildi = true;
        setAcik(true);
      }, gecikmeMs);
    };

    const splashKapandi = () => ac(600);
    window.addEventListener("bulgurlu:splash-closed", splashKapandi, { once: true });

    // Splash eventi daha önce tetiklendiyse güvenlik zamanlayıcısı ile aç
    ac(1450);

    return () => {
      window.removeEventListener("bulgurlu:splash-closed", splashKapandi);
      if (acilisTimer) clearTimeout(acilisTimer);
    };
  }, []);

  const kapat = () => {
    try {
      window.localStorage.setItem(STORAGE_KEY, APP_VERSION);
    } catch {
      // yoksay
    }
    setAcik(false);
  };

  if (!acik) return null;

  return (
    <div
      className="fixed inset-0 z-[9980] flex items-end justify-center bg-black/60 p-4 backdrop-blur-sm sm:items-center"
      onClick={kapat}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="whats-new-title"
        className="w-full max-w-md rounded-3xl border border-[#EAE5DC] bg-[#FAF8F5] p-5 text-[#1B4332] shadow-2xl animate-fade-slide-up dark:border-white/10 dark:bg-[#16221C] dark:text-[#FAF8F5]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1B4332] px-3 py-1 text-[11px] font-bold tracking-wide text-white">
            <Sparkles size={12} className="text-[#EA580C]" />
            YENİ GÜNCELLEME • v{APP_VERSION}
          </span>

          <button
            type="button"
            onClick={kapat}
            aria-label="Kapat"
            className="rounded-full bg-white p-1.5 text-slate-500 shadow-sm transition-transform active:scale-95 hover:text-[#1B4332] dark:bg-white/10 dark:text-stone-300 dark:hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        <h2 id="whats-new-title" className="mt-3 text-lg font-extrabold tracking-tight text-[#1B4332] dark:text-[#FAF8F5]">
          Mahalle Uygulamamız Yenilendi!
        </h2>

        <div className="mt-4 space-y-2.5">
          {YENILIKLER.map((madde) => {
            const Ikon = madde.ikon;
            return (
              <div
                key={madde.baslik}
                className="flex items-start gap-3 rounded-2xl border border-[#EAE5DC] bg-white p-3 shadow-sm dark:border-white/10 dark:bg-white/5"
              >
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-[#EA580C] dark:bg-[#EA580C]/15">
                  <Ikon size={17} />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#1B4332] dark:text-[#FAF8F5]">{madde.baslik}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-stone-300">{madde.aciklama}</p>
                </div>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={kapat}
          className="mt-5 w-full rounded-full bg-[#EA580C] py-3 text-sm font-bold text-white shadow-md transition-transform active:scale-95 hover:bg-[#DC4E07]"
        >
          Harika, Keşfet
        </button>
      </div>
    </div>
  );
}
