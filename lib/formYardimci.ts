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

/**
 * Serbest metin / açıklama alanlarında Türkiye cep ve sabit telefon
 * numaralarını (05xx, +90 5xx, boşluklu/tireli yazımlar dahil) yakalar.
 */
const TR_TELEFON_REGEX =
  /(?<!\d)(?:(?:\+|00)?90[\s.-]*)?(?:\(?0?5\d{2}\)?|\(?0?[2-4]\d{2}\)?)(?:[\s.-]*\d){7}(?!\d)/;

export const ACIKLAMA_TELEFON_UYARI =
  "Kişisel veri gizliliği için açıklama alanına telefon numarası yazmayın.";

export const KVKK_TOPLULUK_METNI =
  "İçerikte üçüncü şahıslara ait kişisel veri bulunmadığını ve topluluk kurallarını kabul ediyorum.";

export function metindeTelefonVarMi(metin: string | null | undefined): boolean {
  if (!metin) return false;
  return TR_TELEFON_REGEX.test(metin);
}
