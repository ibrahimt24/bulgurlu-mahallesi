-- ihbarlar tablosuna Kayıp & Bulunan türleri için "tur" sütunu ekler ve onayli_ihbarlar görünümünü günceller.
-- Mevcut kayıtlar varsayılan olarak 'genel' kalır; mevcut RLS kuralları bozulmaz.
ALTER TABLE public.ihbarlar
  ADD COLUMN IF NOT EXISTS tur TEXT NOT NULL DEFAULT 'genel';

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

-- KVKK uyumlu anonimleştirilmiş görünüm (gonderen_ad, gonderen_iletisim, cihaz_id GİZLİ kalır)
CREATE OR REPLACE VIEW public.onayli_ihbarlar AS
SELECT id, sokak_adi, aciklama, gorsel_url, created_at, tur
FROM public.ihbarlar
WHERE durum = 'onaylandi';

GRANT SELECT ON public.onayli_ihbarlar TO anon, authenticated;
