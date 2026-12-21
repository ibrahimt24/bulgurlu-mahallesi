"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CheckCircle2 } from "lucide-react";
import { useScrollLock } from "@/lib/scrollLock";

const KAPANIS_SURESI_MS = 240;

export default function FormOnayModal({
  acik,
  baslik,
  aciklama,
  onKapat,
}: {
  acik: boolean;
  baslik: string;
  aciklama: string;
  onKapat: () => void;
}) {
  const [kapaniyor, setKapaniyor] = useState(false);
  const [gorunur, setGorunur] = useState(false);
  const timerRef = useRef<number | null>(null);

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
      setKapaniyor(false);
      const raf = requestAnimationFrame(() => setGorunur(true));
      return () => cancelAnimationFrame(raf);
    } else {
      setGorunur(false);
    }
  }, [acik]);

  const kapatBaslat = () => {
    if (kapaniyor) return;
    setKapaniyor(true);
    setGorunur(false);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      setKapaniyor(false);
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

  if ((!acik && !kapaniyor) || typeof document === "undefined") return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="form-onay-baslik"
      className={`pointer-events-auto fixed inset-0 z-[99995] flex items-center justify-center overscroll-none bg-black/60 p-4 backdrop-blur-sm transition-opacity duration-[240ms] ease-[cubic-bezier(0.45,0,0.55,1)] ${
        gorunur ? "opacity-100" : "opacity-0"
      }`}
      onClick={kapatBaslat}
    >
      <div
        className={`w-full max-w-sm rounded-3xl border border-[#EAE5DC] bg-[#FAF8F5] p-6 text-center shadow-2xl transition-all duration-[240ms] ease-[cubic-bezier(0.45,0,0.55,1)] dark:border-white/10 dark:bg-[#16221C] ${
          gorunur ? "translate-y-0 scale-100 opacity-100" : "translate-y-2 scale-95 opacity-0"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300">
          <CheckCircle2 size={26} />
        </div>
        <h3 id="form-onay-baslik" className="mt-3 text-base font-bold text-[#1B4332] dark:text-[#FAF8F5]">
          {baslik}
        </h3>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-stone-300">
          {aciklama}
        </p>
        <button
          type="button"
          disabled={kapaniyor}
          onClick={kapatBaslat}
          className="btn-bevel-solid mt-4 w-full rounded-full bg-[#EA580C] py-2.5 text-sm font-semibold text-white hover:bg-[#DC4C06] disabled:opacity-70"
        >
          Tamam
        </button>
      </div>
    </div>,
    document.body
  );
}
