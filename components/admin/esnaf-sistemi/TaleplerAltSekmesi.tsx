"use client";

import { useState } from "react";
import { CheckCircle2, ClipboardList, Loader2, RotateCcw, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { ADMIN_KART } from "../types";
import type { EsnafTalep } from "./tipler";

function mahalleEtiketi(mahalle?: string | null): string {
  const m = (mahalle ?? "").trim().toLocaleLowerCase("tr-TR");
  if (m === "unalan" || m === "ünalan") return "Ünalan";
  if (m === "bulgurlu") return "Bulgurlu";
  return mahalle ?? "";
}

export default function TaleplerAltSekmesi({
  talepler,
  yukleniyor,
  onYenile,
  onFormdaAc,
}: {
  talepler: EsnafTalep[];
  yukleniyor: boolean;
  onYenile: () => Promise<void> | void;
  onFormdaAc: (talep: EsnafTalep) => void;
}) {
  const [islemId, setIslemId] = useState<string | null>(null);
  const [hata, setHata] = useState("");

  const durumDegistir = async (t: EsnafTalep) => {
    setIslemId(t.id);
    setHata("");
    const yeniDurum = t.durum === "bekliyor" ? "tamamlandi" : "bekliyor";
    try {
      const { error } = await createClient()
        .from("esnaf_talepleri")
        .update({ durum: yeniDurum })
        .eq("id", t.id);
      if (error) {
        setHata(`Durum güncellenemedi: ${error.message}`);
        return;
      }
      await onYenile();
    } catch {
      setHata("Durum güncellenirken beklenmeyen bir hata oluştu.");
    } finally {
      setIslemId(null);
    }
  };

  const sil = async (t: EsnafTalep) => {
    if (!window.confirm(`"${t.isletme_adi}" talebini silmek istiyor musunuz?`)) return;
    setIslemId(t.id);
    setHata("");
    try {
      const { error } = await createClient()
        .from("esnaf_talepleri")
        .delete()
        .eq("id", t.id);
      if (error) {
        setHata(`Silinemedi: ${error.message}`);
        return;
      }
      await onYenile();
    } catch {
      setHata("Durum güncellenirken beklenmeyen bir hata oluştu.");
    } finally {
      setIslemId(null);
    }
  };

  const bekleyenSayisi = talepler.filter((t) => t.durum === "bekliyor").length;

  return (
    <div className="space-y-3">
      <div className={`${ADMIN_KART} flex items-center justify-between gap-2`}>
        <h3 className="flex items-center gap-1.5 text-sm font-bold text-lacivert">
          <ClipboardList size={15} className="text-vurgu" />
          Talepler ({talepler.length})
        </h3>
        {bekleyenSayisi > 0 && (
          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
            {bekleyenSayisi} Bekliyor
          </span>
        )}
      </div>

      {hata && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
          {hata}
        </div>
      )}

      {yukleniyor ? (
        <div className={`${ADMIN_KART} text-center text-xs text-slate-500`}>
          Talepler yükleniyor…
        </div>
      ) : talepler.length === 0 ? (
        <div className={`${ADMIN_KART} text-center text-xs text-slate-500`}>
          Henüz işletme veya güncelleme talebi yok.
        </div>
      ) : (
        <div className="space-y-2">
          {talepler.map((t) => {
            const isleniyor = islemId === t.id;
            const eklemeMi = t.tur === "ekleme";
            const tarih = new Date(t.created_at).toLocaleString("tr-TR", {
              day: "2-digit",
              month: "2-digit",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            });
            return (
              <div
                key={t.id}
                className={`${ADMIN_KART} min-w-0 space-y-2 overflow-hidden ${
                  t.durum === "tamamlandi" ? "opacity-75" : ""
                }`}
              >
                <div className="flex min-w-0 items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          eklemeMi
                            ? "bg-orange-100 text-orange-900"
                            : "bg-sky-100 text-sky-900"
                        }`}
                      >
                        {eklemeMi ? "Yeni İşletme" : "Bilgi Güncelleme"}
                      </span>
                      {t.mahalle && (
                        <span className="rounded-full bg-gumus px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                          {mahalleEtiketi(t.mahalle)}
                        </span>
                      )}
                      {t.isletme_tipi === "bireysel" && (
                        <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-800">
                          Bireysel
                        </span>
                      )}
                    </div>
                    <p className="mt-1 break-words [overflow-wrap:anywhere] text-sm font-bold text-lacivert">
                      {t.isletme_adi}
                    </p>
                    <p className="text-[10.5px] text-slate-500">{tarih}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      t.durum === "tamamlandi"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-amber-100 text-amber-900"
                    }`}
                  >
                    {t.durum === "tamamlandi" ? "Tamamlandı" : "Bekliyor"}
                  </span>
                </div>

                <div className="min-w-0 space-y-0.5 text-xs text-slate-600">
                  {t.kategori_adi && (
                    <p className="break-words [overflow-wrap:anywhere]">
                      <span className="font-semibold text-lacivert">Kategori:</span> {t.kategori_adi}
                    </p>
                  )}
                  {t.iletisim && (
                    <p className="break-words [overflow-wrap:anywhere]">
                      <span className="font-semibold text-lacivert">İletişim:</span> {t.iletisim}
                    </p>
                  )}
                  {t.telefon && (
                    <p className="break-words [overflow-wrap:anywhere]">
                      <span className="font-semibold text-lacivert">Telefon:</span> {t.telefon}
                    </p>
                  )}
                  {t.whatsapp && (
                    <p className="break-words [overflow-wrap:anywhere]">
                      <span className="font-semibold text-lacivert">WhatsApp:</span> {t.whatsapp}
                    </p>
                  )}
                  {t.instagram && (
                    <p className="break-words [overflow-wrap:anywhere]">
                      <span className="font-semibold text-lacivert">Instagram:</span> {t.instagram}
                    </p>
                  )}
                  {t.adres && (
                    <p className="break-words [overflow-wrap:anywhere]">
                      <span className="font-semibold text-lacivert">Adres:</span> {t.adres}
                    </p>
                  )}
                  {t.calisma_saatleri && (
                    <p className="break-words [overflow-wrap:anywhere]">
                      <span className="font-semibold text-lacivert">Saatler:</span> {t.calisma_saatleri}
                    </p>
                  )}
                  {t.aciklama && (
                    <p className="whitespace-pre-line break-words [overflow-wrap:anywhere] rounded-lg bg-gumus/60 p-2 text-[11.5px] text-slate-700">
                      {t.aciklama}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs">
                  {eklemeMi && (
                    <button
                      type="button"
                      onClick={() => onFormdaAc(t)}
                      className="inline-flex items-center gap-1 rounded-lg bg-vurgu px-2.5 py-1 font-semibold text-white transition hover:opacity-90"
                    >
                      Formda Aç
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={isleniyor}
                    onClick={() => void durumDegistir(t)}
                    className="inline-flex items-center gap-1 rounded-lg bg-lacivert px-2.5 py-1 font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
                  >
                    {isleniyor ? (
                      <Loader2 size={12} className="animate-spin" />
                    ) : t.durum === "bekliyor" ? (
                      <CheckCircle2 size={12} />
                    ) : (
                      <RotateCcw size={12} />
                    )}
                    {t.durum === "bekliyor" ? "Tamamlandı Yap" : "Bekliyora Al"}
                  </button>
                  <button
                    type="button"
                    disabled={isleniyor}
                    onClick={() => void sil(t)}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
                  >
                    <Trash2 size={12} /> Sil
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
