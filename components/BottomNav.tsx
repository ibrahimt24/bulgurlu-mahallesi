"use client";

import { useEffect, useState } from "react";
import { Home, Map, Store, Megaphone, type LucideIcon } from "lucide-react";

const SEKMELER: { id: string; ad: string; Ikon: LucideIcon }[] = [
  { id: "ana", ad: "Ana Sayfa", Ikon: Home },
  { id: "harita", ad: "Harita", Ikon: Map },
  { id: "esnaf", ad: "Esnaf Rehberi", Ikon: Store },
  { id: "akis", ad: "Duyurular", Ikon: Megaphone },
];

/** Sabit alt menü: tıklayınca bölüme yumuşak kaydırır, kaydırırken aktif sekmeyi günceller. */
export default function BottomNav() {
  const [aktif, setAktif] = useState("ana");

  useEffect(() => {
    const gozlem = new IntersectionObserver(
      (kayitlar) => {
        const gorunen = kayitlar.filter((k) => k.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (gorunen) setAktif(gorunen.target.id);
      },
      { rootMargin: "-20% 0px -55% 0px", threshold: [0, 0.2, 0.5] }
    );
    SEKMELER.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) gozlem.observe(el);
    });
    return () => gozlem.disconnect();
  }, []);

  const git = (id: string) => {
    setAktif(id);
    if (id === "ana") window.scrollTo({ top: 0, behavior: "smooth" });
    else document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-lg border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      <ul className="grid grid-cols-4">
        {SEKMELER.map(({ id, ad, Ikon }) => (
          <li key={id}>
            <button
              onClick={() => git(id)}
              className={`flex w-full flex-col items-center gap-0.5 py-2 text-[11px] font-semibold ${aktif === id ? "text-vurgu" : "text-slate-500"}`}
            >
              <Ikon size={21} strokeWidth={aktif === id ? 2.4 : 1.9} />
              {ad}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
