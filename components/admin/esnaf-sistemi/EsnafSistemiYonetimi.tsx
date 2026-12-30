"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { VARSAYILAN_MAHALLE, type MahalleId } from "@/lib/mahalleler";
import { APP_NAME, SITE_URL } from "@/lib/uygulamaAyarlari";
import { ADMIN_KART } from "../types";
import BolgelerAltSekmesi from "./BolgelerAltSekmesi";
import EsnaflarAltSekmesi from "./EsnaflarAltSekmesi";
import HareketlerAltSekmesi from "./HareketlerAltSekmesi";
import HayvanDestegiAltSekmesi from "./HayvanDestegiAltSekmesi";
import KategorilerAltSekmesi from "./KategorilerAltSekmesi";
import PinYonetimiAltSekmesi from "./PinYonetimiAltSekmesi";
import TaleplerAltSekmesi from "./TaleplerAltSekmesi";
import type {
  EsnafBolge,
  EsnafHareket,
  EsnafIsletme,
  EsnafKategoriKayit,
  EsnafSistemiAltSekme,
  EsnafTalep,
  HayvanDestegiOzet,
} from "./tipler";

const ALT_SEKMELER: [EsnafSistemiAltSekme, string][] = [
  ["bolgeler", "Bölgeler"],
  ["esnaflar", "Esnaflar"],
  ["kategoriler", "Kategoriler"],
  ["pin", "PIN Yönetimi"],
  ["talepler", "Talepler"],
  ["hareketler", "Hareketler"],
  ["hayvan_destegi", "Hayvan Desteği"],
];

function mahalleNormalize(deger?: string | null): string {
  return (deger ?? "")
    .trim()
    .toLocaleLowerCase("tr-TR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ı/g, "i");
}

export default function EsnafSistemiYonetimi({
  aktifMahalle = VARSAYILAN_MAHALLE,
}: {
  aktifMahalle?: MahalleId;
}) {
  const [altSekme, setAltSekme] = useState<EsnafSistemiAltSekme>("bolgeler");
  const [yukleniyor, setYukleniyor] = useState(true);
  const [uyari, setUyari] = useState("");
  const [bolgeler, setBolgeler] = useState<EsnafBolge[]>([]);
  const [kategoriler, setKategoriler] = useState<EsnafKategoriKayit[]>([]);
  const [isletmeler, setIsletmeler] = useState<EsnafIsletme[]>([]);
  const [hareketler, setHareketler] = useState<EsnafHareket[]>([]);
  const [destekOzetleri, setDestekOzetleri] = useState<HayvanDestegiOzet[]>([]);
  const [talepler, setTalepler] = useState<EsnafTalep[]>([]);
  const [seciliTalep, setSeciliTalep] = useState<EsnafTalep | null>(null);

  const filtreliTalepler = useMemo(() => {
    const hedef = mahalleNormalize(aktifMahalle);
    return talepler.filter((t) => mahalleNormalize(t.mahalle) === hedef);
  }, [talepler, aktifMahalle]);

  const yenile = useCallback(async () => {
    setYukleniyor(true);
    setUyari("");
    try {
      const db = createClient();
      const [bolgeRes, katRes, islRes, harRes, ozetRes, talepRes] = await Promise.all([
        db.from("esnaf_bolgeler").select("*").order("il").order("ilce").order("mahalle"),
        db.from("esnaf_kategorileri").select("*").order("sira"),
        db
          .from("esnaf_isletmeler")
          .select(
            "id,bolge_id,kategori_id,ad,adres,lat,lng,telefon,whatsapp,instagram,web_sitesi,pin_ikonu,pin_rengi,calisma_saatleri,aciklama,ek_aciklama,isletme_tipi,paket,paket_bitis_tarihi,kurucu_uye,gel_al_aktif,paket_aktif,min_paket_tutari,kapida_nakit,kapida_kart,yemek_karti,nakit,kredi_karti,banka_karti,randevu_aktif,menu_gorselleri,vitrin_gorseli_url,vitrin_odak,hayvan_dostu,gecici_paket_servis_kapali_bitis,gecici_sadece_nakit_bitis,menu_guncelleme_tarihi,pin_hatali_deneme,kilit_bitis_zamani,aktif,olusturma_tarihi,guncelleme_tarihi"
          )
          .order("olusturma_tarihi", { ascending: false }),
        db
          .from("esnaf_hareketler")
          .select("*")
          .order("olusturma_tarihi", { ascending: false })
          .limit(50),
        db
          .from("hayvan_destegi_ozet")
          .select("*")
          .order("created_at", { ascending: false }),
        db
          .from("esnaf_talepleri")
          .select("*")
          .order("created_at", { ascending: false }),
      ]);

      const ilkHata = bolgeRes.error || katRes.error || islRes.error || harRes.error;
      if (ilkHata) {
        setUyari(
          "Yeni Esnaf Sistemi tabloları henüz veritabanında bulunamadı. Önce `supabase/migrations/20261228_esnaf_sistemi_faz1.sql` dosyasını çalıştırın."
        );
      }

      setBolgeler((bolgeRes.data ?? []) as EsnafBolge[]);
      setKategoriler((katRes.data ?? []) as EsnafKategoriKayit[]);
      setIsletmeler((islRes.data ?? []) as EsnafIsletme[]);
      setHareketler((harRes.data ?? []) as EsnafHareket[]);
      setDestekOzetleri((ozetRes.data ?? []) as HayvanDestegiOzet[]);
      setTalepler((talepRes.data ?? []) as EsnafTalep[]);
    } catch {
      setUyari("Veriler yüklenirken beklenmeyen bir hata oluştu.");
    } finally {
      setYukleniyor(false);
    }
  }, []);

  useEffect(() => {
    void yenile();
  }, [yenile]);

  return (
    <section className="space-y-3">
      <div className={`${ADMIN_KART} flex items-center justify-between gap-2`}>
        <div className="min-w-0">
          <h2 className="text-sm font-extrabold uppercase tracking-wide text-lacivert">
            Esnaf Sistemi
          </h2>
          <p className="truncate text-[11px] text-slate-500">
            {APP_NAME}
            {SITE_URL ? ` · ${SITE_URL.replace(/^https?:\/\//, "")}` : ""}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void yenile()}
          disabled={yukleniyor}
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-lacivert transition hover:bg-gumus disabled:opacity-60"
        >
          <RefreshCw size={13} className={yukleniyor ? "animate-spin" : ""} />
          Yenile
        </button>
      </div>

      <div className="flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {ALT_SEKMELER.map(([id, etiket]) => {
          const bekleyenTalep =
            id === "talepler" ? filtreliTalepler.filter((t) => t.durum === "bekliyor").length : 0;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setAltSekme(id)}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                altSekme === id
                  ? "bg-lacivert text-white shadow-sm"
                  : "border border-slate-200/80 bg-white text-lacivert hover:bg-slate-50"
              }`}
            >
              <span>{etiket}</span>
              {bekleyenTalep > 0 && (
                <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-vurgu px-1 text-[10px] font-bold leading-none text-white">
                  {bekleyenTalep}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {uyari && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900">
          {uyari}
        </div>
      )}

      {altSekme === "bolgeler" && (
        <BolgelerAltSekmesi bolgeler={bolgeler} yukleniyor={yukleniyor} />
      )}
      {altSekme === "esnaflar" && (
        <EsnaflarAltSekmesi
          isletmeler={isletmeler}
          bolgeler={bolgeler}
          kategoriler={kategoriler}
          yukleniyor={yukleniyor}
          onYenile={yenile}
          doldurulacakTalep={seciliTalep}
          onTalepKullanildi={() => setSeciliTalep(null)}
        />
      )}
      {altSekme === "kategoriler" && (
        <KategorilerAltSekmesi
          kategoriler={kategoriler}
          yukleniyor={yukleniyor}
          onYenile={yenile}
        />
      )}
      {altSekme === "pin" && (
        <PinYonetimiAltSekmesi
          isletmeler={isletmeler}
          yukleniyor={yukleniyor}
          onYenile={yenile}
        />
      )}
      {altSekme === "hareketler" && (
        <HareketlerAltSekmesi
          hareketler={hareketler}
          isletmeler={isletmeler}
          yukleniyor={yukleniyor}
        />
      )}
      {altSekme === "hayvan_destegi" && (
        <HayvanDestegiAltSekmesi
          ozetler={destekOzetleri}
          yukleniyor={yukleniyor}
          onYenile={yenile}
        />
      )}
      {altSekme === "talepler" && (
        <TaleplerAltSekmesi
          talepler={filtreliTalepler}
          yukleniyor={yukleniyor}
          onYenile={yenile}
          onFormdaAc={(t) => {
            setSeciliTalep(t);
            setAltSekme("esnaflar");
          }}
        />
      )}
    </section>
  );
}
