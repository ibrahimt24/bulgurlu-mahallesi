"use client";

import { useRef, useState } from "react";
import { Loader2, Pencil, Plus, Tag, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  ESNAF_IKON_HAVUZU,
  ESNAF_RENK_PALETI,
  EsnafKategoriIkon,
  esnafKategoriSlugUret,
} from "@/lib/esnafKategorileriIkon";
import FormOnayModal from "@/components/FormOnayModal";
import { ADMIN_BTN, ADMIN_GIRDI, ADMIN_KART } from "../types";
import type { EsnafKategoriKayit } from "./tipler";

interface KategoriFormState {
  ad: string;
  slug: string;
  slugElleDuzenlendi: boolean;
  ikon: string;
  renk: string;
  sira: string;
  gel_al_destegi: boolean;
  paket_servis_destegi: boolean;
  nakit_destegi: boolean;
  kredi_karti_destegi: boolean;
  banka_karti_destegi: boolean;
  yemek_karti_destegi: boolean;
  aktif: boolean;
}

const BOS_FORM = (): KategoriFormState => ({
  ad: "",
  slug: "",
  slugElleDuzenlendi: false,
  ikon: "Store",
  renk: "#0F766E",
  sira: "100",
  gel_al_destegi: true,
  paket_servis_destegi: true,
  nakit_destegi: true,
  kredi_karti_destegi: true,
  banka_karti_destegi: true,
  yemek_karti_destegi: false,
  aktif: true,
});

export default function KategorilerAltSekmesi({
  kategoriler,
  yukleniyor,
  onYenile,
}: {
  kategoriler: EsnafKategoriKayit[];
  yukleniyor: boolean;
  onYenile: () => Promise<void> | void;
}) {
  const [formAcik, setFormAcik] = useState(false);
  const [duzenleId, setDuzenleId] = useState<string | null>(null);
  const [f, setF] = useState<KategoriFormState>(BOS_FORM());
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [durumDegisenId, setDurumDegisenId] = useState<string | null>(null);
  const [hata, setHata] = useState("");
  const [onayModal, setOnayModal] = useState<{ baslik: string; aciklama: string } | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const formSifirla = () => {
    setFormAcik(false);
    setDuzenleId(null);
    setF(BOS_FORM());
    setHata("");
  };

  const yeniAc = () => {
    setDuzenleId(null);
    setF(BOS_FORM());
    setHata("");
    setFormAcik(true);
    requestAnimationFrame(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const duzenleAc = (k: EsnafKategoriKayit) => {
    setDuzenleId(k.id);
    setHata("");
    setF({
      ad: k.ad,
      slug: k.slug,
      slugElleDuzenlendi: true,
      ikon: k.ikon || "Store",
      renk: k.renk || "#0F766E",
      sira: String(k.sira ?? 100),
      gel_al_destegi: k.gel_al_destegi ?? true,
      paket_servis_destegi: k.paket_servis_destegi ?? true,
      nakit_destegi: k.nakit_destegi ?? true,
      kredi_karti_destegi: k.kredi_karti_destegi ?? true,
      banka_karti_destegi: k.banka_karti_destegi ?? true,
      yemek_karti_destegi: k.yemek_karti_destegi ?? false,
      aktif: Boolean(k.aktif),
    });
    setFormAcik(true);
    requestAnimationFrame(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const kaydet = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setHata("");
    const temizAd = f.ad.trim();
    const temizSlug = esnafKategoriSlugUret(f.slug.trim() || temizAd);
    if (!temizAd || !temizSlug) {
      setHata("Kategori adı ve slug zorunludur.");
      return;
    }
    const siraNum = Number(f.sira);
    if (!Number.isFinite(siraNum)) {
      setHata("Sıra geçerli bir sayı olmalıdır.");
      return;
    }

    setKaydediliyor(true);
    try {
      const payload = {
        ad: temizAd,
        slug: temizSlug,
        ikon: f.ikon || "Store",
        renk: f.renk || "#0F766E",
        sira: Math.round(siraNum),
        gel_al_destegi: f.gel_al_destegi,
        paket_servis_destegi: f.paket_servis_destegi,
        nakit_destegi: f.nakit_destegi,
        kredi_karti_destegi: f.kredi_karti_destegi,
        banka_karti_destegi: f.banka_karti_destegi,
        yemek_karti_destegi: f.yemek_karti_destegi,
        aktif: f.aktif,
      };
      const db = createClient();
      const { error } = duzenleId
        ? await db.from("esnaf_kategorileri").update(payload).eq("id", duzenleId)
        : await db.from("esnaf_kategorileri").insert(payload);

      if (error) {
        setHata(`Kategori kaydedilemedi: ${error.message}`);
        return;
      }

      const yeniMi = !duzenleId;
      formSifirla();
      await onYenile();
      setOnayModal({
        baslik: yeniMi ? "Kategori Eklendi" : "Kategori Güncellendi",
        aciklama: yeniMi
          ? "Yeni kategori başarıyla eklendi ve işletme formlarında kullanılabilir."
          : "Kategori ayarları güncellendi.",
      });
    } catch {
      setHata("Beklenmeyen bir hata oluştu.");
    } finally {
      setKaydediliyor(false);
    }
  };

  const aktifDegistir = async (k: EsnafKategoriKayit) => {
    setDurumDegisenId(k.id);
    setHata("");
    try {
      const { error } = await createClient()
        .from("esnaf_kategorileri")
        .update({ aktif: !k.aktif })
        .eq("id", k.id);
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
      <div className={`${ADMIN_KART} flex items-center justify-between gap-2`}>
        <h3 className="flex items-center gap-1.5 text-sm font-bold text-lacivert">
          <Tag size={15} className="text-vurgu" />
          Kategoriler ({kategoriler.length})
        </h3>
        <button
          type="button"
          onClick={yeniAc}
          className={`${ADMIN_BTN} inline-flex items-center gap-1 py-1.5 text-xs`}
        >
          <Plus size={14} /> Yeni Kategori
        </button>
      </div>

      {formAcik && (
        <form ref={formRef} onSubmit={kaydet} className={`${ADMIN_KART} scroll-mt-4 space-y-3`}>
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-lacivert">
              {duzenleId ? "Kategori Düzenle" : "Yeni Kategori Ekle"}
            </h4>
            <button
              type="button"
              onClick={formSifirla}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-lacivert"
            >
              <X size={14} /> Kapat
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <input
              className={ADMIN_GIRDI}
              placeholder="Kategori Adı *"
              required
              value={f.ad}
              onChange={(e) => {
                const yeniAd = e.target.value;
                setF((prev) => ({
                  ...prev,
                  ad: yeniAd,
                  slug: prev.slugElleDuzenlendi ? prev.slug : esnafKategoriSlugUret(yeniAd),
                }));
              }}
            />
            <input
              className={ADMIN_GIRDI}
              placeholder="Slug (ör. kuru-temizleme)"
              required
              value={f.slug}
              onChange={(e) =>
                setF((prev) => ({
                  ...prev,
                  slug: e.target.value,
                  slugElleDuzenlendi: true,
                }))
              }
            />
            <input
              type="number"
              className={ADMIN_GIRDI}
              placeholder="Sıra"
              value={f.sira}
              onChange={(e) => setF((prev) => ({ ...prev, sira: e.target.value }))}
            />
          </div>

          {/* Önizleme + Renk Paleti */}
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200/80 bg-gumus/50 p-3">
            <div className="flex flex-col items-center gap-1">
              <span
                style={{ backgroundColor: f.renk }}
                className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-white text-white shadow-md"
              >
                <EsnafKategoriIkon ikon={f.ikon} size={20} />
              </span>
              <span className="text-[10px] font-semibold text-slate-500">Pin Önizleme</span>
            </div>
            <div className="min-w-0 flex-1 space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-600">
                Harita Rengi
              </p>
              <div className="flex flex-wrap gap-1.5">
                {ESNAF_RENK_PALETI.map((r) => {
                  const secili = f.renk.toLowerCase() === r.hex.toLowerCase();
                  return (
                    <button
                      key={r.hex}
                      type="button"
                      title={r.ad}
                      aria-label={r.ad}
                      onClick={() => setF((prev) => ({ ...prev, renk: r.hex }))}
                      style={{ backgroundColor: r.hex }}
                      className={`h-7 w-7 rounded-full border-2 transition ${
                        secili ? "scale-110 border-lacivert ring-2 ring-lacivert/25" : "border-white shadow-sm hover:scale-105"
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* İkon Seçici Izgara */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wide text-slate-600">
              İkon Seçimi
            </p>
            <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10">
              {ESNAF_IKON_HAVUZU.map(({ ad, etiket, Bilesen }) => {
                const secili = f.ikon === ad;
                return (
                  <button
                    key={ad}
                    type="button"
                    title={etiket}
                    aria-label={etiket}
                    onClick={() => setF((prev) => ({ ...prev, ikon: ad }))}
                    className={`flex h-9 items-center justify-center rounded-xl border transition ${
                      secili
                        ? "border-vurgu bg-orange-50 text-vurgu ring-1 ring-vurgu/30"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <Bilesen size={16} />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Hizmet & Ödeme Seçenekleri */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wide text-slate-600">
              Hizmet ve Ödeme Desteği
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs font-semibold text-lacivert sm:grid-cols-3">
              {([
                ["gel_al_destegi", "Gel-Al"],
                ["paket_servis_destegi", "Paket Servis"],
                ["nakit_destegi", "Nakit"],
                ["kredi_karti_destegi", "Kredi Kartı"],
                ["banka_karti_destegi", "Banka Kartı"],
                ["yemek_karti_destegi", "Yemek Kartı"],
              ] as const).map(([alan, etiket]) => (
                <label
                  key={alan}
                  className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-gumus/50 px-2.5 py-2"
                >
                  <input
                    type="checkbox"
                    checked={f[alan]}
                    onChange={(e) => setF((prev) => ({ ...prev, [alan]: e.target.checked }))}
                    className="h-4 w-4 accent-vurgu"
                  />
                  {etiket}
                </label>
              ))}
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-lacivert">
            <input
              type="checkbox"
              checked={f.aktif}
              onChange={(e) => setF((prev) => ({ ...prev, aktif: e.target.checked }))}
              className="h-4 w-4 accent-emerald-600"
            />
            Aktif (esnaf formlarında görünsün)
          </label>

          {hata && <p className="text-xs font-semibold text-red-600">{hata}</p>}

          <button type="submit" disabled={kaydediliyor} className={`${ADMIN_BTN} w-full`}>
            {kaydediliyor ? "Kaydediliyor…" : duzenleId ? "Değişiklikleri Kaydet" : "Kategoriyi Kaydet"}
          </button>
        </form>
      )}

      {!formAcik && hata && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
          {hata}
        </div>
      )}

      {yukleniyor ? (
        <div className={`${ADMIN_KART} text-center text-xs text-slate-500`}>
          Kategoriler yükleniyor…
        </div>
      ) : kategoriler.length === 0 ? (
        <div className={`${ADMIN_KART} text-center text-xs text-slate-500`}>
          Henüz kategori bulunamadı.
        </div>
      ) : (
        <div className="space-y-2">
          {kategoriler.map((k) => {
            const isleniyor = durumDegisenId === k.id;
            const ozet: string[] = [];
            if (k.gel_al_destegi !== false) ozet.push("Gel-Al");
            if (k.paket_servis_destegi !== false) ozet.push("Paket Servis");
            if (k.nakit_destegi !== false) ozet.push("Nakit");
            if (k.kredi_karti_destegi !== false) ozet.push("Kredi Kartı");
            if (k.banka_karti_destegi !== false) ozet.push("Banka Kartı");
            if (k.yemek_karti_destegi === true) ozet.push("Yemek Kartı");

            return (
              <div key={k.id} className={`${ADMIN_KART} space-y-2`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      style={{ backgroundColor: k.renk || "#0F766E" }}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-white text-white shadow-sm"
                    >
                      <EsnafKategoriIkon ikon={k.ikon} size={16} />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-lacivert">{k.ad}</p>
                      <p className="truncate text-[11px] text-slate-500">
                        {k.slug} · Sıra: {k.sira}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      k.aktif ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {k.aktif ? "Aktif" : "Pasif"}
                  </span>
                </div>

                {ozet.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold text-slate-600">
                    {ozet.map((t) => (
                      <span key={t} className="rounded-full bg-gumus px-2 py-0.5">
                        {t}
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => duzenleAc(k)}
                    className="inline-flex items-center gap-1 rounded-lg bg-lacivert px-2.5 py-1 font-semibold text-white transition hover:opacity-90"
                  >
                    <Pencil size={12} /> Düzenle
                  </button>
                  <button
                    type="button"
                    disabled={isleniyor}
                    onClick={() => void aktifDegistir(k)}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold transition disabled:opacity-50 ${
                      k.aktif
                        ? "bg-gumus text-lacivert hover:bg-gumus-koyu"
                        : "bg-emerald-600 text-white hover:bg-emerald-700"
                    }`}
                  >
                    {isleniyor && <Loader2 size={12} className="animate-spin" />}
                    {k.aktif ? "Pasif Yap" : "Aktif Yap"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <FormOnayModal
        acik={Boolean(onayModal)}
        baslik={onayModal?.baslik ?? "Bilgi"}
        aciklama={onayModal?.aciklama ?? ""}
        onKapat={() => setOnayModal(null)}
      />
    </div>
  );
}
