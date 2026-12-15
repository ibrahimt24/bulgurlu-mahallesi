import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/admin";
import { bugunIstanbul, MAHALLELER } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface HamEczane { name: string; dist?: string; address: string; phone: string; loc?: string }

const norm = (s: string) =>
  s.toLocaleLowerCase("tr-TR").replace(/ı/g, "i").replace(/ç/g, "c").replace(/ş/g, "s")
    .replace(/ğ/g, "g").replace(/ü/g, "u").replace(/ö/g, "o");

async function guncelle() {
  const apiKey = process.env.COLLECTAPI_KEY;
  if (!apiKey) return NextResponse.json({ error: "COLLECTAPI_KEY tanımlı değil" }, { status: 500 });

  const r = await fetch(
    "https://api.collectapi.com/health/dutyPharmacy?il=%C4%B0stanbul&ilce=%C3%9Csk%C3%BCdar",
    { headers: { authorization: `apikey ${apiKey}`, "content-type": "application/json" }, cache: "no-store" }
  );
  if (!r.ok) return NextResponse.json({ error: "Eczane servisi hatası", durum: r.status }, { status: 502 });
  const json = await r.json();
  const ham: HamEczane[] = json.result ?? [];

  const bugun = bugunIstanbul();
  const satirlar = ham.flatMap((e) => {
    const metin = norm(`${e.address} ${e.dist ?? ""}`);
    const mahalle = MAHALLELER.find((m) => metin.includes(norm(m)));
    if (!mahalle) return [];
    const konum = e.loc?.replace(/\s/g, "");
    return [{
      eczane_adi: e.name,
      mahalle,
      adres: e.address,
      telefon: e.phone,
      harita_url: konum
        ? `https://www.google.com/maps?q=${konum}`
        : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${e.name} ${e.address}`)}`,
      nobet_tarihi: bugun,
    }];
  });

  const db = createServiceClient();
  await db.from("nobetci_eczaneler").delete().lt("nobet_tarihi", bugun); // eski kayıtları temizle
  if (satirlar.length) {
    await db.from("nobetci_eczaneler").delete().eq("nobet_tarihi", bugun);
    const { error } = await db.from("nobetci_eczaneler").insert(satirlar);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true, eklenen: satirlar.length });
}

/** Vercel Cron: Authorization: Bearer CRON_SECRET */
export async function GET(req: Request) {
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  }
  return guncelle();
}

/** Yönetici panelinden elle tetikleme (oturum gerekir) */
export async function POST() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  return guncelle();
}
