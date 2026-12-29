"use client";

import { useRef, useState } from "react";
import { ImagePlus, Loader2, LogOut, Save, Store, Trash2, Clock } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { telefonMaskele } from "@/lib/formYardimci";
import { gorselSikistir } from "@/lib/gorselSikistir";
import {
  esnafKategoriYardimci,
  geciciDurumAktifMi,
  geciciDurumSaatMetni,
  vitrinOdakFormatla,
  vitrinOdakParse,
} from "@/lib/esnafSistemi";
import FormOnayModal from "@/components/FormOnayModal";
import LightboxModal from "@/components/LightboxModal";
import CalismaSaatleriSecici from "@/components/common/CalismaSaatleriSecici";
import YakindakiKayipIlanlari from "./YakindakiKayipIlanlari";
import type {
  EsnafBolge,
  EsnafIsletme,
  EsnafKategoriKayit,
} from "@/components/admin/esnaf-sistemi/tipler";

const GIRDI_SINIF =
  "w-full rounded-xl border border-[#EAE5DC] bg-white px-3 py-2 text-sm text-[#1B4332] outline-none transition focus:border-[#EA580C] dark:border-white/10 dark:bg-[#111C17] dark:text-[#FAF8F5]";

function hataSebebi(err: unknown): string {
  if (!err) return "Bilinmeyen hata";
  if (typeof err === "string") return err;
  if (typeof err === "object") {
    const o = err as { message?: string; error_description?: string; details?: string; code?: string };
    const parca = o.message || o.error_description || o.details;
    if (parca) return o.code ? `${o.code}: ${parca}` : parca;
    try {
      return JSON.stringify(err);
    } catch {
      return "Bilinmeyen hata";
    }
  }
  return String(err);
}

const TOGGLE_KUTU =
  "flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-[#EAE5DC] bg-[#FAF8F5] px-3 py-2.5 text-xs font-semibold text-[#1B4332] dark:border-white/10 dark:bg-white/5 dark:text-[#FAF8F5]";

export default function EsnafYonetimEkrani({
  bolge,
  kategori,
  isletme,
  pin,
  onGuncellendi,
  onCikis,
}: {
  bolge: EsnafBolge;
  kategori?: EsnafKategoriKayit | null;
  isletme: EsnafIsletme;
  pin: string;
  onGuncellendi: (yeni: EsnafIsletme) => void;
  onCikis: () => void;
}) {
  const katYardimci = esnafKategoriYardimci(kategori);
  const [calismaSaatleri, setCalismaSaatleri] = useState(isletme.calisma_saatleri ?? "");
  const [aciklama, setAciklama] = useState(isletme.aciklama ?? "");
  const [ekAciklama, setEkAciklama] = useState(isletme.ek_aciklama ?? "");
  const [isletmeTipi, setIsletmeTipi] = useState<"isletme" | "bireysel">(
    isletme.isletme_tipi === "bireysel" ? "bireysel" : "isletme"
  );
  const [telefon, setTelefon] = useState(isletme.telefon ?? "");
  const [whatsapp, setWhatsapp] = useState(isletme.whatsapp ?? "");
  const [instagram, setInstagram] = useState(isletme.instagram ?? "");
  const [webSitesi, setWebSitesi] = useState(isletme.web_sitesi ?? "");
  const [gelAlAktif, setGelAlAktif] = useState(Boolean(isletme.gel_al_aktif));
  const [paketAktif, setPaketAktif] = useState(Boolean(isletme.paket_aktif));
  const [minPaketTutari, setMinPaketTutari] = useState(
    isletme.min_paket_tutari != null ? String(isletme.min_paket_tutari) : ""
  );
  const [kapidaNakit, setKapidaNakit] = useState(Boolean(isletme.kapida_nakit));
  const [kapidaKart, setKapidaKart] = useState(Boolean(isletme.kapida_kart));
  const [yemekKarti, setYemekKarti] = useState(Boolean(isletme.yemek_karti));
  const [nakit, setNakit] = useState(Boolean(isletme.nakit));
  const [krediKarti, setKrediKarti] = useState(Boolean(isletme.kredi_karti));
  const [bankaKarti, setBankaKarti] = useState(Boolean(isletme.banka_karti));
  const [geciciPaketBitis, setGeciciPaketBitis] = useState<string | null>(
    isletme.gecici_paket_servis_kapali_bitis ?? null
  );
  const [geciciNakitBitis, setGeciciNakitBitis] = useState<string | null>(
    isletme.gecici_sadece_nakit_bitis ?? null
  );
  const [geciciKaydediliyor, setGeciciKaydediliyor] = useState<"paket" | "nakit" | null>(null);
  const [menuGorselleri, setMenuGorselleri] = useState<string[]>(
    Array.isArray(isletme.menu_gorselleri) ? isletme.menu_gorselleri : []
  );
  const [vitrinGorseliUrl, setVitrinGorseliUrl] = useState<string>(
    isletme.vitrin_gorseli_url ?? ""
  );
  const [vitrinOdak, setVitrinOdak] = useState<{ x: number; y: number }>(() =>
    vitrinOdakParse(isletme.vitrin_odak)
  );
  const surukleBasRef = useRef<{
    pointerX: number;
    pointerY: number;
    startX: number;
    startY: number;
    w: number;
    h: number;
  } | null>(null);

  const [yukleniyor, setYukleniyor] = useState(false);
  const [gorselYukleniyor, setGorselYukleniyor] = useState(false);
  const [vitrinYukleniyor, setVitrinYukleniyor] = useState(false);
  const [hata, setHata] = useState("");
  const [onayModal, setOnayModal] = useState<{ baslik: string; aciklama: string } | null>(null);
  const [lightbox, setLightbox] = useState<{ url: string; idx: number } | null>(null);
  const [vitrinLightboxAcik, setVitrinLightboxAcik] = useState(false);
  const dosyaRef = useRef<HTMLInputElement>(null);
  const vitrinDosyaRef = useRef<HTMLInputElement>(null);

const ESNAF_BUCKET = "esnaf-gorselleri";

function esnafBucketYoluCikar(url?: string | null): string | null {
  if (!url) return null;
  const isaret = `/storage/v1/object/public/${ESNAF_BUCKET}/`;
  const idx = url.indexOf(isaret);
  if (idx === -1) return null;
  try {
    const hamYol = url.slice(idx + isaret.length).split("?")[0];
    return decodeURIComponent(hamYol) || null;
  } catch {
    return null;
  }
}

function esnafGorselTemizle(url?: string | null): void {
  const dosyaYolu = esnafBucketYoluCikar(url);
  if (!dosyaYolu) return;
  void createClient()
    .storage.from(ESNAF_BUCKET)
    .remove([dosyaYolu])
    .then(
      () => undefined,
      () => undefined
    );
}

  const vitrinGorselYukle = async (dosya: File | null) => {
    if (!dosya) return;
    setHata("");
    setVitrinYukleniyor(true);
    try {
      const sikisik = await gorselSikistir(dosya, 1080, 0.82);
      const uzanti = sikisik.name.split(".").pop() || "webp";
      const yol = `${isletme.id}/vitrin-${Date.now()}.${uzanti}`;
      const supabase = createClient();

      const { error: uploadErr } = await supabase.storage
        .from(ESNAF_BUCKET)
        .upload(yol, sikisik, { contentType: sikisik.type || "image/webp" });

      if (uploadErr) {
        setHata("Vitrin görseli yüklenemedi. Storage yükleme izni tanımlı olmayabilir.");
        return;
      }

      const publicUrl = supabase.storage.from(ESNAF_BUCKET).getPublicUrl(yol).data.publicUrl;
      const eskiUrl = vitrinGorseliUrl;
      setVitrinGorseliUrl(publicUrl);
      setVitrinOdak({ x: 50, y: 50 });
      if (eskiUrl && eskiUrl !== publicUrl) {
        esnafGorselTemizle(eskiUrl);
      }
    } catch {
      setHata("Vitrin görseli sıkıştırılamadı veya yüklenemedi.");
    } finally {
      setVitrinYukleniyor(false);
    }
  };

  const gorselEkle = async (dosya: File | null) => {
    if (!dosya) return;
    if (menuGorselleri.length >= 10) {
      setHata("En fazla 10 menü/ürün görseli ekleyebilirsiniz.");
      return;
    }
    setHata("");
    setGorselYukleniyor(true);
    try {
      const sikisik = await gorselSikistir(dosya, 1080, 0.82);
      const uzanti = sikisik.name.split(".").pop() || "webp";
      const yol = `${isletme.id}/menu-${Date.now()}-${menuGorselleri.length}.${uzanti}`;
      const supabase = createClient();

      const { error: uploadErr } = await supabase.storage
        .from(ESNAF_BUCKET)
        .upload(yol, sikisik, { contentType: sikisik.type || "image/webp" });

      if (uploadErr) {
        setHata("Görsel yüklenemedi. Storage yükleme izni tanımlı olmayabilir.");
        return;
      }

      const publicUrl = supabase.storage.from(ESNAF_BUCKET).getPublicUrl(yol).data.publicUrl;
      setMenuGorselleri((prev) => [...prev, publicUrl]);
    } catch {
      setHata("Görsel sıkıştırılamadı veya yüklenemedi.");
    } finally {
      setGorselYukleniyor(false);
    }
  };

  const kaydet = async (e: React.FormEvent) => {
    e.preventDefault();
    setHata("");
    setYukleniyor(true);
    try {
      const minTutar =
        paketAktif && minPaketTutari.trim() !== "" ? Number(minPaketTutari.replace(",", ".")) : null;
      if (minTutar !== null && (!Number.isFinite(minTutar) || minTutar < 0)) {
        setHata("Geçerli bir minimum paket tutarı girin.");
        setYukleniyor(false);
        return;
      }

      const supabase = createClient();
      try {
        const { data: sessData } = await supabase.auth.getSession();
        if (sessData?.session) {
          await supabase.auth.refreshSession();
        }
      } catch {
        // PIN tabanlı anon oturumlarda auth refresh gereksizdir
      }

      const { data, error } = await supabase.rpc("esnaf_bilgi_guncelle", {
        p_isletme_id: isletme.id,
        p_pin: pin,
        p_calisma_saatleri: calismaSaatleri.trim() || null,
        p_aciklama: aciklama.trim() || null,
        p_telefon: telefon.trim() || null,
        p_whatsapp: whatsapp.trim() || null,
        p_gel_al_aktif: gelAlAktif,
        p_paket_aktif: paketAktif,
        p_min_paket_tutari: minTutar,
        p_kapida_nakit: kapidaNakit,
        p_kapida_kart: kapidaKart,
        p_yemek_karti: katYardimci.yemekKartiGoster ? yemekKarti : false,
        p_menu_gorselleri: menuGorselleri,
        p_vitrin_gorseli_url: vitrinGorseliUrl.trim() || null,
        p_instagram: instagram.trim() || null,
        p_vitrin_odak: vitrinGorseliUrl.trim()
          ? vitrinOdakFormatla(vitrinOdak.x, vitrinOdak.y)
          : "50% 50%",
        p_web_sitesi: webSitesi.trim() || null,
        p_nakit: nakit,
        p_kredi_karti: krediKarti,
        p_banka_karti: bankaKarti,
        p_gecici_paket_servis_kapali_bitis: geciciPaketBitis,
        p_gecici_sadece_nakit_bitis: geciciNakitBitis,
        p_ek_aciklama: ekAciklama.trim() || null,
        p_isletme_tipi: isletmeTipi,
      });

      if (error) {
        console.error("[EsnafKayitHatasi]", error);
        setHata(`Kayıt sırasında bir hata oluştu. (Sebep: ${hataSebebi(error)})`);
        return;
      }

      const sonuc = (data ?? {}) as { ok?: boolean; mesaj?: string };
      if (!sonuc.ok) {
        setHata(sonuc.mesaj ?? "Bilgiler güncellenemedi.");
        return;
      }

      onGuncellendi({
        ...isletme,
        calisma_saatleri: calismaSaatleri.trim() || null,
        aciklama: aciklama.trim() || null,
        ek_aciklama: ekAciklama.trim() || null,
        isletme_tipi: isletmeTipi,
        telefon: telefon.trim() || null,
        whatsapp: whatsapp.trim() || null,
        instagram: instagram.trim() || null,
        web_sitesi: webSitesi.trim() || null,
        gel_al_aktif: gelAlAktif,
        paket_aktif: paketAktif,
        min_paket_tutari: minTutar,
        kapida_nakit: kapidaNakit,
        kapida_kart: kapidaKart,
        yemek_karti: katYardimci.yemekKartiGoster ? yemekKarti : false,
        nakit,
        kredi_karti: krediKarti,
        banka_karti: bankaKarti,
        gecici_paket_servis_kapali_bitis: geciciPaketBitis,
        gecici_sadece_nakit_bitis: geciciNakitBitis,
        menu_gorselleri: menuGorselleri,
        vitrin_gorseli_url: vitrinGorseliUrl.trim() || null,
        vitrin_odak: vitrinGorseliUrl.trim()
          ? vitrinOdakFormatla(vitrinOdak.x, vitrinOdak.y)
          : "50% 50%",
      });

      setOnayModal({
        baslik: "Kaydedildi",
        aciklama: sonuc.mesaj ?? "İşletme bilgileriniz başarıyla güncellendi.",
      });
    } catch (err) {
      console.error("[EsnafKayitHatasi]", err);
      setHata(`Kayıt sırasında bir hata oluştu. (Sebep: ${hataSebebi(err)})`);
    } finally {
      setYukleniyor(false);
    }
  };

  const geciciDurumAyarla = async (tip: "paket" | "nakit", dakika: number | null) => {
    setHata("");
    setGeciciKaydediliyor(tip);
    const yeniBitis = dakika !== null ? new Date(Date.now() + dakika * 60_000).toISOString() : null;
    const sonrakiPaket = tip === "paket" ? yeniBitis : geciciPaketBitis;
    const sonrakiNakit = tip === "nakit" ? yeniBitis : geciciNakitBitis;
    const minTutar =
      paketAktif && minPaketTutari.trim() !== "" ? Number(minPaketTutari.replace(",", ".")) : null;
    try {
      const supabase = createClient();
      try {
        const { data: sessData } = await supabase.auth.getSession();
        if (sessData?.session) {
          await supabase.auth.refreshSession();
        }
      } catch {
        // PIN tabanlı anon oturumlarda auth refresh gereksizdir
      }

      const { data, error } = await supabase.rpc("esnaf_bilgi_guncelle", {
        p_isletme_id: isletme.id,
        p_pin: pin,
        p_calisma_saatleri: calismaSaatleri.trim() || null,
        p_aciklama: aciklama.trim() || null,
        p_telefon: telefon.trim() || null,
        p_whatsapp: whatsapp.trim() || null,
        p_gel_al_aktif: gelAlAktif,
        p_paket_aktif: paketAktif,
        p_min_paket_tutari: minTutar !== null && Number.isFinite(minTutar) && minTutar >= 0 ? minTutar : null,
        p_kapida_nakit: kapidaNakit,
        p_kapida_kart: kapidaKart,
        p_yemek_karti: katYardimci.yemekKartiGoster ? yemekKarti : false,
        p_menu_gorselleri: menuGorselleri,
        p_vitrin_gorseli_url: vitrinGorseliUrl.trim() || null,
        p_instagram: instagram.trim() || null,
        p_vitrin_odak: vitrinGorseliUrl.trim()
          ? vitrinOdakFormatla(vitrinOdak.x, vitrinOdak.y)
          : "50% 50%",
        p_web_sitesi: webSitesi.trim() || null,
        p_nakit: nakit,
        p_kredi_karti: krediKarti,
        p_banka_karti: bankaKarti,
        p_gecici_paket_servis_kapali_bitis: sonrakiPaket,
        p_gecici_sadece_nakit_bitis: sonrakiNakit,
        p_ek_aciklama: ekAciklama.trim() || null,
        p_isletme_tipi: isletmeTipi,
      });
      if (error) {
        console.error("[EsnafKayitHatasi]", error);
        setHata(`Geçici durum güncellenemedi. (Sebep: ${hataSebebi(error)})`);
        return;
      }
      const sonuc = (data ?? {}) as { ok?: boolean; mesaj?: string };
      if (!sonuc.ok) {
        setHata(sonuc.mesaj ?? "Geçici durum güncellenemedi.");
        return;
      }
      setGeciciPaketBitis(sonrakiPaket);
      setGeciciNakitBitis(sonrakiNakit);
      onGuncellendi({
        ...isletme,
        gecici_paket_servis_kapali_bitis: sonrakiPaket,
        gecici_sadece_nakit_bitis: sonrakiNakit,
      });
    } catch (err) {
      console.error("[EsnafKayitHatasi]", err);
      setHata(`Geçici durum güncellenirken hata oluştu. (Sebep: ${hataSebebi(err)})`);
    } finally {
      setGeciciKaydediliyor(null);
    }
  };

  const paketGeciciAktif = geciciDurumAktifMi(geciciPaketBitis);
  const nakitGeciciAktif = geciciDurumAktifMi(geciciNakitBitis);
  const kartOdemeAcik = krediKarti || bankaKarti || (katYardimci.yemekKartiGoster && yemekKarti) || kapidaKart;
  const geciciKartGoster = paketAktif || kartOdemeAcik || paketGeciciAktif || nakitGeciciAktif;

  return (
    <div className="space-y-4">
      {/* Üst Bilgi ve Çıkış */}
      <div className="flex items-center justify-between gap-2 rounded-3xl border border-[#EAE5DC] bg-white p-4 shadow-[0_4px_20px_rgba(27,67,50,0.06)] dark:border-white/10 dark:bg-[#16221C]">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#1B4332]/10 text-[#1B4332] dark:bg-emerald-500/20 dark:text-emerald-300">
            <Store size={19} />
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold text-[#1B4332] dark:text-[#FAF8F5]">
              {isletme.ad}
            </h2>
            <p className="truncate text-[11px] text-slate-500 dark:text-stone-400">
              {bolge.mahalle} · {bolge.ilce} / {bolge.il}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCikis}
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-100 active:scale-95 dark:border-red-800/60 dark:bg-red-950/40 dark:text-red-300"
        >
          <LogOut size={13} /> Çıkış Yap
        </button>
      </div>

      <form onSubmit={kaydet} className="space-y-4">
        {/* Yakındaki Kayıp İlanları (500 m - Modül 6) */}
        <YakindakiKayipIlanlari isletme={isletme} pin={pin} />

        {/* Geçici Dükkan Durumu (Modül 5) */}
        {geciciKartGoster && (
          <section className="space-y-3 rounded-3xl border border-amber-200/90 bg-amber-50/70 p-4 shadow-[0_4px_20px_rgba(27,67,50,0.05)] dark:border-amber-700/40 dark:bg-amber-950/25">
            <div className="flex items-center gap-1.5">
              <Clock size={14} className="shrink-0 text-amber-700 dark:text-amber-300" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-900 dark:text-amber-200">
                Geçici Durum
              </h3>
            </div>

            {(paketAktif || paketGeciciAktif) && (
              <div className="space-y-2 rounded-2xl border border-amber-200/80 bg-white/85 p-3 dark:border-amber-700/40 dark:bg-[#16221C]/80">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[#1B4332] dark:text-[#FAF8F5]">
                    Kurye Yok (Sadece Gel-Al)
                  </p>
                  {paketGeciciAktif && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900 dark:bg-amber-900/50 dark:text-amber-200">
                      {geciciDurumSaatMetni(geciciPaketBitis)}&apos;a kadar aktif
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {([
                    [30, "30 dk"],
                    [60, "1 sa"],
                    [120, "2 sa"],
                  ] as const).map(([dk, etiket]) => (
                    <button
                      key={dk}
                      type="button"
                      disabled={geciciKaydediliyor !== null}
                      onClick={() => void geciciDurumAyarla("paket", dk)}
                      className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-[11px] font-semibold text-amber-900 transition hover:bg-amber-100 active:scale-95 disabled:opacity-50 dark:border-amber-600/50 dark:bg-amber-900/30 dark:text-amber-200"
                    >
                      {etiket}
                    </button>
                  ))}
                  {paketGeciciAktif && (
                    <button
                      type="button"
                      disabled={geciciKaydediliyor !== null}
                      onClick={() => void geciciDurumAyarla("paket", null)}
                      className="ml-auto rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-bold text-white transition hover:bg-emerald-700 active:scale-95 disabled:opacity-50"
                    >
                      {geciciKaydediliyor === "paket" ? "Güncelleniyor…" : "Hemen Geri Aç"}
                    </button>
                  )}
                </div>
              </div>
            )}

            {(kartOdemeAcik || nakitGeciciAktif) && (
              <div className="space-y-2 rounded-2xl border border-amber-200/80 bg-white/85 p-3 dark:border-amber-700/40 dark:bg-[#16221C]/80">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[#1B4332] dark:text-[#FAF8F5]">
                    POS Arızalı (Sadece Nakit)
                  </p>
                  {nakitGeciciAktif && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900 dark:bg-amber-900/50 dark:text-amber-200">
                      {geciciDurumSaatMetni(geciciNakitBitis)}&apos;a kadar aktif
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {([
                    [30, "30 dk"],
                    [60, "1 sa"],
                    [120, "2 sa"],
                  ] as const).map(([dk, etiket]) => (
                    <button
                      key={dk}
                      type="button"
                      disabled={geciciKaydediliyor !== null}
                      onClick={() => void geciciDurumAyarla("nakit", dk)}
                      className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-[11px] font-semibold text-amber-900 transition hover:bg-amber-100 active:scale-95 disabled:opacity-50 dark:border-amber-600/50 dark:bg-amber-900/30 dark:text-amber-200"
                    >
                      {etiket}
                    </button>
                  ))}
                  {nakitGeciciAktif && (
                    <button
                      type="button"
                      disabled={geciciKaydediliyor !== null}
                      onClick={() => void geciciDurumAyarla("nakit", null)}
                      className="ml-auto rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-bold text-white transition hover:bg-emerald-700 active:scale-95 disabled:opacity-50"
                    >
                      {geciciKaydediliyor === "nakit" ? "Güncelleniyor…" : "Hemen Geri Aç"}
                    </button>
                  )}
                </div>
              </div>
            )}
          </section>
        )}

        {/* İletişim ve Çalışma Saatleri */}
        <section className="space-y-2.5 rounded-3xl border border-[#EAE5DC] bg-white p-4 shadow-[0_4px_20px_rgba(27,67,50,0.06)] dark:border-white/10 dark:bg-[#16221C]">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#1B4332] dark:text-emerald-300">
            Temel Bilgiler
          </h3>
          <div className="space-y-1">
            <div className="grid grid-cols-2 gap-2">
              {([
                ["isletme", "İşletme / Dükkân"],
                ["bireysel", "Bireysel Hizmet"],
              ] as const).map(([deger, etiket]) => (
                <button
                  key={deger}
                  type="button"
                  onClick={() => setIsletmeTipi(deger)}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    isletmeTipi === deger
                      ? "border-[#EA580C] bg-orange-50 text-[#1B4332] ring-1 ring-[#EA580C]/30 dark:bg-orange-950/40 dark:text-[#FAF8F5]"
                      : "border-[#EAE5DC] bg-white text-slate-600 hover:bg-stone-50 dark:border-white/10 dark:bg-[#111C17] dark:text-stone-300"
                  }`}
                >
                  {etiket}
                </button>
              ))}
            </div>
            <p className="text-[10.5px] text-slate-500 dark:text-stone-400">
              Dükkânı olmayan, evden veya bireysel hizmet verenler için seçin; kartta &apos;Bireysel&apos; rozeti görünür.
            </p>
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-stone-300">
              Çalışma Saatleri
            </label>
            <CalismaSaatleriSecici
              value={calismaSaatleri}
              onChange={setCalismaSaatleri}
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-stone-300">
              Açıklama / Kısa Tanıtım
            </label>
            <textarea
              rows={3}
              maxLength={400}
              className={GIRDI_SINIF}
              placeholder="Hizmetleriniz ve mahalle sakinlerine özel notlarınız…"
              value={aciklama}
              onChange={(e) => setAciklama(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-stone-300">
              Ek Açıklama (Opsiyonel)
            </label>
            <textarea
              rows={3}
              maxLength={1200}
              className={GIRDI_SINIF}
              placeholder="Detaylı bilgi, kampanya koşulları veya özel notlar…"
              value={ekAciklama}
              onChange={(e) => setEkAciklama(e.target.value)}
            />
            <p className="mt-1 text-[10.5px] text-slate-500 dark:text-stone-400">
              Kartta açılır-kapanır &apos;Ek Açıklama&apos; rozeti olarak görünür.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-stone-300">
                Telefon
              </label>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={14}
                className={GIRDI_SINIF}
                placeholder="05XX XXX XX XX"
                value={telefon}
                onChange={(e) => setTelefon(telefonMaskele(e.target.value))}
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-stone-300">
                WhatsApp Numarası
              </label>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={14}
                className={GIRDI_SINIF}
                placeholder="05XX XXX XX XX"
                value={whatsapp}
                onChange={(e) => setWhatsapp(telefonMaskele(e.target.value))}
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-stone-300">
              Instagram (@kullaniciadi veya link)
            </label>
            <input
              className={GIRDI_SINIF}
              placeholder="@isletmeadi veya https://instagram.com/..."
              value={instagram}
              onChange={(e) => setInstagram(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-stone-300">
              Web Sitesi
            </label>
            <input
              className={GIRDI_SINIF}
              placeholder="https://www.isletmeadi.com"
              value={webSitesi}
              onChange={(e) => setWebSitesi(e.target.value)}
            />
          </div>
        </section>

        {/* Sipariş ve Ödeme Seçenekleri */}
        <section className="space-y-2.5 rounded-3xl border border-[#EAE5DC] bg-white p-4 shadow-[0_4px_20px_rgba(27,67,50,0.06)] dark:border-white/10 dark:bg-[#16221C]">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#1B4332] dark:text-emerald-300">
            Sipariş ve Ödeme
          </h3>
          <div className="grid grid-cols-2 gap-2">
            <label className={TOGGLE_KUTU}>
              <span>Gel-Al</span>
              <input
                type="checkbox"
                checked={gelAlAktif}
                onChange={(e) => setGelAlAktif(e.target.checked)}
                className="h-4 w-4 accent-[#1B4332]"
              />
            </label>
            <label className={TOGGLE_KUTU}>
              <span>{katYardimci.paketServisEtiketi}</span>
              <input
                type="checkbox"
                checked={paketAktif}
                onChange={(e) => setPaketAktif(e.target.checked)}
                className="h-4 w-4 accent-[#1B4332]"
              />
            </label>
          </div>
          {paketAktif && (
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-stone-300">
                Minimum Paket Tutarı (₺)
              </label>
              <input
                type="text"
                inputMode="decimal"
                className={GIRDI_SINIF}
                placeholder="Ör. 250"
                value={minPaketTutari}
                onChange={(e) => setMinPaketTutari(e.target.value)}
              />
            </div>
          )}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <label className={TOGGLE_KUTU}>
              <span>Kapıda Nakit</span>
              <input
                type="checkbox"
                checked={kapidaNakit}
                onChange={(e) => setKapidaNakit(e.target.checked)}
                className="h-4 w-4 accent-[#1B4332]"
              />
            </label>
            <label className={TOGGLE_KUTU}>
              <span>Kapıda Kart</span>
              <input
                type="checkbox"
                checked={kapidaKart}
                onChange={(e) => setKapidaKart(e.target.checked)}
                className="h-4 w-4 accent-[#1B4332]"
              />
            </label>
            {katYardimci.yemekKartiGoster && (
              <label className={TOGGLE_KUTU}>
                <span>Yemek Kartı</span>
                <input
                  type="checkbox"
                  checked={yemekKarti}
                  onChange={(e) => setYemekKarti(e.target.checked)}
                  className="h-4 w-4 accent-[#1B4332]"
                />
              </label>
            )}
          </div>
          <p className="pt-1 text-[11px] font-semibold text-slate-600 dark:text-stone-300">
            Ödeme Şekilleri
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <label className={TOGGLE_KUTU}>
              <span>Nakit</span>
              <input
                type="checkbox"
                checked={nakit}
                onChange={(e) => setNakit(e.target.checked)}
                className="h-4 w-4 accent-[#1B4332]"
              />
            </label>
            <label className={TOGGLE_KUTU}>
              <span>Kredi Kartı</span>
              <input
                type="checkbox"
                checked={krediKarti}
                onChange={(e) => setKrediKarti(e.target.checked)}
                className="h-4 w-4 accent-[#1B4332]"
              />
            </label>
            <label className={TOGGLE_KUTU}>
              <span>Banka Kartı</span>
              <input
                type="checkbox"
                checked={bankaKarti}
                onChange={(e) => setBankaKarti(e.target.checked)}
                className="h-4 w-4 accent-[#1B4332]"
              />
            </label>
          </div>
        </section>

        {/* Vitrin Görseli (Tek Görsel) */}
        <section className="space-y-2.5 rounded-3xl border border-[#EAE5DC] bg-white p-4 shadow-[0_4px_20px_rgba(27,67,50,0.06)] dark:border-white/10 dark:bg-[#16221C]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#1B4332] dark:text-emerald-300">
                Vitrin Görseli
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-stone-400">
                Yatay (16:9) görseller en iyi görünümü verir; dikey görseller kesilmeden sığdırılır.
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={vitrinYukleniyor}
                onClick={() => vitrinDosyaRef.current?.click()}
                className="inline-flex items-center gap-1 rounded-full border border-[#EAE5DC] bg-[#FAF8F5] px-3 py-1.5 text-xs font-semibold text-[#1B4332] transition hover:bg-stone-100 active:scale-95 disabled:opacity-50 dark:border-white/10 dark:bg-white/5 dark:text-[#FAF8F5]"
              >
                {vitrinYukleniyor ? <Loader2 size={13} className="animate-spin" /> : <ImagePlus size={13} />}
                {vitrinYukleniyor
                  ? "Yükleniyor…"
                  : vitrinGorseliUrl
                    ? "Değiştir"
                    : "Görsel Ekle"}
              </button>
              {vitrinGorseliUrl && (
                <button
                  type="button"
                  disabled={vitrinYukleniyor}
                  onClick={() => {
                    esnafGorselTemizle(vitrinGorseliUrl);
                    setVitrinGorseliUrl("");
                    setVitrinOdak({ x: 50, y: 50 });
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-100 active:scale-95 disabled:opacity-50 dark:border-red-800/60 dark:bg-red-950/40 dark:text-red-300"
                >
                  <Trash2 size={12} /> Kaldır
                </button>
              )}
            </div>
            <input
              ref={vitrinDosyaRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const secilen = e.target.files?.[0] ?? null;
                e.target.value = "";
                void vitrinGorselYukle(secilen);
              }}
            />
          </div>

          {vitrinGorseliUrl ? (
            <div className="space-y-2">
              <div
                onPointerDown={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  surukleBasRef.current = {
                    pointerX: e.clientX,
                    pointerY: e.clientY,
                    startX: vitrinOdak.x,
                    startY: vitrinOdak.y,
                    w: Math.max(1, rect.width),
                    h: Math.max(1, rect.height),
                  };
                }}
                onPointerMove={(e) => {
                  const bas = surukleBasRef.current;
                  if (!bas) return;
                  const dxPct = ((bas.pointerX - e.clientX) / bas.w) * 100;
                  const dyPct = ((bas.pointerY - e.clientY) / bas.h) * 100;
                  setVitrinOdak({
                    x: Math.max(0, Math.min(100, Math.round(bas.startX + dxPct))),
                    y: Math.max(0, Math.min(100, Math.round(bas.startY + dyPct))),
                  });
                }}
                onPointerUp={() => {
                  surukleBasRef.current = null;
                }}
                onPointerCancel={() => {
                  surukleBasRef.current = null;
                }}
                className="relative h-40 w-full cursor-grab touch-none select-none overflow-hidden rounded-2xl border border-[#EAE5DC] bg-stone-100 active:cursor-grabbing dark:border-white/10 dark:bg-white/5"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={vitrinGorseliUrl}
                  alt={`${isletme.ad} vitrin görseli`}
                  draggable={false}
                  style={{ objectPosition: `${vitrinOdak.x}% ${vitrinOdak.y}%` }}
                  className="pointer-events-none h-full w-full select-none object-cover"
                />
                <span className="pointer-events-none absolute bottom-2 left-2 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
                  Kadraj için sürükleyin
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EAE5DC] bg-[#FAF8F5] px-2.5 py-1.5 dark:border-white/10 dark:bg-white/5">
                <div className="flex items-center gap-1">
                  {([
                    ["←", -5, 0, "Sola kaydır"],
                    ["↑", 0, -5, "Yukarı kaydır"],
                    ["↓", 0, 5, "Aşağı kaydır"],
                    ["→", 5, 0, "Sağa kaydır"],
                  ] as const).map(([ikon, dx, dy, label]) => (
                    <button
                      key={label}
                      type="button"
                      aria-label={label}
                      onClick={() =>
                        setVitrinOdak((prev) => ({
                          x: Math.max(0, Math.min(100, prev.x + dx)),
                          y: Math.max(0, Math.min(100, prev.y + dy)),
                        }))
                      }
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#EAE5DC] bg-white text-xs font-bold text-[#1B4332] transition hover:bg-stone-100 active:scale-95 dark:border-white/10 dark:bg-[#16221C] dark:text-[#FAF8F5]"
                    >
                      {ikon}
                    </button>
                  ))}
                </div>
                <span className="text-[11px] font-semibold tabular-nums text-slate-600 dark:text-stone-300">
                  {vitrinOdak.x}% {vitrinOdak.y}%
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setVitrinOdak({ x: 50, y: 50 })}
                    className="rounded-lg border border-[#EAE5DC] bg-white px-2 py-1 text-[11px] font-semibold text-[#1B4332] transition hover:bg-stone-100 active:scale-95 dark:border-white/10 dark:bg-[#16221C] dark:text-[#FAF8F5]"
                  >
                    Ortala
                  </button>
                  <button
                    type="button"
                    onClick={() => setVitrinLightboxAcik(true)}
                    className="rounded-lg border border-[#EAE5DC] bg-white px-2 py-1 text-[11px] font-semibold text-[#1B4332] transition hover:bg-stone-100 active:scale-95 dark:border-white/10 dark:bg-[#16221C] dark:text-[#FAF8F5]"
                  >
                    Büyüt
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <p className="rounded-xl border border-dashed border-[#EAE5DC] py-4 text-center text-xs text-slate-500 dark:border-white/10 dark:text-stone-400">
              İsteğe bağlı: İşletmenizin harita kartında üstte görünecek kapak fotoğrafını ekleyin.
            </p>
          )}
        </section>

        {/* Menü / Ürün Görselleri */}
        <section className="space-y-2.5 rounded-3xl border border-[#EAE5DC] bg-white p-4 shadow-[0_4px_20px_rgba(27,67,50,0.06)] dark:border-white/10 dark:bg-[#16221C]">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#1B4332] dark:text-emerald-300">
              Menü / Ürün Görselleri ({menuGorselleri.length}/10)
            </h3>
            <button
              type="button"
              disabled={gorselYukleniyor || menuGorselleri.length >= 10}
              onClick={() => dosyaRef.current?.click()}
              className="inline-flex items-center gap-1 rounded-full border border-[#EAE5DC] bg-[#FAF8F5] px-3 py-1.5 text-xs font-semibold text-[#1B4332] transition hover:bg-stone-100 active:scale-95 disabled:opacity-50 dark:border-white/10 dark:bg-white/5 dark:text-[#FAF8F5]"
            >
              {gorselYukleniyor ? <Loader2 size={13} className="animate-spin" /> : <ImagePlus size={13} />}
              {gorselYukleniyor ? "Yükleniyor…" : "Görsel Ekle"}
            </button>
            <input
              ref={dosyaRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const secilen = e.target.files?.[0] ?? null;
                e.target.value = "";
                void gorselEkle(secilen);
              }}
            />
          </div>

          {menuGorselleri.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#EAE5DC] py-5 text-center text-xs text-slate-500 dark:border-white/10 dark:text-stone-400">
              Henüz menü veya ürün görseli eklenmemiş.
            </p>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              {menuGorselleri.map((url, idx) => (
                <div
                  key={`${url}-${idx}`}
                  className="group relative aspect-square overflow-hidden rounded-xl border border-[#EAE5DC] bg-stone-100 dark:border-white/10 dark:bg-white/5"
                >
                  <button
                    type="button"
                    onClick={() => setLightbox({ url, idx })}
                    className="block h-full w-full"
                    aria-label={`Görsel ${idx + 1} büyüt`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={url}
                      alt={`${isletme.ad} menü ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                  <span className="pointer-events-none absolute left-1.5 top-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-black/70 px-1 text-[10px] font-bold tabular-nums text-white shadow">
                    {idx + 1}
                  </span>
                  <button
                    type="button"
                    aria-label="Görseli sil"
                    onClick={(e) => {
                      e.stopPropagation();
                      esnafGorselTemizle(url);
                      setMenuGorselleri((prev) => prev.filter((_, i) => i !== idx));
                    }}
                    className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-white shadow transition hover:bg-red-600"
                  >
                    <Trash2 size={12} />
                  </button>
                  {menuGorselleri.length > 1 && (
                    <div className="absolute inset-x-1 bottom-1 flex items-center justify-between gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        aria-label="Sola taşı"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (idx === 0) return;
                          setMenuGorselleri((prev) => {
                            const kopya = [...prev];
                            [kopya[idx - 1], kopya[idx]] = [kopya[idx], kopya[idx - 1]];
                            return kopya;
                          });
                        }}
                        className="flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-xs font-bold text-white shadow transition hover:bg-black/90 disabled:opacity-35"
                      >
                        ←
                      </button>
                      <button
                        type="button"
                        disabled={idx === menuGorselleri.length - 1}
                        aria-label="Sağa taşı"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (idx >= menuGorselleri.length - 1) return;
                          setMenuGorselleri((prev) => {
                            const kopya = [...prev];
                            [kopya[idx], kopya[idx + 1]] = [kopya[idx + 1], kopya[idx]];
                            return kopya;
                          });
                        }}
                        className="flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-xs font-bold text-white shadow transition hover:bg-black/90 disabled:opacity-35"
                      >
                        →
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {hata && (
          <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 dark:border-red-800/60 dark:bg-red-950/40 dark:text-red-300">
            {hata}
          </p>
        )}

        <button
          type="submit"
          disabled={yukleniyor || gorselYukleniyor || vitrinYukleniyor}
          className="btn-bevel-solid flex w-full items-center justify-center gap-2 rounded-full bg-[#EA580C] py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#DC4C06] active:scale-[0.99] disabled:opacity-60"
        >
          {yukleniyor ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
          {yukleniyor ? "Kaydediliyor…" : "Değişiklikleri Kaydet"}
        </button>
      </form>

      <LightboxModal
        url={lightbox?.url ?? null}
        urls={lightbox ? menuGorselleri : null}
        baslangicIdx={lightbox?.idx ?? 0}
        alt={`${isletme.ad} menü görseli`}
        onKapat={() => setLightbox(null)}
      />

      <LightboxModal
        url={vitrinLightboxAcik && vitrinGorseliUrl ? vitrinGorseliUrl : null}
        alt={`${isletme.ad} vitrin görseli`}
        onKapat={() => setVitrinLightboxAcik(false)}
      />

      <FormOnayModal
        acik={Boolean(onayModal)}
        baslik={onayModal?.baslik ?? "Bilgi"}
        aciklama={onayModal?.aciklama ?? ""}
        onKapat={() => setOnayModal(null)}
      />
    </div>
  );
}
