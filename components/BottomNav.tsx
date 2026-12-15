"use client";

import { Home, Map, PawPrint, Store, Megaphone, type LucideIcon } from "lucide-react";

export type PortalSekme = "ana" | "harita" | "kayip" | "esnaf" | "duyurular";

const SEKMELER: { id: PortalSekme; ad: string; Ikon: LucideIcon }[] = [
  { id: "ana", ad: "Ana Sayfa", Ikon: Home },
  { id: "harita", ad: "Harita", Ikon: Map },
  { id: "kayip", ad: "Kayıp & Bul.", Ikon: PawPrint },
  { id: "esnaf", ad: "Esnaf", Ikon: Store },
  { id: "duyurular", ad: "Duyurular", Ikon: Megaphone },
];

/** 5 sekmeli kompakt mobil alt navigasyon barı. */
export default function BottomNav({
  aktif,
  onDegistir,
}: {
  aktif: PortalSekme;
  onDegistir: (s: PortalSekme) => void;
}) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-lg border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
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
                className={`flex w-full flex-col items-center gap-0.5 py-2 text-[10px] font-semibold transition ${
                  secili ? "text-vurgu" : "text-slate-500"
                }`}
              >
                <Ikon size={19} strokeWidth={secili ? 2.4 : 1.9} />
                <span className="truncate">{ad}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
