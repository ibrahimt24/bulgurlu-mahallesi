"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Camera, ChevronRight, MapPin, Navigation, Phone, Pill, Pin, Share, ZoomIn } from "lucide-react";
import { iosSafariStandaloneDegilMi } from "@/components/IosInstallBanner";
import type { TemizGordumNotu } from "@/lib/ihbarYardimci";
import { disBaglantiTikla, guvenliDisUrl } from "@/lib/disBaglanti";
import { formatTurkishTitle } from "@/lib/formatText";
import { zamanOnce } from "@/lib/tarihYardimci";
import {
  haritaAra,
  KATEGORI_ETIKET,
  type BuyukGorsel,
  type Duyuru,
  type DuyuruKategori,
  type Esnaf,
  type GordumHedef,
  type GorselDurumu,
  type IhbarTuru,
  type MahalleHikayesi,
  type NeighborhoodNews,
  type NobetciEczane,
} from "@/lib/types";
import type { OzelKart } from "@/components/admin/OzelKartYonetimi";
import { VARSAYILAN_MAHALLE, type MahalleId } from "@/lib/mahalleler";
import MahalleHikayeleriBar from "@/components/MahalleHikayeleriBar";
import MahalleHaberleriHero from "@/components/MahalleHaberleriHero";
import SponsorHeroVitrin from "@/components/SponsorHeroVitrin";
import AcilDuyuruCarousel from "@/components/portal/AcilDuyuruCarousel";
import AkisSkeleton from "@/components/portal/AkisSkeleton";
import BildirimIlanKarti from "@/components/portal/BildirimIlanKarti";
import UzunMetin from "@/components/portal/UzunMetin";
import { PORTAL_KAT_STIL, PORTAL_PILL } from "./portalStiller";

export type AkisFiltre = "tumu" | "kayip_hayvan" | "bulunan_esya" | "sahiplendirme" | "trafik" | "etkinlik" | "satilik_araniyor" | "genel";

export type AkisOgesi =
  | {
      key: string;
      kaynak: "duyuru";
      duyuruKat: DuyuruKategori;
      isPinned: boolean;
      ihbarTur?: IhbarTuru;
      baslik: string;
      aciklama: string;
      gorsel: string | null;
      gorselUrls?: string[];
      zaman: string;
      link: string | null;
      yer: string | null;
    }
  | {
      key: string;
      kaynak: "ihbar";
      duyuruKat?: DuyuruKategori;
      isPinned: boolean;
      ihbarTur: IhbarTuru;
      baslik: string;
      aciklama: string;
      gorsel: string | null;
      gorselUrls?: string[];
      zaman: string;
      link: string | null;
      yer: string | null;
      cozuldu: boolean;
      ihbarId: string;
      enlem: number | null;
      boylam: number | null;
      telefon: string | null;
      whatsappTel?: string | null;
      instagramKullanici?: string | null;
      gorselDurumu?: GorselDurumu;
      bitisZamani?: string | null;
      sonGorulme: string | null;
      gorulduNotlari?: TemizGordumNotu[];
    };

export interface AnaSayfaSekmesiProps {
  hikayeler: MahalleHikayesi[];
  onHikayeAc: (idx: number) => void;
  onHikayeEkleAc: () => void;
  acilDuyurular: Duyuru[];
  okunanDuyurular: string[];
  duraklatModalAcik: boolean;
  aktifSekmeAna: boolean;
  onAcilDuyuruAc: (d: Duyuru) => void;
  haberler: NeighborhoodNews[];
  sponsorlar: Esnaf[];
  onSponsorIncele: (s: Esnaf) => void;
  akisFiltre: AkisFiltre;
  onAkisFiltreDegistir: (f: AkisFiltre) => void;
  gorunenAkis: AkisOgesi[];
  acikAkisKartlar: Record<string, boolean>;
  onAcikAkisKartDegistir: (key: string, acik: boolean) => void;
  kirikGorseller: Record<string, boolean>;
  onGorselHata: (key: string) => void;
  onBuyukGorsel: (g: BuyukGorsel) => void;
  onKonumuGor: (ihbarId: string) => void;
  onGordumAc: (hedef: GordumHedef) => void;
  vurgulananIlanId?: string | null;
  onVurguTemizle?: () => void;
  guncelMs: number;
  canliEczaneler: NobetciEczane[];
  eczaneIdx: number;
  onSonrakiEczane: () => void;
  aktifEczane?: NobetciEczane;
  onEczaneHaritadaGor: (eczaneId: string) => void;
  ozelKart?: OzelKart | null;
  yukleniyor?: boolean;
  aktifMahalle?: MahalleId;
}

export default function AnaSayfaSekmesi({
  hikayeler,
  onHikayeAc,
  onHikayeEkleAc,
  acilDuyurular,
  okunanDuyurular,
  duraklatModalAcik,
  aktifSekmeAna,
  onAcilDuyuruAc,
  haberler,
  sponsorlar,
  onSponsorIncele,
  akisFiltre,
  onAkisFiltreDegistir,
  gorunenAkis,
  acikAkisKartlar,
  onAcikAkisKartDegistir,
  kirikGorseller,
  onGorselHata,
  onBuyukGorsel,
  onKonumuGor,
  onGordumAc,
  vurgulananIlanId = null,
  onVurguTemizle,
  guncelMs,
  canliEczaneler,
  eczaneIdx,
  onSonrakiEczane,
  aktifEczane,
  onEczaneHaritadaGor,
  ozelKart = null,
  yukleniyor = false,
  aktifMahalle = VARSAYILAN_MAHALLE,
}: AnaSayfaSekmesiProps) {
  const [gorunenAkisAdet, setGorunenAkisAdet] = useState(5);
  const [iosKurulumGoster, setIosKurulumGoster] = useState(false);
  const akisBasRef = useRef<HTMLHeadingElement>(null);
  const filtreRef = useRef<HTMLDivElement>(null);
  const [filtreKayma, setFiltreKayma] = useState({ sol: false, sag: false });

  const filtreKaymaOlc = useCallback(() => {
    const el = filtreRef.current;
    if (!el) return;
    const sol = el.scrollLeft > 2;
    const sag = el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
    setFiltreKayma((prev) => (prev.sol === sol && prev.sag === sag ? prev : { sol, sag }));
  }, []);

  useEffect(() => {
    const el = filtreRef.current;
    if (!el) return;
    filtreKaymaOlc();
    const ro = new ResizeObserver(filtreKaymaOlc);
    ro.observe(el);
    return () => ro.disconnect();
  }, [filtreKaymaOlc]);

  const filtreMaskStil =
    filtreKayma.sol || filtreKayma.sag
      ? (() => {
          const solDurak = filtreKayma.sol ? "transparent 0px, black 20px" : "black 0px";
          const sagDurak = filtreKayma.sag ? "black calc(100% - 20px), transparent 100%" : "black 100%";
          const grad = `linear-gradient(to right, ${solDurak}, ${sagDurak})`;
          return { maskImage: grad, WebkitMaskImage: grad };
        })()
      : undefined;
  const sonKaydirilanIdRef = useRef<string | null>(null);

  useEffect(() => {
    setIosKurulumGoster(iosSafariStandaloneDegilMi());
  }, []);

  useEffect(() => {
    setGorunenAkisAdet(5);
  }, [akisFiltre]);

  useLayoutEffect(() => {
    if (!vurgulananIlanId) {
      sonKaydirilanIdRef.current = null;
      return;
    }
    const hedefIdx = gorunenAkis.findIndex(
      (item) => item.kaynak === "ihbar" && item.ihbarId === vurgulananIlanId
    );
    if (hedefIdx >= gorunenAkisAdet) {
      setGorunenAkisAdet(hedefIdx + 1);
      return;
    }
    if (sonKaydirilanIdRef.current === vurgulananIlanId) return;
    const el = document.getElementById(`kayip-ilan-${vurgulananIlanId}`);
    if (el) {
      sonKaydirilanIdRef.current = vurgulananIlanId;
      el.scrollIntoView({ block: "center", behavior: "instant" as ScrollBehavior });
    }
  }, [vurgulananIlanId, gorunenAkis, gorunenAkisAdet]);

  const gosterilenAkis = gorunenAkis.slice(0, gorunenAkisAdet);
  const kalanAkis = gorunenAkis.length - gosterilenAkis.length;

  return (
    <>
      {/* MAHALLE HİKAYELERİ (24 Saatlik Günün Paylaşımları) */}
      <MahalleHikayeleriBar
        hikayeler={hikayeler}
        onHikayeAc={onHikayeAc}
        onEkleAc={onHikayeEkleAc}
      />

      {ozelKart?.aktif && ozelKart.gorsel_url && (
        <section aria-label={ozelKart.baslik || "Özel Duyuru"} className="mt-3 mb-2">
          <div className="relative block w-full rounded-2xl bg-gradient-to-br from-yellow-200 via-yellow-400 to-amber-500 p-[3px] shadow-[0_2px_12px_rgba(234,179,8,0.45)]">
            <div className="relative h-48 w-full overflow-hidden rounded-[13px] bg-black">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={ozelKart.gorsel_url}
                alt={ozelKart.baslik || "Özel Duyuru"}
                loading="lazy"
                className="block h-full w-full object-cover object-center"
              />
              {ozelKart.baslik && (
                <>
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/75 via-black/35 to-transparent" />
                  <p className="absolute inset-x-3.5 bottom-3 text-left text-sm font-semibold leading-snug text-white drop-shadow-sm">
                    {ozelKart.baslik}
                  </p>
                </>
              )}
            </div>
          </div>
        </section>
      )}

      <AcilDuyuruCarousel
        acilDuyurular={acilDuyurular}
        okunanDuyurular={okunanDuyurular}
        duraklatModalAcik={duraklatModalAcik}
        aktifSekmeAna={aktifSekmeAna}
        onDuyuruAc={onAcilDuyuruAc}
      />

      {/* MAHALLE HABERLERİ / ÖNE ÇIKANLAR HERO VİTRİN */}
      {haberler.length > 0 && (
        <h2 className="mb-2 mt-5 text-xs font-semibold uppercase tracking-[0.08em] text-[#1e3d32] sm:text-[13px] dark:text-emerald-300">
          Güncel Haberler
        </h2>
      )}
      <MahalleHaberleriHero haberler={haberler} />

      {/* SPONSOR HERO VİTRİN */}
      <SponsorHeroVitrin sponsorlar={sponsorlar} onIncele={onSponsorIncele} />

      {/* MAHALLE AKIŞI (duyurular + onaylı ihbarlar) */}
      <h2
        ref={akisBasRef}
        className="mb-2.5 mt-5 scroll-mt-20 text-xs font-semibold uppercase tracking-[0.08em] text-[#1e3d32] sm:text-[13px] dark:text-emerald-300"
      >
        Mahalle Akışı
      </h2>
      <div
        ref={filtreRef}
        onScroll={filtreKaymaOlc}
        style={filtreMaskStil}
        className="mb-3 flex w-full items-center gap-1.5 overflow-x-auto py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {(
          [
            ["tumu", "Tümü"],
            ["satilik_araniyor", "Satılık / Kiralık / Aranıyor"],
            ["kayip_hayvan", "Kayıp / Bulunan Hayvan"],
            ["bulunan_esya", "Kayıp / Bulunan Eşya"],
            ["sahiplendirme", "Sahiplendirme"],
            ["trafik", "Kaza / Trafik"],
            ["etkinlik", "Etkinlik"],
            ["genel", "Genel / Diğer"],
          ] as const
        ).map(([k, ad]) => (
          <button
            key={k}
            type="button"
            onClick={() => onAkisFiltreDegistir(k)}
            className={`shrink-0 whitespace-nowrap rounded-full border px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide transition-all duration-200 active:scale-95 ${
              akisFiltre === k
                ? "border-[#EA580C] bg-[#EA580C] text-white shadow-sm"
                : "border-stone-200/80 bg-white text-[#1B4332] hover:bg-[#FAF8F5] dark:border-white/10 dark:bg-[#16221C] dark:text-[#FAF8F5]"
            }`}
          >
            {ad}
          </button>
        ))}
      </div>

      <div className="min-h-[280px] [overflow-anchor:none]">
        {yukleniyor && gorunenAkis.length === 0 ? (
          <AkisSkeleton adet={3} />
        ) : gorunenAkis.length === 0 ? (
          <div className="flex min-h-[280px] items-center justify-center rounded-2xl border border-stone-200/80 bg-white/60 p-6 text-center dark:border-white/10 dark:bg-[#16221C]/60">
            <p className="text-sm text-slate-500 dark:text-stone-300">Bu filtre için kayıt bulunamadı.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {gosterilenAkis.map((o) => {
              if (o.kaynak === "duyuru" && o.duyuruKat) {
                const kartAcik = Boolean(acikAkisKartlar[o.key]);
                const st = PORTAL_KAT_STIL[o.duyuruKat];
                return (
                  <article
                    key={o.key}
                    className="flex flex-col rounded-2xl border border-stone-200/80 bg-white p-3.5 shadow-[0_4px_20px_rgba(27,67,50,0.06)] dark:border-white/10 dark:bg-[#16221C]"
                  >
                    <div className="flex items-start gap-3">
                      {o.gorsel && !kirikGorseller[o.key] && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onBuyukGorsel({
                              url: o.gorsel!,
                              baslik: o.baslik,
                              rozet: KATEGORI_ETIKET[o.duyuruKat],
                              rozetStil: "border-[#EAE5DC] bg-[#FAF8F5] text-[#1B4332]",
                              aciklama: o.aciklama,
                            });
                          }}
                          aria-label="Fotoğrafı büyüt"
                          className="group relative h-[84px] w-[84px] shrink-0 self-start cursor-pointer overflow-hidden rounded-xl border border-stone-200/80 bg-[#FAF8F5] transition-transform duration-200 active:scale-95 sm:h-24 sm:w-24 dark:border-white/10"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={o.gorsel}
                            alt={o.baslik}
                            loading="lazy"
                            onError={() => onGorselHata(o.key)}
                            className="block h-full w-full object-cover object-center"
                          />
                          <span className="pointer-events-none absolute bottom-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-[2px] transition group-hover:bg-black/75">
                            <ZoomIn size={11} />
                          </span>
                        </button>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          {!o.isPinned && (
                            <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${st.rozet}`}>
                              <st.Ikon size={12} /> {KATEGORI_ETIKET[o.duyuruKat]}
                            </span>
                          )}
                          <div className={`flex items-center gap-1.5 ${o.isPinned ? "w-full" : "shrink-0"}`}>
                            {o.isPinned && (
                              <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-[#1B4332]/25 bg-[#1B4332]/10 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-[#1B4332] dark:border-emerald-500/30 dark:bg-emerald-500/20 dark:text-emerald-300">
                                <Pin size={10} /> Sabitlendi
                              </span>
                            )}
                            <span className="shrink-0 whitespace-nowrap rounded-full bg-[#FAF8F5] px-2 py-0.5 text-[10px] font-semibold text-slate-500 dark:bg-white/10 dark:text-stone-300">
                              {zamanOnce(o.zaman, guncelMs)}
                            </span>
                            {o.isPinned && (
                              <span
                                aria-label="Sabitlenmiş bildirim"
                                className="ml-auto flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-orange-200/80 bg-orange-100 text-orange-700 dark:border-orange-800/60 dark:bg-orange-950/50 dark:text-orange-300"
                              >
                                <Pin className="h-3.5 w-3.5 rotate-45" />
                              </span>
                            )}
                          </div>
                        </div>
                        {o.yer && (
                          <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-stone-300">
                            <MapPin size={12} className="shrink-0 text-[#EA580C]" />
                            <span className="min-w-0 break-words [overflow-wrap:anywhere]">{o.yer}</span>
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="mt-2.5 w-full">
                      <h3 className={`min-w-0 w-full break-words [overflow-wrap:anywhere] text-[15px] font-semibold leading-snug text-[#1B4332] dark:text-[#FAF8F5] ${!kartAcik ? "line-clamp-2" : ""}`}>{o.baslik}</h3>
                      <div className="mt-1">
                        <UzunMetin
                          metin={o.aciklama}
                          acik={kartAcik}
                          satirSiniri={o.isPinned ? 2 : 4}
                          onDegistir={(v) => onAcikAkisKartDegistir(o.key, v)}
                        />
                      </div>
                      {o.link && guvenliDisUrl(o.link) && (
                        <a
                          href={guvenliDisUrl(o.link)!}
                          target="_blank"
                          rel="noopener noreferrer"
                          draggable={false}
                          onContextMenu={(e) => e.preventDefault()}
                          onClick={(e) => disBaglantiTikla(e, o.link)}
                          className={`${PORTAL_PILL} mt-2 select-none [-webkit-touch-callout:none] bg-[#1B4332] text-white`}
                        >
                          <Camera size={12} /> Detay
                        </a>
                      )}
                    </div>
                  </article>
                );
              }

              const kartAcik = Boolean(acikAkisKartlar[o.key]);
              return (
                <BildirimIlanKarti
                  key={o.key}
                  itemKey={o.key}
                  ihbarId={o.ihbarId}
                  tur={o.ihbarTur ?? "genel"}
                  konum={o.baslik}
                  aciklama={o.aciklama}
                  gorsel={o.gorsel ?? null}
                  gorselUrls={o.gorselUrls}
                  gorselDurumu={o.gorselDurumu}
                  bitisZamani={o.bitisZamani}
                  zaman={o.zaman}
                  telefon={o.telefon}
                  whatsappTel={o.whatsappTel}
                  instagramKullanici={o.instagramKullanici}
                  cozuldu={Boolean(o.cozuldu)}
                  enlem={o.enlem}
                  boylam={o.boylam}
                  sonGorulme={o.sonGorulme}
                  gorulduNotlari={o.gorulduNotlari}
                  guncelMs={guncelMs}
                  kartAcik={kartAcik}
                  onAcikDegistir={(v) => onAcikAkisKartDegistir(o.key, v)}
                  kirikGorsel={Boolean(kirikGorseller[o.key])}
                  onGorselHata={() => onGorselHata(o.key)}
                  onBuyukGorsel={onBuyukGorsel}
                  onKonumuGor={onKonumuGor}
                  onGordumAc={onGordumAc}
                  vurgulu={Boolean(vurgulananIlanId && o.ihbarId === vurgulananIlanId)}
                  onVurguTemizle={onVurguTemizle}
                />
              );
            })}
          </div>
        )}
        {(kalanAkis > 0 || (gorunenAkisAdet > 5 && gorunenAkis.length > 5)) && (
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {kalanAkis > 0 && (
              <button
                type="button"
                onClick={() => setGorunenAkisAdet((n) => n + 5)}
                className="rounded-full border border-slate-200 bg-white px-5 py-2 text-sm font-medium text-emerald-900 shadow-sm transition hover:bg-slate-50 active:scale-[0.98] dark:border-white/12 dark:bg-white/8 dark:text-stone-200 dark:hover:bg-white/12"
              >
                Daha Fazla Göster ({kalanAkis})
              </button>
            )}
            {gorunenAkisAdet > 5 && gorunenAkis.length > 5 && (
              <button
                type="button"
                onClick={() => {
                  setGorunenAkisAdet(5);
                  akisBasRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
                className="rounded-full border border-slate-200 bg-white px-5 py-2 text-sm font-medium text-emerald-900 shadow-sm transition hover:bg-slate-50 active:scale-[0.98] dark:border-white/12 dark:bg-white/8 dark:text-stone-200 dark:hover:bg-white/12"
              >
                Daha Az Göster
              </button>
            )}
          </div>
        )}
      </div>

      {/* BUGÜN MAHALLE — Tam Genişlik Nöbetçi Eczane */}
      <div className="mt-6">
        <h2 className="mb-2.5 mt-5 text-xs font-semibold uppercase tracking-[0.08em] text-[#1e3d32] sm:text-[13px] dark:text-emerald-300">
          {aktifMahalle === "unalan" ? "Bugün Ünalan" : "Bugün Bulgurlu"}
        </h2>
        <div className="grid grid-cols-1">
          <div className="relative flex w-full min-w-0 flex-col justify-between rounded-3xl border border-red-200/60 bg-[#FEF2F2]/80 p-4 shadow-[0_4px_20px_rgba(27,67,50,0.06)] dark:border-red-900/40 dark:bg-[#16221C]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-[5px] rounded-[19px] border border-red-200/60 dark:border-red-900/35"
            />
            <div>
              <div className="flex items-center justify-between gap-2">
                <p className="flex min-w-0 items-center gap-1.5 whitespace-nowrap text-[11px] font-extrabold uppercase tracking-wide text-acil">
                  <Pill size={13} className="shrink-0" /> Nöbetçi Eczane
                </p>
                <div className="flex shrink-0 items-center gap-1.5">
                  {aktifEczane &&
                    typeof (aktifEczane as NobetciEczane & { mesafe_km?: number }).mesafe_km === "number" && (
                      <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-emerald-700/20 bg-emerald-50/90 px-2 py-0.5 text-[11px] font-semibold text-[#1B4332] dark:border-emerald-400/20 dark:bg-emerald-500/15 dark:text-emerald-200">
                        <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                        {(aktifEczane as NobetciEczane & { mesafe_km?: number }).mesafe_km!.toFixed(1).replace(".", ",")} km
                      </span>
                    )}
                  {canliEczaneler.length > 1 && (
                    <button
                      type="button"
                      onClick={onSonrakiEczane}
                      className="inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap rounded-full border border-red-200/50 bg-white/90 px-2.5 py-0.5 text-[11px] font-bold text-[#1B4332] transition-transform duration-200 active:scale-95 dark:border-white/10 dark:bg-white/10 dark:text-[#FAF8F5]"
                      title="Sonraki nöbetçi eczane"
                    >
                      {eczaneIdx + 1}/{canliEczaneler.length}
                      <ChevronRight size={11} />
                    </button>
                  )}
                </div>
              </div>
              {aktifEczane ? (
                <>
                  <p className="mt-1.5 min-w-0 break-words [overflow-wrap:anywhere] text-sm font-semibold text-[#1B4332] dark:text-[#FAF8F5]">
                    {formatTurkishTitle(aktifEczane.eczane_adi)}
                  </p>
                  <p className="mt-1 min-w-0 break-words [overflow-wrap:anywhere] text-xs leading-relaxed text-slate-600 dark:text-stone-300">
                    {aktifEczane.adres}
                  </p>
                </>
              ) : (
                <p className="mt-2 text-xs text-slate-500 dark:text-stone-300">Bugün için kayıt yok.</p>
              )}
            </div>
            {aktifEczane && (() => {
              const eczaneTel = guvenliDisUrl(`tel:${aktifEczane.telefon}`);
              const eczaneHarita = guvenliDisUrl(
                aktifEczane.harita_url || haritaAra(`${aktifEczane.eczane_adi} ${aktifEczane.adres}`)
              );
              return (
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                {eczaneTel && (
                  <a
                    href={eczaneTel}
                    draggable={false}
                    onContextMenu={(e) => e.preventDefault()}
                    onClick={(e) => disBaglantiTikla(e, eczaneTel)}
                    className="inline-flex h-9 min-w-fit flex-1 shrink-0 select-none [-webkit-touch-callout:none] items-center justify-center gap-1 whitespace-nowrap rounded-full border border-orange-300 bg-orange-100 px-2.5 text-[11px] font-semibold text-orange-800 transition-all duration-200 hover:bg-orange-200/80 active:scale-95 sm:text-xs dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300 dark:hover:bg-amber-500/25"
                  >
                    <Phone size={12} className="shrink-0" /> Ara
                  </a>
                )}
                {eczaneHarita && (
                  <a
                    href={eczaneHarita}
                    target="_blank"
                    rel="noopener noreferrer"
                    draggable={false}
                    onContextMenu={(e) => e.preventDefault()}
                    onClick={(e) => disBaglantiTikla(e, eczaneHarita)}
                    className="inline-flex h-9 min-w-fit flex-1 shrink-0 select-none [-webkit-touch-callout:none] items-center justify-center gap-1 whitespace-nowrap rounded-full border border-[#d5d0c8] bg-white px-2.5 text-[11px] font-semibold text-stone-700 shadow-sm transition-all duration-200 hover:bg-stone-50 active:scale-[0.98] sm:text-xs dark:border-white/12 dark:bg-white/8 dark:text-stone-200 dark:hover:bg-white/12"
                  >
                    <Navigation size={12} className="shrink-0" /> Yol Tarifi
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => onEczaneHaritadaGor(aktifEczane.id)}
                  className="inline-flex h-9 min-w-fit flex-1 shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-full border border-[#d5d0c8] bg-white px-2.5 text-[11px] font-semibold text-stone-700 shadow-sm transition-all duration-200 hover:bg-stone-50 active:scale-[0.98] sm:text-xs dark:border-white/12 dark:bg-white/8 dark:text-stone-200 dark:hover:bg-white/12"
                >
                  <MapPin size={12} className="shrink-0" /> Haritada Gör
                </button>
              </div>
              );
            })()}
          </div>
        </div>
      </div>
      {iosKurulumGoster && (
        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent("open-ios-install-banner"))}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#EAE5DC] bg-white px-4 py-2 text-xs font-semibold text-[#1B4332] shadow-sm transition hover:bg-stone-50 active:scale-[0.98] dark:border-white/15 dark:bg-white/5 dark:text-stone-200 dark:hover:bg-white/10"
          >
            <Share size={13} className="text-[#EA580C]" />
            Uygulamayı Ana Ekrana Ekle
          </button>
        </div>
      )}
      <div className="flex justify-center pb-2 pt-3">
        <a
          href="/kvkk"
          className="text-[11px] font-medium text-slate-500 underline-offset-2 transition hover:text-[#1B4332] hover:underline dark:text-stone-400 dark:hover:text-emerald-300"
        >
          KVKK ve Topluluk Kuralları
        </a>
      </div>
    </>
  );
}
