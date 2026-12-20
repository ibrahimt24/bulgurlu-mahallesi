"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { telefonMaskele } from "@/lib/formYardimci";
import { gorselSikistir } from "@/lib/gorselSikistir";
import { storageGorselSil } from "@/lib/storageSil";
import { gorselYukle, useListe } from "@/hooks/useAdminListe";
import { ESNAF_ETIKET, type Esnaf } from "@/lib/types";
import { ADMIN_BTN, ADMIN_GIRDI, ADMIN_KART } from "./types";

export default function EsnafYonetimi() {
  const [liste, yenile] = useListe<Esnaf>("esnaf_rehberi", "sira_no", true);
  const bosForm = {
    isletme_adi: "", kategori: "cilingir", telefon: "", whatsapp_no: "", adres: "", harita_url: "", instagram_url: "", aciklama: "", sira_no: 99,
    sponsorlu: false, sponsor_bitis: "", siparis_url: "", kampanya_metni: "", gorsel_url: "",
  };
  const [f, setF] = useState(bosForm);
  const [duzenleId, setDuzenleId] = useState<string | null>(null);
  const [dosya, setDosya] = useState<File | null>(null);
  const [mesaj, setMesaj] = useState("");
  const [mesgul, setMesgul] = useState(false);

  const kaydet = async (e: React.FormEvent) => {
    e.preventDefault();
    setMesgul(true);
    setMesaj("");
    try {
      const yuklenenUrl = dosya ? await gorselYukle("sponsor-gorselleri", await gorselSikistir(dosya, 1080, 0.82)) : (f.gorsel_url.trim() || null);
      const veri = {
        isletme_adi: f.isletme_adi,
        kategori: f.kategori,
        telefon: f.telefon,
        whatsapp_no: f.whatsapp_no.trim() || null,
        adres: f.adres.trim() || null,
        harita_url: f.harita_url.trim() || null,
        instagram_url: f.instagram_url.trim() || null,
        aciklama: f.aciklama.trim() || null,
        sira_no: Number(f.sira_no) || 99,
        sponsorlu: f.sponsorlu,
        sponsor_bitis: f.sponsor_bitis || null,
        siparis_url: f.siparis_url.trim() || null,
        kampanya_metni: f.kampanya_metni.trim() || null,
        gorsel_url: yuklenenUrl,
      };
      const { error } = duzenleId
        ? await createClient().from("esnaf_rehberi").update(veri).eq("id", duzenleId)
        : await createClient().from("esnaf_rehberi").insert(veri);
      if (error) throw error;
      setMesaj(duzenleId ? "Güncellendi." : "Eklendi.");
      setF(bosForm);
      setDuzenleId(null);
      setDosya(null);
      yenile();
    } catch (err: any) {
      setMesaj(err?.message ?? "Hata oluştu.");
    }
    setMesgul(false);
  };

  const duzenle = (x: Esnaf) => {
    setDuzenleId(x.id);
    setF({
      isletme_adi: x.isletme_adi,
      kategori: x.kategori,
      telefon: x.telefon,
      whatsapp_no: x.whatsapp_no ?? "",
      adres: x.adres ?? "",
      harita_url: x.harita_url ?? "",
      instagram_url: x.instagram_url ?? "",
      aciklama: x.aciklama ?? "",
      sira_no: x.sira_no,
      sponsorlu: Boolean(x.sponsorlu),
      sponsor_bitis: x.sponsor_bitis ?? "",
      siparis_url: x.siparis_url ?? "",
      kampanya_metni: x.kampanya_metni ?? "",
      gorsel_url: x.gorsel_url ?? "",
    });
    setDosya(null);
    setMesaj("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const degistir = async (id: string, aktif_mi: boolean) => { await createClient().from("esnaf_rehberi").update({ aktif_mi }).eq("id", id); yenile(); };
  const sil = async (id: string) => {
    if (confirm("Silinsin mi?")) {
      const kayit = liste.find((x) => x.id === id);
      await createClient().from("esnaf_rehberi").delete().eq("id", id);
      await storageGorselSil("sponsor-gorselleri", kayit?.gorsel_url);
      yenile();
    }
  };

  return (
    <>
      <form onSubmit={kaydet} className={`${ADMIN_KART} space-y-2.5`}>
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-lacivert">{duzenleId ? "İşletme Düzenle" : "Esnaf / Hizmet Ekle"}</h2>
          {duzenleId && (
            <button type="button" onClick={() => { setDuzenleId(null); setF(bosForm); setDosya(null); }} className="text-xs font-semibold text-slate-500 underline">
              Vazgeç
            </button>
          )}
        </div>
        <input className={ADMIN_GIRDI} placeholder="İşletme adı *" required value={f.isletme_adi} onChange={(e) => setF({ ...f, isletme_adi: e.target.value })} />
        <select className={ADMIN_GIRDI} value={f.kategori} onChange={(e) => setF({ ...f, kategori: e.target.value })}>{Object.entries(ESNAF_ETIKET).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <input
          type="tel"
          inputMode="numeric"
          maxLength={14}
          className={ADMIN_GIRDI}
          placeholder="Telefon (05XX XXX XX XX) *"
          required
          value={f.telefon}
          onChange={(e) => setF({ ...f, telefon: telefonMaskele(e.target.value) })}
        />
        <input className={ADMIN_GIRDI} placeholder="WhatsApp (905XXXXXXXXX)" value={f.whatsapp_no} onChange={(e) => setF({ ...f, whatsapp_no: e.target.value })} />
        <input className={ADMIN_GIRDI} placeholder="Adres" value={f.adres} onChange={(e) => setF({ ...f, adres: e.target.value })} />
        <input className={ADMIN_GIRDI} placeholder="Harita Linki (opsiyonel, Google Maps URL)" value={f.harita_url} onChange={(e) => setF({ ...f, harita_url: e.target.value })} />
        <input className={ADMIN_GIRDI} placeholder="Instagram (kullanıcı adı veya link, opsiyonel)" value={f.instagram_url} onChange={(e) => setF({ ...f, instagram_url: e.target.value })} />
        <input className={ADMIN_GIRDI} placeholder="Açıklama" value={f.aciklama} onChange={(e) => setF({ ...f, aciklama: e.target.value })} />
        <input type="number" className={ADMIN_GIRDI} placeholder="Sıra no" value={f.sira_no} onChange={(e) => setF({ ...f, sira_no: Number(e.target.value) })} />

        {/* Sponsorlu Vitrin Ayarları */}
        <div className="space-y-2 rounded-xl border border-orange-200 bg-orange-50/50 p-3">
          <p className="text-xs font-extrabold uppercase tracking-wide text-vurgu">Sponsorlu Vitrin Ayarları</p>
          <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-lacivert">
            <input type="checkbox" className="h-4 w-4 accent-vurgu" checked={f.sponsorlu} onChange={(e) => setF({ ...f, sponsorlu: e.target.checked })} />
            Sponsorlu Olarak Öne Çıkar
          </label>
          <label className="block text-xs text-slate-600">
            Sponsorluk Bitiş Tarihi (boşsa süresiz)
            <input type="date" className={`${ADMIN_GIRDI} mt-1`} value={f.sponsor_bitis} onChange={(e) => setF({ ...f, sponsor_bitis: e.target.value })} />
          </label>
          <input className={ADMIN_GIRDI} placeholder="Online Sipariş / Web Linki (https://...)" value={f.siparis_url} onChange={(e) => setF({ ...f, siparis_url: e.target.value })} />
          <input className={ADMIN_GIRDI} placeholder="Kampanya Metni (örn: Mahalle sakinlerine %15 indirim)" value={f.kampanya_metni} onChange={(e) => setF({ ...f, kampanya_metni: e.target.value })} />
          <input className={ADMIN_GIRDI} placeholder="Vitrin Görseli URL (veya aşağıdan dosya seç)" value={f.gorsel_url} onChange={(e) => setF({ ...f, gorsel_url: e.target.value })} />
          <input type="file" accept="image/*" className="text-xs" onChange={(e) => setDosya(e.target.files?.[0] ?? null)} />
        </div>

        <button disabled={mesgul} className={ADMIN_BTN}>{mesgul ? "Kaydediliyor…" : duzenleId ? "Değişiklikleri Kaydet" : "Ekle"}</button>
        {mesaj && <p className="text-sm text-lacivert">{mesaj}</p>}
      </form>
      {liste.map((x) => (
        <div key={x.id} className={`${ADMIN_KART} space-y-2`}>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <p className="font-semibold text-lacivert">{x.isletme_adi}</p>
                {x.sponsorlu && (
                  <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-vurgu">
                    SPONSORLU{x.sponsor_bitis ? ` · ${x.sponsor_bitis}` : ""}
                  </span>
                )}
              </div>
              <p className="flex flex-wrap items-center gap-x-1.5 text-xs text-slate-500">
                <span>{ESNAF_ETIKET[x.kategori]}</span>
                {x.telefon && <span className="shrink-0 whitespace-nowrap font-medium text-slate-700">· {x.telefon}</span>}
                <span>· #{x.sira_no}</span>
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-lacivert">
              Yönlendirme: {x.tiklanma_sayaci ?? 0} tıklanma
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <button onClick={() => duzenle(x)} className="rounded bg-lacivert px-2.5 py-1 font-semibold text-white">Düzenle</button>
            <button onClick={() => degistir(x.id, !x.aktif_mi)} className="rounded bg-gumus px-2.5 py-1 font-semibold text-lacivert">{x.aktif_mi ? "Gizle" : "Aç"}</button>
            <button onClick={() => sil(x.id)} className="ml-auto text-acil"><Trash2 size={16} /></button>
          </div>
        </div>
      ))}
    </>
  );
}
