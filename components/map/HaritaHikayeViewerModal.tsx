"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, Clock, MapPin, X } from "lucide-react";
import { useScrollLock } from "@/lib/scrollLock";
import type { HaritaHikayesi } from "@/lib/types";

function kalanSureMetni(expiresAt?: string | null): string {
  if (!expiresAt) return "Süreli";
  const farkMs = new Date(expiresAt).getTime() - Date.now();
  if (!Number.isFinite(farkMs) || farkMs <= 0) return "Süresi doldu";
  const toplamDk = Math.max(1, Math.floor(farkMs / 60_000));
  const sa = Math.floor(toplamDk / 60);
  const dk = toplamDk % 60;
  if (sa > 0 && dk > 0) return `${sa} sa ${dk} dk kaldı`;
  if (sa > 0) return `${sa} sa kaldı`;
  return `${dk} dk kaldı`;
}

export default function HaritaHikayeViewerModal({
  hikayeler,
  onKapat,
}: {
  hikayeler: HaritaHikayesi[] | null;
  onKapat: () => void;
}) {
  const acik = Boolean(hikayeler && hikayeler.length > 0);
  useScrollLock(acik);

  const [idx, setIdx] = useState(0);
  const [kirikIdler, setKirikIdler] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setIdx(0);
    setKirikIdler({});
  }, [hikayeler]);

  useEffect(() => {
    if (!acik || !hikayeler) return;
    const tus = (e: KeyboardEvent) => {
      if (e.key === "Escape") onKapat();
      else if (e.key === "ArrowRight" && idx < hikayeler.length - 1) setIdx(idx + 1);
      else if (e.key === "ArrowLeft" && idx > 0) setIdx(idx - 1);
    };
    window.addEventListener("keydown", tus);
    return () => window.removeEventListener("keydown", tus);
  }, [acik, hikayeler, idx, onKapat]);

  if (!acik || !hikayeler || typeof document === "undefined") return null;

  const guvenliIdx = Math.min(idx, hikayeler.length - 1);
  const aktif = hikayeler[guvenliIdx];
  if (!aktif) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Anlık Harita Hikayesi"
      data-no-swipe="true"
      className="fixed inset-0 z-[100000] flex flex-col bg-slate-950 text-white"
      onClick={onKapat}
    >
      <div
        className="pointer-events-none absolute left-0 right-0 top-0 z-20 mx-auto w-full max-w-lg bg-gradient-to-b from-black/65 via-black/30 to-transparent px-3 pb-4 pt-3"
        onClick={(e) => e.stopPropagation()}
      >
        {hikayeler.length > 1 && (
          <div className="mb-2.5 flex gap-1">
            {hikayeler.map((h, i) => (
              <button
                key={h.id}
                type="button"
                aria-label={`${i + 1}. hikayeye geç`}
                onClick={() => setIdx(i)}
                className={`pointer-events-auto h-1 flex-1 rounded-full transition-colors ${
                  i === guvenliIdx ? "bg-white" : i < guvenliIdx ? "bg-white/75" : "bg-white/30"
                }`}
              />
            ))}
          </div>
        )}

        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full border-2 border-[#EA580C] bg-slate-800">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={aktif.fotograf_url} alt="" className="h-full w-full object-cover" />
            </div>
            <div className="min-w-0">
              <p className="flex items-center gap-1 truncate text-sm font-bold leading-tight text-white">
                <MapPin size={13} className="shrink-0 text-[#EA580C]" />
                Anlık Mahalle Fotoğrafı
              </p>
              <p className="flex items-center gap-1 text-[11px] text-slate-200">
                <Clock size={11} className="text-orange-400" />
                {kalanSureMetni(aktif.expires_at)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onKapat}
            aria-label="Kapat"
            className="pointer-events-auto flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur transition active:scale-95 hover:bg-white/25"
          >
            <X size={20} />
          </button>
        </div>
      </div>

      <div
        className="relative flex min-h-0 flex-1 items-center justify-center px-3 py-4"
        onClick={(e) => e.stopPropagation()}
      >
        {kirikIdler[aktif.id] ? (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-6 py-8 text-center text-sm font-medium text-slate-300">
            <span>Görsel yüklenemedi</span>
          </div>
        ) : (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={aktif.fotograf_url}
            alt={aktif.kisa_not || "Anlık mahalle fotoğrafı"}
            onError={() => setKirikIdler((prev) => ({ ...prev, [aktif.id]: true }))}
            className="max-h-full max-w-full rounded-xl object-contain shadow-2xl"
          />
        )}

        {hikayeler.length > 1 && guvenliIdx > 0 && (
          <button
            type="button"
            aria-label="Önceki hikaye"
            onClick={() => setIdx(guvenliIdx - 1)}
            className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-black/55 p-2 text-white backdrop-blur-sm transition active:scale-95 hover:bg-black/75"
          >
            <ChevronLeft size={20} />
          </button>
        )}
        {hikayeler.length > 1 && guvenliIdx < hikayeler.length - 1 && (
          <button
            type="button"
            aria-label="Sonraki hikaye"
            onClick={() => setIdx(guvenliIdx + 1)}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-black/55 p-2 text-white backdrop-blur-sm transition active:scale-95 hover:bg-black/75"
          >
            <ChevronRight size={20} />
          </button>
        )}
      </div>

      {aktif.kisa_not && (
        <div
          className="mx-auto w-full max-w-lg shrink-0 border-t border-white/10 bg-slate-950/90 px-4 pb-[calc(20px+env(safe-area-inset-bottom))] pt-3 backdrop-blur"
          onClick={(e) => e.stopPropagation()}
        >
          <p className="break-words [overflow-wrap:anywhere] text-center text-sm font-medium leading-relaxed text-white">
            {aktif.kisa_not}
          </p>
        </div>
      )}
    </div>,
    document.body
  );
}
