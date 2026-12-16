-- ihbarlar tablosuna isteğe bağlı harita konumu (enlem, boylam) ekler
-- ve KVKK uyumlu onayli_ihbarlar görünümünü günceller.
-- Mevcut kayıtlar ve RLS kuralları bozulmaz.

ALTER TABLE public.ihbarlar
  ADD COLUMN IF NOT EXISTS enlem DOUBLE PRECISION;

ALTER TABLE public.ihbarlar
  ADD COLUMN IF NOT EXISTS boylam DOUBLE PRECISION;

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
  boylam
FROM public.ihbarlar
WHERE durum = 'onaylandi';

GRANT SELECT ON public.onayli_ihbarlar TO anon, authenticated;
