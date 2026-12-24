-- Onaylı ihbarları ana ekranda ("MAHALLE AKIŞI"), "Kayıp & Bulunan" sekmesinde ve "Harita" sekmesinde göstermek için GÜVENLİ görünüm.
-- ihbarlar tablosunun RLS kuralları DEĞİŞMEZ; gonderen_ad ve cihaz_id GİZLİ kalır.
-- gonderen_iletisim yalnızca telefon_paylas = TRUE ise paylasilan_iletisim olarak döner.
-- Not: Önce supabase/ihbar_turleri.sql ve supabase/ihbar_konum_pin.sql dosyalarını çalıştırın.
ALTER TABLE public.ihbarlar
  ADD COLUMN IF NOT EXISTS harita_ikon TEXT DEFAULT NULL;

CREATE OR REPLACE VIEW public.onayli_ihbarlar AS
SELECT
  id,
  sokak_adi,
  aciklama,
  gorsel_url,
  created_at,
  tur,
  CASE WHEN telefon_paylas THEN gonderen_iletisim ELSE NULL END AS paylasilan_iletisim,
  cozuldu,
  enlem,
  boylam,
  harita_ikon
FROM public.ihbarlar
WHERE durum = 'onaylandi';

GRANT SELECT ON public.onayli_ihbarlar TO anon, authenticated;
