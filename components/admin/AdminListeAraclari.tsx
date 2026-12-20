"use client";

import { Search, Trash2 } from "lucide-react";
import { ADMIN_GIRDI, ADMIN_KART } from "./types";

export interface AdminFiltreSecenegi<T extends string = string> {
  kod: T;
  etiket: string;
}

export function AdminListeKontrol<T extends string>({
  arama,
  onAramaDegistir,
  aramaPlaceholder = "Ara...",
  filtre,
  onFiltreDegistir,
  filtreler,
  gorunenAdet,
  tumuSecili,
  onTumunuSecDegistir,
  seciliAdet,
  onTopluSil,
  topluSiliniyor = false,
}: {
  arama: string;
  onAramaDegistir: (v: string) => void;
  aramaPlaceholder?: string;
  filtre: T;
  onFiltreDegistir: (f: T) => void;
  filtreler: readonly AdminFiltreSecenegi<T>[];
  gorunenAdet: number;
  tumuSecili: boolean;
  onTumunuSecDegistir: () => void;
  seciliAdet: number;
  onTopluSil: () => void;
  topluSiliniyor?: boolean;
}) {
  return (
    <div className={`${ADMIN_KART} space-y-2.5`}>
      <div className="relative">
        <Search
          size={14}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <input
          type="search"
          className={`${ADMIN_GIRDI} pl-8`}
          placeholder={aramaPlaceholder}
          value={arama}
          onChange={(e) => onAramaDegistir(e.target.value)}
        />
      </div>

      {filtreler.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {filtreler.map((opt) => (
            <button
              key={opt.kod}
              type="button"
              onClick={() => onFiltreDegistir(opt.kod)}
              className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
                filtre === opt.kod
                  ? "border-vurgu bg-vurgu text-white"
                  : "border-slate-200 bg-white text-lacivert hover:bg-slate-50"
              }`}
            >
              {opt.etiket}
            </button>
          ))}
        </div>
      )}

      {gorunenAdet > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2">
          <button
            type="button"
            onClick={onTumunuSecDegistir}
            className="rounded-full border border-slate-200 bg-gumus px-3 py-1 text-[11px] font-semibold text-lacivert transition hover:bg-slate-100"
          >
            {tumuSecili ? "Seçimi Kaldır" : "Tümünü Seç"}
          </button>
          {seciliAdet > 0 && (
            <button
              type="button"
              disabled={topluSiliniyor}
              onClick={onTopluSil}
              className="inline-flex items-center gap-1 rounded-full bg-acil px-3 py-1 text-[11px] font-bold text-white transition active:scale-95 disabled:opacity-50"
            >
              <Trash2 size={12} />
              {topluSiliniyor ? "Siliniyor…" : `Seçilenleri Sil (${seciliAdet})`}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function AdminSayfalamaButonu({
  toplamAdet,
  kalanAdet,
  onDahaFazla,
  onDahaAz,
}: {
  toplamAdet: number;
  kalanAdet: number;
  onDahaFazla: () => void;
  onDahaAz: () => void;
}) {
  if (kalanAdet <= 0 && toplamAdet <= 5) return null;
  return (
    <div className="flex justify-center pt-1">
      {kalanAdet > 0 ? (
        <button
          type="button"
          onClick={onDahaFazla}
          className="rounded-full border border-slate-200 bg-white px-5 py-2 text-xs font-bold text-lacivert shadow-sm transition hover:bg-slate-50 active:scale-[0.98]"
        >
          Daha Fazla Göster ({kalanAdet} kaldı)
        </button>
      ) : (
        <button
          type="button"
          onClick={onDahaAz}
          className="rounded-full border border-slate-200 bg-white px-5 py-2 text-xs font-bold text-lacivert shadow-sm transition hover:bg-slate-50 active:scale-[0.98]"
        >
          Daha Az Göster
        </button>
      )}
    </div>
  );
}
