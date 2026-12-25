const KUCUK_BAGLACLAR = new Set([
  "ve",
  "veya",
  "ile",
  "de",
  "da",
  "ki",
  "için",
  "mi",
  "mı",
  "mu",
  "mü",
]);

/**
 * Türkçe karakter kurallarına (İ/i, I/ı) tam uyumlu başlık biçimlendirici.
 * Yalnızca tamamı (veya çoğunluğu) BÜYÜK HARF olan başlıkları doğal başlık düzenine çevirir;
 * halihazırda normal/karma yazılmış başlıkları olduğu gibi bırakır.
 */
export function formatTurkishTitle(text: string | null | undefined): string {
  if (!text) return "";
  const temiz = text.trim();
  if (!temiz) return "";

  const harfler = temiz.match(/\p{L}/gu);
  if (!harfler || harfler.length === 0) return temiz;

  const buyukHarfSayisi = harfler.filter(
    (ch) => ch === ch.toLocaleUpperCase("tr-TR") && ch !== ch.toLocaleLowerCase("tr-TR")
  ).length;

  // Zaten doğal/karma yazılmış metinleri bozma
  if (buyukHarfSayisi / harfler.length < 0.7) {
    return temiz;
  }

  return temiz
    .split(/(\s+)/)
    .map((parca, idx) => {
      if (!parca.trim()) return parca;
      const kucuk = parca.toLocaleLowerCase("tr-TR");
      if (idx > 0 && KUCUK_BAGLACLAR.has(kucuk)) {
        return kucuk;
      }
      // Kesme işaretli kelimelerde (örn. "ÜSKÜDAR'DAN") eki küçük bırak
      return kucuk.replace(/^([^\p{L}]*)(\p{L})/u, (_, on, ilk) => {
        return `${on}${ilk.toLocaleUpperCase("tr-TR")}`;
      });
    })
    .join("");
}
