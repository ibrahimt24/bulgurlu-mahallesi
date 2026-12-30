"use client";

import { useCallback, useEffect, useState } from "react";
import { LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { duzeltmeTalebiMi, gordumBilgisiMi } from "@/lib/ihbarYardimci";
import {
  ADMIN_MAHALLE_STORAGE_KEY,
  gecerliMahalleMi,
  MAHALLELER,
  VARSAYILAN_MAHALLE,
  type MahalleId,
} from "@/lib/mahalleler";
import AdminOzet from "./AdminOzet";
import AdminPwaInstallBar from "./AdminPwaInstallBar";
import DuyurularYonetimi from "./DuyurularYonetimi";
import EczanelerYonetimi from "./EczanelerYonetimi";
import EsnafYonetimi from "./EsnafYonetimi";
import EsnafSistemiYonetimi from "./esnaf-sistemi/EsnafSistemiYonetimi";
import GeriBildirimlerYonetimi from "./GeriBildirimlerYonetimi";
import GuncellemelerYonetimi from "./GuncellemelerYonetimi";
import HaberlerYonetimi from "./HaberlerYonetimi";
import HaritaNoktalariYonetimi from "./HaritaNoktalariYonetimi";
import HikayelerYonetimi from "./HikayelerYonetimi";
import IhbarlarYonetimi from "./IhbarlarYonetimi";
import OnemliNoktalarYonetimi from "./OnemliNoktalarYonetimi";
import { SEKMELER, type Sekme } from "./types";

export default function AdminPanel({ email }: { email: string }) {
  const [sekme, setSekme] = useState<Sekme>("ozet");
  const [aktifMahalle, setAktifMahalle] = useState<MahalleId>(VARSAYILAN_MAHALLE);
  const [bekleyenBildirim, setBekleyenBildirim] = useState(0);
  const [ihbarRozetSayisi, setIhbarRozetSayisi] = useState(0);
  const [ihbarDetay, setIhbarDetay] = useState({ ihbar: 0, mesaj: 0 });
  const [hikayeRozetSayisi, setHikayeRozetSayisi] = useState(0);

  useEffect(() => {
    try {
      const kayitli = window.localStorage.getItem(ADMIN_MAHALLE_STORAGE_KEY);
      if (gecerliMahalleMi(kayitli)) {
        setAktifMahalle(kayitli);
      }
    } catch {
      // yoksay
    }
  }, []);

  const mahalleDegistir = (m: MahalleId) => {
    setAktifMahalle(m);
    try {
      window.localStorage.setItem(ADMIN_MAHALLE_STORAGE_KEY, m);
    } catch {
      // yoksay
    }
  };

  const bildirimSayisiYenile = useCallback(async () => {
    const { data } = await createClient()
      .from("geri_bildirimler")
      .select("id, okundu, durum")
      .eq("mahalle_id", aktifMahalle);
    if (!data) return;
    const bekleyen = data.filter((g: { okundu?: boolean; durum?: string | null }) => g.durum !== "cozuldu" && !g.okundu).length;
    setBekleyenBildirim(bekleyen);
  }, [aktifMahalle]);

  const rozetleriYenile = useCallback(async () => {
    const db = createClient();
    const [ihbarRes, mesajRes, mahalleHikayeRes, haritaHikayeRes] = await Promise.all([
      db.from("ihbarlar").select("id, durum, aciklama").eq("mahalle_id", aktifMahalle),
      db.from("ilan_mesajlari").select("id, ana_ihbar_id").eq("okundu_mu", false).eq("mahalle_id", aktifMahalle),
      db.from("mahalle_hikayeleri").select("*", { count: "exact", head: true }).eq("onayli", false).eq("mahalle_id", aktifMahalle),
      db.from("harita_hikayeleri").select("*", { count: "exact", head: true }).eq("durum", "beklemede").eq("mahalle_id", aktifMahalle),
    ]);

    const gecerliIhbarIdSet = new Set<string>();
    let bekleyenIhbarSayisi = 0;
    if (Array.isArray(ihbarRes.data)) {
      for (const row of ihbarRes.data as { id: string; durum?: string | null; aciklama?: string | null }[]) {
        if (gordumBilgisiMi(row.aciklama) || duzeltmeTalebiMi(row.aciklama)) continue;
        gecerliIhbarIdSet.add(row.id);
        if (row.durum === "bekliyor") bekleyenIhbarSayisi += 1;
      }
    }

    const okunmamisMesajSayisi = Array.isArray(mesajRes.data)
      ? mesajRes.data.filter(
          (row: { ana_ihbar_id: string }) =>
            gecerliIhbarIdSet.size === 0 || gecerliIhbarIdSet.has(row.ana_ihbar_id)
        ).length
      : 0;
    setIhbarDetay({ ihbar: bekleyenIhbarSayisi, mesaj: okunmamisMesajSayisi });
    setIhbarRozetSayisi(bekleyenIhbarSayisi + okunmamisMesajSayisi);

    const bekleyenHikayeSayisi = (mahalleHikayeRes.count ?? 0) + (haritaHikayeRes.count ?? 0);
    setHikayeRozetSayisi(bekleyenHikayeSayisi);
  }, [aktifMahalle]);

  useEffect(() => {
    bildirimSayisiYenile();
  }, [bildirimSayisiYenile]);

  useEffect(() => {
    rozetleriYenile();
  }, [rozetleriYenile]);

  useEffect(() => {
    let iptal = false;
    const supabase = createClient();
    let timer: ReturnType<typeof setTimeout> | null = null;
    let kanal: ReturnType<typeof supabase.channel> | null = null;

    const tetikle = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        if (!iptal) {
          rozetleriYenile();
          bildirimSayisiYenile();
        }
      }, 250);
    };

    const baglan = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (data.session?.access_token) {
          await supabase.realtime.setAuth(data.session.access_token);
        }
      } catch {
        // yoksay
      }
      if (iptal) return;

      kanal = supabase
        .channel("admin-panel-rozetler-realtime")
        .on("postgres_changes", { event: "*", schema: "public", table: "ihbarlar" }, tetikle)
        .on("postgres_changes", { event: "*", schema: "public", table: "ilan_mesajlari" }, tetikle)
        .on("postgres_changes", { event: "*", schema: "public", table: "mahalle_hikayeleri" }, tetikle)
        .on("postgres_changes", { event: "*", schema: "public", table: "harita_hikayeleri" }, tetikle)
        .on("postgres_changes", { event: "*", schema: "public", table: "geri_bildirimler" }, tetikle)
        .subscribe();
    };

    baglan();

    const { data: authSub } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.access_token) {
        try {
          await supabase.realtime.setAuth(session.access_token);
        } catch {
          // yoksay
        }
        tetikle();
      }
    });

    return () => {
      iptal = true;
      if (timer) clearTimeout(timer);
      authSub.subscription.unsubscribe();
      if (kanal) supabase.removeChannel(kanal);
    };
  }, [rozetleriYenile, bildirimSayisiYenile]);

  const cikis = async () => {
    await createClient().auth.signOut();
    window.location.href = "/admin/login";
  };

  return (
    <main className="mx-auto min-h-screen max-w-lg bg-gumus pb-16">
      <AdminPwaInstallBar />
      <header className="flex items-center justify-between bg-lacivert px-4 py-3 text-white">
        <div className="min-w-0">
          <h1 className="text-base font-extrabold uppercase tracking-wide">Yönetici Paneli</h1>
          <p className="truncate text-[11px] text-white/60">
            {MAHALLELER.find((m) => m.id === aktifMahalle)?.etiket ?? "Bulgurlu Mahallesi"} · {email}
          </p>
        </div>
        <button onClick={cikis} className="flex items-center gap-1 rounded-lg bg-white/10 px-3 py-1.5 text-sm"><LogOut size={14} /> Çıkış</button>
      </header>
      <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 bg-white px-3 py-2">
        <span className="text-xs font-bold uppercase tracking-wide text-slate-600">Aktif Mahalle</span>
        <div className="inline-flex rounded-full bg-gumus p-0.5" role="group" aria-label="Aktif Mahalle">
          {MAHALLELER.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => mahalleDegistir(m.id)}
              aria-pressed={aktifMahalle === m.id}
              className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                aktifMahalle === m.id
                  ? "bg-lacivert text-white shadow-sm"
                  : "text-slate-600 hover:text-lacivert"
              }`}
            >
              {m.kisa}
            </button>
          ))}
        </div>
      </div>
      <nav className="sticky top-0 z-[1100] flex gap-1.5 overflow-x-auto bg-gumus px-3 py-2 shadow-sm [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {SEKMELER.map(([k, ad]) => (
          <button key={k} onClick={() => setSekme(k)} className={`inline-flex items-center whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-semibold ${sekme === k ? "bg-vurgu text-white" : "bg-white text-lacivert"}`}>
            <span>{ad}</span>
            {k === "ihbarlar" && ihbarRozetSayisi > 0 && (
              <span
                title={`${ihbarDetay.ihbar} bekleyen ihbar, ${ihbarDetay.mesaj} okunmamış mesaj`}
                className={`ml-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold tabular-nums bg-red-600 text-white ${sekme === k ? "ring-2 ring-white" : ""}`}
              >
                {ihbarRozetSayisi}
              </span>
            )}
            {k === "hikayeler" && hikayeRozetSayisi > 0 && (
              <span className={`ml-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold tabular-nums bg-red-600 text-white ${sekme === k ? "ring-2 ring-white" : ""}`}>
                {hikayeRozetSayisi}
              </span>
            )}
            {k === "geri_bildirimler" && bekleyenBildirim > 0 && (
              <span className={`ml-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold ${sekme === k ? "bg-white text-vurgu" : "bg-red-600 text-white"}`}>
                {bekleyenBildirim}
              </span>
            )}
          </button>
        ))}
      </nav>
      <div className="space-y-4 p-4">
        {sekme === "ozet" && <AdminOzet aktifMahalle={aktifMahalle} git={setSekme} onSayacDegisti={rozetleriYenile} />}
        {sekme === "duyurular" && <DuyurularYonetimi aktifMahalle={aktifMahalle} />}
        {sekme === "haberler" && <HaberlerYonetimi aktifMahalle={aktifMahalle} />}
        {sekme === "ihbarlar" && <IhbarlarYonetimi aktifMahalle={aktifMahalle} onSayacDegisti={rozetleriYenile} />}
        {sekme === "hikayeler" && <HikayelerYonetimi aktifMahalle={aktifMahalle} />}
        {sekme === "eczaneler" && <EczanelerYonetimi />}
        {sekme === "esnaf" && <EsnafYonetimi aktifMahalle={aktifMahalle} />}
        {sekme === "esnaf_sistemi" && <EsnafSistemiYonetimi aktifMahalle={aktifMahalle} />}
        {sekme === "harita" && <HaritaNoktalariYonetimi aktifMahalle={aktifMahalle} />}
        {sekme === "onemli_noktalar" && <OnemliNoktalarYonetimi aktifMahalle={aktifMahalle} />}
        {sekme === "guncellemeler" && <GuncellemelerYonetimi aktifMahalle={aktifMahalle} />}
        {sekme === "geri_bildirimler" && <GeriBildirimlerYonetimi aktifMahalle={aktifMahalle} onDegisim={bildirimSayisiYenile} />}
      </div>
    </main>
  );
}
