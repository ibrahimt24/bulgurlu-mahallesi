"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { APP_NAME, SITE_URL } from "@/lib/uygulamaAyarlari";
import type {
  EsnafBolge,
  EsnafIsletme,
  EsnafKategoriKayit,
} from "@/components/admin/esnaf-sistemi/tipler";
import EsnafGirisForm from "./EsnafGirisForm";
import EsnafYonetimEkrani from "./EsnafYonetimEkrani";

interface AktifOturum {
  bolge: EsnafBolge;
  isletme: EsnafIsletme;
  pin: string;
  storageKey: string;
}

const GUVENLI_ISLETME_SUTUNLARI =
  "id,bolge_id,kategori_id,ad,adres,lat,lng,telefon,whatsapp,instagram,web_sitesi,pin_ikonu,pin_rengi,calisma_saatleri,aciklama,ek_aciklama,isletme_tipi,paket,paket_bitis_tarihi,kurucu_uye,gel_al_aktif,paket_aktif,min_paket_tutari,kapida_nakit,kapida_kart,yemek_karti,nakit,kredi_karti,banka_karti,randevu_aktif,menu_gorselleri,vitrin_gorseli_url,vitrin_odak,hayvan_dostu,gecici_paket_servis_kapali_bitis,gecici_sadece_nakit_bitis,menu_guncelleme_tarihi,aktif,olusturma_tarihi,guncelleme_tarihi";

function oturumAnahtari(bolgeSlug: string, isletmeId: string): string {
  return `esnaf_session_${bolgeSlug}_${isletmeId}`;
}

export default function EsnafPanelClient() {
  const [yukleniyor, setYukleniyor] = useState(true);
  const [hata, setHata] = useState("");
  const [bolgeler, setBolgeler] = useState<EsnafBolge[]>([]);
  const [kategoriler, setKategoriler] = useState<EsnafKategoriKayit[]>([]);
  const [isletmeler, setIsletmeler] = useState<EsnafIsletme[]>([]);
  const [oturum, setOturum] = useState<AktifOturum | null>(null);

  const verileriYukle = useCallback(async () => {
    setYukleniyor(true);
    setHata("");
    try {
      const db = createClient();
      const [bolgeRes, katRes, islRes] = await Promise.all([
        db
          .from("esnaf_bolgeler")
          .select("id,il,ilce,mahalle,slug,aktif,olusturma_tarihi")
          .eq("aktif", true)
          .order("mahalle"),
        db
          .from("esnaf_kategorileri")
          .select("*")
          .eq("aktif", true)
          .order("sira"),
        db
          .from("esnaf_isletmeler")
          .select(GUVENLI_ISLETME_SUTUNLARI)
          .eq("aktif", true)
          .order("ad"),
      ]);

      if (bolgeRes.error || katRes.error || islRes.error) {
        setHata(
          "Esnaf Sistemi tabloları henüz hazır değil. Migration dosyalarının uygulandığından emin olun."
        );
        return;
      }

      const bListe = (bolgeRes.data ?? []) as EsnafBolge[];
      const kListe = (katRes.data ?? []) as EsnafKategoriKayit[];
      const iListe = (islRes.data ?? []) as EsnafIsletme[];

      setBolgeler(bListe);
      setKategoriler(kListe);
      setIsletmeler(iListe);

      // Mevcut sekme oturumunu (esnaf_session_${bolgeSlug}_${isletmeId}) geri yükle
      if (typeof window !== "undefined") {
        for (let i = 0; i < window.sessionStorage.length; i++) {
          const anahtar = window.sessionStorage.key(i);
          if (!anahtar || !anahtar.startsWith("esnaf_session_")) continue;
          try {
            const parsed = JSON.parse(window.sessionStorage.getItem(anahtar) ?? "{}") as {
              bolgeSlug?: string;
              isletmeId?: string;
              pin?: string;
            };
            const bolge = bListe.find((b) => b.slug === parsed.bolgeSlug);
            const isletme = iListe.find((x) => x.id === parsed.isletmeId);
            if (bolge && isletme && parsed.pin) {
              setOturum({
                bolge,
                isletme,
                pin: parsed.pin,
                storageKey: oturumAnahtari(bolge.slug, isletme.id),
              });
              break;
            }
          } catch {
            // bozuk oturum anahtarını yoksay
          }
        }
      }
    } catch {
      setHata("Veriler yüklenirken beklenmeyen bir hata oluştu.");
    } finally {
      setYukleniyor(false);
    }
  }, []);

  useEffect(() => {
    void verileriYukle();
  }, [verileriYukle]);

  const girisBasarili = (bolge: EsnafBolge, isletme: EsnafIsletme, pin: string) => {
    const key = oturumAnahtari(bolge.slug, isletme.id);
    try {
      window.sessionStorage.setItem(
        key,
        JSON.stringify({ bolgeSlug: bolge.slug, isletmeId: isletme.id, pin })
      );
    } catch {
      // yoksay
    }
    setOturum({ bolge, isletme, pin, storageKey: key });
  };

  const cikisYap = () => {
    if (oturum) {
      try {
        window.sessionStorage.removeItem(oturum.storageKey);
      } catch {
        // yoksay
      }
    }
    setOturum(null);
  };

  return (
    <main className="min-h-screen bg-[#FAF8F5] px-4 py-6 text-stone-900 dark:bg-[#0F1A15] dark:text-[#FAF8F5]">
      <div className="mx-auto max-w-lg space-y-4">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#EAE5DC] bg-white px-3.5 py-2 text-xs font-semibold text-[#1B4332] shadow-sm transition hover:bg-stone-50 active:scale-95 dark:border-white/10 dark:bg-[#16221C] dark:text-[#FAF8F5]"
          >
            <ArrowLeft size={14} /> Ana Sayfa
          </Link>
          <span className="truncate text-[11px] font-semibold text-slate-500 dark:text-stone-400">
            {APP_NAME}
            {SITE_URL ? ` · ${SITE_URL.replace(/^https?:\/\//, "")}` : ""}
          </span>
        </div>

        <header className="text-center">
          <h1 className="text-xl font-bold text-[#1B4332] dark:text-[#FAF8F5]">
            Esnaf Paneli
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-stone-400">
            İşletme bilgilerinizi ve menü görsellerinizi güvenle güncelleyin.
          </p>
        </header>

        {yukleniyor ? (
          <div className="flex items-center justify-center gap-2 rounded-3xl border border-[#EAE5DC] bg-white p-8 text-sm text-slate-500 dark:border-white/10 dark:bg-[#16221C] dark:text-stone-300">
            <Loader2 size={18} className="animate-spin text-[#EA580C]" />
            Yükleniyor…
          </div>
        ) : hata ? (
          <div className="rounded-3xl border border-amber-200 bg-amber-50 p-5 text-center text-xs font-medium text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200">
            {hata}
          </div>
        ) : oturum ? (
          <EsnafYonetimEkrani
            bolge={oturum.bolge}
            kategori={kategoriler.find((k) => k.id === oturum.isletme.kategori_id) ?? null}
            isletme={oturum.isletme}
            pin={oturum.pin}
            onGuncellendi={(yeni) => {
              setIsletmeler((prev) => prev.map((x) => (x.id === yeni.id ? yeni : x)));
              setOturum((prev) => (prev ? { ...prev, isletme: yeni } : null));
            }}
            onCikis={cikisYap}
          />
        ) : (
          <EsnafGirisForm
            bolgeler={bolgeler}
            kategoriler={kategoriler}
            isletmeler={isletmeler}
            onGirisBasarili={girisBasarili}
          />
        )}
      </div>
    </main>
  );
}
