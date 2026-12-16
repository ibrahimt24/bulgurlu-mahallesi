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

    // Kapak görseli (fotoGaleri)
    const imgMatch = html.match(/https:\/\/www\.uskudar\.bel\.tr\/fotograf\/fotoGaleri\/[^"'\s<>]+/i);
    const imageUrl = imgMatch ? imgMatch[0] : null;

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

        return {
          id: `uskudar-${idParca}`,
          title,
          summary: detay.summary,
          content: detay.content,
          category: "ÜSKÜDAR BLD." as const,
          image_url: detay.imageUrl,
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
