"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useScrollLock } from "@/lib/scrollLock";
import type { MahalleId } from "@/lib/mahalleler";
import GeriBildirimKart from "@/components/GeriBildirimKart";

const KAPANIS_SURESI_MS = 240;

export default function DuzeltmeOneriModal({
  pinAd,
  aktifMahalle,
  onKapat,
}: {
  pinAd: string | null;
  aktifMahalle: MahalleId;
  onKapat: () => void;
}) {
  const [kapaniyor, setKapaniyor] = useState(false);
  const [gorunur, setGorunur] = useState(false);
  const [gosterilenPin, setGosterilenPin] = useState<string | null>(pinAd);
  const timerRef = useRef<number | null>(null);

  const acik = Boolean(pinAd);
  useScrollLock(acik || kapaniyor);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (acik) {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      setGosterilenPin(pinAd);
      setKapaniyor(false);
      setGorunur(false);
      let raf2: number | null = null;
      const raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => {
          setGorunur(true);
        });
      });
      return () => {
        cancelAnimationFrame(raf1);
        if (raf2 !== null) cancelAnimationFrame(raf2);
      };
    } else if (gosterilenPin) {
      setGorunur(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [acik, pinAd]);

  const kapatBaslat = () => {
    if (kapaniyor) return;
    setKapaniyor(true);
    setGorunur(false);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      setKapaniyor(false);
      setGosterilenPin(null);
      onKapat();
    }, KAPANIS_SURESI_MS);
  };

  useEffect(() => {
    if (!acik || kapaniyor) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") kapatBaslat();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [acik, kapaniyor]);

  if ((!acik && !kapaniyor) || !gosterilenPin || typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Bilgi düzeltme öner"
      className={`pointer-events-auto fixed inset-0 z-[100000] flex items-end justify-center overscroll-none bg-black/60 p-3 backdrop-blur-sm transition-opacity duration-[240ms] ease-[cubic-bezier(0.45,0,0.55,1)] sm:items-center ${
        gorunur ? "opacity-100" : "opacity-0"
      }`}
      onClick={kapatBaslat}
    >
      <div
        className={`relative max-h-[90dvh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-3xl border border-[#EAE5DC] bg-[#FAF8F5] p-3 shadow-2xl transition-all duration-[240ms] ease-[cubic-bezier(0.45,0,0.55,1)] dark:border-white/10 dark:bg-[#16221C] ${
          gorunur ? "translate-y-0 scale-100 opacity-100" : "translate-y-2 scale-95 opacity-0"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-2 flex justify-end">
          <button
            type="button"
            disabled={kapaniyor}
            onClick={kapatBaslat}
            aria-label="Kapat"
            className="rounded-full bg-white p-1.5 text-[#1B4332] shadow-sm backdrop-blur-sm transition hover:bg-stone-100 active:scale-95 disabled:opacity-60 dark:border dark:border-white/15 dark:bg-black/55 dark:text-white dark:hover:bg-black/75"
          >
            <X size={16} />
          </button>
        </div>
        <GeriBildirimKart
          key={gosterilenPin}
          aktifMahalle={aktifMahalle}
          varsayilanTur="oneri"
          varsayilanMesaj={`Pin: ${gosterilenPin} (${aktifMahalle === "unalan" ? "Ünalan" : "Bulgurlu"}) — Düzeltme: `}
          modalIcinde
          onTamamKapat={kapatBaslat}
        />
      </div>
    </div>,
    document.body
  );
}
