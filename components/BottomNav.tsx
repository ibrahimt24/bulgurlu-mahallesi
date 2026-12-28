"use client";

import { Home, Map, PawPrint, Store, Megaphone, type LucideIcon } from "lucide-react";

export type PortalSekme = "ana" | "harita" | "kayip" | "esnaf" | "duyurular";

const SEKMELER: { id: PortalSekme; ad: string; Ikon: LucideIcon }[] = [
  { id: "ana", ad: "Ana Sayfa", Ikon: Home },
  { id: "harita", ad: "Harita", Ikon: Map },
  { id: "kayip", ad: "Bildirimler", Ikon: PawPrint },
  { id: "esnaf", ad: "Esnaf", Ikon: Store },
  { id: "duyurular", ad: "Duyurular", Ikon: Megaphone },
];

/** 5 sekmeli yumuşak hatlı, akıcı animasyonlu mobil alt navigasyon barı. */
export default function BottomNav({
  aktif,
  onDegistir,
}: {
  aktif: PortalSekme;
  onDegistir: (s: PortalSekme) => void;
}) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-lg rounded-t-3xl border-t border-[#EAE5DC]/90 bg-white/85 px-2 pb-[max(0.375rem,env(safe-area-inset-bottom))] pt-1 shadow-[0_-6px_24px_rgba(27,67,50,0.08)] backdrop-blur-lg dark:border-white/10 dark:bg-[#111C17]/85">
      <ul className="grid grid-cols-5">
        {SEKMELER.map(({ id, ad, Ikon }) => {
          const secili = aktif === id;
          return (
            <li key={id}>
              <button
                type="button"
                onClick={() => {
                  onDegistir(id);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="relative flex min-h-[52px] w-full flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 text-[10px] font-semibold transition-all duration-300 ease-out active:scale-95"
              >
                <span
                  className={`mb-0.5 h-1 w-6 rounded-full bg-[#EA580C] transition-all duration-300 ease-out ${
                    secili ? "scale-x-100 opacity-100" : "scale-x-0 opacity-0"
                  }`}
                />
                <span
                  className={`transition-all duration-300 ease-out ${
                    secili ? "-translate-y-0.5 scale-110 text-[#EA580C]" : "text-[#1B4332]/55 dark:text-stone-300"
                  }`}
                >
                  <Ikon size={19} strokeWidth={secili ? 2.4 : 1.9} />
                </span>
                <span
                  className={`max-w-full truncate whitespace-nowrap pb-0.5 leading-tight transition-colors duration-300 ease-out ${
                    secili ? "font-bold text-[#EA580C]" : "text-[#1B4332]/60 dark:text-stone-300"
                  }`}
                >
                  {ad}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
