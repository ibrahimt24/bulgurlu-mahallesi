import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BUCKET = "hikaye-gorselleri";
const YEDI_GUN_MS = 7 * 24 * 60 * 60 * 1000;

function storageYoluCikar(bucket: string, url?: string | null): string | null {
  if (!url) return null;
  const isaret = `/storage/v1/object/public/${bucket}/`;
  const idx = url.indexOf(isaret);
  if (idx === -1) return null;
  try {
    const hamYol = url.slice(idx + isaret.length).split("?")[0];
    const dosyaYolu = decodeURIComponent(hamYol);
    return dosyaYolu || null;
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  if (!process.env.CRON_SECRET || authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    return NextResponse.json(
      { error: "Supabase ortam değişkenleri eksik" },
      { status: 500 }
    );
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const simdiIso = new Date().toISOString();
  const esikIso = new Date(Date.now() - YEDI_GUN_MS).toISOString();

  const { data: eskiKayitlar, error: sorguHatasi } = await supabase
    .from("mahalle_hikayeleri")
    .select("id, gorsel_url")
    .not("yayin_bitis", "is", null)
    .lt("yayin_bitis", esikIso);

  if (sorguHatasi) {
    return NextResponse.json(
      { error: `Sorgu hatası: ${sorguHatasi.message}` },
      { status: 500 }
    );
  }

  let silinenKayit = 0;
  let silinenGorsel = 0;

  if (eskiKayitlar && eskiKayitlar.length > 0) {
    const dosyaYollari = eskiKayitlar
      .map((k) => storageYoluCikar(BUCKET, k.gorsel_url))
      .filter((yol): yol is string => Boolean(yol));

    if (dosyaYollari.length > 0) {
      const { data: silinenDosyalar, error: storageHatasi } = await supabase.storage
        .from(BUCKET)
        .remove(dosyaYollari);
      if (!storageHatasi && Array.isArray(silinenDosyalar)) {
        silinenGorsel = silinenDosyalar.length;
      } else if (storageHatasi) {
        console.error("[cron/hikaye-temizle] Storage silme hatası:", storageHatasi.message);
      }
    }

    const idler = eskiKayitlar.map((k) => k.id);
    const { error: silmeHatasi, count } = await supabase
      .from("mahalle_hikayeleri")
      .delete({ count: "exact" })
      .in("id", idler);

    if (silmeHatasi) {
      return NextResponse.json(
        { error: `Silme hatası: ${silmeHatasi.message}` },
        { status: 500 }
      );
    }
    silinenKayit = count ?? idler.length;
  }

  const { data: eskiHaritaKayitlar, error: haritaSorguHatasi } = await supabase
    .from("harita_hikayeleri")
    .select("id, fotograf_url")
    .or(`expires_at.lt.${simdiIso},and(durum.eq.reddedildi,created_at.lt.${esikIso})`);

  if (haritaSorguHatasi) {
    return NextResponse.json(
      { error: `Harita hikaye sorgu hatası: ${haritaSorguHatasi.message}` },
      { status: 500 }
    );
  }

  let haritaSilinenKayit = 0;
  let haritaSilinenGorsel = 0;

  if (eskiHaritaKayitlar && eskiHaritaKayitlar.length > 0) {
    const haritaDosyaYollari = eskiHaritaKayitlar
      .map((k) => storageYoluCikar(BUCKET, k.fotograf_url))
      .filter((yol): yol is string => Boolean(yol));

    if (haritaDosyaYollari.length > 0) {
      const { data: silinenHaritaDosyalar, error: haritaStorageHatasi } = await supabase.storage
        .from(BUCKET)
        .remove(haritaDosyaYollari);
      if (!haritaStorageHatasi && Array.isArray(silinenHaritaDosyalar)) {
        haritaSilinenGorsel = silinenHaritaDosyalar.length;
      } else if (haritaStorageHatasi) {
        console.error("[cron/hikaye-temizle] Harita storage silme hatası:", haritaStorageHatasi.message);
      }
    }

    const haritaIdler = eskiHaritaKayitlar.map((k) => k.id);
    const { error: haritaSilmeHatasi, count: haritaCount } = await supabase
      .from("harita_hikayeleri")
      .delete({ count: "exact" })
      .in("id", haritaIdler);

    if (haritaSilmeHatasi) {
      return NextResponse.json(
        { error: `Harita hikaye silme hatası: ${haritaSilmeHatasi.message}` },
        { status: 500 }
      );
    }
    haritaSilinenKayit = haritaCount ?? haritaIdler.length;
  }

  return NextResponse.json({
    silinenKayit,
    silinenGorsel,
    haritaSilinenKayit,
    haritaSilinenGorsel,
  });
}
