-- esnaf_rehberi tablosuna opsiyonel Facebook ve Web Sitesi iletişim sütunlarını ekler.
-- instagram_url sütunu zaten mevcuttur. Mevcut kayıtlar ve RLS politikaları korunur.

ALTER TABLE public.esnaf_rehberi
  ADD COLUMN IF NOT EXISTS facebook_url TEXT;

ALTER TABLE public.esnaf_rehberi
  ADD COLUMN IF NOT EXISTS web_sitesi TEXT;

-- PostgREST şema önbelleğini yenile
NOTIFY pgrst, 'reload schema';
