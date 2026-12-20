"use client";

import { useState } from "react";
import { Check, CheckCircle2, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useListe } from "@/hooks/useAdminListe";
import LightboxModal from "@/components/LightboxModal";
import type { GeriBildirim } from "@/lib/types";
import { ADMIN_KART } from "./types";

export default function GeriBildirimlerYonetimi({ onDegisim }: { onDegisim?: () => void }) {
  const [liste, yenile] = useListe<GeriBildirim>("geri_bildirimler", "created_at");
  const [buyukGorsel, setBuyukGorsel] = useState<string | null>(null);

  const bekleyenSayisi = liste.filter((g) => g.durum !== "cozuldu" && !g.okundu).length;

  const durumDegistir = async (id: string, cozuldu: boolean) => {
    const db = createClient();
    const { error } = await db
      .from("geri_bildirimler")
      .update({ okundu: cozuldu, durum: cozuldu ? "cozuldu" : "bekliyor" })
      .eq("id", id);
    if (error) {
      await db.from("geri_bildirimler").update({ okundu: cozuldu }).eq("id", id);
    }
    await yenile();
    onDegisim?.();
  };

  const sil = async (id: string) => {
    if (!confirm("Bu geri bildirim silinsin mi?")) return;
    await createClient().from("geri_bildirimler").delete().eq("id", id);
    await yenile();
    onDegisim?.();
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-lacivert">
            Şikayet &amp; Öneriler
          </h2>
          {bekleyenSayisi > 0 && (
            <span className="inline-flex items-center rounded-full bg-red-600 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-white">
              {bekleyenSayisi} yeni
            </span>
          )}
        </div>
        <span className="text-xs text-slate-500">Toplam {liste.length}</span>
      </div>

      {liste.length === 0 && (
        <p className="text-sm text-slate-500">Henüz şikayet veya öneri gönderilmedi.</p>
      )}

      {liste.map((g) => {
        const sikayetMi = g.tur === "sikayet";
        const cozulduMu = g.durum === "cozuldu" || Boolean(g.okundu);
        return (
          <div
            key={g.id}
            className={`${ADMIN_KART} space-y-2.5 ${cozulduMu ? "opacity-75" : ""}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                    sikayetMi
                      ? "border-red-200 bg-red-100 text-red-700"
                      : "border-sky-200 bg-sky-100 text-sky-700"
                  }`}
                >
                  {sikayetMi ? "Şikayet" : "Öneri"}
                </span>
                {cozulduMu && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-emerald-700">
                    <CheckCircle2 size={11} /> İncelendi / Çözüldü
                  </span>
                )}
              </div>
              <span className="text-[11px] text-slate-400">
                {new Date(g.created_at).toLocaleString("tr-TR", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            </div>

            <p className="min-w-0 w-full whitespace-pre-line break-words [overflow-wrap:anywhere] text-sm text-slate-800">
              {g.mesaj}
            </p>

            {g.gorsel_url && (
              <button
                type="button"
                onClick={() => setBuyukGorsel(g.gorsel_url)}
                className="inline-block overflow-hidden rounded-xl border border-slate-200"
                title="Fotoğrafı büyüt"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={g.gorsel_url}
                  alt="Geri bildirim görseli"
                  className="h-24 w-24 object-cover transition hover:opacity-90"
                />
              </button>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => durumDegistir(g.id, !cozulduMu)}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                  cozulduMu
                    ? "border border-slate-200 bg-white text-slate-600"
                    : "bg-emerald-600 text-white"
                }`}
              >
                <Check size={13} />
                {cozulduMu ? "Bekliyor Yap" : "İncelendi / Çözüldü"}
              </button>
              <button
                type="button"
                onClick={() => sil(g.id)}
                className="ml-auto inline-flex items-center gap-1 rounded-lg bg-acil/10 px-2.5 py-1.5 text-xs font-semibold text-acil"
              >
                <Trash2 size={13} /> Sil
              </button>
            </div>
          </div>
        );
      })}

      <LightboxModal url={buyukGorsel} alt="Büyük görsel" onKapat={() => setBuyukGorsel(null)} />
    </div>
  );
}
