"use client";

import { useMemo, useRef, useState } from "react";
import { ImageIcon, Loader2, Pencil, Plus, Store, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { telefonMaskele } from "@/lib/formYardimci";
import FormOnayModal from "@/components/FormOnayModal";
import LightboxModal from "@/components/LightboxModal";
import { ADMIN_BTN, ADMIN_GIRDI, ADMIN_KART } from "../types";
import type { EsnafBolge, EsnafIsletme, EsnafKategoriKayit } from "./tipler";

interface EsnafFormState {
  bolge_id: string;
  kategori_id: string;
  ad: string;
  adres: string;
  lat: string;
  lng: string;
  telefon: string;
  whatsapp: string;
  calisma_saatleri: string;
  aciklama: string;
  gel_al_aktif: boolean;
  paket_aktif: boolean;
  min_paket_tutari: string;
  kapida_nakit: boolean;
  kapida_kart: boolean;
  yemek_karti: boolean;
  aktif: boolean;
}

const BOS_FORM = (bolgeId = "", kategoriId = ""): EsnafFormState => ({
  bolge_id: bolgeId,
  kategori_id: kategoriId,
  ad: "",
  adres: "",
  lat: "",
  lng: "",
  telefon: "",
  whatsapp: "",
  calisma_saatleri: "",
  aciklama: "",
  gel_al_aktif: false,
  paket_aktif: false,
  min_paket_tutari: "",
  kapida_nakit: false,
  kapida_kart: false,
  yemek_karti: false,
  aktif: true,
});

export default function EsnaflarAltSekmesi({
  isletmeler,
  bolgeler,
  kategoriler,
  yukleniyor,
  onYenile,
}: {
  isletmeler: EsnafIsletme[];
  bolgeler: EsnafBolge[];
  kategoriler: EsnafKategoriKayit[];
  yukleniyor: boolean;
  onYenile: () => Promise<void> | void;
}) {
  const [formAcik, setFormAcik] = useState(false);
  const [duzenleId, setDuzenleId] = useState<string | null>(null);
  const [f, setF] = useState<EsnafFormState>(BOS_FORM());
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [durumDegisenId, setDurumDegisenId] = useState<string | null>(null);
  const [hata, setHata] = useState("");
  const [arama, setArama] = useState("");
  const [bolgeFiltre, setBolgeFiltre] = useState("tumu");
  const [katFiltre, setKatFiltre] = useState("tumu");
  const [onayModal, setOnayModal] = useState<{ baslik: string; aciklama: string } | null>(null);
  const [lightbox, setLightbox] = useState<{ url: string; urls: string[]; alt: string } | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const bolgeAdi = (id: string) => bolgeler.find((b) => b.id === id)?.mahalle ?? "—";
  const katAdi = (id: string) => kategoriler.find((k) => k.id === id)?.ad ?? "—";

  const filtrelenmis = useMemo(() => {
    const q = arama.trim().toLocaleLowerCase("tr-TR");
    return isletmeler.filter((e) => {
      if (bolgeFiltre !== "tumu" && e.bolge_id !== bolgeFiltre) return false;
      if (katFiltre !== "tumu" && e.kategori_id !== katFiltre) return false;
      if (!q) return true;
      const ad = e.ad.toLocaleLowerCase("tr-TR");
      const bolge = bolgeAdi(e.bolge_id).toLocaleLowerCase("tr-TR");
      const kat = katAdi(e.kategori_id).toLocaleLowerCase("tr-TR");
      return ad.includes(q) || bolge.includes(q) || kat.includes(q);
    });
  }, [isletmeler, arama, bolgeFiltre, katFiltre, bolgeler, kategoriler]);

  const yeniAc = () => {
    setDuzenleId(null);
    setHata("");
    setF(BOS_FORM(bolgeler[0]?.id ?? "", kategoriler[0]?.id ?? ""));
    setFormAcik(true);
    requestAnimationFrame(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const duzenleAc = (e: EsnafIsletme) => {
    setDuzenleId(e.id);
    setHata("");
    setF({
      bolge_id: e.bolge_id,
      kategori_id: e.kategori_id,
      ad: e.ad,
      adres: e.adres ?? "",
      lat: e.lat != null ? String(e.lat) : "",
      lng: e.lng != null ? String(e.lng) : "",
      telefon: e.telefon ?? "",
      whatsapp: e.whatsapp ?? "",
      calisma_saatleri: e.calisma_saatleri ?? "",
      aciklama: e.aciklama ?? "",
      gel_al_aktif: Boolean(e.gel_al_aktif),
      paket_aktif: Boolean(e.paket_aktif),
      min_paket_tutari: e.min_paket_tutari != null ? String(e.min_paket_tutari) : "",
      kapida_nakit: Boolean(e.kapida_nakit),
      kapida_kart: Boolean(e.kapida_kart),
      yemek_karti: Boolean(e.yemek_karti),
      aktif: Boolean(e.aktif),
    });
    setFormAcik(true);
    requestAnimationFrame(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const kaydet = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setHata("");

    const temizAd = f.ad.trim();
    if (!temizAd || !f.bolge_id || !f.kategori_id) {
      setHata("Bölge, kategori ve işletme adı zorunludur.");
      return;
    }

    const latNum = f.lat.trim() ? Number(f.lat.replace(",", ".")) : null;
    const lngNum = f.lng.trim() ? Number(f.lng.replace(",", ".")) : null;
    if ((latNum !== null && !Number.isFinite(latNum)) || (lngNum !== null && !Number.isFinite(lngNum))) {
      setHata("Enlem veya boylam geçerli bir sayı olmalıdır.");
      return;
    }

    const minTutar =
      f.paket_aktif && f.min_paket_tutari.trim()
        ? Number(f.min_paket_tutari.replace(",", "."))
        : null;
    if (minTutar !== null && (!Number.isFinite(minTutar) || minTutar < 0)) {
      setHata("Minimum paket tutarı geçerli bir sayı olmalıdır.");
      return;
    }

    setKaydediliyor(true);
    try {
      const payload = {
        bolge_id: f.bolge_id,
        kategori_id: f.kategori_id,
        ad: temizAd,
        adres: f.adres.trim() || null,
        lat: latNum,
        lng: lngNum,
        telefon: f.telefon.trim() || null,
        whatsapp: f.whatsapp.trim() || null,
        calisma_saatleri: f.calisma_saatleri.trim() || null,
        aciklama: f.aciklama.trim() || null,
        gel_al_aktif: f.gel_al_aktif,
        paket_aktif: f.paket_aktif,
        min_paket_tutari: minTutar,
        kapida_nakit: f.kapida_nakit,
        kapida_kart: f.kapida_kart,
        yemek_karti: f.yemek_karti,
        aktif: f.aktif,
      };

      const db = createClient();
      const { error } = duzenleId
        ? await db.from("esnaf_isletmeler").update(payload).eq("id", duzenleId)
        : await db.from("esnaf_isletmeler").insert(payload);

      if (error) {
        setHata(`Kayıt hatası: ${error.message}`);
        return;
      }

      const yeniKayitMi = !duzenleId;
      setFormAcik(false);
      setDuzenleId(null);
      setF(BOS_FORM());
      await onYenile();

      setOnayModal(
        yeniKayitMi
          ? {
              baslik: "İşletme Eklendi",
              aciklama:
                "Yeni işletme başarıyla kaydedildi. PIN Yönetimi sekmesinden 6–8 haneli PIN atayabilirsiniz.",
            }
          : {
              baslik: "İşletme Güncellendi",
              aciklama: "İşletme bilgileri başarıyla güncellendi.",
            }
      );
    } catch {
      setHata("Beklenmeyen bir hata oluştu.");
    } finally {
      setKaydediliyor(false);
    }
  };

  const aktifDegistir = async (e: EsnafIsletme) => {
    setDurumDegisenId(e.id);
    setHata("");
    try {
      const { error } = await createClient()
        .from("esnaf_isletmeler")
        .update({ aktif: !e.aktif })
        .eq("id", e.id);
      if (error) {
        setHata(`Durum güncellenemedi: ${error.message}`);
        return;
      }
      await onYenile();
    } catch {
      setHata("Durum güncellenirken hata oluştu.");
    } finally {
      setDurumDegisenId(null);
    }
  };

  return (
    <div className="space-y-3">
      {/* Üst Başlık ve Filtreler */}
      <div className={`${ADMIN_KART} space-y-2.5`}>
        <div className="flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-1.5 text-sm font-bold text-lacivert">
            <Store size={15} className="text-vurgu" />
            Esnaflar ({filtrelenmis.length})
          </h3>
          <button
            type="button"
            onClick={yeniAc}
            className={`${ADMIN_BTN} inline-flex items-center gap-1 py-1.5 text-xs`}
          >
            <Plus size={14} /> Yeni Esnaf
          </button>
        </div>

        <input
          className={ADMIN_GIRDI}
          placeholder="İşletme adı, bölge veya kategori ara…"
          value={arama}
          onChange={(e) => setArama(e.target.value)}
        />

        <div className="grid grid-cols-2 gap-2">
          <select
            className={ADMIN_GIRDI}
            value={bolgeFiltre}
            onChange={(e) => setBolgeFiltre(e.target.value)}
            aria-label="Bölgeye göre filtrele"
          >
            <option value="tumu">Tüm Bölgeler</option>
            {bolgeler.map((b) => (
              <option key={b.id} value={b.id}>
                {b.mahalle}
              </option>
            ))}
          </select>
          <select
            className={ADMIN_GIRDI}
            value={katFiltre}
            onChange={(e) => setKatFiltre(e.target.value)}
            aria-label="Kategoriye göre filtrele"
          >
            <option value="tumu">Tüm Kategoriler</option>
            {kategoriler.map((k) => (
              <option key={k.id} value={k.id}>
                {k.ad}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Ekleme / Düzenleme Formu */}
      {formAcik && (
        <form ref={formRef} onSubmit={kaydet} className={`${ADMIN_KART} scroll-mt-4 space-y-2.5`}>
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-lacivert">
              {duzenleId ? "İşletme Düzenle" : "Yeni İşletme Ekle"}
            </h4>
            <button
              type="button"
              onClick={() => {
                setFormAcik(false);
                setDuzenleId(null);
                setHata("");
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-lacivert"
            >
              <X size={14} /> Kapat
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <select
              className={ADMIN_GIRDI}
              required
              value={f.bolge_id}
              onChange={(e) => setF({ ...f, bolge_id: e.target.value })}
            >
              <option value="">Bölge seçiniz *</option>
              {bolgeler.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.mahalle} ({b.ilce} / {b.il})
                </option>
              ))}
            </select>
            <select
              className={ADMIN_GIRDI}
              required
              value={f.kategori_id}
              onChange={(e) => setF({ ...f, kategori_id: e.target.value })}
            >
              <option value="">Kategori seçiniz *</option>
              {kategoriler.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.ad}
                </option>
              ))}
            </select>
          </div>

          <input
            className={ADMIN_GIRDI}
            placeholder="İşletme Adı *"
            required
            value={f.ad}
            onChange={(e) => setF({ ...f, ad: e.target.value })}
          />
          <input
            className={ADMIN_GIRDI}
            placeholder="Adres"
            value={f.adres}
            onChange={(e) => setF({ ...f, adres: e.target.value })}
          />

          <div className="grid grid-cols-2 gap-2">
            <input
              className={ADMIN_GIRDI}
              placeholder="Enlem (lat)"
              inputMode="decimal"
              value={f.lat}
              onChange={(e) => setF({ ...f, lat: e.target.value })}
            />
            <input
              className={ADMIN_GIRDI}
              placeholder="Boylam (lng)"
              inputMode="decimal"
              value={f.lng}
              onChange={(e) => setF({ ...f, lng: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input
              type="tel"
              inputMode="numeric"
              maxLength={14}
              className={ADMIN_GIRDI}
              placeholder="Telefon (05XX XXX XX XX)"
              value={f.telefon}
              onChange={(e) => setF({ ...f, telefon: telefonMaskele(e.target.value) })}
            />
            <input
              type="tel"
              inputMode="numeric"
              maxLength={14}
              className={ADMIN_GIRDI}
              placeholder="WhatsApp (05XX XXX XX XX)"
              value={f.whatsapp}
              onChange={(e) => setF({ ...f, whatsapp: telefonMaskele(e.target.value) })}
            />
          </div>

          <input
            className={ADMIN_GIRDI}
            placeholder="Çalışma Saatleri (ör. Her gün 09:00 – 22:00)"
            value={f.calisma_saatleri}
            onChange={(e) => setF({ ...f, calisma_saatleri: e.target.value })}
          />
          <textarea
            rows={2}
            className={ADMIN_GIRDI}
            placeholder="Kısa açıklama"
            value={f.aciklama}
            onChange={(e) => setF({ ...f, aciklama: e.target.value })}
          />

          <div className="grid grid-cols-2 gap-2 text-xs font-semibold text-lacivert">
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-gumus/50 px-2.5 py-2">
              <input
                type="checkbox"
                checked={f.gel_al_aktif}
                onChange={(e) => setF({ ...f, gel_al_aktif: e.target.checked })}
                className="h-4 w-4 accent-vurgu"
              />
              Gel-Al
            </label>
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-gumus/50 px-2.5 py-2">
              <input
                type="checkbox"
                checked={f.paket_aktif}
                onChange={(e) => setF({ ...f, paket_aktif: e.target.checked })}
                className="h-4 w-4 accent-vurgu"
              />
              Paket Servis
            </label>
          </div>

          {f.paket_aktif && (
            <input
              className={ADMIN_GIRDI}
              placeholder="Minimum Paket Tutarı (₺)"
              inputMode="decimal"
              value={f.min_paket_tutari}
              onChange={(e) => setF({ ...f, min_paket_tutari: e.target.value })}
            />
          )}

          <div className="grid grid-cols-1 gap-2 text-xs font-semibold text-lacivert sm:grid-cols-3">
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-gumus/50 px-2.5 py-2">
              <input
                type="checkbox"
                checked={f.kapida_nakit}
                onChange={(e) => setF({ ...f, kapida_nakit: e.target.checked })}
                className="h-4 w-4 accent-vurgu"
              />
              Kapıda Nakit
            </label>
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-gumus/50 px-2.5 py-2">
              <input
                type="checkbox"
                checked={f.kapida_kart}
                onChange={(e) => setF({ ...f, kapida_kart: e.target.checked })}
                className="h-4 w-4 accent-vurgu"
              />
              Kapıda Kart
            </label>
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-gumus/50 px-2.5 py-2">
              <input
                type="checkbox"
                checked={f.yemek_karti}
                onChange={(e) => setF({ ...f, yemek_karti: e.target.checked })}
                className="h-4 w-4 accent-vurgu"
              />
              Yemek Kartı
            </label>
          </div>

          <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-lacivert">
            <input
              type="checkbox"
              checked={f.aktif}
              onChange={(e) => setF({ ...f, aktif: e.target.checked })}
              className="h-4 w-4 accent-emerald-600"
            />
            Aktif (yayında görünsün)
          </label>

          {hata && <p className="text-xs font-semibold text-red-600">{hata}</p>}

          <button type="submit" disabled={kaydediliyor} className={`${ADMIN_BTN} w-full`}>
            {kaydediliyor ? "Kaydediliyor…" : duzenleId ? "Değişiklikleri Kaydet" : "İşletmeyi Kaydet"}
          </button>
        </form>
      )}

      {!formAcik && hata && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
          {hata}
        </div>
      )}

      {/* Liste */}
      {yukleniyor ? (
        <div className={`${ADMIN_KART} text-center text-xs text-slate-500`}>
          Esnaflar yükleniyor…
        </div>
      ) : filtrelenmis.length === 0 ? (
        <div className={`${ADMIN_KART} space-y-1 text-center text-xs text-slate-500`}>
          <p className="font-semibold text-lacivert">Eşleşen işletme bulunamadı.</p>
          <p>Yeni Esnaf butonundan ilk kaydı ekleyebilirsiniz.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtrelenmis.map((e) => {
            const gorseller = Array.isArray(e.menu_gorselleri) ? e.menu_gorselleri : [];
            const isleniyor = durumDegisenId === e.id;
            return (
              <div key={e.id} className={`${ADMIN_KART} space-y-2`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-lacivert">{e.ad}</p>
                    <p className="text-[11px] text-slate-500">
                      {bolgeAdi(e.bolge_id)} · {katAdi(e.kategori_id)}
                    </p>
                    {e.telefon && (
                      <p className="text-[11px] font-medium text-slate-600">{e.telefon}</p>
                    )}
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      e.aktif ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {e.aktif ? "Aktif" : "Pasif"}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold text-slate-600">
                  {e.gel_al_aktif && <span className="rounded-full bg-gumus px-2 py-0.5">Gel-Al</span>}
                  {e.paket_aktif && <span className="rounded-full bg-gumus px-2 py-0.5">Paket</span>}
                  {e.kapida_nakit && <span className="rounded-full bg-gumus px-2 py-0.5">Nakit</span>}
                  {e.kapida_kart && <span className="rounded-full bg-gumus px-2 py-0.5">Kart</span>}
                  {e.yemek_karti && <span className="rounded-full bg-gumus px-2 py-0.5">Yemek Kartı</span>}
                  {gorseller.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setLightbox({ url: gorseller[0], urls: gorseller, alt: `${e.ad} menü` })}
                      className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-lacivert"
                    >
                      <ImageIcon size={11} /> Menü ({gorseller.length})
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2 pt-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => duzenleAc(e)}
                    className="inline-flex items-center gap-1 rounded-lg bg-lacivert px-2.5 py-1 font-semibold text-white transition hover:opacity-90"
                  >
                    <Pencil size={12} /> Düzenle
                  </button>
                  <button
                    type="button"
                    disabled={isleniyor}
                    onClick={() => void aktifDegistir(e)}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold transition disabled:opacity-50 ${
                      e.aktif
                        ? "bg-gumus text-lacivert hover:bg-gumus-koyu"
                        : "bg-emerald-600 text-white hover:bg-emerald-700"
                    }`}
                  >
                    {isleniyor && <Loader2 size={12} className="animate-spin" />}
                    {e.aktif ? "Pasif Yap" : "Aktif Yap"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <LightboxModal
        url={lightbox?.url ?? null}
        urls={lightbox?.urls}
        alt={lightbox?.alt}
        onKapat={() => setLightbox(null)}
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
