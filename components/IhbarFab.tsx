"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import IhbarForm from "./IhbarForm";

/** Sağ altta yüzen "Sorun Bildir" butonu; tıklanınca IhbarForm alt çekmecede açılır. */
export default function IhbarFab() {
  const [acik, setAcik] = useState(false);

  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-40 mx-auto flex max-w-lg justify-end px-4">
        <button
          onClick={() => setAcik(true)}
          className="pointer-events-auto flex h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-white/15 bg-[#1e3d32]/80 py-2 pl-2 pr-3.5 text-left text-white shadow-lg backdrop-blur-md active:scale-95"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#f97316]/90"><Plus size={16} /></span>
          <span className="leading-tight">
            <span className="block text-xs font-semibold leading-tight">Mahallende Ne Var?</span>
            <span className="block text-[10px] leading-tight text-white/80">(Sorun Bildir)</span>
          </span>
        </button>
      </div>

      {acik && (
        <div className="fixed inset-0 z-[3000] flex items-end justify-center bg-black/50" onClick={() => setAcik(false)}>
          <div
            className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-gumus p-4 pb-8 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-slate-300" />
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-lacivert">Mahallende Ne Var?</h2>
                <p className="text-xs text-slate-500">Gördüğün sorunu bildir; yönetici onayından sonra yayınlanır.</p>
              </div>
              <button onClick={() => setAcik(false)} aria-label="Kapat" className="rounded-full bg-white p-2 text-lacivert shadow-sm"><X size={18} /></button>
            </div>
            <IhbarForm />
          </div>
        </div>
      )}
    </>
  );
}
