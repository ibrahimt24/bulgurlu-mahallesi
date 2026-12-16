-- ihbarlar tablosuna Kayıp & Bulunan türleri (tur), KVKK açık rıza ile telefon paylaşımı (telefon_paylas)
-- ve çözüldü/bulundu durumu (cozuldu) sütunlarını ekler; onayli_ihbarlar görünümünü günceller.
-- Mevcut kayıtlar ve RLS kuralları bozulmaz.
ALTER TABLE public.ihbarlar
  ADD COLUMN IF NOT EXISTS tur TEXT NOT NULL DEFAULT 'genel';

ALTER TABLE public.ihbarlar
  ADD COLUMN IF NOT EXISTS telefon_paylas BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE public.ihbarlar
  ADD COLUMN IF NOT EXISTS cozuldu BOOLEAN NOT NULL DEFAULT FALSE;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'ihbarlar_tur_check'
  ) THEN
    ALTER TABLE public.ihbarlar
      ADD CONSTRAINT ihbarlar_tur_check
      CHECK (tur IN ('genel', 'kayip_hayvan', 'bulunan_hayvan', 'kayip_esya', 'bulunan_esya'));
  END IF;
END $$;

-- KVKK uyumlu anonimleştirilmiş görünüm:
-- gonderen_ad ve cihaz_id her zaman GİZLİ kalır.
-- gonderen_iletisim YALNIZCA telefon_paylas = TRUE (açık rıza) ise paylasilan_iletisim olarak döner.
CREATE OR REPLACE VIEW public.onayli_ihbarlar AS
SELECT
  id,
  sokak_adi,
  aciklama,
  gorsel_url,
  created_at,
  tur,
  CASE WHEN telefon_paylas THEN gonderen_iletisim ELSE NULL END AS paylasilan_iletisim,
  cozuldu
FROM public.ihbarlar
WHERE durum = 'onaylandi';

GRANT SELECT ON public.onayli_ihbarlar TO anon, authenticated;
