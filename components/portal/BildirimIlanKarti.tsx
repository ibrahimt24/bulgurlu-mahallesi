"use client";

import { useState } from "react";
import { AlertTriangle, Calendar, Camera, Car, CheckCircle2, Clock, ExternalLink, Eye, Heart, ImageIcon, MapPin, MessageCircle, MessageSquare, Package, PawPrint, Phone, Tag, ZoomIn } from "lucide-react";
import { tamTarihSaat, zamanOnce } from "@/lib/tarihYardimci";
import { disBaglantiTikla, guvenliDisUrl } from "@/lib/disBaglanti";
import { instagramUygulamasindaAc } from "@/lib/instagram";
import { cozulduRozetEtiketi, dogrudanIletisimVarMi, gordumButonEtiketi, ihbarKalanSureMetni, ilanFiyatAyir, ilanLinkiCikar, ilanUcretsizAyir, instagramKullaniciTemizle, kayipBulunanMi, satilikOnEkAyir, whatsappUrlOlustur, type TemizGordumNotu } from "@/lib/ihbarYardimci";
import { IHBAR_TURU_BILGI, WHATSAPP_IZINLI_TURLER, type BuyukGorsel, type GordumHedef, type GorselDurumu, type IhbarTuru, type KayipBulunanTuru } from "@/lib/types";
import ResmiOnayRozeti from "@/components/ResmiOnayRozeti";
import UzunMetin from "@/components/portal/UzunMetin";

const PILL = "inline-flex items-center justify-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold transition-transform duration-200 active:scale-95";

const FOTO_USTU_ROZET: Record<IhbarTuru, string> = {
  genel: "border-slate-300/80 bg-white/80 text-slate-800",
  kayip_hayvan: "border-[#DC2626]/40 bg-white/80 text-[#B91C1C]",
  kayip_esya: "border-[#7C3AED]/40 bg-white/80 text-[#6D28D9]",
  bulunan_hayvan: "border-[#10B981]/40 bg-white/80 text-[#047857]",
  bulunan_esya: "border-[#2563EB]/40 bg-white/80 text-[#1D4ED8]",
  kaza: "border-[#E11D48]/40 bg-white/80 text-[#BE123C]",
  trafik: "border-[#D97706]/40 bg-white/80 text-[#B45309]",
  etkinlik: "border-[#0D9488]/40 bg-white/80 text-[#0F766E]",
  sahiplendirme: "border-[#DB2777]/40 bg-white/80 text-[#BE185D]",
  satilik_araniyor: "border-[#92400E]/40 bg-white/80 text-[#92400E]",
};

function kartTarihMetni(iso: string): string {
  const tarih = new Date(iso);
  if (!Number.isFinite(tarih.getTime())) return "";
  return tarih.toLocaleDateString("tr-TR", {
    timeZone: "Europe/Istanbul",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

/** Ana Sayfa (Mahalle Akışı) ve Kayıp & Bulunan sekmesi için ortak bildirim/ilan kartı. */
export default function BildirimIlanKarti({
  itemKey,
  ihbarId,
  tur,
  konum,
  aciklama,
  gorsel,
  gorselUrls,
  gorselDurumu,
  bitisZamani = null,
  zaman,
  telefon,
  whatsappTel = null,
  instagramKullanici = null,
  link = null,
  cozuldu,
  enlem,
  boylam,
  sonGorulme,
  gorulduNotlari = [],
  guncelMs,
  kartAcik,
  onAcikDegistir,
  kirikGorsel,
  onGorselHata,
  onBuyukGorsel,
  onKonumuGor,
  onGordumAc,
  vurgulu = false,
  onVurguTemizle,
}: {
  itemKey: string;
  ihbarId: string | null;
  tur: IhbarTuru;
  konum: string;
  aciklama: string;
  gorsel: string | null;
  gorselUrls?: string[];
  gorselDurumu?: GorselDurumu;
  bitisZamani?: string | null;
  zaman: string;
  telefon: string | null;
  whatsappTel?: string | null;
  instagramKullanici?: string | null;
  link?: string | null;
  cozuldu: boolean;
  enlem: number | null;
  boylam: number | null;
  sonGorulme: string | null;
  gorulduNotlari?: TemizGordumNotu[];
  guncelMs: number;
  kartAcik?: boolean;
  onAcikDegistir?: (v: boolean) => void;
  kirikGorsel: boolean;
  onGorselHata: () => void;
  onBuyukGorsel: (g: BuyukGorsel) => void;
  onKonumuGor: (ihbarId: string) => void;
  onGordumAc: (hedef: GordumHedef) => void;
  vurgulu?: boolean;
  onVurguTemizle?: () => void;
}) {
  const bilgi = IHBAR_TURU_BILGI[tur] ?? IHBAR_TURU_BILGI.genel;
  const kb = kayipBulunanMi(tur);
  const esyaMi = tur === "kayip_esya" || tur === "bulunan_esya";
  const kazaTrafikMi = tur === "kaza" || tur === "trafik";
  const TurIkon =
    tur === "kaza"
      ? Car
      : tur === "trafik"
        ? AlertTriangle
        : tur === "etkinlik"
          ? Calendar
          : tur === "sahiplendirme"
            ? Heart
            : tur === "satilik_araniyor"
              ? Tag
              : esyaMi
                ? Package
                : kb
                  ? PawPrint
                  : MessageSquare;
  const { temizMetin: linkTemizHam, ilanUrl: ilanDisUrl, ilanEtiket: ilanDisEtiket } =
    ilanLinkiCikar(aciklama.trim());
  const { ucretsiz: satilikUcretsiz, temizMetin: ucretsizTemizHam } =
    ilanUcretsizAyir(linkTemizHam);
  const { fiyat: ilanFiyat, temizMetin: linkTemizAciklama } =
    ilanFiyatAyir(ucretsizTemizHam);
  const { altRozet: satilikAltRozet, temizMetin: aciklamaTemiz } =
    tur === "satilik_araniyor"
      ? satilikOnEkAyir(linkTemizAciklama)
      : { altRozet: null, temizMetin: linkTemizAciklama };
  const gosterRozet = satilikAltRozet ?? (kb ? bilgi.kisa : bilgi.etiket);
  const gosterAciklama = aciklamaTemiz.length > 0 && aciklamaTemiz !== konum.trim();
  const satirIdxKart = aciklamaTemiz.indexOf("\n");
  const ilkSatirKart = satirIdxKart !== -1 ? aciklamaTemiz.slice(0, satirIdxKart).trim() : "";
  const ilanBaslik =
    satirIdxKart !== -1 && ilkSatirKart.length > 0 && ilkSatirKart.length <= 70
      ? ilkSatirKart
      : konum;
  const waUrl =
    !cozuldu && WHATSAPP_IZINLI_TURLER.includes(tur)
      ? whatsappUrlOlustur(whatsappTel, ilanBaslik)
      : null;
  const konumButonVar = Boolean(!cozuldu && ihbarId && enlem != null && boylam != null);
  const gosterilecekTelefon = kazaTrafikMi ? null : telefon;
  const sagButonVar = Boolean(!cozuldu && (gosterilecekTelefon || (kb && ihbarId)));
  const cokluButon = [Boolean(link), Boolean(waUrl), konumButonVar, sagButonVar].filter(Boolean).length > 1;
  const [notlarAcik, setNotlarAcik] = useState(false);
  const gosterilecekNotlar = notlarAcik ? gorulduNotlari : gorulduNotlari.slice(0, 1);
  const notToggleVar = gorulduNotlari.length > 1;
  const kalanSure = ihbarKalanSureMetni(bitisZamani, guncelMs);
  const gorselBekliyor = gorselDurumu === "bekliyor";
  const tumGorseller =
    gorselUrls && gorselUrls.length > 0 ? gorselUrls : gorsel ? [gorsel] : [];
  const kapakGorsel = tumGorseller[0] ?? null;
  const gorselGoster = Boolean(
    kapakGorsel &&
      !kirikGorsel &&
      !gorselBekliyor &&
      gorselDurumu !== "reddedildi" &&
      (!kazaTrafikMi || gorselDurumu === "onaylandi")
  );
  const yedekKutuGoster = Boolean(
    !gorselGoster &&
      !gorselBekliyor &&
      gorselDurumu !== "reddedildi" &&
      !kazaTrafikMi &&
      tur !== "etkinlik" &&
      (gorsel || kb)
  );

  return (
    <article
      id={ihbarId ? `kayip-ilan-${ihbarId}` : undefined}
      onClick={vurgulu ? onVurguTemizle : undefined}
      className={`relative flex flex-col rounded-2xl border p-3.5 shadow-[0_4px_20px_rgba(27,67,50,0.06)] transition-all duration-300 active:scale-[0.99] ${
        vurgulu
          ? tur === "satilik_araniyor"
            ? satilikUcretsiz
              ? "border-emerald-400 bg-emerald-50/70 ring-1 ring-emerald-300/60 dark:border-emerald-600/70 dark:bg-emerald-950/35 dark:ring-emerald-600/40"
              : "border-[#92400E]/40 bg-amber-50/70 ring-1 ring-[#92400E]/25 dark:border-amber-700/60 dark:bg-amber-950/30 dark:ring-amber-700/40"
            : "border-red-200 bg-red-50/85 ring-1 ring-red-200/70 dark:border-red-800/60 dark:bg-red-950/35 dark:ring-red-800/40"
          : cozuldu
            ? "border-stone-200/80 bg-white/70 opacity-70 dark:border-white/10 dark:bg-[#16221C]/70"
            : tur === "satilik_araniyor" && satilikUcretsiz
              ? "border-emerald-300 bg-white/95 shadow-emerald-100/50 hover:border-emerald-400 dark:border-emerald-600/50 dark:bg-[#16221C]/90 dark:hover:border-emerald-500/70"
              : tur === "satilik_araniyor"
                ? "border-[#92400E]/25 bg-white/95 dark:border-amber-700/40 dark:bg-[#16221C]/90"
                : "border-stone-200/80 bg-white/95 dark:border-white/10 dark:bg-[#16221C]/90"
      }`}
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-[5px] rounded-[11px] border ${
          cozuldu
            ? "border-emerald-200/80 dark:border-emerald-500/20"
            : tur === "satilik_araniyor" && satilikUcretsiz
              ? "border-emerald-200 dark:border-emerald-600/30"
              : tur === "satilik_araniyor"
                ? "border-[#92400E]/15 dark:border-amber-700/25"
                : "border-stone-200/80 dark:border-white/10"
        }`}
      />
      {gorselGoster ? (
        <div className="mb-2.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (vurgulu) onVurguTemizle?.();
              onBuyukGorsel({
                url: kapakGorsel!,
                urls: tumGorseller,
                baslik: konum,
                rozet: cozuldu
                  ? `${gosterRozet} · ${cozulduRozetEtiketi(tur, linkTemizAciklama)}`
                  : gosterRozet,
                rozetStil: cozuldu
                  ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                  : bilgi.rozet,
                aciklama,
              });
            }}
            aria-label="Fotoğrafı büyüt"
            className="group relative block aspect-[16/10] w-full cursor-pointer overflow-hidden rounded-xl border border-stone-200/80 bg-stone-100 transition-transform duration-200 active:scale-[0.99] dark:border-white/10 dark:bg-stone-900/70"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={kapakGorsel!}
              alt=""
              aria-hidden="true"
              loading="lazy"
              className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-100 blur-md brightness-90"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={kapakGorsel!}
              alt={konum}
              loading="lazy"
              onError={onGorselHata}
              className="relative z-10 block h-full w-full object-contain object-center"
            />
            <div className="pointer-events-none absolute left-2.5 top-2.5 z-20 flex flex-wrap items-center gap-1.5">
              {cozuldu ? (
                <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-emerald-700/60 bg-emerald-600/85 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-white shadow-sm backdrop-blur-md">
                  <CheckCircle2 size={11} /> {cozulduRozetEtiketi(tur, linkTemizAciklama)}
                </span>
              ) : (
                <>
                  {tur === "satilik_araniyor" && satilikUcretsiz ? (
                    <span className="inline-flex items-center whitespace-nowrap rounded-full border border-emerald-700/60 bg-emerald-600/85 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-white shadow-sm backdrop-blur-md">
                      ÜCRETSİZ
                    </span>
                  ) : (
                    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide shadow-sm backdrop-blur-md ${FOTO_USTU_ROZET[tur] ?? FOTO_USTU_ROZET.genel}`}>
                      <TurIkon size={11} /> {gosterRozet}
                    </span>
                  )}
                  {kalanSure && (
                    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-white/20 bg-slate-900/75 px-2 py-0.5 text-[10px] font-semibold text-white shadow-sm backdrop-blur-md">
                      <Clock size={10} /> {kalanSure}
                    </span>
                  )}
                </>
              )}
            </div>
            {tumGorseller.length > 1 && (
              <span className="pointer-events-none absolute right-2.5 top-2.5 z-20 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-bold leading-none text-white shadow-sm backdrop-blur-md">
                +{tumGorseller.length - 1}
              </span>
            )}
            <span className="pointer-events-none absolute bottom-2 right-2 z-20 flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-md transition group-hover:bg-black/75">
              <ZoomIn size={13} />
            </span>
          </button>
          <div className="mt-2 flex items-center justify-between gap-2">
            <span className="inline-flex max-w-full items-center gap-1 rounded-md border border-[#e5e0d8] bg-[#f4f1ec] px-2 py-0.5 text-[12px] font-medium text-[#475569] dark:border-white/10 dark:bg-white/[0.06] dark:text-white/90">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#EA580C]" />
              <span className={`min-w-0 break-words [overflow-wrap:anywhere] ${!kartAcik ? "line-clamp-2" : ""}`}>
                {konum}
              </span>
            </span>
            <span
              title={tamTarihSaat(zaman)}
              className="shrink-0 whitespace-nowrap text-xs font-medium text-slate-500 dark:text-stone-300"
            >
              {kartTarihMetni(zaman)}
            </span>
          </div>
        </div>
      ) : (
        <div className="flex items-start gap-3">
          {yedekKutuGoster && (
            <div className="flex h-16 w-16 shrink-0 self-start items-center justify-center rounded-xl border border-stone-200/80 bg-[#FAF8F5] text-[#1B4332] dark:border-white/10 dark:bg-white/5 dark:text-stone-300">
              <TurIkon size={24} />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
              {cozuldu ? (
                <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 size={11} /> {cozulduRozetEtiketi(tur, linkTemizAciklama)}
                  </span>
                </div>
              ) : (
                <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                  {tur === "satilik_araniyor" && satilikUcretsiz ? (
                    <span className="inline-flex items-center whitespace-nowrap rounded-full border border-emerald-500/30 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-700 dark:border-emerald-700/60 dark:bg-emerald-950/50 dark:text-emerald-300">
                      ÜCRETSİZ
                    </span>
                  ) : (
                    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${bilgi.rozet}`}>
                      <TurIkon size={11} /> {gosterRozet}
                    </span>
                  )}
                  {kalanSure && (
                    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-stone-200/80 bg-[#FAF8F5] px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:border-white/10 dark:bg-white/10 dark:text-stone-300">
                      <Clock size={10} /> {kalanSure}
                    </span>
                  )}
                </div>
              )}
              <span
                title={tamTarihSaat(zaman)}
                className="ml-auto shrink-0 whitespace-nowrap text-xs font-medium text-slate-500 dark:text-stone-300"
              >
                {kartTarihMetni(zaman)}
              </span>
            </div>
            <div className="mt-1.5">
              <span className="inline-flex max-w-full items-center gap-1 rounded-md border border-[#e5e0d8] bg-[#f4f1ec] px-2 py-0.5 text-[12px] font-medium text-[#475569] dark:border-white/10 dark:bg-white/[0.06] dark:text-white/90">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#EA580C]" />
                <span className={`min-w-0 break-words [overflow-wrap:anywhere] ${!kartAcik ? "line-clamp-2" : ""}`}>
                  {konum}
                </span>
              </span>
            </div>
            {gorselBekliyor && (
              <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-lg border border-amber-200/80 bg-amber-50/80 px-2.5 py-1 text-[11px] font-medium text-amber-800 dark:border-amber-800/50 dark:bg-amber-950/40 dark:text-amber-300">
                <ImageIcon size={12} className="shrink-0" /> Fotoğraf yükleniyor...
              </p>
            )}
          </div>
        </div>
      )}
      {tur === "satilik_araniyor" && !satilikUcretsiz && ilanFiyat && (
        <div className="mt-2 w-full">
          <span className="inline-flex items-center whitespace-nowrap rounded-full border border-[#92400E]/25 bg-amber-50/90 px-2.5 py-0.5 text-xs font-bold text-[#92400E] dark:border-amber-700/50 dark:bg-amber-950/50 dark:text-amber-200">
            {ilanFiyat}
          </span>
        </div>
      )}
      {gosterAciklama && (() => {
        const satirIdx = aciklamaTemiz.indexOf("\n");
        const ilkSatir = satirIdx !== -1 ? aciklamaTemiz.slice(0, satirIdx).trim() : "";
        const baslikVar = satirIdx !== -1 && ilkSatir.length > 0 && ilkSatir.length <= 70;
        const kalanMetin = baslikVar ? aciklamaTemiz.slice(satirIdx + 1).trim() : aciklamaTemiz;
        if (!baslikVar && !kalanMetin) return null;
        return (
          <div className="mt-2.5 w-full">
            {baslikVar && (
              <p className="min-w-0 w-full break-words [overflow-wrap:anywhere] text-[15px] font-bold leading-snug text-[#1B4332] dark:text-[#FAF8F5]">
                {ilkSatir}
              </p>
            )}
            {kalanMetin && (
              <div className={baslikVar ? "mt-1" : ""}>
                <UzunMetin
                  metin={kalanMetin}
                  satirSiniri={3}
                  acik={kartAcik}
                  onDegistir={onAcikDegistir}
                />
              </div>
            )}
          </div>
        );
      })()}
      {tur === "sahiplendirme" && (() => {
        const temizIg = instagramKullaniciTemizle(instagramKullanici);
        if (!temizIg) return null;
        const igHref = `https://instagram.com/${temizIg}`;
        return (
          <div className="mt-2 w-full">
            <a
              href={igHref}
              target="_blank"
              rel="noopener noreferrer"
              draggable={false}
              onContextMenu={(e) => e.preventDefault()}
              onClick={(e) => {
                instagramUygulamasindaAc(e, igHref, temizIg);
                if (!e.defaultPrevented) disBaglantiTikla(e, igHref);
              }}
              className="inline-flex max-w-full select-none [-webkit-touch-callout:none] items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs text-amber-900 transition hover:bg-amber-100 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200 dark:hover:bg-amber-950/60"
            >
              <span className="shrink-0 font-medium text-amber-800/80 dark:text-amber-300/80">
                İlan sahibi:
              </span>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true">
                <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
              </svg>
              <span className="truncate font-semibold">@{temizIg}</span>
            </a>
          </div>
        );
      })()}
      {gorulduNotlari.length > 0 ? (
        <div className="mt-2.5 w-full space-y-1.5 border-t border-amber-500/20 pt-2">
          <p className="text-[10px] font-bold uppercase tracking-wide text-amber-800 dark:text-amber-300">
            Görüldü / Bilgi Notları ({gorulduNotlari.length})
          </p>
          {gosterilecekNotlar.map((not) => (
            <div
              key={not.id}
              className="rounded-xl border border-amber-500/20 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-900 dark:text-amber-200"
            >
              <div className="mb-0.5 flex items-center justify-between gap-2">
                <span className="inline-flex min-w-0 items-center gap-1 font-semibold">
                  <span className="truncate">{not.gonderen}</span>
                  {not.is_admin === true && <ResmiOnayRozeti />}
                </span>
                <span className="shrink-0 text-[10px] opacity-75">
                  {zamanOnce(not.created_at, guncelMs)}
                </span>
              </div>
              {gorulduNotlari.length === 1 ? (
                <UzunMetin
                  metin={not.metin}
                  satirSiniri={2}
                  sinif="!text-[11px] !text-amber-900 dark:!text-amber-200"
                />
              ) : (
                <p
                  className={
                    notlarAcik
                      ? "whitespace-pre-wrap break-words [overflow-wrap:anywhere] leading-relaxed"
                      : "line-clamp-2 break-words [overflow-wrap:anywhere] leading-relaxed"
                  }
                >
                  {not.metin}
                </p>
              )}
            </div>
          ))}
          {notToggleVar && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setNotlarAcik((v) => !v);
              }}
              className="text-[11px] font-semibold text-amber-800 underline underline-offset-2 transition hover:text-amber-900 dark:text-amber-300 dark:hover:text-amber-200"
            >
              {notlarAcik ? "Notları gizle" : `Tüm notları gör (${gorulduNotlari.length})`}
            </button>
          )}
        </div>
      ) : sonGorulme && (
        <p className="mt-2.5 w-full rounded-xl border border-amber-500/20 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-medium text-amber-800 dark:text-amber-300">
          <span className="font-bold">Son Görülme Notu:</span> {sonGorulme}
        </p>
      )}
      {(!cozuldu || link) && (link || (!cozuldu && tur === "satilik_araniyor" && Boolean(ilanDisUrl && ilanDisEtiket)) || waUrl || konumButonVar || sagButonVar) && (() => {
        const telefonHedef = !cozuldu && gosterilecekTelefon ? guvenliDisUrl(`tel:${gosterilecekTelefon}`) : null;
        const waHedef = !cozuldu && waUrl ? guvenliDisUrl(waUrl) : null;
        const detayHedef = link ? guvenliDisUrl(link) : null;
        const satilikDisHedef = !cozuldu && tur === "satilik_araniyor" && ilanDisUrl && ilanDisEtiket ? guvenliDisUrl(ilanDisUrl) : null;
        const konumVar = Boolean(konumButonVar && ihbarId);
        const kayipHerZamanGoster = tur === "kayip_hayvan" || tur === "kayip_esya";
        const dogrudanIletisim = dogrudanIletisimVarMi({
          telefon: telefonHedef,
          whatsapp: waHedef,
          instagram: tur === "sahiplendirme" ? instagramKullanici : null,
          ilanUrl: satilikDisHedef,
        });
        const gordumButonVar = Boolean(
          !cozuldu && kb && ihbarId && (kayipHerZamanGoster || !dogrudanIletisim)
        );

        if (!detayHedef && !satilikDisHedef && !waHedef && !telefonHedef && !konumVar && !gordumButonVar) {
          return null;
        }

        const gordumAc = () =>
          onGordumAc({
            key: itemKey.startsWith("kb-") ? itemKey : `kb-${ihbarId}`,
            konum,
            tur: tur as KayipBulunanTuru,
            ozet: aciklama,
          });

        return (
          <div className="mt-3 flex w-full flex-col gap-2">
            {(satilikDisHedef || waHedef || telefonHedef || gordumButonVar || konumVar) && (
              <div className="flex w-full flex-wrap items-center gap-2">
                {satilikDisHedef && (
                  <a
                    href={satilikDisHedef}
                    target="_blank"
                    rel="noopener noreferrer"
                    draggable={false}
                    onContextMenu={(e) => e.preventDefault()}
                    onClick={(e) => disBaglantiTikla(e, satilikDisHedef)}
                    className="btn-bevel-light inline-flex h-10 min-w-0 flex-1 select-none [-webkit-touch-callout:none] items-center justify-center gap-1.5 overflow-hidden whitespace-nowrap rounded-full border border-[#92400E]/30 bg-[#92400E]/10 px-3 text-xs font-semibold text-[#92400E] transition-transform hover:bg-[#92400E]/15 active:scale-95 dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-200 dark:hover:bg-amber-950/70"
                  >
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate whitespace-nowrap">{ilanDisEtiket}</span>
                  </a>
                )}
                {waHedef ? (
                  <a
                    href={waHedef}
                    target="_blank"
                    rel="noopener noreferrer"
                    draggable={false}
                    onContextMenu={(e) => e.preventDefault()}
                    onClick={(e) => disBaglantiTikla(e, waHedef)}
                    className="btn-bevel-light inline-flex h-10 min-w-0 flex-1 select-none [-webkit-touch-callout:none] items-center justify-center gap-1.5 overflow-hidden whitespace-nowrap rounded-full border border-emerald-200 bg-emerald-50 px-3 text-xs font-semibold text-emerald-800 transition-transform hover:bg-emerald-100 active:scale-95 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200 dark:hover:bg-emerald-900/50"
                  >
                    <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate whitespace-nowrap">
                      {telefonHedef || satilikDisHedef ? "WhatsApp" : "WhatsApp'tan Yaz"}
                    </span>
                  </a>
                ) : telefonHedef && !satilikDisHedef ? (
                  <a
                    href={telefonHedef}
                    draggable={false}
                    onContextMenu={(e) => e.preventDefault()}
                    onClick={(e) => disBaglantiTikla(e, telefonHedef)}
                    className="btn-bevel-light inline-flex h-10 min-w-0 flex-1 select-none [-webkit-touch-callout:none] items-center justify-center gap-1.5 overflow-hidden whitespace-nowrap rounded-full border border-orange-300 bg-orange-100 px-3 text-xs font-semibold text-orange-800 transition-transform hover:bg-orange-200/80 active:scale-95 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300 dark:hover:bg-amber-500/25"
                  >
                    <Phone className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate whitespace-nowrap">Ara</span>
                  </a>
                ) : !satilikDisHedef && gordumButonVar ? (
                  <button
                    type="button"
                    onClick={gordumAc}
                    className={`btn-bevel-light inline-flex h-10 min-w-0 flex-1 items-center justify-center gap-1.5 overflow-hidden whitespace-nowrap rounded-full border px-3 text-xs font-semibold leading-none transition-transform active:scale-95 ${
                      tur === "sahiplendirme"
                        ? "border-pink-300 bg-pink-50 text-pink-700 hover:bg-pink-100 dark:border-pink-500/30 dark:bg-pink-500/15 dark:text-pink-300 dark:hover:bg-pink-500/25"
                        : tur === "satilik_araniyor"
                          ? "border-[#92400E]/30 bg-[#92400E]/10 text-[#92400E] hover:bg-[#92400E]/15 dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-200 dark:hover:bg-amber-950/70"
                          : "border-sky-300 bg-sky-100 text-sky-800 hover:bg-sky-200/80 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-500/25"
                    }`}
                  >
                    {tur === "sahiplendirme" ? (
                      <Heart className="h-3.5 w-3.5 shrink-0" />
                    ) : tur === "satilik_araniyor" ? (
                      <Tag className="h-3.5 w-3.5 shrink-0" />
                    ) : (
                      <Eye className="h-3.5 w-3.5 shrink-0" />
                    )}
                    <span className="truncate whitespace-nowrap">{gordumButonEtiketi(tur)}</span>
                  </button>
                ) : null}

                {(waHedef || satilikDisHedef) && telefonHedef && (
                  <a
                    href={telefonHedef}
                    draggable={false}
                    onContextMenu={(e) => e.preventDefault()}
                    onClick={(e) => disBaglantiTikla(e, telefonHedef)}
                    aria-label="Ara"
                    title="Ara"
                    className="btn-bevel-light inline-flex h-10 w-10 shrink-0 select-none [-webkit-touch-callout:none] items-center justify-center rounded-full border border-orange-300 bg-orange-100 text-orange-800 transition-transform hover:bg-orange-200/80 active:scale-95 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300 dark:hover:bg-amber-500/25"
                  >
                    <Phone className="h-4 w-4 shrink-0" />
                  </a>
                )}

                {(waHedef || telefonHedef) && gordumButonVar && (
                  <button
                    type="button"
                    onClick={gordumAc}
                    aria-label={gordumButonEtiketi(tur)}
                    title={gordumButonEtiketi(tur)}
                    className={`btn-bevel-light inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-transform active:scale-95 ${
                      tur === "sahiplendirme"
                        ? "border-pink-300 bg-pink-50 text-pink-700 hover:bg-pink-100 dark:border-pink-500/30 dark:bg-pink-500/15 dark:text-pink-300 dark:hover:bg-pink-500/25"
                        : tur === "satilik_araniyor"
                          ? "border-[#92400E]/30 bg-[#92400E]/10 text-[#92400E] hover:bg-[#92400E]/15 dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-200 dark:hover:bg-amber-950/70"
                          : "border-sky-300 bg-sky-100 text-sky-800 hover:bg-sky-200/80 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-500/25"
                    }`}
                  >
                    {tur === "sahiplendirme" ? (
                      <Heart className="h-4 w-4 shrink-0" />
                    ) : tur === "satilik_araniyor" ? (
                      <Tag className="h-4 w-4 shrink-0" />
                    ) : (
                      <Eye className="h-4 w-4 shrink-0" />
                    )}
                  </button>
                )}

                {konumVar && ihbarId && (
                  <button
                    type="button"
                    onClick={() => onKonumuGor(ihbarId)}
                    aria-label="Konumu Gör"
                    title="Konumu Gör"
                    className="btn-bevel-light inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#d5d0c8] bg-white text-stone-700 transition-transform hover:bg-stone-50 active:scale-95 dark:border-white/12 dark:bg-white/8 dark:text-stone-200 dark:hover:bg-white/12"
                  >
                    <MapPin className="h-4 w-4 shrink-0" />
                  </button>
                )}
              </div>
            )}

            {detayHedef && (
              <a
                href={detayHedef}
                target="_blank"
                rel="noopener noreferrer"
                draggable={false}
                onContextMenu={(e) => e.preventDefault()}
                onClick={(e) => disBaglantiTikla(e, detayHedef)}
                className={`${PILL} btn-bevel-light h-10 w-full select-none [-webkit-touch-callout:none] border border-[#d5d0c8] bg-white px-4 text-[#1B4332] hover:bg-stone-50 dark:border-white/12 dark:bg-white/8 dark:text-stone-200 dark:hover:bg-white/12`}
              >
                <Camera className="h-3.5 w-3.5 shrink-0" /> Detay
              </a>
            )}
          </div>
        );
      })()}
    </article>
  );
}
