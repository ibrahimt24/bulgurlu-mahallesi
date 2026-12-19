"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { anaIlanGorseliBul, gorselleriGetir } from "@/lib/ihbarYardimci";
import { storageGorselleriSil } from "@/lib/storageSil";
import { useListe } from "@/hooks/useAdminListe";
import type { Ihbar } from "@/lib/types";
import { IhbarKarti } from "./AdminOzet";
import IhbarDuzenleModal from "./IhbarDuzenleModal";

export default function IhbarlarYonetimi() {
  const [liste, yenile] = useListe<Ihbar>("ihbarlar", "created_at");
  const [duzenlenen, setDuzenlenen] = useState<Ihbar | null>(null);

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

  return (
    <>
      {liste.length === 0 && <p className="text-sm text-slate-500">İhbar yok.</p>}
      {liste.map((i) => {
        const asilKayit = i.ana_ihbar_id ? liste.find((x) => x.id === i.ana_ihbar_id) : undefined;
        return (
          <IhbarKarti
            key={i.id}
            i={i}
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

      <IhbarDuzenleModal
        ihbar={duzenlenen}
        onKapat={() => setDuzenlenen(null)}
        onKaydedildi={yenile}
      />
    </>
  );
}
