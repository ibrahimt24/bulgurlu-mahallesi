"use client";

import { useRef, useState } from "react";
import { HeartHandshake, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import FormOnayModal from "@/components/FormOnayModal";
import { ADMIN_BTN, ADMIN_GIRDI, ADMIN_KART } from "../types";
import type { HayvanDestegiOzet } from "./tipler";

interface OzetFormState {
  ay_etiket: string;
  destekci_sayisi: string;
  ayrilan_tutar: string;
  tutarElleDuzenlendi: boolean;
  aciklama: string;
  kanit_gorsel_url: string;
  yayinda: boolean;
}

const BOS_FORM = (): OzetFormState => ({
  ay_etiket: "",
  destekci_sayisi: "",
  ayrilan_tutar: "",
  tutarElleDuzenlendi: false,
  aciklama: "",
  kanit_gorsel_url: "",
  yayinda: false,
});

export default function HayvanDestegiAltSekmesi({
  ozetler,
  yukleniyor,
  onYenile,
}: {
  ozetler: HayvanDestegiOzet[];
  yukleniyor: boolean;
  onYenile: () => Promise<void> | void;
}) {
  const [formAcik, setFormAcik] = useState(false);
  const [duzenleId, setDuzenleId] = useState<string | null>(null);
  const [f, setF] = useState<OzetFormState>(BOS_FORM());
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [islemId, setIslemId] = useState<string | null>(null);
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

  const duzenleAc = (o: HayvanDestegiOzet) => {
    setDuzenleId(o.id);
    setHata("");
    setF({
      ay_etiket: o.ay_etiket,
      destekci_sayisi: String(o.destekci_sayisi ?? 0),
      ayrilan_tutar: String(o.ayrilan_tutar ?? 0),
      tutarElleDuzenlendi: true,
      aciklama: o.aciklama ?? "",
      kanit_gorsel_url: o.kanit_gorsel_url ?? "",
      yayinda: Boolean(o.yayinda),
    });
    setFormAcik(true);
    requestAnimationFrame(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const kaydet = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setHata("");
    const ay = f.ay_etiket.trim();
    const destekci = Number(f.destekci_sayisi || 0);
    const tutar = Number((f.ayrilan_tutar || "0").replace(",", "."));
    if (!ay) {
      setHata("Ay etiketi zorunludur (ör. Aralık 2026).");
      return;
    }
    if (!Number.isFinite(destekci) || destekci < 0 || !Number.isFinite(tutar) || tutar < 0) {
      setHata("Destekçi sayısı ve ayrılan tutar geçerli sayılar olmalıdır.");
      return;
    }

    setKaydediliyor(true);
    try {
      const payload = {
        ay_etiket: ay,
        destekci_sayisi: Math.round(destekci),
        ayrilan_tutar: Number(tutar.toFixed(2)),
        aciklama: f.aciklama.trim() || null,
        kanit_gorsel_url: f.kanit_gorsel_url.trim() || null,
        yayinda: f.yayinda,
      };
      const db = createClient();
      const { error } = duzenleId
        ? await db.from("hayvan_destegi_ozet").update(payload).eq("id", duzenleId)
        : await db.from("hayvan_destegi_ozet").insert(payload);

      if (error) {
        setHata(`Kayıt hatası: ${error.message}`);
        return;
      }

      const yeniMi = !duzenleId;
      formSifirla();
      await onYenile();
      setOnayModal({
        baslik: yeniMi ? "Özet Eklendi" : "Özet Güncellendi",
        aciklama: yeniMi
          ? "Aylık sokak hayvanları desteği özeti kaydedildi."
          : "Aylık destek özeti güncellendi.",
      });
    } catch {
      setHata("Beklenmeyen bir hata oluştu.");
    } finally {
      setKaydediliyor(false);
    }
  };

  const yayinDegistir = async (o: HayvanDestegiOzet) => {
    setIslemId(o.id);
    setHata("");
    try {
      const { error } = await createClient()
        .from("hayvan_destegi_ozet")
        .update({ yayinda: !o.yayinda })
        .eq("id", o.id);
      if (error) {
        setHata(`Durum güncellenemedi: ${error.message}`);
        return;
      }
      await onYenile();
    } finally {
      setIslemId(null);
    }
  };

  const sil = async (o: HayvanDestegiOzet) => {
    if (!window.confirm(`"${o.ay_etiket}" kaydını silmek istiyor musunuz?`)) return;
    setIslemId(o.id);
    setHata("");
    try {
      const { error } = await createClient()
        .from("hayvan_destegi_ozet")
        .delete()
        .eq("id", o.id);
      if (error) {
        setHata(`Silinemedi: ${error.message}`);
        return;
      }
      await onYenile();
    } finally {
      setIslemId(null);
    }
  };

  return (
    <div className="space-y-3">
      <div className={`${ADMIN_KART} flex items-center justify-between gap-2`}>
        <h3 className="flex items-center gap-1.5 text-sm font-bold text-lacivert">
          <HeartHandshake size={15} className="text-vurgu" />
          Hayvan Desteği Özeti ({ozetler.length})
        </h3>
        <button
          type="button"
          onClick={yeniAc}
          className={`${ADMIN_BTN} inline-flex items-center gap-1 py-1.5 text-xs`}
        >
          <Plus size={14} /> Yeni Özet
        </button>
      </div>

      {formAcik && (
        <form ref={formRef} onSubmit={kaydet} className={`${ADMIN_KART} scroll-mt-4 space-y-2.5`}>
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-lacivert">
              {duzenleId ? "Aylık Özeti Düzenle" : "Yeni Aylık Özet Ekle"}
            </h4>
            <button
              type="button"
              onClick={formSifirla}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-lacivert"
            >
              <X size={14} /> Kapat
            </button>
          </div>

          <input
            className={ADMIN_GIRDI}
            placeholder="Ay Etiketi * (ör. Aralık 2026)"
            required
            value={f.ay_etiket}
            onChange={(e) => setF((prev) => ({ ...prev, ay_etiket: e.target.value }))}
          />

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                Mahalle Destekçisi Sayısı
              </label>
              <input
                type="number"
                min={0}
                className={ADMIN_GIRDI}
                placeholder="Ör. 10"
                value={f.destekci_sayisi}
                onChange={(e) => {
                  const val = e.target.value;
                  const sayi = Number(val);
                  setF((prev) => ({
                    ...prev,
                    destekci_sayisi: val,
                    ayrilan_tutar:
                      !prev.tutarElleDuzenlendi && Number.isFinite(sayi) && sayi >= 0
                        ? String(Math.round(sayi) * 100)
                        : prev.ayrilan_tutar,
                  }));
                }}
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                Ayrılan Tutar (₺ · Öneri: sayı × 100)
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                className={ADMIN_GIRDI}
                placeholder="Ör. 1000"
                value={f.ayrilan_tutar}
                onChange={(e) =>
                  setF((prev) => ({
                    ...prev,
                    ayrilan_tutar: e.target.value,
                    tutarElleDuzenlendi: true,
                  }))
                }
              />
            </div>
          </div>

          <textarea
            rows={2}
            className={ADMIN_GIRDI}
            placeholder="Kısa harcama notu (ör. 15 kg kedi maması ve tedavi desteği)"
            value={f.aciklama}
            onChange={(e) => setF((prev) => ({ ...prev, aciklama: e.target.value }))}
          />

          <input
            className={ADMIN_GIRDI}
            placeholder="Fiş / Kanıt Görsel URL (opsiyonel)"
            value={f.kanit_gorsel_url}
            onChange={(e) => setF((prev) => ({ ...prev, kanit_gorsel_url: e.target.value }))}
          />

          <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-lacivert">
            <input
              type="checkbox"
              checked={f.yayinda}
              onChange={(e) => setF((prev) => ({ ...prev, yayinda: e.target.checked }))}
              className="h-4 w-4 accent-emerald-600"
            />
            Yayında (kullanıcı tarafında görünür)
          </label>

          {hata && <p className="text-xs font-semibold text-red-600">{hata}</p>}

          <button type="submit" disabled={kaydediliyor} className={`${ADMIN_BTN} w-full`}>
            {kaydediliyor ? "Kaydediliyor…" : duzenleId ? "Değişiklikleri Kaydet" : "Özeti Kaydet"}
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
          Özetler yükleniyor…
        </div>
      ) : ozetler.length === 0 ? (
        <div className={`${ADMIN_KART} text-center text-xs text-slate-500`}>
          Henüz aylık özet kaydı yok.
        </div>
      ) : (
        <div className="space-y-2">
          {ozetler.map((o) => {
            const isleniyor = islemId === o.id;
            return (
              <div key={o.id} className={`${ADMIN_KART} space-y-2`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-lacivert">{o.ay_etiket}</p>
                    <p className="text-[11px] font-medium text-slate-600">
                      {o.destekci_sayisi} destekçi · {Number(o.ayrilan_tutar).toLocaleString("tr-TR")} ₺
                    </p>
                    {o.aciklama && (
                      <p className="mt-0.5 text-[11px] text-slate-500">{o.aciklama}</p>
                    )}
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      o.yayinda ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {o.yayinda ? "Yayında" : "Gizli"}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => duzenleAc(o)}
                    className="inline-flex items-center gap-1 rounded-lg bg-lacivert px-2.5 py-1 font-semibold text-white transition hover:opacity-90"
                  >
                    <Pencil size={12} /> Düzenle
                  </button>
                  <button
                    type="button"
                    disabled={isleniyor}
                    onClick={() => void yayinDegistir(o)}
                    className="inline-flex items-center gap-1 rounded-lg bg-gumus px-2.5 py-1 font-semibold text-lacivert transition hover:bg-gumus-koyu disabled:opacity-50"
                  >
                    {isleniyor && <Loader2 size={12} className="animate-spin" />}
                    {o.yayinda ? "Gizle" : "Yayına Al"}
                  </button>
                  <button
                    type="button"
                    disabled={isleniyor}
                    onClick={() => void sil(o)}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
                  >
                    <Trash2 size={12} /> Sil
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
