"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, Calendar, ExternalLink, X } from "lucide-react";
import type { HaberKategorisi, NeighborhoodNews } from "@/lib/types";

const KATEGORI_RENK: Record<HaberKategorisi, string> = {
  GÜNDEM: "bg-[#EA580C] text-white",
  ÖNEMLİ: "bg-[#EA580C] text-white",
  ETKİNLİK: "bg-emerald-600 text-white",
  BELEDİYE: "bg-emerald-700 text-white",
  "ÜSKÜDAR BLD.": "bg-emerald-700 text-white",
};

export default function MahalleHaberleriHero({
  haberler,
}: {
  haberler: NeighborhoodNews[];
}) {
  const kaydirRef = useRef<HTMLDivElement>(null);
  const [aktifIdx, setAktifIdx] = useState(0);
  const [seciliHaber, setSeciliHaber] = useState<NeighborhoodNews | null>(null);

  const otoTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const devamTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollBitimRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const baslangicXRef = useRef<number | null>(null);
  const suruklendiRef = useRef(false);

  const zamanlayicilariTemizle = useCallback(() => {
    if (otoTimerRef.current) {
      clearInterval(otoTimerRef.current);
      otoTimerRef.current = null;
    }
    if (devamTimerRef.current) {
      clearTimeout(devamTimerRef.current);
      devamTimerRef.current = null;
    }
  }, []);

  const otoBaslat = useCallback(() => {
    if (haberler.length < 2 || seciliHaber) return;
    if (otoTimerRef.current) clearInterval(otoTimerRef.current);
    otoTimerRef.current = setInterval(() => {
      const el = kaydirRef.current;
      if (!el || !el.clientWidth) return;
      const mevcut = Math.round(el.scrollLeft / el.clientWidth);
      const sonraki = (mevcut + 1) % haberler.length;
      el.scrollTo({ left: sonraki * el.clientWidth, behavior: "smooth" });
      setAktifIdx(sonraki);
    }, 4500);
  }, [haberler.length, seciliHaber]);

  const duraklat = useCallback(() => {
    zamanlayicilariTemizle();
  }, [zamanlayicilariTemizle]);

  const devamEt = useCallback(() => {
    if (devamTimerRef.current) clearTimeout(devamTimerRef.current);
    devamTimerRef.current = setTimeout(() => {
      devamTimerRef.current = null;
      otoBaslat();
    }, 5000);
  }, [otoBaslat]);

  const slaytaGit = useCallback((idx: number) => {
    const el = kaydirRef.current;
    if (!el || !el.clientWidth) return;
    el.scrollTo({ left: idx * el.clientWidth, behavior: "smooth" });
    setAktifIdx(idx);
  }, []);

  useEffect(() => {
    otoBaslat();
    return () => {
      zamanlayicilariTemizle();
      if (scrollBitimRef.current) clearTimeout(scrollBitimRef.current);
    };
  }, [otoBaslat, zamanlayicilariTemizle]);

  useEffect(() => {
    if (!seciliHaber) return;
    const tus = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSeciliHaber(null);
    };
    window.addEventListener("keydown", tus);
    return () => window.removeEventListener("keydown", tus);
  }, [seciliHaber]);

  if (!haberler.length) return null;

  const tek = haberler.length === 1;

  const isaretBaslat = (x: number) => {
    baslangicXRef.current = x;
    suruklendiRef.current = false;
    duraklat();
  };

  const isaretHareket = (x: number) => {
    if (baslangicXRef.current === null) return;
    if (Math.abs(x - baslangicXRef.current) > 10) {
      suruklendiRef.current = true;
    }
  };

  const isaretBitir = () => {
    baslangicXRef.current = null;
    devamEt();
  };

  return (
    <section aria-label="Mahalle Haberleri" className="mt-3.5">
      <div
        ref={kaydirRef}
        onTouchStart={(e) => isaretBaslat(e.touches[0]?.clientX ?? 0)}
        onTouchMove={(e) => isaretHareket(e.touches[0]?.clientX ?? 0)}
        onTouchEnd={isaretBitir}
        onTouchCancel={isaretBitir}
        onPointerDown={(e) => {
          if (e.pointerType !== "touch") isaretBaslat(e.clientX);
        }}
        onPointerMove={(e) => {
          if (e.pointerType !== "touch") isaretHareket(e.clientX);
        }}
        onPointerUp={(e) => {
          if (e.pointerType !== "touch") isaretBitir();
        }}
        onMouseEnter={duraklat}
        onMouseLeave={devamEt}
        onScroll={() => {
          if (scrollBitimRef.current) clearTimeout(scrollBitimRef.current);
          scrollBitimRef.current = setTimeout(() => {
            const el = kaydirRef.current;
            if (!el || !el.clientWidth) return;
            const yeni = Math.round(el.scrollLeft / el.clientWidth);
            setAktifIdx((prev) => (prev === yeni ? prev : yeni));
          }, 90);
        }}
        className={
          tek
            ? "w-full"
            : "flex w-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain touch-pan-y [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        }
      >
        {haberler.map((h, i) => {
          const onYukle =
            i === aktifIdx ||
            i === (aktifIdx + 1) % haberler.length ||
            i === (aktifIdx - 1 + haberler.length) % haberler.length;

          return (
            <button
              key={h.id}
              type="button"
              onClick={() => {
                if (suruklendiRef.current) {
                  suruklendiRef.current = false;
                  return;
                }
                setSeciliHaber(h);
              }}
              className={`relative flex h-48 w-full shrink-0 snap-center snap-always flex-col justify-end overflow-hidden rounded-2xl text-left shadow-[0_6px_24px_rgba(27,67,50,0.12)] ${
                h.image_url
                  ? "bg-[#1B4332]"
                  : "bg-gradient-to-br from-[#1B4332] via-[#17392B] to-[#112A20]"
              }`}
            >
              {h.image_url && (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={h.image_url}
                    alt={h.title}
                    loading={onYukle ? "eager" : "lazy"}
                    decoding="async"
                    draggable={false}
                    className="absolute inset-0 h-full w-full select-none object-cover"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />
                </>
              )}

              <div className="relative z-10 px-4 pb-3.5">
                <h3 className="line-clamp-2 text-[15px] font-extrabold leading-snug text-white drop-shadow-sm">
                  {h.title}
                </h3>
                <div className="mt-1 flex items-end justify-between gap-3">
                  <p className="line-clamp-1 min-w-0 flex-1 text-xs text-white/80">
                    {h.summary || ""}
                  </p>
                  <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-bold text-[#FAF8F5]">
                    Devamını Oku <ArrowRight size={12} className="text-[#EA580C]" />
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {!tek && (
        <div className="mt-2 flex items-center justify-center gap-1.5">
          {haberler.map((h, i) => (
            <button
              key={h.id}
              type="button"
              aria-label={`${i + 1}. habere geç`}
              onClick={() => {
                duraklat();
                slaytaGit(i);
                devamEt();
              }}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                aktifIdx === i ? "w-5 bg-[#EA580C]" : "w-1.5 bg-[#1B4332]/25 dark:bg-white/25"
              }`}
            />
          ))}
        </div>
      )}

      {seciliHaber &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[99999] flex items-end justify-center bg-black/60 p-4 backdrop-blur-sm sm:items-center"
            onClick={() => setSeciliHaber(null)}
          >
            <article
              role="dialog"
              aria-modal="true"
              aria-labelledby="haber-modal-baslik"
              className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#EAE5DC] bg-[#FAF8F5] text-stone-900 shadow-2xl animate-fade-slide-up dark:border-white/10 dark:bg-[#16221C] dark:text-[#FAF8F5]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="relative">
                {seciliHaber.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={seciliHaber.image_url}
                    alt={seciliHaber.title}
                    className="h-52 w-full object-cover"
                  />
                ) : (
                  <div className="h-20 w-full bg-gradient-to-r from-[#1B4332] to-[#143326]" />
                )}

                <button
                  type="button"
                  onClick={() => setSeciliHaber(null)}
                  aria-label="Kapat"
                  className="absolute right-3 top-3 rounded-full bg-black/55 p-2 text-white backdrop-blur-sm transition-transform active:scale-95 hover:bg-black/75"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                      KATEGORI_RENK[seciliHaber.category] ?? KATEGORI_RENK.GÜNDEM
                    }`}
                  >
                    {seciliHaber.category}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-stone-300">
                    <Calendar size={12} />
                    {new Intl.DateTimeFormat("tr-TR", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                      timeZone: "Europe/Istanbul",
                    }).format(new Date(seciliHaber.created_at))}
                  </span>
                </div>

                <h2
                  id="haber-modal-baslik"
                  className="mt-3 text-lg font-extrabold leading-snug text-[#1B4332] dark:text-[#FAF8F5]"
                >
                  {seciliHaber.title}
                </h2>

                {seciliHaber.summary && (
                  <p className="mt-2 rounded-2xl border border-[#EAE5DC] bg-white p-3 text-xs font-semibold leading-relaxed text-[#1B4332] dark:border-white/10 dark:bg-white/5 dark:text-stone-200">
                    {seciliHaber.summary}
                  </p>
                )}

                {seciliHaber.content && (
                  <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-stone-200">
                    {seciliHaber.content}
                  </p>
                )}

                {seciliHaber.external_link && (
                  <a
                    href={seciliHaber.external_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[#EA580C] py-3 text-sm font-bold text-white shadow-md transition-transform active:scale-95 hover:bg-[#DC4E07]"
                  >
                    {seciliHaber.category === "ÜSKÜDAR BLD."
                      ? "Üsküdar Belediyesi'nde Haberi Aç ↗"
                      : "Detaylı Bilgi / Bağlantıya Git"}{" "}
                    <ExternalLink size={15} />
                  </a>
                )}
              </div>
            </article>
          </div>,
          document.body
        )}
    </section>
  );
}
