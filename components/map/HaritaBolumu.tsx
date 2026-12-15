"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Clock, MapPin, Navigation, Phone, X } from "lucide-react";
import {
  HARITA_KATEGORI, yolTarifi,
  type HaritaKategori, type HaritaNoktasi,
} from "@/lib/types";

const HaritaCanvas = dynamic(() => import("./HaritaCanvas"), {
  ssr: false,
  loading: () => <div className="flex h-80 items-center justify-center rounded-2xl bg-gumus-koyu text-sm text-slate-500">Harita yükleniyor…</div>,
});

export default function HaritaBolumu({
  noktalar,
  tamEkran = false,
}: {
  noktalar: HaritaNoktasi[];
  tamEkran?: boolean;
}) {
  const [filtre, setFiltre] = useState<HaritaKategori | "tumu">("tumu");
  const [secili, setSecili] = useState<HaritaNoktasi | null>(null);
  const gorunen = filtre === "tumu" ? noktalar : noktalar.filter((n) => n.kategori === filtre);

  const sekmeler: ["tumu" | HaritaKategori, string][] = [
    ["tumu", "Tümü"],
    ...(Object.entries(HARITA_KATEGORI) as [HaritaKategori, { etiket: string }][]).map(
      ([k, v]) => [k, v.etiket] as [HaritaKategori, string]
    ),
  ];

  return (
    <div>
      <div className="-mx-4 mb-3 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {sekmeler.map(([k, ad]) => (
          <button
            key={k}
            onClick={() => setFiltre(k)}
            className={`whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
              filtre === k ? "border-vurgu bg-vurgu text-white" : "border-slate-200 bg-white text-lacivert"
            }`}
          >
            {ad}
          </button>
        ))}
      </div>

      <HaritaCanvas noktalar={gorunen} onSec={setSecili} tamEkran={tamEkran} />
      {noktalar.length === 0 && <p className="mt-2 text-xs text-slate-500">Henüz haritaya eklenmiş nokta yok.</p>}

      {secili && (() => {
        const k = HARITA_KATEGORI[secili.kategori];
        return (
          <div className="fixed inset-0 z-[2000] flex items-end justify-center bg-black/50 sm:items-center" onClick={() => setSecili(null)}>
            <div
              className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
              onClick={(e) => e.stopPropagation()}
            >
              {secili.gorsel_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={secili.gorsel_url} alt={secili.ad} className="h-44 w-full object-cover" />
              )}
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="inline-block rounded-full px-2.5 py-1 text-xs font-semibold text-white" style={{ background: k.renk }}>
                      {k.ikon} {k.etiket}
                    </span>
                    <h3 className="mt-2 text-xl font-bold text-lacivert">{secili.ad}</h3>
                  </div>
                  <button onClick={() => setSecili(null)} aria-label="Kapat" className="rounded-full bg-gumus p-2 text-lacivert"><X size={18} /></button>
                </div>

                <div className="mt-3 space-y-2 text-sm text-slate-700">
                  {secili.calisma_saatleri && <p className="flex gap-2"><Clock size={16} className="mt-0.5 shrink-0 text-vurgu" />{secili.calisma_saatleri}</p>}
                  {secili.adres && <p className="flex gap-2"><MapPin size={16} className="mt-0.5 shrink-0 text-vurgu" />{secili.adres}</p>}
                  {secili.aciklama && <p className="whitespace-pre-line text-slate-600">{secili.aciklama}</p>}
                </div>

                <div className="mt-5 flex gap-2">
                  {secili.telefon && (
                    <a href={`tel:${secili.telefon}`} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-vurgu py-3 text-sm font-semibold text-white">
                      <Phone size={16} /> Ara
                    </a>
                  )}
                  <a href={yolTarifi(secili.enlem, secili.boylam)} target="_blank" rel="noopener noreferrer" className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-lacivert py-3 text-sm font-semibold text-white">
                    <Navigation size={16} /> Yol Tarifi Al
                  </a>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
