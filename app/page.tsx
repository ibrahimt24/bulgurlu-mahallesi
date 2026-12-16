import { Cloud, Sun, CloudRain, Snowflake } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import {
  bugunIstanbul,
  type Duyuru, type Esnaf, type HaritaNoktasi, type MahalleHikayesi, type NobetciEczane, type OnayliIhbar, type Sponsor,
} from "@/lib/types";
import PushButton from "@/components/PushButton";
import PortalClient from "@/components/PortalClient";

export const dynamic = "force-dynamic";

/** Sorguyu çalıştırır; hata (dönen veya fırlatılan) terminale net yazılır, sayfa boş liste ile devam eder. */
async function guvenli<T>(
  ad: string,
  sorgu: PromiseLike<{ data: T[] | null; error: { message: string; code?: string; hint?: string | null } | null }>
): Promise<T[]> {
  try {
    const { data, error } = await sorgu;
    if (error) {
      const tabloYok = error.code === "PGRST205" || error.code === "42P01";
      (tabloYok ? console.warn : console.error)(
        `[page] "${ad}" sorgusu hata döndürdü: ${error.message} (code: ${error.code ?? "-"}${error.hint ? `, ipucu: ${error.hint}` : ""})`
      );
      return [];
    }
    return data ?? [];
  } catch (err) {
    console.error(`[page] "${ad}" sorgusu çalıştırılamadı (ağ/URL/anahtar hatası olabilir):`, err);
    return [];
  }
}

/** Open-Meteo (anahtarsız). Başarısız olursa null; sayfa çökmez. */
async function havaDurumu(): Promise<{ sicaklik: number; kod: number } | null> {
  try {
    const r = await fetch(
      "https://api.open-meteo.com/v1/forecast?latitude=41.0155&longitude=29.0765&current=temperature_2m,weather_code&timezone=Europe%2FIstanbul",
      { next: { revalidate: 1800 }, signal: AbortSignal.timeout(2500) }
    );
    if (!r.ok) return null;
    const j = await r.json();
    return { sicaklik: Math.round(j.current.temperature_2m), kod: j.current.weather_code };
  } catch {
    return null;
  }
}

function HavaIkon({ kod }: { kod: number }) {
  if (kod === 0 || kod === 1) return <Sun size={14} className="text-amber-300" />;
  if ((kod >= 51 && kod <= 67) || (kod >= 80 && kod <= 82) || kod >= 95) return <CloudRain size={14} className="text-sky-300" />;
  if (kod >= 71 && kod <= 77) return <Snowflake size={14} className="text-sky-200" />;
  return <Cloud size={14} className="text-slate-300" />;
}

export default async function Home() {
  let supabase: Awaited<ReturnType<typeof createClient>> | null = null;
  try {
    supabase = await createClient();
  } catch (err) {
    console.error("[page] Supabase istemcisi oluşturulamadı:", err);
  }
  const simdiMs = Date.now();
  const bugun = bugunIstanbul();
  const simdi = new Date(simdiMs).toISOString();

  const [hava, [duyurular, eczaneler, esnaf, sponsorlar, noktalar, ihbarlar, hikayeler]] = await Promise.all([
    havaDurumu(),
    supabase
      ? Promise.all([
          guvenli<Duyuru>(
            "duyurular",
            supabase
              .from("duyurular")
              .select("*")
              .eq("aktif_mi", true)
              .or(`bitis_zamani.is.null,bitis_zamani.gt.${simdi}`)
              .order("created_at", { ascending: false })
          ),
          guvenli<NobetciEczane>(
            "nobetci_eczaneler",
            supabase.from("nobetci_eczaneler").select("*").eq("nobet_tarihi", bugun).order("mahalle")
          ),
          guvenli<Esnaf>(
            "esnaf_rehberi",
            supabase.from("esnaf_rehberi").select("*").eq("aktif_mi", true).order("sira_no")
          ),
          guvenli<Sponsor>(
            "sponsor_tanitimlar",
            supabase
              .from("sponsor_tanitimlar")
              .select("*")
              .eq("aktif_mi", true)
              .gte("bitis_tarihi", bugun)
              .order("sira_no")
              .limit(5) // maksimum 5 aktif sponsor
          ),
          guvenli<HaritaNoktasi>(
            "harita_noktalari",
            supabase.from("harita_noktalari").select("*").eq("aktif_mi", true).order("ad")
          ),
          guvenli<OnayliIhbar>(
            "onayli_ihbarlar",
            supabase.from("onayli_ihbarlar").select("*").order("created_at", { ascending: false }).limit(30)
          ),
          guvenli<MahalleHikayesi>(
            "mahalle_hikayeleri",
            supabase
              .from("mahalle_hikayeleri")
              .select("*")
              .eq("onayli", true)
              .gt("yayin_bitis", simdi)
              .order("created_at", { ascending: false })
          ),
        ])
      : Promise.resolve([[], [], [], [], [], [], []] as [
          Duyuru[],
          NobetciEczane[],
          Esnaf[],
          Sponsor[],
          HaritaNoktasi[],
          OnayliIhbar[],
          MahalleHikayesi[],
        ]),
  ]);

  const tarih = new Intl.DateTimeFormat("tr-TR", {
    day: "numeric",
    month: "short",
    timeZone: "Europe/Istanbul",
  }).format(new Date(simdiMs));

  return (
    <div className="mx-auto min-h-screen w-full max-w-lg bg-[#FAF8F5]">
      {/* Kompakt Mobil Üst Bar */}
      <header className="sticky top-0 z-30 flex items-center gap-3 rounded-b-3xl bg-[#1B4332] px-4 py-3 text-white shadow-[0_6px_24px_rgba(27,67,50,0.22)]">
        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/app-icon.png"
            alt="Bulgurlu Mahallesi"
            className="h-full w-full scale-125 object-cover"
          />
        </div>
        <div className="min-w-0 flex-1 leading-tight">
          <h1 className="truncate text-[15px] font-bold">Bulgurlu Mahallesi</h1>
          <p className="text-[11px] text-white/60">Üsküdar, İstanbul</p>
        </div>
        <PushButton />
        <div suppressHydrationWarning className="flex flex-col items-end rounded-xl bg-white/10 px-2.5 py-1 text-[11px] leading-tight">
          <span className="flex items-center gap-1 font-semibold">
            {hava ? (
              <>
                <HavaIkon kod={hava.kod} />
                {hava.sicaklik}°C
              </>
            ) : (
              "—"
            )}
          </span>
          <span className="text-white/60">{tarih}</span>
        </div>
      </header>

      <PortalClient
        duyurular={duyurular}
        eczaneler={eczaneler}
        esnaf={esnaf}
        sponsorlar={sponsorlar}
        noktalar={noktalar}
        ihbarlar={ihbarlar}
        hikayeler={hikayeler}
        simdiMs={simdiMs}
        bugun={bugun}
      />
    </div>
  );
}
