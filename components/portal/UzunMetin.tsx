"use client";

import { useState } from "react";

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
  satirSiniri?: 2 | 4;
}) {
  const [icAcik, setIcAcik] = useState(false);
  const acik = disAcik !== undefined ? disAcik : icAcik;
  const uzunMu =
    satirSiniri === 2
      ? metin.length > 85 || metin.split("\n").length > 2
      : metin.length > 160 || metin.split("\n").length > 4;
  return (
    <div className="min-w-0 w-full">
      <p
        className={`min-w-0 w-full whitespace-pre-line break-words [overflow-wrap:anywhere] text-xs leading-relaxed text-slate-600 dark:text-stone-300 ${
          !acik ? (satirSiniri === 2 ? "line-clamp-2" : "line-clamp-4") : ""
        } ${sinif}`}
      >
        {metin}
      </p>
      {uzunMu && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (onDegistir) onDegistir(!acik);
            else setIcAcik((v) => !v);
          }}
          className="mt-1 text-[11px] font-bold text-[#EA580C]"
        >
          {acik ? "Daralt" : "Devamını Oku"}
        </button>
      )}
    </div>
  );
}
