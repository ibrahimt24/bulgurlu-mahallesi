"use client";

import { Camera, ChevronRight, MessageCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { waLink, type Sponsor } from "@/lib/types";

export default function SponsorKarti({
  s,
  onIncele,
}: {
  s: Sponsor;
  onIncele?: () => void;
}) {
  const tikla = (hedef: string) => {
    createClient()
      .rpc("increment_sponsor_click", { sponsor_id: s.id })
      .then(
        () => {},
        () => {}
      );
    window.open(hedef, "_blank", "noopener,noreferrer");
  };
  const wa = waLink(s.whatsapp_no) ?? `https://wa.me/${s.whatsapp_no.replace(/\D/g, "")}`;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onIncele?.()}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onIncele?.();
        }
      }}
      className="relative flex w-full cursor-pointer flex-row items-center gap-3 rounded-2xl border border-slate-200/90 bg-white p-2.5 shadow-sm transition active:scale-[0.99]"
    >
      <span className="pointer-events-none absolute right-3 top-2 text-[9px] font-semibold uppercase tracking-wider text-slate-400">
        Sponsorlu
      </span>

      <div className="h-[72px] w-[72px] shrink-0 overflow-hidden rounded-xl bg-gumus-koyu">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={s.gorsel_url}
          alt={s.firma_adi}
          loading="lazy"
          className="h-full w-full object-cover"
        />
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="line-clamp-1 pr-14 text-sm font-bold text-slate-900">
          {s.firma_adi}
        </p>

        <span className="line-clamp-1 w-fit max-w-full rounded-md border border-orange-200/80 bg-orange-50 px-2 py-0.5 text-[11px] font-medium text-orange-800">
          {s.kisa_etiket || "Mahallemizin İşletmesi"}
        </span>

        <div
          className="mt-0.5 flex flex-wrap items-center gap-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => tikla(wa)}
            className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2.5 py-0.5 text-[11px] font-semibold text-white transition hover:bg-slate-800 active:scale-95"
          >
            <MessageCircle size={11} /> WhatsApp
          </button>
          <button
            type="button"
            onClick={() => tikla(s.instagram_url)}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-100 active:scale-95"
          >
            <Camera size={11} /> Instagram
          </button>
        </div>
      </div>

      <ChevronRight size={16} className="shrink-0 self-center text-slate-400" />
    </div>
  );
}
