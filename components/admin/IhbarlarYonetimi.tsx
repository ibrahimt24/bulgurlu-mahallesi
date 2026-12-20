"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { anaIlanGorseliBul, gorselleriGetir, kayipBulunanMi } from "@/lib/ihbarYardimci";
import { storageGorselleriSil } from "@/lib/storageSil";
import { useListe } from "@/hooks/useAdminListe";
import type { Ihbar } from "@/lib/types";
import { AdminListeKontrol, AdminSayfalamaButonu } from "./AdminListeAraclari";
import { IhbarKarti } from "./AdminOzet";
import IhbarDuzenleModal from "./IhbarDuzenleModal";

type IhbarFiltre =
  | "tumu"
  | "bekleyen"
  | "onayli"
  | "reddedilen"
  | "cozulen"
  | "kayip_bulunan"
  | "kaza_trafik"
  | "etkinlik"
  | "sahiplendirme"
  | "genel";

const IHBAR_FILTRELER: { kod: IhbarFiltre; etiket: string }[] = [
  { kod: "tumu", etiket: "Tümü" },
  { kod: "bekleyen", etiket: "Bekleyen" },
  { kod: "onayli", etiket: "Onaylı" },
  { kod: "reddedilen", etiket: "Reddedilen" },
  { kod: "cozulen", etiket: "Çözülen" },
  { kod: "kayip_bulunan", etiket: "Kayıp / Bulunan" },
  { kod: "kaza_trafik", etiket: "Kaza / Trafik" },
  { kod: "etkinlik", etiket: "Etkinlik" },
  { kod: "sahiplendirme", etiket: "Sahiplendirme" },
  { kod: "genel", etiket: "Genel" },
];

export default function IhbarlarYonetimi() {
  const [liste, yenile] = useListe<Ihbar>("ihbarlar", "created_at");
  const [duzenlenen, setDuzenlenen] = useState<Ihbar | null>(null);
  const [arama, setArama] = useState("");
  const [filtre, setFiltre] = useState<IhbarFiltre>("tumu");
  const [gorunenAdet, setGorunenAdet] = useState(5);
  const [seciliIdler, setSeciliIdler] = useState<string[]>([]);
  const [topluSiliniyor, setTopluSiliniyor] = useState(false);
  const [mesaj, setMesaj] = useState("");

  useEffect(() => {
    setGorunenAdet(5);
    setSeciliIdler([]);
  }, [filtre, arama]);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel("admin-ihbarlar-changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "ihbarlar" },
        () => {
          yenile();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [yenile]);

  const filtrelenmisListe = useMemo(() => {
    const q = arama.trim().toLocaleLowerCase("tr-TR");
    return liste.filter((i) => {
      const tur = i.tur ?? "genel";
      if (filtre === "bekleyen" && i.durum !== "bekliyor" && i.gorsel_durumu !== "bekliyor") return false;
      if (filtre === "onayli" && i.durum !== "onaylandi") return false;
      if (filtre === "reddedilen" && i.durum !== "reddedildi") return false;
      if (filtre === "cozulen" && !i.cozuldu) return false;
      if (filtre === "kayip_bulunan" && !kayipBulunanMi(tur)) return false;
      if (filtre === "kaza_trafik" && tur !== "kaza" && tur !== "trafik") return false;
      if (filtre === "etkinlik" && tur !== "etkinlik") return false;
      if (filtre === "sahiplendirme" && tur !== "sahiplendirme") return false;
      if (filtre === "genel" && tur !== "genel") return false;
      if (!q) return true;
      const metin = [i.sokak_adi, i.aciklama, i.gonderen_ad ?? "", i.gonderen_iletisim ?? ""]
        .join(" ")
        .toLocaleLowerCase("tr-TR");
      return metin.includes(q);
    });
  }, [liste, filtre, arama]);

  const gorunenListe = filtrelenmisListe.slice(0, gorunenAdet);
  const kalanAdet = filtrelenmisListe.length - gorunenListe.length;
  const gorunenIdler = gorunenListe.map((i) => i.id);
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

  const durum = async (id: string, d: Ihbar["durum"]) => { await createClient().from("ihbarlar").update({ durum: d }).eq("id", id); yenile(); };
  const cozulduDegistir = async (id: string, cozuldu: boolean) => { await createClient().from("ihbarlar").update({ cozuldu }).eq("id", id); yenile(); };
  const gorselOnayla = async (id: string) => {
    await createClient().from("ihbarlar").update({ gorsel_durumu: "onaylandi" }).eq("id", id);
    yenile();
  };
  const gorselReddet = async (kayit: Ihbar) => {
    const db = createClient();
    const { error } = await db
      .from("ihbarlar")
      .update({ gorsel_durumu: "reddedildi", gorsel_url: null, gorsel_urls: null })
      .eq("id", kayit.id);
    if (error && (error.code === "PGRST204" || error.message?.includes("gorsel_urls"))) {
      await db.from("ihbarlar").update({ gorsel_durumu: "reddedildi", gorsel_url: null }).eq("id", kayit.id);
    }
    await storageGorselleriSil("ihbar-gorselleri", gorselleriGetir(kayit));
    yenile();
  };
  const sil = async (id: string) => {
    if (confirm("Silinsin mi?")) {
      const kayit = liste.find((x) => x.id === id);
      await createClient().from("ihbarlar").delete().eq("id", id);
      if (kayit) {
        await storageGorselleriSil("ihbar-gorselleri", gorselleriGetir(kayit));
      }
      yenile();
    }
  };

  const topluSil = async () => {
    if (seciliIdler.length === 0 || topluSiliniyor) return;
    const adet = seciliIdler.length;
    if (!confirm(`Seçili ${adet} ihbar kalıcı olarak silinecek. Onaylıyor musunuz?`)) return;
    setTopluSiliniyor(true);
    setMesaj("");
    try {
      const gorseller = liste
        .filter((x) => seciliIdler.includes(x.id))
        .flatMap((x) => gorselleriGetir(x));
      const { error } = await createClient().from("ihbarlar").delete().in("id", seciliIdler);
      if (error) throw error;
      if (gorseller.length > 0) {
        await storageGorselleriSil("ihbar-gorselleri", gorseller);
      }
      setSeciliIdler([]);
      setMesaj(`${adet} ihbar silindi.`);
      await yenile();
    } catch (err: any) {
      setMesaj(err?.message ?? "Toplu silme sırasında hata oluştu.");
    } finally {
      setTopluSiliniyor(false);
    }
  };

  return (
    <>
      <AdminListeKontrol
        arama={arama}
        onAramaDegistir={setArama}
        aramaPlaceholder="Sokak, açıklama veya gönderen ara..."
        filtre={filtre}
        onFiltreDegistir={setFiltre}
        filtreler={IHBAR_FILTRELER}
        gorunenAdet={gorunenListe.length}
        tumuSecili={tumuSecili}
        onTumunuSecDegistir={tumunuSecDegistir}
        seciliAdet={seciliIdler.length}
        onTopluSil={topluSil}
        topluSiliniyor={topluSiliniyor}
      />
      {mesaj && <p className="text-xs font-semibold text-lacivert">{mesaj}</p>}
      {filtrelenmisListe.length === 0 && <p className="text-sm text-slate-500">Bu filtreye uygun ihbar yok.</p>}
      {gorunenListe.map((i) => {
        const asilKayit = i.ana_ihbar_id ? liste.find((x) => x.id === i.ana_ihbar_id) : undefined;
        return (
          <IhbarKarti
            key={i.id}
            i={i}
            secili={seciliIdler.includes(i.id)}
            onSecimDegistir={() => secimDegistir(i.id)}
            onDurum={durum}
            onCozuldu={cozulduDegistir}
            onGorselOnayla={gorselOnayla}
            onGorselReddet={gorselReddet}
            onDuzenle={setDuzenlenen}
            onAsilDuzenle={asilKayit ? () => setDuzenlenen(asilKayit) : undefined}
            onAsilSil={asilKayit ? () => sil(asilKayit.id) : undefined}
            onSil={sil}
            yedekGorselUrl={anaIlanGorseliBul(i, liste)}
          />
        );
      })}
      <AdminSayfalamaButonu
        toplamAdet={filtrelenmisListe.length}
        kalanAdet={kalanAdet}
        onDahaFazla={() => setGorunenAdet((n) => n + 10)}
        onDahaAz={() => setGorunenAdet(5)}
      />

      <IhbarDuzenleModal
        ihbar={duzenlenen}
        onKapat={() => setDuzenlenen(null)}
        onKaydedildi={yenile}
      />
    </>
  );
}
