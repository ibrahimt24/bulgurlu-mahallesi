export type EsnafSistemiAltSekme = "bolgeler" | "esnaflar" | "kategoriler" | "pin" | "hareketler" | "hayvan_destegi" | "talepler";

export interface EsnafBolge {
  id: string;
  il: string;
  ilce: string;
  mahalle: string;
  slug: string;
  aktif: boolean;
  olusturma_tarihi: string;
}

export interface EsnafKategoriKayit {
  id: string;
  slug: string;
  ad: string;
  sira: number;
  aktif: boolean;
  ikon?: string | null;
  renk?: string | null;
  gel_al_destegi?: boolean;
  paket_servis_destegi?: boolean;
  nakit_destegi?: boolean;
  kredi_karti_destegi?: boolean;
  banka_karti_destegi?: boolean;
  yemek_karti_destegi?: boolean;
}

export interface EsnafIsletme {
  id: string;
  bolge_id: string;
  kategori_id: string;
  ad: string;
  adres: string | null;
  lat: number | null;
  lng: number | null;
  telefon: string | null;
  whatsapp: string | null;
  instagram?: string | null;
  web_sitesi?: string | null;
  katalog_url?: string | null;
  pin_ikonu?: string | null;
  pin_rengi?: string | null;
  calisma_saatleri: string | null;
  aciklama: string | null;
  ek_aciklama?: string | null;
  gel_al_aktif: boolean;
  paket_aktif: boolean;
  min_paket_tutari: number | null;
  kapida_nakit: boolean;
  kapida_kart: boolean;
  yemek_karti: boolean;
  nakit?: boolean;
  kredi_karti?: boolean;
  banka_karti?: boolean;
  randevu_aktif: boolean;
  menu_gorselleri: string[];
  vitrin_gorseli_url?: string | null;
  vitrin_odak?: string | null;
  hayvan_dostu?: boolean;
  isletme_tipi?: "isletme" | "bireysel";
  paket?: "standart" | "mahalle_destekcisi";
  paket_bitis_tarihi?: string | null;
  kurucu_uye?: boolean;
  sponsorlu?: boolean;
  sponsor_bitis?: string | null;
  siparis_url?: string | null;
  kampanya_metni?: string | null;
  hero_goster?: boolean;
  hero_bitis_tarihi?: string | null;
  esnafta_goster?: boolean;
  gecici_paket_servis_kapali_bitis?: string | null;
  gecici_sadece_nakit_bitis?: string | null;
  menu_guncelleme_tarihi: string | null;
  pin_hatali_deneme?: number;
  kilit_bitis_zamani?: string | null;
  aktif: boolean;
  olusturma_tarihi: string;
  guncelleme_tarihi: string;
}

export type EsnafHareketTuru = "whatsapp_siparis" | "telefon_ara" | "menu_goruntuleme";

export interface EsnafHareket {
  id: string;
  isletme_id: string;
  tur: EsnafHareketTuru;
  olusturma_tarihi: string;
}

export interface HayvanDestegiOzet {
  id: string;
  ay_etiket: string;
  destekci_sayisi: number;
  ayrilan_tutar: number;
  aciklama: string | null;
  kanit_gorsel_url: string | null;
  yayinda: boolean;
  created_at: string;
}

export interface EsnafTalep {
  id: string;
  tur: "ekleme" | "guncelleme";
  mahalle: string | null;
  isletme_tipi: "isletme" | "bireysel" | null;
  isletme_adi: string;
  kategori_id: string | null;
  kategori_adi: string | null;
  telefon: string | null;
  whatsapp: string | null;
  instagram: string | null;
  adres: string | null;
  calisma_saatleri: string | null;
  aciklama: string | null;
  iletisim: string | null;
  durum: "bekliyor" | "tamamlandi";
  created_at: string;
}
