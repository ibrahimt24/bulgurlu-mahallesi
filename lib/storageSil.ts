import { createClient } from "@/lib/supabase/client";

/**
 * Verilen Supabase Storage public URL'sinden ilgili bucket içindeki dosya yolunu çıkarıp siler.
 * URL boşsa, farklı bir bucket'a aitse veya silme başarısız olursa sessizce geçer.
 */
export async function storageGorselSil(bucket: string, url?: string | null): Promise<void> {
  if (!url) return;
  try {
    const isaret = `/storage/v1/object/public/${bucket}/`;
    const idx = url.indexOf(isaret);
    if (idx === -1) return;
    const hamYol = url.slice(idx + isaret.length).split("?")[0];
    const dosyaYolu = decodeURIComponent(hamYol);
    if (!dosyaYolu) return;
    await createClient().storage.from(bucket).remove([dosyaYolu]);
  } catch {
    // Veritabanı silme işlemini asla engellemesin
  }
}

/** Verilen URL listesindeki tüm benzersiz Supabase Storage dosyalarını siler. */
export async function storageGorselleriSil(
  bucket: string,
  urller: (string | null | undefined)[]
): Promise<void> {
  const benzersiz = Array.from(
    new Set(urller.filter((u): u is string => typeof u === "string" && u.trim().length > 0))
  );
  if (benzersiz.length === 0) return;
  await Promise.all(benzersiz.map((u) => storageGorselSil(bucket, u)));
}
