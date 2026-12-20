import { createClient } from "@/lib/supabase/client";

/** Esnaf iletişim / yönlendirme tıklama sayacını arka planda atomik olarak +1 artırır. */
export function esnafTiklaSay(id: string): void {
  createClient()
    .rpc("artir_esnaf_tiklanma", { esnaf_id: id })
    .then(
      () => {},
      () => {}
    );
}

/** Google Maps `q=lat,lng` URL'sinden koordinat çifti çözer. */
export function koordinatCoz(url: string): [number, number] | null {
  const m = url.match(/[?&]q=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  if (!m) return null;
  const lat = Number(m[1]);
  const lng = Number(m[2]);
  return Number.isFinite(lat) && Number.isFinite(lng) ? [lat, lng] : null;
}

/** Nominatim üzerinden koordinata karşılık kısa ve temiz adres metni döndürür. */
export async function tersGeocodeAdresGetir(
  lat: number,
  lng: number,
  signal?: AbortSignal
): Promise<string> {
  const res = await fetch(
    `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=tr`,
    { signal: signal ?? AbortSignal.timeout(6000) }
  );
  if (!res.ok) return "";
  const data = (await res.json()) as {
    display_name?: string;
    address?: Record<string, string>;
  };
  const addr = data?.address ?? {};
  const yol = (addr.road || addr.pedestrian || addr.street || "").trim();
  const kapiNo = (addr.house_number || "").trim();
  const yolParca = yol && kapiNo ? `${yol} No:${kapiNo}` : yol;
  const mahalle = (addr.neighbourhood || addr.suburb || addr.quarter || "").trim();
  const parcalar = [yolParca, mahalle && mahalle !== yol ? mahalle : ""].filter(Boolean);
  if (parcalar.length > 0) return parcalar.join(", ");
  return (data?.display_name || "").trim();
}
