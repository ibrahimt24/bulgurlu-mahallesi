"use client";

import { useEffect, useRef, useState } from "react";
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
}: {
  url: string | null;
  urls?: string[] | null;
  baslangicIdx?: number;
  alt?: string;
  onKapat: () => void;
  yeniSekmedeAc?: boolean;
}) {
  const gorseller =
    urls && urls.length > 0 ? urls : url ? [url] : [];
  const acik = gorseller.length > 0;
  useScrollLock(acik);

  const [idx, setIdx] = useState(baslangicIdx);
  const [surukleX, setSurukleX] = useState(0);
  const [surukleniyor, setSurukleniyor] = useState(false);
  const [kapaniyor, setKapaniyor] = useState(false);
  const [gorunenGorseller, setGorunenGorseller] = useState<string[]>(gorseller);
  const touchBasRef = useRef<{ x: number; y: number } | null>(null);
  const kapanisTimerRef = useRef<number | null>(null);
  const gorsellerKey = gorseller.join("\n");

  useEffect(() => {
    return () => {
      if (kapanisTimerRef.current !== null) {
        window.clearTimeout(kapanisTimerRef.current);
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
      }, 350);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [acik, gorsellerKey]);

  const kapatBaslat = () => {
    if (kapaniyor) return;
    if (kapanisTimerRef.current !== null) {
      window.clearTimeout(kapanisTimerRef.current);
    }
    setKapaniyor(true);
    kapanisTimerRef.current = window.setTimeout(() => {
      kapanisTimerRef.current = null;
      setKapaniyor(false);
      setGorunenGorseller([]);
      onKapat();
    }, 350);
  };

  useEffect(() => {
    setIdx(Math.min(Math.max(0, baslangicIdx), Math.max(0, gorseller.length - 1)));
    setSurukleX(0);
    setSurukleniyor(false);
  }, [url, urls, baslangicIdx, gorseller.length]);

  useEffect(() => {
    if (!acik || gorseller.length <= 1) return;
    for (const u of gorseller) {
      const img = new Image();
      img.src = u;
    }
  }, [acik, gorseller]);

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
      role="dialog"
      aria-modal="true"
      aria-label="Fotoğraf önizleme"
      data-no-swipe="true"
      data-closing={kapaniyor ? "true" : undefined}
      className="fixed inset-0 z-[9998] flex flex-col items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
      onClick={kapatBaslat}
      onTouchStart={(e) => {
        e.stopPropagation();
        const t = e.touches[0];
        touchBasRef.current = t ? { x: t.clientX, y: t.clientY } : null;
      }}
      onTouchMove={(e) => {
        e.stopPropagation();
        const bas = touchBasRef.current;
        if (!bas || !coklu) return;
        const t = e.touches[0];
        if (!t) return;
        const dx = t.clientX - bas.x;
        const dy = t.clientY - bas.y;
        if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
          setSurukleniyor(true);
          setSurukleX(dx);
        }
      }}
      onTouchEnd={(e) => {
        e.stopPropagation();
        const bas = touchBasRef.current;
        touchBasRef.current = null;
        setSurukleniyor(false);
        setSurukleX(0);
        if (!bas || !coklu) return;
        const t = e.changedTouches[0];
        if (!t) return;
        const dx = t.clientX - bas.x;
        const dy = t.clientY - bas.y;
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.2) {
          if (dx < 0) sonraki();
          else onceki();
        }
      }}
      onTouchCancel={(e) => {
        e.stopPropagation();
        touchBasRef.current = null;
        setSurukleniyor(false);
        setSurukleX(0);
      }}
    >
      {coklu && (
        <span className="absolute left-4 top-5 z-10 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold tabular-nums text-white backdrop-blur">
          {guvenliIdx + 1} / {aktifGorseller.length}
        </span>
      )}

      <button
        type="button"
        onClick={kapatBaslat}
        aria-label="Fotoğrafı kapat"
        className="absolute right-4 top-4 z-10 flex min-h-11 min-w-11 items-center justify-center rounded-full bg-white/15 p-2.5 text-white backdrop-blur transition hover:bg-white/25 active:scale-95"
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
            className="absolute left-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur transition hover:bg-white/25 active:scale-95"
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
            className="absolute right-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur transition hover:bg-white/25 active:scale-95"
          >
            <ChevronRight size={22} />
          </button>
        </>
      )}

      {/* DOKUNULMAZ (MASTER_SPEC): LightboxModal yumusak foto gecisi ve swipe animasyonu. */}
      <div
        className="flex w-full max-w-full flex-col items-center overflow-hidden touch-pan-y"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={`flex w-full items-center ${
            surukleniyor ? "transition-none" : "transition-transform duration-300 ease-out"
          }`}
          style={{
            transform: `translateX(calc(-${guvenliIdx * 100}% + ${surukleX}px))`,
            willChange: "transform",
          }}
        >
          {aktifGorseller.map((gorselUrl, i) => (
            <div key={`${gorselUrl}-${i}`} className="flex w-full shrink-0 items-center justify-center px-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={gorselUrl}
                alt={coklu ? `${alt} (${i + 1}/${aktifGorseller.length})` : alt}
                loading="eager"
                decoding="async"
                draggable={false}
                className="max-h-[85dvh] max-w-full select-none rounded-lg object-contain shadow-2xl"
              />
            </div>
          ))}
        </div>
        {yeniSekmedeAc && guvenliDisUrl(aktifUrl) && (
          <a
            href={guvenliDisUrl(aktifUrl)!}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => disBaglantiTikla(e, aktifUrl)}
            className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-white/25"
          >
            <ExternalLink size={13} /> Yeni sekmede aç
          </a>
        )}
      </div>
    </div>,
    document.body
  );
}
