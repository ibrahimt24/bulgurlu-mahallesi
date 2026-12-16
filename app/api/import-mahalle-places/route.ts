import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/admin";
import type { ImportantPlaceCategory } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MERKEZ_LAT = 41.0155;
const MERKEZ_LNG = 29.0785;
const YARICAP_M = 2000;

const OVERPASS_SUNUCULAR = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
];

interface OverpassElement {
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

interface NominatimItem {
  name?: string;
  display_name?: string;
  lat: string;
  lon: string;
  address?: Record<string, string>;
  extratags?: Record<string, string>;
}

interface AdayNokta {
  name: string;
  category: ImportantPlaceCategory;
  address: string | null;
  phone: string | null;
  lat: number;
  lng: number;
}

const normAd = (s: string) =>
  s
    .toLocaleLowerCase("tr-TR")
    .replace(/\s+/g, " ")
    .trim();

function kategoriBelirle(tags: Record<string, string>): ImportantPlaceCategory | null {
  if (tags.amenity === "pharmacy") return "ECZANE";
  if (tags.amenity === "fuel") return "BENZINLIK";
  if (tags.office === "government" || tags.amenity === "townhall") return "MUHTARLIK";
  if (tags.amenity === "clinic" || tags.amenity === "doctors" || tags.healthcare === "centre") {
    return "SAGLIK_OCAGI";
  }
  return null;
}

async function nominatimFallbackCek(): Promise<AdayNokta[]> {
  const sorgular: [string, ImportantPlaceCategory][] = [
    ["eczane", "ECZANE"],
    ["aile sağlığı", "SAGLIK_OCAGI"],
    ["petrol", "BENZINLIK"],
    ["muhtarlık", "MUHTARLIK"],
  ];

  const sonuclar = await Promise.all(
    sorgular.map(async ([q, category]) => {
      try {
        const u = new URL("https://nominatim.openstreetmap.org/search");
        u.searchParams.set("format", "jsonv2");
        u.searchParams.set("addressdetails", "1");
        u.searchParams.set("extratags", "1");
        u.searchParams.set("limit", "20");
        u.searchParams.set("bounded", "1");
        u.searchParams.set("viewbox", "29.055,41.033,29.102,40.998");
        u.searchParams.set("q", q);

        const r = await fetch(u.toString(), {
          headers: { "User-Agent": "BulgurluMahallesiApp/1.0" },
          cache: "no-store",
          signal: AbortSignal.timeout(10000),
        });
        if (!r.ok) return [] as AdayNokta[];
        const items = (await r.json()) as NominatimItem[];
        if (!Array.isArray(items)) return [] as AdayNokta[];

        return items.flatMap((it) => {
          const name = (it.name || it.display_name?.split(",")[0] || "").trim();
          const lat = Number(it.lat);
          const lng = Number(it.lon);
          if (!name || !Number.isFinite(lat) || !Number.isFinite(lng)) return [];
          const addrParts = [
            it.address?.suburb || it.address?.neighbourhood,
            it.address?.road,
            it.address?.house_number ? `No:${it.address.house_number}` : null,
          ].filter(Boolean);
          const address = addrParts.length ? addrParts.join(", ") : null;
          const phone = (it.extratags?.phone || it.extratags?.["contact:phone"] || "").trim() || null;
          return [{ name, category, address, phone, lat, lng }];
        });
      } catch {
        return [] as AdayNokta[];
      }
    })
  );

  return sonuclar.flat();
}
function adresOlustur(tags: Record<string, string>): string | null {
  if (tags["addr:full"]) return tags["addr:full"].trim();
  const parcalar = [
    tags["addr:neighbourhood"] || tags["addr:suburb"],
    tags["addr:street"],
    tags["addr:housenumber"] ? `No:${tags["addr:housenumber"]}` : null,
  ].filter(Boolean);
  return parcalar.length ? parcalar.join(", ") : null;
}

async function noktalariIceriAktar() {
  const overpassSorgu = `
    [out:json][timeout:15];
    (
      node["amenity"="pharmacy"](around:${YARICAP_M},${MERKEZ_LAT},${MERKEZ_LNG});
      way["amenity"="pharmacy"](around:${YARICAP_M},${MERKEZ_LAT},${MERKEZ_LNG});
      node["amenity"~"^(clinic|doctors)$"](around:${YARICAP_M},${MERKEZ_LAT},${MERKEZ_LNG});
      way["amenity"~"^(clinic|doctors)$"](around:${YARICAP_M},${MERKEZ_LAT},${MERKEZ_LNG});
      node["healthcare"="centre"](around:${YARICAP_M},${MERKEZ_LAT},${MERKEZ_LNG});
      way["healthcare"="centre"](around:${YARICAP_M},${MERKEZ_LAT},${MERKEZ_LNG});
      node["amenity"="fuel"](around:${YARICAP_M},${MERKEZ_LAT},${MERKEZ_LNG});
      way["amenity"="fuel"](around:${YARICAP_M},${MERKEZ_LAT},${MERKEZ_LNG});
      node["office"="government"](around:${YARICAP_M},${MERKEZ_LAT},${MERKEZ_LNG});
      way["office"="government"](around:${YARICAP_M},${MERKEZ_LAT},${MERKEZ_LNG});
      node["amenity"="townhall"](around:${YARICAP_M},${MERKEZ_LAT},${MERKEZ_LNG});
      way["amenity"="townhall"](around:${YARICAP_M},${MERKEZ_LAT},${MERKEZ_LNG});
    );
    out center;
  `;

  try {
    let elements: OverpassElement[] | null = null;
    for (const sunucu of OVERPASS_SUNUCULAR) {
      try {
        const r = await fetch(sunucu, {
          method: "POST",
          headers: {
            "User-Agent": "BulgurluMahallesiApp/1.0",
            "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
          },
          body: `data=${encodeURIComponent(overpassSorgu)}`,
          cache: "no-store",
          signal: AbortSignal.timeout(15000),
        });
        if (!r.ok) continue;
        const json = (await r.json()) as { elements?: OverpassElement[] };
        if (Array.isArray(json.elements)) {
          elements = json.elements;
          break;
        }
      } catch {
        // Zaman aşımı veya ağ hatasında sıradaki Overpass sunucusuna geç
      }
    }

    const adaylar: AdayNokta[] = [];

    if (elements && elements.length > 0) {
      for (const el of elements) {
        const tags = el.tags ?? {};
        const name = (tags.name || tags["name:tr"] || "").trim();
        const category = kategoriBelirle(tags);
        const lat = el.lat ?? el.center?.lat;
        const lng = el.lon ?? el.center?.lon;
        if (!name || !category || typeof lat !== "number" || typeof lng !== "number") continue;
        adaylar.push({
          name,
          category,
          address: adresOlustur(tags),
          phone: (tags.phone || tags["contact:phone"] || "").trim() || null,
          lat,
          lng,
        });
      }
    } else {
      const yedekAdaylar = await nominatimFallbackCek();
      adaylar.push(...yedekAdaylar);
    }

    if (adaylar.length === 0) {
      return NextResponse.json(
        { error: "Overpass ve yedek OSM servisleri geçici olarak yanıt vermedi, lütfen tekrar deneyin." },
        { status: 502 }
      );
    }

    const muhtarlikMevcut = adaylar.some(
      (a) => a.category === "MUHTARLIK" && normAd(a.name).includes("bulgurlu") && normAd(a.name).includes("muhtar")
    );
    if (!muhtarlikMevcut) {
      adaylar.push({
        name: "Bulgurlu Mahalle Muhtarlığı",
        category: "MUHTARLIK",
        address: "Bulgurlu Mah., Bulgurlu Cd. No:118/1, Üsküdar / İstanbul",
        phone: "0216 344 99 60",
        lat: 41.0167,
        lng: 29.0768,
      });
    }

    const kucukCamlicaMuhtarlikMevcut = adaylar.some(
      (a) =>
        a.category === "MUHTARLIK" &&
        normAd(a.name).includes("çamlıca") &&
        normAd(a.name).includes("muhtar")
    );
    if (!kucukCamlicaMuhtarlikMevcut) {
      adaylar.push({
        name: "Küçük Çamlıca Mahalle Muhtarlığı",
        category: "MUHTARLIK",
        address: "Küçük Çamlıca Mah., Bodrumi Cami Sk. No:1, Üsküdar / İstanbul",
        phone: "0216 340 28 68",
        lat: 41.010126,
        lng: 29.064428,
      });
    }

    const db = createServiceClient();
    const { data: mevcutlar, error: okuHata } = await db
      .from("important_places")
      .select("name, category, lat, lng");

    if (okuHata) {
      return NextResponse.json({ error: okuHata.message }, { status: 500 });
    }

    const bilinenler = [...(mevcutlar ?? [])];
    const yeniKayitlar: {
      name: string;
      category: ImportantPlaceCategory;
      address: string | null;
      phone: string | null;
      lat: number;
      lng: number;
      is_active: boolean;
    }[] = [];

    for (const aday of adaylar) {
      const ad = normAd(aday.name);
      const mukerrer = bilinenler.some(
        (b) =>
          (normAd(b.name) === ad && Math.abs(b.lat - aday.lat) < 0.002 && Math.abs(b.lng - aday.lng) < 0.002) ||
          (b.category === aday.category && Math.abs(b.lat - aday.lat) < 0.0005 && Math.abs(b.lng - aday.lng) < 0.0005)
      );
      if (mukerrer) continue;

      const kayit = { ...aday, is_active: true };
      yeniKayitlar.push(kayit);
      bilinenler.push({ name: aday.name, category: aday.category, lat: aday.lat, lng: aday.lng });
    }

    if (yeniKayitlar.length > 0) {
      const { error: ekleHata } = await db.from("important_places").insert(yeniKayitlar);
      if (ekleHata) {
        return NextResponse.json({ error: ekleHata.message }, { status: 500 });
      }
    }

    return NextResponse.json({
      ok: true,
      eklenen: yeniKayitlar.length,
      taranan: adaylar.length,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Noktalar çekilemedi" },
      { status: 500 }
    );
  }
}

/** Aylık Vercel Cron Jobs çağrısı: Authorization: Bearer CRON_SECRET */
export async function GET(req: Request) {
  const authHeader = req.headers.get("authorization");
  if (!process.env.CRON_SECRET || authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return noktalariIceriAktar();
}

/** Yönetici panelinden manuel tetikleme (oturum gerekir) */
export async function POST() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  return noktalariIceriAktar();
}
