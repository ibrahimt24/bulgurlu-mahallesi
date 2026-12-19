import { KAYIP_BULUNAN_TURLERI, type IhbarTuru, type KayipBulunanTuru } from "@/lib/types";

export const GORDUM_ON_EK = "[GÖRÜLDÜ / BİLGİ]";

export interface TemizGordumNotu {
  id: string;
  gonderen: string;
  metin: string;
  created_at: string;
}

/** Kaydın "[GÖRÜLDÜ / BİLGİ]" yanıtı olup olmadığını kontrol eder. */
export function gordumBilgisiMi(aciklama?: string | null): boolean {
  return (aciklama?.trim() ?? "").startsWith(GORDUM_ON_EK);
}

/** "[GÖRÜLDÜ / BİLGİ] [Gönderen: ...] <metin> (İlan: ...)" metnini temizler. */
export function gordumNotuAyristir(aciklama?: string | null): { gonderen: string; metin: string } {
  const ham = (aciklama ?? "").trim();
  let kalan = ham.replace(/^\[GÖRÜLDÜ \/ BİLGİ\]\s*/i, "");
  let gonderen = "Mahalle sakini";
  const gonderenEslesme = kalan.match(/^\[Gönderen:\s*([^\]]+)\]\s*/i);
  if (gonderenEslesme) {
    gonderen = gonderenEslesme[1].trim() || "Mahalle sakini";
    kalan = kalan.slice(gonderenEslesme[0].length);
  }
  kalan = kalan.replace(/\s*\(İlan:[\s\S]*\)$/, "").trim();
  return { gonderen, metin: kalan };
}

/** Ana ilana bağlı tüm onaylı [GÖRÜLDÜ / BİLGİ] notlarını en yeniden eskiye doğru döndürür. */
export function ilanGordumNotlariBul<
  T extends {
    id: string;
    sokak_adi: string;
    aciklama: string;
    tur?: IhbarTuru | null;
    created_at: string;
    ana_ihbar_id?: string | null;
  },
>(anaIlan: T, liste: T[]): TemizGordumNotu[] {
  const hedefTur = anaIlan.tur ?? "genel";
  const hedefSokak = anaIlan.sokak_adi.trim().toLocaleLowerCase("tr-TR");
  return liste
    .filter((x) => {
      if (x.id === anaIlan.id || !gordumBilgisiMi(x.aciklama)) return false;
      if (x.ana_ihbar_id) return x.ana_ihbar_id === anaIlan.id;
      return (
        (x.tur ?? "genel") === hedefTur &&
        x.sokak_adi.trim().toLocaleLowerCase("tr-TR") === hedefSokak
      );
    })
    .map((x) => {
      const { gonderen, metin } = gordumNotuAyristir(x.aciklama);
      return { id: x.id, gonderen, metin, created_at: x.created_at };
    })
    .filter((n) => n.metin.length > 0)
    .sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));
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
