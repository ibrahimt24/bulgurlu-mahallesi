"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, TriangleAlert } from "lucide-react";
import type { Duyuru } from "@/lib/types";

export default function AcilDuyuruCarousel({
  acilDuyurular,
  okunanDuyurular,
  duraklatModalAcik,
  aktifSekmeAna,
  onDuyuruAc,
}: {
  acilDuyurular: Duyuru[];
  okunanDuyurular: string[];
  duraklatModalAcik: boolean;
  aktifSekmeAna: boolean;
  onDuyuruAc: (d: Duyuru) => void;
}) {
  const [acilIdx, setAcilIdx] = useState(0);
  const [acilIsManual, setAcilIsManual] = useState(false);
  const [acilDuraklat, setAcilDuraklat] = useState(false);
  const [acilSurukleX, setAcilSurukleX] = useState(0);
  const [acilSurukleniyor, setAcilSurukleniyor] = useState(false);
  const [acilSayacReset, setAcilSayacReset] = useState(0);
  const acilSwipeRef = useRef<{ x: number; dx: number; kaydirildi: boolean }>({
    x: 0,
    dx: 0,
    kaydirildi: false,
  });

  const acilSlaytaGit = (yeniIdx: number, kullaniciTikladi = false) => {
    setAcilIsManual(kullaniciTikladi);
    setAcilIdx(yeniIdx);
    if (kullaniciTikladi) {
      setAcilSayacReset((c) => c + 1);
    }
  };

  useEffect(() => {
    if (!aktifSekmeAna || acilDuyurular.length <= 1 || acilDuraklat || duraklatModalAcik) return;
    const timer = setInterval(() => {
      setAcilIsManual(false);
      setAcilIdx((prev) => (prev + 1) % acilDuyurular.length);
    }, 7000);
    return () => clearInterval(timer);
  }, [aktifSekmeAna, acilDuyurular.length, acilDuraklat, acilSayacReset, duraklatModalAcik]);

  if (acilDuyurular.length === 0) return null;

  if (acilDuyurular.length === 1) {
    const tek = acilDuyurular[0];
    return (
      <div
        role="button"
        tabIndex={0}
        onClick={() => onDuyuruAc(tek)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onDuyuruAc(tek);
          }
        }}
        className={`group mt-3 flex cursor-pointer gap-2.5 rounded-3xl border border-red-200/90 bg-red-50/90 p-3.5 shadow-[0_4px_20px_rgba(220,38,38,0.08)] transition-all duration-200 ease-out hover:scale-[1.01] hover:border-red-300 hover:shadow-md active:scale-[0.99] dark:border-red-500/30 dark:bg-red-950/35 dark:hover:border-red-700 ${
          !okunanDuyurular.includes(tek.id) ? "animate-nefes" : ""
        }`}
      >
        <span className="mt-1.5 h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-acil" />
        <div className="min-w-0 flex-1">
          <p className="flex transform-gpu items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider text-acil will-change-auto">
            <TriangleAlert size={13} className="shrink-0" /> Acil Duyuru{tek.kurum_adi ? ` · ${tek.kurum_adi}` : ""}
          </p>
          <p className="mt-0.5 text-sm font-bold text-[#1B4332] dark:text-[#FAF8F5]">{tek.baslik}</p>
          <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-slate-700 dark:text-stone-300">{tek.aciklama}</p>
          <div className="mt-1 flex items-center justify-between gap-2">
            {tek.etkilenen_sokaklar ? (
              <p className="line-clamp-1 min-w-0 flex-1 text-[11px] font-medium text-slate-600 dark:text-stone-400">
                {tek.etkilenen_sokaklar}
              </p>
            ) : (
              <span />
            )}
            <span className="inline-block shrink-0 text-[11px] font-bold text-red-700 transition-transform group-hover:translate-x-0.5 dark:text-red-300">
              {tek.aciklama.length > 120 || tek.aciklama.split("\n").length > 3
                ? "Devamını Oku →"
                : "Detayı Gör →"}
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      onMouseEnter={() => setAcilDuraklat(true)}
      onMouseLeave={() => {
        setAcilDuraklat(false);
        setAcilSurukleniyor(false);
        setAcilSurukleX(0);
      }}
      onTouchStart={() => setAcilDuraklat(true)}
      onTouchEnd={() => setAcilDuraklat(false)}
      onTouchCancel={() => setAcilDuraklat(false)}
      className={`relative mt-3 rounded-3xl border border-red-200/90 bg-red-50/90 shadow-[0_4px_20px_rgba(220,38,38,0.08)] transition-all duration-200 ease-out hover:scale-[1.01] hover:border-red-300 hover:shadow-md active:scale-[0.99] dark:border-red-500/30 dark:bg-red-950/35 dark:hover:border-red-700 ${
        !okunanDuyurular.includes(acilDuyurular[acilIdx]?.id ?? "") ? "animate-nefes" : ""
      }`}
    >
      <button
        type="button"
        aria-label="Önceki acil duyuru"
        onClick={(e) => {
          e.stopPropagation();
          acilSlaytaGit((acilIdx - 1 + acilDuyurular.length) % acilDuyurular.length, true);
        }}
        className="absolute left-1.5 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-red-200/70 bg-white/75 text-red-600/85 shadow-sm transition-transform hover:bg-white/95 active:scale-95 dark:border-red-800/60 dark:bg-stone-900/70 dark:text-red-300/85 dark:hover:bg-stone-900/90"
      >
        <ChevronLeft size={18} />
      </button>
      <button
        type="button"
        aria-label="Sonraki acil duyuru"
        onClick={(e) => {
          e.stopPropagation();
          acilSlaytaGit((acilIdx + 1) % acilDuyurular.length, true);
        }}
        className="absolute right-1.5 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-red-200/70 bg-white/75 text-red-600/85 shadow-sm transition-transform hover:bg-white/95 active:scale-95 dark:border-red-800/60 dark:bg-stone-900/70 dark:text-red-300/85 dark:hover:bg-stone-900/90"
      >
        <ChevronRight size={18} />
      </button>

      <div className="flex items-center justify-between gap-2 px-12 pt-3">
        <p className="flex min-w-0 transform-gpu items-center gap-1.5 truncate text-[11px] font-extrabold uppercase tracking-wider text-acil will-change-auto">
          <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-acil" />
          <TriangleAlert size={13} className="shrink-0" />
          <span className="truncate">
            Acil Duyuru{acilDuyurular[acilIdx]?.kurum_adi ? ` · ${acilDuyurular[acilIdx].kurum_adi}` : ""}
          </span>
        </p>
        <span className="shrink-0 rounded-full bg-red-100/90 px-2 py-0.5 text-[10px] font-bold tabular-nums text-red-700 dark:bg-red-900/50 dark:text-red-200">
          {acilIdx + 1}/{acilDuyurular.length}
        </span>
      </div>

      <div className="w-full overflow-hidden touch-pan-y">
        <div
          style={{
            transform: `translateX(calc(-${acilIdx * 100}% + ${acilSurukleX}px))`,
            transition: acilSurukleniyor
              ? "none"
              : acilIsManual
                ? "transform 350ms cubic-bezier(0.22, 1, 0.36, 1)"
                : "transform 1100ms cubic-bezier(0.25, 0.85, 0.35, 1)",
            willChange: "transform",
            backfaceVisibility: "hidden",
          }}
          className="flex w-full"
        >
          {acilDuyurular.map((a) => (
            <div
              key={a.id}
              role="button"
              tabIndex={0}
              onTouchStart={(e) => {
                acilSwipeRef.current = { x: e.touches[0]?.clientX ?? 0, dx: 0, kaydirildi: false };
                setAcilSurukleniyor(true);
              }}
              onTouchMove={(e) => {
                const dx = (e.touches[0]?.clientX ?? 0) - acilSwipeRef.current.x;
                acilSwipeRef.current.dx = dx;
                if (Math.abs(dx) > 10) {
                  acilSwipeRef.current.kaydirildi = true;
                }
                setAcilSurukleX(dx);
              }}
              onTouchEnd={() => {
                const dx = acilSwipeRef.current.dx;
                setAcilIsManual(true);
                setAcilSurukleniyor(false);
                setAcilSurukleX(0);
                if (dx < -45 && acilIdx < acilDuyurular.length - 1) {
                  acilSlaytaGit(acilIdx + 1, true);
                } else if (dx > 45 && acilIdx > 0) {
                  acilSlaytaGit(acilIdx - 1, true);
                }
              }}
              onTouchCancel={() => {
                setAcilSurukleniyor(false);
                setAcilSurukleX(0);
              }}
              onPointerDown={(e) => {
                if (e.pointerType === "touch") return;
                acilSwipeRef.current = { x: e.clientX, dx: 0, kaydirildi: false };
                setAcilSurukleniyor(true);
              }}
              onPointerMove={(e) => {
                if (e.pointerType === "touch" || !acilSurukleniyor) return;
                const dx = e.clientX - acilSwipeRef.current.x;
                acilSwipeRef.current.dx = dx;
                if (Math.abs(dx) > 10) {
                  acilSwipeRef.current.kaydirildi = true;
                }
                setAcilSurukleX(dx);
              }}
              onPointerUp={(e) => {
                if (e.pointerType === "touch") return;
                const dx = acilSwipeRef.current.dx;
                setAcilIsManual(true);
                setAcilSurukleniyor(false);
                setAcilSurukleX(0);
                if (dx < -45 && acilIdx < acilDuyurular.length - 1) {
                  acilSlaytaGit(acilIdx + 1, true);
                } else if (dx > 45 && acilIdx > 0) {
                  acilSlaytaGit(acilIdx - 1, true);
                }
              }}
              onPointerCancel={() => {
                setAcilSurukleniyor(false);
                setAcilSurukleX(0);
              }}
              onClick={() => {
                if (acilSwipeRef.current.kaydirildi) {
                  acilSwipeRef.current.kaydirildi = false;
                  return;
                }
                onDuyuruAc(a);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onDuyuruAc(a);
                }
              }}
              className="group flex w-full min-w-0 shrink-0 cursor-pointer flex-col gap-1.5 px-12 pb-3 pt-1.5"
            >
              <p className="line-clamp-1 text-sm font-bold text-[#1B4332] dark:text-[#FAF8F5]">{a.baslik}</p>
              <p className="line-clamp-2 text-xs leading-relaxed text-slate-700 dark:text-stone-300">{a.aciklama}</p>
              <div className="flex items-center justify-between gap-2">
                {a.etkilenen_sokaklar ? (
                  <p className="line-clamp-1 min-w-0 flex-1 text-[11px] font-medium text-slate-600 dark:text-stone-400">
                    {a.etkilenen_sokaklar}
                  </p>
                ) : (
                  <span />
                )}
                <span className="inline-block shrink-0 text-[11px] font-bold text-red-700 transition-transform group-hover:translate-x-0.5 dark:text-red-300">
                  {a.aciklama.length > 90 || a.aciklama.split("\n").length > 2
                    ? "Devamını Oku →"
                    : "Detayı Gör →"}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
