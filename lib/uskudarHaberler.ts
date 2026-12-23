import type { NeighborhoodNews } from "@/lib/types";

const BASE_URL = "https://www.uskudar.bel.tr";
const LISTE_URL = `${BASE_URL}/tr/main/ajaxGuncel/news`;
const HEADERS = {
  "User-Agent": "Mozilla/5.0",
  "X-Requested-With": "XMLHttpRequest",
};

const ENTITY_MAP: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ldquo: "“",
  rdquo: "”",
  lsquo: "‘",
  rsquo: "’",
  ndash: "–",
  mdash: "—",
  Uuml: "Ü",
  uuml: "ü",
  Ouml: "Ö",
  ouml: "ö",
  Ccedil: "Ç",
  ccedil: "ç",
  Scedil: "Ş",
  scedil: "ş",
  Gbreve: "Ğ",
  gbreve: "ğ",
  Iuml: "İ",
  icirc: "î",
  acirc: "â",
  ucirc: "û",
};

function decodeHtml(html: string): string {
  return html
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)))
    .replace(/&([a-zA-Z]+);/g, (full, name) => ENTITY_MAP[name] ?? full);
}

function stripTags(html: string): string {
  return decodeHtml(html.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function gorselUrlNormalizeEt(ham?: string | null): string | null {
  if (!ham) return null;
  let temiz = decodeHtml(ham).trim();
  if (!temiz || /^(data:|javascript:)/i.test(temiz)) return null;

  if (temiz.startsWith("//")) {
    temiz = `https:${temiz}`;
  } else if (/^http:\/\//i.test(temiz)) {
    temiz = temiz.replace(/^http:\/\//i, "https://");
  } else if (temiz.startsWith("/")) {
    temiz = `${BASE_URL}${temiz}`;
  } else if (!/^https:\/\//i.test(temiz)) {
    temiz = `${BASE_URL}/${temiz.replace(/^\/+/, "")}`;
  }

  if (/\.svg(\?|$)/i.test(temiz) || /\/(favicon|logo|spinner|loading)\b/i.test(temiz)) {
    return null;
  }

  try {
    return encodeURI(decodeURI(temiz));
  } catch {
    return temiz.replace(/\s+/g, "%20");
  }
}

function nitelikDegeriAl(etiket: string, ad: string): string | null {
  const m = etiket.match(new RegExp(`\\b${ad}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i"));
  return m ? (m[1] ?? m[2] ?? "").trim() : null;
}

function kapakGorseliCikar(html: string): string | null {
  // 1. Doğrudan fotoGaleri (tam veya göreceli URL)
  const galeriMatch = html.match(
    /(?:https?:\/\/www\.uskudar\.bel\.tr)?(\/fotograf\/fotoGaleri\/[^"'\s<>]+)/i
  );
  if (galeriMatch) {
    const u = gorselUrlNormalizeEt(galeriMatch[0]);
    if (u) return u;
  }

  // 2. og:image / twitter:image meta etiketleri
  for (const m of html.matchAll(/<meta\b[^>]*>/gi)) {
    const tag = m[0];
    const prop = (nitelikDegeriAl(tag, "property") || nitelikDegeriAl(tag, "name") || "").toLowerCase();
    if (prop === "og:image" || prop === "twitter:image") {
      const content = nitelikDegeriAl(tag, "content");
      const u = gorselUrlNormalizeEt(content);
      if (u) return u;
    }
  }

  // 3. <img> etiketleri (data-src, data-original, srcset, src)
  for (const m of html.matchAll(/<img\b[^>]*>/gi)) {
    const tag = m[0];
    const adaylar = [
      nitelikDegeriAl(tag, "data-src"),
      nitelikDegeriAl(tag, "data-original"),
      nitelikDegeriAl(tag, "data-lazy-src"),
      nitelikDegeriAl(tag, "srcset")?.split(",")[0]?.trim().split(/\s+/)[0],
      nitelikDegeriAl(tag, "src"),
    ];
    for (const aday of adaylar) {
      const u = gorselUrlNormalizeEt(aday);
      if (u) return u;
    }
  }

  return null;
}

async function herkeseAcikKapakGorseliCek(publicUrl: string): Promise<string | null> {
  try {
    const r = await fetch(publicUrl, {
      headers: { "User-Agent": HEADERS["User-Agent"] },
      next: { revalidate: 7200 },
      signal: AbortSignal.timeout(4500),
    });
    if (!r.ok) return null;
    const html = await r.text();

    // 1. og:image / twitter:image meta etiketleri
    for (const m of html.matchAll(/<meta\b[^>]*>/gi)) {
      const tag = m[0];
      const prop = (nitelikDegeriAl(tag, "property") || nitelikDegeriAl(tag, "name") || "").toLowerCase();
      if (prop === "og:image" || prop === "twitter:image") {
        const u = gorselUrlNormalizeEt(nitelikDegeriAl(tag, "content"));
        if (u) return u;
      }
    }

    // 2. Doğrudan haber kapak görseli (/fotograf/haberler/ veya /fotograf/fotoGaleri/)
    const haberGorselMatch = html.match(
      /(?:https?:\/\/www\.uskudar\.bel\.tr)?(\/fotograf\/(?:haberler|fotoGaleri)\/[^"'\s<>]+)/i
    );
    if (haberGorselMatch) {
      const u = gorselUrlNormalizeEt(haberGorselMatch[0]);
      if (u) return u;
    }

    return null;
  } catch {
    return null;
  }
}

async function detayCek(ajaxPath: string): Promise<{
  imageUrl: string | null;
  summary: string | null;
  content: string | null;
}> {
  try {
    const cleanPath = ajaxPath.split("?")[0];
    const r = await fetch(`${BASE_URL}${cleanPath}`, {
      headers: HEADERS,
      next: { revalidate: 7200 },
      signal: AbortSignal.timeout(4500),
    });
    if (!r.ok) return { imageUrl: null, summary: null, content: null };
    const html = await r.text();

    const imageUrl = kapakGorseliCikar(html);

    // Paragraflar
    const paragraflar = [...html.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)]
      .map((m) => stripTags(m[1]))
      .filter((t) => t.length > 15);

    const summary = paragraflar[0] ?? null;
    const content = paragraflar.length ? paragraflar.join("\n\n") : null;

    return { imageUrl, summary, content };
  } catch {
    return { imageUrl: null, summary: null, content: null };
  }
}

/**
 * Üsküdar Belediyesi güncel haberler sayfasından son haberleri çeker (2 saatlik Next.js cache).
 * Hata veya yapı değişikliği durumunda boş dizi [] döndürür.
 */
export async function uskudarBelediyesiHaberleriniGetir(limit = 5): Promise<NeighborhoodNews[]> {
  if (limit <= 0) return [];
  try {
    const r = await fetch(LISTE_URL, {
      headers: HEADERS,
      next: { revalidate: 7200 },
      signal: AbortSignal.timeout(4500),
    });
    if (!r.ok) return [];
    const html = await r.text();

    const eslesmeler = [
      ...html.matchAll(/<a[^>]+data-href=["'](\/tr\/main\/ajaxGuncel\/news\/[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi),
    ].slice(0, limit);

    if (!eslesmeler.length) return [];

    const simdiIso = new Date().toISOString();
    const haberler = await Promise.all(
      eslesmeler.map(async (m, idx) => {
        const ajaxPath = m[1];
        const title = stripTags(m[2]);
        const cleanAjax = ajaxPath.split("?")[0];
        const publicPath = cleanAjax.replace("/tr/main/ajaxGuncel/news/", "/tr/main/news/");
        const external_link = `${BASE_URL}${publicPath}`;
        const idParca = cleanAjax.split("/").pop() ?? String(idx);

        const detay = await detayCek(ajaxPath);
        const listeGorsel =
          detay.imageUrl ??
          kapakGorseliCikar(m[2]) ??
          (await herkeseAcikKapakGorseliCek(external_link));

        return {
          id: `uskudar-${idParca}`,
          title,
          summary: detay.summary,
          content: detay.content,
          category: "ÜSKÜDAR BLD." as const,
          image_url: listeGorsel,
          external_link,
          is_active: true,
          sort_order: 100 + idx,
          created_at: simdiIso,
        };
      })
    );

    return haberler.filter((h) => h.title.length > 0);
  } catch {
    return [];
  }
}
