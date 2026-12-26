import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { ESNAF_ETIKET, type EsnafKategori } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BASE64_LENGTH = 5_600_000; // ~4 MB ikili veri
const GEMINI_ENDPOINT =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent";

const GECERLI_KATEGORILER = Object.keys(ESNAF_ETIKET) as EsnafKategori[];

function temizMetin(deger: unknown): string {
  return typeof deger === "string" ? deger.trim() : "";
}

function kodBloguTemizle(metin: string): string {
  const kirp = metin.trim();
  if (kirp.startsWith("```")) {
    return kirp.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  }
  return kirp;
}

export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "GEMINI_API_KEY ortam değişkeni tanımlı değil." },
      { status: 500 }
    );
  }

  let body: { imageBase64?: unknown; mimeType?: unknown; aktifMahalle?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Geçersiz JSON gövdesi." }, { status: 400 });
  }

  const hamBase64 = typeof body.imageBase64 === "string" ? body.imageBase64.trim() : "";
  const temizBase64 = hamBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, "");
  const mimeType = typeof body.mimeType === "string" && body.mimeType.startsWith("image/")
    ? body.mimeType
    : "image/jpeg";
  const mahalleAd = body.aktifMahalle === "unalan" ? "Ünalan Mahallesi" : "Bulgurlu Mahallesi";

  if (!temizBase64) {
    return NextResponse.json({ error: "Görsel verisi eksik." }, { status: 400 });
  }
  if (temizBase64.length > MAX_BASE64_LENGTH) {
    return NextResponse.json(
      { error: "Görsel boyutu çok büyük (maks. ~4 MB)." },
      { status: 413 }
    );
  }

  const kategoriListesi = GECERLI_KATEGORILER.map((k) => `${k}: ${ESNAF_ETIKET[k]}`).join(", ");
  const prompt = `Sen İstanbul Üsküdar (${mahalleAd}) yerel esnaf rehberi için kartvizit / dükkan tabelası okuma asistanısın.
Bu fotoğraftan işletme bilgilerini çıkar ve SADECE geçerli bir JSON nesnesi döndür. Markdown kod bloğu kullanma.
Okunamayan veya emin olmadığın alanları boş string ("") bırak.

JSON alanları:
- "ad": işletme adı
- "kategori": sadece şu listedeki en uygun anahtar (${kategoriListesi}); emin değilsen ""
- "telefon": tek ve en net telefon numarası (ör. 05XX XXX XX XX veya 0216 XXX XX XX)
- "whatsapp_no": WhatsApp veya cep telefonu numarası varsa
- "instagram_url": Instagram kullanıcı adı veya URL
- "facebook_url": Facebook sayfa adı veya URL
- "web_sitesi": web sitesi adresi
- "adres": açık adres
- "aciklama": slogan, eve servis, çalışma saati gibi tek cümlelik kısa not`;

  try {
    const res = await fetch(`${GEMINI_ENDPOINT}?key=${encodeURIComponent(apiKey)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType,
                  data: temizBase64,
                },
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: "application/json",
        },
      }),
      signal: AbortSignal.timeout(25000),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      console.error("[kartvizit-tara] Gemini API hatası:", res.status, errText);
      let gercekMesaj = "";
      try {
        const errJson = JSON.parse(errText);
        gercekMesaj = typeof errJson?.error?.message === "string" ? errJson.error.message : "";
      } catch {
        gercekMesaj = errText.slice(0, 200);
      }
      return NextResponse.json(
        {
          error: `Kartvizit analiz hatası (${res.status})${gercekMesaj ? `: ${gercekMesaj}` : ""}`,
        },
        { status: res.status >= 400 && res.status < 500 ? res.status : 502 }
      );
    }

    const json = await res.json();
    const parts: Array<{ text?: string; thought?: boolean }> =
      Array.isArray(json?.candidates?.[0]?.content?.parts)
        ? json.candidates[0].content.parts
        : [];
    const hamMetin =
      parts.find((p) => !p.thought && typeof p.text === "string" && p.text.trim())?.text ??
      parts[0]?.text ??
      "";
    if (!hamMetin) {
      return NextResponse.json(
        { error: "Görselden bilgi okunamadı." },
        { status: 422 }
      );
    }

    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(kodBloguTemizle(hamMetin));
    } catch {
      return NextResponse.json(
        { error: "Model çıktısı çözümlenemedi." },
        { status: 422 }
      );
    }

    const hamKategori = temizMetin(parsed.kategori);
    const kategori = GECERLI_KATEGORILER.includes(hamKategori as EsnafKategori)
      ? hamKategori
      : "";

    return NextResponse.json({
      ad: temizMetin(parsed.ad),
      kategori,
      telefon: temizMetin(parsed.telefon),
      whatsapp_no: temizMetin(parsed.whatsapp_no),
      instagram_url: temizMetin(parsed.instagram_url),
      facebook_url: temizMetin(parsed.facebook_url),
      web_sitesi: temizMetin(parsed.web_sitesi),
      adres: temizMetin(parsed.adres),
      aciklama: temizMetin(parsed.aciklama),
    });
  } catch (err) {
    console.error("[kartvizit-tara] İstek hatası:", err);
    return NextResponse.json(
      { error: "Kartvizit tarama sırasında bir hata oluştu." },
      { status: 500 }
    );
  }
}
