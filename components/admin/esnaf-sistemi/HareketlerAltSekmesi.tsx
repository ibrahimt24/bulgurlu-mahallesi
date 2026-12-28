"use client";

import { Activity } from "lucide-react";
import { ADMIN_KART } from "../types";
import type { EsnafHareket, EsnafIsletme } from "./tipler";

const TUR_ETIKET = {
  whatsapp_siparis: "WhatsApp Sipariş",
  telefon_ara: "Telefon Ara",
  menu_goruntuleme: "Menü Görüntüleme",
} as const;

export default function HareketlerAltSekmesi({
  hareketler,
  isletmeler,
  yukleniyor,
}: {
  hareketler: EsnafHareket[];
  isletmeler: EsnafIsletme[];
  yukleniyor: boolean;
}) {
  const sayim = {
    whatsapp_siparis: hareketler.filter((h) => h.tur === "whatsapp_siparis").length,
    telefon_ara: hareketler.filter((h) => h.tur === "telefon_ara").length,
    menu_goruntuleme: hareketler.filter((h) => h.tur === "menu_goruntuleme").length,
  };

  const isletmeAdi = (id: string) => isletmeler.find((e) => e.id === id)?.ad ?? "İşletme";

  return (
    <div className="space-y-3">
      <div className={`${ADMIN_KART} space-y-2.5`}>
        <h3 className="flex items-center gap-1.5 text-sm font-bold text-lacivert">
          <Activity size={15} className="text-vurgu" />
          Hareketler (Faz 1 İskelet)
        </h3>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-gumus p-2">
            <p className="text-base font-extrabold tabular-nums text-lacivert">
              {sayim.whatsapp_siparis}
            </p>
            <p className="text-[10px] font-semibold text-slate-600">WhatsApp</p>
          </div>
          <div className="rounded-xl bg-gumus p-2">
            <p className="text-base font-extrabold tabular-nums text-lacivert">
              {sayim.telefon_ara}
            </p>
            <p className="text-[10px] font-semibold text-slate-600">Telefon</p>
          </div>
          <div className="rounded-xl bg-gumus p-2">
            <p className="text-base font-extrabold tabular-nums text-lacivert">
              {sayim.menu_goruntuleme}
            </p>
            <p className="text-[10px] font-semibold text-slate-600">Menü</p>
          </div>
        </div>
      </div>

      {yukleniyor ? (
        <div className={`${ADMIN_KART} text-center text-xs text-slate-500`}>
          Hareketler yükleniyor…
        </div>
      ) : hareketler.length === 0 ? (
        <div className={`${ADMIN_KART} text-center text-xs text-slate-500`}>
          Henüz etkileşim hareketi kaydedilmemiş.
        </div>
      ) : (
        <div className="space-y-2">
          {hareketler.slice(0, 20).map((h) => (
            <div key={h.id} className={`${ADMIN_KART} flex items-center justify-between gap-2`}>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-lacivert">
                  {isletmeAdi(h.isletme_id)}
                </p>
                <p className="text-[11px] text-slate-500">{TUR_ETIKET[h.tur]}</p>
              </div>
              <span className="shrink-0 text-[10px] text-slate-400">
                {new Date(h.olusturma_tarihi).toLocaleString("tr-TR")}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
