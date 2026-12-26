-- Ünalan Mahallesi OpenStreetMap (Overpass API) Önemli Noktalar Aktarımı
-- bbox: 40.991,29.056,41.005,29.077
-- Tek seferlik çalıştırmak içindir; mükerrer kayıtları WHERE NOT EXISTS ile engeller.
-- Mevcut Bulgurlu verilerine dokunmaz; tüm kayıtlar mahalle_id = 'unalan' ile eklenir.

-- =========================================================================
-- 1. public.important_places (ECZANE, SAGLIK_OCAGI, BENZINLIK, MUHTARLIK)
-- =========================================================================
INSERT INTO public.important_places (name, category, address, phone, lat, lng, is_active, mahalle_id)
SELECT 'Nazier Soyak Aile Sağlığı Merkezi', 'SAGLIK_OCAGI', 'Ünalan Mahallesi', NULL, 41.00087, 29.069921, TRUE, 'unalan'
WHERE NOT EXISTS (SELECT 1 FROM public.important_places WHERE mahalle_id = 'unalan' AND lower(name) = lower('Nazier Soyak Aile Sağlığı Merkezi') AND abs(lat - 41.00087) < 0.0005 AND abs(lng - 29.069921) < 0.0005);
INSERT INTO public.important_places (name, category, address, phone, lat, lng, is_active, mahalle_id)
SELECT 'Soyak PTT', 'MUHTARLIK', NULL, NULL, 41.000802, 29.070104, TRUE, 'unalan'
WHERE NOT EXISTS (SELECT 1 FROM public.important_places WHERE mahalle_id = 'unalan' AND lower(name) = lower('Soyak PTT') AND abs(lat - 41.000802) < 0.0005 AND abs(lng - 29.070104) < 0.0005);
INSERT INTO public.important_places (name, category, address, phone, lat, lng, is_active, mahalle_id)
SELECT 'Paşayiğit Eczanesi', 'ECZANE', NULL, '+90 216 470 84 44', 40.993442, 29.076152, TRUE, 'unalan'
WHERE NOT EXISTS (SELECT 1 FROM public.important_places WHERE mahalle_id = 'unalan' AND lower(name) = lower('Paşayiğit Eczanesi') AND abs(lat - 40.993442) < 0.0005 AND abs(lng - 29.076152) < 0.0005);
INSERT INTO public.important_places (name, category, address, phone, lat, lng, is_active, mahalle_id)
SELECT 'Elizya Eczanesi', 'ECZANE', 'Dumlupınar, Yumurtacı Abdibey Caddesi, No:4/AD', '+90 216 514 77 78', 40.996255, 29.056263, TRUE, 'unalan'
WHERE NOT EXISTS (SELECT 1 FROM public.important_places WHERE mahalle_id = 'unalan' AND lower(name) = lower('Elizya Eczanesi') AND abs(lat - 40.996255) < 0.0005 AND abs(lng - 29.056263) < 0.0005);
INSERT INTO public.important_places (name, category, address, phone, lat, lng, is_active, mahalle_id)
SELECT 'Örnek Ana Çocuk Sağlığı ve Aile Planlanma Merkezi', 'SAGLIK_OCAGI', 'Örnek Mahallesi, Neyzen Salimbey Sokağı, No:20', '+90 216 324 90 38', 40.993945, 29.076133, TRUE, 'unalan'
WHERE NOT EXISTS (SELECT 1 FROM public.important_places WHERE mahalle_id = 'unalan' AND lower(name) = lower('Örnek Ana Çocuk Sağlığı ve Aile Planlanma Merkezi') AND abs(lat - 40.993945) < 0.0005 AND abs(lng - 29.076133) < 0.0005);
INSERT INTO public.important_places (name, category, address, phone, lat, lng, is_active, mahalle_id)
SELECT 'Eylül', 'ECZANE', 'Fetih, Eski Çiftlik Yolu Caddesi, No:33/B', '+90 216 315 77 94', 41.002828, 29.075244, TRUE, 'unalan'
WHERE NOT EXISTS (SELECT 1 FROM public.important_places WHERE mahalle_id = 'unalan' AND lower(name) = lower('Eylül') AND abs(lat - 41.002828) < 0.0005 AND abs(lng - 29.075244) < 0.0005);
INSERT INTO public.important_places (name, category, address, phone, lat, lng, is_active, mahalle_id)
SELECT 'Lotus Eczanesi', 'ECZANE', 'Dumlupınar, Barış Sokağı, No:7/BF', '+90 216 999 96 55', 40.994402, 29.059182, TRUE, 'unalan'
WHERE NOT EXISTS (SELECT 1 FROM public.important_places WHERE mahalle_id = 'unalan' AND lower(name) = lower('Lotus Eczanesi') AND abs(lat - 40.994402) < 0.0005 AND abs(lng - 29.059182) < 0.0005);
INSERT INTO public.important_places (name, category, address, phone, lat, lng, is_active, mahalle_id)
SELECT 'Kare Eczanesi', 'ECZANE', 'Dumlupınar, Barış Sokağı, No:7AF', '+90 216 340 19 05', 40.9947, 29.05859, TRUE, 'unalan'
WHERE NOT EXISTS (SELECT 1 FROM public.important_places WHERE mahalle_id = 'unalan' AND lower(name) = lower('Kare Eczanesi') AND abs(lat - 40.9947) < 0.0005 AND abs(lng - 29.05859) < 0.0005);
INSERT INTO public.important_places (name, category, address, phone, lat, lng, is_active, mahalle_id)
SELECT 'Ömür Eczanesi', 'ECZANE', 'Ünalan, Soyak Cami Sokağı, No:6 DB', '+90 216 470 53 10', 41.001224, 29.070162, TRUE, 'unalan'
WHERE NOT EXISTS (SELECT 1 FROM public.important_places WHERE mahalle_id = 'unalan' AND lower(name) = lower('Ömür Eczanesi') AND abs(lat - 41.001224) < 0.0005 AND abs(lng - 29.070162) < 0.0005);
INSERT INTO public.important_places (name, category, address, phone, lat, lng, is_active, mahalle_id)
SELECT 'Sağlık Eczanesi', 'ECZANE', 'Örnek, Selimiye Caddesi, No:1', '+90 216 324 34 85', 40.995901, 29.075371, TRUE, 'unalan'
WHERE NOT EXISTS (SELECT 1 FROM public.important_places WHERE mahalle_id = 'unalan' AND lower(name) = lower('Sağlık Eczanesi') AND abs(lat - 40.995901) < 0.0005 AND abs(lng - 29.075371) < 0.0005);
INSERT INTO public.important_places (name, category, address, phone, lat, lng, is_active, mahalle_id)
SELECT 'Ünalan Eczanesi', 'ECZANE', 'Ünalan, Ayazma Caddesi, No:21/B', '+90 216 324 04 43', 40.998314, 29.064363, TRUE, 'unalan'
WHERE NOT EXISTS (SELECT 1 FROM public.important_places WHERE mahalle_id = 'unalan' AND lower(name) = lower('Ünalan Eczanesi') AND abs(lat - 40.998314) < 0.0005 AND abs(lng - 29.064363) < 0.0005);
INSERT INTO public.important_places (name, category, address, phone, lat, lng, is_active, mahalle_id)
SELECT 'Nuh Eczanesi', 'ECZANE', 'Fetih, Hicazkar Sokağı, No:10/1A', '+90 216 324 46 96', 40.998605, 29.073962, TRUE, 'unalan'
WHERE NOT EXISTS (SELECT 1 FROM public.important_places WHERE mahalle_id = 'unalan' AND lower(name) = lower('Nuh Eczanesi') AND abs(lat - 40.998605) < 0.0005 AND abs(lng - 29.073962) < 0.0005);
INSERT INTO public.important_places (name, category, address, phone, lat, lng, is_active, mahalle_id)
SELECT 'Erenköy FTR Ünalan Ek Hizmet Binası', 'SAGLIK_OCAGI', NULL, NULL, 40.997201, 29.065208, TRUE, 'unalan'
WHERE NOT EXISTS (SELECT 1 FROM public.important_places WHERE mahalle_id = 'unalan' AND lower(name) = lower('Erenköy FTR Ünalan Ek Hizmet Binası') AND abs(lat - 40.997201) < 0.0005 AND abs(lng - 29.065208) < 0.0005);
INSERT INTO public.important_places (name, category, address, phone, lat, lng, is_active, mahalle_id)
SELECT 'Günay Eczanesi', 'ECZANE', 'Ünalan, Ayazma Caddesi, No:73/B', '+90 216 398 17 25', 41.000741, 29.067429, TRUE, 'unalan'
WHERE NOT EXISTS (SELECT 1 FROM public.important_places WHERE mahalle_id = 'unalan' AND lower(name) = lower('Günay Eczanesi') AND abs(lat - 41.000741) < 0.0005 AND abs(lng - 29.067429) < 0.0005);
INSERT INTO public.important_places (name, category, address, phone, lat, lng, is_active, mahalle_id)
SELECT 'Gökçen Eczanesi', 'ECZANE', 'Dumlupınar, Yazıcılar Sokağı, No:12AC', '+90 216 629 86 06', 40.991736, 29.061378, TRUE, 'unalan'
WHERE NOT EXISTS (SELECT 1 FROM public.important_places WHERE mahalle_id = 'unalan' AND lower(name) = lower('Gökçen Eczanesi') AND abs(lat - 40.991736) < 0.0005 AND abs(lng - 29.061378) < 0.0005);
INSERT INTO public.important_places (name, category, address, phone, lat, lng, is_active, mahalle_id)
SELECT 'Pınar Deniz Eczanesi', 'ECZANE', 'Dumlupınar, Yumurtacı Abdibey Caddesi, No:15CB', '+90 216 999 11 41', 40.994152, 29.063658, TRUE, 'unalan'
WHERE NOT EXISTS (SELECT 1 FROM public.important_places WHERE mahalle_id = 'unalan' AND lower(name) = lower('Pınar Deniz Eczanesi') AND abs(lat - 40.994152) < 0.0005 AND abs(lng - 29.063658) < 0.0005);
INSERT INTO public.important_places (name, category, address, phone, lat, lng, is_active, mahalle_id)
SELECT 'Toprak Eczanesi', 'ECZANE', 'Merdivenköy, Dikyol Sokağı, No:2/Q', '+90 541 899 97 99', 40.992852, 29.068177, TRUE, 'unalan'
WHERE NOT EXISTS (SELECT 1 FROM public.important_places WHERE mahalle_id = 'unalan' AND lower(name) = lower('Toprak Eczanesi') AND abs(lat - 40.992852) < 0.0005 AND abs(lng - 29.068177) < 0.0005);
INSERT INTO public.important_places (name, category, address, phone, lat, lng, is_active, mahalle_id)
SELECT 'Haydarpaşa Numune Hastanesi Ünalan Ek Hizmet Binası', 'SAGLIK_OCAGI', NULL, NULL, 40.997231, 29.06505, TRUE, 'unalan'
WHERE NOT EXISTS (SELECT 1 FROM public.important_places WHERE mahalle_id = 'unalan' AND lower(name) = lower('Haydarpaşa Numune Hastanesi Ünalan Ek Hizmet Binası') AND abs(lat - 40.997231) < 0.0005 AND abs(lng - 29.06505) < 0.0005);

-- =========================================================================
-- 2. public.harita_noktalari (egitim_cami, park_spor)
-- Not: Okul, kreş, cami ve parklar mevcut CHECK kısıtı gereği
--      harita_noktalari tablosuna eklenir.
-- =========================================================================
INSERT INTO public.harita_noktalari (ad, kategori, telefon, adres, enlem, boylam, aktif_mi, mahalle_id)
SELECT 'Remzi Bayraktar Mesleki ve Teknik Anadolu Lisesi', 'egitim_cami', NULL, NULL, 41.002315, 29.072915, TRUE, 'unalan'
WHERE NOT EXISTS (SELECT 1 FROM public.harita_noktalari WHERE mahalle_id = 'unalan' AND lower(ad) = lower('Remzi Bayraktar Mesleki ve Teknik Anadolu Lisesi') AND abs(enlem - 41.002315) < 0.0005 AND abs(boylam - 29.072915) < 0.0005);
INSERT INTO public.harita_noktalari (ad, kategori, telefon, adres, enlem, boylam, aktif_mi, mahalle_id)
SELECT 'Ünalan Mescidi', 'egitim_cami', NULL, NULL, 40.999261, 29.057908, TRUE, 'unalan'
WHERE NOT EXISTS (SELECT 1 FROM public.harita_noktalari WHERE mahalle_id = 'unalan' AND lower(ad) = lower('Ünalan Mescidi') AND abs(enlem - 40.999261) < 0.0005 AND abs(boylam - 29.057908) < 0.0005);
INSERT INTO public.harita_noktalari (ad, kategori, telefon, adres, enlem, boylam, aktif_mi, mahalle_id)
SELECT 'Örnek Mimar Sinan Camii', 'egitim_cami', NULL, NULL, 40.996293, 29.075036, TRUE, 'unalan'
WHERE NOT EXISTS (SELECT 1 FROM public.harita_noktalari WHERE mahalle_id = 'unalan' AND lower(ad) = lower('Örnek Mimar Sinan Camii') AND abs(enlem - 40.996293) < 0.0005 AND abs(boylam - 29.075036) < 0.0005);
INSERT INTO public.harita_noktalari (ad, kategori, telefon, adres, enlem, boylam, aktif_mi, mahalle_id)
SELECT 'Ataşehir Remzi Bayraktar Mesleki ve Teknik Anadolu Lisesi', 'egitim_cami', NULL, 'Libadiye Caddesi, No:87', 41.002217, 29.073206, TRUE, 'unalan'
WHERE NOT EXISTS (SELECT 1 FROM public.harita_noktalari WHERE mahalle_id = 'unalan' AND lower(ad) = lower('Ataşehir Remzi Bayraktar Mesleki ve Teknik Anadolu Lisesi') AND abs(enlem - 41.002217) < 0.0005 AND abs(boylam - 29.073206) < 0.0005);
INSERT INTO public.harita_noktalari (ad, kategori, telefon, adres, enlem, boylam, aktif_mi, mahalle_id)
SELECT 'Ünalan Mahallesi Kuba Camii', 'egitim_cami', NULL, NULL, 41.001145, 29.062101, TRUE, 'unalan'
WHERE NOT EXISTS (SELECT 1 FROM public.harita_noktalari WHERE mahalle_id = 'unalan' AND lower(ad) = lower('Ünalan Mahallesi Kuba Camii') AND abs(enlem - 41.001145) < 0.0005 AND abs(boylam - 29.062101) < 0.0005);
INSERT INTO public.harita_noktalari (ad, kategori, telefon, adres, enlem, boylam, aktif_mi, mahalle_id)
SELECT 'Sadıklar Camii', 'egitim_cami', NULL, NULL, 41.004119, 29.067313, TRUE, 'unalan'
WHERE NOT EXISTS (SELECT 1 FROM public.harita_noktalari WHERE mahalle_id = 'unalan' AND lower(ad) = lower('Sadıklar Camii') AND abs(enlem - 41.004119) < 0.0005 AND abs(boylam - 29.067313) < 0.0005);
INSERT INTO public.harita_noktalari (ad, kategori, telefon, adres, enlem, boylam, aktif_mi, mahalle_id)
SELECT 'Aydın Doğan Güzel Sanatlar Lisesi', 'egitim_cami', NULL, 'Örnek Mahallesi, Neyzen Salimbey Sokağı, No:24', 40.993393, 29.075116, TRUE, 'unalan'
WHERE NOT EXISTS (SELECT 1 FROM public.harita_noktalari WHERE mahalle_id = 'unalan' AND lower(ad) = lower('Aydın Doğan Güzel Sanatlar Lisesi') AND abs(enlem - 40.993393) < 0.0005 AND abs(boylam - 29.075116) < 0.0005);
INSERT INTO public.harita_noktalari (ad, kategori, telefon, adres, enlem, boylam, aktif_mi, mahalle_id)
SELECT 'Tepeüstü Camii', 'egitim_cami', NULL, NULL, 41.004438, 29.063669, TRUE, 'unalan'
WHERE NOT EXISTS (SELECT 1 FROM public.harita_noktalari WHERE mahalle_id = 'unalan' AND lower(ad) = lower('Tepeüstü Camii') AND abs(enlem - 41.004438) < 0.0005 AND abs(boylam - 29.063669) < 0.0005);
INSERT INTO public.harita_noktalari (ad, kategori, telefon, adres, enlem, boylam, aktif_mi, mahalle_id)
SELECT 'Çamlıca Kız Anadolu İmam Hatip Lisesi', 'egitim_cami', NULL, NULL, 41.000004, 29.059153, TRUE, 'unalan'
WHERE NOT EXISTS (SELECT 1 FROM public.harita_noktalari WHERE mahalle_id = 'unalan' AND lower(ad) = lower('Çamlıca Kız Anadolu İmam Hatip Lisesi') AND abs(enlem - 41.000004) < 0.0005 AND abs(boylam - 29.059153) < 0.0005);
INSERT INTO public.harita_noktalari (ad, kategori, telefon, adres, enlem, boylam, aktif_mi, mahalle_id)
SELECT 'Tahralı Hacı Halil Bakır Câmii', 'egitim_cami', NULL, NULL, 41.002383, 29.075019, TRUE, 'unalan'
WHERE NOT EXISTS (SELECT 1 FROM public.harita_noktalari WHERE mahalle_id = 'unalan' AND lower(ad) = lower('Tahralı Hacı Halil Bakır Câmii') AND abs(enlem - 41.002383) < 0.0005 AND abs(boylam - 29.075019) < 0.0005);
INSERT INTO public.harita_noktalari (ad, kategori, telefon, adres, enlem, boylam, aktif_mi, mahalle_id)
SELECT 'Aklar Camii', 'egitim_cami', NULL, NULL, 40.995109, 29.057631, TRUE, 'unalan'
WHERE NOT EXISTS (SELECT 1 FROM public.harita_noktalari WHERE mahalle_id = 'unalan' AND lower(ad) = lower('Aklar Camii') AND abs(enlem - 40.995109) < 0.0005 AND abs(boylam - 29.057631) < 0.0005);
INSERT INTO public.harita_noktalari (ad, kategori, telefon, adres, enlem, boylam, aktif_mi, mahalle_id)
SELECT 'Bayraktar Yeni Camii', 'egitim_cami', NULL, NULL, 40.99243, 29.069994, TRUE, 'unalan'
WHERE NOT EXISTS (SELECT 1 FROM public.harita_noktalari WHERE mahalle_id = 'unalan' AND lower(ad) = lower('Bayraktar Yeni Camii') AND abs(enlem - 40.99243) < 0.0005 AND abs(boylam - 29.069994) < 0.0005);
INSERT INTO public.harita_noktalari (ad, kategori, telefon, adres, enlem, boylam, aktif_mi, mahalle_id)
SELECT 'Hacı Nuri Camii', 'egitim_cami', NULL, NULL, 40.993681, 29.063504, TRUE, 'unalan'
WHERE NOT EXISTS (SELECT 1 FROM public.harita_noktalari WHERE mahalle_id = 'unalan' AND lower(ad) = lower('Hacı Nuri Camii') AND abs(enlem - 40.993681) < 0.0005 AND abs(boylam - 29.063504) < 0.0005);
INSERT INTO public.harita_noktalari (ad, kategori, telefon, adres, enlem, boylam, aktif_mi, mahalle_id)
SELECT 'Şeyh Şamil Mesleki ve Teknik Anadolu Lisesi', 'egitim_cami', NULL, 'Ünalan Mahallesi, Ayazma Caddesi, No:2', 40.99709, 29.063511, TRUE, 'unalan'
WHERE NOT EXISTS (SELECT 1 FROM public.harita_noktalari WHERE mahalle_id = 'unalan' AND lower(ad) = lower('Şeyh Şamil Mesleki ve Teknik Anadolu Lisesi') AND abs(enlem - 40.99709) < 0.0005 AND abs(boylam - 29.063511) < 0.0005);
INSERT INTO public.harita_noktalari (ad, kategori, telefon, adres, enlem, boylam, aktif_mi, mahalle_id)
SELECT 'Necmiye Güniz İlkokulu', 'egitim_cami', NULL, 'Kıvılcım Sokağı, No:5', 41.00161, 29.061729, TRUE, 'unalan'
WHERE NOT EXISTS (SELECT 1 FROM public.harita_noktalari WHERE mahalle_id = 'unalan' AND lower(ad) = lower('Necmiye Güniz İlkokulu') AND abs(enlem - 41.00161) < 0.0005 AND abs(boylam - 29.061729) < 0.0005);
INSERT INTO public.harita_noktalari (ad, kategori, telefon, adres, enlem, boylam, aktif_mi, mahalle_id)
SELECT 'Açelya Park', 'park_spor', NULL, NULL, 41.001321, 29.075865, TRUE, 'unalan'
WHERE NOT EXISTS (SELECT 1 FROM public.harita_noktalari WHERE mahalle_id = 'unalan' AND lower(ad) = lower('Açelya Park') AND abs(enlem - 41.001321) < 0.0005 AND abs(boylam - 29.075865) < 0.0005);
INSERT INTO public.harita_noktalari (ad, kategori, telefon, adres, enlem, boylam, aktif_mi, mahalle_id)
SELECT 'Buhara Parkı', 'park_spor', NULL, NULL, 41.001901, 29.0738, TRUE, 'unalan'
WHERE NOT EXISTS (SELECT 1 FROM public.harita_noktalari WHERE mahalle_id = 'unalan' AND lower(ad) = lower('Buhara Parkı') AND abs(enlem - 41.001901) < 0.0005 AND abs(boylam - 29.0738) < 0.0005);
INSERT INTO public.harita_noktalari (ad, kategori, telefon, adres, enlem, boylam, aktif_mi, mahalle_id)
SELECT 'Fetih Parkı', 'park_spor', NULL, NULL, 41.003903, 29.072931, TRUE, 'unalan'
WHERE NOT EXISTS (SELECT 1 FROM public.harita_noktalari WHERE mahalle_id = 'unalan' AND lower(ad) = lower('Fetih Parkı') AND abs(enlem - 41.003903) < 0.0005 AND abs(boylam - 29.072931) < 0.0005);
INSERT INTO public.harita_noktalari (ad, kategori, telefon, adres, enlem, boylam, aktif_mi, mahalle_id)
SELECT 'Ahmet Sani Gezici Çok Programlı Anadolu Lisesi', 'egitim_cami', NULL, 'Yumurtacı Abdibey Caddesi, No:24', 40.995582, 29.058359, TRUE, 'unalan'
WHERE NOT EXISTS (SELECT 1 FROM public.harita_noktalari WHERE mahalle_id = 'unalan' AND lower(ad) = lower('Ahmet Sani Gezici Çok Programlı Anadolu Lisesi') AND abs(enlem - 40.995582) < 0.0005 AND abs(boylam - 29.058359) < 0.0005);
INSERT INTO public.harita_noktalari (ad, kategori, telefon, adres, enlem, boylam, aktif_mi, mahalle_id)
SELECT 'Soyak Camii', 'egitim_cami', NULL, NULL, 41.002068, 29.072132, TRUE, 'unalan'
WHERE NOT EXISTS (SELECT 1 FROM public.harita_noktalari WHERE mahalle_id = 'unalan' AND lower(ad) = lower('Soyak Camii') AND abs(enlem - 41.002068) < 0.0005 AND abs(boylam - 29.072132) < 0.0005);
INSERT INTO public.harita_noktalari (ad, kategori, telefon, adres, enlem, boylam, aktif_mi, mahalle_id)
SELECT 'Ünalan Merkez Camii', 'egitim_cami', NULL, NULL, 40.99899, 29.065173, TRUE, 'unalan'
WHERE NOT EXISTS (SELECT 1 FROM public.harita_noktalari WHERE mahalle_id = 'unalan' AND lower(ad) = lower('Ünalan Merkez Camii') AND abs(enlem - 40.99899) < 0.0005 AND abs(boylam - 29.065173) < 0.0005);
INSERT INTO public.harita_noktalari (ad, kategori, telefon, adres, enlem, boylam, aktif_mi, mahalle_id)
SELECT 'Yılmaz Soyak İlkokulu', 'egitim_cami', NULL, 'Ünalan Mahallesi, Gazi Mustafa Şekip Birgöl Caddesi, No:52', 41.000378, 29.069674, TRUE, 'unalan'
WHERE NOT EXISTS (SELECT 1 FROM public.harita_noktalari WHERE mahalle_id = 'unalan' AND lower(ad) = lower('Yılmaz Soyak İlkokulu') AND abs(enlem - 41.000378) < 0.0005 AND abs(boylam - 29.069674) < 0.0005);
INSERT INTO public.harita_noktalari (ad, kategori, telefon, adres, enlem, boylam, aktif_mi, mahalle_id)
SELECT 'Yıldırım Beyazıt Ortaokulu', 'egitim_cami', NULL, 'Ünalan Mahallesi, Ünalan Caddesi, No:14', 40.997246, 29.067148, TRUE, 'unalan'
WHERE NOT EXISTS (SELECT 1 FROM public.harita_noktalari WHERE mahalle_id = 'unalan' AND lower(ad) = lower('Yıldırım Beyazıt Ortaokulu') AND abs(enlem - 40.997246) < 0.0005 AND abs(boylam - 29.067148) < 0.0005);
INSERT INTO public.harita_noktalari (ad, kategori, telefon, adres, enlem, boylam, aktif_mi, mahalle_id)
SELECT 'Servet Meryem Bayramoğlu Uygulama Anaokulu', 'egitim_cami', NULL, NULL, 40.995893, 29.058212, TRUE, 'unalan'
WHERE NOT EXISTS (SELECT 1 FROM public.harita_noktalari WHERE mahalle_id = 'unalan' AND lower(ad) = lower('Servet Meryem Bayramoğlu Uygulama Anaokulu') AND abs(enlem - 40.995893) < 0.0005 AND abs(boylam - 29.058212) < 0.0005);
INSERT INTO public.harita_noktalari (ad, kategori, telefon, adres, enlem, boylam, aktif_mi, mahalle_id)
SELECT 'Göztepe Halil Türkkan Ortaokulu', 'egitim_cami', NULL, NULL, 40.993431, 29.067309, TRUE, 'unalan'
WHERE NOT EXISTS (SELECT 1 FROM public.harita_noktalari WHERE mahalle_id = 'unalan' AND lower(ad) = lower('Göztepe Halil Türkkan Ortaokulu') AND abs(enlem - 40.993431) < 0.0005 AND abs(boylam - 29.067309) < 0.0005);
INSERT INTO public.harita_noktalari (ad, kategori, telefon, adres, enlem, boylam, aktif_mi, mahalle_id)
SELECT 'Fikirtepe Millet Bahçesi', 'park_spor', NULL, NULL, 40.992217, 29.059555, TRUE, 'unalan'
WHERE NOT EXISTS (SELECT 1 FROM public.harita_noktalari WHERE mahalle_id = 'unalan' AND lower(ad) = lower('Fikirtepe Millet Bahçesi') AND abs(enlem - 40.992217) < 0.0005 AND abs(boylam - 29.059555) < 0.0005);
INSERT INTO public.harita_noktalari (ad, kategori, telefon, adres, enlem, boylam, aktif_mi, mahalle_id)
SELECT 'Ünalan Camii', 'egitim_cami', NULL, NULL, 40.998836, 29.067168, TRUE, 'unalan'
WHERE NOT EXISTS (SELECT 1 FROM public.harita_noktalari WHERE mahalle_id = 'unalan' AND lower(ad) = lower('Ünalan Camii') AND abs(enlem - 40.998836) < 0.0005 AND abs(boylam - 29.067168) < 0.0005);

-- =========================================================================
-- 3. BİLGİ NOTU: Tespit edilen Metro/İstasyonlar (mevcut CHECK kısıtında
--    ayrı istasyon kategorisi olmadığı için yorum satırı olarak eklendi):
-- - Göztepe (40.994094, 29.070614)
-- - Ünalan (40.998094, 29.060026)
-- - Göztepe (40.992863, 29.074431)
-- - İETT Uzunçayır Metrobüs Peronları (40.997804, 29.057059)
-- =========================================================================
