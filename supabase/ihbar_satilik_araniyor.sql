-- public.ihbarlar.tur sütunundaki CHECK kısıtına 'satilik_araniyor' değerini ekler.
-- Mevcut kayıtlar ve RLS politikaları korunur.
-- Supabase SQL Editor'de çalıştırmadan önce canlıda eklenmiş ek türlerin listede olduğundan emin olun.

ALTER TABLE public.ihbarlar
  DROP CONSTRAINT IF EXISTS ihbarlar_tur_check;

ALTER TABLE public.ihbarlar
  ADD CONSTRAINT ihbarlar_tur_check
  CHECK (
    tur IN (
      'genel',
      'kayip_hayvan',
      'bulunan_hayvan',
      'kayip_esya',
      'bulunan_esya',
      'kaza',
      'trafik',
      'etkinlik',
      'sahiplendirme',
      'satilik_araniyor'
    )
  );
