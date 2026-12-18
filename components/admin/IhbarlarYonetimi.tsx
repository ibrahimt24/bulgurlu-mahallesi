"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { anaIlanGorseliBul } from "@/lib/ihbarYardimci";
import { useListe } from "@/hooks/useAdminListe";
import type { Ihbar } from "@/lib/types";
import { IhbarKarti } from "./AdminOzet";
import IhbarDuzenleModal from "./IhbarDuzenleModal";

export default function IhbarlarYonetimi() {
  const [liste, yenile] = useListe<Ihbar>("ihbarlar", "created_at");
  const [duzenlenen, setDuzenlenen] = useState<Ihbar | null>(null);

  const durum = async (id: string, d: Ihbar["durum"]) => { await createClient().from("ihbarlar").update({ durum: d }).eq("id", id); yenile(); };
  const cozulduDegistir = async (id: string, cozuldu: boolean) => { await createClient().from("ihbarlar").update({ cozuldu }).eq("id", id); yenile(); };
  const sil = async (id: string) => { if (confirm("Silinsin mi?")) { await createClient().from("ihbarlar").delete().eq("id", id); yenile(); } };

  return (
    <>
      {liste.length === 0 && <p className="text-sm text-slate-500">İhbar yok.</p>}
      {liste.map((i) => (
        <IhbarKarti
          key={i.id}
          i={i}
          onDurum={durum}
          onCozuldu={cozulduDegistir}
          onDuzenle={setDuzenlenen}
          onSil={sil}
          yedekGorselUrl={anaIlanGorseliBul(i, liste)}
        />
      ))}

      <IhbarDuzenleModal
        ihbar={duzenlenen}
        onKapat={() => setDuzenlenen(null)}
        onKaydedildi={yenile}
      />
    </>
  );
}
