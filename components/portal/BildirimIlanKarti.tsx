"use client";

import { useState } from "react";
import { AlertTriangle, BadgeCheck, Calendar, Camera, Car, CheckCircle2, Clock, Eye, Heart, ImageIcon, MapPin, MessageCircle, MessageSquare, Package, PawPrint, Phone, ZoomIn } from "lucide-react";
import { tamTarihSaat, zamanOnce } from "@/lib/tarihYardimci";
import { disBaglantiTikla, guvenliDisUrl } from "@/lib/disBaglanti";
import { bildirimZamanMetni, cozulenDurumEtiketi, gordumButonEtiketi, ihbarKalanSureMetni, kayipBulunanMi, whatsappUrlOlustur, type TemizGordumNotu } from "@/lib/ihbarYardimci";
import { IHBAR_TURU_BILGI, WHATSAPP_IZINLI_TURLER, type BuyukGorsel, type GordumHedef, type GorselDurumu, type IhbarTuru, type KayipBulunanTuru } from "@/lib/types";
import UzunMetin from "@/components/portal/UzunMetin";

const PILL = "inline-flex items-center justify-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold transition-transform duration-200 active:scale-95";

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
            : esyaMi
              ? Package
              : kb
                ? PawPrint
                : MessageSquare;
  const aciklamaTemiz = aciklama.trim();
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
  const notToggleVar = gorulduNotlari.length > 1 || (gorulduNotlari[0]?.metin.length ?? 0) > 90;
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
      className={`flex flex-col rounded-2xl border p-3.5 shadow-[0_4px_20px_rgba(27,67,50,0.06)] transition-colors duration-300 ${
        vurgulu
          ? "border-red-200 bg-red-50/80 ring-1 ring-red-200/70 dark:border-red-800/60 dark:bg-red-950/35 dark:ring-red-800/40"
          : cozuldu
            ? "border-stone-200/80 bg-white/70 opacity-75 dark:border-white/10 dark:bg-[#16221C]/70"
            : "border-stone-200/80 bg-white dark:border-white/10 dark:bg-[#16221C]"
      }`}
    >
      <div className="flex items-start gap-3">
        {gorselGoster ? (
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
                  ? `${kb ? bilgi.kisa : bilgi.etiket} · ${cozulenDurumEtiketi(tur)}`
                  : kb
                    ? bilgi.kisa
                    : bilgi.etiket,
                rozetStil: cozuldu
                  ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                  : bilgi.rozet,
                aciklama,
              });
            }}
            aria-label="Fotoğrafı büyüt"
            className="group relative h-[84px] w-[84px] shrink-0 self-start cursor-pointer overflow-hidden rounded-xl border border-stone-200/80 bg-[#FAF8F5] transition-transform duration-200 active:scale-95 sm:h-24 sm:w-24 dark:border-white/10"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={kapakGorsel!}
              alt={konum}
              loading="lazy"
              onError={onGorselHata}
              className="block h-full w-full object-cover object-center"
            />
            {tumGorseller.length > 1 && (
              <span className="pointer-events-none absolute left-1 top-1 rounded-full bg-black/65 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white backdrop-blur-[2px]">
                +{tumGorseller.length - 1}
              </span>
            )}
            <span className="pointer-events-none absolute bottom-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-[2px] transition group-hover:bg-black/75">
              <ZoomIn size={11} />
            </span>
          </button>
        ) : (
          yedekKutuGoster && (
            <div className="flex h-[84px] w-[84px] shrink-0 self-start items-center justify-center rounded-xl border border-stone-200/80 bg-[#FAF8F5] text-[#1B4332] sm:h-24 sm:w-24 dark:border-white/10 dark:bg-white/5 dark:text-stone-300">
              <TurIkon size={24} />
            </div>
          )
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            {cozuldu ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-stone-200/80 bg-stone-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-stone-600 dark:border-white/10 dark:bg-white/10 dark:text-stone-300">
                  {kb ? bilgi.kisa : bilgi.etiket}
                </span>
                <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 size={11} /> {cozulenDurumEtiketi(tur)}
                </span>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${bilgi.rozet}`}>
                  <TurIkon size={11} /> {kb ? bilgi.kisa : bilgi.etiket}
                </span>
                {kalanSure && (
                  <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-stone-200/80 bg-[#FAF8F5] px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:border-white/10 dark:bg-white/10 dark:text-stone-300">
                    <Clock size={10} /> {kalanSure}
                  </span>
                )}
              </div>
            )}
            <span
              title={tamTarihSaat(zaman)}
              className="shrink-0 whitespace-nowrap rounded-full bg-[#FAF8F5] px-2 py-0.5 text-[10px] font-semibold text-slate-500 dark:bg-white/10 dark:text-stone-300"
            >
              {bildirimZamanMetni(zaman, guncelMs, tur)}
            </span>
          </div>
          <h3 className="mt-1 flex min-w-0 w-full items-center gap-1 break-words [overflow-wrap:anywhere] text-[15px] font-semibold leading-snug text-slate-900 dark:text-[#FAF8F5]/90">
            <MapPin size={12} className="shrink-0 text-[#EA580C]" />{" "}
            <span className={`min-w-0 break-words [overflow-wrap:anywhere] ${!kartAcik ? "line-clamp-2" : ""}`}>
              {konum}
            </span>
          </h3>
          {gorselBekliyor && (
            <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-lg border border-amber-200/80 bg-amber-50/80 px-2.5 py-1 text-[11px] font-medium text-amber-800 dark:border-amber-800/50 dark:bg-amber-950/40 dark:text-amber-300">
              <ImageIcon size={12} className="shrink-0" /> Fotoğraf yükleniyor...
            </p>
          )}
          {gosterAciklama && (() => {
            const satirIdx = aciklamaTemiz.indexOf("\n");
            const ilkSatir = satirIdx !== -1 ? aciklamaTemiz.slice(0, satirIdx).trim() : "";
            const baslikVar = satirIdx !== -1 && ilkSatir.length > 0 && ilkSatir.length <= 70;
            const kalanMetin = baslikVar ? aciklamaTemiz.slice(satirIdx + 1).trim() : aciklamaTemiz;
            return (
              <>
                {baslikVar && (
                  <p className="mt-1 min-w-0 w-full break-words [overflow-wrap:anywhere] text-xs font-semibold leading-snug text-[#1B4332] dark:text-[#FAF8F5]">
                    {ilkSatir}
                  </p>
                )}
                {kalanMetin && (
                  <UzunMetin
                    metin={kalanMetin}
                    acik={kartAcik}
                    onDegistir={onAcikDegistir}
                  />
                )}
              </>
            );
          })()}
        </div>
      </div>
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
                  {not.is_admin === true && (
                    <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[#EA580C]" aria-label="Onaylı yönetici" />
                  )}
                </span>
                <span className="shrink-0 text-[10px] opacity-75">
                  {zamanOnce(not.created_at, guncelMs)}
                </span>
              </div>
              <p
                className={
                  notlarAcik
                    ? "whitespace-pre-wrap break-words [overflow-wrap:anywhere] leading-relaxed"
                    : "line-clamp-2 break-words [overflow-wrap:anywhere] leading-relaxed"
                }
              >
                {not.metin}
              </p>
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
      {(!cozuldu || link) && (link || waUrl || konumButonVar || sagButonVar) && (
        waUrl && cokluButon ? (
          <div className="mt-3 flex w-full flex-col gap-2">
            {guvenliDisUrl(waUrl) && (
              <a
                href={guvenliDisUrl(waUrl)!}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => disBaglantiTikla(e, waUrl)}
                className="inline-flex h-10 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-emerald-300 bg-emerald-50 px-4 text-xs font-semibold text-emerald-800 transition-all duration-200 hover:bg-emerald-100 active:scale-95 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300"
              >
                <MessageCircle className="h-3.5 w-3.5 shrink-0" /> WhatsApp&apos;tan Yaz
              </a>
            )}
            <div className="flex w-full items-center gap-2">
              {link && guvenliDisUrl(link) && (
                <a
                  href={guvenliDisUrl(link)!}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => disBaglantiTikla(e, link)}
                  className={`${PILL} shrink-0 px-3 border border-[#d5d0c8] bg-white text-[#1B4332] shadow-sm hover:bg-stone-50 active:scale-[0.98] dark:border-white/10 dark:bg-white/10 dark:text-stone-200`}
                >
                  <Camera className="h-3.5 w-3.5 shrink-0" /> Detay
                </a>
              )}
              {konumButonVar && ihbarId && (
                <button
                  type="button"
                  onClick={() => onKonumuGor(ihbarId)}
                  className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-[#d5d0c8] bg-white px-3 text-[11px] font-semibold text-stone-700 shadow-sm transition-all duration-200 hover:bg-stone-50 active:scale-[0.98] sm:text-xs dark:border-white/10 dark:bg-white/10 dark:text-stone-200"
                >
                  <MapPin className="h-3.5 w-3.5 shrink-0" /> Konumu Gör
                </button>
              )}
              {!cozuldu && (
                gosterilecekTelefon && guvenliDisUrl(`tel:${gosterilecekTelefon}`) ? (
                  <a
                    href={guvenliDisUrl(`tel:${gosterilecekTelefon}`)!}
                    onClick={(e) => disBaglantiTikla(e, `tel:${gosterilecekTelefon}`)}
                    className="inline-flex h-10 min-w-0 flex-1 items-center justify-center gap-1.5 overflow-hidden whitespace-nowrap rounded-full border border-orange-300 bg-orange-100 px-3 text-[11px] font-semibold text-orange-800 transition-all duration-200 hover:bg-orange-200/80 active:scale-95 sm:text-xs dark:border-orange-800/60 dark:bg-orange-950/40 dark:text-orange-300"
                  >
                    <Phone className="h-3.5 w-3.5 shrink-0" /> <span className="truncate whitespace-nowrap">Ara</span>
                  </a>
                ) : (
                  kb &&
                  ihbarId && (
                    <button
                      type="button"
                      onClick={() =>
                        onGordumAc({
                          key: itemKey.startsWith("kb-") ? itemKey : `kb-${ihbarId}`,
                          konum,
                          tur: tur as KayipBulunanTuru,
                          ozet: aciklama,
                        })
                      }
                      className="inline-flex h-10 min-w-0 flex-1 items-center justify-center gap-1.5 overflow-hidden whitespace-nowrap rounded-full border border-sky-300 bg-sky-100 px-3 text-[12px] font-semibold leading-none text-sky-800 transition-all duration-200 hover:bg-sky-200/80 active:scale-95 sm:text-sm dark:border-sky-800/60 dark:bg-sky-950/40 dark:text-sky-300"
                    >
                      <Eye className="h-4 w-4 shrink-0" />
                      <span className="truncate whitespace-nowrap">{gordumButonEtiketi(tur)}</span>
                    </button>
                  )
                )
              )}
            </div>
          </div>
        ) : (
          <div className={cokluButon ? "mt-3 flex w-full flex-wrap items-center gap-2" : "mt-3 flex w-full justify-end"}>
            {link && guvenliDisUrl(link) && (
              <a
                href={guvenliDisUrl(link)!}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => disBaglantiTikla(e, link)}
                className={`${PILL} ${cokluButon ? "shrink-0 px-3" : "ml-auto w-auto px-5"} border border-[#d5d0c8] bg-white text-[#1B4332] shadow-sm hover:bg-stone-50 active:scale-[0.98] dark:border-white/10 dark:bg-white/10 dark:text-stone-200`}
              >
                <Camera className="h-3.5 w-3.5 shrink-0" /> Detay
              </a>
            )}
            {waUrl && guvenliDisUrl(waUrl) && (
              <a
                href={guvenliDisUrl(waUrl)!}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => disBaglantiTikla(e, waUrl)}
                className="ml-auto inline-flex h-10 w-auto items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-emerald-300 bg-emerald-50 px-5 text-[11px] font-semibold text-emerald-800 transition-all duration-200 hover:bg-emerald-100 active:scale-95 sm:text-xs dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300"
              >
                <MessageCircle className="h-3.5 w-3.5 shrink-0" /> WhatsApp&apos;tan Yaz
              </a>
            )}
            {konumButonVar && ihbarId && (
              <button
                type="button"
                onClick={() => onKonumuGor(ihbarId)}
                className={`${cokluButon ? "shrink-0 px-3" : "ml-auto w-auto px-5"} inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-[#d5d0c8] bg-white text-[11px] font-semibold text-stone-700 shadow-sm transition-all duration-200 hover:bg-stone-50 active:scale-[0.98] sm:text-xs dark:border-white/10 dark:bg-white/10 dark:text-stone-200`}
              >
                <MapPin className="h-3.5 w-3.5 shrink-0" /> Konumu Gör
              </button>
            )}
            {!cozuldu && (
              gosterilecekTelefon && guvenliDisUrl(`tel:${gosterilecekTelefon}`) ? (
                <a
                  href={guvenliDisUrl(`tel:${gosterilecekTelefon}`)!}
                  onClick={(e) => disBaglantiTikla(e, `tel:${gosterilecekTelefon}`)}
                  className={`${cokluButon ? "min-w-0 flex-1 px-3" : "ml-auto w-auto px-5"} inline-flex h-10 items-center justify-center gap-1.5 overflow-hidden whitespace-nowrap rounded-full border border-orange-300 bg-orange-100 text-[11px] font-semibold text-orange-800 transition-all duration-200 hover:bg-orange-200/80 active:scale-95 sm:text-xs dark:border-orange-800/60 dark:bg-orange-950/40 dark:text-orange-300`}
                >
                  <Phone className="h-3.5 w-3.5 shrink-0" /> <span className="truncate whitespace-nowrap">Ara</span>
                </a>
              ) : (
                kb &&
                ihbarId && (
                  <button
                    type="button"
                    onClick={() =>
                      onGordumAc({
                        key: itemKey.startsWith("kb-") ? itemKey : `kb-${ihbarId}`,
                        konum,
                        tur: tur as KayipBulunanTuru,
                        ozet: aciklama,
                      })
                    }
                    className={`${cokluButon ? "min-w-0 flex-1 px-3" : "ml-auto w-auto px-5"} inline-flex h-10 items-center justify-center gap-1.5 overflow-hidden whitespace-nowrap rounded-full border border-sky-300 bg-sky-100 text-[13px] font-semibold leading-none text-sky-800 transition-all duration-200 hover:bg-sky-200/80 active:scale-95 sm:text-sm dark:border-sky-800/60 dark:bg-sky-950/40 dark:text-sky-300`}
                  >
                    <Eye className="h-4 w-4 shrink-0" />
                    <span className="truncate whitespace-nowrap">{gordumButonEtiketi(tur)}</span>
                  </button>
                )
              )
            )}
          </div>
        )
      )}
    </article>
  );
}
