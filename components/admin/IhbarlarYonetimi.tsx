"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { anaIlanGorseliBul } from "@/lib/ihbarYardimci";
import { storageGorselSil } from "@/lib/storageSil";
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
    await createClient().from("ihbarlar").update({ gorsel_durumu: "reddedildi", gorsel_url: null }).eq("id", kayit.id);
    await storageGorselSil("ihbar-gorselleri", kayit.gorsel_url);
    yenile();
  };
  const sil = async (id: string) => {
    if (confirm("Silinsin mi?")) {
      const kayit = liste.find((x) => x.id === id);
      await createClient().from("ihbarlar").delete().eq("id", id);
      await storageGorselSil("ihbar-gorselleri", kayit?.gorsel_url);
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
