"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { telefonMaskele } from "@/lib/formYardimci";
import { useScrollLock } from "@/lib/scrollLock";
import KarakterSayaci from "@/components/KarakterSayaci";
import { IHBAR_TURU_BILGI, type Ihbar, type IhbarTuru } from "@/lib/types";

const girdi =
  "w-full rounded-lg border border-gumus-koyu bg-white px-3 py-2 text-sm text-lacivert outline-none focus:border-vurgu";

export default function IhbarDuzenleModal({
  ihbar,
  onKapat,
  onKaydedildi,
}: {
  ihbar: Ihbar | null;
  onKapat: () => void;
  onKaydedildi: () => void;
}) {
  useScrollLock(Boolean(ihbar));
  const router = useRouter();

  const [form, setForm] = useState({
    tur: "genel" as IhbarTuru,
    baslik: "",
    sokak_adi: "",
    aciklama: "",
    gonderen_ad: "",
    gonderen_iletisim: "",
    telefon_paylas: false,
  });
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [hata, setHata] = useState("");
  const backdropMouseDownRef = useRef(false);

  useEffect(() => {
    if (!ihbar) return;
    setHata("");
    const hamAciklama = ihbar.aciklama ?? "";
    const satirIdx = hamAciklama.indexOf("\n");
    const ilkSatir = satirIdx !== -1 ? hamAciklama.slice(0, satirIdx).trim() : "";
    const baslikVar = satirIdx !== -1 && ilkSatir.length > 0 && ilkSatir.length <= 70;
    setForm({
      tur: (ihbar.tur ?? "genel") as IhbarTuru,
      baslik: baslikVar ? ilkSatir : "",
      sokak_adi: ihbar.sokak_adi ?? "",
      aciklama: baslikVar ? hamAciklama.slice(satirIdx + 1) : hamAciklama,
      gonderen_ad: ihbar.gonderen_ad ?? "",
      gonderen_iletisim: ihbar.gonderen_iletisim ? telefonMaskele(ihbar.gonderen_iletisim) : "",
      telefon_paylas: Boolean(ihbar.telefon_paylas),
    });
  }, [ihbar]);

  if (!ihbar) return null;

  const duzenlemeKaydet = async (onayla: boolean) => {
    setKaydediliyor(true);
    setHata("");
    const tamAciklama = form.baslik.trim()
      ? `${form.baslik.trim()}\n${form.aciklama.trim()}`
      : form.aciklama.trim();
    const guncelle: Record<string, unknown> = {
      tur: form.tur,
      sokak_adi: form.sokak_adi.trim(),
      aciklama: tamAciklama,
      gonderen_ad: form.gonderen_ad.trim() || null,
      gonderen_iletisim: form.gonderen_iletisim.trim() || null,
      telefon_paylas: form.telefon_paylas,
    };
    if (onayla) {
      guncelle.durum = "onaylandi";
    }
    const { error } = await createClient().from("ihbarlar").update(guncelle).eq("id", ihbar.id);
    setKaydediliyor(false);
    if (error) {
      setHata(error.message);
      return;
    }
    onKapat();
    onKaydedildi();
    router.refresh();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-3 sm:items-center"
      onMouseDown={(e) => {
        backdropMouseDownRef.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (backdropMouseDownRef.current && e.target === e.currentTarget && !kaydediliyor) {
          onKapat();
        }
        backdropMouseDownRef.current = false;
      }}
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-2xl bg-white p-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="min-w-0 text-base font-bold text-lacivert">İhbarı Düzenle</h3>
          <button
            type="button"
            disabled={kaydediliyor}
            onClick={onKapat}
            className="shrink-0 rounded-full bg-gumus p-1.5 text-lacivert"
            aria-label="Kapat"
          >
            <X size={16} />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Kategori / Tür</label>
            <select
              className={girdi}
              value={form.tur}
              onChange={(e) => setForm({ ...form, tur: e.target.value as IhbarTuru })}
            >
              {Object.entries(IHBAR_TURU_BILGI).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.etiket}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Başlık</label>
            <input
              className={`${girdi} font-semibold text-[#1B4332] placeholder:font-normal`}
              maxLength={70}
              placeholder="İlan / bildirim başlığı"
              value={form.baslik}
              onChange={(e) => setForm({ ...form, baslik: e.target.value })}
            />
            <KarakterSayaci uzunluk={form.baslik.length} sinir={70} />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Açıklama</label>
            <textarea
              className={girdi}
              rows={4}
              maxLength={400}
              required
              value={form.aciklama}
              onChange={(e) => setForm({ ...form, aciklama: e.target.value })}
            />
            <KarakterSayaci uzunluk={form.aciklama.length} sinir={400} />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Sokak / Konum adı</label>
            <input
              className={girdi}
              maxLength={70}
              required
              value={form.sokak_adi}
              onChange={(e) => setForm({ ...form, sokak_adi: e.target.value })}
            />
            <KarakterSayaci uzunluk={form.sokak_adi.length} sinir={70} />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Adınız / Bildiren Kişi (opsiyonel)</label>
            <input
              className={girdi}
              maxLength={40}
              placeholder="Adınız (opsiyonel)"
              value={form.gonderen_ad}
              onChange={(e) => setForm({ ...form, gonderen_ad: e.target.value })}
            />
            <KarakterSayaci uzunluk={form.gonderen_ad.length} sinir={40} />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">İletişim Telefonu</label>
            <input
              className={girdi}
              type="tel"
              inputMode="numeric"
              maxLength={14}
              placeholder="Telefon (05XX XXX XX XX)"
              value={form.gonderen_iletisim}
              onChange={(e) => setForm({ ...form, gonderen_iletisim: telefonMaskele(e.target.value) })}
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-lacivert">
            <input
              type="checkbox"
              className="h-4 w-4 accent-vurgu"
              checked={form.telefon_paylas}
              onChange={(e) => setForm({ ...form, telefon_paylas: e.target.checked })}
            />
            İlanda telefon görünsün mü?
          </label>

          {hata && <p className="text-xs font-semibold text-acil">{hata}</p>}

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              disabled={kaydediliyor || !form.sokak_adi.trim() || !form.aciklama.trim()}
              onClick={() => duzenlemeKaydet(false)}
              className="min-w-0 flex-1 whitespace-nowrap rounded-lg bg-lacivert px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
            >
              {kaydediliyor ? "Kaydediliyor…" : "Değişiklikleri Kaydet"}
            </button>
            <button
              type="button"
              disabled={kaydediliyor || !form.sokak_adi.trim() || !form.aciklama.trim()}
              onClick={() => duzenlemeKaydet(true)}
              className="min-w-0 flex-1 whitespace-nowrap rounded-lg bg-green-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
            >
              {kaydediliyor ? "Kaydediliyor…" : "Kaydet ve Onayla"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
