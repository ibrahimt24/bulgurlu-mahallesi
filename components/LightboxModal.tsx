"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, ExternalLink, X } from "lucide-react";
import { disBaglantiTikla, guvenliDisUrl } from "@/lib/disBaglanti";
import { useScrollLock } from "@/lib/scrollLock";

export default function LightboxModal({
  url,
  urls,
  baslangicIdx = 0,
  alt = "Görsel önizleme",
  onKapat,
  yeniSekmedeAc = false,
  ustKatman,
  altKatman,
  varsayilanSayacGizle = false,
}: {
  url: string | null;
  urls?: string[] | null;
  baslangicIdx?: number;
  alt?: string;
  onKapat: () => void;
  yeniSekmedeAc?: boolean;
  ustKatman?: (aktifIdx: number) => ReactNode;
  altKatman?: (aktifIdx: number) => ReactNode;
  varsayilanSayacGizle?: boolean;
}) {
  const gorseller =
    urls && urls.length > 0 ? urls : url ? [url] : [];
  const acik = gorseller.length > 0;
  useScrollLock(acik);

  const [idx, setIdx] = useState(baslangicIdx);
  const [surukleniyor, setSurukleniyor] = useState(false);
  const [kapaniyor, setKapaniyor] = useState(false);
  const [gorunenGorseller, setGorunenGorseller] = useState<string[]>(gorseller);
  const [scale, setScale] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const touchBasRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const kapanisTimerRef = useRef<number | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const imgContainerRef = useRef<HTMLDivElement | null>(null);
  const seritRef = useRef<HTMLDivElement | null>(null);
  const surukleXRef = useRef(0);
  const swipeRafRef = useRef<number | null>(null);
  const scaleRef = useRef(1);
  const panRef = useRef({ x: 0, y: 0 });
  const pinchBasRef = useRef<{ dist: number; startScale: number } | null>(null);
  const panBasRef = useRef<{ x: number; y: number; startPanX: number; startPanY: number; moved: boolean } | null>(null);
  const sonDokunRef = useRef(0);
  const gorsellerKey = gorseller.join("\n");

  const sinirliPan = (nx: number, ny: number, s: number) => {
    if (s <= 1) return { x: 0, y: 0 };
    const rect = imgContainerRef.current?.getBoundingClientRect();
    const maxX = ((rect?.width ?? window.innerWidth) * (s - 1)) / 2;
    const maxY = ((rect?.height ?? window.innerHeight) * (s - 1)) / 2;
    return {
      x: Math.max(-maxX, Math.min(maxX, nx)),
      y: Math.max(-maxY, Math.min(maxY, ny)),
    };
  };

  const zoomSifirla = () => {
    scaleRef.current = 1;
    panRef.current = { x: 0, y: 0 };
    pinchBasRef.current = null;
    panBasRef.current = null;
    setScale(1);
    setPan({ x: 0, y: 0 });
  };

  useEffect(() => {
    return () => {
      if (kapanisTimerRef.current !== null) {
        window.clearTimeout(kapanisTimerRef.current);
      }
      if (swipeRafRef.current !== null) {
        cancelAnimationFrame(swipeRafRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (acik) {
      if (kapanisTimerRef.current !== null) {
        window.clearTimeout(kapanisTimerRef.current);
        kapanisTimerRef.current = null;
      }
      setKapaniyor(false);
      setGorunenGorseller(gorseller);
    } else if (gorunenGorseller.length > 0 && !kapaniyor) {
      setKapaniyor(true);
      kapanisTimerRef.current = window.setTimeout(() => {
        kapanisTimerRef.current = null;
        setKapaniyor(false);
        setGorunenGorseller([]);
      }, 390);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [acik, gorsellerKey]);

  const kapatBaslat = (e?: React.MouseEvent, sadeceYakinDegilken = false) => {
    e?.stopPropagation();
    if (sadeceYakinDegilken && scaleRef.current > 1) {
      zoomSifirla();
      return;
    }
    if (kapaniyor) return;
    if (kapanisTimerRef.current !== null) {
      window.clearTimeout(kapanisTimerRef.current);
    }
    setKapaniyor(true);
    kapanisTimerRef.current = window.setTimeout(() => {
      kapanisTimerRef.current = null;
      setKapaniyor(false);
      setGorunenGorseller([]);
      zoomSifirla();
      onKapat();
    }, 390);
  };

  useEffect(() => {
    setIdx(Math.min(Math.max(0, baslangicIdx), Math.max(0, gorseller.length - 1)));
    surukleXRef.current = 0;
    setSurukleniyor(false);
    zoomSifirla();
  }, [url, urls, baslangicIdx, gorseller.length]);

  useEffect(() => {
    zoomSifirla();
  }, [idx]);

  useEffect(() => {
    if (!acik || gorseller.length <= 1) return;
    for (const u of gorseller) {
      const img = new Image();
      img.src = u;
    }
  }, [acik, gorseller]);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el || !acik) return;
    const onNativeTouch = (e: TouchEvent) => {
      if (e.touches.length >= 2) {
        e.preventDefault();
      }
    };
    const onGesture = (e: Event) => {
      e.preventDefault();
    };
    el.addEventListener("touchstart", onNativeTouch, { passive: false });
    el.addEventListener("touchmove", onNativeTouch, { passive: false });
    el.addEventListener("gesturestart", onGesture, { passive: false });
    el.addEventListener("gesturechange", onGesture, { passive: false });
    return () => {
      el.removeEventListener("touchstart", onNativeTouch);
      el.removeEventListener("touchmove", onNativeTouch);
      el.removeEventListener("gesturestart", onGesture);
      el.removeEventListener("gesturechange", onGesture);
    };
  }, [acik]);

  useEffect(() => {
    if (!acik) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") kapatBaslat();
      else if (e.key === "ArrowLeft" && gorseller.length > 1) {
        setIdx((i) => (i > 0 ? i - 1 : gorseller.length - 1));
      } else if (e.key === "ArrowRight" && gorseller.length > 1) {
        setIdx((i) => (i < gorseller.length - 1 ? i + 1 : 0));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [acik, gorseller.length, onKapat, kapaniyor]);

  const aktifGorseller = acik ? gorseller : gorunenGorseller;
  if (aktifGorseller.length === 0 || typeof document === "undefined") return null;

  const guvenliIdx = Math.min(idx, aktifGorseller.length - 1);
  const aktifUrl = aktifGorseller[guvenliIdx];
  const coklu = aktifGorseller.length > 1;
  const onceki = () => setIdx((i) => (i > 0 ? i - 1 : aktifGorseller.length - 1));
  const sonraki = () => setIdx((i) => (i < aktifGorseller.length - 1 ? i + 1 : 0));

  return createPortal(
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Fotoğraf önizleme"
      data-no-swipe="true"
      data-closing={kapaniyor ? "true" : undefined}
      style={{ WebkitBackdropFilter: "blur(12px)" }}
      className="fixed inset-0 z-[100000] flex touch-none overscroll-none flex-col items-center justify-center bg-black/40 backdrop-blur-md"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => kapatBaslat(e, true)}
      onTouchStart={(e) => {
        e.stopPropagation();
        if (e.touches.length === 2) {
          const t1 = e.touches[0];
          const t2 = e.touches[1];
          const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
          pinchBasRef.current = { dist: Math.max(1, dist), startScale: scaleRef.current };
          touchBasRef.current = null;
          panBasRef.current = null;
          surukleXRef.current = 0;
          setSurukleniyor(false);
          return;
        }
        const t = e.touches[0];
        if (!t) return;
        if (scaleRef.current > 1) {
          panBasRef.current = {
            x: t.clientX,
            y: t.clientY,
            startPanX: panRef.current.x,
            startPanY: panRef.current.y,
            moved: false,
          };
          touchBasRef.current = null;
        } else {
          touchBasRef.current = { x: t.clientX, y: t.clientY, time: Date.now() };
          panBasRef.current = null;
        }
      }}
      onTouchMove={(e) => {
        e.stopPropagation();
        if (e.touches.length === 2 && pinchBasRef.current) {
          const t1 = e.touches[0];
          const t2 = e.touches[1];
          const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
          const yeniScale = Math.max(1, Math.min(4, pinchBasRef.current.startScale * (dist / pinchBasRef.current.dist)));
          scaleRef.current = yeniScale;
          setScale(yeniScale);
          const sinirli = sinirliPan(panRef.current.x, panRef.current.y, yeniScale);
          panRef.current = sinirli;
          setPan(sinirli);
          return;
        }
        const t = e.touches[0];
        if (!t) return;
        if (scaleRef.current > 1 && panBasRef.current) {
          const dx = t.clientX - panBasRef.current.x;
          const dy = t.clientY - panBasRef.current.y;
          if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
            panBasRef.current.moved = true;
          }
          const sinirli = sinirliPan(
            panBasRef.current.startPanX + dx,
            panBasRef.current.startPanY + dy,
            scaleRef.current
          );
          panRef.current = sinirli;
          setPan(sinirli);
          return;
        }
        const bas = touchBasRef.current;
        if (!bas || !coklu) return;
        const dx = t.clientX - bas.x;
        const dy = t.clientY - bas.y;
        if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
          if (!surukleniyor) setSurukleniyor(true);
          const sinirda =
            (guvenliIdx === 0 && dx > 0) ||
            (guvenliIdx === aktifGorseller.length - 1 && dx < 0);
          surukleXRef.current = sinirda ? dx * 0.25 : dx;
          if (swipeRafRef.current !== null) cancelAnimationFrame(swipeRafRef.current);
          swipeRafRef.current = requestAnimationFrame(() => {
            swipeRafRef.current = null;
            if (seritRef.current) {
              seritRef.current.style.transition = "none";
              seritRef.current.style.transform = `translate3d(calc(-${guvenliIdx * 100}% + ${surukleXRef.current}px), 0, 0)`;
            }
          });
        }
      }}
      onTouchEnd={(e) => {
        e.stopPropagation();
        if (swipeRafRef.current !== null) {
          cancelAnimationFrame(swipeRafRef.current);
          swipeRafRef.current = null;
        }
        if (pinchBasRef.current) {
          if (e.touches.length < 2) {
            pinchBasRef.current = null;
            if (scaleRef.current <= 1.04) {
              zoomSifirla();
            }
          }
          return;
        }
        if (panBasRef.current) {
          const moved = panBasRef.current.moved;
          panBasRef.current = null;
          if (!moved && e.changedTouches.length === 1) {
            const simdi = Date.now();
            if (simdi - sonDokunRef.current < 280) {
              sonDokunRef.current = 0;
              zoomSifirla();
            } else {
              sonDokunRef.current = simdi;
            }
          }
          return;
        }
        const bas = touchBasRef.current;
        touchBasRef.current = null;
        const wasSwiping = surukleniyor;
        surukleXRef.current = 0;
        setSurukleniyor(false);
        if (!bas) return;
        const t = e.changedTouches[0];
        if (!t) return;
        const dx = t.clientX - bas.x;
        const dy = t.clientY - bas.y;
        const dt = Math.max(1, Date.now() - bas.time);
        const hiz = Math.abs(dx) / dt;
        const genislik = imgContainerRef.current?.clientWidth || window.innerWidth;
        const esik = Math.max(45, genislik * 0.22);
        const gecisTetiklendi =
          coklu &&
          Math.abs(dx) > Math.abs(dy) * 1.1 &&
          (Math.abs(dx) >= esik || (Math.abs(dx) > 25 && hiz > 0.35));

        if (gecisTetiklendi) {
          const hedefIdx =
            dx < 0 && guvenliIdx < aktifGorseller.length - 1
              ? guvenliIdx + 1
              : dx > 0 && guvenliIdx > 0
                ? guvenliIdx - 1
                : guvenliIdx;
          if (seritRef.current) {
            seritRef.current.style.transition = "transform 700ms cubic-bezier(0.32, 0.72, 0, 1)";
            void seritRef.current.offsetWidth;
            seritRef.current.style.transform = `translate3d(-${hedefIdx * 100}%, 0, 0)`;
          }
          if (hedefIdx !== guvenliIdx) {
            setIdx(hedefIdx);
          }
          return;
        }
        if (seritRef.current) {
          seritRef.current.style.transition = "transform 700ms cubic-bezier(0.32, 0.72, 0, 1)";
          void seritRef.current.offsetWidth;
          seritRef.current.style.transform = `translate3d(-${guvenliIdx * 100}%, 0, 0)`;
        }
        if (!wasSwiping && Math.abs(dx) < 10 && Math.abs(dy) < 10) {
          const simdi = Date.now();
          if (simdi - sonDokunRef.current < 280) {
            sonDokunRef.current = 0;
            const yeni = scaleRef.current > 1 ? 1 : 2;
            scaleRef.current = yeni;
            setScale(yeni);
            if (yeni === 1) {
              panRef.current = { x: 0, y: 0 };
              setPan({ x: 0, y: 0 });
            }
          } else {
            sonDokunRef.current = simdi;
          }
        }
      }}
      onTouchCancel={(e) => {
        e.stopPropagation();
        if (swipeRafRef.current !== null) {
          cancelAnimationFrame(swipeRafRef.current);
          swipeRafRef.current = null;
        }
        touchBasRef.current = null;
        pinchBasRef.current = null;
        panBasRef.current = null;
        surukleXRef.current = 0;
        setSurukleniyor(false);
        if (seritRef.current) {
          seritRef.current.style.transition = "transform 700ms cubic-bezier(0.32, 0.72, 0, 1)";
          void seritRef.current.offsetWidth;
          seritRef.current.style.transform = `translate3d(-${guvenliIdx * 100}%, 0, 0)`;
        }
      }}
    >
      {coklu && !varsayilanSayacGizle && (
        <span className="absolute left-4 top-5 z-30 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold tabular-nums text-white backdrop-blur">
          {guvenliIdx + 1} / {aktifGorseller.length}
        </span>
      )}

      {ustKatman && (
        <div
          className="pointer-events-none absolute inset-x-0 top-0 z-20"
          onClick={(e) => e.stopPropagation()}
        >
          {ustKatman(guvenliIdx)}
        </div>
      )}

      <button
        type="button"
        onClick={(e) => kapatBaslat(e)}
        aria-label="Fotoğrafı kapat"
        className="absolute right-4 top-4 z-30 flex min-h-11 min-w-11 items-center justify-center rounded-full bg-black/45 p-2.5 text-white shadow-sm backdrop-blur-sm transition hover:bg-black/60 active:scale-95"
      >
        <X size={22} />
      </button>

      {coklu && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onceki();
            }}
            aria-label="Önceki fotoğraf"
            className="absolute left-3 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur transition hover:bg-white/25 active:scale-95"
          >
            <ChevronLeft size={22} />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              sonraki();
            }}
            aria-label="Sonraki fotoğraf"
            className="absolute right-3 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur transition hover:bg-white/25 active:scale-95"
          >
            <ChevronRight size={22} />
          </button>
        </>
      )}

      {/* DOKUNULMAZ (MASTER_SPEC): LightboxModal yumusak foto gecisi ve swipe animasyonu. */}
      <div
        ref={imgContainerRef}
        className="flex h-full w-full flex-col items-center justify-center overflow-hidden touch-none"
        onDoubleClick={(e) => {
          e.stopPropagation();
          const yeni = scaleRef.current > 1 ? 1 : 2;
          scaleRef.current = yeni;
          setScale(yeni);
          if (yeni === 1) {
            panRef.current = { x: 0, y: 0 };
            setPan({ x: 0, y: 0 });
          }
        }}
        onWheel={(e) => {
          e.stopPropagation();
          const delta = -e.deltaY * 0.0025;
          const yeni = Math.max(1, Math.min(4, Number((scaleRef.current + delta).toFixed(2))));
          scaleRef.current = yeni;
          setScale(yeni);
          const sinirli = sinirliPan(panRef.current.x, panRef.current.y, yeni);
          panRef.current = sinirli;
          setPan(sinirli);
        }}
      >
        <div
          ref={seritRef}
          className="flex h-full w-full items-center will-change-transform"
          style={{
            transform: `translate3d(-${guvenliIdx * 100}%, 0, 0)`,
            transition: surukleniyor ? "none" : "transform 700ms cubic-bezier(0.32, 0.72, 0, 1)",
          }}
        >
          {aktifGorseller.map((gorselUrl, i) => (
            <div key={`${gorselUrl}-${i}`} className="flex h-full w-full shrink-0 items-center justify-center bg-transparent p-0 sm:p-4">
              <div
                style={
                  i === guvenliIdx && (scale !== 1 || pan.x !== 0 || pan.y !== 0 || pinchBasRef.current || panBasRef.current)
                    ? {
                        transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${scale})`,
                        transition: pinchBasRef.current || panBasRef.current ? "none" : "transform 180ms ease-out",
                        transformOrigin: "center center",
                      }
                    : undefined
                }
                className="flex w-full items-center justify-center will-change-transform"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={gorselUrl}
                  alt={coklu ? `${alt} (${i + 1}/${aktifGorseller.length})` : alt}
                  loading="eager"
                  decoding="async"
                  draggable={false}
                  onClick={(e) => e.stopPropagation()}
                  className={`max-h-[90dvh] w-full max-w-full select-none bg-transparent object-contain sm:max-w-[90vw] ${
                    scale > 1 ? "" : "rounded-none sm:rounded-xl"
                  }`}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {altKatman && (
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 z-30"
          onClick={(e) => e.stopPropagation()}
        >
          {altKatman(guvenliIdx)}
        </div>
      )}

      {yeniSekmedeAc && guvenliDisUrl(aktifUrl) && (
        <a
          href={guvenliDisUrl(aktifUrl)!}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => disBaglantiTikla(e, aktifUrl)}
          className="absolute bottom-5 left-1/2 z-30 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur transition hover:bg-white/25"
        >
          <ExternalLink size={13} /> Yeni sekmede aç
        </a>
      )}
    </div>,
    document.body
  );
}
