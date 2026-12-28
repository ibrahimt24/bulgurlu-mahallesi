-- ÜNALAN MAHALLESİ (unalan) SINIR DIŞI / ATAŞEHİR-FETİH TEMİZLİK SQL
-- Resmi poligon: Ünalan Mahallesi, Üsküdar, İstanbul, Marmara Bölgesi, 34700, Türkiye (Polygon)
-- Bu dosya yalnızca mahalle_id = 'unalan' olan sınır dışı kayıtları hedefler.
-- Önce BÖLÜM 1'deki SELECT önizleme sorgularını çalıştırıp kontrol edin.

-- ============================================================
-- BÖLÜM 1: ÖNİZLEME (SELECT)
-- ============================================================

SELECT id, ad, kategori, adres, enlem, boylam
FROM public.harita_noktalari
WHERE mahalle_id = 'unalan'
  AND id IN ('0f253e04-8393-41a8-a861-f900919d6566', 'd179ae87-383f-4a28-9392-a1d35166fb24', '19252531-e7b2-4889-8182-c9ce5abc6095', '53c4ec11-866b-4786-92cd-5c9ef3e34bda', '31936119-0db0-4a37-b650-ea222e638676', 'a3cc7d95-9a98-4838-b197-2238d0350acf', '6104f5aa-ab85-438c-af25-1d500ac3e1f9', '5a7ef041-b22b-4f38-bf78-a65379647982', 'ed1180ed-945b-4fe9-a481-601959e0bbc2', 'c08e5e03-ebe1-4093-a294-3981d24a69ae', '91079644-f496-427c-80c0-f576184f00ad', '8afb4d42-c639-4143-b27c-0f6d4abc75f8', 'ce05b9b6-d455-467a-9754-156e4f04829f', '1ffb0ce9-e398-490f-ab72-784c4c9a2a62', 'a2e339e6-295b-454c-912a-ea5461b8089c', '8272a9bc-8847-4707-bb38-e3c2c3c58a64', '01e36458-e4ae-4f15-8f5f-bca2c32527f7')
ORDER BY kategori, ad;

SELECT id, name, category, address, lat, lng
FROM public.important_places
WHERE mahalle_id = 'unalan'
  AND id IN ('b2372d63-c685-467b-b6a2-7166fe69254b', '1bb0e662-77ee-4642-b07b-f6fc8522b459')
ORDER BY category, name;

-- ============================================================
-- BÖLÜM 2: GÜVENLİ SİLME (DELETE) — Önizlemeyi onayladıktan sonra çalıştırın
-- ============================================================

-- public.harita_noktalari (17 kayıt)
DELETE FROM public.harita_noktalari WHERE mahalle_id = 'unalan' AND id = '0f253e04-8393-41a8-a861-f900919d6566' AND lower(ad) = lower('İETT Uzunçayır Metrobüs Peronları'); -- ulasim | (40.997804, 29.057059) | sınır dışı ~85m
DELETE FROM public.harita_noktalari WHERE mahalle_id = 'unalan' AND id = 'd179ae87-383f-4a28-9392-a1d35166fb24' AND lower(ad) = lower('Ataşehir Remzi Bayraktar Mesleki ve Teknik Anadolu Lisesi'); -- egitim_cami | (41.002217, 29.073206) | sınır dışı ~62m
DELETE FROM public.harita_noktalari WHERE mahalle_id = 'unalan' AND id = '19252531-e7b2-4889-8182-c9ce5abc6095' AND lower(ad) = lower('Tahralı Hacı Halil Bakır Câmii'); -- egitim_cami | (41.002383, 29.075019) | sınır dışı ~209m
DELETE FROM public.harita_noktalari WHERE mahalle_id = 'unalan' AND id = '53c4ec11-866b-4786-92cd-5c9ef3e34bda' AND lower(ad) = lower('Açelya Park'); -- park_spor | (41.001321, 29.075865) | sınır dışı ~239m
DELETE FROM public.harita_noktalari WHERE mahalle_id = 'unalan' AND id = '31936119-0db0-4a37-b650-ea222e638676' AND lower(ad) = lower('Buhara Parkı'); -- park_spor | (41.001901, 29.0738) | sınır dışı ~94m
DELETE FROM public.harita_noktalari WHERE mahalle_id = 'unalan' AND id = 'a3cc7d95-9a98-4838-b197-2238d0350acf' AND lower(ad) = lower('Fetih Parkı'); -- park_spor | (41.003903, 29.072931) | sınır dışı ~45m
DELETE FROM public.harita_noktalari WHERE mahalle_id = 'unalan' AND id = '6104f5aa-ab85-438c-af25-1d500ac3e1f9' AND lower(ad) = lower('PTT'); -- ptt_kargo | (41.005505, 29.07441) | sınır dışı ~150m
DELETE FROM public.harita_noktalari WHERE mahalle_id = 'unalan' AND id = '5a7ef041-b22b-4f38-bf78-a65379647982' AND lower(ad) = lower('Soyak Taksi'); -- ulasim | (40.999837, 29.073886) | sınır dışı ~32m
DELETE FROM public.harita_noktalari WHERE mahalle_id = 'unalan' AND id = 'ed1180ed-945b-4fe9-a481-601959e0bbc2' AND lower(ad) = lower('Remzi Bayraktar Mesleki ve Teknik Anadolu Lisesi'); -- egitim_cami | (41.002315, 29.072915) | sınır dışı ~42m
DELETE FROM public.harita_noktalari WHERE mahalle_id = 'unalan' AND id = 'c08e5e03-ebe1-4093-a294-3981d24a69ae' AND lower(ad) = lower('Bahçeşehir Koleji Çamlıca Kampüsü'); -- egitim_cami | (41.006327, 29.068789) | sınır dışı ~63m
DELETE FROM public.harita_noktalari WHERE mahalle_id = 'unalan' AND id = '91079644-f496-427c-80c0-f576184f00ad' AND lower(ad) = lower('Ünalan Metro - Giriş 4'); -- ulasim | (40.997359, 29.059636) | sınır dışı ~30m
DELETE FROM public.harita_noktalari WHERE mahalle_id = 'unalan' AND id = '8afb4d42-c639-4143-b27c-0f6d4abc75f8' AND lower(ad) = lower('Ünalan Metro - Giriş 3'); -- ulasim | (40.999617, 29.056525) | sınır dışı ~55m
DELETE FROM public.harita_noktalari WHERE mahalle_id = 'unalan' AND id = 'ce05b9b6-d455-467a-9754-156e4f04829f' AND lower(ad) = lower('Otopark'); -- ulasim | (41.001825, 29.075518) | sınır dışı ~225m
DELETE FROM public.harita_noktalari WHERE mahalle_id = 'unalan' AND id = '1ffb0ce9-e398-490f-ab72-784c4c9a2a62' AND lower(ad) = lower('İSPARK'); -- ulasim | (40.997527, 29.058857) | sınır dışı ~43m
DELETE FROM public.harita_noktalari WHERE mahalle_id = 'unalan' AND id = 'a2e339e6-295b-454c-912a-ea5461b8089c' AND lower(ad) = lower('Otopark'); -- ulasim | (41.000997, 29.055642) | sınır dışı ~192m
DELETE FROM public.harita_noktalari WHERE mahalle_id = 'unalan' AND id = '8272a9bc-8847-4707-bb38-e3c2c3c58a64' AND lower(ad) = lower('Yapı Kredi ATM'); -- ulasim | (41.003309, 29.074282) | sınır dışı ~164m
DELETE FROM public.harita_noktalari WHERE mahalle_id = 'unalan' AND id = '01e36458-e4ae-4f15-8f5f-bca2c32527f7' AND lower(ad) = lower('Vakıfbank ATM'); -- ulasim | (40.998683, 29.055931) | sınır dışı ~53m

-- public.important_places (2 kayıt)
DELETE FROM public.important_places WHERE mahalle_id = 'unalan' AND id = 'b2372d63-c685-467b-b6a2-7166fe69254b' AND lower(name) = lower('Eylül'); -- ECZANE | (41.002828, 29.075244) | sınır dışı ~245m
DELETE FROM public.important_places WHERE mahalle_id = 'unalan' AND id = '1bb0e662-77ee-4642-b07b-f6fc8522b459' AND lower(name) = lower('Nuh Eczanesi'); -- ECZANE | (40.998605, 29.073962) | sınır dışı ~19m

