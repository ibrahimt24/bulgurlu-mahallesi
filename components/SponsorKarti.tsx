"use client";

import { MessageCircle, Camera } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { waLink, type Sponsor } from "@/lib/types";

export default function SponsorKarti({ s }: { s: Sponsor }) {
  const tikla = (hedef: string) => {
    createClient().rpc("increment_sponsor_click", { sponsor_id: s.id }).then(() => {}, () => {});
    window.open(hedef, "_blank", "noopener,noreferrer");
  };
  const wa = waLink(s.whatsapp_no) ?? `https://wa.me/${s.whatsapp_no.replace(/\D/g, "")}`;

  return (
    <div className="w-72 shrink-0 snap-start overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
      <div className="relative h-40 w-full bg-gumus-koyu">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={s.gorsel_url} alt={s.firma_adi} loading="lazy" className="h-full w-full object-cover" />
        {s.kisa_etiket && (
          <span className="absolute left-2 top-2 rounded-full bg-vurgu px-2.5 py-1 text-xs font-semibold text-white shadow">
            {s.kisa_etiket}
          </span>
        )}
      </div>
      <div className="p-3">
        <p className="truncate font-semibold text-lacivert">{s.firma_adi}</p>
        <div className="mt-2 flex gap-2">
          <button onClick={() => tikla(wa)} className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-green-600 py-2 text-sm font-semibold text-white active:scale-95">
            <MessageCircle size={15} /> WhatsApp
          </button>
          <button onClick={() => tikla(s.instagram_url)} className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-lacivert py-2 text-sm font-semibold text-white active:scale-95">
            <Camera size={15} /> Instagram
          </button>
        </div>
      </div>
    </div>
  );
}
