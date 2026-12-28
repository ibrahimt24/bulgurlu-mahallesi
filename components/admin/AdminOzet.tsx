"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronRight, PlusCircle, Store, Pill, Map, Megaphone, Package, PawPrint, CheckCircle2, Sparkles, Edit3, Clock, ExternalLink, Image as ImageIcon, Car, AlertTriangle, Calendar, Heart, MessageCircle, MessageSquare, Phone, RefreshCw, Tag, Trash2, type LucideIcon } from "lucide-react";
import ResmiOnayRozeti from "@/components/ResmiOnayRozeti";
import { createClient } from "@/lib/supabase/client";
import { cozulenDurumEtiketi, duzeltmeTalebiMi, gordumBilgisiMi, gorselleriGetir, ihbarKalanSureMetni, ihbarSuresiDolduMu, ilanFiyatAyir, ilanLinkiCikar, ilanUcretsizAyir, kayipBulunanMi, satilikOnEkAyir, whatsappNumaraTemizle } from "@/lib/ihbarYardimci";
import { storageGorselleriSil } from "@/lib/storageSil";
import { useMesajSilGeriAl } from "@/hooks/useMesajSilGeriAl";
import { IHBAR_TURU_BILGI, KATEGORI_ETIKET, type Duyuru, type Ihbar, type IlanMesaji } from "@/lib/types";
import { VARSAYILAN_MAHALLE, type MahalleId } from "@/lib/mahalleler";
import LightboxModal from "@/components/LightboxModal";
import IhbarDuzenleModal from "./IhbarDuzenleModal";
import MesajSilGeriAlBar from "./MesajSilGeriAlBar";

/** Kompakt ihbar kartı: solda foto önizleme, sağda yeşil ONAYLA / kırmızı REDDET ve çözüldü butonu. */
export function IhbarKarti({
  i, onDurum, onSil, onCozuldu, onDuzenle, onGorselOnayla, onGorselReddet, onAsilDuzenle, onAsilSil, yedekGorselUrl, secili, onSecimDegistir, tazeUyari, onKartDokun, mesajlar, onMesajOkundu, onMesajSil,
}: {
  i: Ihbar;
  onDurum: (id: string, d: Ihbar["durum"]) => void;
  onSil?: (id: string) => void;
  onCozuldu?: (id: string, cozuldu: boolean) => void;
  onDuzenle?: (i: Ihbar) => void;
  onGorselOnayla?: (id: string) => void;
  onGorselReddet?: (i: Ihbar) => void;
  onAsilDuzenle?: () => void;
  onAsilSil?: () => void;
  yedekGorselUrl?: string | null;
  secili?: boolean;
  onSecimDegistir?: () => void;
  tazeUyari?: boolean;
  onKartDokun?: () => void;
  mesajlar?: IlanMesaji[];
  onMesajOkundu?: (mesajId: string, okundu: boolean) => void;
  onMesajSil?: (mesajId: string) => void;
}) {
  const rozet =
    i.durum === "onaylandi" ? "bg-green-100 text-green-700" : i.durum === "reddedildi" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700";
  const tur = i.tur ?? "genel";
  const turBilgi = IHBAR_TURU_BILGI[tur] ?? IHBAR_TURU_BILGI.genel;
  const duzeltmeMi = duzeltmeTalebiMi(i.aciklama);
  const cozuldu = Boolean(i.cozuldu);
  const gorselBekliyor = i.gorsel_durumu === "bekliyor";
  const gorselReddedildi = i.gorsel_durumu === "reddedildi";
  const kalanSure = ihbarKalanSureMetni(i.bitis_zamani);
  const suresiDoldu = ihbarSuresiDolduMu(i.bitis_zamani);
  const bitisSaatMetni = i.bitis_zamani
    ? new Date(i.bitis_zamani).toLocaleString("tr-TR", {
        day: "2-digit",
        month: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;
  const [selectedImageIdx, setSelectedImageIdx] = useState<number | null>(null);
  const [mesajLightbox, setMesajLightbox] = useState<{ urls: string[]; idx: number } | null>(null);
  const [gorselHata, setGorselHata] = useState(false);
  const [mesajlarAcik, setMesajlarAcik] = useState(false);
  const kayitGorselleri = gorselleriGetir(i);
  const tumGorseller = kayitGorselleri.length > 0 ? kayitGorselleri : yedekGorselUrl ? [yedekGorselUrl] : [];
  const gorselUrl = tumGorseller[0] ?? null;

  useEffect(() => {
    setGorselHata(false);
  }, [gorselUrl]);

  const { temizMetin: linkTemizHam, ilanUrl: ilanDisUrl, ilanEtiket: ilanDisEtiket } =
    ilanLinkiCikar((i.aciklama ?? "").trim());
  const { ucretsiz: satilikUcretsiz, temizMetin: ucretsizTemizHam } =
    ilanUcretsizAyir(linkTemizHam);
  const { fiyat: ilanFiyat, temizMetin: linkTemizAciklama } =
    ilanFiyatAyir(ucretsizTemizHam);
  const { altRozet: satilikAltRozet, temizMetin: aciklamaTemiz } =
    tur === "satilik_araniyor"
      ? satilikOnEkAyir(linkTemizAciklama)
      : { altRozet: null, temizMetin: linkTemizAciklama };
  const rozetEtiket = satilikAltRozet ?? turBilgi.etiket;
  const satirIdx = aciklamaTemiz.indexOf("\n");
  const ilkSatir = satirIdx !== -1 ? aciklamaTemiz.slice(0, satirIdx).trim() : "";
  const ilanBasligi =
    satirIdx !== -1 && ilkSatir.length > 0 && ilkSatir.length <= 70
      ? ilkSatir
      : i.sokak_adi;

  const esyaMi = tur === "kayip_esya" || tur === "bulunan_esya";
  const hayvanMi = tur === "kayip_hayvan" || tur === "bulunan_hayvan";
  const kayipMi = tur === "kayip_hayvan" || tur === "kayip_esya";
  const bulunanMi = tur === "bulunan_hayvan" || tur === "bulunan_esya";
  const YedekIkon =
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
                : hayvanMi
                  ? PawPrint
                  : MessageSquare;
  const yedekStil = kayipMi
    ? "border border-red-200 bg-red-50 text-acil"
    : bulunanMi
      ? "border border-sky-200 bg-sky-50 text-sky-700"
      : "border border-stone-200 bg-stone-100 text-slate-600";

  return (
    <>
    <div
      onClick={onKartDokun}
      className={`flex gap-3 rounded-2xl border p-3 shadow-sm transition-colors ${
        tazeUyari
          ? "animate-bekleyen-red border-red-400 bg-red-50/40"
          : gorselBekliyor
            ? "border-amber-400 bg-amber-50/30 ring-1 ring-amber-300/60"
            : cozuldu || suresiDoldu
              ? "border-slate-200/80 bg-slate-50 opacity-80"
              : "border-slate-200/80 bg-white"
      }`}
    >
      <div className="flex w-16 shrink-0 flex-col gap-1.5">
        <div className="h-16 w-16 overflow-hidden rounded-xl bg-gumus">
          {gorselUrl && !gorselHata ? (
            <button
              type="button"
              onClick={() => setSelectedImageIdx(0)}
              aria-label="Fotoğrafı büyüt"
              className="group relative block h-full w-full cursor-pointer overflow-hidden rounded-xl focus:outline-none"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={gorselUrl}
                alt=""
                onError={() => setGorselHata(true)}
                className="h-full w-full object-cover transition duration-150 group-hover:scale-[1.03] group-hover:opacity-90"
              />
              {tumGorseller.length > 1 && (
                <span className="pointer-events-none absolute left-1 top-1 rounded-full bg-black/65 px-1.5 py-0.5 text-[9px] font-bold leading-none text-white">
                  +{tumGorseller.length - 1}
                </span>
              )}
            </button>
          ) : (
            <div className={`flex h-full w-full items-center justify-center rounded-xl ${yedekStil}`}>
              <YedekIkon size={22} />
            </div>
          )}
        </div>
        {tumGorseller.length > 1 && (
          <div className="flex gap-1">
            {tumGorseller.slice(1).map((ekUrl, ekIdx) => (
              <button
                key={ekUrl}
                type="button"
                onClick={() => setSelectedImageIdx(ekIdx + 1)}
                aria-label={`Fotoğraf ${ekIdx + 2}`}
                className="h-7 w-7 overflow-hidden rounded-md border border-slate-200 bg-gumus"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={ekUrl} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1">
              {onSecimDegistir && (
                <input
                  type="checkbox"
                  checked={Boolean(secili)}
                  onChange={onSecimDegistir}
                  aria-label="İhbarı seç"
                  className="mr-1 h-4 w-4 shrink-0 cursor-pointer accent-vurgu"
                />
              )}
              <span className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${turBilgi.rozet}`}>
                {rozetEtiket}
              </span>
              {tur === "satilik_araniyor" && satilikUcretsiz && (
                <span className="inline-block whitespace-nowrap rounded-full border border-emerald-200 bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-800">
                  ÜCRETSİZ İLAN
                </span>
              )}
              {tur === "satilik_araniyor" && !satilikUcretsiz && ilanFiyat && (
                <span className="inline-block whitespace-nowrap rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                  {ilanFiyat}
                </span>
              )}
              {duzeltmeMi ? (
                <span className="inline-block rounded-full border border-orange-300 bg-orange-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-orange-900">
                  Düzeltme / Hata Talebi · Haritada yok
                </span>
              ) : gordumBilgisiMi(i.aciklama) ? (
                <span className="inline-block rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-amber-800">
                  [GÖRÜLDÜ / BİLGİ] · Haritada yok
                </span>
              ) : (i.enlem == null || i.boylam == null) ? (
                <span className="inline-block rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-slate-500">
                  Haritada yok
                </span>
              ) : null}
              {cozuldu && (
                <span className="inline-flex items-center gap-0.5 rounded-full border border-green-300 bg-green-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-green-800">
                  <CheckCircle2 size={10} /> {cozulenDurumEtiketi(tur)}
                </span>
              )}
              {gorselBekliyor && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-400 bg-amber-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-900">
                  <ImageIcon size={10} /> Fotoğraf Onay Bekliyor
                </span>
              )}
              {gorselReddedildi && (
                <span className="inline-block rounded-full border border-slate-300 bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                  Fotoğraf Reddedildi
                </span>
              )}
              {bitisSaatMetni && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                    suresiDoldu
                      ? "border-rose-200 bg-rose-50 text-rose-700"
                      : "border-slate-200 bg-slate-100 text-slate-700"
                  }`}
                >
                  <Clock size={10} /> Bitiş: {bitisSaatMetni}
                  {kalanSure ? ` · ${kalanSure}` : ""}
                </span>
              )}
            </div>
            <p className="mt-0.5 min-w-0 w-full break-words [overflow-wrap:anywhere] text-sm font-bold text-lacivert">{i.sokak_adi}</p>
          </div>
          <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${rozet}`}>{i.durum}</span>
        </div>
        {(() => {
          const ham = aciklamaTemiz;
          const satirIdx = ham.indexOf("\n");
          const ilkSatir = satirIdx !== -1 ? ham.slice(0, satirIdx).trim() : "";
          const baslikVar = satirIdx !== -1 && ilkSatir.length > 0 && ilkSatir.length <= 70 && !gordumBilgisiMi(i.aciklama ?? "") && !duzeltmeMi;
          return (
            <>
              <p className="mt-0.5 min-w-0 w-full whitespace-pre-line break-words [overflow-wrap:anywhere] text-xs text-slate-600">
                {baslikVar ? (
                  <>
                    <span className="font-semibold text-[#1B4332]">{ilkSatir}</span>
                    {"\n"}
                    {ham.slice(satirIdx + 1).trim()}
                  </>
                ) : (
                  ham
                )}
              </p>
              {ilanDisUrl && ilanDisEtiket && (
                <a
                  href={ilanDisUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex items-center gap-1 rounded-full border border-[#92400E]/30 bg-[#92400E]/10 px-2 py-0.5 text-[10px] font-semibold text-[#92400E] hover:bg-[#92400E]/15"
                >
                  <ExternalLink size={10} /> {ilanDisEtiket}
                </a>
              )}
            </>
          );
        })()}
        <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-slate-500">
          <span>Gönderen:</span>
          {i.gonderen_ad && (
            <span className="inline-flex min-w-0 items-center gap-1 break-words [overflow-wrap:anywhere]">
              <span>{i.gonderen_ad}</span>
              {i.is_admin === true && <ResmiOnayRozeti />}
            </span>
          )}
          {i.gonderen_iletisim && <span className="shrink-0 whitespace-nowrap font-medium text-slate-700">{i.gonderen_iletisim}</span>}
          {!i.gonderen_ad && !i.gonderen_iletisim && <span>Anonim</span>}
          {i.telefon_paylas && <span className="shrink-0 whitespace-nowrap">(İlanda açık)</span>}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {duzeltmeMi && onAsilDuzenle && (
            <button
              type="button"
              onClick={onAsilDuzenle}
              className="inline-flex items-center gap-1 rounded-md bg-[#1B4332] px-2.5 py-1 text-[11px] font-bold text-white active:scale-95"
            >
              <Edit3 size={12} /> Asıl Kaydı Düzenle
            </button>
          )}
          {duzeltmeMi && onAsilSil && (
            <button
              type="button"
              onClick={onAsilSil}
              className="inline-flex items-center gap-1 rounded-md border border-red-300 bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700 active:scale-95"
            >
              Asıl Kaydı Sil
            </button>
          )}
          {gorselBekliyor && onGorselOnayla && (
            <button
              type="button"
              onClick={() => onGorselOnayla(i.id)}
              className="inline-flex items-center gap-1 rounded-md bg-sky-600 px-2.5 py-1 text-[11px] font-extrabold tracking-wide text-white active:scale-95"
            >
              <ImageIcon size={12} /> Fotoğrafı Onayla
            </button>
          )}
          {gorselBekliyor && onGorselReddet && (
            <button
              type="button"
              onClick={() => onGorselReddet(i)}
              className="inline-flex items-center gap-1 rounded-md border border-red-300 bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700 active:scale-95"
            >
              Fotoğrafı Reddet
            </button>
          )}
          {i.durum !== "onaylandi" && (
            <button onClick={() => onDurum(i.id, "onaylandi")} className="rounded-md bg-green-600 px-3 py-1 text-[11px] font-extrabold tracking-wide text-white active:scale-95">ONAYLA</button>
          )}
          {i.durum !== "reddedildi" && (
            <button onClick={() => onDurum(i.id, "reddedildi")} className="rounded-md bg-acil px-3 py-1 text-[11px] font-extrabold tracking-wide text-white active:scale-95">REDDET</button>
          )}
          {i.durum === "onaylandi" && onCozuldu && (
            cozuldu ? (
              <button
                onClick={() => onCozuldu(i.id, false)}
                className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 active:scale-95"
              >
                {tur === "sahiplendirme"
                  ? "Sahiplendirildi Geri Al"
                  : tur === "satilik_araniyor"
                    ? "Satıldı / Tamamlandı Geri Al"
                    : "Çözüldü Geri Al"}
              </button>
            ) : (
              <button
                onClick={() => onCozuldu(i.id, true)}
                className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-extrabold tracking-wide text-white active:scale-95"
              >
                <CheckCircle2 size={12} />{" "}
                {tur === "sahiplendirme"
                  ? "Sahiplendirildi İşaretle"
                  : tur === "satilik_araniyor"
                    ? "Satıldı / Tamamlandı İşaretle"
                    : tur === "kaza" || tur === "trafik" || tur === "etkinlik"
                      ? "Çözüldü İşaretle"
                      : "Bulundu / Çözüldü İşaretle"}
              </button>
            )
          )}
          {onDuzenle && (
            <button
              type="button"
              onClick={() => onDuzenle(i)}
              className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-lacivert active:scale-95"
            >
              <Edit3 size={12} /> Düzenle
            </button>
          )}
          {onSil && <button onClick={() => onSil(i.id)} className="ml-auto text-[11px] font-semibold text-slate-400 underline">Sil</button>}
        </div>

        {mesajlar && mesajlar.length > 0 && (() => {
          const okunmamisSayi = mesajlar.filter((m) => !m.okundu_mu).length;
          const uyariAktif = okunmamisSayi > 0 && !mesajlarAcik;
          return (
            <div className="mt-2.5 border-t border-slate-200/80 pt-2">
              <button
                type="button"
                onClick={() => setMesajlarAcik((v) => !v)}
                className={`flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs font-bold transition-colors ${
                  uyariAktif
                    ? "animate-pulse border-red-300 bg-red-50/80 text-red-800 hover:bg-red-100/80"
                    : "border-transparent bg-slate-50 text-lacivert hover:bg-slate-100"
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <MessageSquare size={13} className="text-[#EA580C]" />
                  <span>İlana Gelen Mesajlar ({mesajlar.length})</span>
                  {okunmamisSayi > 0 && (
                    <span className="rounded-full bg-red-600 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                      {okunmamisSayi} yeni
                    </span>
                  )}
                </span>
                <ChevronDown
                  size={14}
                  className={`shrink-0 transition-transform duration-200 ${mesajlarAcik ? "rotate-180" : ""}`}
                />
              </button>

              {mesajlarAcik && (
                <div className="mt-2 space-y-2">
                  {mesajlar.map((m) => {
                    const rozetBilgi =
                      m.mesaj_turu === "sahiplendirme_iletisimi"
                        ? { etiket: "Sahiplendirme İletişimi", sinif: "border-pink-200 bg-pink-50 text-pink-700" }
                        : m.mesaj_turu === "duzeltme_bildirimi"
                          ? { etiket: "Düzeltme", sinif: "border-orange-200 bg-orange-50 text-orange-800" }
                          : { etiket: "Görüldü / Bilgi", sinif: "border-sky-200 bg-sky-50 text-sky-800" };
                    const telHref = m.gonderen_iletisim
                      ? `tel:${m.gonderen_iletisim.replace(/\s+/g, "")}`
                      : null;
                    const waTemiz = whatsappNumaraTemizle(m.gonderen_iletisim);
                    const gonderenAd = m.gonderen_ad?.trim() || "";
                    const waMesaj = `Merhaba${gonderenAd ? ` ${gonderenAd}` : ""}, Bulgurlu Mahallesi uygulamasındaki "${ilanBasligi}" ilanına yazdığınız mesaj için ulaşıyoruz.`;
                    const waHref = waTemiz
                      ? `https://wa.me/${waTemiz}?text=${encodeURIComponent(waMesaj)}`
                      : null;
                    const tarihStr = new Date(m.created_at).toLocaleString("tr-TR", {
                      day: "2-digit",
                      month: "2-digit",
                      hour: "2-digit",
                      minute: "2-digit",
                    });
                    return (
                      <div
                        key={m.id}
                        onClick={() => {
                          if (!m.okundu_mu) onMesajOkundu?.(m.id, true);
                        }}
                        className={`rounded-xl border p-2.5 text-xs transition-colors ${
                          m.okundu_mu
                            ? "border-slate-200 bg-white"
                            : "cursor-pointer border-red-200 bg-red-50/70"
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold ${rozetBilgi.sinif}`}>
                            {rozetBilgi.etiket}
                          </span>
                          <span className="text-[10px] font-medium text-slate-400">{tarihStr}</span>
                        </div>
                        <p className="mt-1.5 whitespace-pre-line break-words [overflow-wrap:anywhere] text-xs leading-relaxed text-slate-800">
                          {m.mesaj}
                        </p>
                        {m.fotograflar && m.fotograflar.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {m.fotograflar.map((fotoUrl, fIdx) => (
                              <button
                                key={`${m.id}-foto-${fIdx}`}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setMesajLightbox({ urls: m.fotograflar!, idx: fIdx });
                                }}
                                aria-label={`Mesaj fotoğrafı ${fIdx + 1}`}
                                className="h-14 w-14 overflow-hidden rounded-lg border border-slate-200 bg-slate-100 transition hover:opacity-90 active:scale-95"
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={fotoUrl}
                                  alt={`Mesaj fotoğrafı ${fIdx + 1}`}
                                  loading="lazy"
                                  decoding="async"
                                  className="h-full w-full object-cover"
                                />
                              </button>
                            ))}
                          </div>
                        )}
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                          <span className="font-semibold text-lacivert">
                            {m.gonderen_ad?.trim() || "İsimsiz"}
                          </span>
                          {telHref && m.gonderen_iletisim && (
                            <a
                              href={telHref}
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 font-semibold text-emerald-700 underline decoration-emerald-300 shadow-sm"
                            >
                              <Phone size={11} /> {m.gonderen_iletisim}
                            </a>
                          )}
                          {waHref && (
                            <a
                              href={waHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1 rounded-md border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 transition hover:bg-emerald-100 active:scale-95"
                            >
                              <MessageCircle size={11} /> WhatsApp
                            </a>
                          )}
                          <div className="ml-auto flex items-center gap-1.5">
                            {onMesajOkundu && !m.okundu_mu && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onMesajOkundu(m.id, true);
                                }}
                                className="inline-flex items-center gap-1 rounded-md border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 transition active:scale-95"
                              >
                                <CheckCircle2 size={11} />
                                Okundu İşaretle
                              </button>
                            )}
                            {onMesajSil && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onMesajSil(m.id);
                                }}
                                aria-label="Mesajı sil"
                                className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-700 transition active:scale-95"
                              >
                                <Trash2 size={11} /> Sil
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })()}
      </div>
    </div>

    <LightboxModal
      url={selectedImageIdx !== null ? tumGorseller[selectedImageIdx] ?? null : null}
      urls={selectedImageIdx !== null ? tumGorseller : null}
      baslangicIdx={selectedImageIdx ?? 0}
      alt="İhbar fotoğrafı"
      onKapat={() => setSelectedImageIdx(null)}
      yeniSekmedeAc
    />
    <LightboxModal
      url={mesajLightbox ? mesajLightbox.urls[mesajLightbox.idx] ?? null : null}
      urls={mesajLightbox ? mesajLightbox.urls : null}
      baslangicIdx={mesajLightbox?.idx ?? 0}
      alt="Mesaj fotoğrafı"
      onKapat={() => setMesajLightbox(null)}
      yeniSekmedeAc
    />
    </>
  );
}

function Istatistik({ deger, etiket, vurgu }: { deger: number | string; etiket: string; vurgu?: boolean }) {
  return (
    <div
      className={`rounded-2xl border px-2 py-3 text-center shadow-sm transition-colors ${
        vurgu
          ? "animate-bekleyen-red border-red-400 bg-red-50/40"
          : "border-slate-200/80 bg-white"
      }`}
    >
      <p className="text-[11px] font-medium text-slate-500">{etiket}</p>
      <p className={`text-2xl font-extrabold ${vurgu ? "text-red-600" : "text-lacivert"}`}>{deger}</p>
    </div>
  );
}

type Hedef = "duyurular" | "ihbarlar" | "eczaneler" | "esnaf" | "esnaf_sistemi" | "harita" | "hikayeler";

/** Yönetici özet ekranı: 3'lü istatistik, hızlı aksiyonlar, onay bekleyen ihbarlar, aktif duyurular. */
export default function AdminOzet({
  git,
  onSayacDegisti,
  aktifMahalle = VARSAYILAN_MAHALLE,
}: {
  git: (s: Hedef) => void;
  onSayacDegisti?: () => void;
  aktifMahalle?: MahalleId;
}) {
  const [say, setSay] = useState({ duyuru: 0, ihbar: 0, nokta: 0, esnaf: 0 });
  const [bekleyen, setBekleyen] = useState<Ihbar[]>([]);
  const [aktifler, setAktifler] = useState<Duyuru[]>([]);
  const [anlikAktif, setAnlikAktif] = useState(0);
  const [gorulenIhbarIdler, setGorulenIhbarIdler] = useState<string[]>([]);
  const [duzenlenen, setDuzenlenen] = useState<Ihbar | null>(null);
  const [yedekGorseller, setYedekGorseller] = useState<Record<string, string>>({});
  const [ilanMesajlari, setIlanMesajlari] = useState<IlanMesaji[]>([]);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase.channel("bulgurlu-online");

    const guncelle = () => {
      const state = channel.presenceState();
      setAnlikAktif(Object.keys(state).length);
    };

    channel
      .on("presence", { event: "sync" }, guncelle)
      .on("presence", { event: "join" }, guncelle)
      .on("presence", { event: "leave" }, guncelle)
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const yukle = useCallback(async () => {
    const db = createClient();
    const sayim = (t: string, kosul?: [string, string | boolean], ortakDahil = false) => {
      let q = db.from(t).select("*", { count: "exact", head: true });
      q = ortakDahil
        ? q.in("mahalle_id", [aktifMahalle, "ortak"])
        : q.eq("mahalle_id", aktifMahalle);
      if (kosul) q = q.eq(kosul[0], kosul[1]);
      return q;
    };
    const [d, ih, n, e, bl, ad, gr, msj] = await Promise.all([
      sayim("duyurular", ["aktif_mi", true], true),
      db.from("ihbarlar").select("*", { count: "exact", head: true }).eq("mahalle_id", aktifMahalle).or("durum.eq.bekliyor,gorsel_durumu.eq.bekliyor"),
      sayim("harita_noktalari"),
      sayim("esnaf_rehberi", ["aktif_mi", true]),
      db.from("ihbarlar").select("*").eq("mahalle_id", aktifMahalle).or("durum.eq.bekliyor,gorsel_durumu.eq.bekliyor").order("created_at", { ascending: false }),
      db.from("duyurular").select("*").eq("aktif_mi", true).in("mahalle_id", [aktifMahalle, "ortak"]).order("created_at", { ascending: false }).limit(5),
      db.from("ihbarlar").select("id, sokak_adi, tur, aciklama, gorsel_url").eq("mahalle_id", aktifMahalle).not("gorsel_url", "is", null).order("created_at", { ascending: false }).limit(60),
      db.from("ilan_mesajlari").select("*").eq("mahalle_id", aktifMahalle).order("created_at", { ascending: false }),
    ]);
    if (!msj.error && Array.isArray(msj.data)) {
      setIlanMesajlari(msj.data as IlanMesaji[]);
    }
    const gMap: Record<string, string> = {};
    for (const row of (gr.data ?? []) as Pick<Ihbar, "id" | "sokak_adi" | "tur" | "aciklama" | "gorsel_url">[]) {
      if (!row.gorsel_url || gordumBilgisiMi(row.aciklama)) continue;
      const sokakKey = row.sokak_adi.trim().toLocaleLowerCase("tr-TR");
      const turKey = `${row.tur ?? "genel"}|${sokakKey}`;
      if (!gMap[sokakKey]) gMap[sokakKey] = row.gorsel_url;
      if (!gMap[turKey]) gMap[turKey] = row.gorsel_url;
    }
    setYedekGorseller(gMap);
    const bekleyenTemiz = ((bl.data ?? []) as Ihbar[]).filter(
      (i) => !gordumBilgisiMi(i.aciklama) && !duzeltmeTalebiMi(i.aciklama)
    );
    setSay({ duyuru: d.count ?? 0, ihbar: bekleyenTemiz.length, nokta: n.count ?? 0, esnaf: e.count ?? 0 });
    setBekleyen(bekleyenTemiz);
    setAktifler((ad.data ?? []) as Duyuru[]);
  }, [aktifMahalle]);
  useEffect(() => { yukle(); }, [yukle, aktifMahalle]);

  useEffect(() => {
    let iptal = false;
    const supabase = createClient();
    let debounceTimer: ReturnType<typeof setTimeout> | null = null;
    let kanal: ReturnType<typeof supabase.channel> | null = null;
    let mesajKanal: ReturnType<typeof supabase.channel> | null = null;

    const sessizYenile = () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        debounceTimer = null;
        yukle();
      }, 400);
    };

    const baglan = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (data.session?.access_token) {
          supabase.realtime.setAuth(data.session.access_token);
        }
      } catch {
        // yoksay
      }
      if (iptal) return;

      kanal = supabase
        .channel("admin-ozet-ihbarlar-canli")
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "ihbarlar" },
          () => sessizYenile()
        )
        .subscribe();

      mesajKanal = supabase
        .channel("admin-ozet-ilan-mesajlari-realtime")
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "ilan_mesajlari" },
          () => sessizYenile()
        )
        .subscribe();
    };

    baglan();

    return () => {
      iptal = true;
      if (debounceTimer) clearTimeout(debounceTimer);
      if (kanal) supabase.removeChannel(kanal);
      if (mesajKanal) supabase.removeChannel(mesajKanal);
    };
  }, [yukle]);

  const mesajHaritasi = useMemo(() => {
    const map: Record<string, IlanMesaji[]> = {};
    for (const m of ilanMesajlari) {
      if (!map[m.ana_ihbar_id]) map[m.ana_ihbar_id] = [];
      map[m.ana_ihbar_id].push(m);
    }
    return map;
  }, [ilanMesajlari]);

  const mesajOkunduDegistir = async (mesajId: string, okundu: boolean) => {
    const { error } = await createClient()
      .from("ilan_mesajlari")
      .update({ okundu_mu: okundu })
      .eq("id", mesajId);
    if (!error) {
      setIlanMesajlari((prev) =>
        prev.map((m) => (m.id === mesajId ? { ...m, okundu_mu: okundu } : m))
      );
      onSayacDegisti?.();
    }
  };

  const { bekleyenId, mesajSil, geriAl } = useMesajSilGeriAl(
    ilanMesajlari,
    setIlanMesajlari,
    onSayacDegisti
  );

  const [yenileniyor, setYenileniyor] = useState(false);
  const yenile = async () => {
    if (yenileniyor) return;
    setYenileniyor(true);
    try {
      await yukle();
    } finally {
      setYenileniyor(false);
    }
  };

  const durum = async (id: string, d: Ihbar["durum"]) => {
    await createClient().from("ihbarlar").update({ durum: d }).eq("id", id);
    yukle();
    onSayacDegisti?.();
  };
  const gorselOnayla = async (id: string) => {
    await createClient().from("ihbarlar").update({ gorsel_durumu: "onaylandi" }).eq("id", id);
    yukle();
    onSayacDegisti?.();
  };
  const gorselReddet = async (kayit: Ihbar) => {
    const db = createClient();
    const { error } = await db
      .from("ihbarlar")
      .update({ gorsel_durumu: "reddedildi", gorsel_url: null, gorsel_urls: null })
      .eq("id", kayit.id);
    if (error && (error.code === "PGRST204" || error.message?.includes("gorsel_urls"))) {
      await db.from("ihbarlar").update({ gorsel_durumu: "reddedildi", gorsel_url: null }).eq("id", kayit.id);
    }
    await storageGorselleriSil("ihbar-gorselleri", gorselleriGetir(kayit));
    yukle();
    onSayacDegisti?.();
  };
  const sil = async (id: string) => {
    if (confirm("Silinsin mi?")) {
      const kayit = bekleyen.find((x) => x.id === id);
      await createClient().from("ihbarlar").delete().eq("id", id);
      if (kayit) {
        await storageGorselleriSil("ihbar-gorselleri", gorselleriGetir(kayit));
      }
      yukle();
      onSayacDegisti?.();
    }
  };

  const aksiyonlar: { ad: string; Ikon: LucideIcon; renk: string; hedef: Hedef }[] = [
    { ad: "Yeni Duyuru Ekle", Ikon: PlusCircle, renk: "text-vurgu", hedef: "duyurular" },
    { ad: "Esnaf Sistemi", Ikon: Store, renk: "text-vurgu", hedef: "esnaf_sistemi" },
    { ad: "Esnaf / İlan Yönetimi", Ikon: Store, renk: "text-lacivert", hedef: "esnaf" },
    { ad: "Nöbetçi Eczaneler", Ikon: Pill, renk: "text-acil", hedef: "eczaneler" },
    { ad: "Harita Noktaları", Ikon: Map, renk: "text-green-700", hedef: "harita" },
    { ad: "Mahalle Hikayeleri (24 Sa)", Ikon: Sparkles, renk: "text-orange-700", hedef: "hikayeler" },
  ];

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 shadow-xs">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-600" />
          </span>
          Anlık Aktif: {anlikAktif} cihaz
        </span>

        <button
          type="button"
          onClick={yenile}
          disabled={yenileniyor}
          className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 shadow-xs transition hover:bg-emerald-100 active:scale-95 disabled:opacity-60"
        >
          <RefreshCw size={13} className={yenileniyor ? "animate-spin" : ""} />
          Yenile
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        <Istatistik deger={say.duyuru} etiket="Aktif Duyuru" />
        <Istatistik deger={say.ihbar} etiket="Bekleyen İhbar" vurgu={say.ihbar > 0} />
        <Istatistik deger={`${say.nokta}/${say.esnaf}`} etiket="Nokta / Esnaf" />
      </div>

      <div className="space-y-2">
        {aksiyonlar.map(({ ad, Ikon, renk, hedef }) => (
          <button key={ad} onClick={() => git(hedef)} className="flex w-full items-center gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 text-left shadow-sm active:scale-[.99]">
            <Ikon size={20} className={renk} />
            <span className="flex-1 text-sm font-semibold text-lacivert">{ad}</span>
            <ChevronRight size={18} className="text-slate-400" />
          </button>
        ))}
      </div>

      <div>
        <h2 className="mb-2 text-[13px] font-extrabold uppercase tracking-wider text-lacivert">Onay Bekleyen İhbarlar ({bekleyen.length})</h2>
        <div className="space-y-2.5">
          {bekleyen.length === 0 && <p className="text-sm text-slate-500">Bekleyen ihbar yok.</p>}
          {bekleyen.map((i) => {
            const gordumMu = gordumBilgisiMi(i.aciklama);
            const sokakKey = i.sokak_adi.trim().toLocaleLowerCase("tr-TR");
            const turKey = `${i.tur ?? "genel"}|${sokakKey}`;
            const klasikKb =
              i.tur === "kayip_hayvan" ||
              i.tur === "bulunan_hayvan" ||
              i.tur === "kayip_esya" ||
              i.tur === "bulunan_esya";
            const yedekGorselUrl = !i.gorsel_url
              ? (gordumMu ? yedekGorseller[sokakKey] : klasikKb ? yedekGorseller[turKey] : null) ?? null
              : null;
            return (
              <IhbarKarti
                key={i.id}
                i={i}
                onDurum={durum}
                onDuzenle={setDuzenlenen}
                onGorselOnayla={gorselOnayla}
                onGorselReddet={gorselReddet}
                onSil={sil}
                yedekGorselUrl={yedekGorselUrl}
                mesajlar={mesajHaritasi[i.id]}
                onMesajOkundu={mesajOkunduDegistir}
                onMesajSil={mesajSil}
                tazeUyari={!gorulenIhbarIdler.includes(i.id)}
                onKartDokun={() =>
                  setGorulenIhbarIdler((prev) => (prev.includes(i.id) ? prev : [...prev, i.id]))
                }
              />
            );
          })}
        </div>
      </div>

      <IhbarDuzenleModal
        ihbar={duzenlenen}
        onKapat={() => setDuzenlenen(null)}
        onKaydedildi={yukle}
      />

      <div>
        <h2 className="mb-2 text-[13px] font-extrabold uppercase tracking-wider text-lacivert">Aktif Duyurular</h2>
        <div className="space-y-2">
          {aktifler.length === 0 && <p className="text-sm text-slate-500">Aktif duyuru yok.</p>}
          {aktifler.map((d) => (
            <button
              key={d.id}
              onClick={() => git("duyurular")}
              className={`flex w-full items-center gap-2 rounded-2xl border border-slate-200/80 border-l-4 bg-white px-4 py-3 text-left shadow-sm ${d.kategori === "acil_kesinti" ? "border-l-acil" : "border-l-lacivert"}`}
            >
              <div className="min-w-0 flex-1">
                <p className="min-w-0 w-full break-words [overflow-wrap:anywhere] text-sm font-bold text-lacivert">{d.baslik}</p>
                <p className="text-[11px] text-slate-500">{KATEGORI_ETIKET[d.kategori]} · {d.push_gonderildi ? "Bildirim gönderildi" : "Bildirim gönderilmedi"}</p>
              </div>
              <ChevronRight size={18} className="shrink-0 text-slate-400" />
            </button>
          ))}
        </div>
      </div>

      <MesajSilGeriAlBar bekleyenId={bekleyenId} onGeriAl={geriAl} />
    </>
  );
}
