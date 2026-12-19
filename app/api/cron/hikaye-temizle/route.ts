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
  if (process.env.CRON_SECRET) {
    const authHeader = request.headers.get("authorization");
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
    }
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

  if (!eskiKayitlar || eskiKayitlar.length === 0) {
    return NextResponse.json({ silinenKayit: 0, silinenGorsel: 0 });
  }

  const dosyaYollari = eskiKayitlar
    .map((k) => storageYoluCikar(BUCKET, k.gorsel_url))
    .filter((yol): yol is string => Boolean(yol));

  let silinenGorsel = 0;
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

  return NextResponse.json({
    silinenKayit: count ?? idler.length,
    silinenGorsel,
  });
}
