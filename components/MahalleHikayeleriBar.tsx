"use client";

import { Plus } from "lucide-react";
import type { MahalleHikayesi } from "@/lib/types";

/**
 * Ana sayfa üst kısmında yer alan 24 saatlik Mahalle Hikayeleri şeridi (~84px kompakt yükseklik).
 * İlk sırada her zaman "+ Hikaye Ekle" butonu, yanında aktif hikayeler yer alır.
 */
export default function MahalleHikayeleriBar({
  hikayeler,
  onHikayeAc,
  onEkleAc,
}: {
  hikayeler: MahalleHikayesi[];
  onHikayeAc: (index: number) => void;
  onEkleAc: () => void;
}) {
  return (
    <section aria-label="Mahalle Hikayeleri" className="mt-3">
      <div className="-mx-4 flex items-start gap-3 overflow-x-auto px-4 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {/* İlk Sırada: + Hikaye Ekle */}
        <button
          type="button"
          onClick={onEkleAc}
          className="flex w-16 shrink-0 flex-col items-center gap-1 active:scale-95"
        >
          <span className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-dashed border-slate-400 bg-white text-slate-800 shadow-sm transition hover:border-orange-700 hover:text-orange-700">
            <Plus size={22} />
          </span>
          <span className="line-clamp-1 w-full text-center text-[11px] font-semibold text-slate-700">
            Hikaye Ekle
          </span>
        </button>

        {/* Aktif 24 Saatlik Hikayeler */}
        {hikayeler.map((h, idx) => (
          <button
            key={h.id}
            type="button"
            onClick={() => onHikayeAc(idx)}
            className="flex w-16 shrink-0 flex-col items-center gap-1 active:scale-95"
          >
            <span className="rounded-full bg-gradient-to-tr from-slate-900 via-orange-700 to-orange-500 p-[2.5px] shadow-sm">
              <span className="block h-[52px] w-[52px] overflow-hidden rounded-full border-2 border-white bg-slate-200">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={h.gorsel_url}
                  alt={h.baslik}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </span>
            </span>
            <span className="line-clamp-1 w-full text-center text-[11px] font-medium text-slate-800">
              {h.baslik}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
