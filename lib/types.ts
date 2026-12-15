export type DuyuruKategori = "acil_kesinti" | "kayip_ilan" | "yol_ulasim" | "belediye_muhtarlik";
export type EsnafKategori =
  | "cilingir" | "tesisat_kombi" | "veteriner" | "taksi" | "nobetci_market_firin" | "diger";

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

export interface Ihbar {
  id: string;
  gonderen_ad: string | null;
  gonderen_iletisim: string | null;
  sokak_adi: string;
  aciklama: string;
  gorsel_url: string | null;
  cihaz_id: string;
  durum: "bekliyor" | "onaylandi" | "reddedildi";
  created_at: string;
}

export interface Esnaf {
  id: string;
  isletme_adi: string;
  kategori: EsnafKategori;
  telefon: string;
  whatsapp_no: string | null;
  adres: string | null;
  aciklama: string | null;
  sira_no: number;
  aktif_mi: boolean;
  created_at: string;
}

export interface Sponsor {
  id: string;
  firma_adi: string;
  kisa_etiket: string | null;
  gorsel_url: string;
  whatsapp_no: string;
  instagram_url: string;
  bitis_tarihi: string;
  sira_no: number;
  aktif_mi: boolean;
  tiklanma_sayisi: number;
  created_at: string;
}

export const KATEGORI_ETIKET: Record<DuyuruKategori, string> = {
  acil_kesinti: "Acil Kesinti",
  kayip_ilan: "Kayıp İlanı",
  yol_ulasim: "Yol / Ulaşım",
  belediye_muhtarlik: "Belediye / Muhtarlık",
};

export const ESNAF_ETIKET: Record<EsnafKategori, string> = {
  cilingir: "Çilingir",
  tesisat_kombi: "Tesisat / Kombi",
  veteriner: "Veteriner",
  taksi: "Taksi",
  nobetci_market_firin: "Nöbetçi Market / Fırın",
  diger: "Diğer",
};

export const MAHALLELER = ["Bulgurlu", "Cumhuriyet", "Küçükçamlıca", "Ünalan"];

/** Türkiye bugünü (YYYY-MM-DD) */
export function bugunIstanbul(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(new Date());
}

/* ---------- Harita noktaları ---------- */
export type HaritaKategori = "muhtarlik" | "saglik_ocagi" | "market_pazar" | "park_spor" | "egitim_cami";

export interface HaritaNoktasi {
  id: string;
  ad: string;
  kategori: HaritaKategori;
  telefon: string | null;
  calisma_saatleri: string | null;
  adres: string | null;
  aciklama: string | null;
  gorsel_url: string | null;
  enlem: number;
  boylam: number;
  aktif_mi: boolean;
  created_at: string;
}

export const HARITA_KATEGORI: Record<HaritaKategori, { etiket: string; renk: string; ikon: string }> = {
  muhtarlik: { etiket: "Muhtarlık", renk: "#0F172A", ikon: "🏛️" },
  saglik_ocagi: { etiket: "Sağlık Ocağı", renk: "#DC2626", ikon: "✚" },
  market_pazar: { etiket: "Market & Pazar", renk: "#EA580C", ikon: "🛒" },
  park_spor: { etiket: "Park & Spor", renk: "#16A34A", ikon: "🌳" },
  egitim_cami: { etiket: "Eğitim & Cami", renk: "#7C3AED", ikon: "🕌" },
};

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

export function yolTarifi(enlem: number, boylam: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${enlem},${boylam}`;
}
