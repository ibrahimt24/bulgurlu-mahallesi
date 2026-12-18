"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { telefonMaskele } from "@/lib/formYardimci";
import { useListe } from "@/hooks/useAdminListe";
import { bugunIstanbul, MAHALLELER, type NobetciEczane } from "@/lib/types";
import { ADMIN_BTN, ADMIN_GIRDI, ADMIN_KART } from "./types";

export default function EczanelerYonetimi() {
  const router = useRouter();
  const [liste, yenile] = useListe<NobetciEczane>("nobetci_eczaneler", "nobet_tarihi");
  const [f, setF] = useState({ eczane_adi: "", mahalle: MAHALLELER[0], adres: "", telefon: "", harita_url: "", nobet_tarihi: bugunIstanbul() });
  const [mesaj, setMesaj] = useState("");
  const ekle = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await createClient().from("nobetci_eczaneler").insert({ ...f, harita_url: f.harita_url || null });
    setMesaj(error ? error.message : "Eklendi.");
    if (!error) {
      setF({ ...f, eczane_adi: "", adres: "", telefon: "", harita_url: "" });
      await yenile();
      router.refresh();
    }
  };
  const sil = async (id: string) => {
    const { error } = await createClient().from("nobetci_eczaneler").delete().eq("id", id);
    if (error) {
      setMesaj(`Silinemedi: ${error.message}`);
      return;
    }
    setMesaj("Eczane kaydı silindi.");
    await yenile();
    router.refresh();
  };
  const otomatik = async () => {
    setMesaj("Güncelleniyor…");
    const r = await fetch("/api/nobetci-eczane", { method: "POST" });
    const j = await r.json().catch(() => ({}));
    setMesaj(r.ok ? `${j.eklenen ?? 0} eczane güncellendi.` : j.error ?? "Hata");
    await yenile();
    router.refresh();
  };
  return (
    <>
      <form onSubmit={ekle} className={`${ADMIN_KART} space-y-2`}>
        <h2 className="font-bold text-lacivert">Nöbetçi Eczane Ekle</h2>
        <input className={ADMIN_GIRDI} placeholder="Eczane adı *" required value={f.eczane_adi} onChange={(e) => setF({ ...f, eczane_adi: e.target.value })} />
        <select className={ADMIN_GIRDI} value={f.mahalle} onChange={(e) => setF({ ...f, mahalle: e.target.value })}>{MAHALLELER.map((m) => <option key={m}>{m}</option>)}</select>
        <input className={ADMIN_GIRDI} placeholder="Adres *" required value={f.adres} onChange={(e) => setF({ ...f, adres: e.target.value })} />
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
        <input className={ADMIN_GIRDI} placeholder="Harita URL" value={f.harita_url} onChange={(e) => setF({ ...f, harita_url: e.target.value })} />
        <input type="date" className={ADMIN_GIRDI} value={f.nobet_tarihi} onChange={(e) => setF({ ...f, nobet_tarihi: e.target.value })} />
        <div className="flex gap-2"><button className={ADMIN_BTN}>Ekle</button><button type="button" onClick={otomatik} className="rounded-lg bg-lacivert px-4 py-2 text-sm font-semibold text-white">Otomatik Çek</button></div>
        {mesaj && <p className="text-sm text-lacivert">{mesaj}</p>}
      </form>
      {liste.map((z) => (
        <div key={z.id} className={`${ADMIN_KART} flex items-center justify-between`}>
          <div className="min-w-0 flex-1">
            <p className="min-w-0 w-full break-words [overflow-wrap:anywhere] font-semibold text-lacivert">{z.eczane_adi}</p>
            <p className="flex flex-wrap items-center gap-x-1.5 text-xs text-slate-500">
              <span>{z.mahalle} · {z.nobet_tarihi}</span>
              {z.telefon && <span className="shrink-0 whitespace-nowrap font-medium text-slate-700">{z.telefon}</span>}
            </p>
          </div>
          <button onClick={() => sil(z.id)} className="text-acil"><Trash2 size={16} /></button>
        </div>
      ))}
    </>
  );
}
