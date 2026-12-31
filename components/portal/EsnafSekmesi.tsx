"use client";

// DOKUNULMAZ (MASTER_SPEC): Esnaf kategori filtrelerinde "Tümü" başta, "Diğer" sonda, diğerleri Türkçe A–Z (localeCompare("tr")) sıralı kalır.
// Açıkça istenmedikçe değiştirme, yeniden formatlama veya sadeleştirme yapma.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { disBaglantiTikla, guvenliDisUrl } from "@/lib/disBaglanti";
import { instagramUygulamasindaAc } from "@/lib/instagram";
import {
  Apple,
  ArrowUpDown,
  Beef,
  BookOpen,
  Camera,
  Car,
  CarFront,
  Cat,
  Check,
  Croissant,
  Droplets,
  Dumbbell,
  ExternalLink,
  Flower2,
  Globe,
  GraduationCap,
  Hammer,
  HeartHandshake,
  KeyRound,
  MapPin,
  MessageCircle,
  Paintbrush,
  PawPrint,
  Phone,
  Pill,
  PlugZap,
  Scissors,
  Shirt,
  ShoppingBasket,
  Smartphone,
  Sofa,
  Sparkles,
  Store,
  Tag,
  Truck,
  Utensils,
  Wifi,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { esnafTiklaSay } from "@/lib/esnaf";
import { ESNAF_ETIKET, facebookUrlOlustur, haritaAra, instagramUrlOlustur, waLink, webSitesiUrlOlustur, type Esnaf, type EsnafKategori } from "@/lib/types";
import { VARSAYILAN_MAHALLE, type MahalleId } from "@/lib/mahalleler";
import { aktifEsnafSistemiGetir, esnafIsletmeSponsorAktifMi, mahalleDestekcisiAktifMi, type EsnafSistemiVeri } from "@/lib/esnafSistemi";
import EsnafIsletmeDetayModal from "@/components/esnaf-panel/EsnafIsletmeDetayModal";
import EsnafTalepModal from "@/components/esnaf-panel/EsnafTalepModal";
import type { EsnafIsletme } from "@/components/admin/esnaf-sistemi/tipler";
import { PORTAL_KART, PORTAL_PILL } from "./portalStiller";

const ESNAF_IKON: Record<EsnafKategori, LucideIcon> = {
  market_bakkal: ShoppingBasket,
  cilingir: KeyRound,
  tesisat_kombi: Wrench,
  veteriner: PawPrint,
  taksi: Car,
  nobetci_market_firin: Store,
  pet_shop: Cat,
  elektrikci: Zap,
  berber_kuafor: Scissors,
  yeme_icme_kafe: Utensils,
  oto_servis_yikama: CarFront,
  kuru_temizleme_terzi: Shirt,
  firin_pastane: Croissant,
  manav_sarkuteri: Apple,
  kasap: Beef,
  tekel_bufe: Store,
  eczane: Pill,
  nalbur_hirdavat: Hammer,
  kirtasiye_fotokopi: BookOpen,
  telefon_bilgisayar_tamir: Smartphone,
  beyaz_esya_tamir: PlugZap,
  boyaci_tadilat_camci: Paintbrush,
  mobilya_doseme: Sofa,
  nakliyat_kargo: Truck,
  cicekci: Flower2,
  spor_salonu_studyo: Dumbbell,
  guzellik_estetik: Sparkles,
  kres_etut_dershane: GraduationCap,
  su_tup_bayii: Droplets,
  internet_elektronik: Wifi,
  surucu_kursu: Car,
  fotografci: Camera,
  diger: Tag,
};

type EsnafSiralama = "varsayilan" | "az" | "za" | "yeni" | "kategori";

const SIRALAMA_SECENEKLERI: [EsnafSiralama, string][] = [
  ["varsayilan", "Varsayılan"],
  ["az", "İsme Göre (A–Z)"],
  ["za", "İsme Göre (Z–A)"],
  ["yeni", "En Yeniler"],
  ["kategori", "Kategoriye Göre"],
];

function siralaEsnaf(liste: Esnaf[], siralama: EsnafSiralama): Esnaf[] {
  const kopya = [...liste];
  kopya.sort((a, b) => {
    if (siralama === "az") {
      return a.isletme_adi.localeCompare(b.isletme_adi, "tr");
    }
    if (siralama === "za") {
      return b.isletme_adi.localeCompare(a.isletme_adi, "tr");
    }
    if (siralama === "yeni") {
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    }
    if (siralama === "kategori") {
      const katFark = (ESNAF_ETIKET[a.kategori] ?? a.kategori).localeCompare(
        ESNAF_ETIKET[b.kategori] ?? b.kategori,
        "tr"
      );
      if (katFark !== 0) return katFark;
      return a.isletme_adi.localeCompare(b.isletme_adi, "tr");
    }
    const aSira = a.sira_no ?? Number.MAX_SAFE_INTEGER;
    const bSira = b.sira_no ?? Number.MAX_SAFE_INTEGER;
    if (aSira !== bSira) return aSira - bSira;
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });
  return kopya;
}

export interface EsnafSekmesiProps {
  aktifMahalle?: MahalleId;
  esnafFiltre: EsnafKategori | "tumu";
  onEsnafFiltreDegistir: (f: EsnafKategori | "tumu") => void;
  gorunenEsnaf: Esnaf[];
  sponsorluEsnaf: Esnaf[];
  standartEsnaf: Esnaf[];
  kirikGorseller: Record<string, boolean>;
  onGorselHata: (key: string) => void;
  onEsnafSec: (x: Esnaf) => void;
  esnafRehberiBos?: boolean;
}

export default function EsnafSekmesi({
  aktifMahalle = VARSAYILAN_MAHALLE,
  esnafFiltre,
  onEsnafFiltreDegistir,
  gorunenEsnaf,
  sponsorluEsnaf,
  standartEsnaf,
  kirikGorseller,
  onGorselHata,
  onEsnafSec,
  esnafRehberiBos = false,
}: EsnafSekmesiProps) {
  const [siralama, setSiralama] = useState<EsnafSiralama>("varsayilan");
  const [menuAcik, setMenuAcik] = useState(false);
  const [gorunenStandartAdet, setGorunenStandartAdet] = useState(10);
  const menuRef = useRef<HTMLDivElement>(null);
  const standartBasRef = useRef<HTMLDivElement>(null);
  const filtreRef = useRef<HTMLDivElement>(null);
  const [filtreKayma, setFiltreKayma] = useState({ sol: false, sag: false });
  const [esnafSisVeri, setEsnafSisVeri] = useState<EsnafSistemiVeri>({
    bolgeler: [],
    kategoriler: [],
    isletmeler: [],
  });
  const [esnafSisKat, setEsnafSisKat] = useState("tumu");
  const [seciliEsnafIsletme, setSeciliEsnafIsletme] = useState<EsnafIsletme | null>(null);
  const [talepModalAcik, setTalepModalAcik] = useState(false);

  useEffect(() => {
    let iptal = false;
    void aktifEsnafSistemiGetir(aktifMahalle).then((veri) => {
      if (!iptal) setEsnafSisVeri(veri);
    });
    return () => {
      iptal = true;
    };
  }, [aktifMahalle]);

  const filtreliEsnafIsletmeler = useMemo(() => {
    const gorunur = esnafSisVeri.isletmeler.filter((e) => e.esnafta_goster !== false);
    const katFiltreli =
      esnafSisKat === "tumu" ? gorunur : gorunur.filter((e) => e.kategori_id === esnafSisKat);
    return [...katFiltreli].sort((a, b) => {
      const aSp = esnafIsletmeSponsorAktifMi(a) ? 1 : 0;
      const bSp = esnafIsletmeSponsorAktifMi(b) ? 1 : 0;
      if (aSp !== bSp) return bSp - aSp;
      return a.ad.localeCompare(b.ad, "tr");
    });
  }, [esnafSisVeri.isletmeler, esnafSisKat]);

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

  useEffect(() => {
    setGorunenStandartAdet(10);
  }, [esnafFiltre, siralama]);

  useEffect(() => {
    if (!menuAcik) return;
    const disariTiklandi = (e: MouseEvent | TouchEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuAcik(false);
      }
    };
    const tusBasildi = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuAcik(false);
    };
    document.addEventListener("mousedown", disariTiklandi);
    document.addEventListener("touchstart", disariTiklandi);
    document.addEventListener("keydown", tusBasildi);
    return () => {
      document.removeEventListener("mousedown", disariTiklandi);
      document.removeEventListener("touchstart", disariTiklandi);
      document.removeEventListener("keydown", tusBasildi);
    };
  }, [menuAcik]);

  const siraliSponsorlu = useMemo(() => siralaEsnaf(sponsorluEsnaf, siralama), [sponsorluEsnaf, siralama]);
  const siraliStandart = useMemo(() => siralaEsnaf(standartEsnaf, siralama), [standartEsnaf, siralama]);
  const gorunenStandart = siraliStandart.slice(0, gorunenStandartAdet);
  const kalanStandart = siraliStandart.length - gorunenStandart.length;
  const aktifEtiket = SIRALAMA_SECENEKLERI.find(([k]) => k === siralama)?.[1] ?? "Varsayılan";

  return (
    <div className="mt-4">
      {!esnafRehberiBos && (
      <>
      <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-[0.08em] text-[#1e3d32] sm:text-[13px] dark:text-emerald-300">Esnaf &amp; Acil Hizmet Rehberi</h2>
      <div
        ref={filtreRef}
        onScroll={filtreKaymaOlc}
        style={filtreMaskStil}
        className="mb-3 flex w-full items-center gap-1.5 overflow-x-auto py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <button
          type="button"
          onClick={() => onEsnafFiltreDegistir("tumu")}
          className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-95 ${
            esnafFiltre === "tumu" ? "border-[#EA580C] bg-[#EA580C] text-white" : "border-[#EAE5DC] bg-white text-[#1B4332]"
          }`}
        >
          Tümü
        </button>
        {(Object.entries(ESNAF_ETIKET) as [EsnafKategori, string][])
          .sort(([ka, a], [kb, b]) => {
            if (ka === "market_bakkal") return -1;
            if (kb === "market_bakkal") return 1;
            if (ka === "diger") return 1;
            if (kb === "diger") return -1;
            return a.localeCompare(b, "tr");
          })
          .map(([k, ad]) => (
          <button
            key={k}
            type="button"
            onClick={() => onEsnafFiltreDegistir(k)}
            className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-95 ${
              esnafFiltre === k ? "border-[#EA580C] bg-[#EA580C] text-white" : "border-[#EAE5DC] bg-white text-[#1B4332]"
            }`}
          >
            {ad}
          </button>
        ))}
      </div>

      <div className="mb-3 flex justify-end">
        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => setMenuAcik((v) => !v)}
            aria-expanded={menuAcik}
            aria-haspopup="menu"
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 shadow-sm transition hover:bg-stone-50 active:scale-95 dark:border-white/15 dark:bg-white/5 dark:text-stone-200 dark:hover:bg-white/10"
          >
            <ArrowUpDown className="h-3.5 w-3.5 shrink-0" />
            <span>{siralama === "varsayilan" ? "Sırala" : `Sırala: ${aktifEtiket}`}</span>
          </button>
          {menuAcik && (
            <div
              role="menu"
              className="absolute right-0 z-30 mt-1.5 w-48 overflow-hidden rounded-2xl border border-stone-200 bg-white p-1 shadow-xl dark:border-white/15 dark:bg-[#16221C]"
            >
              {SIRALAMA_SECENEKLERI.map(([kod, ad]) => {
                const secili = siralama === kod;
                return (
                  <button
                    key={kod}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setSiralama(kod);
                      setMenuAcik(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium transition ${
                      secili
                        ? "bg-orange-50 font-semibold text-[#EA580C] dark:bg-orange-500/15 dark:text-orange-300"
                        : "text-stone-700 hover:bg-stone-50 dark:text-stone-200 dark:hover:bg-white/10"
                    }`}
                  >
                    <span>{ad}</span>
                    {secili && <Check className="h-3.5 w-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {gorunenEsnaf.length === 0 && <p className="text-sm text-slate-500">Bu kategoride kayıt yok.</p>}

      {/* ÖNE ÇIKAN / SPONSORLU VİTRİN */}
      {siraliSponsorlu.length > 0 && (
        <div className="mb-5">
          <p className="mb-2 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#EA580C]">
            <Sparkles size={13} /> Öne Çıkan · Sponsorlu İşletmeler
          </p>
          <div className="space-y-3">
            {siraliSponsorlu.map((x) => (
              <div
                key={x.id}
                role="button"
                tabIndex={0}
                onClick={() => onEsnafSec(x)}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onEsnafSec(x); } }}
                className="cursor-pointer overflow-hidden rounded-3xl border-2 border-orange-300/90 bg-gradient-to-br from-orange-50/70 via-white to-white shadow-[0_4px_20px_rgba(27,67,50,0.06)] transition-transform duration-200 active:scale-[0.99] dark:border-amber-500/40 dark:from-amber-950/45 dark:via-[#1a221d] dark:to-[#161c18]"
              >
                {x.gorsel_url && !kirikGorseller[`es-${x.id}`] && (
                  <div className="relative h-36 w-full bg-[#FAF8F5] dark:bg-[#161c18]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={x.gorsel_url}
                      alt={x.isletme_adi}
                      loading="lazy"
                      onError={() => onGorselHata(`es-${x.id}`)}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-[#EA580C] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white shadow">
                      <Sparkles size={10} /> Sponsorlu
                    </span>
                  </div>
                )}
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      {!x.gorsel_url && (
                        <span className="mb-1 inline-flex items-center gap-1 rounded-full bg-[#EA580C] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                          <Sparkles size={10} /> Sponsorlu
                        </span>
                      )}
                      <p className="truncate text-base font-bold text-[#1B4332] dark:text-slate-100">{x.isletme_adi}</p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-orange-100 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#EA580C] dark:border dark:border-orange-500/40 dark:bg-orange-950/60 dark:text-orange-300">
                      {(() => {
                        const KatIkon = ESNAF_IKON[x.kategori] ?? Tag;
                        return <KatIkon className="h-3.5 w-3.5 shrink-0" />;
                      })()}
                      {ESNAF_ETIKET[x.kategori]}
                    </span>
                  </div>

                  {x.kampanya_metni && (
                    <p className="mt-1.5 inline-flex items-center gap-1 rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-[11px] font-bold text-[#EA580C] dark:border-orange-500/40 dark:bg-orange-950/50 dark:text-orange-200">
                      <Tag size={12} className="shrink-0" /> {x.kampanya_metni}
                    </p>
                  )}
                  {x.aciklama && <p className="mt-1.5 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">{x.aciklama}</p>}
                  {x.adres && (
                    <p className="mt-1 flex items-center gap-1 truncate text-[11px] text-slate-500 dark:text-slate-400">
                      <MapPin size={11} className="shrink-0 text-[#EA580C]" /> {x.adres}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onEsnafSec(x);
                    }}
                    className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-full bg-[#EA580C] py-2.5 text-xs font-bold text-white shadow-sm transition-transform duration-200 active:scale-95"
                  >
                    <ExternalLink size={14} /> İncele &amp; Sipariş Ver
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* STANDART ESNAF LİSTESİ */}
      <div ref={standartBasRef} className="scroll-mt-20">
        {siraliStandart.length > 0 && siraliSponsorlu.length > 0 && (
          <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Mahalle Esnafı</p>
        )}
        <div className="space-y-3">
        {gorunenStandart.map((x) => {
          const wa = waLink(x.whatsapp_no);
          const ig = instagramUrlOlustur(x.instagram_url);
          const fb = facebookUrlOlustur(x.facebook_url);
          const web = webSitesiUrlOlustur(x.web_sitesi);
          const mahalleAd = (x.mahalle_id ?? aktifMahalle) === "unalan" ? "Ünalan" : "Bulgurlu";
          const haritaHref = x.harita_url?.trim()
            ? x.harita_url.trim()
            : x.adres
              ? haritaAra(`${x.adres}, ${mahalleAd}, Üsküdar, İstanbul`)
              : null;
          const KatIkon = ESNAF_IKON[x.kategori] ?? Tag;
          return (
            <div
              key={x.id}
              role="button"
              tabIndex={0}
              onClick={() => onEsnafSec(x)}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onEsnafSec(x); } }}
              className={`${PORTAL_KART} cursor-pointer transition-transform duration-200 active:scale-[0.99]`}
            >
              <div className="flex items-start justify-between gap-2">
                <p className="min-w-0 flex-1 break-words [overflow-wrap:anywhere] font-bold text-[#1B4332]">{x.isletme_adi}</p>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#EAE5DC] bg-[#FAF8F5] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600 dark:border-white/10 dark:bg-white/10 dark:text-stone-300">
                  <KatIkon className="h-3.5 w-3.5 shrink-0" />
                  {ESNAF_ETIKET[x.kategori]}
                </span>
              </div>
              {x.aciklama && <p className="mt-1 min-w-0 w-full break-words [overflow-wrap:anywhere] text-xs text-slate-600 dark:text-stone-300">{x.aciklama}</p>}
              {x.adres && <p className="mt-1 min-w-0 w-full break-words [overflow-wrap:anywhere] text-xs text-stone-500 dark:text-stone-400">Adres: {x.adres}</p>}
              <div className="mt-3 flex flex-wrap gap-2" onClick={(e) => e.stopPropagation()}>
                {(() => {
                  const telGuvenli = guvenliDisUrl(`tel:${x.telefon}`);
                  const waGuvenli = wa ? guvenliDisUrl(wa) : null;
                  const igGuvenli = ig ? guvenliDisUrl(ig) : null;
                  const waVar = Boolean(waGuvenli);
                  const waBtn = waGuvenli ? (
                    <a
                      key="wa"
                      href={waGuvenli}
                      target="_blank"
                      rel="noopener noreferrer"
                      draggable={false}
                      onContextMenu={(e) => e.preventDefault()}
                      onClick={(e) => {
                        esnafTiklaSay(x.id);
                        disBaglantiTikla(e, wa!);
                      }}
                      className={`${PORTAL_PILL} min-w-fit flex-1 shrink-0 select-none [-webkit-touch-callout:none] whitespace-nowrap border border-emerald-200 bg-emerald-50 text-emerald-800 shadow-sm hover:bg-emerald-100 active:scale-[0.98] dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200 dark:hover:bg-emerald-900/50`}
                    >
                      <MessageCircle size={13} className="shrink-0" /> WhatsApp
                    </a>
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
                        esnafTiklaSay(x.id);
                        instagramUygulamasindaAc(e, igGuvenli, x.instagram_url);
                        if (!e.defaultPrevented) disBaglantiTikla(e, ig!);
                      }}
                      className={`${PORTAL_PILL} min-w-fit flex-1 shrink-0 select-none [-webkit-touch-callout:none] whitespace-nowrap border border-rose-200 bg-rose-50/80 text-rose-700 shadow-sm hover:bg-rose-100 active:scale-[0.98] dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-200 dark:hover:bg-rose-500/25`}
                    >
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true">
                        <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                        <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                      </svg>
                      Instagram
                    </a>
                  ) : null;
                  const araBtn = telGuvenli ? (
                    <a
                      key="ara"
                      href={telGuvenli}
                      draggable={false}
                      onContextMenu={(e) => e.preventDefault()}
                      onClick={(e) => {
                        esnafTiklaSay(x.id);
                        disBaglantiTikla(e, `tel:${x.telefon}`);
                      }}
                      className={`${PORTAL_PILL} min-w-fit flex-1 shrink-0 select-none [-webkit-touch-callout:none] whitespace-nowrap border border-orange-300 bg-orange-100 text-orange-800 hover:bg-orange-200/80 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300 dark:hover:bg-amber-500/25`}
                    >
                      <Phone size={13} className="shrink-0" /> Ara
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
                      esnafTiklaSay(x.id);
                      disBaglantiTikla(e, fb);
                    }}
                    className={`${PORTAL_PILL} min-w-fit flex-1 shrink-0 select-none [-webkit-touch-callout:none] whitespace-nowrap border border-sky-200 bg-sky-50/80 text-sky-700 shadow-sm hover:bg-sky-100 active:scale-[0.98] dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-200 dark:hover:bg-sky-500/25`}
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true">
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
                      esnafTiklaSay(x.id);
                      disBaglantiTikla(e, web);
                    }}
                    className={`${PORTAL_PILL} min-w-fit flex-1 shrink-0 select-none [-webkit-touch-callout:none] whitespace-nowrap border border-[#d5d0c8] bg-white text-stone-700 shadow-sm hover:bg-stone-50 active:scale-[0.98] dark:border-white/12 dark:bg-white/8 dark:text-stone-200 dark:hover:bg-white/12`}
                  >
                    <Globe size={13} className="shrink-0" aria-hidden="true" />
                    Web Sitesi
                  </a>
                )}
                {haritaHref && guvenliDisUrl(haritaHref) && (
                  <a
                    href={guvenliDisUrl(haritaHref)!}
                    target="_blank"
                    rel="noopener noreferrer"
                    draggable={false}
                    onContextMenu={(e) => e.preventDefault()}
                    onClick={(e) => {
                      esnafTiklaSay(x.id);
                      disBaglantiTikla(e, haritaHref);
                    }}
                    className={`${PORTAL_PILL} min-w-fit flex-1 shrink-0 select-none [-webkit-touch-callout:none] whitespace-nowrap border border-[#d5d0c8] bg-white text-stone-700 shadow-sm hover:bg-stone-50 active:scale-[0.98] dark:border-white/12 dark:bg-white/8 dark:text-stone-200 dark:hover:bg-white/12`}
                  >
                    <MapPin size={13} className="shrink-0" /> Haritada konumu gör
                  </a>
                )}
              </div>
            </div>
          );
        })}
        </div>
      </div>
      {(kalanStandart > 0 || (gorunenStandartAdet > 10 && siraliStandart.length > 10)) && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {kalanStandart > 0 && (
            <button
              type="button"
              onClick={() => setGorunenStandartAdet((n) => n + 10)}
              className="rounded-full border border-slate-200 bg-white px-5 py-2 text-sm font-medium text-emerald-900 shadow-sm transition hover:bg-slate-50 active:scale-[0.98] dark:border-white/12 dark:bg-white/8 dark:text-stone-200 dark:hover:bg-white/12"
            >
              Daha Fazla Göster ({kalanStandart})
            </button>
          )}
          {gorunenStandartAdet > 10 && siraliStandart.length > 10 && (
            <button
              type="button"
              onClick={() => {
                setGorunenStandartAdet(10);
                standartBasRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
              className="rounded-full border border-slate-200 bg-white px-5 py-2 text-sm font-medium text-emerald-900 shadow-sm transition hover:bg-slate-50 active:scale-[0.98] dark:border-white/12 dark:bg-white/8 dark:text-stone-200 dark:hover:bg-white/12"
            >
              Daha Az Göster
            </button>
          )}
        </div>
      )}
      </>
      )}

      {/* YENİ ESNAF SİSTEMİ İŞLETMELERİ (İzole) */}
      {esnafSisVeri.isletmeler.some((e) => e.esnafta_goster !== false) && (
        <section className="mt-5 space-y-2.5">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#1B4332] dark:text-emerald-300">
            Doğrulanmış Yerel İşletmeler
          </p>
          <div className="flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <button
              type="button"
              onClick={() => setEsnafSisKat("tumu")}
              className={`shrink-0 whitespace-nowrap rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
                esnafSisKat === "tumu"
                  ? "border-[#EA580C] bg-[#EA580C] text-white"
                  : "border-[#EAE5DC] bg-white text-[#1B4332] dark:border-white/10 dark:bg-[#16221C] dark:text-stone-200"
              }`}
            >
              Tümü
            </button>
            {esnafSisVeri.kategoriler.map((k) => (
              <button
                key={k.id}
                type="button"
                onClick={() => setEsnafSisKat(k.id)}
                className={`shrink-0 whitespace-nowrap rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
                  esnafSisKat === k.id
                    ? "border-[#EA580C] bg-[#EA580C] text-white"
                    : "border-[#EAE5DC] bg-white text-[#1B4332] dark:border-white/10 dark:bg-[#16221C] dark:text-stone-200"
                }`}
              >
                {k.ad}
              </button>
            ))}
          </div>
          <div className="space-y-2.5">
            {filtreliEsnafIsletmeler.map((isl) => {
              const kat = esnafSisVeri.kategoriler.find((k) => k.id === isl.kategori_id);
              return (
                <div
                  key={isl.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSeciliEsnafIsletme(isl)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSeciliEsnafIsletme(isl);
                    }
                  }}
                  className={`${PORTAL_KART} cursor-pointer transition-transform duration-200 active:scale-[0.99]`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="min-w-0 flex-1 break-words [overflow-wrap:anywhere] font-bold text-[#1B4332] dark:text-[#FAF8F5]">
                      {isl.ad}
                    </p>
                    {kat?.ad && (
                      <span className="inline-flex shrink-0 items-center rounded-full border border-[#EAE5DC] bg-[#FAF8F5] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600 dark:border-white/10 dark:bg-white/10 dark:text-stone-300">
                        {kat.ad}
                      </span>
                    )}
                  </div>
                  {(esnafIsletmeSponsorAktifMi(isl) || mahalleDestekcisiAktifMi(isl)) && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      {esnafIsletmeSponsorAktifMi(isl) && (
                        <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-amber-300/80 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:border-amber-500/40 dark:bg-amber-950/50 dark:text-amber-200">
                          <Sparkles className="h-3 w-3 shrink-0" /> Sponsorlu
                        </span>
                      )}
                      {mahalleDestekcisiAktifMi(isl) && (
                        <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-emerald-300/80 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 dark:border-emerald-700/60 dark:bg-emerald-950/60 dark:text-emerald-200">
                          <HeartHandshake className="h-3 w-3 shrink-0" /> Mahalle Destekçisi
                        </span>
                      )}
                    </div>
                  )}
                  {esnafIsletmeSponsorAktifMi(isl) && isl.kampanya_metni && (
                    <p className="mt-1 inline-flex max-w-full items-center rounded-full border border-orange-200/80 bg-orange-50 px-2.5 py-0.5 text-[11px] font-medium text-[#EA580C] dark:border-orange-800/50 dark:bg-orange-950/40 dark:text-orange-200">
                      {isl.kampanya_metni}
                    </p>
                  )}
                  {isl.adres && (
                    <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">{isl.adres}</p>
                  )}
                  {(isl.gel_al_aktif || isl.paket_aktif) && (
                    <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] font-semibold">
                      {isl.gel_al_aktif && (
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
                          Gel-Al
                        </span>
                      )}
                      {isl.paket_aktif && (
                        <span className="rounded-full bg-orange-50 px-2 py-0.5 text-[#EA580C] dark:bg-orange-950/50 dark:text-orange-200">
                          Paket Servis
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* İşletme Ekleme / Güncelleme Talebi Kartı */}
      <div className={`${PORTAL_KART} mt-5 space-y-2.5 text-center`}>
        <p className="text-sm font-bold text-[#1B4332] dark:text-[#FAF8F5]">
          İşletme Ekleme Talebi veya Bilgi Güncelleme için bize ulaşın.
        </p>
        <button
          type="button"
          onClick={() => setTalepModalAcik(true)}
          className="inline-flex w-full items-center justify-center whitespace-nowrap rounded-full bg-[#EA580C] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#DC4C06] active:scale-[0.99]"
        >
          Talep Gönder
        </button>
        <a
          href="/esnaf-panel"
          className="inline-block text-[11px] font-medium text-slate-500 underline underline-offset-2 transition hover:text-[#1B4332] dark:text-stone-400 dark:hover:text-[#FAF8F5]"
        >
          Mahalle Destekçisi Panel Girişi
        </a>
      </div>

      <EsnafTalepModal
        acik={talepModalAcik}
        aktifMahalle={aktifMahalle}
        kategoriler={esnafSisVeri.kategoriler}
        onKapat={() => setTalepModalAcik(false)}
      />

      {seciliEsnafIsletme && (
        <EsnafIsletmeDetayModal
          isletme={seciliEsnafIsletme}
          kategori={esnafSisVeri.kategoriler.find((k) => k.id === seciliEsnafIsletme.kategori_id) ?? null}
          bolge={esnafSisVeri.bolgeler.find((b) => b.id === seciliEsnafIsletme.bolge_id) ?? null}
          onKapat={() => setSeciliEsnafIsletme(null)}
        />
      )}
    </div>
  );
}
