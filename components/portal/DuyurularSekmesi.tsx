"use client";

import { useState, type RefObject } from "react";
import { Camera, MapPin, Pin } from "lucide-react";
import { zamanOnce } from "@/lib/tarihYardimci";
import { KATEGORI_ETIKET, type Duyuru, type DuyuruKategori } from "@/lib/types";
import PushStatusBar from "@/components/PushStatusBar";
import GeriBildirimKart from "@/components/GeriBildirimKart";
import LightboxModal from "@/components/LightboxModal";
import UzunMetin from "@/components/portal/UzunMetin";
import { PORTAL_FILTRE_SATIR, PORTAL_KAT_STIL, PORTAL_PILL } from "./portalStiller";

export interface DuyurularSekmesiProps {
  duyurularBolumRef: RefObject<HTMLDivElement | null>;
  duyuruFiltre: DuyuruKategori | "tumu";
  onDuyuruFiltreDegistir: (f: DuyuruKategori | "tumu") => void;
  gorunenDuyuru: Duyuru[];
  okunanDuyurular: string[];
  onDuyuruOkunduIsaretle: (id: string) => void;
  guncelMs: number;
  kirikGorseller: Record<string, boolean>;
  onGorselHata: (key: string) => void;
}

export default function DuyurularSekmesi({
  duyurularBolumRef,
  duyuruFiltre,
  onDuyuruFiltreDegistir,
  gorunenDuyuru,
  okunanDuyurular,
  onDuyuruOkunduIsaretle,
  guncelMs,
  kirikGorseller,
  onGorselHata,
}: DuyurularSekmesiProps) {
  const [buyukGorsel, setBuyukGorsel] = useState<{ url: string; alt: string } | null>(null);

  return (
    <div ref={duyurularBolumRef} className="mt-4 scroll-mt-20 pb-24">
      <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-[0.08em] text-[#1e3d32] sm:text-[13px] dark:text-emerald-300">Mahalle Duyuruları</h2>
      <PushStatusBar />
      <div className={PORTAL_FILTRE_SATIR}>
        <button
          type="button"
          onClick={() => onDuyuruFiltreDegistir("tumu")}
          className={`whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-95 ${
            duyuruFiltre === "tumu"
              ? "border-[#EA580C] bg-[#EA580C] text-white shadow-sm"
              : "border-[#EAE5DC] bg-[#FAF8F5] text-[#1B4332] hover:bg-white dark:border-white/10 dark:bg-[#16221C] dark:text-[#FAF8F5] dark:hover:bg-[#1E2E26]"
          }`}
        >
          Tümü
        </button>
        {(Object.entries(KATEGORI_ETIKET) as [DuyuruKategori, string][])
          .filter(([k]) => k !== "kayip_ilan" && k !== "belediye_muhtarlik")
          .sort(([a], [b]) => (a === "acil_kesinti" ? 1 : b === "acil_kesinti" ? -1 : 0))
          .map(([k, ad]) => {
            const aktif = duyuruFiltre === k;
            const stil =
              k === "acil_kesinti"
                ? aktif
                  ? "border-red-600 bg-red-600 text-white"
                  : "border-red-200 bg-red-50/80 text-red-700 dark:border-red-800/60 dark:bg-red-950/50 dark:text-red-300"
                : aktif
                  ? "border-emerald-600 bg-emerald-600 text-white"
                  : "border-emerald-200 bg-emerald-50/80 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300";
            return (
              <button
                key={k}
                type="button"
                onClick={() => onDuyuruFiltreDegistir(k)}
                className={`whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-95 ${stil}`}
              >
                {ad}
              </button>
            );
          })}
      </div>

      {gorunenDuyuru.length === 0 && <p className="text-sm text-slate-500">Bu kategoride aktif duyuru yok.</p>}
      <div className="space-y-3">
        {gorunenDuyuru.map((d) => {
          const st = PORTAL_KAT_STIL[d.kategori];
          const acilMi = d.kategori === "acil_kesinti";
          const isRead = okunanDuyurular.includes(d.id);
          const sabitMi = Boolean(d.is_pinned);
          return (
            <article
              key={d.id}
              onClick={() => onDuyuruOkunduIsaretle(d.id)}
              className={`rounded-3xl border p-4 shadow-[0_4px_20px_rgba(27,67,50,0.06)] ${
                sabitMi
                  ? "border-[#1B4332]/35 bg-[#FAF8F5]/80 dark:border-emerald-500/40 dark:bg-[#1B4332]/25"
                  : "border-[#EAE5DC] bg-white dark:border-white/10 dark:bg-[#16221C]"
              } ${acilMi && !isRead ? "cursor-pointer animate-nefes" : ""}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                {!sabitMi && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${st.rozet}`}>
                      <st.Ikon size={12} /> {KATEGORI_ETIKET[d.kategori]}
                    </span>
                    {d.kurum_adi && <span className="text-[11px] font-semibold text-slate-400">· {d.kurum_adi}</span>}
                  </div>
                )}
                <div className={`flex items-center gap-1.5 ${sabitMi ? "w-full" : "shrink-0"}`}>
                  {sabitMi && (
                    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-[#1B4332]/25 bg-[#1B4332]/10 px-2 py-0.5 text-[10px] font-bold text-[#1B4332] dark:border-emerald-500/30 dark:bg-emerald-500/20 dark:text-emerald-300">
                      <Pin size={10} /> Sabitlendi
                    </span>
                  )}
                  <span className="shrink-0 text-[10px] font-semibold text-slate-400">{zamanOnce(d.created_at, guncelMs)}</span>
                  {sabitMi && (
                    <span
                      aria-label="Sabitlenmiş bildirim"
                      className="ml-auto flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-orange-200/80 bg-orange-100 text-orange-700 dark:border-orange-800/60 dark:bg-orange-950/50 dark:text-orange-300"
                    >
                      <Pin className="h-3.5 w-3.5 rotate-45" />
                    </span>
                  )}
                </div>
              </div>
              <h3 className="mt-1 font-bold text-[#1B4332]">{d.baslik}</h3>
              {sabitMi ? (
                <UzunMetin
                  metin={d.aciklama}
                  satirSiniri={2}
                  sinif="mt-1 text-slate-700 dark:text-stone-300"
                />
              ) : (
                <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-slate-700">{d.aciklama}</p>
              )}
              {d.etkilenen_sokaklar && (
                <p className="mt-2 flex gap-1 text-xs text-slate-600"><MapPin size={13} className="mt-0.5 shrink-0 text-[#EA580C]" />{d.etkilenen_sokaklar}</p>
              )}
              {d.gorsel_url && !kirikGorseller[`duy-${d.id}`] && (
                <button
                  type="button"
                  aria-label="Fotoğrafı büyüt"
                  onClick={(e) => {
                    e.stopPropagation();
                    setBuyukGorsel({ url: d.gorsel_url!, alt: d.baslik });
                  }}
                  className="mt-3 block w-full cursor-pointer overflow-hidden rounded-2xl text-left transition active:scale-[0.99]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={d.gorsel_url}
                    alt={d.baslik}
                    loading="lazy"
                    onError={() => onGorselHata(`duy-${d.id}`)}
                    className="w-full rounded-2xl object-cover"
                  />
                </button>
              )}
              {d.instagram_url && (
                <a href={d.instagram_url} target="_blank" rel="noopener noreferrer" className={`${PORTAL_PILL} mt-2.5 bg-[#1B4332] text-white`}>
                  <Camera size={12} /> Instagram’da Gör
                </a>
              )}
            </article>
          );
        })}
      </div>

      <GeriBildirimKart />

      <LightboxModal
        url={buyukGorsel?.url ?? null}
        alt={buyukGorsel?.alt}
        onKapat={() => setBuyukGorsel(null)}
      />
    </div>
  );
}
