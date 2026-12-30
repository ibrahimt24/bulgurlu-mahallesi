"use client";

// DOKUNULMAZ (MASTER_SPEC): Alt çekmece modalında arka plan karartma katmanı ile beyaz kartın bağımsız kardeş katmanlarda kalması (relative z-10, opacity: 1) korunur.
// Açıkça istenmedikçe değiştirme, yeniden formatlama veya sadeleştirme yapma.

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { useSwipeToDismiss } from "@/lib/useSwipeToDismiss";
import DragHandle from "@/components/DragHandle";
import { VARSAYILAN_MAHALLE, type MahalleId } from "@/lib/mahalleler";
import IhbarForm from "./IhbarForm";
import BelediyeTalepModal from "@/components/portal/BelediyeTalepModal";

/** Sağ altta yüzen "Sorun Bildir" butonu; tıklanınca IhbarForm alt çekmecede açılır. */
export default function IhbarFab({
  aktifMahalle = VARSAYILAN_MAHALLE,
}: {
  aktifMahalle?: MahalleId;
} = {}) {
  const [acik, setAcik] = useState(false);
  const [belediyeModalAcik, setBelediyeModalAcik] = useState(false);
  const swipe = useSwipeToDismiss(() => setAcik(false), acik);

  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(84px+env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-lg justify-end px-4">
        <button
          onClick={() => setAcik(true)}
          className="btn-bevel-solid group pointer-events-auto flex h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-white/15 bg-[#1e3d32]/80 py-2 pl-2 pr-3.5 text-left text-white backdrop-blur-md hover:scale-105 hover:brightness-105"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#f97316]/90">
            <Plus size={16} className="transition-transform duration-200 group-hover:rotate-90" />
          </span>
          <span className="leading-tight">
            <span className="block text-xs font-semibold leading-tight">Mahallende Ne Var?</span>
            <span className="block text-[10px] leading-tight text-white/80">(Sorun Bildir)</span>
          </span>
        </button>
      </div>

      {acik && (
        <div className="fixed inset-0 z-[3000] flex items-end justify-center">
          <div
            aria-hidden="true"
            style={swipe.backdropStyle}
            className="fixed inset-0 bg-black/50"
            onClick={swipe.dismiss}
          />
          <div
            {...swipe.sheetProps}
            className="relative z-10 max-h-[92vh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-t-3xl bg-gumus p-4 pb-8 pr-3 shadow-2xl [scrollbar-gutter:stable]"
            onClick={(e) => e.stopPropagation()}
          >
            <DragHandle onClick={swipe.handleClick} />
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-lacivert">Mahallende Ne Var?</h2>
                <p className="text-xs text-slate-500">Gördüğün sorunu bildir; yönetici onayından sonra yayınlanır.</p>
              </div>
              <button onClick={swipe.dismiss} aria-label="Kapat" className="rounded-full bg-white p-2 text-lacivert shadow-sm backdrop-blur-sm dark:border dark:border-white/15 dark:bg-black/55 dark:text-white dark:hover:bg-black/75"><X size={18} /></button>
            </div>
            <IhbarForm
              aktifMahalle={aktifMahalle}
              onBelediyeAc={() => {
                setAcik(false);
                setBelediyeModalAcik(true);
              }}
            />
          </div>
        </div>
      )}

      <BelediyeTalepModal
        isOpen={belediyeModalAcik}
        onClose={() => setBelediyeModalAcik(false)}
        aktifMahalle={aktifMahalle}
      />
    </>
  );
}
