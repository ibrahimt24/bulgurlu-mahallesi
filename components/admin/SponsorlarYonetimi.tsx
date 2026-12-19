"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { gorselSikistir } from "@/lib/gorselSikistir";
import { storageGorselSil } from "@/lib/storageSil";
import { gorselYukle, useListe } from "@/hooks/useAdminListe";
import { bugunIstanbul, type Sponsor } from "@/lib/types";
import { ADMIN_BTN, ADMIN_GIRDI, ADMIN_KART } from "./types";

export default function SponsorlarYonetimi() {
  const [liste, yenile] = useListe<Sponsor>("sponsor_tanitimlar", "sira_no", true);
  const bugun = bugunIstanbul();
  const aktifSayi = liste.filter((s) => s.aktif_mi && s.bitis_tarihi >= bugun).length;
  const [f, setF] = useState({ firma_adi: "", kisa_etiket: "", whatsapp_no: "", instagram_url: "", bitis_tarihi: "", sira_no: 1 });
  const [dosya, setDosya] = useState<File | null>(null);
  const [mesaj, setMesaj] = useState("");

  const ekle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dosya) return setMesaj("Afiş görseli zorunlu.");
    if (aktifSayi >= 5 && f.bitis_tarihi >= bugun) return setMesaj("Aynı anda en fazla 5 adet aktif firma tanıtım kartı yayında olabilir.");
    try {
      const gorsel_url = await gorselYukle("sponsor-gorselleri", await gorselSikistir(dosya, 1080, 0.82));
      const { error } = await createClient().from("sponsor_tanitimlar").insert({ ...f, kisa_etiket: f.kisa_etiket || null, gorsel_url });
      if (error) throw error;
      setMesaj("Eklendi.");
      setF({ firma_adi: "", kisa_etiket: "", whatsapp_no: "", instagram_url: "", bitis_tarihi: "", sira_no: 1 });
      setDosya(null);
      yenile();
    } catch (err: any) { setMesaj(err.message ?? "Hata"); }
  };
  const degistir = async (id: string, aktif_mi: boolean) => {
    const { error } = await createClient().from("sponsor_tanitimlar").update({ aktif_mi }).eq("id", id);
    setMesaj(error ? error.message : "");
    yenile();
  };
  const sil = async (id: string) => {
    if (confirm("Silinsin mi?")) {
      const kayit = liste.find((x) => x.id === id);
      await createClient().from("sponsor_tanitimlar").delete().eq("id", id);
      await storageGorselSil("sponsor-gorselleri", kayit?.gorsel_url);
      yenile();
    }
  };

  return (
    <>
      <p className="text-sm font-semibold text-lacivert">Aktif sponsor: <span className={aktifSayi >= 5 ? "text-acil" : "text-vurgu"}>{aktifSayi} / 5</span></p>
      <form onSubmit={ekle} className={`${ADMIN_KART} space-y-2`}>
        <h2 className="font-bold text-lacivert">Sponsor Kartı Ekle</h2>
        <input className={ADMIN_GIRDI} placeholder="Firma adı *" required value={f.firma_adi} onChange={(e) => setF({ ...f, firma_adi: e.target.value })} />
        <input className={ADMIN_GIRDI} placeholder="Kısa etiket (Açılışa Özel %20 İndirim)" value={f.kisa_etiket} onChange={(e) => setF({ ...f, kisa_etiket: e.target.value })} />
        <input className={ADMIN_GIRDI} placeholder="WhatsApp * (905XXXXXXXXX)" required value={f.whatsapp_no} onChange={(e) => setF({ ...f, whatsapp_no: e.target.value })} />
        <input className={ADMIN_GIRDI} placeholder="Instagram URL *" required value={f.instagram_url} onChange={(e) => setF({ ...f, instagram_url: e.target.value })} />
        <label className="block text-xs text-slate-500">Bitiş tarihi *<input type="date" required className={ADMIN_GIRDI} value={f.bitis_tarihi} onChange={(e) => setF({ ...f, bitis_tarihi: e.target.value })} /></label>
        <input type="number" className={ADMIN_GIRDI} placeholder="Sıra no" value={f.sira_no} onChange={(e) => setF({ ...f, sira_no: Number(e.target.value) })} />
        <input type="file" accept="image/jpeg,image/png" className="text-sm" onChange={(e) => setDosya(e.target.files?.[0] ?? null)} />
        <button className={ADMIN_BTN}>Ekle</button>
        {mesaj && <p className="text-sm text-acil">{mesaj}</p>}
      </form>
      {liste.map((s) => (
        <div key={s.id} className={`${ADMIN_KART} flex items-center justify-between`}>
          <div>
            <p className="font-semibold text-lacivert">{s.firma_adi}</p>
            <p className="text-xs text-slate-500">Bitiş: {s.bitis_tarihi} · Tık: {s.tiklanma_sayisi} · {s.aktif_mi ? "Aktif" : "Pasif"}</p>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <button onClick={() => degistir(s.id, !s.aktif_mi)} className="rounded bg-gumus px-2 py-1">{s.aktif_mi ? "Pasifleştir" : "Aktifleştir"}</button>
            <button onClick={() => sil(s.id)} className="text-acil"><Trash2 size={16} /></button>
          </div>
        </div>
      ))}
    </>
  );
}
