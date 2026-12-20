"use client";

import { ExternalLink, MapPin, MessageCircle, Phone, Sparkles, Tag } from "lucide-react";
import { ESNAF_ETIKET, haritaAra, instagramUrlOlustur, waLink, type Esnaf, type EsnafKategori } from "@/lib/types";
import { PORTAL_FILTRE_SATIR, PORTAL_KART, PORTAL_PILL } from "./portalStiller";

export interface EsnafSekmesiProps {
  esnafFiltre: EsnafKategori | "tumu";
  onEsnafFiltreDegistir: (f: EsnafKategori | "tumu") => void;
  gorunenEsnaf: Esnaf[];
  sponsorluEsnaf: Esnaf[];
  standartEsnaf: Esnaf[];
  kirikGorseller: Record<string, boolean>;
  onGorselHata: (key: string) => void;
  onEsnafSec: (x: Esnaf) => void;
}

export default function EsnafSekmesi({
  esnafFiltre,
  onEsnafFiltreDegistir,
  gorunenEsnaf,
  sponsorluEsnaf,
  standartEsnaf,
  kirikGorseller,
  onGorselHata,
  onEsnafSec,
}: EsnafSekmesiProps) {
  return (
    <div className="mt-4">
      <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-[0.08em] text-[#1e3d32] sm:text-[13px] dark:text-emerald-300">Esnaf &amp; Acil Hizmet Rehberi</h2>
      <div className={PORTAL_FILTRE_SATIR}>
        <button
          type="button"
          onClick={() => onEsnafFiltreDegistir("tumu")}
          className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-95 ${
            esnafFiltre === "tumu" ? "border-[#EA580C] bg-[#EA580C] text-white" : "border-[#EAE5DC] bg-white text-[#1B4332]"
          }`}
        >
          Tümü
        </button>
        {(Object.entries(ESNAF_ETIKET) as [EsnafKategori, string][]).map(([k, ad]) => (
          <button
            key={k}
            type="button"
            onClick={() => onEsnafFiltreDegistir(k)}
            className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-95 ${
              esnafFiltre === k ? "border-[#EA580C] bg-[#EA580C] text-white" : "border-[#EAE5DC] bg-white text-[#1B4332]"
            }`}
          >
            {ad}
          </button>
        ))}
      </div>

      {gorunenEsnaf.length === 0 && <p className="text-sm text-slate-500">Bu kategoride kayıt yok.</p>}

      {/* ÖNE ÇIKAN / SPONSORLU VİTRİN */}
      {sponsorluEsnaf.length > 0 && (
        <div className="mb-5">
          <p className="mb-2 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#EA580C]">
            <Sparkles size={13} /> Öne Çıkan · Sponsorlu İşletmeler
          </p>
          <div className="space-y-3">
            {sponsorluEsnaf.map((x) => (
              <div
                key={x.id}
                role="button"
                tabIndex={0}
                onClick={() => onEsnafSec(x)}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onEsnafSec(x); } }}
                className="cursor-pointer overflow-hidden rounded-3xl border-2 border-orange-300/90 bg-gradient-to-br from-orange-50/70 via-white to-white shadow-[0_4px_20px_rgba(27,67,50,0.06)] transition-transform duration-200 active:scale-[0.99]"
              >
                {x.gorsel_url && !kirikGorseller[`es-${x.id}`] && (
                  <div className="relative h-36 w-full bg-[#FAF8F5]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={x.gorsel_url}
                      alt={x.isletme_adi}
                      loading="lazy"
                      onError={() => onGorselHata(`es-${x.id}`)}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-[#EA580C] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white shadow">
                      <Sparkles size={10} /> Sponsorlu
                    </span>
                  </div>
                )}
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      {!x.gorsel_url && (
                        <span className="mb-1 inline-flex items-center gap-1 rounded-full bg-[#EA580C] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                          <Sparkles size={10} /> Sponsorlu
                        </span>
                      )}
                      <p className="truncate text-base font-bold text-[#1B4332]">{x.isletme_adi}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-orange-100 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#EA580C]">
                      {ESNAF_ETIKET[x.kategori]}
                    </span>
                  </div>

                  {x.kampanya_metni && (
                    <p className="mt-1.5 inline-flex items-center gap-1 rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-[11px] font-bold text-[#EA580C]">
                      <Tag size={12} className="shrink-0" /> {x.kampanya_metni}
                    </p>
                  )}
                  {x.aciklama && <p className="mt-1.5 line-clamp-2 text-xs text-slate-600">{x.aciklama}</p>}
                  {x.adres && (
                    <p className="mt-1 flex items-center gap-1 truncate text-[11px] text-slate-500">
                      <MapPin size={11} className="shrink-0 text-[#EA580C]" /> {x.adres}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onEsnafSec(x);
                    }}
                    className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-full bg-[#EA580C] py-2.5 text-xs font-bold text-white shadow-sm transition-transform duration-200 active:scale-95"
                  >
                    <ExternalLink size={14} /> İncele &amp; Sipariş Ver
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* STANDART ESNAF LİSTESİ */}
      {standartEsnaf.length > 0 && sponsorluEsnaf.length > 0 && (
        <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Mahalle Esnafı</p>
      )}
      <div className="space-y-3">
        {standartEsnaf.map((x) => {
          const wa = waLink(x.whatsapp_no);
          const ig = instagramUrlOlustur(x.instagram_url);
          const haritaHref = x.harita_url?.trim()
            ? x.harita_url.trim()
            : x.adres
              ? haritaAra(`${x.adres}, Bulgurlu, Üsküdar, İstanbul`)
              : null;
          return (
            <div
              key={x.id}
              role="button"
              tabIndex={0}
              onClick={() => onEsnafSec(x)}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onEsnafSec(x); } }}
              className={`${PORTAL_KART} cursor-pointer transition-transform duration-200 active:scale-[0.99]`}
            >
              <div className="flex items-start justify-between gap-2">
                <p className="min-w-0 flex-1 break-words [overflow-wrap:anywhere] font-bold text-[#1B4332]">{x.isletme_adi}</p>
                <span className="shrink-0 rounded-full border border-[#EAE5DC] bg-[#FAF8F5] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600">
                  {ESNAF_ETIKET[x.kategori]}
                </span>
              </div>
              {x.aciklama && <p className="mt-1 min-w-0 w-full break-words [overflow-wrap:anywhere] text-xs text-slate-600">{x.aciklama}</p>}
              {x.adres && <p className="mt-1 min-w-0 w-full break-words [overflow-wrap:anywhere] text-xs text-slate-500">{x.adres}</p>}
              <div className="mt-3 flex flex-wrap gap-2" onClick={(e) => e.stopPropagation()}>
                <a href={`tel:${x.telefon}`} className={`${PORTAL_PILL} min-w-[96px] flex-1 whitespace-nowrap border border-orange-300 bg-orange-100 text-orange-800 hover:bg-orange-200/80`}><Phone size={13} className="shrink-0" /> Ara</a>
                {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className={`${PORTAL_PILL} min-w-[96px] flex-1 whitespace-nowrap bg-[#1B4332] text-white`}><MessageCircle size={13} className="shrink-0" /> WhatsApp</a>}
                {ig && (
                  <a href={ig} target="_blank" rel="noopener noreferrer" className={`${PORTAL_PILL} min-w-[96px] flex-1 whitespace-nowrap border border-pink-200 bg-pink-50 text-pink-700 hover:bg-pink-100`}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true">
                      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                    </svg>
                    Instagram
                  </a>
                )}
                {haritaHref && <a href={haritaHref} target="_blank" rel="noopener noreferrer" className={`${PORTAL_PILL} min-w-[96px] flex-1 whitespace-nowrap border border-[#d5d0c8] bg-white text-stone-700 shadow-sm hover:bg-stone-50 active:scale-[0.98] dark:border-white/10 dark:bg-white/10 dark:text-stone-200`}><MapPin size={13} className="shrink-0" /> Harita</a>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
