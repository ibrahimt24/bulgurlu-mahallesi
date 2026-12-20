"use client";

import { Camera, ChevronRight, MessageCircle, Star, Store } from "lucide-react";
import { esnafTiklaSay } from "@/lib/esnaf";
import { instagramUrlOlustur, waLink, type Esnaf } from "@/lib/types";

export default function SponsorKarti({
  s,
  onIncele,
}: {
  s: Esnaf;
  onIncele?: () => void;
}) {
  const tikla = (hedef: string) => {
    esnafTiklaSay(s.id);
    window.open(hedef, "_blank", "noopener,noreferrer");
  };
  const wa = waLink(s.whatsapp_no || s.telefon);
  const ig = instagramUrlOlustur(s.instagram_url);
  const extra = s as Esnaf & { ad?: string | null; firma_adi?: string | null; indirim_metni?: string | null; kisa_etiket?: string | null };
  const baslik = (s.isletme_adi || extra.ad || extra.firma_adi || "").trim();
  const kampanyaMetni = (s.kampanya_metni || extra.indirim_metni || extra.kisa_etiket || "").trim();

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
      className="relative flex w-full cursor-pointer flex-row items-center gap-3 rounded-3xl border border-amber-300/60 bg-gradient-to-br from-amber-50/90 via-yellow-50/60 to-amber-100/50 p-3 shadow-[0_4px_20px_rgba(27,67,50,0.06)] transition-transform duration-200 active:scale-[0.99] dark:border-amber-500/40 dark:bg-amber-500/10 dark:bg-none"
    >
      <span className="pointer-events-none absolute right-3 top-2.5 inline-flex items-center gap-1 rounded-full border border-amber-300/70 bg-amber-100/90 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/20 dark:text-amber-200">
        <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full bg-amber-400/25">
          <Star className="h-2.5 w-2.5 fill-amber-500 text-amber-500" />
        </span>
        Sponsorlu
      </span>

      <div className="flex h-[72px] w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#FAF8F5] text-[#1B4332]/35">
        {s.gorsel_url ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={s.gorsel_url}
            alt={baslik}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <Store size={24} />
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="truncate pr-24 text-sm font-bold text-[#1B4332]">
          {baslik}
        </p>

        {kampanyaMetni && (
          <span className="line-clamp-1 w-fit max-w-full rounded-full border border-orange-200/80 bg-orange-50 px-2.5 py-0.5 text-[11px] font-medium text-[#EA580C]">
            {kampanyaMetni}
          </span>
        )}

        {(wa || ig) && (
          <div
            className="mt-0.5 flex flex-wrap items-center gap-1.5"
            onClick={(e) => e.stopPropagation()}
          >
            {wa && (
              <button
                type="button"
                onClick={() => tikla(wa)}
                className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-white/95 px-3 py-1 text-[11px] font-semibold text-emerald-900 transition-transform duration-200 hover:bg-emerald-50 active:scale-95 dark:border-emerald-700/60 dark:bg-emerald-950/30 dark:text-emerald-200"
              >
                <MessageCircle size={11} className="text-emerald-600 dark:text-emerald-400" /> WhatsApp
              </button>
            )}
            {ig && (
              <button
                type="button"
                onClick={() => tikla(ig)}
                className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-white/95 px-3 py-1 text-[11px] font-semibold text-rose-900 transition-transform duration-200 hover:bg-rose-50 active:scale-95 dark:border-rose-700/60 dark:bg-rose-950/30 dark:text-rose-200"
              >
                <Camera size={11} className="text-rose-600 dark:text-rose-400" /> Instagram
              </button>
            )}
          </div>
        )}
      </div>

      <ChevronRight size={16} className="shrink-0 self-center text-[#1B4332]/40" />
    </div>
  );
}
