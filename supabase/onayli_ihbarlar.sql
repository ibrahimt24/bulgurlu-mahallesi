-- Onaylı ihbarları ana ekranda ("MAHALLE AKIŞI") ve "Kayıp & Bulunan" sekmesinde göstermek için GÜVENLİ görünüm.
-- ihbarlar tablosunun RLS kuralları DEĞİŞMEZ; görünüm yalnızca onaylı kayıtların
-- kamuya açık alanlarını verir (gonderen_ad, gonderen_iletisim, cihaz_id GİZLİ kalır).
-- Not: Önce supabase/ihbar_turleri.sql dosyasını çalıştırın.
CREATE OR REPLACE VIEW public.onayli_ihbarlar AS
SELECT id, sokak_adi, aciklama, gorsel_url, created_at, tur
FROM public.ihbarlar
WHERE durum = 'onaylandi';

GRANT SELECT ON public.onayli_ihbarlar TO anon, authenticated;
