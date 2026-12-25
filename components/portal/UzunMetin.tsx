"use client";

import { useEffect, useRef, useState } from "react";

export default function UzunMetin({
  metin,
  sinif = "",
  acik: disAcik,
  onDegistir,
  satirSiniri = 4,
}: {
  metin: string;
  sinif?: string;
  acik?: boolean;
  onDegistir?: (yeni: boolean) => void;
  satirSiniri?: 2 | 3 | 4;
}) {
  const [icAcik, setIcAcik] = useState(false);
  const [tasiyor, setTasiyor] = useState(false);
  const pRef = useRef<HTMLParagraphElement>(null);
  const acik = disAcik !== undefined ? disAcik : icAcik;

  useEffect(() => {
    const el = pRef.current;
    if (!el) return;
    const olc = () => {
      if (!acik) {
        setTasiyor(el.scrollHeight > el.clientHeight + 1);
      } else {
        const lh = parseFloat(getComputedStyle(el).lineHeight) || 19.5;
        setTasiyor(el.scrollHeight > lh * satirSiniri + 2);
      }
    };
    olc();
    if (typeof ResizeObserver === "undefined") return;
    const obs = new ResizeObserver(olc);
    obs.observe(el);
    return () => obs.disconnect();
  }, [metin, satirSiniri, acik]);

  const clampSinif =
    satirSiniri === 2
      ? "line-clamp-2"
      : satirSiniri === 3
        ? "line-clamp-3"
        : "line-clamp-4";

  return (
    <div className="min-w-0 w-full">
      <p
        ref={pRef}
        className={`min-w-0 w-full whitespace-pre-line break-words [overflow-wrap:anywhere] text-xs leading-relaxed text-slate-600 dark:text-stone-300 ${
          !acik ? clampSinif : ""
        } ${sinif}`}
      >
        {metin}
      </p>
      {tasiyor && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (onDegistir) onDegistir(!acik);
            else setIcAcik((v) => !v);
          }}
          className="mt-1 text-[11px] font-bold text-[#EA580C] transition-transform active:scale-95"
        >
          {acik ? "Daha az göster" : "Devamını gör"}
        </button>
      )}
    </div>
  );
}
