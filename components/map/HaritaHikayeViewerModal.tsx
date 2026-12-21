"use client";

import { Clock, MapPin } from "lucide-react";
import LightboxModal from "@/components/LightboxModal";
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
  const liste = hikayeler ?? [];
  const urls = liste.map((h) => h.fotograf_url);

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
                <p className="flex items-center gap-1 text-[11px] text-slate-200">
                  <Clock size={11} className="text-orange-400" />
                  {kalanSureMetni(aktif.expires_at)}
                </p>
              </div>
            </div>
          </div>
        );
      }}
      altKatman={(aktifIdx) => {
        const aktif = liste[aktifIdx];
        if (!aktif?.kisa_not) return null;
        return (
          <div className="pointer-events-auto mx-auto w-full max-w-lg border-t border-white/10 bg-black/70 px-4 pb-[calc(20px+env(safe-area-inset-bottom))] pt-3 backdrop-blur-md">
            <p className="break-words [overflow-wrap:anywhere] text-center text-sm font-medium leading-relaxed text-white">
              {aktif.kisa_not}
            </p>
          </div>
        );
      }}
    />
  );
}
