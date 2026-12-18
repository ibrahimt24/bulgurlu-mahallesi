"use client";

import { useCallback, useEffect, useState } from "react";
import { LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import AdminOzet from "./AdminOzet";
import DuyurularYonetimi from "./DuyurularYonetimi";
import EczanelerYonetimi from "./EczanelerYonetimi";
import EsnafYonetimi from "./EsnafYonetimi";
import GeriBildirimlerYonetimi from "./GeriBildirimlerYonetimi";
import GuncellemelerYonetimi from "./GuncellemelerYonetimi";
import HaberlerYonetimi from "./HaberlerYonetimi";
import HaritaNoktalariYonetimi from "./HaritaNoktalariYonetimi";
import HikayelerYonetimi from "./HikayelerYonetimi";
import IhbarlarYonetimi from "./IhbarlarYonetimi";
import OnemliNoktalarYonetimi from "./OnemliNoktalarYonetimi";
import SponsorlarYonetimi from "./SponsorlarYonetimi";
import { SEKMELER, type Sekme } from "./types";

export default function AdminPanel({ email }: { email: string }) {
  const [sekme, setSekme] = useState<Sekme>("ozet");
  const [bekleyenBildirim, setBekleyenBildirim] = useState(0);

  const bildirimSayisiYenile = useCallback(async () => {
    const { data } = await createClient().from("geri_bildirimler").select("id, okundu, durum");
    if (!data) return;
    const bekleyen = data.filter((g: { okundu?: boolean; durum?: string | null }) => g.durum !== "cozuldu" && !g.okundu).length;
    setBekleyenBildirim(bekleyen);
  }, []);

  useEffect(() => {
    bildirimSayisiYenile();
  }, [bildirimSayisiYenile]);

  const cikis = async () => {
    await createClient().auth.signOut();
    window.location.href = "/admin/login";
  };

  return (
    <main className="mx-auto min-h-screen max-w-lg bg-gumus pb-16">
      <header className="flex items-center justify-between bg-lacivert px-4 py-3 text-white">
        <div className="min-w-0">
          <h1 className="text-base font-extrabold uppercase tracking-wide">Yönetici Paneli</h1>
          <p className="truncate text-[11px] text-white/60">Bulgurlu Mahallesi · {email}</p>
        </div>
        <button onClick={cikis} className="flex items-center gap-1 rounded-lg bg-white/10 px-3 py-1.5 text-sm"><LogOut size={14} /> Çıkış</button>
      </header>
      <nav className="sticky top-0 z-[1100] flex gap-1.5 overflow-x-auto bg-gumus px-3 py-2 shadow-sm [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {SEKMELER.map(([k, ad]) => (
          <button key={k} onClick={() => setSekme(k)} className={`inline-flex items-center whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-semibold ${sekme === k ? "bg-vurgu text-white" : "bg-white text-lacivert"}`}>
            <span>{ad}</span>
            {k === "geri_bildirimler" && bekleyenBildirim > 0 && (
              <span className={`ml-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold ${sekme === k ? "bg-white text-vurgu" : "bg-red-600 text-white"}`}>
                {bekleyenBildirim}
              </span>
            )}
          </button>
        ))}
      </nav>
      <div className="space-y-4 p-4">
        {sekme === "ozet" && <AdminOzet git={setSekme} />}
        {sekme === "duyurular" && <DuyurularYonetimi />}
        {sekme === "haberler" && <HaberlerYonetimi />}
        {sekme === "ihbarlar" && <IhbarlarYonetimi />}
        {sekme === "hikayeler" && <HikayelerYonetimi />}
        {sekme === "eczaneler" && <EczanelerYonetimi />}
        {sekme === "esnaf" && <EsnafYonetimi />}
        {sekme === "sponsorlar" && <SponsorlarYonetimi />}
        {sekme === "harita" && <HaritaNoktalariYonetimi />}
        {sekme === "onemli_noktalar" && <OnemliNoktalarYonetimi />}
        {sekme === "guncellemeler" && <GuncellemelerYonetimi />}
        {sekme === "geri_bildirimler" && <GeriBildirimlerYonetimi onDegisim={bildirimSayisiYenile} />}
      </div>
    </main>
  );
}
