"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { telefonMaskele } from "@/lib/formYardimci";
import { useListe } from "@/hooks/useAdminListe";
import { BULGURLU_MERKEZ, HARITA_KATEGORI, type HaritaKategori, type HaritaNoktasi } from "@/lib/types";
import { AdminListeKontrol, AdminSayfalamaButonu } from "./AdminListeAraclari";
import { ADMIN_BTN, ADMIN_GIRDI, ADMIN_KART } from "./types";

type HaritaNoktaFiltre = "tumu" | "aktif" | "pasif" | HaritaKategori;
const HARITA_FILTRELER: { kod: HaritaNoktaFiltre; etiket: string }[] = [
  { kod: "tumu", etiket: "Tümü" },
  { kod: "aktif", etiket: "Aktif" },
  { kod: "pasif", etiket: "Pasif" },
  ...(Object.entries(HARITA_KATEGORI) as [HaritaKategori, { etiket: string }][]).map(([kod, v]) => ({
    kod,
    etiket: v.etiket,
  })),
];

const MapPicker = dynamic(() => import("@/components/map/MapPicker"), {
  ssr: false,
  loading: () => <div className="flex h-64 items-center justify-center rounded-xl bg-gumus-koyu text-sm text-slate-500">Harita yükleniyor…</div>,
});

export default function HaritaNoktalariYonetimi() {
  const [liste, yenile] = useListe<HaritaNoktasi>("harita_noktalari", "created_at");
  const bos = { ad: "", kategori: "muhtarlik", telefon: "", calisma_saatleri: "", adres: "", aciklama: "", enlem: "", boylam: "" };
  const [f, setF] = useState(bos);
  const [mesaj, setMesaj] = useState("");
  const [arama, setArama] = useState("");
  const [filtre, setFiltre] = useState<HaritaNoktaFiltre>("tumu");
  const [gorunenAdet, setGorunenAdet] = useState(5);
  const [seciliIdler, setSeciliIdler] = useState<string[]>([]);
  const [topluSiliniyor, setTopluSiliniyor] = useState(false);

  useEffect(() => {
    setGorunenAdet(5);
    setSeciliIdler([]);
  }, [filtre, arama]);

  const filtrelenmisListe = useMemo(() => {
    const q = arama.trim().toLocaleLowerCase("tr-TR");
    return liste.filter((n) => {
      if (filtre === "aktif" && !n.aktif_mi) return false;
      if (filtre === "pasif" && n.aktif_mi) return false;
      if (filtre !== "tumu" && filtre !== "aktif" && filtre !== "pasif" && n.kategori !== filtre) return false;
      if (!q) return true;
      const metin = [n.ad, n.adres ?? "", n.aciklama ?? "", HARITA_KATEGORI[n.kategori]?.etiket ?? ""]
        .join(" ")
        .toLocaleLowerCase("tr-TR");
      return metin.includes(q);
    });
  }, [liste, filtre, arama]);

  const gorunenListe = filtrelenmisListe.slice(0, gorunenAdet);
  const kalanAdet = filtrelenmisListe.length - gorunenListe.length;
  const gorunenIdler = gorunenListe.map((n) => n.id);
  const tumuSecili = gorunenIdler.length > 0 && gorunenIdler.every((id) => seciliIdler.includes(id));

  const secimDegistir = (id: string) => {
    setSeciliIdler((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const tumunuSecDegistir = () => {
    if (tumuSecili) {
      setSeciliIdler((prev) => prev.filter((id) => !gorunenIdler.includes(id)));
    } else {
      setSeciliIdler((prev) => Array.from(new Set([...prev, ...gorunenIdler])));
    }
  };

  const topluSil = async () => {
    if (seciliIdler.length === 0 || topluSiliniyor) return;
    const adet = seciliIdler.length;
    if (!confirm(`Seçili ${adet} harita noktası silinecek. Onaylıyor musunuz?`)) return;
    setTopluSiliniyor(true);
    try {
      const { error } = await createClient().from("harita_noktalari").delete().in("id", seciliIdler);
      if (error) throw error;
      setSeciliIdler([]);
      setMesaj(`${adet} harita noktası silindi.`);
      yenile();
    } catch (err: any) {
      setMesaj(err?.message ?? "Toplu silme hatası.");
    } finally {
      setTopluSiliniyor(false);
    }
  };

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
      <AdminListeKontrol
        arama={arama}
        onAramaDegistir={setArama}
        aramaPlaceholder="Nokta adı veya adres ara..."
        filtre={filtre}
        onFiltreDegistir={setFiltre}
        filtreler={HARITA_FILTRELER}
        gorunenAdet={gorunenListe.length}
        tumuSecili={tumuSecili}
        onTumunuSecDegistir={tumunuSecDegistir}
        seciliAdet={seciliIdler.length}
        onTopluSil={topluSil}
        topluSiliniyor={topluSiliniyor}
      />
      {filtrelenmisListe.length === 0 && <p className="text-sm text-slate-500">Bu filtreye uygun harita noktası yok.</p>}
      {gorunenListe.map((n) => (
        <div key={n.id} className={`${ADMIN_KART} flex items-center justify-between gap-2.5`}>
          <input
            type="checkbox"
            checked={seciliIdler.includes(n.id)}
            onChange={() => secimDegistir(n.id)}
            aria-label={`${n.ad} noktasını seç`}
            className="h-4 w-4 shrink-0 cursor-pointer accent-vurgu"
          />
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-lacivert">{HARITA_KATEGORI[n.kategori]?.ikon} {n.ad}</p>
            <p className="text-xs text-slate-500">{HARITA_KATEGORI[n.kategori]?.etiket} · {n.enlem.toFixed(4)}, {n.boylam.toFixed(4)}</p>
          </div>
          <button onClick={() => sil(n.id)} className="text-acil"><Trash2 size={16} /></button>
        </div>
      ))}
      <AdminSayfalamaButonu
        toplamAdet={filtrelenmisListe.length}
        kalanAdet={kalanAdet}
        onDahaFazla={() => setGorunenAdet((n) => n + 10)}
        onDahaAz={() => setGorunenAdet(5)}
      />
    </>
  );
}
