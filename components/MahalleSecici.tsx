"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, MapPin } from "lucide-react";
import {
  gecerliMahalleMi,
  KULLANICI_MAHALLE_STORAGE_KEY,
  MAHALLELER,
  oneSignalMahalleEtiketiGuncelle,
  type MahalleId,
} from "@/lib/mahalleler";

export default function MahalleSecici({
  aktifMahalle,
}: {
  aktifMahalle: MahalleId;
}) {
  const router = useRouter();
  const [acik, setAcik] = useState(false);
  const kapsayiciRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const urlMahalle = params.get("mahalle");
      if (gecerliMahalleMi(urlMahalle)) {
        window.localStorage.setItem(KULLANICI_MAHALLE_STORAGE_KEY, urlMahalle);
        return;
      }
      const kayitli = window.localStorage.getItem(KULLANICI_MAHALLE_STORAGE_KEY);
      if (gecerliMahalleMi(kayitli) && kayitli !== aktifMahalle) {
        params.set("mahalle", kayitli);
        router.replace(`/?${params.toString()}`);
      }
    } catch {
      // yoksay
    }
  }, [aktifMahalle, router]);

  useEffect(() => {
    if (!acik) return;
    const kapat = (e: MouseEvent) => {
      if (kapsayiciRef.current && !kapsayiciRef.current.contains(e.target as Node)) {
        setAcik(false);
      }
    };
    document.addEventListener("mousedown", kapat);
    return () => document.removeEventListener("mousedown", kapat);
  }, [acik]);

  const sec = (id: MahalleId) => {
    setAcik(false);
    try {
      window.localStorage.setItem(KULLANICI_MAHALLE_STORAGE_KEY, id);
    } catch {
      // yoksay
    }
    oneSignalMahalleEtiketiGuncelle(id);
    if (id === aktifMahalle) return;
    const params = new URLSearchParams(window.location.search);
    if (id === "bulgurlu") {
      params.delete("mahalle");
    } else {
      params.set("mahalle", id);
    }
    const qs = params.toString();
    router.push(qs ? `/?${qs}` : "/");
  };

  const aktifBilgi = MAHALLELER.find((m) => m.id === aktifMahalle) ?? MAHALLELER[0];

  return (
    <div ref={kapsayiciRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setAcik((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={acik}
        aria-label="Mahalle seç"
        className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-white/90 bg-white px-2.5 py-1.5 text-xs font-bold text-[#143d2c] shadow-md transition-colors hover:bg-orange-50 active:scale-95 sm:gap-1.5 sm:px-3.5 sm:text-sm dark:border-white/15 dark:text-white dark:hover:bg-[#1e2f27]"
      >
        <MapPin className="h-3.5 w-3.5 shrink-0 text-orange-500 sm:h-4 sm:w-4" />
        <span>{aktifBilgi.kisa}</span>
        <ChevronDown className={`h-3.5 w-3.5 shrink-0 text-[#143d2c]/80 transition-transform sm:h-4 sm:w-4 dark:text-white/75 ${acik ? "rotate-180" : ""}`} />
      </button>

      {acik && (
        <div
          role="listbox"
          aria-label="Mahalleler"
          className="absolute right-0 top-10 z-50 min-w-[152px] overflow-hidden rounded-2xl border border-[#EAE5DC] bg-white p-1 text-stone-800 shadow-xl dark:border-white/10 dark:bg-[#16221C] dark:text-[#FAF8F5]"
        >
          {MAHALLELER.map((m) => {
            const secili = m.id === aktifMahalle;
            return (
              <button
                key={m.id}
                type="button"
                role="option"
                aria-selected={secili}
                onClick={() => sec(m.id)}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold transition ${
                  secili
                    ? "bg-[#1B4332] text-white dark:bg-[#EA580C]"
                    : "hover:bg-[#FAF8F5] dark:hover:bg-white/10"
                }`}
              >
                <span>{m.kisa}</span>
                {secili && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
