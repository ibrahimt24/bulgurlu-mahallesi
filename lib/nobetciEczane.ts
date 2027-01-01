import { createServiceClient } from "@/lib/supabase/admin";
import { bugunIstanbul, MAHALLELER, type NobetciEczane } from "@/lib/types";

const BULGURLU_ECZANE_MERKEZ = { lat: 41.0185, lng: 29.0765 };
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 dakika
const IEO_GATE = "https://www.istanbuleczaciodasi.org.tr/api/nobetci-eczane-web/";
const IEO_HEADERS = {
  Accept: "application/json",
  "User-Agent": "Mozilla/5.0",
  Referer: "https://www.istanbuleczaciodasi.org.tr/nobetci-eczane/",
};

interface HamCollectEczane {
  name: string;
  dist?: string;
  address: string;
  phone: string;
  loc?: string;
}

interface HamIeoEczane {
  sicil: number;
  ad: string;
  mahalle?: string;
  adres: string;
  lat?: number;
  lng?: number;
  nobetTarih?: string;
  regionId?: number;
  phoneTicket?: string;
}

export interface CanliEczaneKaydi extends NobetciEczane {
  mesafe_km?: number;
}

const norm = (s: string) =>
  s
    .toLocaleLowerCase("tr-TR")
    .replace(/ı/g, "i")
    .replace(/ç/g, "c")
    .replace(/ş/g, "s")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ö/g, "o");

function mesafeKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function istanbulParcalari(simdiMs = Date.now()) {
  const d = new Date(simdiMs);
  const tarih = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(d);
  const parcalar = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Europe/Istanbul",
  }).formatToParts(d);
  const saat = Number(parcalar.find((p) => p.type === "hour")?.value ?? 0);
  const dakika = Number(parcalar.find((p) => p.type === "minute")?.value ?? 0);
  return { tarih, toplamDk: saat * 60 + dakika };
}

/**
 * Türkiye nöbetçi eczane saati (Europe/Istanbul):
 * Her gün 18:30'da yeni nöbet başlar ve ertesi sabah 08:30'a kadar sürer.
 * 00:00 - 08:29 arası bir önceki gün başlayan nöbetin tarihini döndürür.
 */
export function aktifNobetTarihiIstanbul(simdiMs = Date.now()): string {
  const { tarih, toplamDk } = istanbulParcalari(simdiMs);
  if (toplamDk < 8 * 60 + 30) {
    return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(
      new Date(simdiMs - 24 * 60 * 60 * 1000)
    );
  }
  return tarih;
}

function nobetDilimiAnahtari(simdiMs = Date.now()): string {
  const tarih = aktifNobetTarihiIstanbul(simdiMs);
  const { toplamDk } = istanbulParcalari(simdiMs);
  // 18:30 eşiğinde önbelleğin otomatik yenilenmesi için dilim anahtarı ekle
  const dilim = toplamDk >= 18 * 60 + 30 ? "aksam" : "gunduz";
  return `${tarih}:${dilim}`;
}

async function collectApiUskudarCek(): Promise<{
  kayitlar: CanliEczaneKaydi[];
  telefonHaritasi: Map<string, string>;
}> {
  const apiKey = process.env.COLLECTAPI_KEY;
  const telefonHaritasi = new Map<string, string>();
  if (!apiKey) return { kayitlar: [], telefonHaritasi };

  try {
    const url = new URL("https://api.collectapi.com/health/dutyPharmacy");
    url.searchParams.set("il", "İstanbul");
    url.searchParams.set("ilce", "Üsküdar");

    const r = await fetch(url, {
      headers: { authorization: `apikey ${apiKey}`, "content-type": "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!r.ok) return { kayitlar: [], telefonHaritasi };

    const json = await r.json();
    if (json.success === false) return { kayitlar: [], telefonHaritasi };

    const ham: HamCollectEczane[] = Array.isArray(json.result) ? json.result : [];
    const nobetTarihi = aktifNobetTarihiIstanbul();

    const kayitlar: CanliEczaneKaydi[] = ham.map((e, idx) => {
      const adNorm = norm(e.name ?? "");
      if (e.phone) telefonHaritasi.set(adNorm, e.phone);

      const parca = e.loc?.replace(/\s/g, "").split(",");
      const lat = parca && parca.length === 2 ? Number(parca[0]) : NaN;
      const lng = parca && parca.length === 2 ? Number(parca[1]) : NaN;
      const koordinatVar = Number.isFinite(lat) && Number.isFinite(lng);
      const mesafe = koordinatVar
        ? mesafeKm(BULGURLU_ECZANE_MERKEZ.lat, BULGURLU_ECZANE_MERKEZ.lng, lat, lng)
        : 999;

      const mahalle =
        MAHALLELER.find((m) => norm(`${e.address ?? ""} ${e.dist ?? ""}`).includes(norm(m))) ??
        (e.address?.split(",")[0]?.trim() || "Üsküdar");

      return {
        id: `collect-${nobetTarihi}-${idx}`,
        eczane_adi: e.name,
        mahalle,
        adres: e.address,
        telefon: e.phone ?? "",
        harita_url: koordinatVar
          ? `https://www.google.com/maps?q=${lat},${lng}`
          : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${e.name} ${e.address}`)}`,
        nobet_tarihi: nobetTarihi,
        created_at: new Date().toISOString(),
        mesafe_km: Math.round(mesafe * 10) / 10,
      };
    });

    kayitlar.sort((a, b) => (a.mesafe_km ?? 999) - (b.mesafe_km ?? 999));
    return { kayitlar, telefonHaritasi };
  } catch {
    return { kayitlar: [], telefonHaritasi };
  }
}

async function ieoUskudarCek(telefonHaritasi: Map<string, string>): Promise<CanliEczaneKaydi[]> {
  try {
    const sessionRes = await fetch(`${IEO_GATE}?action=session`, {
      headers: IEO_HEADERS,
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!sessionRes.ok) {
      console.error("[nobetci-eczane][ieo] session isteği başarısız:", {
        status: sessionRes.status,
        statusText: sessionRes.statusText,
      });
      return [];
    }
    const sessionJson = await sessionRes.json();
    const token: string | undefined = sessionJson?.data?.token;
    if (!sessionJson?.success || !token) {
      console.error("[nobetci-eczane][ieo] session token alınamadı:", {
        success: sessionJson?.success,
        hasToken: Boolean(token),
      });
      return [];
    }

    const districtRes = await fetch(`${IEO_GATE}?action=district&id=31`, {
      headers: { ...IEO_HEADERS, "X-Web-Token": token },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!districtRes.ok) {
      console.error("[nobetci-eczane][ieo] district isteği başarısız:", {
        status: districtRes.status,
        statusText: districtRes.statusText,
      });
      return [];
    }
    const districtJson = await districtRes.json();
    if (!districtJson?.success || !Array.isArray(districtJson.data)) {
      console.error("[nobetci-eczane][ieo] district yanıtı geçersiz:", {
        success: districtJson?.success,
        isArray: Array.isArray(districtJson?.data),
      });
      return [];
    }

    const nobetTarihi = aktifNobetTarihiIstanbul();
    const liste: HamIeoEczane[] = districtJson.data;

    const kayitlar: CanliEczaneKaydi[] = liste.map((e, idx) => {
      const koordinatVar = typeof e.lat === "number" && typeof e.lng === "number";
      const mesafe = koordinatVar
        ? mesafeKm(BULGURLU_ECZANE_MERKEZ.lat, BULGURLU_ECZANE_MERKEZ.lng, e.lat!, e.lng!)
        : 999;

      const mahalleHam = e.mahalle?.replace(/\s*Mahallesi$/i, "").trim() || "Üsküdar";
      const eslesenMahalle = MAHALLELER.find((m) => norm(mahalleHam).includes(norm(m))) ?? mahalleHam;
      const telefon = telefonHaritasi.get(norm(e.ad ?? "")) ?? "";

      return {
        id: `ieo-${e.sicil ?? idx}-${e.nobetTarih ?? nobetTarihi}`,
        eczane_adi: e.ad,
        mahalle: eslesenMahalle,
        adres: e.adres,
        telefon,
        harita_url: koordinatVar
          ? `https://www.google.com/maps?q=${e.lat},${e.lng}`
          : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${e.ad} ${e.adres}`)}`,
        nobet_tarihi: e.nobetTarih || nobetTarihi,
        created_at: new Date().toISOString(),
        mesafe_km: Math.round(mesafe * 10) / 10,
      };
    });

    kayitlar.sort((a, b) => (a.mesafe_km ?? 999) - (b.mesafe_km ?? 999));
    return kayitlar;
  } catch (err) {
    const isTimeout =
      err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
    console.error("[nobetci-eczane][ieo] istek hatası:", {
      timeout: isTimeout,
      mesaj: err instanceof Error ? err.message : String(err),
    });
    return [];
  }
}

let canliOnbellek: {
  anahtar: string;
  olusturmaMs: number;
  kaynak: "ieo" | "collectapi" | "bos";
  liste: CanliEczaneKaydi[];
} | null = null;

/**
 * Birincil olarak İstanbul Eczacı Odası (İEO) resmi API'sini, yanıt vermezse CollectAPI yedek kaynağını
 * kullanarak Üsküdar nöbetçi eczanelerini Bulgurlu merkezine göre mesafe sırasıyla döndürür.
 * 30 dakikalık (1800 sn) ve nöbet değişim saatine duyarlı sunucu önbelleği kullanır.
 */
export async function canliNobetciEczaneleriGetir(force = false): Promise<{
  kaynak: "ieo" | "collectapi" | "bos";
  nobetTarihi: string;
  liste: CanliEczaneKaydi[];
}> {
  const simdiMs = Date.now();
  const anahtar = nobetDilimiAnahtari(simdiMs);
  const nobetTarihi = aktifNobetTarihiIstanbul(simdiMs);

  if (!force && canliOnbellek && canliOnbellek.anahtar === anahtar && simdiMs - canliOnbellek.olusturmaMs < CACHE_TTL_MS) {
    return { kaynak: canliOnbellek.kaynak, nobetTarihi, liste: canliOnbellek.liste };
  }

  // İEO telefon biletleri hız sınırına takılabildiği için CollectAPI telefon haritası ile paralel zenginleştirme yap
  const [collectSonuc, ieoListe] = await Promise.all([
    collectApiUskudarCek(),
    ieoUskudarCek(new Map()),
  ]);

  if (ieoListe.length) {
    const zenginListe = ieoListe.map((e) => ({
      ...e,
      telefon: e.telefon || collectSonuc.telefonHaritasi.get(norm(e.eczane_adi)) || "",
    }));
    canliOnbellek = { anahtar, olusturmaMs: simdiMs, kaynak: "ieo", liste: zenginListe };
    return { kaynak: "ieo", nobetTarihi, liste: zenginListe };
  }

  if (collectSonuc.kayitlar.length) {
    canliOnbellek = { anahtar, olusturmaMs: simdiMs, kaynak: "collectapi", liste: collectSonuc.kayitlar };
    return { kaynak: "collectapi", nobetTarihi, liste: collectSonuc.kayitlar };
  }

  const gecerliOnbellek =
    canliOnbellek && canliOnbellek.anahtar === anahtar ? canliOnbellek.liste : [];
  return { kaynak: "bos", nobetTarihi, liste: gecerliOnbellek };
}

/** Supabase'deki manuel/özel kayıtları en üste sabitler, altına canlı API listesini mükerrersiz ekler. */
export async function birlesikNobetciEczaneler(
  supabaseKayitlar: NobetciEczane[]
): Promise<CanliEczaneKaydi[]> {
  const { liste: canliListe } = await canliNobetciEczaneleriGetir();
  if (!supabaseKayitlar.length) return canliListe;

  const eklenenAdlar = new Set(supabaseKayitlar.map((k) => norm(k.eczane_adi)));
  const kalanCanli = canliListe.filter((c) => !eklenenAdlar.has(norm(c.eczane_adi)));
  return [...supabaseKayitlar, ...kalanCanli];
}

/** Yönetici paneli veya Vercel Cron için Supabase tablosunu canlı veriyle senkronize eder. */
export async function nobetciEczaneleriSenkronizeEt(): Promise<{
  ok: boolean;
  eklenen: number;
  silinen?: number;
  hata?: string;
  durum?: number;
}> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return { ok: false, eklenen: 0, hata: "Supabase service anahtarı tanımlı değil", durum: 500 };
  }

  const { liste } = await canliNobetciEczaneleriGetir(true);
  if (!liste.length) {
    return { ok: false, eklenen: 0, hata: "Canlı nöbetçi eczane kaynağından veri alınamadı", durum: 502 };
  }

  const hedefTarih = aktifNobetTarihiIstanbul();
  const guncelListe = liste.filter((e) => {
    const kayitTarihi = (e.nobet_tarihi ?? "").slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(kayitTarihi)) return true;
    return kayitTarihi >= hedefTarih;
  });

  if (!guncelListe.length) {
    const ornekTarih = liste[0]?.nobet_tarihi ?? "-";
    console.warn("[nobetci-eczane] Kaynaktan dönen liste hedef tarihten eski, DB güncellenmedi:", {
      hedefTarih,
      kaynakTarih: ornekTarih,
      kayitSayisi: liste.length,
    });
    return {
      ok: false,
      eklenen: 0,
      hata: `Kaynak liste henüz güncellenmedi (kaynak tarih: ${ornekTarih}, hedef tarih: ${hedefTarih})`,
      durum: 409,
    };
  }

  const satirlar = guncelListe.map((e) => ({
    eczane_adi: e.eczane_adi,
    mahalle: e.mahalle,
    adres: e.adres,
    telefon: e.telefon,
    harita_url: e.harita_url,
    nobet_tarihi: hedefTarih,
  }));

  const db = createServiceClient();
  const { count: eskiSilinen } = await db
    .from("nobetci_eczaneler")
    .delete({ count: "exact" })
    .lt("nobet_tarihi", hedefTarih);
  const { count: gunSilinen } = await db
    .from("nobetci_eczaneler")
    .delete({ count: "exact" })
    .eq("nobet_tarihi", hedefTarih);
  const { error } = await db.from("nobetci_eczaneler").insert(satirlar);
  if (error) return { ok: false, eklenen: 0, hata: error.message, durum: 500 };

  return { ok: true, eklenen: satirlar.length, silinen: (eskiSilinen ?? 0) + (gunSilinen ?? 0) };
}
