"use client";

import { ExternalLink, MapPin, MessageCircle, Phone, Sparkles, Tag, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { ESNAF_ETIKET, esnafSponsorAktifMi, haritaAra, utmEkle, waLink, type Esnaf } from "@/lib/types";
import { useSwipeToDismiss } from "@/lib/useSwipeToDismiss";
import DragHandle from "@/components/DragHandle";

function tiklaSay(id: string) {
  createClient()
    .rpc("artir_esnaf_tiklanma", { esnaf_id: id })
    .then(
      () => {},
      () => {}
    );
}

export default function EsnafDetayModal({
  esnaf,
  onKapat,
  onHaritaGit,
}: {
  esnaf: Esnaf;
  onKapat: () => void;
  onHaritaGit?: () => void;
}) {
  const sponsorAktif = esnafSponsorAktifMi(esnaf);
  const swipe = useSwipeToDismiss(onKapat, Boolean(esnaf));
  const wa = waLink(esnaf.whatsapp_no);
  const waMesaj = encodeURIComponent(
    "Merhaba, Bulgurlu Mahallesi uygulamasından ulaşıyorum. Bilgi/sipariş için yazıyorum."
  );

  return (
    <div
      style={swipe.backdropStyle}
      className="fixed inset-0 z-[3300] flex items-end justify-center bg-black/55 sm:items-center"
      onClick={swipe.dismiss}
    >
      <div
        {...swipe.sheetProps}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <DragHandle onClick={swipe.handleClick} className="sm:hidden" />
        {esnaf.gorsel_url ? (
          <div className="relative h-44 w-full bg-gumus-koyu">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={esnaf.gorsel_url} alt={esnaf.isletme_adi} className="h-full w-full object-cover" />
            <button
              type="button"
              onClick={swipe.dismiss}
              aria-label="Kapat"
              className="absolute right-3 top-3 rounded-full bg-white/90 p-2 text-lacivert shadow"
            >
              <X size={18} />
            </button>
          </div>
        ) : (
          <div className="flex justify-end px-4 pt-4">
            <button
              type="button"
              onClick={swipe.dismiss}
              aria-label="Kapat"
              className="rounded-full bg-gumus p-2 text-lacivert"
            >
              <X size={18} />
            </button>
          </div>
        )}

        <div className={`p-5 ${esnaf.gorsel_url ? "" : "pt-1"}`}>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full border border-[#EAE5DC] bg-[#FAF8F5] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-[#1B4332]">
              {ESNAF_ETIKET[esnaf.kategori]}
            </span>
            {sponsorAktif && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#EA580C] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-white">
                <Sparkles size={11} /> Öne Çıkan · Sponsorlu
              </span>
            )}
          </div>

          <h3 className="mt-2 text-xl font-semibold text-[#1B4332]">{esnaf.isletme_adi}</h3>

          {esnaf.kampanya_metni && (
            <div className="mt-3 flex items-start gap-2 rounded-2xl border border-orange-200 bg-orange-50 px-3.5 py-2.5 text-xs font-semibold text-[#EA580C]">
              <Tag size={15} className="mt-0.5 shrink-0" />
              <span>{esnaf.kampanya_metni}</span>
            </div>
          )}

          <div className="mt-3 space-y-2 text-sm text-slate-700">
            {esnaf.adres && (
              <p className="flex gap-2">
                <MapPin size={16} className="mt-0.5 shrink-0 text-[#EA580C]" />
                <span>{esnaf.adres}</span>
              </p>
            )}
            {esnaf.aciklama && (
              <p className="whitespace-pre-line text-xs leading-relaxed text-slate-600">{esnaf.aciklama}</p>
            )}
          </div>

          <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {esnaf.siparis_url && (
              <button
                type="button"
                onClick={() => {
                  tiklaSay(esnaf.id);
                  window.open(utmEkle(esnaf.siparis_url!), "_blank", "noopener,noreferrer");
                }}
                className="flex items-center justify-center gap-2 rounded-full bg-[#EA580C] py-3 text-sm font-bold text-white shadow-sm transition-transform duration-200 active:scale-95 sm:col-span-2"
              >
                <ExternalLink size={16} /> Online Sipariş Ver
              </button>
            )}

            {wa && (
              <button
                type="button"
                onClick={() => {
                  tiklaSay(esnaf.id);
                  window.open(`${wa}?text=${waMesaj}`, "_blank", "noopener,noreferrer");
                }}
                className="flex items-center justify-center gap-2 rounded-full bg-[#1B4332] py-3 text-sm font-bold text-white transition-transform duration-200 active:scale-95"
              >
                <MessageCircle size={16} /> WhatsApp&apos;tan Sipariş
              </button>
            )}

            {esnaf.telefon && (
              <a
                href={`tel:${esnaf.telefon}`}
                onClick={() => tiklaSay(esnaf.id)}
                className="flex items-center justify-center gap-2 whitespace-nowrap rounded-full border border-orange-300 bg-orange-100 py-3 text-sm font-bold text-orange-800 transition-all duration-200 hover:bg-orange-200/80 active:scale-95"
              >
                <Phone size={16} className="shrink-0" /> Hemen Ara
              </a>
            )}

            {esnaf.adres ? (
              <a
                href={haritaAra(`${esnaf.isletme_adi} ${esnaf.adres}`)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 whitespace-nowrap rounded-full border border-[#d5d0c8] bg-white py-3 text-sm font-bold text-stone-700 shadow-sm transition-all duration-200 hover:bg-stone-50 active:scale-[0.98] sm:col-span-2"
              >
                <MapPin size={16} className="shrink-0" /> Haritada Gör
              </a>
            ) : (
              onHaritaGit && (
                <button
                  type="button"
                  onClick={() => {
                    onKapat();
                    onHaritaGit();
                  }}
                  className="flex items-center justify-center gap-2 whitespace-nowrap rounded-full border border-[#d5d0c8] bg-white py-3 text-sm font-bold text-stone-700 shadow-sm transition-all duration-200 hover:bg-stone-50 active:scale-[0.98] sm:col-span-2"
                >
                  <MapPin size={16} className="shrink-0" /> Haritada Gör
                </button>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
