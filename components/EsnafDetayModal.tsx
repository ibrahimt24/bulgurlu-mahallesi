"use client";

import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp, ExternalLink, FileText, Globe, MapPin, MessageCircle, Phone, Sparkles, Tag, X, ZoomIn } from "lucide-react";
import { esnafTiklaSay } from "@/lib/esnaf";
import { disBaglantiTikla, guvenliDisUrl } from "@/lib/disBaglanti";
import { instagramUygulamasindaAc } from "@/lib/instagram";
import { ESNAF_ETIKET, esnafSponsorAktifMi, facebookUrlOlustur, haritaAra, instagramUrlOlustur, utmEkle, waLink, webSitesiUrlOlustur, type DetayEsnaf } from "@/lib/types";
import { VARSAYILAN_MAHALLE, type MahalleId } from "@/lib/mahalleler";
import { useSwipeToDismiss } from "@/lib/useSwipeToDismiss";
import DragHandle from "@/components/DragHandle";

export default function EsnafDetayModal({
  esnaf,
  onKapat,
  onHaritaGit,
  aktifMahalle = VARSAYILAN_MAHALLE,
}: {
  esnaf: DetayEsnaf;
  onKapat: () => void;
  onHaritaGit?: () => void;
  aktifMahalle?: MahalleId;
}) {
  const sponsorAktif = esnafSponsorAktifMi(esnaf);
  const swipe = useSwipeToDismiss(onKapat, Boolean(esnaf));
  const [gorselBuyuk, setGorselBuyuk] = useState(false);
  const [ekAciklamaAcik, setEkAciklamaAcik] = useState(false);

  useEffect(() => {
    setEkAciklamaAcik(false);
  }, [esnaf.id]);

  useEffect(() => {
    if (!gorselBuyuk) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setGorselBuyuk(false);
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [gorselBuyuk]);
  const wa = waLink(esnaf.whatsapp_no);
  const ig = instagramUrlOlustur(esnaf.instagram_url);
  const fb = facebookUrlOlustur(esnaf.facebook_url);
  const web = webSitesiUrlOlustur(esnaf.web_sitesi);
  const mahalleAd = (esnaf.mahalle_id ?? aktifMahalle) === "unalan" ? "Ünalan" : "Bulgurlu";
  const haritaHref = esnaf.harita_url?.trim()
    ? esnaf.harita_url.trim()
    : esnaf.adres
      ? haritaAra(`${esnaf.adres}, ${mahalleAd}, Üsküdar, İstanbul`)
      : null;
  const waMesaj = encodeURIComponent(
    "Merhaba, Bulgurlu Mahallesi uygulamasından ulaşıyorum. Bilgi/sipariş için yazıyorum."
  );

  return (
    <div className="fixed inset-0 z-[3300] flex items-end justify-center sm:items-center sm:p-3">
      <div
        aria-hidden="true"
        style={swipe.backdropStyle}
        className="fixed inset-0 bg-black/50"
        onClick={swipe.dismiss}
      />
      <div
        {...swipe.sheetProps}
        className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-t-3xl border border-[#EAE5DC] bg-[#FAF8F5] shadow-2xl [scrollbar-gutter:stable] sm:rounded-3xl dark:border-white/10 dark:bg-[#16221C]"
        onClick={(e) => e.stopPropagation()}
      >
        <DragHandle onClick={swipe.handleClick} className="sm:hidden" />
        {esnaf.gorsel_url ? (
          <div className="px-4 pt-2 sm:pt-4">
            <div className="relative h-32 w-full overflow-hidden rounded-xl border border-stone-200/80 bg-gumus-koyu sm:h-36 dark:border-white/10">
              <button
                type="button"
                onClick={() => setGorselBuyuk(true)}
                aria-label="Fotoğrafı büyüt"
                className="group relative block h-full w-full cursor-zoom-in"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={esnaf.gorsel_url} alt={esnaf.isletme_adi} className="h-full w-full object-cover object-center" />
                <span className="pointer-events-none absolute bottom-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-[2px] transition group-hover:bg-black/75">
                  <ZoomIn size={14} />
                </span>
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  swipe.dismiss();
                }}
                aria-label="Kapat"
                className="absolute right-2.5 top-2.5 z-10 rounded-full bg-white/90 p-1.5 text-lacivert shadow backdrop-blur-sm transition hover:bg-white dark:border dark:border-white/15 dark:bg-black/55 dark:text-white dark:hover:bg-black/75"
              >
                <X size={18} />
              </button>
            </div>
          </div>
        ) : (
          <div className="flex justify-end px-4 pt-4">
            <button
              type="button"
              onClick={swipe.dismiss}
              aria-label="Kapat"
              className="rounded-full bg-gumus p-2 text-lacivert backdrop-blur-sm dark:border dark:border-white/15 dark:bg-black/55 dark:text-white dark:hover:bg-black/75"
            >
              <X size={18} />
            </button>
          </div>
        )}

        <div className={`p-5 ${esnaf.gorsel_url ? "" : "pt-1"}`}>
          <div className={`flex min-w-0 flex-nowrap items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-1.5 ${esnaf.gorsel_url ? "" : "pr-1"}`}>
            {esnaf.kategori && ESNAF_ETIKET[esnaf.kategori] && (
              <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-[#EAE5DC] bg-[#FAF8F5] px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-wide text-[#1B4332] sm:text-[11px]">
                {ESNAF_ETIKET[esnaf.kategori]}
              </span>
            )}
            {sponsorAktif && (
              <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-[#EA580C] px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide text-white sm:text-xs">
                <Sparkles className="h-3 w-3 shrink-0" /> Öne Çıkan · Sponsorlu
              </span>
            )}
          </div>

          <h3 className="mt-2 text-xl font-semibold text-[#1B4332]">{esnaf.isletme_adi}</h3>

          {esnaf.kampanya_metni && (
            <div className="mt-3 flex items-start gap-2 rounded-2xl border border-orange-200 bg-orange-50 px-3.5 py-2.5 text-xs font-semibold text-[#EA580C] dark:border-amber-500/40 dark:bg-amber-950/50 dark:text-amber-200">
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
            {esnaf.aciklama && (() => {
              const temizAciklama = esnaf.aciklama.trim();
              const uzunMu = temizAciklama.length > 120 || temizAciklama.split(/\r?\n/).length > 3;
              if (!uzunMu) {
                return (
                  <p className="whitespace-pre-line text-xs leading-relaxed text-slate-600 dark:text-stone-300">
                    {temizAciklama}
                  </p>
                );
              }
              return (
                <div className="space-y-2">
                  <button
                    type="button"
                    aria-expanded={ekAciklamaAcik}
                    onClick={() => setEkAciklamaAcik((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-200 dark:border-white/15 dark:bg-white/10 dark:text-stone-200 dark:hover:bg-white/15"
                  >
                    <FileText size={12} className="shrink-0" />
                    <span>Ek Açıklama</span>
                    {ekAciklamaAcik ? (
                      <ChevronUp size={13} className="shrink-0" />
                    ) : (
                      <ChevronDown size={13} className="shrink-0" />
                    )}
                  </button>
                  {ekAciklamaAcik && (
                    <div className="rounded-xl border border-stone-200 bg-stone-50/80 p-3 text-sm leading-relaxed text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-stone-200">
                      <p className="whitespace-pre-line">{temizAciklama}</p>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>

          <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {esnaf.siparis_url && (
              <button
                type="button"
                onClick={() => {
                  esnafTiklaSay(esnaf.id);
                  window.open(utmEkle(esnaf.siparis_url!), "_blank", "noopener,noreferrer");
                }}
                className="flex items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#EA580C] px-3 py-3 text-sm font-bold text-white shadow-sm transition-transform duration-200 active:scale-95 sm:col-span-2"
              >
                <ExternalLink size={16} /> Online Sipariş Ver
              </button>
            )}

            {(() => {
              const waVar = Boolean(wa);
              const igGuvenli = ig ? guvenliDisUrl(ig) : null;
              const telHref = esnaf.telefon ? guvenliDisUrl(`tel:${esnaf.telefon}`) : null;
              const waBtn = wa ? (
                <button
                  key="wa"
                  type="button"
                  onClick={() => {
                    esnafTiklaSay(esnaf.id);
                    window.open(`${wa}?text=${waMesaj}`, "_blank", "noopener,noreferrer");
                  }}
                  className="flex items-center justify-center gap-2 whitespace-nowrap rounded-full border border-emerald-200 bg-emerald-50 px-3 py-3 text-sm font-bold text-emerald-800 shadow-sm transition-all duration-200 hover:bg-emerald-100 active:scale-[0.98] dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200 dark:hover:bg-emerald-900/50"
                >
                  <MessageCircle size={16} /> WhatsApp&apos;tan Sipariş
                </button>
              ) : null;
              const igBtn = igGuvenli ? (
                <a
                  key="ig"
                  href={igGuvenli}
                  target="_blank"
                  rel="noopener noreferrer"
                  draggable={false}
                  onContextMenu={(e) => e.preventDefault()}
                  onClick={(e) => {
                    e.stopPropagation();
                    esnafTiklaSay(esnaf.id);
                    instagramUygulamasindaAc(e, igGuvenli, esnaf.instagram_url);
                    if (!e.defaultPrevented) disBaglantiTikla(e, ig!);
                  }}
                  className="flex select-none [-webkit-touch-callout:none] items-center justify-center gap-2 whitespace-nowrap rounded-full border border-rose-200 bg-rose-50/80 px-3 py-3 text-sm font-bold text-rose-700 shadow-sm transition-all duration-200 hover:bg-rose-100 active:scale-[0.98] dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-200 dark:hover:bg-rose-500/25"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true">
                    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                  </svg>
                  Instagram
                </a>
              ) : null;
              const araBtn = telHref ? (
                <a
                  key="ara"
                  href={telHref}
                  draggable={false}
                  onContextMenu={(e) => e.preventDefault()}
                  onClick={(e) => {
                    esnafTiklaSay(esnaf.id);
                    disBaglantiTikla(e, telHref);
                  }}
                  className="flex select-none [-webkit-touch-callout:none] items-center justify-center gap-2 whitespace-nowrap rounded-full border border-orange-300 bg-orange-100 px-3 py-3 text-sm font-bold text-orange-800 transition-all duration-200 hover:bg-orange-200/80 active:scale-95 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300 dark:hover:bg-amber-500/25"
                >
                  <Phone size={16} className="shrink-0" /> Hemen Ara
                </a>
              ) : null;
              return waVar ? (
                <>
                  {waBtn}
                  {igBtn}
                  {araBtn}
                </>
              ) : (
                <>
                  {araBtn}
                  {igBtn}
                </>
              );
            })()}
            {fb && guvenliDisUrl(fb) && (
              <a
                href={guvenliDisUrl(fb)!}
                target="_blank"
                rel="noopener noreferrer"
                draggable={false}
                onContextMenu={(e) => e.preventDefault()}
                onClick={(e) => {
                  e.stopPropagation();
                  esnafTiklaSay(esnaf.id);
                  disBaglantiTikla(e, fb);
                }}
                className="flex select-none [-webkit-touch-callout:none] items-center justify-center gap-2 whitespace-nowrap rounded-full border border-sky-200 bg-sky-50/80 px-3 py-3 text-sm font-bold text-sky-700 shadow-sm transition-all duration-200 hover:bg-sky-100 active:scale-[0.98] dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-200 dark:hover:bg-sky-500/25"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true">
                  <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                </svg>
                Facebook
              </a>
            )}
            {web && guvenliDisUrl(web) && (
              <a
                href={guvenliDisUrl(web)!}
                target="_blank"
                rel="noopener noreferrer"
                draggable={false}
                onContextMenu={(e) => e.preventDefault()}
                onClick={(e) => {
                  e.stopPropagation();
                  esnafTiklaSay(esnaf.id);
                  disBaglantiTikla(e, web);
                }}
                className="flex select-none [-webkit-touch-callout:none] items-center justify-center gap-2 whitespace-nowrap rounded-full border border-[#d5d0c8] bg-white px-3 py-3 text-sm font-bold text-stone-700 shadow-sm transition-all duration-200 hover:bg-stone-50 active:scale-[0.98] dark:border-white/12 dark:bg-white/8 dark:text-stone-200 dark:hover:bg-white/12"
              >
                <Globe size={16} className="shrink-0" aria-hidden="true" /> Web Sitesi
              </a>
            )}

            {haritaHref && guvenliDisUrl(haritaHref) ? (
              <a
                href={guvenliDisUrl(haritaHref)!}
                target="_blank"
                rel="noopener noreferrer"
                draggable={false}
                onContextMenu={(e) => e.preventDefault()}
                onClick={(e) => {
                  esnafTiklaSay(esnaf.id);
                  disBaglantiTikla(e, haritaHref);
                }}
                className="flex select-none [-webkit-touch-callout:none] items-center justify-center gap-2 whitespace-nowrap rounded-full border border-[#d5d0c8] bg-white px-3 py-3 text-sm font-bold text-stone-700 shadow-sm transition-all duration-200 hover:bg-stone-50 active:scale-[0.98] sm:col-span-2 dark:border-white/12 dark:bg-white/8 dark:text-stone-200 dark:hover:bg-white/12"
              >
                <MapPin size={16} className="shrink-0" /> Haritada konumu gör
              </a>
            ) : (
              onHaritaGit && (
                <button
                  type="button"
                  onClick={() => {
                    esnafTiklaSay(esnaf.id);
                    onKapat();
                    onHaritaGit();
                  }}
                  className="flex items-center justify-center gap-2 whitespace-nowrap rounded-full border border-[#d5d0c8] bg-white px-3 py-3 text-sm font-bold text-stone-700 shadow-sm transition-all duration-200 hover:bg-stone-50 active:scale-[0.98] sm:col-span-2 dark:border-white/12 dark:bg-white/8 dark:text-stone-200 dark:hover:bg-white/12"
                >
                  <MapPin size={16} className="shrink-0" /> Haritada konumu gör
                </button>
              )
            )}
          </div>
        </div>
      </div>
      {gorselBuyuk && esnaf.gorsel_url && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={esnaf.isletme_adi}
          className="fixed inset-0 z-[3400] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={(e) => {
            e.stopPropagation();
            setGorselBuyuk(false);
          }}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setGorselBuyuk(false);
            }}
            aria-label="Görseli kapat"
            className="absolute right-4 top-4 z-10 rounded-full bg-white/90 p-2 text-lacivert shadow transition hover:bg-white active:scale-95"
          >
            <X size={20} />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={esnaf.gorsel_url}
            alt={esnaf.isletme_adi}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] max-w-[92vw] rounded-2xl object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  );
}
