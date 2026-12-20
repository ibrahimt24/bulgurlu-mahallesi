/**
 * Verilen ISO tarihini son 24 saat için göreceli ("Az önce", "6 dk önce", "3 sa önce"),
 * 24 saati geçen kayıtlar için kısa Türkçe tarih ("18 Ara", farklı yılsa "18 Ara 2025") olarak döndürür.
 */
export function zamanOnce(iso: string, simdiMs: number): string {
  const tarih = new Date(iso);
  const ms = tarih.getTime();
  if (!Number.isFinite(ms)) return "";
  const farkMs = Math.max(0, simdiMs - ms);
  if (farkMs < 60_000) return "Az önce";
  const dk = Math.floor(farkMs / 60_000);
  if (dk < 60) return `${dk} dk önce`;
  const sa = Math.floor(dk / 60);
  if (sa < 24) return `${sa} sa önce`;

  const simdiYil = new Date(simdiMs).toLocaleDateString("tr-TR", {
    timeZone: "Europe/Istanbul",
    year: "numeric",
  });
  const kayitYil = tarih.toLocaleDateString("tr-TR", {
    timeZone: "Europe/Istanbul",
    year: "numeric",
  });
  return tarih.toLocaleDateString("tr-TR", {
    timeZone: "Europe/Istanbul",
    day: "numeric",
    month: "short",
    ...(simdiYil !== kayitYil ? { year: "numeric" } : {}),
  });
}

/** Tam Türkiye tarih ve saatini döndürür (ör. "20 Ara 2026 03:20"). */
export function tamTarihSaat(iso?: string | null): string {
  if (!iso) return "";
  const tarih = new Date(iso);
  if (!Number.isFinite(tarih.getTime())) return "";
  const gunAyYil = tarih.toLocaleDateString("tr-TR", {
    timeZone: "Europe/Istanbul",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const saat = tarih.toLocaleTimeString("tr-TR", {
    timeZone: "Europe/Istanbul",
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${gunAyYil} ${saat}`;
}
