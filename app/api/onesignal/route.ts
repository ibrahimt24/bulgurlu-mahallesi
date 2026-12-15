import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/admin";
import { KATEGORI_ETIKET, type DuyuruKategori } from "@/lib/types";

export const runtime = "nodejs";

/** Yönetici oturumu gerektirir. Body: { duyuru_id } → duyuruyu OneSignal ile push olarak gönderir. */
export async function POST(req: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const { duyuru_id } = await req.json().catch(() => ({}));
  if (!duyuru_id) return NextResponse.json({ error: "duyuru_id gerekli" }, { status: 400 });

  const db = createServiceClient();
  const { data: d, error } = await db.from("duyurular").select("*").eq("id", duyuru_id).single();
  if (error || !d) return NextResponse.json({ error: "Duyuru bulunamadı" }, { status: 404 });

  const appId = process.env.NEXT_PUBLIC_ONESIGNAL_APP_ID;
  const key = process.env.ONESIGNAL_REST_API_KEY;
  if (!appId || !key) return NextResponse.json({ error: "OneSignal ayarlı değil" }, { status: 500 });

  const acil = d.kategori === "acil_kesinti";
  const baslik = `${acil ? "🚨 " : ""}${KATEGORI_ETIKET[d.kategori as DuyuruKategori]}: ${d.baslik}`;

  const res = await fetch("https://api.onesignal.com/notifications?c=push", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Key ${key}` },
    body: JSON.stringify({
      app_id: appId,
      included_segments: ["Total Subscriptions"],
      target_channel: "push",
      headings: { tr: baslik, en: baslik },
      contents: { tr: String(d.aciklama).slice(0, 180), en: String(d.aciklama).slice(0, 180) },
      url: process.env.NEXT_PUBLIC_SITE_URL || undefined,
      ...(d.gorsel_url ? { big_picture: d.gorsel_url, chrome_web_image: d.gorsel_url } : {}),
    }),
  });

  if (!res.ok) {
    return NextResponse.json({ error: "OneSignal hatası", detay: await res.text() }, { status: 502 });
  }
  await db.from("duyurular").update({ push_gonderildi: true }).eq("id", duyuru_id);
  return NextResponse.json({ ok: true });
}
