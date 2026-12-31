"use client";

import { useId } from "react";
import { Camera, ChevronRight, MapPin, MessageCircle } from "lucide-react";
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
  const yildizGradId = useId();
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
  const extra = s as Esnaf & {
    ad?: string | null;
    firma_adi?: string | null;
    kategori_adi?: string | null;
    indirim_metni?: string | null;
    kisa_etiket?: string | null;
  };
  const baslik = (s.isletme_adi || extra.ad || extra.firma_adi || "").trim();
  const kampanyaMetni = (s.kampanya_metni || extra.indirim_metni || extra.kisa_etiket || "").trim();
  const kategoriEtiket =
    extra.kategori_adi?.trim() || (s.kategori ? (ESNAF_ETIKET[s.kategori] ?? s.kategori) : "");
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
      className="relative flex w-full cursor-pointer flex-col gap-2.5 overflow-hidden rounded-3xl border border-slate-300/90 bg-gradient-to-br from-slate-50 via-slate-200/80 to-slate-300/90 px-3 py-3 shadow-[0_6px_24px_-8px_rgba(15,23,42,0.18)] ring-1 ring-inset ring-white/85 transition-transform duration-200 active:scale-[0.99] dark:border-slate-600/60 dark:from-slate-800 dark:via-zinc-800/95 dark:to-slate-900 dark:shadow-[0_8px_26px_-8px_rgba(0,0,0,0.6)] dark:ring-white/10"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,transparent_25%,rgba(255,255,255,0.45)_50%,transparent_75%)] dark:bg-[linear-gradient(115deg,transparent_25%,rgba(255,255,255,0.08)_50%,transparent_75%)]"
      />
      <div className="relative z-10 flex w-full flex-row items-center gap-3">
        {gorselVar && (
          <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200/80 bg-white sm:h-16 sm:w-16 dark:border-white/15 dark:bg-white/95">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={s.gorsel_url!}
              alt={baslik}
              loading="lazy"
              className="h-full w-full object-contain object-center p-1"
            />
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="inline-flex w-fit shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-[#E7C666] bg-gradient-to-r from-[#FFFDF2] to-[#FFF6D6] px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-[#7A5200] dark:border-[#C99B2E]/60 dark:from-[#332914] dark:to-[#292110] dark:text-[#FDE6A0]">
            <svg
              viewBox="0 0 24 24"
              className="h-3 w-3 shrink-0 drop-shadow-[0_1px_1px_rgba(180,120,0,0.35)]"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id={yildizGradId} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FFF4B8" />
                  <stop offset="50%" stopColor="#F5C542" />
                  <stop offset="100%" stopColor="#D99B1E" />
                </linearGradient>
              </defs>
              <path
                d="M12 2.4l2.92 5.91 6.53.95-4.72 4.6 1.11 6.5L12 17.29 6.16 20.36l1.11-6.5-4.72-4.6 6.53-.95L12 2.4z"
                fill={`url(#${yildizGradId})`}
                stroke="#B8820E"
                strokeWidth="0.6"
                strokeLinejoin="round"
              />
            </svg>
            Sponsorlu
          </span>

          <p className="line-clamp-2 text-sm font-bold leading-snug text-slate-900 dark:text-slate-50">
            {baslik}
          </p>

          {kategoriEtiket && (
            <p className="truncate text-[11px] font-medium text-slate-600 dark:text-slate-300/90">
              {kategoriEtiket}
            </p>
          )}

          {kampanyaMetni && (
            <span className="line-clamp-1 w-fit max-w-full rounded-full border border-orange-200/80 bg-orange-50 px-2.5 py-0.5 text-[11px] font-medium text-[#EA580C]">
              {kampanyaMetni}
            </span>
          )}
        </div>

        <ChevronRight size={16} className="shrink-0 self-center text-slate-700/70 dark:text-slate-300/80" />
      </div>

      {(wa || ig || fb || haritaHref) && (
        <div
          className="relative z-10 flex w-full flex-nowrap items-center justify-center gap-1.5"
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
              className="inline-flex flex-1 shrink-0 select-none whitespace-nowrap [-webkit-touch-callout:none] items-center justify-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-800 transition-all duration-150 ease-out hover:bg-emerald-100 active:scale-[0.95] sm:text-xs dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200 dark:hover:bg-emerald-900/50"
            >
              <MessageCircle className="h-3.5 w-3.5 shrink-0" /> WhatsApp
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
              className="inline-flex flex-1 shrink-0 select-none whitespace-nowrap [-webkit-touch-callout:none] items-center justify-center gap-1 rounded-full border border-amber-400/80 bg-gradient-to-b from-amber-100 via-amber-200/90 to-amber-300/95 px-2.5 py-1.5 text-[11px] font-semibold text-amber-950 shadow-[inset_0_1px_0_rgba(255,255,255,0.75),0_1px_3px_rgba(180,83,9,0.2)] transition-all duration-150 ease-out hover:scale-[1.02] hover:from-amber-200/90 hover:via-amber-300/90 hover:to-amber-400/85 active:scale-[0.95] sm:text-xs dark:border-amber-400/60 dark:bg-gradient-to-b dark:from-amber-400/30 dark:via-amber-500/25 dark:to-amber-600/30 dark:text-amber-100 dark:shadow-[inset_0_1px_0_rgba(255,235,170,0.25),0_1px_4px_rgba(0,0,0,0.35)] dark:hover:from-amber-400/40 dark:hover:via-amber-500/35 dark:hover:to-amber-600/40"
            >
              <Camera className="h-3.5 w-3.5 shrink-0 text-amber-900 dark:text-amber-300" /> Instagram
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
              className="inline-flex flex-1 shrink-0 select-none whitespace-nowrap [-webkit-touch-callout:none] items-center justify-center gap-1 rounded-full border border-sky-200 bg-sky-50/90 px-2.5 py-1.5 text-[11px] font-semibold text-sky-700 transition-all duration-150 ease-out hover:bg-sky-100 active:scale-[0.95] sm:text-xs dark:border-sky-500/35 dark:bg-sky-500/15 dark:text-sky-200 dark:hover:bg-sky-500/25"
            >
              <svg
                className="h-3.5 w-3.5 shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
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
              className="inline-flex flex-1 shrink-0 select-none whitespace-nowrap [-webkit-touch-callout:none] items-center justify-center gap-1 rounded-full border border-stone-200/90 bg-white/85 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 transition-all duration-150 ease-out hover:bg-white active:scale-[0.95] sm:text-xs dark:border-white/15 dark:bg-white/10 dark:text-amber-100 dark:hover:bg-white/15"
            >
              <MapPin className="h-3.5 w-3.5 shrink-0" /> Harita
            </a>
          )}
        </div>
      )}
    </div>
  );
}
