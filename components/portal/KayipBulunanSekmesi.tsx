"use client";

import { useEffect, useRef, useState } from "react";
import type { TemizGordumNotu } from "@/lib/ihbarYardimci";
import type { BuyukGorsel, GordumHedef, GorselDurumu, IhbarTuru } from "@/lib/types";
import BildirimIlanKarti from "@/components/portal/BildirimIlanKarti";
import { PORTAL_KART } from "./portalStiller";

export type KayipFiltre = "tumu" | "hayvan" | "esya" | "sahiplendirme" | "trafik" | "etkinlik" | "genel";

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
}: KayipBulunanSekmesiProps) {
  const [gorunenAdet, setGorunenAdet] = useState(10);
  const sonKaydirilanIdRef = useRef<string | null>(null);

  useEffect(() => {
    setGorunenAdet(10);
  }, [kayipFiltre]);

  useEffect(() => {
    if (!vurgulananIlanId) {
      sonKaydirilanIdRef.current = null;
      return;
    }
    const hedefIdx = kayipListesi.findIndex((item) => item.ihbarId === vurgulananIlanId);
    if (hedefIdx >= gorunenAdet) {
      setGorunenAdet(hedefIdx + 1);
      return;
    }
    if (sonKaydirilanIdRef.current === vurgulananIlanId) return;
    const raf = requestAnimationFrame(() => {
      const el = document.getElementById(`kayip-ilan-${vurgulananIlanId}`);
      if (el) {
        sonKaydirilanIdRef.current = vurgulananIlanId;
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [vurgulananIlanId, kayipListesi, gorunenAdet]);

  const gorunenListe = kayipListesi.slice(0, gorunenAdet);
  const kalanAdet = kayipListesi.length - gorunenListe.length;
  return (
    <div className="mt-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-[#1e3d32] sm:text-[13px] dark:text-emerald-300">Bildirimler</h2>
      </div>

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
                    ? "border border-emerald-600 bg-emerald-600 text-white"
                    : "border border-emerald-200 bg-emerald-50/80 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300"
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

      {kayipListesi.length === 0 ? (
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
          {kalanAdet > 0 && (
            <button
              type="button"
              onClick={() => setGorunenAdet((n) => n + 10)}
              className="w-full rounded-full border border-[#EAE5DC] bg-white py-2.5 text-xs font-semibold text-[#1B4332] shadow-sm transition-all duration-200 hover:bg-[#FAF8F5] active:scale-[0.98] dark:border-white/10 dark:bg-[#16221C] dark:text-[#FAF8F5] dark:hover:bg-[#1E2E26]"
            >
              Daha Fazla Göster (+10)
            </button>
          )}
        </div>
      )}
    </div>
  );
}
