-- ÜNALAN MAHALLESİ (unalan) YENİ HARİTA NOKTALARI (OpenStreetMap / Overpass Dry-Run)
-- Kategori Eşleştirmesi (mevcut harita_noktalari CHECK kısıtıyla uyumlu): saglik_ocagi -> important_places.SAGLIK_OCAGI | ptt_kargo -> ptt_kargo | taksi_duragi -> ulasim | spor_hali_saha -> park_spor | okul_egitim -> egitim_cami | metro_ulasim -> ulasim | otopark -> ulasim | sarj_istasyonu -> ulasim (isimde şarj istasyonu) | banka_atm -> ulasim | otobus_duragi -> ulasim (opsiyonel)
-- Tekrar ekleme koruması: Her INSERT WHERE NOT EXISTS (mahalle_id + lower(ad) + yakin koordinat) içerir.
-- Canlı DB'ye Supabase SQL Editor üzerinden çalıştırınız.

-- ============================================================
-- BÖLÜM 1: ÖNCELİKLİ NOKTALAR
-- ============================================================

-- 1.1 Sağlık (0 kayıt -> important_places / SAGLIK_OCAGI)

-- 1.2 PTT / Kargo (2 kayıt -> harita_noktalari)
INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
SELECT 'unalan', 'Soyak PTT', 'ptt_kargo', NULL, NULL, 'Ünalan Mah.', NULL, 41.000802, 29.070104, TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM public.harita_noktalari
  WHERE mahalle_id = 'unalan'
    AND lower(ad) = lower('Soyak PTT')
    AND ABS(enlem - 41.000802) < 0.0004
    AND ABS(boylam - 29.070104) < 0.0004
);
INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
SELECT 'unalan', 'PTT', 'ptt_kargo', NULL, NULL, 'Ünalan Mah.', NULL, 41.005505, 29.07441, TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM public.harita_noktalari
  WHERE mahalle_id = 'unalan'
    AND lower(ad) = lower('PTT')
    AND ABS(enlem - 41.005505) < 0.0004
    AND ABS(boylam - 29.07441) < 0.0004
);

-- 1.3 Taksi Durağı (1 kayıt -> harita_noktalari)
INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
SELECT 'unalan', 'Soyak Taksi', 'ulasim', NULL, NULL, 'Ünalan Mah.', NULL, 40.999837, 29.073886, TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM public.harita_noktalari
  WHERE mahalle_id = 'unalan'
    AND lower(ad) = lower('Soyak Taksi')
    AND ABS(enlem - 40.999837) < 0.0004
    AND ABS(boylam - 29.073886) < 0.0004
);

-- 1.4 Spor Alanı (1 kayıt -> harita_noktalari)
INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
SELECT 'unalan', 'Muhsin Yazıcıoğlu Kapalı Spor Salonu', 'park_spor', NULL, NULL, 'Ünalan Mah.', NULL, 41.001459, 29.071993, TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM public.harita_noktalari
  WHERE mahalle_id = 'unalan'
    AND lower(ad) = lower('Muhsin Yazıcıoğlu Kapalı Spor Salonu')
    AND ABS(enlem - 41.001459) < 0.0004
    AND ABS(boylam - 29.071993) < 0.0004
);

-- 1.5 Okul / Eğitim (3 kayıt -> harita_noktalari)
INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
SELECT 'unalan', 'Remzi Bayraktar Mesleki ve Teknik Anadolu Lisesi', 'egitim_cami', NULL, NULL, 'Ünalan Mah.', NULL, 41.002315, 29.072915, TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM public.harita_noktalari
  WHERE mahalle_id = 'unalan'
    AND lower(ad) = lower('Remzi Bayraktar Mesleki ve Teknik Anadolu Lisesi')
    AND ABS(enlem - 41.002315) < 0.0004
    AND ABS(boylam - 29.072915) < 0.0004
);
INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
SELECT 'unalan', 'Bahçeşehir Koleji Çamlıca Kampüsü', 'egitim_cami', NULL, NULL, 'Ünalan Mah.', NULL, 41.006327, 29.068789, TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM public.harita_noktalari
  WHERE mahalle_id = 'unalan'
    AND lower(ad) = lower('Bahçeşehir Koleji Çamlıca Kampüsü')
    AND ABS(enlem - 41.006327) < 0.0004
    AND ABS(boylam - 29.068789) < 0.0004
);
INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
SELECT 'unalan', 'Yılmaz Soyak İlko', 'egitim_cami', NULL, NULL, 'Ünalan Mahallesi, Gazi Mustafa Şekip Birgöl Caddesi, No:52', NULL, 41.000378, 29.069674, TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM public.harita_noktalari
  WHERE mahalle_id = 'unalan'
    AND lower(ad) = lower('Yılmaz Soyak İlko')
    AND ABS(enlem - 41.000378) < 0.0004
    AND ABS(boylam - 29.069674) < 0.0004
);

-- 1.6 Metro / Metrobüs (5 kayıt -> harita_noktalari)
INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
SELECT 'unalan', 'Ünalan Metro - Giriş 4', 'ulasim', NULL, NULL, 'Ünalan Mah.', NULL, 40.997359, 29.059636, TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM public.harita_noktalari
  WHERE mahalle_id = 'unalan'
    AND lower(ad) = lower('Ünalan Metro - Giriş 4')
    AND ABS(enlem - 40.997359) < 0.0004
    AND ABS(boylam - 29.059636) < 0.0004
);
INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
SELECT 'unalan', 'Ünalan Metro - Giriş 3', 'ulasim', NULL, NULL, 'Ünalan Mah.', NULL, 40.999617, 29.056525, TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM public.harita_noktalari
  WHERE mahalle_id = 'unalan'
    AND lower(ad) = lower('Ünalan Metro - Giriş 3')
    AND ABS(enlem - 40.999617) < 0.0004
    AND ABS(boylam - 29.056525) < 0.0004
);
INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
SELECT 'unalan', 'Ünalan Metro - Giriş 5', 'ulasim', NULL, NULL, 'Ünalan Mah.', NULL, 40.999061, 29.057695, TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM public.harita_noktalari
  WHERE mahalle_id = 'unalan'
    AND lower(ad) = lower('Ünalan Metro - Giriş 5')
    AND ABS(enlem - 40.999061) < 0.0004
    AND ABS(boylam - 29.057695) < 0.0004
);
INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
SELECT 'unalan', 'Ünalan Metro - Giriş 1', 'ulasim', NULL, NULL, 'Ünalan Mah.', NULL, 40.997853, 29.061162, TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM public.harita_noktalari
  WHERE mahalle_id = 'unalan'
    AND lower(ad) = lower('Ünalan Metro - Giriş 1')
    AND ABS(enlem - 40.997853) < 0.0004
    AND ABS(boylam - 29.061162) < 0.0004
);
INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
SELECT 'unalan', 'Uzunçayır Metrobüs', 'ulasim', NULL, NULL, 'Ünalan Mah.', NULL, 40.998678, 29.057779, TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM public.harita_noktalari
  WHERE mahalle_id = 'unalan'
    AND lower(ad) = lower('Uzunçayır Metrobüs')
    AND ABS(enlem - 40.998678) < 0.0004
    AND ABS(boylam - 29.057779) < 0.0004
);

-- 1.7 Otopark ve Elektrikli Araç Şarj İstasyonu (16 kayıt -> harita_noktalari)
INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
SELECT 'unalan', 'İspark Üsküdar Ünalan Açık Otoparkı', 'ulasim', NULL, NULL, 'Ünalan Mah.', NULL, 40.997923, 29.060614, TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM public.harita_noktalari
  WHERE mahalle_id = 'unalan'
    AND lower(ad) = lower('İspark Üsküdar Ünalan Açık Otoparkı')
    AND ABS(enlem - 40.997923) < 0.0004
    AND ABS(boylam - 29.060614) < 0.0004
);
INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
SELECT 'unalan', 'İspark', 'ulasim', NULL, NULL, 'Ünalan Mah.', NULL, 40.998193, 29.061793, TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM public.harita_noktalari
  WHERE mahalle_id = 'unalan'
    AND lower(ad) = lower('İspark')
    AND ABS(enlem - 40.998193) < 0.0004
    AND ABS(boylam - 29.061793) < 0.0004
);
INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
SELECT 'unalan', 'Emaar Square Residence Voltrun Şarj Noktası', 'ulasim', NULL, NULL, 'Ünalan Mah.', 'Elektrikli araç şarj istasyonu (OSM)', 41.004173, 29.072195, TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM public.harita_noktalari
  WHERE mahalle_id = 'unalan'
    AND lower(ad) = lower('Emaar Square Residence Voltrun Şarj Noktası')
    AND ABS(enlem - 41.004173) < 0.0004
    AND ABS(boylam - 29.072195) < 0.0004
);
INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
SELECT 'unalan', 'Emaar Square Mall Voltrun Şarj Noktası', 'ulasim', NULL, NULL, 'Ünalan Mah.', 'Elektrikli araç şarj istasyonu (OSM)', 41.00481, 29.072236, TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM public.harita_noktalari
  WHERE mahalle_id = 'unalan'
    AND lower(ad) = lower('Emaar Square Mall Voltrun Şarj Noktası')
    AND ABS(enlem - 41.00481) < 0.0004
    AND ABS(boylam - 29.072236) < 0.0004
);
INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
SELECT 'unalan', 'Emaar Avm Otoparkı', 'ulasim', NULL, NULL, 'Ünalan Mah.', NULL, 41.004089, 29.072171, TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM public.harita_noktalari
  WHERE mahalle_id = 'unalan'
    AND lower(ad) = lower('Emaar Avm Otoparkı')
    AND ABS(enlem - 41.004089) < 0.0004
    AND ABS(boylam - 29.072171) < 0.0004
);
INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
SELECT 'unalan', 'Otopark', 'ulasim', NULL, NULL, 'Ünalan Mah.', NULL, 41.001825, 29.075518, TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM public.harita_noktalari
  WHERE mahalle_id = 'unalan'
    AND lower(ad) = lower('Otopark')
    AND ABS(enlem - 41.001825) < 0.0004
    AND ABS(boylam - 29.075518) < 0.0004
);
INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
SELECT 'unalan', 'Istanbul Asia Supercharger', 'ulasim', NULL, NULL, 'Ünalan Mah.', 'Elektrikli araç şarj istasyonu (OSM)', 41.00374, 29.071252, TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM public.harita_noktalari
  WHERE mahalle_id = 'unalan'
    AND lower(ad) = lower('Istanbul Asia Supercharger')
    AND ABS(enlem - 41.00374) < 0.0004
    AND ABS(boylam - 29.071252) < 0.0004
);
INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
SELECT 'unalan', 'Otopark', 'ulasim', NULL, NULL, 'Ünalan Mah.', NULL, 41.000746, 29.061665, TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM public.harita_noktalari
  WHERE mahalle_id = 'unalan'
    AND lower(ad) = lower('Otopark')
    AND ABS(enlem - 41.000746) < 0.0004
    AND ABS(boylam - 29.061665) < 0.0004
);
INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
SELECT 'unalan', 'İSPARK', 'ulasim', NULL, NULL, 'Ünalan Mah.', NULL, 40.998806, 29.058193, TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM public.harita_noktalari
  WHERE mahalle_id = 'unalan'
    AND lower(ad) = lower('İSPARK')
    AND ABS(enlem - 40.998806) < 0.0004
    AND ABS(boylam - 29.058193) < 0.0004
);
INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
SELECT 'unalan', 'Otopark', 'ulasim', NULL, NULL, 'Ünalan Mah.', NULL, 40.998329, 29.072052, TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM public.harita_noktalari
  WHERE mahalle_id = 'unalan'
    AND lower(ad) = lower('Otopark')
    AND ABS(enlem - 40.998329) < 0.0004
    AND ABS(boylam - 29.072052) < 0.0004
);
INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
SELECT 'unalan', 'Otopark', 'ulasim', NULL, NULL, 'Ünalan Mah.', NULL, 40.99895, 29.070579, TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM public.harita_noktalari
  WHERE mahalle_id = 'unalan'
    AND lower(ad) = lower('Otopark')
    AND ABS(enlem - 40.99895) < 0.0004
    AND ABS(boylam - 29.070579) < 0.0004
);
INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
SELECT 'unalan', 'Otopark', 'ulasim', NULL, NULL, 'Ünalan Mah.', NULL, 40.999702, 29.072211, TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM public.harita_noktalari
  WHERE mahalle_id = 'unalan'
    AND lower(ad) = lower('Otopark')
    AND ABS(enlem - 40.999702) < 0.0004
    AND ABS(boylam - 29.072211) < 0.0004
);
INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
SELECT 'unalan', 'Otopark', 'ulasim', NULL, NULL, 'Ünalan Mah.', NULL, 40.997583, 29.073125, TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM public.harita_noktalari
  WHERE mahalle_id = 'unalan'
    AND lower(ad) = lower('Otopark')
    AND ABS(enlem - 40.997583) < 0.0004
    AND ABS(boylam - 29.073125) < 0.0004
);
INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
SELECT 'unalan', 'Otopark', 'ulasim', NULL, NULL, 'Ünalan Mah.', NULL, 40.998754, 29.061435, TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM public.harita_noktalari
  WHERE mahalle_id = 'unalan'
    AND lower(ad) = lower('Otopark')
    AND ABS(enlem - 40.998754) < 0.0004
    AND ABS(boylam - 29.061435) < 0.0004
);
INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
SELECT 'unalan', 'İSPARK', 'ulasim', NULL, NULL, 'Ünalan Mah.', NULL, 40.997527, 29.058857, TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM public.harita_noktalari
  WHERE mahalle_id = 'unalan'
    AND lower(ad) = lower('İSPARK')
    AND ABS(enlem - 40.997527) < 0.0004
    AND ABS(boylam - 29.058857) < 0.0004
);
INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
SELECT 'unalan', 'Otopark', 'ulasim', NULL, NULL, 'Ünalan Mah.', NULL, 41.000997, 29.055642, TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM public.harita_noktalari
  WHERE mahalle_id = 'unalan'
    AND lower(ad) = lower('Otopark')
    AND ABS(enlem - 41.000997) < 0.0004
    AND ABS(boylam - 29.055642) < 0.0004
);

-- 1.8 Banka / ATM (7 kayıt -> harita_noktalari)
INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
SELECT 'unalan', 'Yapı Kredi ATM', 'ulasim', NULL, NULL, 'Ünalan Mah.', 'Banka / ATM (OSM)', 41.003309, 29.074282, TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM public.harita_noktalari
  WHERE mahalle_id = 'unalan'
    AND lower(ad) = lower('Yapı Kredi ATM')
    AND ABS(enlem - 41.003309) < 0.0004
    AND ABS(boylam - 29.074282) < 0.0004
);
INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
SELECT 'unalan', 'Yapı Kredi ATM', 'ulasim', NULL, NULL, 'Ünalan Mah.', 'Banka / ATM (OSM)', 40.998901, 29.065674, TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM public.harita_noktalari
  WHERE mahalle_id = 'unalan'
    AND lower(ad) = lower('Yapı Kredi ATM')
    AND ABS(enlem - 40.998901) < 0.0004
    AND ABS(boylam - 29.065674) < 0.0004
);
INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
SELECT 'unalan', 'Yapı Kredi ATM', 'ulasim', NULL, NULL, 'Ünalan Mah.', 'Banka / ATM (OSM)', 40.997862, 29.061322, TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM public.harita_noktalari
  WHERE mahalle_id = 'unalan'
    AND lower(ad) = lower('Yapı Kredi ATM')
    AND ABS(enlem - 40.997862) < 0.0004
    AND ABS(boylam - 29.061322) < 0.0004
);
INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
SELECT 'unalan', 'Yapı Kredi ATM', 'ulasim', NULL, NULL, 'Ünalan Mah.', 'Banka / ATM (OSM)', 40.999577, 29.073328, TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM public.harita_noktalari
  WHERE mahalle_id = 'unalan'
    AND lower(ad) = lower('Yapı Kredi ATM')
    AND ABS(enlem - 40.999577) < 0.0004
    AND ABS(boylam - 29.073328) < 0.0004
);
INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
SELECT 'unalan', 'Yapı Kredi ATM', 'ulasim', NULL, NULL, 'Ünalan Mah.', 'Banka / ATM (OSM)', 41.001791, 29.068711, TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM public.harita_noktalari
  WHERE mahalle_id = 'unalan'
    AND lower(ad) = lower('Yapı Kredi ATM')
    AND ABS(enlem - 41.001791) < 0.0004
    AND ABS(boylam - 29.068711) < 0.0004
);
INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
SELECT 'unalan', 'Vakıfbank ATM', 'ulasim', NULL, NULL, 'Ünalan Mah.', 'Banka / ATM (OSM)', 40.998327, 29.060119, TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM public.harita_noktalari
  WHERE mahalle_id = 'unalan'
    AND lower(ad) = lower('Vakıfbank ATM')
    AND ABS(enlem - 40.998327) < 0.0004
    AND ABS(boylam - 29.060119) < 0.0004
);
INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
SELECT 'unalan', 'Vakıfbank ATM', 'ulasim', NULL, NULL, 'Ünalan Mah.', 'Banka / ATM (OSM)', 40.998683, 29.055931, TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM public.harita_noktalari
  WHERE mahalle_id = 'unalan'
    AND lower(ad) = lower('Vakıfbank ATM')
    AND ABS(enlem - 40.998683) < 0.0004
    AND ABS(boylam - 29.055931) < 0.0004
);

-- ============================================================
-- BÖLÜM 2: OPSİYONEL İETT OTOBÜS DURAKLARI (28 kayıt)
-- Haritayı kalabalıklaştırmamak için yorum satırındadır.
-- Eklemek isterseniz aşağıdaki satırların başındaki '-- ' önekini kaldırın.
-- ============================================================

-- INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
-- SELECT 'unalan', 'Bağkur Evleri', 'ulasim', NULL, NULL, 'Ünalan Mah.', 'İETT otobüs durağı (OSM)', 40.99844, 29.073841, TRUE
-- WHERE NOT EXISTS (
--   SELECT 1 FROM public.harita_noktalari
--   WHERE mahalle_id = 'unalan'
--     AND lower(ad) = lower('Bağkur Evleri')
--     AND ABS(enlem - 40.99844) < 0.0004
--     AND ABS(boylam - 29.073841) < 0.0004
-- );
-- INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
-- SELECT 'unalan', 'Esin Sitesi', 'ulasim', NULL, NULL, 'Ünalan Mah.', 'İETT otobüs durağı (OSM)', 41.0007, 29.073596, TRUE
-- WHERE NOT EXISTS (
--   SELECT 1 FROM public.harita_noktalari
--   WHERE mahalle_id = 'unalan'
--     AND lower(ad) = lower('Esin Sitesi')
--     AND ABS(enlem - 41.0007) < 0.0004
--     AND ABS(boylam - 29.073596) < 0.0004
-- );
-- INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
-- SELECT 'unalan', 'Uzunçayır', 'ulasim', NULL, NULL, 'Ünalan Mah.', 'İETT otobüs durağı (OSM)', 40.998851, 29.056521, TRUE
-- WHERE NOT EXISTS (
--   SELECT 1 FROM public.harita_noktalari
--   WHERE mahalle_id = 'unalan'
--     AND lower(ad) = lower('Uzunçayır')
--     AND ABS(enlem - 40.998851) < 0.0004
--     AND ABS(boylam - 29.056521) < 0.0004
-- );
-- INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
-- SELECT 'unalan', 'Peron 3', 'ulasim', NULL, NULL, 'Ünalan Mah.', 'İETT otobüs durağı (OSM)', 40.997755, 29.056272, TRUE
-- WHERE NOT EXISTS (
--   SELECT 1 FROM public.harita_noktalari
--   WHERE mahalle_id = 'unalan'
--     AND lower(ad) = lower('Peron 3')
--     AND ABS(enlem - 40.997755) < 0.0004
--     AND ABS(boylam - 29.056272) < 0.0004
-- );
-- INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
-- SELECT 'unalan', 'Çağla Sokak', 'ulasim', NULL, NULL, 'Ünalan Mah.', 'İETT otobüs durağı (OSM)', 41.005456, 29.065491, TRUE
-- WHERE NOT EXISTS (
--   SELECT 1 FROM public.harita_noktalari
--   WHERE mahalle_id = 'unalan'
--     AND lower(ad) = lower('Çağla Sokak')
--     AND ABS(enlem - 41.005456) < 0.0004
--     AND ABS(boylam - 29.065491) < 0.0004
-- );
-- INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
-- SELECT 'unalan', 'Gülfer Sokak', 'ulasim', NULL, NULL, 'Ünalan Mah.', 'İETT otobüs durağı (OSM)', 41.004238, 29.065459, TRUE
-- WHERE NOT EXISTS (
--   SELECT 1 FROM public.harita_noktalari
--   WHERE mahalle_id = 'unalan'
--     AND lower(ad) = lower('Gülfer Sokak')
--     AND ABS(enlem - 41.004238) < 0.0004
--     AND ABS(boylam - 29.065459) < 0.0004
-- );
-- INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
-- SELECT 'unalan', 'Kiptaş Konutları', 'ulasim', NULL, NULL, 'Ünalan Mah.', 'İETT otobüs durağı (OSM)', 40.999218, 29.06247, TRUE
-- WHERE NOT EXISTS (
--   SELECT 1 FROM public.harita_noktalari
--   WHERE mahalle_id = 'unalan'
--     AND lower(ad) = lower('Kiptaş Konutları')
--     AND ABS(enlem - 40.999218) < 0.0004
--     AND ABS(boylam - 29.06247) < 0.0004
-- );
-- INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
-- SELECT 'unalan', 'Ünalan Metro', 'ulasim', NULL, NULL, 'Ünalan Mah.', 'İETT otobüs durağı (OSM)', 40.997875, 29.061374, TRUE
-- WHERE NOT EXISTS (
--   SELECT 1 FROM public.harita_noktalari
--   WHERE mahalle_id = 'unalan'
--     AND lower(ad) = lower('Ünalan Metro')
--     AND ABS(enlem - 40.997875) < 0.0004
--     AND ABS(boylam - 29.061374) < 0.0004
-- );
-- INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
-- SELECT 'unalan', 'Bilim Üsküdar', 'ulasim', NULL, NULL, 'Ünalan Mah.', 'İETT otobüs durağı (OSM)', 40.997214, 29.065686, TRUE
-- WHERE NOT EXISTS (
--   SELECT 1 FROM public.harita_noktalari
--   WHERE mahalle_id = 'unalan'
--     AND lower(ad) = lower('Bilim Üsküdar')
--     AND ABS(enlem - 40.997214) < 0.0004
--     AND ABS(boylam - 29.065686) < 0.0004
-- );
-- INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
-- SELECT 'unalan', 'Mobilyacılar Sitesi', 'ulasim', NULL, NULL, 'Ünalan Mah.', 'İETT otobüs durağı (OSM)', 41.003903, 29.072529, TRUE
-- WHERE NOT EXISTS (
--   SELECT 1 FROM public.harita_noktalari
--   WHERE mahalle_id = 'unalan'
--     AND lower(ad) = lower('Mobilyacılar Sitesi')
--     AND ABS(enlem - 41.003903) < 0.0004
--     AND ABS(boylam - 29.072529) < 0.0004
-- );
-- INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
-- SELECT 'unalan', 'Kainat Sokak', 'ulasim', NULL, NULL, 'Ünalan Mah.', 'İETT otobüs durağı (OSM)', 41.004981, 29.064705, TRUE
-- WHERE NOT EXISTS (
--   SELECT 1 FROM public.harita_noktalari
--   WHERE mahalle_id = 'unalan'
--     AND lower(ad) = lower('Kainat Sokak')
--     AND ABS(enlem - 41.004981) < 0.0004
--     AND ABS(boylam - 29.064705) < 0.0004
-- );
-- INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
-- SELECT 'unalan', 'Ünalan Çarşı', 'ulasim', NULL, NULL, 'Ünalan Mah.', 'İETT otobüs durağı (OSM)', 40.999245, 29.066075, TRUE
-- WHERE NOT EXISTS (
--   SELECT 1 FROM public.harita_noktalari
--   WHERE mahalle_id = 'unalan'
--     AND lower(ad) = lower('Ünalan Çarşı')
--     AND ABS(enlem - 40.999245) < 0.0004
--     AND ABS(boylam - 29.066075) < 0.0004
-- );
-- INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
-- SELECT 'unalan', 'Baraj Yolu Alt Sokak', 'ulasim', NULL, NULL, 'Ünalan Mah.', 'İETT otobüs durağı (OSM)', 41.002296, 29.063266, TRUE
-- WHERE NOT EXISTS (
--   SELECT 1 FROM public.harita_noktalari
--   WHERE mahalle_id = 'unalan'
--     AND lower(ad) = lower('Baraj Yolu Alt Sokak')
--     AND ABS(enlem - 41.002296) < 0.0004
--     AND ABS(boylam - 29.063266) < 0.0004
-- );
-- INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
-- SELECT 'unalan', 'Bilim Üsküdar', 'ulasim', NULL, NULL, 'Ünalan Mah.', 'İETT otobüs durağı (OSM)', 40.998196, 29.064539, TRUE
-- WHERE NOT EXISTS (
--   SELECT 1 FROM public.harita_noktalari
--   WHERE mahalle_id = 'unalan'
--     AND lower(ad) = lower('Bilim Üsküdar')
--     AND ABS(enlem - 40.998196) < 0.0004
--     AND ABS(boylam - 29.064539) < 0.0004
-- );
-- INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
-- SELECT 'unalan', 'Dere Yolu', 'ulasim', NULL, NULL, 'Ünalan Mah.', 'İETT otobüs durağı (OSM)', 41.002235, 29.066334, TRUE
-- WHERE NOT EXISTS (
--   SELECT 1 FROM public.harita_noktalari
--   WHERE mahalle_id = 'unalan'
--     AND lower(ad) = lower('Dere Yolu')
--     AND ABS(enlem - 41.002235) < 0.0004
--     AND ABS(boylam - 29.066334) < 0.0004
-- );
-- INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
-- SELECT 'unalan', 'Boğaziçi Sitesi', 'ulasim', NULL, NULL, 'Ünalan Mah.', 'İETT otobüs durağı (OSM)', 40.996806, 29.071826, TRUE
-- WHERE NOT EXISTS (
--   SELECT 1 FROM public.harita_noktalari
--   WHERE mahalle_id = 'unalan'
--     AND lower(ad) = lower('Boğaziçi Sitesi')
--     AND ABS(enlem - 40.996806) < 0.0004
--     AND ABS(boylam - 29.071826) < 0.0004
-- );
-- INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
-- SELECT 'unalan', 'Şehit Timur Aktemur', 'ulasim', NULL, NULL, 'Ünalan Mah.', 'İETT otobüs durağı (OSM)', 41.001518, 29.068124, TRUE
-- WHERE NOT EXISTS (
--   SELECT 1 FROM public.harita_noktalari
--   WHERE mahalle_id = 'unalan'
--     AND lower(ad) = lower('Şehit Timur Aktemur')
--     AND ABS(enlem - 41.001518) < 0.0004
--     AND ABS(boylam - 29.068124) < 0.0004
-- );
-- INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
-- SELECT 'unalan', 'Ünalan Mahallesi', 'ulasim', NULL, NULL, 'Ünalan Mah.', 'İETT otobüs durağı (OSM)', 41.00365, 29.063087, TRUE
-- WHERE NOT EXISTS (
--   SELECT 1 FROM public.harita_noktalari
--   WHERE mahalle_id = 'unalan'
--     AND lower(ad) = lower('Ünalan Mahallesi')
--     AND ABS(enlem - 41.00365) < 0.0004
--     AND ABS(boylam - 29.063087) < 0.0004
-- );
-- INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
-- SELECT 'unalan', 'Sütçüler', 'ulasim', NULL, NULL, 'Ünalan Mah.', 'İETT otobüs durağı (OSM)', 41.00713, 29.066135, TRUE
-- WHERE NOT EXISTS (
--   SELECT 1 FROM public.harita_noktalari
--   WHERE mahalle_id = 'unalan'
--     AND lower(ad) = lower('Sütçüler')
--     AND ABS(enlem - 41.00713) < 0.0004
--     AND ABS(boylam - 29.066135) < 0.0004
-- );
-- INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
-- SELECT 'unalan', 'Pazaryeri', 'ulasim', NULL, NULL, 'Ünalan Mah.', 'İETT otobüs durağı (OSM)', 40.999979, 29.062513, TRUE
-- WHERE NOT EXISTS (
--   SELECT 1 FROM public.harita_noktalari
--   WHERE mahalle_id = 'unalan'
--     AND lower(ad) = lower('Pazaryeri')
--     AND ABS(enlem - 40.999979) < 0.0004
--     AND ABS(boylam - 29.062513) < 0.0004
-- );
-- INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
-- SELECT 'unalan', 'Üçpınarlar Caddesi', 'ulasim', NULL, NULL, 'Ünalan Mah.', 'İETT otobüs durağı (OSM)', 41.00663, 29.068281, TRUE
-- WHERE NOT EXISTS (
--   SELECT 1 FROM public.harita_noktalari
--   WHERE mahalle_id = 'unalan'
--     AND lower(ad) = lower('Üçpınarlar Caddesi')
--     AND ABS(enlem - 41.00663) < 0.0004
--     AND ABS(boylam - 29.068281) < 0.0004
-- );
-- INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
-- SELECT 'unalan', 'Köprü Başı', 'ulasim', NULL, NULL, 'Ünalan Mah.', 'İETT otobüs durağı (OSM)', 41.006312, 29.070922, TRUE
-- WHERE NOT EXISTS (
--   SELECT 1 FROM public.harita_noktalari
--   WHERE mahalle_id = 'unalan'
--     AND lower(ad) = lower('Köprü Başı')
--     AND ABS(enlem - 41.006312) < 0.0004
--     AND ABS(boylam - 29.070922) < 0.0004
-- );
-- INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
-- SELECT 'unalan', 'Eski Çiftlık Yolu Caddesi', 'ulasim', NULL, NULL, 'Ünalan Mah.', 'İETT otobüs durağı (OSM)', 41.003242, 29.074395, TRUE
-- WHERE NOT EXISTS (
--   SELECT 1 FROM public.harita_noktalari
--   WHERE mahalle_id = 'unalan'
--     AND lower(ad) = lower('Eski Çiftlık Yolu Caddesi')
--     AND ABS(enlem - 41.003242) < 0.0004
--     AND ABS(boylam - 29.074395) < 0.0004
-- );
-- INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
-- SELECT 'unalan', 'Fetih Mahallesi Muhtarliği', 'ulasim', NULL, NULL, 'Ünalan Mah.', 'İETT otobüs durağı (OSM)', 41.0054, 29.0744, TRUE
-- WHERE NOT EXISTS (
--   SELECT 1 FROM public.harita_noktalari
--   WHERE mahalle_id = 'unalan'
--     AND lower(ad) = lower('Fetih Mahallesi Muhtarliği')
--     AND ABS(enlem - 41.0054) < 0.0004
--     AND ABS(boylam - 29.0744) < 0.0004
-- );
-- INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
-- SELECT 'unalan', 'Peron 9', 'ulasim', NULL, NULL, 'Ünalan Mah.', 'İETT otobüs durağı (OSM)', 40.99719, 29.057467, TRUE
-- WHERE NOT EXISTS (
--   SELECT 1 FROM public.harita_noktalari
--   WHERE mahalle_id = 'unalan'
--     AND lower(ad) = lower('Peron 9')
--     AND ABS(enlem - 40.99719) < 0.0004
--     AND ABS(boylam - 29.057467) < 0.0004
-- );
-- INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
-- SELECT 'unalan', 'Peron 1', 'ulasim', NULL, NULL, 'Ünalan Mah.', 'İETT otobüs durağı (OSM)', 40.998092, 29.056291, TRUE
-- WHERE NOT EXISTS (
--   SELECT 1 FROM public.harita_noktalari
--   WHERE mahalle_id = 'unalan'
--     AND lower(ad) = lower('Peron 1')
--     AND ABS(enlem - 40.998092) < 0.0004
--     AND ABS(boylam - 29.056291) < 0.0004
-- );
-- INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
-- SELECT 'unalan', 'Peron 7', 'ulasim', NULL, NULL, 'Ünalan Mah.', 'İETT otobüs durağı (OSM)', 40.997266, 29.056964, TRUE
-- WHERE NOT EXISTS (
--   SELECT 1 FROM public.harita_noktalari
--   WHERE mahalle_id = 'unalan'
--     AND lower(ad) = lower('Peron 7')
--     AND ABS(enlem - 40.997266) < 0.0004
--     AND ABS(boylam - 29.056964) < 0.0004
-- );
-- INSERT INTO public.harita_noktalari (mahalle_id, ad, kategori, telefon, calisma_saatleri, adres, aciklama, enlem, boylam, aktif_mi)
-- SELECT 'unalan', 'Peron 5', 'ulasim', NULL, NULL, 'Ünalan Mah.', 'İETT otobüs durağı (OSM)', 40.997463, 29.056534, TRUE
-- WHERE NOT EXISTS (
--   SELECT 1 FROM public.harita_noktalari
--   WHERE mahalle_id = 'unalan'
--     AND lower(ad) = lower('Peron 5')
--     AND ABS(enlem - 40.997463) < 0.0004
--     AND ABS(boylam - 29.056534) < 0.0004
-- );
