"use client";

import { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";

/** 8 saniyelik Geri Al (Undo) alt bildirim çubuğu. */
export default function MesajSilGeriAlBar({
  bekleyenId,
  onGeriAl,
}: {
  bekleyenId: string | null;
  onGeriAl: () => void;
}) {
  const [dolu, setDolu] = useState(true);

  useEffect(() => {
    if (!bekleyenId) return;
    setDolu(true);
    const raf = requestAnimationFrame(() => setDolu(false));
    return () => cancelAnimationFrame(raf);
  }, [bekleyenId]);

  if (!bekleyenId) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-0 bottom-4 z-[1200] mx-auto w-[calc(100%-24px)] max-w-md px-1"
    >
      <div className="overflow-hidden rounded-2xl border border-slate-700/60 bg-slate-900 text-white shadow-2xl">
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <span className="text-sm font-medium">Mesaj silindi.</span>
          <button
            type="button"
            onClick={onGeriAl}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-orange-500 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-orange-600 active:scale-95"
          >
            <RotateCcw size={13} />
            Geri Al
          </button>
        </div>
        <div className="h-1 w-full bg-slate-800">
          <div
            key={bekleyenId}
            className={`h-full bg-orange-500 transition-[width] duration-[8000ms] ease-linear ${
              dolu ? "w-full" : "w-0"
            }`}
          />
        </div>
      </div>
    </div>
  );
}
