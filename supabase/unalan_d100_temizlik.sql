-- Ünalan Mahallesi: D-100 Karayolu güneyinde (lat < 40.9968) kalan
-- Dumlupınar / Fikirtepe / Merdivenköy / Örnek / Göztepe kayıtlarını tespit ve temizleme SQL'i.
-- Önce SELECT sorgularıyla listeyi kontrol edin, onayladıktan sonra DELETE satırlarını çalıştırın.

-- 1. ÖNİZLEME (SELECT) — silinecek kayıtları görün
SELECT id, name, category, lat, lng, address
FROM public.important_places
WHERE mahalle_id = 'unalan'
  AND lat < 40.9968
ORDER BY lat ASC;

SELECT id, ad, kategori, enlem, boylam, adres
FROM public.harita_noktalari
WHERE mahalle_id = 'unalan'
  AND enlem < 40.9968
ORDER BY enlem ASC;

-- 2. TEMİZLİK (DELETE) — yalnızca onayladığınızda çalıştırın
-- DELETE FROM public.important_places
-- WHERE mahalle_id = 'unalan'
--   AND lat < 40.9968;
--
-- DELETE FROM public.harita_noktalari
-- WHERE mahalle_id = 'unalan'
--   AND enlem < 40.9968;
