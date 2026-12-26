import { Cloud, Moon, Sun, CloudRain, Snowflake } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { aktifNobetTarihiIstanbul, canliNobetciEczaneleriGetir } from "@/lib/nobetciEczane";
import { uskudarBelediyesiHaberleriniGetir } from "@/lib/uskudarHaberler";
import {
  bugunIstanbul,
  type Duyuru, type Esnaf, type HaritaNoktasi, type ImportantPlace, type MahalleHikayesi, type NeighborhoodNews, type NobetciEczane, type OnayliIhbar,
} from "@/lib/types";
import PushButton from "@/components/PushButton";
import ThemeToggle from "@/components/ThemeToggle";
import HeaderGreeting from "@/components/HeaderGreeting";
import PortalClient from "@/components/PortalClient";
import MahalleSecici from "@/components/MahalleSecici";
import type { OzelKart } from "@/components/admin/OzelKartYonetimi";
import {
  eczaneleriMesafeyeGoreSirala,
  gecerliMahalleMi,
  VARSAYILAN_MAHALLE,
  type MahalleId,
} from "@/lib/mahalleler";

export const dynamic = "force-dynamic";
export const revalidate = 0;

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
async function havaDurumu(): Promise<{ sicaklik: number; kod: number; gunduzMu: boolean } | null> {
  try {
    const r = await fetch(
      "https://api.open-meteo.com/v1/forecast?latitude=41.0155&longitude=29.0765&current=temperature_2m,weather_code,is_day&timezone=Europe%2FIstanbul",
      { next: { revalidate: 1800 }, signal: AbortSignal.timeout(2500) }
    );
    if (!r.ok) return null;
    const j = await r.json();
    return {
      sicaklik: Math.round(j.current.temperature_2m),
      kod: j.current.weather_code,
      gunduzMu: j.current.is_day === 1,
    };
  } catch {
    return null;
  }
}

function istanbulGeceMi(tarihMs: number): boolean {
  const parcalar = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Europe/Istanbul",
  }).formatToParts(new Date(tarihMs));
  const saat = Number(parcalar.find((p) => p.type === "hour")?.value ?? 12);
  const dakika = Number(parcalar.find((p) => p.type === "minute")?.value ?? 0);
  const toplamDk = saat * 60 + dakika;
  return toplamDk >= 18 * 60 || toplamDk < 6 * 60 + 30;
}

function HavaIkon({ kod, gece }: { kod: number; gece: boolean }) {
  if (kod === 0 || kod === 1 || (gece && kod === 2)) {
    return gece ? (
      <Moon className="h-3 w-3 shrink-0 text-amber-200" />
    ) : (
      <Sun className="h-3 w-3 shrink-0 text-amber-300" />
    );
  }
  if ((kod >= 51 && kod <= 67) || (kod >= 80 && kod <= 82) || kod >= 95) return <CloudRain className="h-3 w-3 shrink-0 text-sky-300" />;
  if (kod >= 71 && kod <= 77) return <Snowflake className="h-3 w-3 shrink-0 text-sky-200" />;
  return <Cloud className="h-3 w-3 shrink-0 text-slate-300" />;
}

export default async function Home({
  searchParams,
}: {
  searchParams?: Promise<{ mahalle?: string | string[] }>;
}) {
  const params = searchParams ? await searchParams : {};
  const hamMahalle = Array.isArray(params.mahalle) ? params.mahalle[0] : params.mahalle;
  const aktifMahalle: MahalleId = gecerliMahalleMi(hamMahalle) ? hamMahalle : VARSAYILAN_MAHALLE;

  let supabase: Awaited<ReturnType<typeof createClient>> | null = null;
  try {
    supabase = await createClient();
  } catch (err) {
    console.error("[page] Supabase istemcisi oluşturulamadı:", err);
  }
  const simdiMs = Date.now();
  const bugun = bugunIstanbul();
  const nobetTarihi = aktifNobetTarihiIstanbul(simdiMs);
  const simdi = new Date(simdiMs).toISOString();

  const [hava, canliEczaneSonuc, [duyurular, eczaneler, esnaf, sponsorlar, noktalar, onemliNoktalar, ihbarlar, hikayeler, haberler, ozelKart]] = await Promise.all([
    havaDurumu(),
    canliNobetciEczaneleriGetir().catch((err) => {
      console.error("[page] Canlı nöbetçi eczane API hatası:", err);
      return { kaynak: "bos" as const, nobetTarihi, liste: [] as NobetciEczane[] };
    }),
    supabase
      ? Promise.all([
          guvenli<Duyuru>(
            "duyurular",
            supabase
              .from("duyurular")
              .select("*")
              .eq("aktif_mi", true)
              .in("mahalle_id", [aktifMahalle, "ortak"])
              .or(`bitis_zamani.is.null,bitis_zamani.gt.${simdi}`)
              .order("created_at", { ascending: false })
          ),
          guvenli<NobetciEczane>(
            "nobetci_eczaneler",
            supabase
              .from("nobetci_eczaneler")
              .select("*")
              .eq("nobet_tarihi", nobetTarihi)
              .order("mahalle")
          ),
          guvenli<Esnaf>(
            "esnaf_rehberi",
            supabase
              .from("esnaf_rehberi")
              .select("*")
              .eq("aktif_mi", true)
              .eq("mahalle_id", aktifMahalle)
              .order("sira_no", { ascending: true, nullsFirst: false })
              .order("created_at", { ascending: false })
          ),
          Promise.resolve([] as Esnaf[]),
          guvenli<HaritaNoktasi>(
            "harita_noktalari",
            supabase
              .from("harita_noktalari")
              .select("*")
              .eq("aktif_mi", true)
              .eq("mahalle_id", aktifMahalle)
              .order("ad")
          ),
          guvenli<ImportantPlace>(
            "important_places",
            supabase
              .from("important_places")
              .select("*")
              .eq("is_active", true)
              .in("mahalle_id", [aktifMahalle, "ortak"])
              .order("name")
          ),
          guvenli<OnayliIhbar>(
            "onayli_ihbarlar",
            supabase
              .from("onayli_ihbarlar")
              .select("*")
              .eq("mahalle_id", aktifMahalle)
              .order("created_at", { ascending: false })
              .limit(30)
          ),
          guvenli<MahalleHikayesi>(
            "mahalle_hikayeleri",
            supabase
              .from("mahalle_hikayeleri")
              .select("*")
              .eq("onayli", true)
              .eq("mahalle_id", aktifMahalle)
              .gt("yayin_bitis", simdi)
              .order("created_at", { ascending: true })
          ),
          guvenli<NeighborhoodNews>(
            "neighborhood_news",
            supabase
              .from("neighborhood_news")
              .select("*")
              .eq("is_active", true)
              .in("mahalle_id", [aktifMahalle, "ortak"])
              .order("sort_order", { ascending: true })
              .order("created_at", { ascending: false })
              .limit(5)
          ),
          (async (): Promise<OzelKart | null> => {
            try {
              const { data, error } = await supabase
                .from("ozel_kart")
                .select("id, mahalle_id, aktif, baslik, gorsel_url, updated_at")
                .eq("mahalle_id", aktifMahalle)
                .maybeSingle();
              if (error) return null;
              return (data as OzelKart | null) ?? null;
            } catch {
              return null;
            }
          })(),
        ])
      : Promise.resolve([[], [], [], [], [], [], [], [], [], null] as [
          Duyuru[],
          NobetciEczane[],
          Esnaf[],
          Esnaf[],
          HaritaNoktasi[],
          ImportantPlace[],
          OnayliIhbar[],
          MahalleHikayesi[],
          NeighborhoodNews[],
          OzelKart | null,
        ]),
  ]);

  const tazeEczaneler = eczaneleriMesafeyeGoreSirala(
    canliEczaneSonuc.liste.length > 0 ? canliEczaneSonuc.liste : eczaneler,
    aktifMahalle
  );
  const kalanHaberSlot = Math.max(0, 5 - haberler.length);
  const belediyeHaberleri =
    kalanHaberSlot > 0 ? await uskudarBelediyesiHaberleriniGetir(kalanHaberSlot) : [];
  const birlesikHaberler = [...haberler, ...belediyeHaberleri].slice(0, 5);
  const heroSponsorlar = esnaf
    .filter((e) => e.hero_goster === true && (!e.hero_bitis_tarihi || e.hero_bitis_tarihi >= bugun))
    .sort((a, b) => {
      const aSira = a.hero_sira_no ?? Number.MAX_SAFE_INTEGER;
      const bSira = b.hero_sira_no ?? Number.MAX_SAFE_INTEGER;
      if (aSira !== bSira) return aSira - bSira;
      return +new Date(b.created_at) - +new Date(a.created_at);
    })
    .slice(0, 5);

  const tarih = new Intl.DateTimeFormat("tr-TR", {
    day: "numeric",
    month: "long",
    timeZone: "Europe/Istanbul",
  }).format(new Date(simdiMs));
  const kisaTarih = new Intl.DateTimeFormat("tr-TR", {
    day: "numeric",
    month: "short",
    timeZone: "Europe/Istanbul",
  }).format(new Date(simdiMs));

  const geceMi = hava ? !hava.gunduzMu || istanbulGeceMi(simdiMs) : istanbulGeceMi(simdiMs);

  return (
    <div className="mx-auto min-h-screen w-full max-w-lg bg-[#FAF8F5] dark:bg-[#0f1a15]">
      {/* Kompakt Mobil Üst Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-2 rounded-b-3xl bg-[#1B4332] px-3 py-2 text-white shadow-[0_6px_24px_rgba(27,67,50,0.22)] sm:gap-2.5 sm:px-4">
        <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center sm:h-10 sm:w-10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icons/logo-header.webp"
              alt="Bulgurlu Mahallesi"
              className="h-full w-full scale-[1.2] object-contain"
            />
          </div>
          <div className="flex min-w-0 flex-1 flex-col">
            <h1 className="truncate text-[14px] font-bold leading-tight sm:text-[15px]">
              <HeaderGreeting />
            </h1>
            <div
              suppressHydrationWarning
              className="mt-0.5 inline-flex h-[22px] w-fit max-w-full items-center gap-1 overflow-hidden whitespace-nowrap rounded-full border border-white/10 bg-white/10 px-2 py-0.5 text-[10.5px] font-medium leading-none tracking-tight text-[#FAF8F5]/85 sm:gap-1.5 sm:px-2.5 sm:text-[11px]"
            >
              {hava ? (
                <span className="flex shrink-0 items-center gap-1 font-semibold tabular-nums">
                  <HavaIkon kod={hava.kod} gece={geceMi} />
                  {hava.sicaklik}°C
                </span>
              ) : (
                <span className="shrink-0">—</span>
              )}
              <span className="shrink-0 text-white/40">·</span>
              <span className="truncate tabular-nums sm:hidden">{kisaTarih}</span>
              <span className="hidden tabular-nums sm:inline">{tarih}</span>
            </div>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <MahalleSecici aktifMahalle={aktifMahalle} />
          <PushButton sonDuyuruTarihi={duyurular[0]?.created_at ?? null} aktifMahalle={aktifMahalle} />
          <ThemeToggle />
        </div>
      </header>

      <PortalClient
        aktifMahalle={aktifMahalle}
        duyurular={duyurular}
        eczaneler={tazeEczaneler}
        esnaf={esnaf}
        sponsorlar={heroSponsorlar}
        noktalar={noktalar}
        onemliNoktalar={onemliNoktalar}
        ihbarlar={ihbarlar}
        hikayeler={hikayeler}
        haberler={birlesikHaberler}
        ozelKart={ozelKart}
        simdiMs={simdiMs}
        bugun={bugun}
      />
    </div>
  );
}
