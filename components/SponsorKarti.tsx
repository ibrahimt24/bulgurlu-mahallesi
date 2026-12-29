"use client";

import { Camera, ChevronRight, MapPin, MessageCircle, Star } from "lucide-react";
import { esnafTiklaSay } from "@/lib/esnaf";
import { disBaglantiTikla, guvenliDisUrl } from "@/lib/disBaglanti";
import { instagramUygulamasindaAc } from "@/lib/instagram";
import {
  ESNAF_ETIKET,
  facebookUrlOlustur,
  haritaAra,
  instagramUrlOlustur,
  waLink,
  type Esnaf,
} from "@/lib/types";

export default function SponsorKarti({
  s,
  onIncele,
}: {
  s: Esnaf;
  onIncele?: () => void;
}) {
  const wa = guvenliDisUrl(waLink(s.whatsapp_no || s.telefon));
  const ig = guvenliDisUrl(instagramUrlOlustur(s.instagram_url));
  const fb = guvenliDisUrl(facebookUrlOlustur(s.facebook_url));
  const mahalleAd = s.mahalle_id === "unalan" ? "Ünalan" : "Bulgurlu";
  const haritaHref = guvenliDisUrl(
    s.harita_url?.trim()
      ? s.harita_url.trim()
      : s.adres?.trim()
        ? haritaAra(`${s.adres.trim()}, ${mahalleAd}, Üsküdar, İstanbul`)
        : null
  );
  const extra = s as Esnaf & { ad?: string | null; firma_adi?: string | null; indirim_metni?: string | null; kisa_etiket?: string | null };
  const baslik = (s.isletme_adi || extra.ad || extra.firma_adi || "").trim();
  const kampanyaMetni = (s.kampanya_metni || extra.indirim_metni || extra.kisa_etiket || "").trim();
  const kategoriEtiket = s.kategori ? (ESNAF_ETIKET[s.kategori] ?? s.kategori) : "";
  const gorselVar = Boolean(s.gorsel_url?.trim());

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onIncele?.()}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onIncele?.();
        }
      }}
      className="relative flex w-full cursor-pointer flex-row items-center gap-3 rounded-3xl border border-amber-300/80 bg-gradient-to-br from-amber-50/95 via-yellow-50/90 to-amber-100/85 p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_4px_14px_rgba(180,83,9,0.12)] transition-transform duration-200 active:scale-[0.99] dark:border-amber-500/45 dark:bg-gradient-to-br dark:from-amber-950/60 dark:via-[#262115] dark:to-[#1a1811] dark:shadow-[inset_0_1px_0_rgba(255,235,170,0.14),0_6px_18px_rgba(0,0,0,0.45)]"
    >
      {gorselVar && (
        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-slate-900/90 sm:h-16 sm:w-16">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={s.gorsel_url!}
            alt={baslik}
            loading="lazy"
            className="h-full w-full object-contain object-center"
          />
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="inline-flex w-fit items-center gap-1 rounded-full border border-amber-300/70 bg-amber-100/90 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/20 dark:text-amber-200">
          <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full bg-amber-400/25">
            <Star className="h-2.5 w-2.5 fill-amber-500 text-amber-500" />
          </span>
          Sponsorlu
        </span>

        <p className="line-clamp-2 text-sm font-bold leading-snug text-slate-900 dark:text-amber-50">
          {baslik}
        </p>

        {kategoriEtiket && (
          <p className="truncate text-[11px] font-medium text-slate-600/90 dark:text-amber-200/70">
            {kategoriEtiket}
          </p>
        )}

        {kampanyaMetni && (
          <span className="line-clamp-1 w-fit max-w-full rounded-full border border-orange-200/80 bg-orange-50 px-2.5 py-0.5 text-[11px] font-medium text-[#EA580C]">
            {kampanyaMetni}
          </span>
        )}

        {(wa || ig || fb || haritaHref) && (
          <div
            className="mt-0.5 flex flex-wrap items-center gap-1.5"
            onClick={(e) => e.stopPropagation()}
          >
            {wa && (
              <a
                href={wa}
                target="_blank"
                rel="noopener noreferrer"
                draggable={false}
                onContextMenu={(e) => e.preventDefault()}
                onClick={(e) => {
                  e.stopPropagation();
                  esnafTiklaSay(s.id);
                  disBaglantiTikla(e, wa);
                }}
                className="inline-flex select-none [-webkit-touch-callout:none] items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-800 transition-all duration-150 ease-out hover:bg-emerald-100 active:scale-[0.95] dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200 dark:hover:bg-emerald-900/50"
              >
                <MessageCircle size={11} className="shrink-0" /> WhatsApp
              </a>
            )}
            {ig && (
              <a
                href={ig}
                target="_blank"
                rel="noopener noreferrer"
                draggable={false}
                onContextMenu={(e) => e.preventDefault()}
                onClick={(e) => {
                  e.stopPropagation();
                  esnafTiklaSay(s.id);
                  instagramUygulamasindaAc(e, ig, s.instagram_url);
                  if (!e.defaultPrevented) disBaglantiTikla(e, ig);
                }}
                className="inline-flex select-none [-webkit-touch-callout:none] items-center gap-1 rounded-full border border-amber-400/80 bg-gradient-to-b from-amber-100 via-amber-200/90 to-amber-300/95 px-3 py-1 text-[11px] font-semibold text-amber-950 shadow-[inset_0_1px_0_rgba(255,255,255,0.75),0_1px_3px_rgba(180,83,9,0.2)] transition-all duration-150 ease-out hover:scale-[1.03] hover:from-amber-200/90 hover:via-amber-300/90 hover:to-amber-400/85 active:scale-[0.95] dark:border-amber-400/60 dark:bg-gradient-to-b dark:from-amber-400/30 dark:via-amber-500/25 dark:to-amber-600/30 dark:text-amber-100 dark:shadow-[inset_0_1px_0_rgba(255,235,170,0.25),0_1px_4px_rgba(0,0,0,0.35)] dark:hover:from-amber-400/40 dark:hover:via-amber-500/35 dark:hover:to-amber-600/40"
              >
                <Camera size={11} className="text-amber-900 dark:text-amber-300" /> Instagram
              </a>
            )}
            {fb && (
              <a
                href={fb}
                target="_blank"
                rel="noopener noreferrer"
                draggable={false}
                onContextMenu={(e) => e.preventDefault()}
                onClick={(e) => {
                  e.stopPropagation();
                  esnafTiklaSay(s.id);
                  disBaglantiTikla(e, fb);
                }}
                className="inline-flex select-none [-webkit-touch-callout:none] items-center gap-1 rounded-full border border-sky-200 bg-sky-50/90 px-3 py-1 text-[11px] font-semibold text-sky-700 transition-all duration-150 ease-out hover:bg-sky-100 active:scale-[0.95] dark:border-sky-500/35 dark:bg-sky-500/15 dark:text-sky-200 dark:hover:bg-sky-500/25"
              >
                <svg
                  width="11"
                  height="11"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="shrink-0"
                  aria-hidden="true"
                >
                  <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                </svg>
                Facebook
              </a>
            )}
            {haritaHref && (
              <a
                href={haritaHref}
                target="_blank"
                rel="noopener noreferrer"
                draggable={false}
                onContextMenu={(e) => e.preventDefault()}
                onClick={(e) => {
                  e.stopPropagation();
                  esnafTiklaSay(s.id);
                  disBaglantiTikla(e, haritaHref);
                }}
                className="inline-flex select-none [-webkit-touch-callout:none] items-center gap-1 rounded-full border border-stone-200/90 bg-white/80 px-3 py-1 text-[11px] font-semibold text-slate-700 transition-all duration-150 ease-out hover:bg-white active:scale-[0.95] dark:border-white/15 dark:bg-white/10 dark:text-amber-100 dark:hover:bg-white/15"
              >
                <MapPin size={11} className="shrink-0" /> Harita
              </a>
            )}
          </div>
        )}
      </div>

      <ChevronRight size={16} className="shrink-0 self-center text-slate-900/55 dark:text-amber-50/75" />
    </div>
  );
}
