import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { canliNobetciEczaneleriGetir, nobetciEczaneleriSenkronizeEt } from "@/lib/nobetciEczane";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Herkese açık canlı nöbetçi eczane listesi (İEO birincil + CollectAPI yedek).
 * `Authorization: Bearer CRON_SECRET` ile çağrılırsa Supabase tablosunu da senkronize eder.
 */
export async function GET(req: Request) {
  const authHeader = req.headers.get("authorization");
  const isCron = req.headers.has("x-vercel-cron");

  if (authHeader !== null || isCron) {
    if (!process.env.CRON_SECRET) {
      console.error("[nobetci-eczane] CRON_SECRET ortam değişkeni tanımlı değil.");
      return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
    }
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      console.error("[nobetci-eczane] Geçersiz Authorization başlığı (CRON_SECRET eşleşmedi).");
      return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
    }
    const sonuc = await nobetciEczaneleriSenkronizeEt();
    if (!sonuc.ok) {
      console.error("[nobetci-eczane] Senkronizasyon hatası:", sonuc.hata);
      return NextResponse.json({ error: sonuc.hata ?? "Güncelleme başarısız" }, { status: sonuc.durum ?? 500 });
    }
    return NextResponse.json({ ok: true, eklenen: sonuc.eklenen, silinen: sonuc.silinen ?? 0 });
  }

  const veri = await canliNobetciEczaneleriGetir();
  return NextResponse.json(veri, {
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}

/** Yönetici panelinden elle tetikleme (oturum gerekir) */
export async function POST() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const sonuc = await nobetciEczaneleriSenkronizeEt();
  if (!sonuc.ok) {
    return NextResponse.json({ error: sonuc.hata ?? "Güncelleme başarısız" }, { status: sonuc.durum ?? 500 });
  }
  return NextResponse.json({ ok: true, eklenen: sonuc.eklenen, silinen: sonuc.silinen ?? 0 });
}
