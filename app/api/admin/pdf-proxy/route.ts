import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_PDF_BYTES = 25 * 1024 * 1024; // 25 MB
const MAX_REDIRECTS = 3;

function ozelIpMi(ip: string): boolean {
  const temiz = ip.toLowerCase().replace(/^::ffff:/, "");
  const surum = isIP(temiz);

  if (surum === 4) {
    const p = temiz.split(".").map(Number);
    if (p.length !== 4 || p.some((n) => !Number.isFinite(n))) return true;
    const [a, b] = p;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }

  if (surum === 6) {
    if (temiz === "::1" || temiz === "::") return true;
    if (temiz.startsWith("fc") || temiz.startsWith("fd") || temiz.startsWith("fe80")) return true;
    return false;
  }

  return true;
}

async function guvenliHttpsUrlDogrula(hamUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(hamUrl.trim());
  } catch {
    throw new Error("Geçersiz URL formatı.");
  }

  if (parsed.protocol !== "https:") {
    throw new Error("Yalnızca https:// ile başlayan bağlantılar desteklenir.");
  }
  if (parsed.username || parsed.password) {
    throw new Error("Kimlik bilgisi içeren bağlantılara izin verilmez.");
  }

  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    throw new Error("Bu adrese güvenlik nedeniyle erişilemez.");
  }

  if (isIP(host)) {
    if (ozelIpMi(host)) {
      throw new Error("Özel veya yerel IP adreslerine erişilemez.");
    }
    return parsed;
  }

  const kayitlar = await lookup(host, { all: true });
  if (!kayitlar.length || kayitlar.some((k) => ozelIpMi(k.address))) {
    throw new Error("Hedef sunucu güvenlik kontrolünden geçemedi.");
  }

  return parsed;
}

function pdfMagicVarMi(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 5 &&
    bytes[0] === 0x25 && // %
    bytes[1] === 0x50 && // P
    bytes[2] === 0x44 && // D
    bytes[3] === 0x46 && // F
    bytes[4] === 0x2d    // -
  );
}

export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  }

  let body: { url?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Geçersiz JSON gövdesi." }, { status: 400 });
  }

  const hamUrl = typeof body.url === "string" ? body.url.trim() : "";
  if (!hamUrl) {
    return NextResponse.json({ error: "Lütfen bir PDF bağlantısı girin." }, { status: 400 });
  }

  try {
    let hedef = await guvenliHttpsUrlDogrula(hamUrl);
    let upstream: Response | null = null;

    for (let i = 0; i <= MAX_REDIRECTS; i++) {
      const res = await fetch(hedef.toString(), {
        method: "GET",
        redirect: "manual",
        cache: "no-store",
        headers: {
          Accept: "application/pdf,*/*;q=0.8",
          "User-Agent": "Mozilla/5.0 (compatible; BulgurluPortal/1.0)",
        },
        signal: AbortSignal.timeout(15000),
      });

      if (res.status >= 300 && res.status < 400) {
        const location = res.headers.get("location");
        if (!location || i === MAX_REDIRECTS) {
          return NextResponse.json(
            { error: "PDF bağlantısı çok fazla yönlendirme yaptı." },
            { status: 502 }
          );
        }
        const sonraki = new URL(location, hedef);
        hedef = await guvenliHttpsUrlDogrula(sonraki.toString());
        continue;
      }

      upstream = res;
      break;
    }

    if (!upstream || !upstream.ok) {
      return NextResponse.json(
        {
          error: `PDF indirilemedi (HTTP ${upstream?.status ?? "bilinmiyor"}). Bağlantının herkese açık olduğundan emin olun.`,
        },
        { status: 502 }
      );
    }

    const contentLength = Number(upstream.headers.get("content-length") ?? "0");
    if (Number.isFinite(contentLength) && contentLength > MAX_PDF_BYTES) {
      return NextResponse.json(
        { error: "PDF dosya boyutu 25 MB sınırını aşıyor." },
        { status: 413 }
      );
    }

    const contentType = (upstream.headers.get("content-type") ?? "").toLowerCase();
    const arrayBuffer = await upstream.arrayBuffer();
    if (arrayBuffer.byteLength > MAX_PDF_BYTES) {
      return NextResponse.json(
        { error: "PDF dosya boyutu 25 MB sınırını aşıyor." },
        { status: 413 }
      );
    }

    const bytes = new Uint8Array(arrayBuffer);
    if (!contentType.includes("application/pdf") && !pdfMagicVarMi(bytes)) {
      return NextResponse.json(
        { error: "Verilen bağlantı geçerli bir PDF dosyası döndürmedi." },
        { status: 415 }
      );
    }

    return new NextResponse(bytes, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch (err) {
    const isTimeout =
      err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
    return NextResponse.json(
      {
        error: isTimeout
          ? "PDF sunucusu zamanında yanıt vermedi (zaman aşımı)."
          : err instanceof Error
            ? err.message
            : "PDF çekilirken beklenmeyen bir hata oluştu.",
      },
      { status: 400 }
    );
  }
}
