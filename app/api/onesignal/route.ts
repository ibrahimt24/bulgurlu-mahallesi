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
  if (error || !d) {
    console.error("[api/onesignal] Duyuru sorgu hatası:", { duyuru_id, error: error?.message ?? "kayıt yok" });
    return NextResponse.json(
      { ok: false, error: error ? `Duyuru sorgulanamadı: ${error.message}` : `Duyuru bulunamadı (duyuru_id: ${duyuru_id})` },
      { status: 404 }
    );
  }

  const appId = process.env.NEXT_PUBLIC_ONESIGNAL_APP_ID;
  const key = process.env.ONESIGNAL_REST_API_KEY;
  if (!appId || !key) return NextResponse.json({ ok: false, error: "OneSignal ayarlı değil" }, { status: 500 });

  const acil = d.kategori === "acil_kesinti";
  const baslik = `${acil ? "🚨 " : ""}${KATEGORI_ETIKET[d.kategori as DuyuruKategori]}: ${d.baslik}`;
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://bulgurlu-mahallesi.vercel.app").replace(/\/$/, "");
  const webUrl = duyuru_id
    ? `${siteUrl}/?tab=duyurular&duyuru=${encodeURIComponent(String(duyuru_id))}`
    : `${siteUrl}/?tab=duyurular`;

  const res = await fetch("https://api.onesignal.com/notifications?c=push", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Key ${key}` },
    body: JSON.stringify({
      app_id: appId,
      included_segments: ["Total Users"],
      target_channel: "push",
      headings: { tr: baslik, en: baslik },
      contents: { tr: String(d.aciklama).slice(0, 180), en: String(d.aciklama).slice(0, 180) },
      web_url: webUrl,
      ...(d.gorsel_url ? { big_picture: d.gorsel_url, chrome_web_image: d.gorsel_url } : {}),
    }),
  });

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    const detay = data?.errors ?? data;
    console.error("[api/onesignal] OneSignal HTTP hatası:", res.status, detay);
    return NextResponse.json(
      { ok: false, error: Array.isArray(data?.errors) ? data.errors.join(" ") : "OneSignal hatası", detay },
      { status: 502 }
    );
  }

  const hataVar =
    Array.isArray(data?.errors) ? data.errors.length > 0 : Boolean(data?.errors);
  if (hataVar || !data?.id) {
    const hataMesaji = Array.isArray(data?.errors)
      ? data.errors.join(" ")
      : typeof data?.errors === "string"
        ? data.errors
        : data?.errors
          ? JSON.stringify(data.errors)
          : "OneSignal geçerli bir bildirim kimliği (id) döndürmedi.";
    console.error("[api/onesignal] OneSignal gönderim reddedildi:", data);
    return NextResponse.json(
      { ok: false, error: hataMesaji, detay: data?.errors ?? null },
      { status: 422 }
    );
  }

  await db.from("duyurular").update({ push_gonderildi: true }).eq("id", duyuru_id);
  return NextResponse.json({ ok: true, id: data.id });
}
