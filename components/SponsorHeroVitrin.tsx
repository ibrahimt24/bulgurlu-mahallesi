"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Esnaf } from "@/lib/types";
import SponsorKarti from "@/components/SponsorKarti";

/**
 * Ana ekranın üst kısmında yer alan kompakt Sponsor Hero Vitrin bileşeni.
 * - 0 sponsor: null döner, boşluk bırakmaz.
 * - 1 sponsor: sabit tam genişlik kart, kaydırma veya nokta yok.
 * - 2+ sponsor: 4.5 sn aralıkla yumuşak slayt geçişi + kullanıcı dokunuşunda duraklama (5 sn sonra devam).
 */
export default function SponsorHeroVitrin({
  sponsorlar,
  onIncele,
}: {
  sponsorlar: Esnaf[];
  onIncele: (s: Esnaf) => void;
}) {
  const kaydirRef = useRef<HTMLDivElement>(null);
  const [aktifIdx, setAktifIdx] = useState(0);
  const duraklatildiRef = useRef(false);
  const devamTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const duraklat = useCallback(() => {
    duraklatildiRef.current = true;
    if (devamTimerRef.current) {
      clearTimeout(devamTimerRef.current);
      devamTimerRef.current = null;
    }
  }, []);

  const devamEt = useCallback(() => {
    if (devamTimerRef.current) clearTimeout(devamTimerRef.current);
    devamTimerRef.current = setTimeout(() => {
      duraklatildiRef.current = false;
      devamTimerRef.current = null;
    }, 5000);
  }, []);

  const slaytaGit = useCallback(
    (idx: number) => {
      const el = kaydirRef.current;
      if (!el || !el.clientWidth) return;
      el.scrollTo({ left: idx * el.clientWidth, behavior: "smooth" });
      setAktifIdx(idx);
    },
    []
  );

  useEffect(() => {
    if (sponsorlar.length < 2) return;
    const aralik = setInterval(() => {
      if (duraklatildiRef.current) return;
      const el = kaydirRef.current;
      if (!el || !el.clientWidth) return;
      const mevcut = Math.round(el.scrollLeft / el.clientWidth);
      const sonraki = (mevcut + 1) % sponsorlar.length;
      el.scrollTo({ left: sonraki * el.clientWidth, behavior: "smooth" });
      setAktifIdx(sonraki);
    }, 4500);

    return () => {
      clearInterval(aralik);
      if (devamTimerRef.current) clearTimeout(devamTimerRef.current);
    };
  }, [sponsorlar.length]);

  if (sponsorlar.length === 0) return null;

  if (sponsorlar.length === 1) {
    return (
      <section aria-label="Mahallemizin Firması" className="mt-3.5">
        <SponsorKarti s={sponsorlar[0]} onIncele={() => onIncele(sponsorlar[0])} />
      </section>
    );
  }

  return (
    <section aria-label="Mahallemizin Firmaları" className="mt-3.5">
      <div
        ref={kaydirRef}
        onTouchStart={duraklat}
        onPointerDown={duraklat}
        onMouseEnter={duraklat}
        onTouchEnd={devamEt}
        onMouseLeave={devamEt}
        onScroll={(e) => {
          const el = e.currentTarget;
          if (!el.clientWidth) return;
          const idx = Math.round(el.scrollLeft / el.clientWidth);
          if (idx !== aktifIdx) setAktifIdx(Math.min(sponsorlar.length - 1, Math.max(0, idx)));
        }}
        className="flex snap-x snap-mandatory gap-0 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {sponsorlar.map((s) => (
          <div key={s.id} className="w-full shrink-0 snap-center">
            <SponsorKarti s={s} onIncele={() => onIncele(s)} />
          </div>
        ))}
      </div>

      {/* Zarif Tıklanabilir Nokta Göstergeleri */}
      <div className="mt-2 flex items-center justify-center gap-1.5">
        {sponsorlar.map((s, i) => {
          const aktif = i === aktifIdx;
          return (
            <button
              key={s.id}
              type="button"
              aria-label={`${s.isletme_adi || (s as Esnaf & { ad?: string; firma_adi?: string }).ad || (s as Esnaf & { firma_adi?: string }).firma_adi || "İşletme"} slaytına git`}
              onClick={() => {
                duraklat();
                slaytaGit(i);
                devamEt();
              }}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                aktif ? "w-5 bg-[#EA580C]" : "w-1.5 bg-[#1B4332]/20 hover:bg-[#1B4332]/35"
              }`}
            />
          );
        })}
      </div>
    </section>
  );
}
