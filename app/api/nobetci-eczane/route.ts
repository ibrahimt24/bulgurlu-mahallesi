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
  if (req.headers.get("authorization") === `Bearer ${process.env.CRON_SECRET}` && process.env.CRON_SECRET) {
    const sonuc = await nobetciEczaneleriSenkronizeEt();
    if (!sonuc.ok) {
      return NextResponse.json({ error: sonuc.hata ?? "Güncelleme başarısız" }, { status: sonuc.durum ?? 500 });
    }
    return NextResponse.json({ ok: true, eklenen: sonuc.eklenen });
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
  return NextResponse.json({ ok: true, eklenen: sonuc.eklenen });
}
