"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { telefonMaskele } from "@/lib/formYardimci";
import { useListe } from "@/hooks/useAdminListe";
import { BULGURLU_MERKEZ, HARITA_KATEGORI, type HaritaNoktasi } from "@/lib/types";
import { ADMIN_BTN, ADMIN_GIRDI, ADMIN_KART } from "./types";

const MapPicker = dynamic(() => import("@/components/map/MapPicker"), {
  ssr: false,
  loading: () => <div className="flex h-64 items-center justify-center rounded-xl bg-gumus-koyu text-sm text-slate-500">Harita yükleniyor…</div>,
});

export default function HaritaNoktalariYonetimi() {
  const [liste, yenile] = useListe<HaritaNoktasi>("harita_noktalari", "created_at");
  const bos = { ad: "", kategori: "muhtarlik", telefon: "", calisma_saatleri: "", adres: "", aciklama: "", enlem: "", boylam: "" };
  const [f, setF] = useState(bos);
  const [mesaj, setMesaj] = useState("");

  const enlem = f.enlem === "" ? null : Number(f.enlem);
  const boylam = f.boylam === "" ? null : Number(f.boylam);

  const ekle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (enlem == null || boylam == null || Number.isNaN(enlem) || Number.isNaN(boylam)) {
      return setMesaj("Haritaya tıklayarak veya elle geçerli enlem/boylam girin.");
    }
    const { error } = await createClient().from("harita_noktalari").insert({
      ad: f.ad, kategori: f.kategori,
      telefon: f.telefon || null, calisma_saatleri: f.calisma_saatleri || null,
      adres: f.adres || null, aciklama: f.aciklama || null,
      enlem, boylam,
    });
    setMesaj(error ? error.message : "Pin eklendi.");
    if (!error) { setF(bos); yenile(); }
  };
  const sil = async (id: string) => { if (confirm("Pin silinsin mi?")) { await createClient().from("harita_noktalari").delete().eq("id", id); yenile(); } };

  return (
    <>
      <form onSubmit={ekle} className={`${ADMIN_KART} space-y-2`}>
        <h2 className="font-bold text-lacivert">Yeni Harita Noktası</h2>
        <p className="text-xs text-slate-500">Haritaya dokunarak konumu seçin (varsayılan merkez: {BULGURLU_MERKEZ.lat}, {BULGURLU_MERKEZ.lng}).</p>
        <MapPicker enlem={enlem} boylam={boylam} onSec={(la, lo) => setF((p) => ({ ...p, enlem: la.toFixed(6), boylam: lo.toFixed(6) }))} />
        <div className="grid grid-cols-2 gap-2">
          <input className={ADMIN_GIRDI} placeholder="Enlem *" inputMode="decimal" value={f.enlem} onChange={(e) => setF({ ...f, enlem: e.target.value })} />
          <input className={ADMIN_GIRDI} placeholder="Boylam *" inputMode="decimal" value={f.boylam} onChange={(e) => setF({ ...f, boylam: e.target.value })} />
        </div>
        <input className={ADMIN_GIRDI} placeholder="Mekan adı *" required maxLength={70} value={f.ad} onChange={(e) => setF({ ...f, ad: e.target.value })} />
        <select className={ADMIN_GIRDI} value={f.kategori} onChange={(e) => setF({ ...f, kategori: e.target.value })}>
          {Object.entries(HARITA_KATEGORI).map(([k, v]) => <option key={k} value={k}>{v.etiket}</option>)}
        </select>
        <input className={ADMIN_GIRDI} type="tel" inputMode="numeric" maxLength={14} placeholder="Telefon (05XX XXX XX XX)" value={f.telefon} onChange={(e) => setF({ ...f, telefon: telefonMaskele(e.target.value) })} />
        <input className={ADMIN_GIRDI} placeholder="Çalışma saatleri (Hafta içi 08:00-17:00)" value={f.calisma_saatleri} onChange={(e) => setF({ ...f, calisma_saatleri: e.target.value })} />
        <input className={ADMIN_GIRDI} placeholder="Açık adres" value={f.adres} onChange={(e) => setF({ ...f, adres: e.target.value })} />
        <textarea className={ADMIN_GIRDI} placeholder="Açıklama" rows={2} value={f.aciklama} onChange={(e) => setF({ ...f, aciklama: e.target.value })} />
        <button className={ADMIN_BTN}>Pin Ekle</button>
        {mesaj && <p className="text-sm text-lacivert">{mesaj}</p>}
      </form>
      {liste.map((n) => (
        <div key={n.id} className={`${ADMIN_KART} flex items-center justify-between`}>
          <div>
            <p className="font-semibold text-lacivert">{HARITA_KATEGORI[n.kategori]?.ikon} {n.ad}</p>
            <p className="text-xs text-slate-500">{HARITA_KATEGORI[n.kategori]?.etiket} · {n.enlem.toFixed(4)}, {n.boylam.toFixed(4)}</p>
          </div>
          <button onClick={() => sil(n.id)} className="text-acil"><Trash2 size={16} /></button>
        </div>
      ))}
    </>
  );
}
