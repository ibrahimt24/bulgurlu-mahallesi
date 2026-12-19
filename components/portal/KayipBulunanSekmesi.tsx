"use client";

import { useEffect, useRef } from "react";
import { Plus } from "lucide-react";
import type { TemizGordumNotu } from "@/lib/ihbarYardimci";
import type { BuyukGorsel, GordumHedef, KayipBulunanTuru } from "@/lib/types";
import BildirimIlanKarti from "@/components/portal/BildirimIlanKarti";
import { PORTAL_KART } from "./portalStiller";

export type KayipFiltre = "tumu" | "hayvan" | "esya";

export interface KayipIlanOgesi {
  key: string;
  ihbarId: string | null;
  tur: KayipBulunanTuru;
  konum: string;
  aciklama: string;
  gorsel: string | null;
  zaman: string;
  link: string | null;
  telefon: string | null;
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
  const sonKaydirilanIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!vurgulananIlanId) {
      sonKaydirilanIdRef.current = null;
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
  }, [vurgulananIlanId, kayipListesi]);
  return (
    <div className="mt-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-[#1e3d32] sm:text-[13px] dark:text-emerald-300">Kayıp &amp; Bulunan</h2>
        <button
          type="button"
          onClick={onIlanEkleAc}
          className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-[#EA580C] px-3.5 py-2 text-xs font-bold text-white shadow-sm transition-transform duration-200 active:scale-95"
        >
          <Plus size={14} /> İlan Ekle
        </button>
      </div>

      <div className="mb-3 flex w-full items-center justify-center gap-1.5">
        {([
          ["tumu", "Tümü"],
          ["hayvan", "Kayıp / Bulunan Hayvan"],
          ["esya", "Kayıp / Bulunan Eşya"],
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
                : aktif
                  ? "border border-emerald-600 bg-emerald-600 text-white"
                  : "border border-emerald-200 bg-emerald-50/80 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300";
          return (
            <button
              key={k}
              type="button"
              onClick={() => onKayipFiltreDegistir(k)}
              className={`whitespace-nowrap rounded-full px-2.5 py-1.5 text-[11px] font-semibold transition-all duration-200 active:scale-95 sm:px-3 sm:text-xs ${stil}`}
            >
              {ad}
            </button>
          );
        })}
      </div>

      {kayipListesi.length === 0 ? (
        <div className={`${PORTAL_KART} text-center`}>
          <p className="text-sm font-semibold text-[#1B4332]">Henüz onaylı ilan yok.</p>
          <p className="mt-1 text-xs text-slate-500">Kayıp veya bulduğunuz bir hayvan/eşya varsa yukarıdaki butondan ilan ekleyebilirsiniz.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {kayipListesi.map((item) => (
            <BildirimIlanKarti
              key={item.key}
              itemKey={item.key}
              ihbarId={item.ihbarId}
              tur={item.tur}
              konum={item.konum}
              aciklama={item.aciklama}
              gorsel={item.gorsel}
              zaman={item.zaman}
              telefon={item.telefon}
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
        </div>
      )}
    </div>
  );
}
