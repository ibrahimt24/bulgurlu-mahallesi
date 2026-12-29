"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";
import {
  calismaSaatleriAyristir,
  calismaSaatleriFormatla,
  SAAT_SECENEKLERI,
  type CalismaSaatleriDurum,
  type GunGrubuSaat,
} from "@/lib/calismaSaatleri";

const SELECT_SINIF =
  "rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-[#1B4332] outline-none transition focus:border-[#EA580C] dark:border-white/10 dark:bg-[#111C17] dark:text-[#FAF8F5]";

const SATIRLAR: ReadonlyArray<{ anahtar: "haftaIci" | "cumartesi" | "pazar"; etiket: string }> = [
  { anahtar: "haftaIci", etiket: "Hafta İçi" },
  { anahtar: "cumartesi", etiket: "Cumartesi" },
  { anahtar: "pazar", etiket: "Pazar" },
];

export default function CalismaSaatleriSecici({
  value,
  onChange,
}: {
  value: string;
  onChange: (yeniMetin: string) => void;
}) {
  const [durum, setDurum] = useState<CalismaSaatleriDurum>(() => calismaSaatleriAyristir(value).durum);
  const [taninmayan, setTaninmayan] = useState<string | null>(
    () => calismaSaatleriAyristir(value).taninmayanMetin
  );

  useEffect(() => {
    const mevcutFormat = calismaSaatleriFormatla(durum);
    if (value === mevcutFormat) return;
    const cozum = calismaSaatleriAyristir(value);
    setDurum(cozum.durum);
    setTaninmayan(cozum.taninmayanMetin);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const guncelle = (yeni: CalismaSaatleriDurum) => {
    setDurum(yeni);
    setTaninmayan(null);
    onChange(calismaSaatleriFormatla(yeni));
  };

  const grupGuncelle = (anahtar: "haftaIci" | "cumartesi" | "pazar", parca: Partial<GunGrubuSaat>) => {
    guncelle({
      ...durum,
      yirmiDortSaat: false,
      randevuIle: false,
      [anahtar]: { ...durum[anahtar], ...parca },
    });
  };

  const onizleme = calismaSaatleriFormatla(durum);

  return (
    <div className="space-y-2 rounded-xl border border-[#EAE5DC] bg-[#FAF8F5]/70 p-2.5 dark:border-white/10 dark:bg-white/5">
      {/* Kısayol Butonları */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() =>
            guncelle({
              yirmiDortSaat: false,
              randevuIle: false,
              haftaIci: { ...durum.haftaIci, acik: true },
              cumartesi: { acik: true, bas: durum.haftaIci.bas, bit: durum.haftaIci.bit },
              pazar: { acik: true, bas: durum.haftaIci.bas, bit: durum.haftaIci.bit },
            })
          }
          className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#1B4332] transition hover:bg-stone-100 active:scale-95 dark:border-white/15 dark:bg-white/10 dark:text-[#FAF8F5]"
        >
          Her Gün Aynı
        </button>
        <button
          type="button"
          onClick={() =>
            guncelle({
              ...durum,
              yirmiDortSaat: false,
              randevuIle: false,
              pazar: { ...durum.pazar, acik: false },
            })
          }
          className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#1B4332] transition hover:bg-stone-100 active:scale-95 dark:border-white/15 dark:bg-white/10 dark:text-[#FAF8F5]"
        >
          Pazar Kapalı
        </button>
        <button
          type="button"
          onClick={() =>
            guncelle({
              ...durum,
              yirmiDortSaat: !durum.yirmiDortSaat,
              randevuIle: false,
            })
          }
          className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition active:scale-95 ${
            durum.yirmiDortSaat
              ? "border-[#EA580C] bg-[#EA580C] text-white"
              : "border-slate-200 bg-white text-[#1B4332] hover:bg-stone-100 dark:border-white/15 dark:bg-white/10 dark:text-[#FAF8F5]"
          }`}
        >
          7/24 Açık
        </button>
        <button
          type="button"
          onClick={() =>
            guncelle({
              ...durum,
              yirmiDortSaat: false,
              randevuIle: !durum.randevuIle,
            })
          }
          className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition active:scale-95 ${
            durum.randevuIle
              ? "border-[#EA580C] bg-[#EA580C] text-white"
              : "border-slate-200 bg-white text-[#1B4332] hover:bg-stone-100 dark:border-white/15 dark:bg-white/10 dark:text-[#FAF8F5]"
          }`}
        >
          Randevu / Esnek
        </button>
      </div>

      {/* 3 Gün Grubu Satırı */}
      {!durum.yirmiDortSaat && !durum.randevuIle && (
        <div className="space-y-1.5">
          {SATIRLAR.map(({ anahtar, etiket }) => {
            const g = durum[anahtar];
            return (
              <div
                key={anahtar}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-white px-2.5 py-1.5 dark:border-white/10 dark:bg-[#16221C]"
              >
                <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#1B4332] dark:text-[#FAF8F5]">
                  <input
                    type="checkbox"
                    checked={g.acik}
                    onChange={(e) => grupGuncelle(anahtar, { acik: e.target.checked })}
                    className="h-4 w-4 accent-[#EA580C]"
                  />
                  <span>{etiket}</span>
                </label>

                {g.acik ? (
                  <div className="flex items-center gap-1">
                    <select
                      value={g.bas}
                      onChange={(e) => grupGuncelle(anahtar, { bas: e.target.value })}
                      aria-label={`${etiket} açılış`}
                      className={SELECT_SINIF}
                    >
                      {SAAT_SECENEKLERI.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <span className="text-xs text-slate-400">–</span>
                    <select
                      value={g.bit}
                      onChange={(e) => grupGuncelle(anahtar, { bit: e.target.value })}
                      aria-label={`${etiket} kapanış`}
                      className={SELECT_SINIF}
                    >
                      {SAAT_SECENEKLERI.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <span className="text-[11px] font-medium text-stone-500 dark:text-stone-400">
                    Kapalı
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Canlı Önizleme */}
      <p className="flex items-start gap-1.5 pt-0.5 text-[11px] text-slate-600 dark:text-stone-300">
        <Clock size={13} className="mt-0.5 shrink-0 text-[#EA580C]" />
        <span className="tabular-nums">
          <span className="font-semibold text-[#1B4332] dark:text-[#FAF8F5]">Kartta görünüm:</span>{" "}
          {onizleme}
        </span>
      </p>

      {taninmayan && (
        <p className="rounded-lg border border-amber-200 bg-amber-50/80 px-2 py-1 text-[10.5px] text-amber-900 dark:border-amber-700/50 dark:bg-amber-950/40 dark:text-amber-200">
          Mevcut kayıt: {taninmayan}
        </p>
      )}
    </div>
  );
}
