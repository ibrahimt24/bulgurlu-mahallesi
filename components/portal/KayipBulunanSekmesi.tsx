"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowUpDown, Check, ChevronRight, Landmark } from "lucide-react";
import type { TemizGordumNotu } from "@/lib/ihbarYardimci";
import { IHBAR_TURU_BILGI, type BuyukGorsel, type GordumHedef, type GorselDurumu, type IhbarTuru } from "@/lib/types";
import BildirimIlanKarti from "@/components/portal/BildirimIlanKarti";
import BelediyeTalepModal from "@/components/portal/BelediyeTalepModal";
import { VARSAYILAN_MAHALLE, type MahalleId } from "@/lib/mahalleler";
import { PORTAL_KART } from "./portalStiller";

type BildirimSiralama = "yeni" | "eski" | "tur" | "bitis";

const SIRALAMA_SECENEKLERI: [BildirimSiralama, string][] = [
  ["yeni", "En Yeniler"],
  ["eski", "En Eskiler"],
  ["tur", "Kategoriye Göre"],
  ["bitis", "Süresi Bitecekler"],
];

function siralaBildirimler(liste: KayipIlanOgesi[], siralama: BildirimSiralama): KayipIlanOgesi[] {
  const kopya = [...liste];
  kopya.sort((a, b) => {
    const aZaman = new Date(a.zaman).getTime();
    const bZaman = new Date(b.zaman).getTime();
    if (siralama === "eski") {
      return aZaman - bZaman;
    }
    if (siralama === "tur") {
      const aTur = IHBAR_TURU_BILGI[a.tur]?.kisa ?? a.tur;
      const bTur = IHBAR_TURU_BILGI[b.tur]?.kisa ?? b.tur;
      const turFark = aTur.localeCompare(bTur, "tr");
      if (turFark !== 0) return turFark;
      return bZaman - aZaman;
    }
    if (siralama === "bitis") {
      const aBitis = a.bitisZamani ? new Date(a.bitisZamani).getTime() : Number.MAX_SAFE_INTEGER;
      const bBitis = b.bitisZamani ? new Date(b.bitisZamani).getTime() : Number.MAX_SAFE_INTEGER;
      if (aBitis !== bBitis) return aBitis - bBitis;
      return bZaman - aZaman;
    }
    return bZaman - aZaman;
  });
  return kopya;
}

export type KayipFiltre = "tumu" | "hayvan" | "esya" | "sahiplendirme" | "trafik" | "etkinlik" | "satilik_araniyor" | "genel";

export interface KayipIlanOgesi {
  key: string;
  ihbarId: string | null;
  tur: IhbarTuru;
  konum: string;
  aciklama: string;
  gorsel: string | null;
  gorselUrls?: string[];
  gorselDurumu?: GorselDurumu;
  bitisZamani?: string | null;
  zaman: string;
  link: string | null;
  telefon: string | null;
  whatsappTel?: string | null;
  instagramKullanici?: string | null;
  cozuldu: boolean;
  enlem: number | null;
  boylam: number | null;
  sonGorulme: string | null;
  gorulduNotlari?: TemizGordumNotu[];
}

export interface KayipBulunanSekmesiProps {
  kayipFiltre: KayipFiltre;
  onKayipFiltreDegistir: (f: KayipFiltre) => void;
  kayipListesi: KayipIlanOgesi[];
  onIlanEkleAc: () => void;
  guncelMs: number;
  acikAkisKartlar: Record<string, boolean>;
  onAcikAkisKartDegistir: (key: string, acik: boolean) => void;
  kirikGorseller: Record<string, boolean>;
  onGorselHata: (key: string) => void;
  onBuyukGorsel: (g: BuyukGorsel) => void;
  onKonumuGor: (ihbarId: string) => void;
  onGordumAc: (hedef: GordumHedef) => void;
  vurgulananIlanId?: string | null;
  onVurguTemizle?: () => void;
  aktifMahalle?: MahalleId;
}

export default function KayipBulunanSekmesi({
  kayipFiltre,
  onKayipFiltreDegistir,
  kayipListesi,
  onIlanEkleAc,
  guncelMs,
  acikAkisKartlar,
  onAcikAkisKartDegistir,
  kirikGorseller,
  onGorselHata,
  onBuyukGorsel,
  onKonumuGor,
  onGordumAc,
  vurgulananIlanId = null,
  onVurguTemizle,
  aktifMahalle = VARSAYILAN_MAHALLE,
}: KayipBulunanSekmesiProps) {
  const [gorunenAdet, setGorunenAdet] = useState(10);
  const [siralama, setSiralama] = useState<BildirimSiralama>("yeni");
  const [menuAcik, setMenuAcik] = useState(false);
  const [belediyeModalAcik, setBelediyeModalAcik] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const listeBasRef = useRef<HTMLDivElement>(null);
  const sonKaydirilanIdRef = useRef<string | null>(null);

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

  const siraliListe = useMemo(
    () => siralaBildirimler(kayipListesi, siralama),
    [kayipListesi, siralama]
  );
  const aktifEtiket = SIRALAMA_SECENEKLERI.find(([k]) => k === siralama)?.[1] ?? "En Yeniler";

  useEffect(() => {
    setGorunenAdet(10);
  }, [kayipFiltre, siralama]);

  useLayoutEffect(() => {
    if (!vurgulananIlanId) {
      sonKaydirilanIdRef.current = null;
      return;
    }
    const hedefIdx = siraliListe.findIndex((item) => item.ihbarId === vurgulananIlanId);
    if (hedefIdx >= gorunenAdet) {
      setGorunenAdet(hedefIdx + 1);
      return;
    }
    if (sonKaydirilanIdRef.current === vurgulananIlanId) return;
    const el = document.getElementById(`kayip-ilan-${vurgulananIlanId}`);
    if (el) {
      sonKaydirilanIdRef.current = vurgulananIlanId;
      el.scrollIntoView({ block: "center", behavior: "instant" as ScrollBehavior });
    }
  }, [vurgulananIlanId, siraliListe, gorunenAdet]);

  const gorunenListe = siraliListe.slice(0, gorunenAdet);
  const kalanAdet = siraliListe.length - gorunenListe.length;
  return (
    <div ref={listeBasRef} className="mt-4 scroll-mt-20">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-[#1e3d32] sm:text-[13px] dark:text-emerald-300">Bildirimler</h2>
      </div>

      <button
        type="button"
        onClick={() => setBelediyeModalAcik(true)}
        className="mb-3 flex w-full items-center gap-3 rounded-2xl border border-[#EAE5DC] bg-[#FAF8F5] px-3.5 py-2.5 text-left shadow-sm transition hover:bg-white active:scale-[0.99] dark:border-white/10 dark:bg-[#16221C] dark:hover:bg-[#1E2E26]"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100/80 text-[#1B4332] dark:bg-emerald-950/70 dark:text-emerald-300">
          <Landmark className="h-4 w-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold text-[#1B4332] dark:text-[#FAF8F5]">
            Belediyeye Bildir
          </span>
          <span className="block truncate text-[11px] text-slate-500 dark:text-stone-400">
            Üsküdar Belediyesi için hızlı talep metni hazırla
          </span>
        </span>
        <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 dark:text-stone-400" />
      </button>

      <div
        data-no-swipe="true"
        className="mb-3 flex w-full flex-nowrap items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {([
          ["tumu", "Tümü"],
          ["hayvan", "Kayıp / Bulunan Hayvan"],
          ["esya", "Kayıp / Bulunan Eşya"],
          ["sahiplendirme", "Sahiplendirme"],
          ["trafik", "Kaza / Trafik"],
          ["etkinlik", "Etkinlik"],
          ["satilik_araniyor", "Satılık / Kiralık / Aranıyor"],
          ["genel", "Genel / Diğer"],
        ] as const).map(([k, ad]) => {
          const aktif = kayipFiltre === k;
          const stil =
            k === "tumu"
              ? aktif
                ? "border border-[#EA580C] bg-[#EA580C] text-white shadow-sm"
                : "border border-[#EAE5DC] bg-[#FAF8F5] text-[#1B4332] hover:bg-white dark:border-white/10 dark:bg-[#16221C] dark:text-[#FAF8F5] dark:hover:bg-[#1E2E26]"
              : k === "hayvan"
                ? aktif
                  ? "border border-red-600 bg-red-600 text-white"
                  : "border border-red-200 bg-red-50/80 text-red-700 dark:border-red-800/60 dark:bg-red-950/50 dark:text-red-300"
                : k === "esya"
                  ? aktif
                    ? "border border-[#2563EB] bg-[#2563EB] text-white"
                    : "border border-[#2563EB]/30 bg-[#2563EB]/10 text-[#2563EB] dark:border-blue-800/60 dark:bg-blue-950/50 dark:text-blue-300"
                  : k === "sahiplendirme"
                    ? aktif
                      ? "border border-[#DB2777] bg-[#DB2777] text-white"
                      : "border border-pink-200 bg-pink-50/80 text-pink-700 dark:border-pink-800/60 dark:bg-pink-950/50 dark:text-pink-300"
                    : k === "trafik"
                      ? aktif
                        ? "border border-[#D97706] bg-[#D97706] text-white"
                        : "border border-amber-300 bg-amber-50/80 text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-300"
                      : k === "etkinlik"
                        ? aktif
                          ? "border border-[#0D9488] bg-[#0D9488] text-white"
                          : "border border-teal-300 bg-teal-50/80 text-teal-800 dark:border-teal-800/60 dark:bg-teal-950/50 dark:text-teal-300"
                        : k === "satilik_araniyor"
                          ? aktif
                            ? "border border-[#92400E] bg-[#92400E] text-white"
                            : "border border-[#92400E]/30 bg-[#92400E]/10 text-[#92400E] dark:border-amber-700/60 dark:bg-amber-950/60 dark:text-amber-200"
                          : aktif
                            ? "border border-[#475569] bg-[#475569] text-white"
                            : "border border-slate-300 bg-slate-100/80 text-slate-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200";
          return (
            <button
              key={k}
              type="button"
              onClick={() => onKayipFiltreDegistir(k)}
              className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-1.5 text-[11px] font-semibold transition-all duration-200 active:scale-95 sm:px-3 sm:text-xs ${stil}`}
            >
              {ad}
            </button>
          );
        })}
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
            <span>{siralama === "yeni" ? "Sırala" : `Sırala: ${aktifEtiket}`}</span>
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

      {siraliListe.length === 0 ? (
        <div className={`${PORTAL_KART} text-center`}>
          <p className="text-sm font-semibold text-[#1B4332]">Henüz aktif bildirim yok.</p>
          <p className="mt-1 text-xs text-slate-500">Mahalleyle paylaşmak istediğiniz bir durum varsa sağ alttaki butondan bildirim yapabilirsiniz.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {gorunenListe.map((item) => (
            <BildirimIlanKarti
              key={item.key}
              itemKey={item.key}
              ihbarId={item.ihbarId}
              tur={item.tur}
              konum={item.konum}
              aciklama={item.aciklama}
              gorsel={item.gorsel}
              gorselUrls={item.gorselUrls}
              gorselDurumu={item.gorselDurumu}
              bitisZamani={item.bitisZamani}
              zaman={item.zaman}
              telefon={item.telefon}
              whatsappTel={item.whatsappTel}
              instagramKullanici={item.instagramKullanici}
              link={item.link}
              cozuldu={item.cozuldu}
              enlem={item.enlem}
              boylam={item.boylam}
              sonGorulme={item.sonGorulme}
              gorulduNotlari={item.gorulduNotlari}
              guncelMs={guncelMs}
              kartAcik={Boolean(acikAkisKartlar[item.key])}
              onAcikDegistir={(v) => onAcikAkisKartDegistir(item.key, v)}
              kirikGorsel={Boolean(kirikGorseller[item.key])}
              onGorselHata={() => onGorselHata(item.key)}
              onBuyukGorsel={onBuyukGorsel}
              onKonumuGor={onKonumuGor}
              onGordumAc={onGordumAc}
              vurgulu={Boolean(vurgulananIlanId && item.ihbarId === vurgulananIlanId)}
              onVurguTemizle={onVurguTemizle}
            />
          ))}
          {(kalanAdet > 0 || (gorunenAdet > 10 && siraliListe.length > 10)) && (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {kalanAdet > 0 && (
                <button
                  type="button"
                  onClick={() => setGorunenAdet((n) => n + 10)}
                  className="rounded-full border border-slate-200 bg-white px-5 py-2 text-sm font-medium text-emerald-900 shadow-sm transition hover:bg-slate-50 active:scale-[0.98] dark:border-white/12 dark:bg-white/8 dark:text-stone-200 dark:hover:bg-white/12"
                >
                  Daha Fazla Göster ({kalanAdet})
                </button>
              )}
              {gorunenAdet > 10 && siraliListe.length > 10 && (
                <button
                  type="button"
                  onClick={() => {
                    setGorunenAdet(10);
                    listeBasRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                  }}
                  className="rounded-full border border-slate-200 bg-white px-5 py-2 text-sm font-medium text-emerald-900 shadow-sm transition hover:bg-slate-50 active:scale-[0.98] dark:border-white/12 dark:bg-white/8 dark:text-stone-200 dark:hover:bg-white/12"
                >
                  Daha Az Göster
                </button>
              )}
            </div>
          )}
        </div>
      )}

      <BelediyeTalepModal
        isOpen={belediyeModalAcik}
        onClose={() => setBelediyeModalAcik(false)}
        aktifMahalle={aktifMahalle}
      />
    </div>
  );
}
