import { KAYIP_BULUNAN_TURLERI, type IhbarTuru, type KayipBulunanTuru } from "@/lib/types";
import { guvenliDisUrl } from "@/lib/disBaglanti";
import { zamanOnce } from "@/lib/tarihYardimci";

export const GORDUM_ON_EK = "[GÖRÜLDÜ / BİLGİ]";
export const DUZELTME_ON_EK = "[DÜZELTME / HATA]";

/** Kaydın çoklu (gorsel_urls) veya tekli (gorsel_url) görsel URL'lerini tekilleştirilmiş dizi olarak döndürür. */
export function gorselleriGetir(
  item?: { gorsel_url?: string | null; gorsel_urls?: string[] | null } | null
): string[] {
  if (!item) return [];
  if (Array.isArray(item.gorsel_urls) && item.gorsel_urls.length > 0) {
    const temiz = item.gorsel_urls
      .filter((u): u is string => typeof u === "string" && u.trim().length > 0)
      .map((u) => u.trim());
    if (temiz.length > 0) return Array.from(new Set(temiz));
  }
  return item.gorsel_url && item.gorsel_url.trim() ? [item.gorsel_url.trim()] : [];
}

export interface TemizGordumNotu {
  id: string;
  gonderen: string;
  metin: string;
  created_at: string;
  is_admin?: boolean;
}

/** Kaydın "[GÖRÜLDÜ / BİLGİ]" yanıtı olup olmadığını kontrol eder. */
export function gordumBilgisiMi(aciklama?: string | null): boolean {
  return (aciklama?.trim() ?? "").startsWith(GORDUM_ON_EK);
}

/** Kaydın "[DÜZELTME / HATA]" talebi olup olmadığını kontrol eder. */
export function duzeltmeTalebiMi(aciklama?: string | null): boolean {
  return (aciklama?.trim() ?? "").startsWith(DUZELTME_ON_EK);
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
    is_admin?: boolean;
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
      return { id: x.id, gonderen, metin, created_at: x.created_at, is_admin: Boolean(x.is_admin) };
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
  const klasikKb =
    kayitTur === "kayip_hayvan" ||
    kayitTur === "bulunan_hayvan" ||
    kayitTur === "kayip_esya" ||
    kayitTur === "bulunan_esya";
  if (!gordumMu && !klasikKb) return null;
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
  if (tur === "sahiplendirme") return "İletişime Geç";
  if (tur === "satilik_araniyor") return "İletişime Geç / Bilgi Al";
  if (tur === "bulunan_esya") return "Bana Ait / Haber Ver";
  if (tur === "bulunan_hayvan") return "Benim / Sahibi Benim";
  if (tur === "kaza" || tur === "trafik" || tur === "etkinlik") return "Hata / Düzeltme Bildir";
  return "Gördüm / Haber Ver";
}

/** Bilgi/yanıt modalının kategoriye göre başlığını döndürür. */
export function gordumModalBasligi(tur?: KayipBulunanTuru): string {
  if (tur === "sahiplendirme") return "Sahiplendirme İletişimi";
  if (tur === "satilik_araniyor") return "İletişime Geç / Bilgi Al";
  if (tur === "bulunan_esya") return "Bana Ait / Haber Ver";
  if (tur === "bulunan_hayvan") return "Benim / Sahibi Benim";
  if (tur === "kaza" || tur === "trafik" || tur === "etkinlik") return "Hata / Düzeltme Bildir";
  return "Görüldü / Bilgi Ver";
}

/** Çözüldü/bulundu durumundaki kartların yeşil rozet metnini döndürür. */
export function cozulenDurumEtiketi(tur?: IhbarTuru): string {
  if (tur === "kayip_hayvan" || tur === "kayip_esya") return "BULUNDU";
  if (tur === "bulunan_hayvan" || tur === "bulunan_esya") return "SAHİBİ BULUNDU";
  if (tur === "sahiplendirme") return "SAHİPLENDİRİLDİ";
  if (tur === "satilik_araniyor") return "TAMAMLANDI";
  if (tur === "etkinlik") return "SONA ERDİ";
  return "ÇÖZÜLDÜ";
}

/** `satilik_araniyor` ön eklerini de dikkate alarak çözüldü rozet etiketini döndürür. */
export function cozulduRozetEtiketi(tur?: IhbarTuru, baslik?: string | null): string {
  if (tur === "satilik_araniyor") {
    const { altRozet } = satilikOnEkAyir((baslik ?? "").trim());
    if (altRozet === "SATILIK") return "SATILDI";
    if (altRozet === "KİRALIK") return "KİRALANDI";
    if (altRozet === "ARANIYOR") return "BULUNDU";
    return "TAMAMLANDI";
  }
  return cozulenDurumEtiketi(tur);
}

const COZULDU_GORUNURLUK_MS = 24 * 60 * 60 * 1000;

/**
 * Çözülmüş (`cozuldu === true`) bildirimlerin 24 saat boyunca pasif görünüp
 * sonrasında herkese açık ekranlardan kalkmasını belirler.
 * `bitis_zamani` ayarlanmışsa doğrudan onu, yoksa `cozulme_tarihi` / `updated_at` / `created_at` alanını kullanır.
 */
export function cozulduGorunurMu(
  ihbar: {
    cozuldu?: boolean | null;
    bitis_zamani?: string | null;
    cozulme_tarihi?: string | null;
    updated_at?: string | null;
    created_at?: string | null;
  },
  simdiMs = Date.now()
): boolean {
  if (!ihbar.cozuldu) return true;
  if (ihbar.bitis_zamani) {
    const bitisMs = new Date(ihbar.bitis_zamani).getTime();
    if (Number.isFinite(bitisMs)) return bitisMs > simdiMs;
  }
  const referans = ihbar.cozulme_tarihi || ihbar.updated_at || ihbar.created_at;
  if (!referans) return true;
  const referansMs = new Date(referans).getTime();
  if (!Number.isFinite(referansMs)) return true;
  return simdiMs - referansMs < COZULDU_GORUNURLUK_MS;
}

/** Süreli bildirimin bitiş zamanının geçip geçmediğini kontrol eder. */
export function ihbarSuresiDolduMu(bitisZamani?: string | null, simdiMs = Date.now()): boolean {
  if (!bitisZamani) return false;
  const t = new Date(bitisZamani).getTime();
  return Number.isFinite(t) && t <= simdiMs;
}

/** Süreli bildirimler için kalan süre metnini döndürür (ör. "42 dk kaldı", "3 sa kaldı"). */
export function ihbarKalanSureMetni(bitisZamani?: string | null, simdiMs = Date.now()): string | null {
  if (!bitisZamani) return null;
  const t = new Date(bitisZamani).getTime();
  if (!Number.isFinite(t)) return null;
  const farkMs = t - simdiMs;
  if (farkMs <= 0) return "Süresi doldu";
  const dk = Math.max(1, Math.ceil(farkMs / 60000));
  if (dk < 60) return `${dk} dk kaldı`;
  const sa = Math.floor(dk / 60);
  const kalanDk = dk % 60;
  if (sa < 6 && kalanDk > 0) return `${sa} sa ${kalanDk} dk kaldı`;
  return `${sa} sa kaldı`;
}

/** Süreli/anlık bildirimlerde tam Türkiye saatini (veya 24 sa / etkinlikte gün+saat) gösterir. */
export function bildirimZamanMetni(createdAt: string, simdiMs: number, tur?: IhbarTuru): string {
  const goreceli = zamanOnce(createdAt, simdiMs);
  if (tur !== "kaza" && tur !== "trafik" && tur !== "etkinlik") {
    return goreceli;
  }
  const tarih = new Date(createdAt);
  const ms = tarih.getTime();
  if (!Number.isFinite(ms)) return goreceli;
  if (tur === "etkinlik" || simdiMs - ms >= 24 * 60 * 60_000) {
    const gunAy = tarih.toLocaleDateString("tr-TR", {
      timeZone: "Europe/Istanbul",
      day: "numeric",
      month: "short",
    });
    const saat = tarih.toLocaleTimeString("tr-TR", {
      timeZone: "Europe/Istanbul",
      hour: "2-digit",
      minute: "2-digit",
    });
    return `${gunAy} ${saat}`;
  }
  const saat = tarih.toLocaleTimeString("tr-TR", {
    timeZone: "Europe/Istanbul",
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${saat} · ${goreceli}`;
}

/** Cep telefonu numarasını temizleyip 905xxxxxxxxx formatına çevirir; geçersizse null döndürür. */
export function whatsappNumaraTemizle(tel?: string | null): string | null {
  const rakam = (tel ?? "").replace(/\D/g, "");
  if (rakam.length === 11 && rakam.startsWith("05")) {
    return `90${rakam.slice(1)}`;
  }
  if (rakam.length === 10 && rakam.startsWith("5")) {
    return `90${rakam}`;
  }
  if (rakam.length === 12 && rakam.startsWith("905")) {
    return rakam;
  }
  return null;
}

/** Geçerli numara ve opsiyonel başlıkla hazır WhatsApp sohbet bağlantısı üretir. */
export function whatsappUrlOlustur(tel?: string | null, baslik?: string | null): string | null {
  const temiz = whatsappNumaraTemizle(tel);
  if (!temiz) return null;
  const temizBaslik = baslik?.trim();
  const mesaj = temizBaslik
    ? `Bulgurlu Mahallesi uygulamasındaki "${temizBaslik}" ilanınız için yazıyorum.`
    : "Bulgurlu Mahallesi uygulamasındaki ilanınız için yazıyorum.";
  return `https://wa.me/${temiz}?text=${encodeURIComponent(mesaj)}`;
}

/** Instagram kullanıcı adı veya URL'sini temizleyip yalnızca güvenli kullanıcı adını döndürür. */
export function instagramKullaniciTemizle(ham?: string | null): string | null {
  let deger = (ham ?? "").trim();
  if (!deger) return null;
  deger = deger.replace(/^https?:\/\/(www\.)?instagram\.com\//i, "");
  deger = deger.replace(/^(www\.)?instagram\.com\//i, "");
  deger = deger.split(/[/?#]/)[0]?.trim() ?? "";
  deger = deger.replace(/^@+/, "");
  deger = deger.replace(/[^a-zA-Z0-9._]/g, "");
  return deger || null;
}

/** `satilik_araniyor` başlığındaki [Satılık]/[Kiralık]/[Aranıyor] ön ekini yalnızca görünüm için ayırır. */
export function satilikOnEkAyir(metin: string): {
  altRozet: "SATILIK" | "KİRALIK" | "ARANIYOR" | null;
  temizMetin: string;
} {
  const m = metin.match(/^\[(Satılık|Kiralık|Aranıyor)\]\s*/i);
  if (!m) return { altRozet: null, temizMetin: metin };
  const key = m[1].toLocaleLowerCase("tr-TR");
  const altRozet =
    key === "satılık" ? "SATILIK" : key === "kiralık" ? "KİRALIK" : "ARANIYOR";
  return { altRozet, temizMetin: metin.slice(m[0].length).trim() };
}

/** `aciklama` içindeki `İlan Linki: https://...` satırını ayırır ve güvenli URL/etiket döndürür. */
export function ilanLinkiCikar(metin: string): {
  temizMetin: string;
  ilanUrl: string | null;
  ilanEtiket: string | null;
} {
  let ilanUrl: string | null = null;
  const satirlar = metin.split("\n");
  const kalan: string[] = [];
  for (const satir of satirlar) {
    const m = satir.trim().match(/^İlan\s+Linki:\s*(https:\/\/\S+)$/i);
    if (m && !ilanUrl) {
      const guvenli = guvenliDisUrl(m[1]);
      if (guvenli && guvenli.startsWith("https://")) {
        ilanUrl = guvenli;
        continue;
      }
    }
    kalan.push(satir);
  }
  let ilanEtiket: string | null = null;
  if (ilanUrl) {
    try {
      const host = new URL(ilanUrl).hostname.toLocaleLowerCase("en-US");
      if (host.includes("sahibinden.com")) ilanEtiket = "Sahibinden'de Gör";
      else if (host.includes("letgo.com")) ilanEtiket = "Letgo'da Gör";
      else ilanEtiket = "İlanı Gör";
    } catch {
      ilanEtiket = "İlanı Gör";
    }
  }
  return { temizMetin: kalan.join("\n").trim(), ilanUrl, ilanEtiket };
}

/** `aciklama` içindeki `Ücret: Ücretsiz` etiketini ayırır ve temiz metin + bayrak döndürür. */
export function ilanUcretsizAyir(aciklama: string | null | undefined): {
  ucretsiz: boolean;
  temizMetin: string;
} {
  const metin = aciklama ?? "";
  let ucretsiz = false;
  const kalan: string[] = [];
  for (const satir of metin.split("\n")) {
    if (/^Ücret:\s*Ücretsiz$/i.test(satir.trim())) {
      ucretsiz = true;
      continue;
    }
    kalan.push(satir);
  }
  return { ucretsiz, temizMetin: kalan.join("\n").trim() };
}

/** `aciklama` içindeki `Fiyat: ...` satırını ayırır ve temiz metin + fiyat etiketi döndürür. */
export function ilanFiyatAyir(aciklama: string | null | undefined): {
  fiyat: string | null;
  temizMetin: string;
} {
  const metin = aciklama ?? "";
  let fiyat: string | null = null;
  const kalan: string[] = [];
  for (const satir of metin.split("\n")) {
    const m = satir.trim().match(/^Fiyat:\s*(.+)$/i);
    if (m && !fiyat) {
      fiyat = m[1].trim() || null;
      continue;
    }
    kalan.push(satir);
  }
  return { fiyat, temizMetin: kalan.join("\n").trim() };
}

/** Fiyat girdisini yalnızca rakam bırakıp Türkçe binlik ayraçla biçimlendirir (ör. "1500" -> "1.500"). */
export function fiyatFormatla(ham: string): string {
  const rakam = ham.replace(/\D/g, "").slice(0, 10);
  if (!rakam) return "";
  return Number(rakam).toLocaleString("tr-TR");
}

/** Kayıtta en az bir doğrudan iletişim kanalı (telefon, WhatsApp, Instagram, ilan linki) olup olmadığını döndürür. */
export function dogrudanIletisimVarMi(bilgi: {
  telefon?: string | null;
  whatsapp?: string | null;
  instagram?: string | null;
  ilanUrl?: string | null;
}): boolean {
  return Boolean(
    (bilgi.telefon && bilgi.telefon.trim()) ||
      (bilgi.whatsapp && bilgi.whatsapp.trim()) ||
      (bilgi.instagram && instagramKullaniciTemizle(bilgi.instagram)) ||
      (bilgi.ilanUrl && bilgi.ilanUrl.trim())
  );
}
