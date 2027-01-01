import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BUCKET = "esnaf-gorselleri";
const OTUZ_GUN_MS = 30 * 24 * 60 * 60 * 1000;

function normalize(metin?: string | null): string {
  return (metin ?? "")
    .toLocaleLowerCase("tr-TR")
    .replace(/ı/g, "i")
    .replace(/ç/g, "c")
    .replace(/ş/g, "s")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ö/g, "o");
}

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

  const esikIso = new Date(Date.now() - OTUZ_GUN_MS).toISOString();

  const [katRes, islRes] = await Promise.all([
    supabase.from("esnaf_kategorileri").select("id, slug, ad"),
    supabase
      .from("esnaf_isletmeler")
      .select("id, kategori_id, katalog_url, menu_gorselleri, menu_guncelleme_tarihi")
      .not("menu_guncelleme_tarihi", "is", null)
      .lt("menu_guncelleme_tarihi", esikIso),
  ]);

  if (katRes.error || islRes.error) {
    return NextResponse.json(
      { error: katRes.error?.message ?? islRes.error?.message ?? "Sorgu hatası" },
      { status: 500 }
    );
  }

  const marketKategoriIdSet = new Set(
    (katRes.data ?? [])
      .filter((k) => {
        const birlesik = `${normalize(k.slug)} ${normalize(k.ad)}`;
        return birlesik.includes("market");
      })
      .map((k) => k.id as string)
  );

  const hedefIsletmeler = (islRes.data ?? []).filter((e) => {
    const gorseller = Array.isArray(e.menu_gorselleri) ? e.menu_gorselleri : [];
    if (gorseller.length === 0) return false;
    const katalogVar = typeof e.katalog_url === "string" && e.katalog_url.trim().length > 0;
    const marketMi = typeof e.kategori_id === "string" && marketKategoriIdSet.has(e.kategori_id);
    return katalogVar || marketMi;
  });

  let islenenIsletme = 0;
  let silinenDosya = 0;

  for (const isletme of hedefIsletmeler) {
    const gorseller = Array.isArray(isletme.menu_gorselleri) ? isletme.menu_gorselleri : [];
    const dosyaYollari = Array.from(
      new Set(
        gorseller
          .map((u) => storageYoluCikar(BUCKET, typeof u === "string" ? u : null))
          .filter((yol): yol is string => Boolean(yol))
      )
    );

    if (dosyaYollari.length > 0) {
      const { data: silinen, error: storageHatasi } = await supabase.storage
        .from(BUCKET)
        .remove(dosyaYollari);
      if (storageHatasi) {
        console.error("[cron/katalog-temizle] Storage silme hatası:", isletme.id, storageHatasi.message);
      } else if (Array.isArray(silinen)) {
        silinenDosya += silinen.length;
      }
    }

    const { error: guncellemeHatasi } = await supabase
      .from("esnaf_isletmeler")
      .update({ menu_gorselleri: [], menu_guncelleme_tarihi: null })
      .eq("id", isletme.id);

    if (guncellemeHatasi) {
      console.error("[cron/katalog-temizle] DB güncelleme hatası:", isletme.id, guncellemeHatasi.message);
      continue;
    }

    islenenIsletme += 1;
  }

  return NextResponse.json(
    { ok: true, islenenIsletme, silinenDosya },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}
