"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, Calendar, ChevronLeft, ChevronRight, ExternalLink, X } from "lucide-react";
import { useSwipeToDismiss } from "@/lib/useSwipeToDismiss";
import { disBaglantiTikla, guvenliDisUrl } from "@/lib/disBaglanti";
import { formatTurkishTitle } from "@/lib/formatText";
import DragHandle from "@/components/DragHandle";
import type { NeighborhoodNews } from "@/lib/types";

function gecerliManuelDisBaglanti(haber: NeighborhoodNews): string | null {
  if (haber.id.startsWith("uskudar-") || haber.category === "ÜSKÜDAR BLD.") {
    return null;
  }
  return guvenliDisUrl(haber.external_link);
}

export default function MahalleHaberleriHero({
  haberler,
}: {
  haberler: NeighborhoodNews[];
}) {
  const kaydirRef = useRef<HTMLDivElement>(null);
  const seritRef = useRef<HTMLDivElement>(null);
  const [aktifIdx, setAktifIdx] = useState(0);
  const [aktifHaberIdx, setAktifHaberIdx] = useState<number | null>(null);
  const [surukleniyor, setSurukleniyor] = useState(false);
  const [isManual, setIsManual] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [kirikGorseller, setKirikGorseller] = useState<Record<string, boolean>>({});

  const surukleXRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const devamTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const baslangicXRef = useRef<number | null>(null);
  const sonDeltaXRef = useRef(0);
  const suruklendiRef = useRef(false);

  const modalDokunBasRef = useRef<{ x: number; y: number } | null>(null);
  const modalDokunSonRef = useRef<{ x: number; y: number } | null>(null);

  const seciliHaber = aktifHaberIdx !== null ? haberler[aktifHaberIdx] ?? null : null;
  const modalDismiss = useSwipeToDismiss(() => setAktifHaberIdx(null), Boolean(seciliHaber));
  const [modalGirdi, setModalGirdi] = useState(false);
  const haberGeriRef = useRef(false);

  // GPU hızlandırmalı yumuşak açılış animasyonu + popstate geri kapatma
  useEffect(() => {
    if (!seciliHaber) {
      setModalGirdi(false);
      if (typeof document !== "undefined") {
        delete document.body.dataset.haberModalAcik;
      }
      return;
    }

    if (typeof document !== "undefined") {
      document.body.dataset.haberModalAcik = "1";
    }

    const raf = requestAnimationFrame(() => setModalGirdi(true));

    if (!haberGeriRef.current) {
      try {
        window.history.pushState({ haberModalAcik: true }, "");
        haberGeriRef.current = true;
      } catch {
        // yoksay
      }
    }

    const onPopState = () => {
      if (!haberGeriRef.current) return;
      haberGeriRef.current = false;
      setAktifHaberIdx(null);
    };

    window.addEventListener("popstate", onPopState);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("popstate", onPopState);
      if (typeof document !== "undefined") {
        delete document.body.dataset.haberModalAcik;
      }
    };
  }, [seciliHaber]);

  const duraklat = useCallback(() => {
    if (devamTimerRef.current) {
      clearTimeout(devamTimerRef.current);
      devamTimerRef.current = null;
    }
    setIsPaused(true);
  }, []);

  const devamEt = useCallback(() => {
    if (devamTimerRef.current) clearTimeout(devamTimerRef.current);
    devamTimerRef.current = setTimeout(() => {
      devamTimerRef.current = null;
      setIsPaused(false);
    }, 3000);
  }, []);

  const slaytaGit = useCallback((idx: number) => {
    setIsManual(true);
    setAktifIdx(idx);
  }, []);

  useEffect(() => {
    if (haberler.length < 2 || aktifHaberIdx !== null || isPaused) return;
    const timer = setInterval(() => {
      setIsManual(false);
      setAktifIdx((prev) => (prev + 1) % haberler.length);
    }, 10000);
    return () => clearInterval(timer);
  }, [haberler.length, aktifHaberIdx, isPaused]);

  useEffect(() => {
    return () => {
      if (devamTimerRef.current) clearTimeout(devamTimerRef.current);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  useEffect(() => {
    if (aktifHaberIdx === null) return;
    const tus = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAktifHaberIdx(null);
      else if (e.key === "ArrowRight" && aktifHaberIdx < haberler.length - 1) {
        setAktifHaberIdx(aktifHaberIdx + 1);
      } else if (e.key === "ArrowLeft" && aktifHaberIdx > 0) {
        setAktifHaberIdx(aktifHaberIdx - 1);
      }
    };
    window.addEventListener("keydown", tus);
    return () => window.removeEventListener("keydown", tus);
  }, [aktifHaberIdx, haberler.length]);

  if (!haberler.length) return null;

  const tek = haberler.length === 1;

  const isaretBaslat = (x: number) => {
    baslangicXRef.current = x;
    sonDeltaXRef.current = 0;
    surukleXRef.current = 0;
    suruklendiRef.current = false;
    setSurukleniyor(true);
    duraklat();
  };

  const isaretHareket = (x: number) => {
    if (baslangicXRef.current === null) return;
    const dx = x - baslangicXRef.current;
    sonDeltaXRef.current = dx;
    if (Math.abs(dx) > 10) {
      suruklendiRef.current = true;
    }
    if (!tek) {
      surukleXRef.current = dx;
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        if (seritRef.current) {
          seritRef.current.style.transform = `translateX(calc(-${aktifIdx * 100}% + ${surukleXRef.current}px))`;
        }
      });
    }
  };

  const isaretBitir = () => {
    if (baslangicXRef.current === null) return;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    const dx = sonDeltaXRef.current;
    baslangicXRef.current = null;
    sonDeltaXRef.current = 0;
    surukleXRef.current = 0;
    setSurukleniyor(false);

    let hedefIdx = aktifIdx;
    if (!tek) {
      setIsManual(true);
      if (dx < -45 && aktifIdx < haberler.length - 1) {
        hedefIdx = aktifIdx + 1;
        setAktifIdx(hedefIdx);
      } else if (dx > 45 && aktifIdx > 0) {
        hedefIdx = aktifIdx - 1;
        setAktifIdx(hedefIdx);
      }
      if (seritRef.current) {
        seritRef.current.style.transition = "transform 350ms cubic-bezier(0.22, 1, 0.36, 1)";
        seritRef.current.style.transform = `translateX(-${hedefIdx * 100}%)`;
      }
    }
    devamEt();
  };

  const modalSwipeBaslat = (x: number, y: number) => {
    modalDokunBasRef.current = { x, y };
    modalDokunSonRef.current = { x, y };
  };

  const modalSwipeHareket = (x: number, y: number) => {
    modalDokunSonRef.current = { x, y };
  };

  const modalSwipeBitir = () => {
    const bas = modalDokunBasRef.current;
    const son = modalDokunSonRef.current;
    modalDokunBasRef.current = null;
    modalDokunSonRef.current = null;
    if (!bas || !son || aktifHaberIdx === null) return;

    const deltaX = son.x - bas.x;
    const deltaY = son.y - bas.y;
    if (Math.abs(deltaX) <= 50 || Math.abs(deltaX) <= Math.abs(deltaY)) return;

    if (deltaX < -50 && aktifHaberIdx < haberler.length - 1) {
      setAktifHaberIdx(aktifHaberIdx + 1);
    } else if (deltaX > 50 && aktifHaberIdx > 0) {
      setAktifHaberIdx(aktifHaberIdx - 1);
    }
  };

  return (
    <section aria-label="Mahalle Haberleri" className="mt-3.5">
      <div
        ref={kaydirRef}
        data-no-swipe="true"
        onTouchStart={(e) => {
          e.stopPropagation();
          isaretBaslat(e.touches[0]?.clientX ?? 0);
        }}
        onTouchMove={(e) => {
          e.stopPropagation();
          isaretHareket(e.touches[0]?.clientX ?? 0);
        }}
        onTouchEnd={(e) => {
          e.stopPropagation();
          isaretBitir();
        }}
        onTouchCancel={(e) => {
          e.stopPropagation();
          isaretBitir();
        }}
        onPointerDown={(e) => {
          if (e.pointerType !== "touch") isaretBaslat(e.clientX);
        }}
        onPointerMove={(e) => {
          if (e.pointerType !== "touch") isaretHareket(e.clientX);
        }}
        onPointerUp={(e) => {
          if (e.pointerType !== "touch") isaretBitir();
        }}
        onPointerCancel={isaretBitir}
        onMouseEnter={duraklat}
        onMouseLeave={() => {
          if (baslangicXRef.current !== null) isaretBitir();
          else devamEt();
        }}
        className="w-full overflow-hidden rounded-2xl touch-pan-y"
      >
        <div
          ref={seritRef}
          style={
            tek
              ? undefined
              : {
                  transform: `translateX(-${aktifIdx * 100}%)`,
                  transition: surukleniyor
                    ? "none"
                    : isManual
                      ? "transform 350ms cubic-bezier(0.22, 1, 0.36, 1)"
                      : "transform 1100ms cubic-bezier(0.25, 0.85, 0.35, 1)",
                  willChange: "transform",
                  backfaceVisibility: "hidden",
                }
          }
          className="flex w-full"
        >
        {haberler.map((h, i) => {
          const onYukle =
            i === aktifIdx ||
            i === (aktifIdx + 1) % haberler.length ||
            i === (aktifIdx - 1 + haberler.length) % haberler.length;
          const disBaglanti = gecerliManuelDisBaglanti(h);

          return (
            <div
              key={h.id}
              role="button"
              tabIndex={0}
              onClick={() => {
                if (suruklendiRef.current) {
                  suruklendiRef.current = false;
                  return;
                }
                setAktifHaberIdx(i);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setAktifHaberIdx(i);
                }
              }}
              className={`relative flex h-48 w-full shrink-0 cursor-pointer flex-col justify-end overflow-hidden rounded-2xl text-left shadow-[0_6px_24px_rgba(27,67,50,0.12)] transition-transform active:scale-[0.99] ${
                h.image_url && !kirikGorseller[h.id]
                  ? "bg-[#1B4332]"
                  : "bg-gradient-to-br from-[#1B4332] via-[#17392B] to-[#112A20]"
              }`}
            >
              {h.image_url && !kirikGorseller[h.id] && (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={h.image_url}
                    alt={h.title}
                    loading={onYukle ? "eager" : "lazy"}
                    decoding="async"
                    fetchPriority={i === 0 ? "high" : undefined}
                    referrerPolicy="no-referrer"
                    onError={() => setKirikGorseller((p) => ({ ...p, [h.id]: true }))}
                    draggable={false}
                    className="absolute inset-0 h-full w-full select-none object-cover object-center"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />
                </>
              )}

              {disBaglanti && (
                <a
                  href={disBaglanti}
                  target="_blank"
                  rel="noopener noreferrer"
                  draggable={false}
                  onContextMenu={(e) => e.preventDefault()}
                  onClick={(e) => disBaglantiTikla(e, disBaglanti)}
                  className="absolute right-3 top-3 z-10 inline-flex select-none [-webkit-touch-callout:none] items-center gap-1 rounded-full border border-white/15 bg-black/70 px-2.5 py-1 text-[10px] font-semibold text-white transition hover:bg-black/85"
                >
                  Bağlantıya Git <ExternalLink size={10} />
                </a>
              )}

              <div className="relative z-10 min-w-0 w-full px-4 pb-3.5">
                <h3 className="line-clamp-2 break-words [overflow-wrap:anywhere] text-[15px] font-semibold leading-snug text-white drop-shadow-sm">
                  {formatTurkishTitle(h.title)}
                </h3>
                <div className="mt-1 flex items-end justify-between gap-3">
                  <p className="min-w-0 flex-1 truncate text-xs text-white/80">
                    {h.summary || ""}
                  </p>
                  <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-bold text-[#FAF8F5]">
                    Devamını Oku <ArrowRight size={12} className="text-[#EA580C]" />
                  </span>
                </div>
              </div>
            </div>
          );
        })}
        </div>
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
        aktifHaberIdx !== null &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            data-no-swipe="true"
            className="fixed inset-0 z-[99999] flex items-end justify-center sm:items-center sm:p-4"
            onTouchStart={(e) => e.stopPropagation()}
            onTouchMove={(e) => e.stopPropagation()}
            onTouchEnd={(e) => e.stopPropagation()}
            onTouchCancel={(e) => e.stopPropagation()}
          >
            <div
              aria-hidden="true"
              style={
                modalDismiss.backdropStyle ?? {
                  opacity: modalGirdi ? 1 : 0,
                  transition: "opacity 240ms cubic-bezier(0.22, 1, 0.36, 1)",
                }
              }
              className="fixed inset-0 bg-black/50 sm:backdrop-blur-sm"
              onClick={modalDismiss.dismiss}
            />
            <div
              ref={modalDismiss.sheetRef}
              style={
                modalDismiss.sheetProps.style ?? {
                  transform: modalGirdi ? "translate3d(0, 0, 0)" : "translate3d(0, 20px, 0)",
                  opacity: modalGirdi ? 1 : 0,
                  transition:
                    "transform 240ms cubic-bezier(0.22, 1, 0.36, 1), opacity 240ms cubic-bezier(0.22, 1, 0.36, 1)",
                  willChange: "transform, opacity",
                }
              }
              role="dialog"
              aria-modal="true"
              aria-labelledby="haber-modal-baslik"
              data-no-swipe="true"
              onTouchStart={(e) => {
                e.stopPropagation();
                modalSwipeBaslat(e.touches[0]?.clientX ?? 0, e.touches[0]?.clientY ?? 0);
                modalDismiss.sheetProps.onTouchStart(e);
              }}
              onTouchMove={(e) => {
                e.stopPropagation();
                modalSwipeHareket(e.touches[0]?.clientX ?? 0, e.touches[0]?.clientY ?? 0);
                modalDismiss.sheetProps.onTouchMove(e);
              }}
              onTouchEnd={(e) => {
                e.stopPropagation();
                modalSwipeBitir();
                modalDismiss.sheetProps.onTouchEnd();
              }}
              onTouchCancel={(e) => {
                e.stopPropagation();
                modalDokunBasRef.current = null;
                modalDokunSonRef.current = null;
                modalDismiss.sheetProps.onTouchCancel();
              }}
              className="relative z-10 flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden overscroll-x-contain rounded-t-3xl border border-[#EAE5DC] bg-[#FAF8F5] text-stone-900 shadow-2xl sm:rounded-3xl dark:border-white/10 dark:bg-[#16221C] dark:text-[#FAF8F5]"
              onClick={(e) => e.stopPropagation()}
            >
              <div data-drag-handle="true" className="shrink-0 border-b border-[#EAE5DC]/60 px-4 pb-2.5 pt-1 dark:border-white/10">
                <DragHandle onClick={modalDismiss.handleClick} className="sm:hidden" />
                <div className="flex items-center justify-between gap-2 pt-1 sm:pt-2">
                  {haberler.length > 1 ? (
                    <div className="flex flex-1 items-center gap-2">
                      <div className="flex flex-1 gap-1">
                        {haberler.map((h, i) => (
                          <button
                            key={h.id}
                            type="button"
                            aria-label={`${i + 1}. habere geç`}
                            onClick={() => setAktifHaberIdx(i)}
                            className={`h-1 flex-1 rounded-full transition-colors ${
                              i === aktifHaberIdx ? "bg-[#EA580C]" : "bg-[#1B4332]/20 dark:bg-white/25"
                            }`}
                          />
                        ))}
                      </div>
                      <span className="shrink-0 rounded-full bg-[#1B4332]/10 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-[#1B4332] dark:bg-white/10 dark:text-stone-200">
                        {aktifHaberIdx + 1} / {haberler.length}
                      </span>
                    </div>
                  ) : (
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#1B4332]/70 dark:text-stone-300">
                      Mahalle Haberi
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={modalDismiss.dismiss}
                    aria-label="Kapat"
                    className="shrink-0 rounded-full bg-white p-2 text-[#1B4332] shadow-sm transition-transform active:scale-95 dark:bg-white/10 dark:text-[#FAF8F5]"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              <div
                data-sheet-body="true"
                onTouchStart={(e) => e.stopPropagation()}
                onTouchMove={(e) => e.stopPropagation()}
                onTouchEnd={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
                onPointerMove={(e) => e.stopPropagation()}
                onPointerUp={(e) => e.stopPropagation()}
                className="flex-1 overflow-y-auto overscroll-contain px-5 pb-6 pr-4 pt-4 [scrollbar-gutter:stable]"
              >
                {seciliHaber.image_url && !kirikGorseller[seciliHaber.id] && (
                  <div className="relative mb-4 w-full aspect-[16/10] sm:aspect-[16/9] overflow-hidden rounded-2xl bg-stone-100 dark:bg-stone-800">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={seciliHaber.image_url}
                      alt={seciliHaber.title}
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={() => setKirikGorseller((p) => ({ ...p, [seciliHaber.id]: true }))}
                      className="block h-full w-full object-cover object-center"
                    />
                    {haberler.length > 1 && aktifHaberIdx > 0 && (
                      <button
                        type="button"
                        aria-label="Önceki haber"
                        onClick={() => setAktifHaberIdx(aktifHaberIdx - 1)}
                        className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-1.5 text-white backdrop-blur-sm transition active:scale-95 hover:bg-black/75"
                      >
                        <ChevronLeft size={18} />
                      </button>
                    )}
                    {haberler.length > 1 && aktifHaberIdx < haberler.length - 1 && (
                      <button
                        type="button"
                        aria-label="Sonraki haber"
                        onClick={() => setAktifHaberIdx(aktifHaberIdx + 1)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-1.5 text-white backdrop-blur-sm transition active:scale-95 hover:bg-black/75"
                      >
                        <ChevronRight size={18} />
                      </button>
                    )}
                  </div>
                )}

                <div className="flex items-center">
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
                  className="mt-2 min-w-0 w-full break-words [overflow-wrap:anywhere] text-lg font-semibold leading-snug text-[#1B4332] dark:text-[#FAF8F5]"
                >
                  {formatTurkishTitle(seciliHaber.title)}
                </h2>

                {seciliHaber.summary && (
                  <p className="mt-2 min-w-0 w-full break-words [overflow-wrap:anywhere] rounded-2xl border border-[#EAE5DC] bg-white p-3 text-xs font-semibold leading-relaxed text-[#1B4332] dark:border-white/10 dark:bg-white/5 dark:text-stone-200">
                    {seciliHaber.summary}
                  </p>
                )}

                {seciliHaber.content && (
                  <p className="mt-3 min-w-0 w-full whitespace-pre-line break-words [overflow-wrap:anywhere] text-sm leading-relaxed text-slate-700 dark:text-stone-200">
                    {seciliHaber.content}
                  </p>
                )}

                {(() => {
                  const disBaglanti = gecerliManuelDisBaglanti(seciliHaber);
                  if (!disBaglanti) return null;
                  return (
                    <div className="mt-4">
                      <a
                        href={disBaglanti}
                        target="_blank"
                        rel="noopener noreferrer"
                        draggable={false}
                        onContextMenu={(e) => e.preventDefault()}
                        onClick={(e) => disBaglantiTikla(e, disBaglanti)}
                        className="inline-flex select-none [-webkit-touch-callout:none] items-center gap-1.5 rounded-xl bg-[#1B4332] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#143326] dark:bg-emerald-700 dark:hover:bg-emerald-600"
                      >
                        Bağlantıya Git <ExternalLink size={14} />
                      </a>
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
