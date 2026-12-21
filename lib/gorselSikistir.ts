/**
 * Seçilen görseli yüklemeden önce tarayıcıda HTML5 <canvas> ile
 * maksimum `maxGenislik` (varsayılan 1080px) genişliğe ölçekler ve WebP/JPEG olarak sıkıştırır.
 */
export async function gorselSikistir(
  dosya: File,
  maxGenislik = 1080,
  kalite = 0.82
): Promise<File> {
  if (typeof window === "undefined" || !dosya.type.startsWith("image/")) {
    return dosya;
  }

  const kaynakUrl = URL.createObjectURL(dosya);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Görsel yüklenemedi."));
      el.src = kaynakUrl;
    });

    const olcek = img.naturalWidth > maxGenislik ? maxGenislik / img.naturalWidth : 1;
    const w = Math.max(1, Math.round(img.naturalWidth * olcek));
    const h = Math.max(1, Math.round(img.naturalHeight * olcek));

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return dosya;
    ctx.drawImage(img, 0, 0, w, h);

    const cikti = async (mime: string): Promise<Blob | null> =>
      new Promise((res) => canvas.toBlob((b) => res(b), mime, kalite));

    let blob = await cikti("image/webp");
    let uzanti = "webp";
    if (!blob || blob.size === 0) {
      blob = await cikti("image/jpeg");
      uzanti = "jpg";
    }
    if (!blob) return dosya;

    const ad = dosya.name.replace(/\.[^.]+$/, "") || "hikaye";
    return new File([blob], `${ad}.${uzanti}`, { type: blob.type });
  } catch (err) {
    const heicMi =
      /\.(heic|heif)$/i.test(dosya.name) || /image\/hei(c|f)/i.test(dosya.type);
    if (heicMi) {
      throw err instanceof Error ? err : new Error("HEIC görsel formatı desteklenmiyor.");
    }
    return dosya;
  } finally {
    URL.revokeObjectURL(kaynakUrl);
  }
}
