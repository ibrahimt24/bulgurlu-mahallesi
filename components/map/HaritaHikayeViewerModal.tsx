"use client";

import { useEffect, useRef, useState } from "react";
import { Clock, Heart, MapPin, User } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import LightboxModal from "@/components/LightboxModal";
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
  const urls = liste.map((h) => h.fotograf_url);

  const [begenilenler, setBegenilenler] = useState<Record<string, boolean>>({});
  const [begeniSayilari, setBegeniSayilari] = useState<Record<string, number>>({});
  const islemdeRef = useRef<Record<string, boolean>>({});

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

  return (
    <LightboxModal
      url={null}
      urls={urls}
      baslangicIdx={0}
      alt={liste[0]?.kisa_not || "Anlık mahalle fotoğrafı"}
      onKapat={onKapat}
      varsayilanSayacGizle
      ustKatman={(aktifIdx) => {
        const aktif = liste[aktifIdx];
        if (!aktif) return null;
        const gonderen = aktif.gonderen_adi?.trim();
        return (
          <div className="mx-auto w-full max-w-lg bg-gradient-to-b from-black/70 via-black/35 to-transparent px-3 pb-5 pt-3 pr-16">
            {liste.length > 1 && (
              <div className="mb-2.5 flex gap-1">
                {liste.map((h, i) => (
                  <span
                    key={h.id}
                    className={`h-1 flex-1 rounded-full transition-colors ${
                      i === aktifIdx ? "bg-white" : i < aktifIdx ? "bg-white/75" : "bg-white/30"
                    }`}
                  />
                ))}
              </div>
            )}
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full border-2 border-[#EA580C] bg-slate-800">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={aktif.fotograf_url} alt="" className="h-full w-full object-cover" />
              </div>
              <div className="min-w-0">
                <p className="flex items-center gap-1 truncate text-sm font-bold leading-tight text-white">
                  <MapPin size={13} className="shrink-0 text-[#EA580C]" />
                  Anlık Mahalle Fotoğrafı
                </p>
                <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-200">
                  <span className="inline-flex items-center gap-1">
                    <Clock size={11} className="text-orange-400" />
                    {kalanSureMetni(aktif.expires_at)}
                  </span>
                  {gonderen && (
                    <span className="inline-flex items-center gap-1 truncate text-white/85">
                      <User size={11} className="text-white/70" />
                      {gonderen}
                    </span>
                  )}
                </p>
              </div>
            </div>
          </div>
        );
      }}
      altKatman={(aktifIdx) => {
        const aktif = liste[aktifIdx];
        if (!aktif) return null;
        const begendi = Boolean(begenilenler[aktif.id]);
        const sayi = begeniSayilari[aktif.id] ?? (aktif.begeni_sayisi ?? 0);
        return (
          <div className="mx-auto flex w-full max-w-lg flex-col items-end">
            <div className="mb-3 mr-4">
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onTouchStart={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  begeniDegistir(aktif);
                }}
                aria-label={begendi ? "Beğeniyi kaldır" : "Fotoğrafı beğen"}
                aria-pressed={begendi}
                className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/45 px-3 py-1.5 text-xs font-bold tabular-nums text-white shadow-lg backdrop-blur-md transition hover:bg-black/60 active:scale-95"
              >
                <Heart
                  size={15}
                  className={
                    begendi
                      ? "fill-[#EF4444] text-[#EF4444] transition-transform scale-110"
                      : "text-white transition-transform"
                  }
                />
                <span>{sayi}</span>
              </button>
            </div>
            {aktif.kisa_not && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="pointer-events-auto w-full border-t border-white/10 bg-black/70 px-4 pb-[calc(20px+env(safe-area-inset-bottom))] pt-3 backdrop-blur-md"
              >
                <p className="break-words [overflow-wrap:anywhere] text-center text-sm font-medium leading-relaxed text-white">
                  {aktif.kisa_not}
                </p>
              </div>
            )}
          </div>
        );
      }}
    />
  );
}
