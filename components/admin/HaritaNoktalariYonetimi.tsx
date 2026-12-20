"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Edit3, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { tersGeocodeAdresGetir } from "@/lib/esnaf";
import { telefonMaskele } from "@/lib/formYardimci";
import { useListe } from "@/hooks/useAdminListe";
import { BULGURLU_MERKEZ, HARITA_KATEGORI_LISTESI, haritaKategoriBilgi, type HaritaKategori, type HaritaNoktasi } from "@/lib/types";
import { HaritaKategoriIkon } from "@/lib/haritaKategorileri";
import { AdminListeKontrol, AdminSayfalamaButonu } from "./AdminListeAraclari";
import { ADMIN_BTN, ADMIN_GIRDI, ADMIN_KART } from "./types";

type HaritaNoktaFiltre = "tumu" | "aktif" | "pasif" | HaritaKategori;
const HARITA_FILTRELER: { kod: HaritaNoktaFiltre; etiket: string }[] = [
  { kod: "tumu", etiket: "Tümü" },
  { kod: "aktif", etiket: "Aktif" },
  { kod: "pasif", etiket: "Pasif" },
  ...HARITA_KATEGORI_LISTESI.map((k) => ({
    kod: k.kod,
    etiket: k.etiket,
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
  const [adresYukleniyor, setAdresYukleniyor] = useState(false);
  const [duzenlenenId, setDuzenlenenId] = useState<string | null>(null);
  const [mesgul, setMesgul] = useState(false);
  const adresIstekRef = useRef<AbortController | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    return () => {
      adresIstekRef.current?.abort();
    };
  }, []);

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
      const metin = [n.ad, n.adres ?? "", n.aciklama ?? "", haritaKategoriBilgi(n.kategori).etiket]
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

  const formuSifirla = () => {
    adresIstekRef.current?.abort();
    setAdresYukleniyor(false);
    setDuzenlenenId(null);
    setF(bos);
  };

  const duzenleAc = (n: HaritaNoktasi) => {
    adresIstekRef.current?.abort();
    setAdresYukleniyor(false);
    setDuzenlenenId(n.id);
    setF({
      ad: n.ad,
      kategori: n.kategori,
      telefon: n.telefon ?? "",
      calisma_saatleri: n.calisma_saatleri ?? "",
      adres: n.adres ?? "",
      aciklama: n.aciklama ?? "",
      enlem: String(n.enlem),
      boylam: String(n.boylam),
    });
    setMesaj("");
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const kaydet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (enlem == null || boylam == null || Number.isNaN(enlem) || Number.isNaN(boylam)) {
      return setMesaj("Haritaya tıklayarak veya elle geçerli enlem/boylam girin.");
    }
    setMesgul(true);
    setMesaj("");
    try {
      const db = createClient();
      const veri = {
        ad: f.ad.trim(),
        kategori: f.kategori,
        telefon: f.telefon || null,
        calisma_saatleri: f.calisma_saatleri || null,
        adres: f.adres || null,
        aciklama: f.aciklama || null,
        enlem,
        boylam,
      };
      if (duzenlenenId) {
        const { error } = await db.from("harita_noktalari").update(veri).eq("id", duzenlenenId);
        if (error) {
          setMesaj(error.message);
        } else {
          setMesaj("Pin güncellendi.");
          formuSifirla();
          await yenile();
        }
      } else {
        const { error } = await db.from("harita_noktalari").insert({
          ...veri,
          aktif_mi: true,
        });
        if (error) {
          setMesaj(error.message);
        } else {
          setMesaj("Pin eklendi.");
          formuSifirla();
          setArama("");
          setFiltre("tumu");
          await yenile();
        }
      }
    } finally {
      setMesgul(false);
    }
  };

  const durumDegistir = async (id: string, aktif_mi: boolean) => {
    await createClient().from("harita_noktalari").update({ aktif_mi }).eq("id", id);
    await yenile();
  };

  const sil = async (id: string) => {
    if (confirm("Pin silinsin mi?")) {
      await createClient().from("harita_noktalari").delete().eq("id", id);
      if (duzenlenenId === id) formuSifirla();
      await yenile();
    }
  };

  const konumSecildi = async (la: number, lo: number) => {
    setF((p) => ({ ...p, enlem: la.toFixed(6), boylam: lo.toFixed(6) }));
    adresIstekRef.current?.abort();
    const controller = new AbortController();
    adresIstekRef.current = controller;
    setAdresYukleniyor(true);
    try {
      const adres = await tersGeocodeAdresGetir(la, lo, controller.signal);
      if (!controller.signal.aborted && adres) {
        setF((p) => ({ ...p, adres }));
      }
    } catch {
      // Ağ hatası veya iptal durumunda enlem/boylam seçimini koru
    } finally {
      if (adresIstekRef.current === controller) {
        setAdresYukleniyor(false);
      }
    }
  };

  return (
    <>
      <form ref={formRef} onSubmit={kaydet} className={`${ADMIN_KART} space-y-2`}>
        <h2 className="font-bold text-lacivert">{duzenlenenId ? "Harita Noktasını Düzenle" : "Yeni Harita Noktası"}</h2>
        <p className="text-xs text-slate-500">Haritaya dokunarak konumu seçin (varsayılan merkez: {BULGURLU_MERKEZ.lat}, {BULGURLU_MERKEZ.lng}).</p>
        <MapPicker enlem={enlem} boylam={boylam} onSec={konumSecildi} />
        <div className="grid grid-cols-2 gap-2">
          <input className={ADMIN_GIRDI} placeholder="Enlem *" inputMode="decimal" value={f.enlem} onChange={(e) => setF({ ...f, enlem: e.target.value })} />
          <input className={ADMIN_GIRDI} placeholder="Boylam *" inputMode="decimal" value={f.boylam} onChange={(e) => setF({ ...f, boylam: e.target.value })} />
        </div>
        <input className={ADMIN_GIRDI} placeholder="Mekan adı *" required maxLength={70} value={f.ad} onChange={(e) => setF({ ...f, ad: e.target.value })} />
        <select className={ADMIN_GIRDI} value={f.kategori} onChange={(e) => setF({ ...f, kategori: e.target.value })}>
          {HARITA_KATEGORI_LISTESI.map((k) => (
            <option key={k.kod} value={k.kod}>{k.etiket}</option>
          ))}
        </select>
        <input className={ADMIN_GIRDI} type="tel" inputMode="numeric" maxLength={14} placeholder="Telefon (05XX XXX XX XX)" value={f.telefon} onChange={(e) => setF({ ...f, telefon: telefonMaskele(e.target.value) })} />
        <input className={ADMIN_GIRDI} placeholder="Çalışma saatleri (Hafta içi 08:00-17:00)" value={f.calisma_saatleri} onChange={(e) => setF({ ...f, calisma_saatleri: e.target.value })} />
        <div className="space-y-1">
          <input
            className={ADMIN_GIRDI}
            placeholder={adresYukleniyor ? "Adres alınıyor..." : "Açık adres"}
            value={f.adres}
            onChange={(e) => setF({ ...f, adres: e.target.value })}
          />
          {adresYukleniyor && (
            <p className="text-[11px] font-medium text-slate-500">Adres alınıyor...</p>
          )}
        </div>
        <textarea className={ADMIN_GIRDI} placeholder="Açıklama" rows={2} value={f.aciklama} onChange={(e) => setF({ ...f, aciklama: e.target.value })} />
        <div className="flex flex-wrap items-center gap-2">
          <button disabled={mesgul} className={ADMIN_BTN}>
            {mesgul ? "Kaydediliyor…" : duzenlenenId ? "Güncelle" : "Pin Ekle"}
          </button>
          {duzenlenenId && (
            <button
              type="button"
              onClick={formuSifirla}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-600"
            >
              Vazgeç
            </button>
          )}
        </div>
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
      {gorunenListe.map((n) => {
        const kat = haritaKategoriBilgi(n.kategori);
        const gizliMi = n.aktif_mi === false;
        return (
        <div key={n.id} className={`${ADMIN_KART} ${gizliMi ? "opacity-70" : ""}`}>
          <div className="flex items-start gap-2.5">
            <input
              type="checkbox"
              checked={seciliIdler.includes(n.id)}
              onChange={() => secimDegistir(n.id)}
              aria-label={`${n.ad} noktasını seç`}
              className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-vurgu"
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${kat.rozetSinif}`}>
                  <HaritaKategoriIkon kategori={n.kategori} size={11} />
                  {kat.etiket}
                </span>
                {gizliMi && (
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                    Gizli
                  </span>
                )}
              </div>
              <p className="mt-1 font-semibold text-lacivert">{n.ad}</p>
              <p className="text-xs text-slate-500">{n.enlem.toFixed(4)}, {n.boylam.toFixed(4)}</p>
            </div>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => durumDegistir(n.id, gizliMi)}
              className="rounded bg-gumus px-2 py-1"
            >
              {gizliMi ? "Göster" : "Gizle"}
            </button>
            <button
              type="button"
              onClick={() => duzenleAc(n)}
              className="flex items-center gap-1 rounded bg-slate-100 px-2 py-1 font-semibold text-lacivert"
            >
              <Edit3 size={12} /> Düzenle
            </button>
            <button type="button" onClick={() => sil(n.id)} className="ml-auto text-acil">
              <Trash2 size={16} />
            </button>
          </div>
        </div>
        );
      })}
      <AdminSayfalamaButonu
        toplamAdet={filtrelenmisListe.length}
        kalanAdet={kalanAdet}
        onDahaFazla={() => setGorunenAdet((n) => n + 10)}
        onDahaAz={() => setGorunenAdet(5)}
      />
    </>
  );
}
