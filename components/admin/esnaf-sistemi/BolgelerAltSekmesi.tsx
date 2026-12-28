"use client";

import { useState } from "react";
import { MapPin, Plus } from "lucide-react";
import FormOnayModal from "@/components/FormOnayModal";
import { ADMIN_BTN, ADMIN_GIRDI, ADMIN_KART } from "../types";
import type { EsnafBolge } from "./tipler";

export default function BolgelerAltSekmesi({
  bolgeler,
  yukleniyor,
}: {
  bolgeler: EsnafBolge[];
  yukleniyor: boolean;
}) {
  const [bilgiModal, setBilgiModal] = useState<string | null>(null);

  return (
    <div className="space-y-3">
      <div className={`${ADMIN_KART} space-y-2.5`}>
        <div className="flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-1.5 text-sm font-bold text-lacivert">
            <MapPin size={15} className="text-vurgu" />
            Bölgeler (Faz 1 İskelet)
          </h3>
          <button
            type="button"
            onClick={() =>
              setBilgiModal(
                "Bölge ekleme/düzenleme formu Faz 2'de bağlanacaktır. Migration çalıştırıldığında İstanbul/Üsküdar/Bulgurlu ve Ünalan otomatik yüklenir."
              )
            }
            className={`${ADMIN_BTN} inline-flex items-center gap-1 py-1.5 text-xs`}
          >
            <Plus size={14} /> Yeni Bölge
          </button>
        </div>
        <input
          className={ADMIN_GIRDI}
          placeholder="İl, ilçe veya mahalle ara… (Faz 2)"
          disabled
        />
      </div>

      {yukleniyor ? (
        <div className={`${ADMIN_KART} text-center text-xs text-slate-500`}>
          Bölgeler yükleniyor…
        </div>
      ) : bolgeler.length === 0 ? (
        <div className={`${ADMIN_KART} space-y-1 text-center text-xs text-slate-500`}>
          <p className="font-semibold text-lacivert">Henüz bölge kaydı okunamadı.</p>
          <p>
            `supabase/migrations/20261228_esnaf_sistemi_faz1.sql` migration dosyası
            uygulandığında bölgeler burada listelenir.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {bolgeler.map((b) => (
            <div key={b.id} className={`${ADMIN_KART} flex items-center justify-between gap-2`}>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-lacivert">
                  {b.mahalle} ({b.ilce} / {b.il})
                </p>
                <p className="truncate text-[11px] text-slate-500">{b.slug}</p>
              </div>
              <span
                className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                  b.aktif ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"
                }`}
              >
                {b.aktif ? "Aktif" : "Pasif"}
              </span>
            </div>
          ))}
        </div>
      )}

      <FormOnayModal
        acik={Boolean(bilgiModal)}
        baslik="Faz 1 Bilgi"
        aciklama={bilgiModal ?? ""}
        onKapat={() => setBilgiModal(null)}
      />
    </div>
  );
}
