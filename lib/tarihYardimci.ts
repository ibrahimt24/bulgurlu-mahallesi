/**
 * Verilen ISO tarihini mevcut zamana göre kısa Türkçe göreceli metne çevirir.
 */
export function zamanOnce(iso: string, simdiMs: number): string {
  const dk = Math.max(1, Math.round((simdiMs - new Date(iso).getTime()) / 60000));
  if (dk < 60) return `${dk} dk önce`;
  const sa = Math.round(dk / 60);
  if (sa < 24) return `${sa} sa önce`;
  return `${Math.round(sa / 24)} gün önce`;
}
