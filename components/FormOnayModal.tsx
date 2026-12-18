"use client";

import { createPortal } from "react-dom";
import { CheckCircle2 } from "lucide-react";
import { useScrollLock } from "@/lib/scrollLock";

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
  useScrollLock(acik);

  if (!acik || typeof document === "undefined") return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="form-onay-baslik"
      className="pointer-events-auto fixed inset-0 z-[99995] flex items-center justify-center overscroll-none bg-black/60 p-4 backdrop-blur-sm"
      onClick={onKapat}
    >
      <div
        className="w-full max-w-sm rounded-3xl border border-[#EAE5DC] bg-[#FAF8F5] p-6 text-center shadow-2xl dark:border-white/10 dark:bg-[#16221C]"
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
          onClick={onKapat}
          className="mt-4 w-full rounded-full bg-[#EA580C] py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#DC4C06] active:scale-95"
        >
          Tamam
        </button>
      </div>
    </div>,
    document.body
  );
}
