"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { BookOpen, ChevronDown, ChevronUp, Clock, ExternalLink, FileText, Globe, HeartHandshake, MapPin, MessageCircle, Phone, Store, User, X } from "lucide-react";
import { useSwipeToDismiss } from "@/lib/useSwipeToDismiss";
import DragHandle from "@/components/DragHandle";
import LightboxModal from "@/components/LightboxModal";
import {
  esnafHareketKaydet,
  esnafInstagramLinki,
  esnafKategoriYardimci,
  esnafWebSitesiLinki,
  geciciDurumAktifMi,
  geciciDurumSaatMetni,
  mahalleDestekcisiAktifMi,
  vitrinOdakParse,
} from "@/lib/esnafSistemi";
import { instagramUygulamasindaAc } from "@/lib/instagram";
import { calismaSaatleriSatirlari } from "@/lib/calismaSaatleri";
import { esnafGaleriBasligi } from "@/lib/esnafKategorileriIkon";
import { haritaAra, yolTarifi } from "@/lib/types";

function turkiyeWhatsAppNumara(ham?: string | null): string | null {
  const rakam = (ham ?? "").replace(/\D/g, "");
  if (!rakam) return null;
  let temiz = rakam;
  if (temiz.startsWith("0090")) temiz = temiz.slice(2);
  else if (temiz.startsWith("0") && temiz.length === 11) temiz = `90${temiz.slice(1)}`;
  else if (temiz.length === 10 && temiz.startsWith("5")) temiz = `90${temiz}`;
  return /^905\d{9}$/.test(temiz) ? temiz : null;
}

function esnafWhatsAppMesaji(
  mahalleAdi: string,
  isletmeAdi: string,
  paketAktif: boolean,
  gelAlAktif: boolean
): string {
  const hizmet =
    paketAktif && gelAlAktif
      ? " için Gel-Al / Paket Servis"
      : paketAktif
        ? " için Paket Servis"
        : gelAlAktif
          ? " için Gel-Al"
          : "";
  return `Merhaba, ${mahalleAdi} Mahallesi uygulamasından ulaşıyorum. ${isletmeAdi}${hizmet} hakkında bilgi alabilir miyim?`;
}
import type {
  EsnafBolge,
  EsnafIsletme,
  EsnafKategoriKayit,
} from "@/components/admin/esnaf-sistemi/tipler";

export default function EsnafIsletmeDetayModal({
  isletme,
  kategori,
  bolge,
  onHaritaGit,
  onKapat,
}: {
  isletme: EsnafIsletme;
  kategori?: EsnafKategoriKayit | null;
  bolge?: EsnafBolge | null;
  onHaritaGit?: () => void;
  onKapat: () => void;
}) {
  const swipe = useSwipeToDismiss(onKapat, true);
  const yildizGradId = useId();
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [vitrinLightboxAcik, setVitrinLightboxAcik] = useState(false);
  const [ekAciklamaAcik, setEkAciklamaAcik] = useState(false);

  useEffect(() => {
    setEkAciklamaAcik(false);
  }, [isletme.id]);

  const temizAciklama = (isletme.aciklama ?? "").trim();
  const temizEkAciklama = (isletme.ek_aciklama ?? "").trim();
  const katalogHref = esnafWebSitesiLinki(isletme.katalog_url);
  const marketMi =
    (kategori?.slug ?? "").toLocaleLowerCase("tr-TR").includes("market") ||
    (kategori?.ad ?? "").toLocaleLowerCase("tr-TR").includes("market");
  const vitrinUrl = isletme.vitrin_gorseli_url?.trim() || null;
  const vitrinOdak = vitrinOdakParse(isletme.vitrin_odak);
  const vitrinPosition = `${vitrinOdak.x}% ${vitrinOdak.y}%`;
  const vitrinScale = vitrinOdak.zoom / 100;
  const hamOdak = (isletme.vitrin_odak ?? "").trim();
  const vitrinContain =
    vitrinOdak.mod === "contain" || !hamOdak || hamOdak === "50% 50%";

  const gorseller = useMemo(
    () =>
      Array.isArray(isletme.menu_gorselleri)
        ? isletme.menu_gorselleri.filter((u) => typeof u === "string" && u.trim().length > 0)
        : [],
    [isletme.menu_gorselleri]
  );

  const katYardimci = esnafKategoriYardimci(kategori);
  const paketGeciciKapali = geciciDurumAktifMi(isletme.gecici_paket_servis_kapali_bitis);
  const sadeceNakitGecici = geciciDurumAktifMi(isletme.gecici_sadece_nakit_bitis);
  const paketGoster = Boolean(isletme.paket_aktif) && !paketGeciciKapali;
  const igHref = esnafInstagramLinki(isletme.instagram);
  const webHref = esnafWebSitesiLinki(isletme.web_sitesi);
  const haritaHref =
    typeof isletme.lat === "number" &&
    typeof isletme.lng === "number" &&
    Number.isFinite(isletme.lat) &&
    Number.isFinite(isletme.lng)
      ? yolTarifi(isletme.lat, isletme.lng)
      : isletme.adres?.trim()
        ? haritaAra(
            `${isletme.adres.trim()}, ${bolge?.mahalle ?? "Bulgurlu"}, Üsküdar, İstanbul`
          )
        : null;
  const waNumara =
    turkiyeWhatsAppNumara(isletme.whatsapp) ?? turkiyeWhatsAppNumara(isletme.telefon);
  const mahalleAdi = (bolge?.mahalle ?? "Bulgurlu").replace(/\s*Mahallesi$/i, "").trim() || "Bulgurlu";
  const waMesaj = encodeURIComponent(
    esnafWhatsAppMesaji(
      mahalleAdi,
      isletme.ad,
      paketGoster,
      Boolean(isletme.gel_al_aktif)
    )
  );
  const waHref = waNumara ? `https://wa.me/${waNumara}?text=${waMesaj}` : null;
  const telHref = isletme.telefon?.trim()
    ? `tel:${isletme.telefon.replace(/\s+/g, "")}`
    : null;

  if (typeof document === "undefined") return null;

  return (
    <>
      {createPortal(
        <div className={`fixed inset-0 z-[3350] flex items-end justify-center sm:items-center sm:p-3 ${lightboxIdx !== null || vitrinLightboxAcik ? "pointer-events-none" : ""}`}>
          <div
            aria-hidden="true"
            style={swipe.backdropStyle}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={swipe.dismiss}
          />
          <div
            {...swipe.sheetProps}
            role="dialog"
            aria-modal="true"
            aria-label={isletme.ad}
            className="relative z-10 flex max-h-[92dvh] w-full min-w-0 max-w-full flex-col overflow-hidden rounded-t-3xl border border-[#EAE5DC] bg-[#FAF8F5] shadow-2xl sm:max-w-lg sm:rounded-3xl dark:border-white/10 dark:bg-[#16221C] dark:text-[#FAF8F5]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className={`min-h-0 flex-1 overflow-y-auto overflow-x-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${vitrinUrl ? "" : "px-4 pt-4"}`}>
            {vitrinUrl ? (
              <div className="relative h-40 w-full overflow-hidden bg-black/5 sm:h-44 dark:bg-white/5">
                <button
                  type="button"
                  onClick={swipe.handleClick}
                  aria-label="Pencereyi kapatmak için sürükleyin veya dokunun"
                  className="absolute left-1/2 top-2.5 z-20 flex h-5 w-14 -translate-x-1/2 cursor-grab items-center justify-center sm:hidden"
                >
                  <span className="h-1.5 w-11 rounded-full bg-white/75 shadow-sm backdrop-blur-sm" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    swipe.dismiss();
                  }}
                  aria-label="Kapat"
                  className="absolute right-3 top-3 z-20 rounded-full bg-white/85 p-2 text-[#1c3b2c] shadow-sm backdrop-blur-sm transition hover:bg-white active:scale-95 dark:border dark:border-white/15 dark:bg-black/55 dark:text-white dark:hover:bg-black/75"
                >
                  <X size={18} />
                </button>
                <button
                  type="button"
                  onClick={() => setVitrinLightboxAcik(true)}
                  aria-label="Vitrin görselini büyüt"
                  className="relative block h-full w-full overflow-hidden transition active:scale-[0.99]"
                >
                  {!vitrinContain ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={vitrinUrl}
                      alt={`${isletme.ad} vitrin görseli`}
                      style={{
                        objectPosition: vitrinPosition,
                        transform: vitrinScale !== 1 ? `scale(${vitrinScale})` : undefined,
                        transformOrigin: vitrinPosition,
                      }}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={vitrinUrl}
                        alt=""
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 h-full w-full scale-110 select-none object-cover opacity-55 blur-xl"
                      />
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={vitrinUrl}
                        alt={`${isletme.ad} vitrin görseli`}
                        style={{
                          objectPosition: vitrinPosition,
                          transform: vitrinScale !== 1 ? `scale(${vitrinScale})` : undefined,
                          transformOrigin: vitrinPosition,
                        }}
                        className="relative z-10 h-full w-full object-contain object-center"
                      />
                    </>
                  )}
                </button>
              </div>
            ) : (
              <DragHandle onClick={swipe.handleClick} className="sm:hidden" />
            )}

            <div className={`w-full min-w-0 max-w-full overflow-x-hidden pb-3 ${vitrinUrl ? "px-4 pt-3" : ""}`}>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className={`flex min-w-0 max-w-full flex-wrap items-center gap-1.5 ${vitrinUrl ? "" : "pr-1"}`}>
                  {kategori?.ad && (
                    <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-[#EAE5DC] bg-white px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-wide text-[#1B4332] sm:text-[11px] dark:border-white/10 dark:bg-white/10 dark:text-emerald-200">
                      <Store className="h-3 w-3 shrink-0" /> {kategori.ad}
                    </span>
                  )}
                  {bolge?.mahalle && (
                    <span className="shrink-0 whitespace-nowrap rounded-full bg-[#1B4332]/10 px-2 py-0.5 text-[10.5px] font-semibold text-[#1B4332] sm:text-xs dark:bg-emerald-500/20 dark:text-emerald-200">
                      {bolge.mahalle}
                    </span>
                  )}
                  {isletme.isletme_tipi === "bireysel" && (
                    <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[10.5px] font-semibold text-sky-800 sm:text-xs dark:border-sky-700/50 dark:bg-sky-950/50 dark:text-sky-200">
                      <User className="h-3 w-3 shrink-0" /> Bireysel
                    </span>
                  )}
                  {isletme.hayvan_dostu === true && (
                    <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-[#E7C666] bg-gradient-to-r from-[#FFFDF2] to-[#FFF6D6] px-2 py-0.5 text-[10.5px] font-semibold text-[#7A5200] sm:text-xs dark:border-[#C99B2E]/60 dark:from-[#332914] dark:to-[#292110] dark:text-[#FDE6A0]">
                      <svg
                        viewBox="0 0 24 24"
                        className="h-3.5 w-3.5 shrink-0 drop-shadow-[0_1px_1px_rgba(180,120,0,0.35)]"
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
                      {isletme.isletme_tipi === "bireysel" ? "Hayvan Dostu" : "Hayvan Dostu İşletme"}
                    </span>
                  )}
                  {mahalleDestekcisiAktifMi(isletme) && (
                    <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-emerald-300/80 bg-emerald-50 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-800 sm:text-xs dark:border-emerald-700/60 dark:bg-emerald-950/60 dark:text-emerald-200">
                      <HeartHandshake className="h-3 w-3 shrink-0" /> Mahalle Destekçisi
                    </span>
                  )}
                </div>
                <h3 className="mt-2 break-words [overflow-wrap:anywhere] text-lg font-bold leading-snug text-[#1B4332] dark:text-[#FAF8F5]">
                  {isletme.ad}
                </h3>
              </div>
              {!vitrinUrl && (
                <button
                  type="button"
                  onClick={swipe.dismiss}
                  aria-label="Kapat"
                  className="shrink-0 rounded-full bg-white p-2 text-[#1B4332] shadow-sm backdrop-blur-sm transition hover:bg-stone-100 dark:border dark:border-white/15 dark:bg-black/55 dark:text-white dark:hover:bg-black/75"
                >
                  <X size={18} />
                </button>
              )}
            </div>

            <div className="mt-3 space-y-2 text-xs text-slate-700 dark:text-stone-300">
              {isletme.calisma_saatleri && (() => {
                const satirlar = calismaSaatleriSatirlari(isletme.calisma_saatleri);
                if (satirlar.length === 0) return null;
                return (
                  <div className="flex items-start gap-2">
                    <Clock size={15} className="mt-0.5 shrink-0 text-[#EA580C]" />
                    <div className="flex flex-col gap-0.5 text-xs tabular-nums sm:text-[13px]">
                      {satirlar.map((satir, idx) => {
                        const kapaliMi = /kapal[ıi]/i.test(satir);
                        return (
                          <span
                            key={`${satir}-${idx}`}
                            className={
                              kapaliMi
                                ? "text-stone-500 opacity-80 dark:text-stone-400"
                                : "text-slate-700 dark:text-stone-300"
                            }
                          >
                            {satir}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
              {isletme.adres && (
                <p className="flex items-start gap-2">
                  <MapPin size={15} className="mt-0.5 shrink-0 text-[#EA580C]" />
                  <span>{isletme.adres}</span>
                </p>
              )}
              {temizAciklama && (
                <p className="whitespace-pre-line leading-relaxed text-slate-600 dark:text-stone-300">
                  {temizAciklama}
                </p>
              )}
            </div>

            {/* Web Sitesi, Ek Açıklama & Güncel Katalog Rozetleri */}
            {(webHref || temizEkAciklama || katalogHref || (marketMi && gorseller.length > 0)) && (
              <div className="mt-3 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  {temizEkAciklama && (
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
                  )}
                  {(katalogHref || (marketMi && gorseller.length > 0)) &&
                    (gorseller.length > 0 ? (
                      <button
                        type="button"
                        onClick={() => {
                          esnafHareketKaydet(isletme.id, "menu_goruntuleme");
                          setLightboxIdx(0);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/80 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900 transition hover:bg-amber-100 dark:border-amber-600/50 dark:bg-amber-950/50 dark:text-amber-200 dark:hover:bg-amber-900/50"
                      >
                        <BookOpen size={12} className="shrink-0" />
                        <span>Güncel Katalog</span>
                      </button>
                    ) : (
                      katalogHref && (
                        <a
                          href={katalogHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/80 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900 transition hover:bg-amber-100 dark:border-amber-600/50 dark:bg-amber-950/50 dark:text-amber-200 dark:hover:bg-amber-900/50"
                        >
                          <BookOpen size={12} className="shrink-0" />
                          <span>Güncel Katalog</span>
                          <ExternalLink size={11} className="shrink-0" />
                        </a>
                      )
                    ))}
                  {webHref && (
                    <a
                      href={webHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-200 dark:border-white/15 dark:bg-white/10 dark:text-stone-200 dark:hover:bg-white/15"
                    >
                      <Globe size={12} className="shrink-0" />
                      Web Sitesi
                    </a>
                  )}
                </div>
                {temizEkAciklama && ekAciklamaAcik && (
                  <div className="rounded-xl border border-stone-200 bg-stone-50/80 p-3 text-sm leading-relaxed text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-stone-200">
                    <p className="whitespace-pre-line">{temizEkAciklama}</p>
                  </div>
                )}
              </div>
            )}

            {/* Geçici Dükkan Durumu Uyarıları */}
            {(paketGeciciKapali || sadeceNakitGecici) && (
              <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-semibold">
                {paketGeciciKapali && (
                  <span className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-amber-900 dark:border-amber-700/50 dark:bg-amber-950/50 dark:text-amber-200">
                    Sadece Gel-Al · {geciciDurumSaatMetni(isletme.gecici_paket_servis_kapali_bitis)}&apos;a kadar
                  </span>
                )}
                {sadeceNakitGecici && (
                  <span className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-amber-900 dark:border-amber-700/50 dark:bg-amber-950/50 dark:text-amber-200">
                    POS arızalı · Sadece Nakit ({geciciDurumSaatMetni(isletme.gecici_sadece_nakit_bitis)}&apos;a kadar)
                  </span>
                )}
              </div>
            )}

            {/* Hizmet ve Ödeme Rozetleri */}
            {(isletme.gel_al_aktif ||
              paketGoster ||
              isletme.nakit ||
              (!sadeceNakitGecici &&
                (isletme.kredi_karti ||
                  isletme.banka_karti ||
                  isletme.yemek_karti ||
                  isletme.kapida_kart)) ||
              isletme.kapida_nakit) && (
              <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-semibold">
                {isletme.gel_al_aktif && (
                  <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-emerald-800 dark:border-emerald-700/50 dark:bg-emerald-950/50 dark:text-emerald-200">
                    Gel-Al
                  </span>
                )}
                {paketGoster && (
                  <span className="rounded-full border border-orange-200 bg-orange-50 px-2.5 py-0.5 text-[#EA580C] dark:border-orange-700/50 dark:bg-orange-950/50 dark:text-orange-200">
                    {katYardimci.paketServisEtiketi}
                    {isletme.min_paket_tutari != null
                      ? ` (Min. ${isletme.min_paket_tutari} ₺)`
                      : ""}
                  </span>
                )}
                {isletme.nakit && (
                  <span className="rounded-full border border-stone-200 bg-white px-2.5 py-0.5 text-slate-700 dark:border-white/10 dark:bg-white/10 dark:text-stone-200">
                    Nakit
                  </span>
                )}
                {!sadeceNakitGecici && isletme.kredi_karti && (
                  <span className="rounded-full border border-stone-200 bg-white px-2.5 py-0.5 text-slate-700 dark:border-white/10 dark:bg-white/10 dark:text-stone-200">
                    Kredi Kartı
                  </span>
                )}
                {!sadeceNakitGecici && isletme.banka_karti && (
                  <span className="rounded-full border border-stone-200 bg-white px-2.5 py-0.5 text-slate-700 dark:border-white/10 dark:bg-white/10 dark:text-stone-200">
                    Banka Kartı
                  </span>
                )}
                {!sadeceNakitGecici && isletme.yemek_karti && katYardimci.yemekKartiGoster && (
                  <span className="rounded-full border border-stone-200 bg-white px-2.5 py-0.5 text-slate-700 dark:border-white/10 dark:bg-white/10 dark:text-stone-200">
                    Yemek Kartı
                  </span>
                )}
                {isletme.kapida_nakit && (
                  <span className="rounded-full border border-stone-200 bg-white px-2.5 py-0.5 text-slate-700 dark:border-white/10 dark:bg-white/10 dark:text-stone-200">
                    Kapıda Nakit
                  </span>
                )}
                {!sadeceNakitGecici && isletme.kapida_kart && (
                  <span className="rounded-full border border-stone-200 bg-white px-2.5 py-0.5 text-slate-700 dark:border-white/10 dark:bg-white/10 dark:text-stone-200">
                    Kapıda Kart
                  </span>
                )}
              </div>
            )}

            {/* Menü / Ürün Görselleri */}
            {gorseller.length > 0 && (
              <div className="mt-4 w-full min-w-0 max-w-full">
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-[#1B4332] dark:text-emerald-300">
                  {katalogHref ? "HAFTALIK BÜLTEN" : esnafGaleriBasligi(kategori?.slug, kategori?.ad)} ({gorseller.length})
                </p>
                <div className="flex w-full min-w-0 max-w-full gap-2 overflow-x-auto overscroll-x-contain pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {gorseller.map((src, idx) => (
                    <button
                      key={`${src}-${idx}`}
                      type="button"
                      onClick={() => {
                        esnafHareketKaydet(isletme.id, "menu_goruntuleme");
                        setLightboxIdx(idx);
                      }}
                      className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-[#EAE5DC] bg-stone-100 transition active:scale-95 dark:border-white/10 dark:bg-white/5"
                      aria-label={`Menü görseli ${idx + 1} büyüt`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={src} alt={`${isletme.ad} menü ${idx + 1}`} className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            </div>
            </div>
            {/* Aksiyon Butonları (alt kısımda sabit) */}
            {(waHref || telHref || igHref || onHaritaGit || haritaHref) && (() => {
              const waVar = Boolean(waHref);
              const waBtn = waHref ? (
                <a
                  key="wa"
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => esnafHareketKaydet(isletme.id, "whatsapp_siparis")}
                  className="btn-bevel-light flex min-w-0 flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-full border border-emerald-200 bg-emerald-50 px-2 py-2.5 text-[12px] font-bold text-emerald-800 transition hover:bg-emerald-100 sm:gap-1.5 sm:px-3 sm:text-sm dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200 dark:hover:bg-emerald-900/50"
                >
                  <MessageCircle size={15} className="shrink-0" />
                  <span className="sm:hidden">WhatsApp</span>
                  <span className="hidden sm:inline">WhatsApp&apos;tan Sor</span>
                </a>
              ) : null;
              const igBtn = igHref ? (
                <a
                  key="ig"
                  href={igHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => instagramUygulamasindaAc(e, igHref, isletme.instagram)}
                  className="btn-bevel-light flex min-w-0 flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-full border border-rose-200 bg-rose-50/90 px-2 py-2.5 text-[12px] font-bold text-rose-700 transition hover:bg-rose-100 sm:gap-1.5 sm:px-3 sm:text-sm dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-200 dark:hover:bg-rose-500/25"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true">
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
                  onClick={() => esnafHareketKaydet(isletme.id, "telefon_ara")}
                  className="btn-bevel-light flex min-w-0 flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-full border border-orange-300 bg-orange-100 px-2 py-2.5 text-[12px] font-bold text-orange-800 transition hover:bg-orange-200/80 sm:gap-1.5 sm:px-3 sm:text-sm dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300 dark:hover:bg-amber-500/25"
                >
                  <Phone size={15} className="shrink-0" />
                  <span className="sm:hidden">Ara</span>
                  <span className="hidden sm:inline">Hemen Ara</span>
                </a>
              ) : null;

              return (
                <div className="shrink-0 border-t border-[#EAE5DC]/70 bg-[#FAF8F5] px-4 pb-[calc(16px+env(safe-area-inset-bottom))] pt-3 sm:pb-4 dark:border-white/10 dark:bg-[#16221C]">
                <div className="flex w-full min-w-0 max-w-full flex-nowrap items-center gap-1.5 sm:gap-2">
                  {waVar ? (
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
                  )}
                  {onHaritaGit ? (
                    <button
                      type="button"
                      onClick={onHaritaGit}
                      aria-label="Haritada Gör"
                      title="Haritada Gör"
                      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#EAE5DC] bg-white text-[#1B4332] shadow-sm transition hover:bg-stone-50 active:scale-95 sm:h-11 sm:w-11 dark:border-white/15 dark:bg-white/10 dark:text-[#FAF8F5] dark:hover:bg-white/15"
                    >
                      <MapPin size={18} />
                    </button>
                  ) : (
                    haritaHref && (
                      <a
                        href={haritaHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Haritada Gör"
                        title="Haritada Gör"
                        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#EAE5DC] bg-white text-[#1B4332] shadow-sm transition hover:bg-stone-50 active:scale-95 sm:h-11 sm:w-11 dark:border-white/15 dark:bg-white/10 dark:text-[#FAF8F5] dark:hover:bg-white/15"
                      >
                        <MapPin size={18} />
                      </a>
                    )
                  )}
                </div>
                </div>
              );
            })()}
          </div>
        </div>,
        document.body
      )}

      <LightboxModal
        url={lightboxIdx !== null ? gorseller[lightboxIdx] ?? null : null}
        urls={lightboxIdx !== null ? gorseller : null}
        baslangicIdx={lightboxIdx ?? 0}
        alt={`${isletme.ad} menü görseli`}
        onKapat={() => setLightboxIdx(null)}
        altKatman={
          katalogHref
            ? () => (
                <a
                  href={katalogHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/60 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm backdrop-blur-md transition hover:bg-black/80"
                >
                  <span>Resmi Bülteni Aç</span>
                  <ExternalLink size={12} className="shrink-0" />
                </a>
              )
            : undefined
        }
      />

      <LightboxModal
        url={vitrinLightboxAcik && vitrinUrl ? vitrinUrl : null}
        alt={`${isletme.ad} vitrin görseli`}
        onKapat={() => setVitrinLightboxAcik(false)}
      />
    </>
  );
}
