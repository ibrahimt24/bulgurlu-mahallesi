"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, Clock, Eye, Heart, MapPin, User, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useScrollLock } from "@/lib/scrollLock";
import type { HaritaHikayesi } from "@/lib/types";

const BEGENI_STORAGE_KEY = "bulgurlu_harita_hikaye_begeniler";
const GORUNTULEME_STORAGE_KEY = "goruntulenen_hikayeler";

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
  const liste = hikayeler ?? [];
  const acik = liste.length > 0;
  const listeKey = liste.map((h) => h.id).join("\n");

  const [begenilenler, setBegenilenler] = useState<Record<string, boolean>>({});
  const [begeniSayilari, setBegeniSayilari] = useState<Record<string, number>>({});
  const [goruntulemeSayilari, setGoruntulemeSayilari] = useState<Record<string, number>>({});
  const [aktifIdx, setAktifIdx] = useState(0);
  const [kapaniyor, setKapaniyor] = useState(false);
  const [gorunenListe, setGorunenListe] = useState<HaritaHikayesi[]>(liste);
  const [scale, setScale] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoomAktif, setZoomAktif] = useState(false);

  const islemdeRef = useRef<Record<string, boolean>>({});
  const goruntulendiRef = useRef<Record<string, boolean>>({});
  const goruntulemeIsleniyorRef = useRef<Record<string, boolean>>({});
  const touchBasXRef = useRef<number | null>(null);
  const kapanisTimerRef = useRef<number | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const scaleRef = useRef(1);
  const panRef = useRef({ x: 0, y: 0 });
  const pinchBasRef = useRef<{ dist: number; startScale: number } | null>(null);
  const panBasRef = useRef<{ x: number; y: number; startX: number; startY: number; moved: boolean } | null>(null);
  const sonTapRef = useRef<{ time: number; x: number; y: number } | null>(null);

  const sinirliPan = useCallback((nx: number, ny: number, s: number) => {
    if (s <= 1) return { x: 0, y: 0 };
    const rect = cardRef.current?.getBoundingClientRect();
    const maxX = ((rect?.width ?? window.innerWidth) * (s - 1)) / 2;
    const maxY = ((rect?.height ?? window.innerHeight) * (s - 1)) / 2;
    return {
      x: Math.max(-maxX, Math.min(maxX, nx)),
      y: Math.max(-maxY, Math.min(maxY, ny)),
    };
  }, []);

  const zoomSifirla = useCallback(() => {
    scaleRef.current = 1;
    panRef.current = { x: 0, y: 0 };
    pinchBasRef.current = null;
    panBasRef.current = null;
    setZoomAktif(false);
    setScale(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const ciftDokunZoom = useCallback(
    (clientX: number, clientY: number) => {
      if (scaleRef.current > 1.05) {
        zoomSifirla();
        return;
      }
      const yeniScale = 2;
      scaleRef.current = yeniScale;
      setScale(yeniScale);
      const rect = cardRef.current?.getBoundingClientRect();
      if (rect) {
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const sinirli = sinirliPan((cx - clientX) * (yeniScale - 1), (cy - clientY) * (yeniScale - 1), yeniScale);
        panRef.current = sinirli;
        setPan(sinirli);
      } else {
        panRef.current = { x: 0, y: 0 };
        setPan({ x: 0, y: 0 });
      }
    },
    [sinirliPan, zoomSifirla]
  );

  const aktifListe = acik ? liste : gorunenListe;
  useScrollLock(aktifListe.length > 0);

  useEffect(() => {
    zoomSifirla();
  }, [aktifIdx, hikayeler, acik, zoomSifirla]);

  useEffect(() => {
    const el = cardRef.current;
    if (!el || aktifListe.length === 0) return;
    const onNativeTouch = (e: TouchEvent) => {
      if (e.touches.length >= 2) e.preventDefault();
    };
    const onGesture = (e: Event) => e.preventDefault();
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
  }, [aktifListe.length]);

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
      setGorunenListe(liste);
    } else if (gorunenListe.length > 0 && !kapaniyor) {
      const azaltilmis = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      if (azaltilmis) {
        setGorunenListe([]);
        return;
      }
      setKapaniyor(true);
      kapanisTimerRef.current = window.setTimeout(() => {
        kapanisTimerRef.current = null;
        setKapaniyor(false);
        setGorunenListe([]);
      }, 350);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [acik, listeKey]);

  const kapatBaslat = () => {
    if (kapaniyor) return;
    if (kapanisTimerRef.current !== null) {
      window.clearTimeout(kapanisTimerRef.current);
    }
    const azaltilmis =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (azaltilmis) {
      setKapaniyor(false);
      setGorunenListe([]);
      onKapat();
      return;
    }
    setKapaniyor(true);
    kapanisTimerRef.current = window.setTimeout(() => {
      kapanisTimerRef.current = null;
      setKapaniyor(false);
      setGorunenListe([]);
      onKapat();
    }, 350);
  };

  useEffect(() => {
    setAktifIdx(0);
  }, [hikayeler]);

  useEffect(() => {
    if (aktifListe.length === 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") kapatBaslat();
      else if (e.key === "ArrowLeft" && aktifListe.length > 1) {
        setAktifIdx((i) => (i > 0 ? i - 1 : aktifListe.length - 1));
      } else if (e.key === "ArrowRight" && aktifListe.length > 1) {
        setAktifIdx((i) => (i < aktifListe.length - 1 ? i + 1 : 0));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aktifListe.length, kapaniyor, onKapat]);

  useEffect(() => {
    try {
      const ham = localStorage.getItem(BEGENI_STORAGE_KEY);
      if (ham) {
        const parsed = JSON.parse(ham);
        if (parsed && typeof parsed === "object") {
          setBegenilenler(parsed as Record<string, boolean>);
        }
      }
    } catch {
      // yoksay
    }
    try {
      const hamGor = localStorage.getItem(GORUNTULEME_STORAGE_KEY);
      if (hamGor) {
        const parsed = JSON.parse(hamGor);
        if (Array.isArray(parsed)) {
          const map: Record<string, boolean> = {};
          for (const id of parsed) {
            if (typeof id === "string") map[id] = true;
          }
          goruntulendiRef.current = map;
        } else if (parsed && typeof parsed === "object") {
          goruntulendiRef.current = parsed as Record<string, boolean>;
        }
      }
    } catch {
      // yoksay
    }
  }, []);

  useEffect(() => {
    setBegeniSayilari((prev) => {
      const yeni: Record<string, number> = {};
      for (const [id, sayi] of Object.entries(prev)) {
        if (islemdeRef.current[id]) {
          yeni[id] = sayi;
        }
      }
      return yeni;
    });
  }, [hikayeler]);

  const begeniDegistir = async (aktif: HaritaHikayesi) => {
    if (islemdeRef.current[aktif.id]) return;
    islemdeRef.current[aktif.id] = true;

    const oncekiBegendi = Boolean(begenilenler[aktif.id]);
    const delta = oncekiBegendi ? -1 : 1;
    const mevcutSayi = begeniSayilari[aktif.id] ?? (aktif.begeni_sayisi ?? 0);
    const yeniSayi = Math.max(0, mevcutSayi + delta);

    setBegenilenler((prev) => {
      const guncel = { ...prev, [aktif.id]: !oncekiBegendi };
      if (!guncel[aktif.id]) delete guncel[aktif.id];
      try {
        localStorage.setItem(BEGENI_STORAGE_KEY, JSON.stringify(guncel));
      } catch {
        // yoksay
      }
      return guncel;
    });
    setBegeniSayilari((prev) => ({ ...prev, [aktif.id]: yeniSayi }));

    try {
      const { data, error } = await createClient().rpc("harita_hikaye_begeni_guncelle", {
        p_hikaye_id: aktif.id,
        p_delta: delta,
      });
      if (error) throw error;
      if (typeof data === "number") {
        setBegeniSayilari((prev) => ({ ...prev, [aktif.id]: data }));
      }
    } catch {
      setBegenilenler((prev) => {
        const geri = { ...prev, [aktif.id]: oncekiBegendi };
        if (!oncekiBegendi) delete geri[aktif.id];
        try {
          localStorage.setItem(BEGENI_STORAGE_KEY, JSON.stringify(geri));
        } catch {
          // yoksay
        }
        return geri;
      });
      setBegeniSayilari((prev) => ({ ...prev, [aktif.id]: mevcutSayi }));
    } finally {
      islemdeRef.current[aktif.id] = false;
    }
  };

  const aktifHikayeId =
    acik && !kapaniyor && aktifListe.length > 0
      ? aktifListe[Math.min(aktifIdx, aktifListe.length - 1)]?.id ?? null
      : null;

  useEffect(() => {
    if (
      !aktifHikayeId ||
      goruntulendiRef.current[aktifHikayeId] ||
      goruntulemeIsleniyorRef.current[aktifHikayeId]
    ) {
      return;
    }

    const timer = window.setTimeout(async () => {
      if (
        goruntulendiRef.current[aktifHikayeId] ||
        goruntulemeIsleniyorRef.current[aktifHikayeId]
      ) {
        return;
      }
      goruntulemeIsleniyorRef.current[aktifHikayeId] = true;
      try {
        const { data, error } = await createClient().rpc("increment_hikaye_goruntuleme", {
          p_hikaye_id: aktifHikayeId,
        });
        if (error) {
          console.error("[HaritaHikayeViewer] increment_hikaye_goruntuleme hatası:", error);
          return;
        }
        const yeniSayi = typeof data === "number" ? data : Number(data);
        if (!Number.isFinite(yeniSayi)) {
          console.error("[HaritaHikayeViewer] increment_hikaye_goruntuleme beklenmeyen yanıt:", data);
          return;
        }
        goruntulendiRef.current[aktifHikayeId] = true;
        try {
          localStorage.setItem(
            GORUNTULEME_STORAGE_KEY,
            JSON.stringify(Object.keys(goruntulendiRef.current))
          );
        } catch {
          // yoksay
        }
        setGoruntulemeSayilari((prev) => ({ ...prev, [aktifHikayeId]: yeniSayi }));
      } catch (err) {
        console.error("[HaritaHikayeViewer] increment_hikaye_goruntuleme istisnası:", err);
      } finally {
        goruntulemeIsleniyorRef.current[aktifHikayeId] = false;
      }
    }, 1500);

    return () => {
      window.clearTimeout(timer);
    };
  }, [aktifHikayeId]);

  if (aktifListe.length === 0 || typeof document === "undefined") return null;

  const guvenliIdx = Math.min(aktifIdx, aktifListe.length - 1);
  const aktif = aktifListe[guvenliIdx];
  const gonderen = aktif.gonderen_adi?.trim();
  const begendi = Boolean(begenilenler[aktif.id]);
  const sayi = begeniSayilari[aktif.id] ?? (aktif.begeni_sayisi ?? 0);
  const goruntulemeSayisi = Math.max(
    goruntulemeSayilari[aktif.id] ?? 0,
    aktif.goruntuleme_sayisi ?? 0
  );

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Anlık Mahalle Fotoğrafı"
      data-closing={kapaniyor ? "true" : undefined}
      onClick={kapatBaslat}
      className="fixed inset-0 z-[100000] flex items-center justify-center bg-black/45 backdrop-blur-md sm:p-4"
    >
      <div
        ref={cardRef}
        onClick={(e) => e.stopPropagation()}
        onContextMenu={(e) => e.preventDefault()}
        onDoubleClick={(e) => {
          e.stopPropagation();
          ciftDokunZoom(e.clientX, e.clientY);
        }}
        onPointerDown={(e) => {
          if (e.pointerType === "touch" || scaleRef.current <= 1.01) return;
          e.stopPropagation();
          panBasRef.current = {
            x: e.clientX,
            y: e.clientY,
            startX: panRef.current.x,
            startY: panRef.current.y,
            moved: false,
          };
          setZoomAktif(true);
        }}
        onPointerMove={(e) => {
          if (e.pointerType === "touch" || scaleRef.current <= 1.01 || !panBasRef.current) return;
          const dx = e.clientX - panBasRef.current.x;
          const dy = e.clientY - panBasRef.current.y;
          if (Math.abs(dx) > 3 || Math.abs(dy) > 3) panBasRef.current.moved = true;
          const sinirli = sinirliPan(panBasRef.current.startX + dx, panBasRef.current.startY + dy, scaleRef.current);
          panRef.current = sinirli;
          setPan(sinirli);
        }}
        onPointerUp={(e) => {
          if (e.pointerType === "touch") return;
          panBasRef.current = null;
          setZoomAktif(false);
        }}
        onPointerCancel={() => {
          panBasRef.current = null;
          setZoomAktif(false);
        }}
        onTouchStart={(e) => {
          if (e.touches.length >= 2) {
            const t1 = e.touches[0];
            const t2 = e.touches[1];
            const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
            pinchBasRef.current = { dist: Math.max(1, dist), startScale: scaleRef.current };
            panBasRef.current = null;
            touchBasXRef.current = null;
            setZoomAktif(true);
            return;
          }
          const t = e.touches[0];
          if (!t) return;
          if (scaleRef.current > 1.01) {
            panBasRef.current = {
              x: t.clientX,
              y: t.clientY,
              startX: panRef.current.x,
              startY: panRef.current.y,
              moved: false,
            };
            touchBasXRef.current = null;
            setZoomAktif(true);
            return;
          }
          panBasRef.current = null;
          touchBasXRef.current = t.clientX;
        }}
        onTouchMove={(e) => {
          if (e.touches.length >= 2 && pinchBasRef.current) {
            const t1 = e.touches[0];
            const t2 = e.touches[1];
            const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
            const yeniScale = Math.max(
              1,
              Math.min(3, Number((pinchBasRef.current.startScale * (dist / pinchBasRef.current.dist)).toFixed(3)))
            );
            scaleRef.current = yeniScale;
            setScale(yeniScale);
            const sinirli = sinirliPan(panRef.current.x, panRef.current.y, yeniScale);
            panRef.current = sinirli;
            setPan(sinirli);
            return;
          }
          const t = e.touches[0];
          if (!t || scaleRef.current <= 1.01 || !panBasRef.current) return;
          const dx = t.clientX - panBasRef.current.x;
          const dy = t.clientY - panBasRef.current.y;
          if (Math.abs(dx) > 4 || Math.abs(dy) > 4) panBasRef.current.moved = true;
          const sinirli = sinirliPan(panBasRef.current.startX + dx, panBasRef.current.startY + dy, scaleRef.current);
          panRef.current = sinirli;
          setPan(sinirli);
        }}
        onTouchEnd={(e) => {
          setZoomAktif(false);
          if (pinchBasRef.current) {
            pinchBasRef.current = null;
            if (scaleRef.current < 1.05) zoomSifirla();
            return;
          }
          if (scaleRef.current > 1.01) {
            const panInfo = panBasRef.current;
            panBasRef.current = null;
            const t = e.changedTouches[0];
            if (t && panInfo && !panInfo.moved) {
              const simdi = Date.now();
              if (
                sonTapRef.current &&
                simdi - sonTapRef.current.time < 280 &&
                Math.hypot(t.clientX - sonTapRef.current.x, t.clientY - sonTapRef.current.y) < 40
              ) {
                sonTapRef.current = null;
                zoomSifirla();
              } else {
                sonTapRef.current = { time: simdi, x: t.clientX, y: t.clientY };
              }
            }
            return;
          }
          const t = e.changedTouches[0];
          const startX = touchBasXRef.current;
          touchBasXRef.current = null;
          if (startX !== null && t) {
            const fark = t.clientX - startX;
            if (Math.abs(fark) > 48 && aktifListe.length > 1) {
              if (fark > 48) setAktifIdx((i) => (i > 0 ? i - 1 : aktifListe.length - 1));
              else setAktifIdx((i) => (i < aktifListe.length - 1 ? i + 1 : 0));
              return;
            }
            if (Math.abs(fark) <= 12) {
              const simdi = Date.now();
              if (
                sonTapRef.current &&
                simdi - sonTapRef.current.time < 280 &&
                Math.hypot(t.clientX - sonTapRef.current.x, t.clientY - sonTapRef.current.y) < 40
              ) {
                sonTapRef.current = null;
                ciftDokunZoom(t.clientX, t.clientY);
              } else {
                sonTapRef.current = { time: simdi, x: t.clientX, y: t.clientY };
              }
            }
          }
        }}
        onTouchCancel={() => {
          touchBasXRef.current = null;
          pinchBasRef.current = null;
          panBasRef.current = null;
          setZoomAktif(false);
        }}
        className="relative aspect-[9/16] h-[88dvh] max-h-[820px] max-w-[92vw] overflow-hidden rounded-3xl bg-neutral-900 shadow-2xl touch-none"
      >
        {/* Bulanık arka plan katmanı */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={aktif.fotograf_url}
          alt=""
          aria-hidden="true"
          draggable={false}
          className="pointer-events-none absolute inset-0 h-full w-full scale-110 select-none object-cover opacity-60 blur-2xl"
        />

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={aktif.fotograf_url}
          alt={aktif.kisa_not || "Anlık mahalle fotoğrafı"}
          draggable={false}
          className="relative z-[1] block h-full w-full select-none object-contain will-change-transform"
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${scale})`,
            transition: zoomAktif ? "none" : "transform 200ms cubic-bezier(0.22, 1, 0.36, 1)",
            transformOrigin: "center center",
          }}
        />

        {aktifListe.length > 1 && (
          <>
            <div className="absolute inset-x-3 top-[calc(8px+env(safe-area-inset-top))] z-20 flex gap-1">
              {aktifListe.map((h, i) => (
                <span
                  key={h.id}
                  className={`h-1 flex-1 rounded-full transition-colors ${
                    i === guvenliIdx ? "bg-white" : i < guvenliIdx ? "bg-white/75" : "bg-white/35"
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => setAktifIdx((i) => (i > 0 ? i - 1 : aktifListe.length - 1))}
              aria-label="Önceki fotoğraf"
              className="absolute left-3 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-white/25 text-white shadow-sm backdrop-blur-md transition hover:bg-white/35 active:scale-95"
            >
              <ChevronLeft size={20} className="drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]" />
            </button>
            <button
              type="button"
              onClick={() => setAktifIdx((i) => (i < aktifListe.length - 1 ? i + 1 : 0))}
              aria-label="Sonraki fotoğraf"
              className="absolute right-3 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-white/25 text-white shadow-sm backdrop-blur-md transition hover:bg-white/35 active:scale-95"
            >
              <ChevronRight size={20} className="drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]" />
            </button>
          </>
        )}

        {/* Üst sol grup */}
        <div
          className={`absolute left-4 z-10 flex max-w-[calc(100%-80px)] flex-col items-start gap-3.5 sm:left-5 ${
            aktifListe.length > 1
              ? "top-[calc(24px+env(safe-area-inset-top))] sm:top-6"
              : "top-[calc(16px+env(safe-area-inset-top))] sm:top-5"
          }`}
        >
          <div className="inline-flex max-w-full items-center gap-2.5 rounded-full border border-white/35 bg-black/25 py-1.5 pl-2 pr-4 text-white shadow-sm backdrop-blur-md">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-orange-500 bg-orange-500/20 text-base font-bold text-white">
              {gonderen ? (
                gonderen.charAt(0).toLocaleUpperCase("tr-TR")
              ) : (
                <MapPin className="h-4 w-4 text-orange-400" />
              )}
            </div>
            <div className="min-w-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.55)]">
              <p className="truncate text-sm font-bold leading-tight text-white">
                Anlık Mahalle Fotoğrafı
              </p>
              <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-white/95">
                <Clock className="h-3.5 w-3.5 shrink-0 text-orange-400" />
                <span className="truncate">{kalanSureMetni(aktif.expires_at)}</span>
              </p>
            </div>
          </div>
          {gonderen && (
            <span className="inline-flex max-w-full items-center gap-2 rounded-full border border-white/30 bg-black/25 px-4 py-1.5 text-sm font-semibold text-white shadow-sm backdrop-blur-md drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]">
              <User className="h-4 w-4 shrink-0 text-orange-400" />
              <span className="truncate">{gonderen}</span>
            </span>
          )}
        </div>

        {/* Üst sağ kapatma rozeti */}
        <button
          type="button"
          onClick={kapatBaslat}
          aria-label="Fotoğrafı kapat"
          className={`absolute right-4 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-white/30 bg-white/25 text-white shadow-sm backdrop-blur-md transition hover:bg-white/35 active:scale-95 sm:right-5 ${
            aktifListe.length > 1
              ? "top-[calc(24px+env(safe-area-inset-top))] sm:top-6"
              : "top-[calc(16px+env(safe-area-inset-top))] sm:top-5"
          }`}
        >
          <X size={18} className="drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]" />
        </button>

        {/* Alt cam rozetler (sol: açıklama, sağ: beğeni) */}
        <div className="absolute inset-x-4 bottom-[calc(16px+env(safe-area-inset-bottom))] z-10 flex items-end justify-between gap-2 sm:inset-x-5 sm:bottom-5">
          <div className="flex min-w-0 max-w-[78%] flex-col items-start">
            {aktif.kisa_not && (
              <p className="max-w-full break-words [overflow-wrap:anywhere] rounded-2xl border border-white/30 bg-black/25 px-3.5 py-1.5 text-left text-sm font-medium leading-snug text-white shadow-sm backdrop-blur-md drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]">
                {aktif.kisa_not}
              </p>
            )}
          </div>
          <div
            className="flex shrink-0 flex-col items-end gap-1.5"
            onPointerDown={(e) => e.stopPropagation()}
            onPointerUp={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            onTouchMove={(e) => e.stopPropagation()}
            onTouchEnd={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => begeniDegistir(aktif)}
              aria-label={begendi ? "Beğeniyi kaldır" : "Fotoğrafı beğen"}
              aria-pressed={begendi}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-white/30 bg-black/25 px-3 text-sm font-semibold tabular-nums text-white shadow-sm backdrop-blur-md drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)] transition hover:bg-black/35 active:scale-95"
            >
              <Heart
                size={15}
                className={
                  begendi
                    ? "scale-110 fill-[#EF4444] text-[#EF4444] transition-transform"
                    : "text-white transition-transform"
                }
              />
              <span>{sayi}</span>
            </button>
            <span
              aria-label={`${goruntulemeSayisi} görüntülenme`}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-white/30 bg-black/25 px-3 text-xs font-semibold tabular-nums text-white shadow-sm backdrop-blur-md drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]"
            >
              <Eye size={14} className="shrink-0 text-white" />
              <span>{goruntulemeSayisi}</span>
            </span>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
