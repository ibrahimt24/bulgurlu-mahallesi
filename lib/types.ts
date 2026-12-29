export type DuyuruKategori = "acil_kesinti" | "kayip_ilan" | "yol_ulasim" | "belediye_muhtarlik";
export type EsnafKategori =
  | "market_bakkal"
  | "cilingir"
  | "tesisat_kombi"
  | "veteriner"
  | "taksi"
  | "nobetci_market_firin"
  | "pet_shop"
  | "elektrikci"
  | "berber_kuafor"
  | "yeme_icme_kafe"
  | "oto_servis_yikama"
  | "kuru_temizleme_terzi"
  | "firin_pastane"
  | "manav_sarkuteri"
  | "kasap"
  | "tekel_bufe"
  | "eczane"
  | "nalbur_hirdavat"
  | "kirtasiye_fotokopi"
  | "telefon_bilgisayar_tamir"
  | "beyaz_esya_tamir"
  | "boyaci_tadilat_camci"
  | "mobilya_doseme"
  | "nakliyat_kargo"
  | "cicekci"
  | "spor_salonu_studyo"
  | "guzellik_estetik"
  | "kres_etut_dershane"
  | "su_tup_bayii"
  | "internet_elektronik"
  | "surucu_kursu"
  | "fotografci"
  | "diger";

export interface Duyuru {
  id: string;
  baslik: string;
  aciklama: string;
  kategori: DuyuruKategori;
  kurum_adi: string | null;
  etkilenen_sokaklar: string | null;
  gorsel_url: string | null;
  instagram_url: string | null;
  bitis_zamani: string | null;
  push_gonderildi: boolean;
  aktif_mi: boolean;
  is_pinned?: boolean | null;
  created_at: string;
}

export interface NobetciEczane {
  id: string;
  eczane_adi: string;
  mahalle: string;
  adres: string;
  telefon: string;
  harita_url: string | null;
  nobet_tarihi: string;
  created_at: string;
}

export type GorselDurumu = "yok" | "bekliyor" | "onaylandi" | "reddedildi";

export type IhbarTuru =
  | "genel"
  | "kayip_hayvan"
  | "bulunan_hayvan"
  | "kayip_esya"
  | "bulunan_esya"
  | "kaza"
  | "trafik"
  | "etkinlik"
  | "sahiplendirme"
  | "satilik_araniyor";
export type KayipBulunanTuru = Exclude<IhbarTuru, "genel">;

export type GenelHaritaIkonu =
  | "varsayilan"
  | "sari_unlem"
  | "kirmizi_unlem"
  | "pati"
  | "duyuru";

export const GENEL_HARITA_IKONLARI: Array<{
  id: GenelHaritaIkonu;
  etiket: string;
  renk: string;
  golge: string;
}> = [
  { id: "varsayilan", etiket: "Varsayılan", renk: "#475569", golge: "rgba(71,85,105,0.42)" },
  { id: "sari_unlem", etiket: "Sarı Ünlem", renk: "#EAB308", golge: "rgba(234,179,8,0.45)" },
  { id: "kirmizi_unlem", etiket: "Kırmızı Uyarı", renk: "#DC2626", golge: "rgba(220,38,38,0.45)" },
  { id: "pati", etiket: "Hayvan / Pati", renk: "#F97316", golge: "rgba(249,115,22,0.45)" },
  { id: "duyuru", etiket: "Duyuru", renk: "#0EA5E9", golge: "rgba(14,165,233,0.45)" },
];

export const GENEL_HARITA_IKON_SVG: Record<
  Exclude<GenelHaritaIkonu, "varsayilan">,
  { viewBox: string; inner: string; fill: string; stroke: string; strokeWidth?: string }
> = {
  sari_unlem: {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "#FFFFFF",
    strokeWidth: "2",
    inner:
      '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  },
  kirmizi_unlem: {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "#FFFFFF",
    strokeWidth: "2",
    inner:
      '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  },
  pati: {
    viewBox: "0 0 24 24",
    fill: "#FFFFFF",
    stroke: "none",
    inner:
      '<circle cx="11" cy="4" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="4" cy="8" r="2"/><circle cx="20" cy="14" r="2"/><path d="M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.045Q6.52 17.48 4.46 16.84A3.5 3.5 0 0 1 5.5 10Z"/>',
  },
  duyuru: {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "#FFFFFF",
    strokeWidth: "2",
    inner:
      '<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
  },
};

export function genelHaritaIkonSvgString(
  id: Exclude<GenelHaritaIkonu, "varsayilan">,
  boyut = 18
): string {
  const def = GENEL_HARITA_IKON_SVG[id];
  const strokeAttrs =
    def.stroke !== "none"
      ? ` stroke="${def.stroke}" stroke-width="${def.strokeWidth ?? "2"}" stroke-linecap="round" stroke-linejoin="round"`
      : ' stroke="none"';
  const dikeyHiza =
    id === "sari_unlem" || id === "kirmizi_unlem" ? ";transform:translateY(-1px)" : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${boyut}" height="${boyut}" viewBox="${def.viewBox}" preserveAspectRatio="xMidYMid meet" fill="${def.fill}"${strokeAttrs} style="display:block;flex-shrink:0${dikeyHiza}" aria-hidden="true">${def.inner}</svg>`;
}

export interface Ihbar {
  id: string;
  gonderen_ad: string | null;
  gonderen_iletisim: string | null;
  whatsapp_tel?: string | null;
  instagram_kullanici?: string | null;
  sokak_adi: string;
  aciklama: string;
  gorsel_url: string | null;
  gorsel_urls?: string[] | null;
  gorsel_durumu?: GorselDurumu;
  bitis_zamani?: string | null;
  cihaz_id: string;
  tur?: IhbarTuru;
  telefon_paylas?: boolean;
  cozuldu?: boolean;
  enlem?: number | null;
  boylam?: number | null;
  ana_ihbar_id?: string | null;
  harita_ikon?: GenelHaritaIkonu | null;
  is_admin?: boolean;
  durum: "bekliyor" | "onaylandi" | "reddedildi";
  created_at: string;
}

export interface OnayliIhbar {
  id: string;
  sokak_adi: string;
  aciklama: string;
  gorsel_url: string | null;
  gorsel_urls?: string[] | null;
  gorsel_durumu?: GorselDurumu;
  bitis_zamani?: string | null;
  tur?: IhbarTuru;
  gonderen_ad?: string | null;
  paylasilan_iletisim?: string | null;
  whatsapp_tel?: string | null;
  instagram_kullanici?: string | null;
  cozuldu?: boolean;
  enlem?: number | null;
  boylam?: number | null;
  ana_ihbar_id?: string | null;
  harita_ikon?: GenelHaritaIkonu | null;
  is_admin?: boolean;
  created_at: string;
}

export const IHBAR_TURU_BILGI: Record<IhbarTuru, { etiket: string; kisa: string; rozet: string; serit: string; kayipMi?: boolean }> = {
  genel: { etiket: "GENEL / DİĞER", kisa: "GENEL / DİĞER", rozet: "bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800/70 dark:text-slate-200 dark:border-slate-700", serit: "border-l-[#475569]" },
  kayip_hayvan: { etiket: "KAYIP HAYVAN", kisa: "KAYIP HAYVAN", rozet: "bg-[#DC2626]/10 text-[#DC2626] border-[#DC2626]/30 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800/60", serit: "border-l-[#DC2626]", kayipMi: true },
  kayip_esya: { etiket: "KAYIP EŞYA", kisa: "KAYIP EŞYA", rozet: "bg-[#7C3AED]/10 text-[#7C3AED] border-[#7C3AED]/30 dark:bg-violet-950/50 dark:text-violet-300 dark:border-violet-800/60", serit: "border-l-[#7C3AED]", kayipMi: true },
  bulunan_hayvan: { etiket: "BULUNAN HAYVAN", kisa: "BULUNAN HAYVAN", rozet: "bg-[#10B981]/10 text-[#10B981] border-[#10B981]/30 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60", serit: "border-l-[#10B981]", kayipMi: false },
  bulunan_esya: { etiket: "BULUNAN EŞYA", kisa: "BULUNAN EŞYA", rozet: "bg-[#2563EB]/10 text-[#2563EB] border-[#2563EB]/30 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800/60", serit: "border-l-[#2563EB]", kayipMi: false },
  kaza: { etiket: "KAZA", kisa: "KAZA", rozet: "bg-[#E11D48]/10 text-[#E11D48] border-[#E11D48]/30 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60", serit: "border-l-[#E11D48]" },
  trafik: { etiket: "TRAFİK / YOL ÇALIŞMASI", kisa: "TRAFİK / YOL", rozet: "bg-[#D97706]/10 text-[#D97706] border-[#D97706]/30 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60", serit: "border-l-[#D97706]" },
  etkinlik: { etiket: "MAHALLE ETKİNLİĞİ", kisa: "ETKİNLİK", rozet: "bg-[#0D9488]/10 text-[#0D9488] border-[#0D9488]/30 dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-800/60", serit: "border-l-[#0D9488]" },
  sahiplendirme: { etiket: "SAHİPLENDİRME", kisa: "SAHİPLENDİRME", rozet: "bg-[#DB2777]/10 text-[#DB2777] border-[#DB2777]/30 dark:bg-pink-950/50 dark:text-pink-300 dark:border-pink-800/60", serit: "border-l-[#DB2777]" },
  satilik_araniyor: { etiket: "SATILIK / KİRALIK / ARANIYOR", kisa: "SATILIK / KİRALIK / ARANIYOR", rozet: "bg-[#92400E]/10 text-[#92400E] border-[#92400E]/30 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-700/60", serit: "border-l-[#92400E]" },
};

export const KAYIP_BULUNAN_TURLERI: KayipBulunanTuru[] = [
  "kayip_hayvan",
  "bulunan_hayvan",
  "kayip_esya",
  "bulunan_esya",
  "sahiplendirme",
  "satilik_araniyor",
  "kaza",
  "trafik",
  "etkinlik",
];

export const WHATSAPP_IZINLI_TURLER: IhbarTuru[] = [
  "sahiplendirme",
  "satilik_araniyor",
  "kayip_hayvan",
  "bulunan_hayvan",
  "kayip_esya",
  "bulunan_esya",
];

export interface Esnaf {
  id: string;
  isletme_adi: string;
  kategori: EsnafKategori;
  mahalle_id?: string | null;
  telefon: string;
  whatsapp_no: string | null;
  adres: string | null;
  harita_url?: string | null;
  instagram_url?: string | null;
  facebook_url?: string | null;
  web_sitesi?: string | null;
  aciklama: string | null;
  sira_no: number;
  aktif_mi: boolean;
  sponsorlu?: boolean;
  sponsor_bitis?: string | null;
  siparis_url?: string | null;
  kampanya_metni?: string | null;
  gorsel_url?: string | null;
  hero_goster?: boolean;
  hero_bitis_tarihi?: string | null;
  hero_sira_no?: number | null;
  esnafta_goster?: boolean;
  tiklanma_sayaci?: number;
  created_at: string;
}

export type DetayEsnaf = Omit<Esnaf, "kategori"> & {
  kategori?: EsnafKategori | null;
};

export interface Sponsor {
  id: string;
  firma_adi: string;
  kisa_etiket: string | null;
  kategori?: EsnafKategori | null;
  telefon?: string | null;
  whatsapp_no: string;
  instagram_url: string;
  adres?: string | null;
  harita_url?: string | null;
  aciklama?: string | null;
  siparis_url?: string | null;
  kampanya_metni?: string | null;
  gorsel_url: string;
  bitis_tarihi: string;
  sira_no: number;
  aktif_mi: boolean;
  tiklanma_sayisi: number;
  created_at: string;
}

export const KATEGORI_ETIKET: Record<DuyuruKategori, string> = {
  acil_kesinti: "Önemli Bildirimler",
  kayip_ilan: "Kayıp İlanı",
  yol_ulasim: "Genel Bildirimler",
  belediye_muhtarlik: "Belediye / Muhtarlık",
};

export const ESNAF_ETIKET: Record<EsnafKategori, string> = {
  market_bakkal: "Market / Bakkal",
  cilingir: "Çilingir",
  tesisat_kombi: "Tesisat / Kombi",
  veteriner: "Veteriner",
  taksi: "Taksi",
  nobetci_market_firin: "Nöbetçi Market / Fırın",
  pet_shop: "Pet Shop",
  elektrikci: "Elektrikçi",
  berber_kuafor: "Berber / Kuaför",
  yeme_icme_kafe: "Restoran / Kafe",
  oto_servis_yikama: "Oto Servis / Yıkama",
  kuru_temizleme_terzi: "Kuru Temizleme / Terzi",
  firin_pastane: "Fırın / Pastane",
  manav_sarkuteri: "Manav / Şarküteri",
  kasap: "Kasap",
  tekel_bufe: "Tekel / Büfe",
  eczane: "Eczane",
  nalbur_hirdavat: "Nalbur / Hırdavat",
  kirtasiye_fotokopi: "Kırtasiye / Fotokopi",
  telefon_bilgisayar_tamir: "Telefon / Bilgisayar Tamir",
  beyaz_esya_tamir: "Beyaz Eşya / Elektronik Tamir",
  boyaci_tadilat_camci: "Boyacı / Tadilat / Camcı",
  mobilya_doseme: "Mobilya / Döşeme",
  nakliyat_kargo: "Nakliyat / Kargo",
  cicekci: "Çiçekçi",
  spor_salonu_studyo: "Spor Salonu / Stüdyo",
  guzellik_estetik: "Güzellik / Estetik",
  kres_etut_dershane: "Kreş / Etüt / Dershane",
  su_tup_bayii: "Su / Tüp Bayii",
  internet_elektronik: "İnternet / Elektrik-Elektronik",
  surucu_kursu: "Sürücü Kursu",
  fotografci: "Fotoğrafçı",
  diger: "Diğer",
};

export const MAHALLELER = ["Bulgurlu", "Cumhuriyet", "Küçükçamlıca", "Ünalan"];

/** Türkiye bugünü (YYYY-MM-DD) */
export function bugunIstanbul(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(new Date());
}

/* ---------- Harita noktaları ---------- */
import {
  HARITA_KATEGORI,
  HARITA_KATEGORI_LISTESI,
  haritaKategoriBilgi,
  type HaritaKategori,
} from "./haritaKategorileri";

export { HARITA_KATEGORI, HARITA_KATEGORI_LISTESI, haritaKategoriBilgi, type HaritaKategori };

export interface HaritaNoktasi {
  id: string;
  ad: string;
  kategori: HaritaKategori;
  telefon: string | null;
  calisma_saatleri: string | null;
  adres: string | null;
  harita_url?: string | null;
  instagram_url?: string | null;
  facebook_url?: string | null;
  web_sitesi?: string | null;
  aciklama: string | null;
  gorsel_url: string | null;
  fotograflar?: string[] | null;
  enlem: number;
  boylam: number;
  aktif_mi: boolean;
  created_at: string;
}

export function haritaNoktaFotograflari(
  n: Pick<HaritaNoktasi, "fotograflar" | "gorsel_url">
): string[] {
  const dizi = Array.isArray(n.fotograflar)
    ? n.fotograflar.filter((u): u is string => typeof u === "string" && u.trim().length > 0)
    : [];
  if (dizi.length > 0) return dizi.slice(0, 3);
  return n.gorsel_url?.trim() ? [n.gorsel_url.trim()] : [];
}

export const BULGURLU_MERKEZ = { lat: 41.0155, lng: 29.0765, zoom: 15 };

/* ---------- Bağlantı yardımcıları ---------- */
/** Telefon / WhatsApp numarasından wa.me bağlantısı (TR varsayımı: 0532… → 90532…) */
export function waLink(no: string | null | undefined): string | null {
  if (!no) return null;
  let d = no.replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("0")) d = "90" + d.slice(1);
  else if (d.length === 10) d = "90" + d;
  return d.length >= 11 ? `https://wa.me/${d}` : null;
}

export function haritaAra(q: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

export function instagramUrlOlustur(deger: string | null | undefined): string | null {
  const temiz = deger?.trim();
  if (!temiz) return null;
  if (/^https?:\/\//i.test(temiz)) return temiz;
  const kullanici = temiz.replace(/^@+/, "").replace(/^\/+|\/+$/g, "");
  return kullanici ? `https://www.instagram.com/${kullanici}` : null;
}

export function facebookUrlOlustur(deger: string | null | undefined): string | null {
  const temiz = deger?.trim();
  if (!temiz) return null;
  if (/^https?:\/\//i.test(temiz)) return temiz;
  if (/^(www\.)?(facebook\.com|fb\.com)\//i.test(temiz)) return `https://${temiz}`;
  const sayfa = temiz.replace(/^@+/, "").replace(/^\/+|\/+$/g, "");
  return sayfa ? `https://www.facebook.com/${sayfa}` : null;
}

export function webSitesiUrlOlustur(deger: string | null | undefined): string | null {
  const temiz = deger?.trim();
  if (!temiz) return null;
  if (/^https?:\/\//i.test(temiz)) return temiz;
  return `https://${temiz}`;
}

export function yolTarifi(enlem: number, boylam: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${enlem},${boylam}`;
}

export function esnafSponsorAktifMi(
  e: Pick<Esnaf, "sponsorlu" | "sponsor_bitis">,
  bugun = bugunIstanbul()
): boolean {
  return Boolean(e.sponsorlu) && (!e.sponsor_bitis || e.sponsor_bitis >= bugun);
}

export function esnafHeroAktifMi(
  e: Pick<Esnaf, "aktif_mi" | "hero_goster" | "hero_bitis_tarihi">,
  bugun = bugunIstanbul()
): boolean {
  return (
    e.aktif_mi !== false &&
    Boolean(e.hero_goster) &&
    (!e.hero_bitis_tarihi || e.hero_bitis_tarihi >= bugun)
  );
}

export function utmEkle(rawUrl: string): string {
  const temiz = rawUrl.trim();
  const tam = /^https?:\/\//i.test(temiz) ? temiz : `https://${temiz}`;
  try {
    const u = new URL(tam);
    u.searchParams.set("utm_source", "bulgurlu_app");
    return u.toString();
  } catch {
    return tam;
  }
}

/* ---------- 24 Saatlik Mahalle Hikayeleri ---------- */
export interface MahalleHikayesi {
  id: string;
  baslik: string;
  aciklama: string | null;
  gorsel_url: string;
  telefon: string | null;
  whatsapp_no: string | null;
  link_url: string | null;
  konum?: string | null;
  begeni_sayisi?: number;
  goruntuleme_sayisi?: number;
  onayli: boolean;
  yayin_bitis: string | null;
  created_at: string;
}

export function kalanSureMetni(yayinBitis: string | null): string {
  if (!yayinBitis) return "Süre belirsiz";
  const farkMs = new Date(yayinBitis).getTime() - Date.now();
  if (farkMs <= 0) return "Süresi doldu";
  const dk = Math.max(1, Math.floor(farkMs / 60000));
  if (dk < 60) return `${dk} dk kaldı`;
  const sa = Math.floor(dk / 60);
  return `${sa} sa kaldı`;
}

/* ---------- Dinamik Uygulama Güncellemeleri (What's New) ---------- */
export interface AppUpdate {
  id: string;
  version: string;
  title: string;
  features: string[];
  is_active: boolean;
  created_at: string;
}

/* ---------- Mahalle Haberleri / Öne Çıkanlar ---------- */
export type HaberKategorisi = "GÜNDEM" | "ÖNEMLİ" | "ETKİNLİK" | "BELEDİYE" | "ÜSKÜDAR BLD.";

export interface NeighborhoodNews {
  id: string;
  title: string;
  summary: string | null;
  content: string | null;
  category: HaberKategorisi;
  image_url: string | null;
  external_link: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
}

/* ---------- Sabit Önemli Noktalar (Overpass + Manuel) ---------- */
export type ImportantPlaceCategory = "ECZANE" | "SAGLIK_OCAGI" | "BENZINLIK" | "MUHTARLIK";

export interface ImportantPlace {
  id: string;
  name: string;
  category: ImportantPlaceCategory;
  address: string | null;
  phone: string | null;
  aciklama?: string | null;
  lat: number;
  lng: number;
  is_active: boolean;
  is_on_duty?: boolean;
  created_at: string;
}

export const IMPORTANT_PLACE_BILGI: Record<
  ImportantPlaceCategory,
  { etiket: string; harf: string; renk: string; rozet: string }
> = {
  ECZANE: {
    etiket: "Eczane",
    harf: "E",
    renk: "#DC2626",
    rozet: "bg-red-50 text-red-700 border-red-200",
  },
  SAGLIK_OCAGI: {
    etiket: "Sağlık Ocağı",
    harf: "+",
    renk: "#2563EB",
    rozet: "bg-blue-50 text-blue-700 border-blue-200",
  },
  BENZINLIK: {
    etiket: "Benzinlik",
    harf: "⛽",
    renk: "#EA580C",
    rozet: "bg-orange-50 text-orange-700 border-orange-200",
  },
  MUHTARLIK: {
    etiket: "Muhtarlık / Kamu",
    harf: "M",
    renk: "#1B4332",
    rozet: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
};

export type GeriBildirimTuru = "sikayet" | "oneri";

export interface GeriBildirim {
  id: string;
  tur: GeriBildirimTuru;
  mesaj: string;
  gorsel_url: string | null;
  cihaz_id: string | null;
  okundu: boolean;
  durum?: string | null;
  created_at: string;
}

export interface GordumHedef {
  key: string;
  konum: string;
  tur: KayipBulunanTuru;
  ozet: string;
}

export interface BuyukGorsel {
  url: string;
  urls?: string[] | null;
  baslik: string;
  rozet: string;
  rozetStil: string;
  aciklama?: string | null;
}

export type HaritaHikayeSureSaat = 1 | 3 | 6 | 12;
export type HaritaHikayeDurum = "beklemede" | "onaylandi" | "reddedildi";

export interface HaritaHikayesi {
  id: string;
  fotograf_url: string;
  kisa_not?: string | null;
  enlem: number;
  boylam: number;
  sure_saat: HaritaHikayeSureSaat;
  durum: HaritaHikayeDurum;
  gonderen_adi?: string | null;
  begeni_sayisi?: number;
  goruntuleme_sayisi?: number;
  cihaz_id?: string | null;
  onay_tarihi?: string | null;
  expires_at?: string | null;
  created_at: string;
}

export type IlanMesajiTuru =
  | "sahiplendirme_iletisimi"
  | "gordum_bilgi"
  | "duzeltme_bildirimi";

export interface IlanMesaji {
  id: string;
  ana_ihbar_id: string;
  ilan_turu: string;
  mesaj_turu: IlanMesajiTuru;
  mesaj: string;
  gonderen_ad?: string | null;
  gonderen_iletisim?: string | null;
  fotograflar?: string[];
  cihaz_id?: string | null;
  okundu_mu: boolean;
  created_at: string;
}
