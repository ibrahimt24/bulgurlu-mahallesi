"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, Clock, Heart, User, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useScrollLock } from "@/lib/scrollLock";
import type { HaritaHikayesi } from "@/lib/types";

const BEGENI_STORAGE_KEY = "bulgurlu_harita_hikaye_begeniler";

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

  const [begenilenler, setBegenilenler] = useState<Record<string, boolean>>({});
  const [begeniSayilari, setBegeniSayilari] = useState<Record<string, number>>({});
  const [aktifIdx, setAktifIdx] = useState(0);
  const islemdeRef = useRef<Record<string, boolean>>({});
  const touchBasXRef = useRef<number | null>(null);

  useScrollLock(liste.length > 0);

  useEffect(() => {
    setAktifIdx(0);
  }, [hikayeler]);

  useEffect(() => {
    if (liste.length === 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onKapat();
      else if (e.key === "ArrowLeft" && liste.length > 1) {
        setAktifIdx((i) => (i > 0 ? i - 1 : liste.length - 1));
      } else if (e.key === "ArrowRight" && liste.length > 1) {
        setAktifIdx((i) => (i < liste.length - 1 ? i + 1 : 0));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [liste.length, onKapat]);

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

  if (liste.length === 0 || typeof document === "undefined") return null;

  const guvenliIdx = Math.min(aktifIdx, liste.length - 1);
  const aktif = liste[guvenliIdx];
  const gonderen = aktif.gonderen_adi?.trim();
  const begendi = Boolean(begenilenler[aktif.id]);
  const sayi = begeniSayilari[aktif.id] ?? (aktif.begeni_sayisi ?? 0);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Anlık Mahalle Fotoğrafı"
      onClick={onKapat}
      className="fixed inset-0 z-[100000] flex items-center justify-center bg-black/50 p-3 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        onTouchStart={(e) => {
          touchBasXRef.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (touchBasXRef.current === null || liste.length <= 1) return;
          const fark = (e.changedTouches[0]?.clientX ?? touchBasXRef.current) - touchBasXRef.current;
          touchBasXRef.current = null;
          if (fark > 48) {
            setAktifIdx((i) => (i > 0 ? i - 1 : liste.length - 1));
          } else if (fark < -48) {
            setAktifIdx((i) => (i < liste.length - 1 ? i + 1 : 0));
          }
        }}
        className="relative max-h-[88dvh] max-w-[92vw] overflow-hidden rounded-3xl shadow-2xl sm:max-w-[440px]"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={aktif.fotograf_url}
          alt={aktif.kisa_not || "Anlık mahalle fotoğrafı"}
          className="block h-auto max-h-[88dvh] w-full select-none object-contain"
        />

        {liste.length > 1 && (
          <>
            <div className="absolute inset-x-3 top-2 z-20 flex gap-1">
              {liste.map((h, i) => (
                <span
                  key={h.id}
                  className={`h-1 flex-1 rounded-full transition-colors ${
                    i === guvenliIdx ? "bg-white" : i < guvenliIdx ? "bg-white/75" : "bg-white/30"
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => setAktifIdx((i) => (i > 0 ? i - 1 : liste.length - 1))}
              aria-label="Önceki fotoğraf"
              className="absolute left-3 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md transition hover:bg-black/65 active:scale-95"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              type="button"
              onClick={() => setAktifIdx((i) => (i < liste.length - 1 ? i + 1 : 0))}
              aria-label="Sonraki fotoğraf"
              className="absolute right-3 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md transition hover:bg-black/65 active:scale-95"
            >
              <ChevronRight size={20} />
            </button>
          </>
        )}

        {/* Üst sol rozet */}
        <div
          className={`absolute left-3 z-10 inline-flex max-w-[calc(100%-64px)] items-center gap-2 rounded-full bg-black/50 py-1 pl-1.5 pr-3 text-white shadow-sm backdrop-blur-md ${
            liste.length > 1 ? "top-5" : "top-3"
          }`}
        >
          <div className="h-7 w-7 shrink-0 overflow-hidden rounded-full border border-[#EA580C] bg-slate-800">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={aktif.fotograf_url} alt="" className="h-full w-full object-cover" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-bold leading-tight text-white">
              Anlık Mahalle Fotoğrafı
            </p>
            <p className="flex items-center gap-1 text-[10px] text-white/85">
              <Clock size={10} className="shrink-0 text-orange-400" />
              <span className="truncate">{kalanSureMetni(aktif.expires_at)}</span>
            </p>
          </div>
        </div>

        {/* Üst sağ kapatma rozeti */}
        <button
          type="button"
          onClick={onKapat}
          aria-label="Fotoğrafı kapat"
          className={`absolute right-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/50 text-white shadow-sm backdrop-blur-md transition hover:bg-black/65 active:scale-95 ${
            liste.length > 1 ? "top-5" : "top-3"
          }`}
        >
          <X size={18} />
        </button>

        {/* Alt cam rozetler */}
        <div className="absolute inset-x-3 bottom-3 z-10 flex flex-col gap-2">
          {aktif.kisa_not && (
            <p className="max-w-[95%] self-center break-words [overflow-wrap:anywhere] rounded-2xl bg-black/55 px-3.5 py-1.5 text-center text-sm font-medium leading-snug text-white shadow-sm backdrop-blur-md">
              {aktif.kisa_not}
            </p>
          )}
          <div className="flex items-center justify-between gap-2">
            {gonderen ? (
              <span className="inline-flex max-w-[75%] items-center gap-1.5 rounded-full bg-black/50 px-3 py-1.5 text-sm font-semibold text-white shadow-sm backdrop-blur-md">
                <User className="h-4 w-4 shrink-0 text-orange-400" />
                <span className="truncate">{gonderen}</span>
              </span>
            ) : (
              <span />
            )}
            <button
              type="button"
              onClick={() => begeniDegistir(aktif)}
              aria-label={begendi ? "Beğeniyi kaldır" : "Fotoğrafı beğen"}
              aria-pressed={begendi}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-black/50 px-3 py-1.5 text-xs font-bold tabular-nums text-white shadow-sm backdrop-blur-md transition hover:bg-black/65 active:scale-95"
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
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
