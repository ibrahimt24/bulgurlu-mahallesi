/**
 * Türkiye GSM numarası maskeleme yardımcısı:
 * - Yalnızca rakamları alır
 * - Kullanıcı 0 yazmadan doğrudan 5 (veya başka rakam) ile başlarsa başına 0 ekler
 * - En fazla 11 rakam kabul eder ve 0555 555 55 55 (4-3-2-2) biçiminde döndürür
 */
export function telefonMaskele(deger: string): string {
  let rakamlar = deger.replace(/\D/g, "");
  if (!rakamlar) return "";
  if (!rakamlar.startsWith("0")) {
    rakamlar = `0${rakamlar}`;
  }
  rakamlar = rakamlar.slice(0, 11);

  const p1 = rakamlar.slice(0, 4);
  const p2 = rakamlar.slice(4, 7);
  const p3 = rakamlar.slice(7, 9);
  const p4 = rakamlar.slice(9, 11);
  return [p1, p2, p3, p4].filter(Boolean).join(" ");
}
