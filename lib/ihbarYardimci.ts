import { KAYIP_BULUNAN_TURLERI, type IhbarTuru, type KayipBulunanTuru } from "@/lib/types";

export const GORDUM_ON_EK = "[GÖRÜLDÜ / BİLGİ]";

/** Kaydın "[GÖRÜLDÜ / BİLGİ]" yanıtı olup olmadığını kontrol eder. */
export function gordumBilgisiMi(aciklama?: string | null): boolean {
  return (aciklama?.trim() ?? "").startsWith(GORDUM_ON_EK);
}

/** "[GÖRÜLDÜ / BİLGİ]" kaydı veya aynı sokak/türdeki fotoğrafsız kayıt için ana ilanın görsel URL'sini bulur. */
export function anaIlanGorseliBul<
  T extends { id: string; sokak_adi: string; tur?: IhbarTuru | null; aciklama?: string | null; gorsel_url?: string | null },
>(kayit: T, liste: T[]): string | null {
  if (kayit.gorsel_url) return null;
  const gordumMu = gordumBilgisiMi(kayit.aciklama);
  const kayitTur = kayit.tur ?? "genel";
  if (!gordumMu && !kayipBulunanMi(kayitTur)) return null;
  const hedefSokak = kayit.sokak_adi.trim().toLocaleLowerCase("tr-TR");
  const anaIlan = liste.find(
    (x) =>
      x.id !== kayit.id &&
      Boolean(x.gorsel_url) &&
      !gordumBilgisiMi(x.aciklama) &&
      x.sokak_adi.trim().toLocaleLowerCase("tr-TR") === hedefSokak &&
      (gordumMu || (x.tur ?? "genel") === kayitTur)
  );
  return anaIlan?.gorsel_url ?? null;
}

/** İhbar türünün Kayıp / Bulunan kategorilerinden biri olup olmadığını kontrol eder. */
export function kayipBulunanMi(tur?: IhbarTuru): tur is KayipBulunanTuru {
  return !!tur && (KAYIP_BULUNAN_TURLERI as string[]).includes(tur);
}

/** Kart üzerindeki aksiyon butonunun kategoriye göre metnini döndürür. */
export function gordumButonEtiketi(tur?: IhbarTuru): string {
  if (tur === "bulunan_esya") return "Bana Ait / Haber Ver";
  if (tur === "bulunan_hayvan") return "Benim / Sahibi Benim";
  return "Gördüm / Haber Ver";
}

/** Bilgi/yanıt modalının kategoriye göre başlığını döndürür. */
export function gordumModalBasligi(tur?: KayipBulunanTuru): string {
  if (tur === "bulunan_esya") return "Bana Ait / Haber Ver";
  if (tur === "bulunan_hayvan") return "Benim / Sahibi Benim";
  return "Görüldü / Bilgi Ver";
}

/** Çözüldü/bulundu durumundaki kartların yeşil rozet metnini döndürür. */
export function cozulenDurumEtiketi(tur?: IhbarTuru): string {
  if (tur === "kayip_hayvan" || tur === "kayip_esya") return "BULUNDU";
  if (tur === "bulunan_hayvan" || tur === "bulunan_esya") return "SAHİBİ BULUNMUŞTUR";
  return "ÇÖZÜLDÜ";
}
