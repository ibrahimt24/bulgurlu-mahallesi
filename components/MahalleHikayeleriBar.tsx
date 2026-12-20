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
    <section aria-label="Mahalle Hikayeleri" className="relative z-10 mt-3">
      <div className="-mx-4 flex items-start gap-3 overflow-x-auto px-4 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {/* İlk Sırada: + Hikaye Ekle */}
        <button
          type="button"
          onClick={onEkleAc}
          className="flex w-[76px] shrink-0 flex-col items-center gap-1 transition-transform duration-200 active:scale-95"
        >
          <span className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-dashed border-[#1B4332]/30 bg-white text-[#1B4332] shadow-[0_4px_16px_rgba(27,67,50,0.06)] transition-colors duration-200 hover:border-[#EA580C] hover:text-[#EA580C] dark:border-white/25 dark:bg-[#16221C] dark:text-[#FAF8F5]">
            <Plus size={22} />
          </span>
          <span className="line-clamp-2 w-full max-w-[76px] break-words [overflow-wrap:anywhere] text-center text-[11px] font-semibold leading-tight text-[#1B4332] dark:text-[#FAF8F5]">
            Hikaye Ekle
          </span>
        </button>

        {/* Aktif 24 Saatlik Hikayeler */}
        {hikayeler.map((h, idx) => (
          <button
            key={h.id}
            type="button"
            onClick={() => onHikayeAc(idx)}
            className="flex w-[76px] shrink-0 flex-col items-center gap-1 transition-transform duration-200 active:scale-95"
          >
            <span className="rounded-full bg-gradient-to-tr from-[#1B4332] via-[#EA580C] to-amber-500 p-[2.5px] shadow-[0_4px_12px_rgba(234,88,12,0.2)]">
              <span className="block h-[52px] w-[52px] overflow-hidden rounded-full border-2 border-white bg-[#FAF8F5] dark:border-[#0f1a15] dark:bg-[#16221C]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={h.gorsel_url}
                  alt={h.baslik}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </span>
            </span>
            <span className="line-clamp-2 w-full max-w-[76px] break-words [overflow-wrap:anywhere] text-center text-[11px] font-medium leading-tight text-[#1B4332]">
              {h.baslik}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
