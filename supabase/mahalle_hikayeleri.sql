-- 24 SAATLİK MAHALLE HİKAYELERİ TABLOSU & RLS POLİTİKALARI
-- Mevcut tablolara, RLS kurallarına, görünümlere ve RPC'lere dokunmaz.

CREATE TABLE IF NOT EXISTS public.mahalle_hikayeleri (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  baslik TEXT NOT NULL, -- İşletme / etkinlik / paylaşan adı (örn. "Mâhi Atölye")
  aciklama TEXT,
  gorsel_url TEXT NOT NULL,
  telefon TEXT,
  whatsapp_no TEXT,
  link_url TEXT,
  onayli BOOLEAN NOT NULL DEFAULT FALSE,
  yayin_bitis TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.mahalle_hikayeleri ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON public.mahalle_hikayeleri TO anon, authenticated;
GRANT ALL ON public.mahalle_hikayeleri TO authenticated;

-- Herkes (anon + authenticated) yalnızca onaylı ve 24 saatlik süresi dolmamış hikayeleri okuyabilir
DROP POLICY IF EXISTS "Herkes aktif mahalle hikayelerini okuyabilir" ON public.mahalle_hikayeleri;
CREATE POLICY "Herkes aktif mahalle hikayelerini okuyabilir"
  ON public.mahalle_hikayeleri
  FOR SELECT
  TO anon, authenticated
  USING (onayli = TRUE AND yayin_bitis > NOW());

-- Ziyaretçiler yalnızca onaysız (onayli = FALSE) olarak yeni hikaye gönderebilir
DROP POLICY IF EXISTS "Ziyaretciler onaysiz hikaye gonderebilir" ON public.mahalle_hikayeleri;
CREATE POLICY "Ziyaretciler onaysiz hikaye gonderebilir"
  ON public.mahalle_hikayeleri
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (onayli = FALSE);

-- Yönetici (Authenticated) tam yetki: onaylama, süre uzatma, doğrudan ekleme, silme
DROP POLICY IF EXISTS "Admin mahalle hikayeleri tam yetki" ON public.mahalle_hikayeleri;
CREATE POLICY "Admin mahalle hikayeleri tam yetki"
  ON public.mahalle_hikayeleri
  FOR ALL
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- =========================================================================
-- STORAGE AYARLARI:
-- Supabase Dashboard > Storage üzerinden "hikaye-gorselleri" adında
-- PUBLIC bir bucket oluşturun ve aşağıdaki politikaları çalıştırın:
-- =========================================================================

DROP POLICY IF EXISTS "Herkes hikaye gorsellerini gorebilir" ON storage.objects;
CREATE POLICY "Herkes hikaye gorsellerini gorebilir"
  ON storage.objects
  FOR SELECT
  USING (bucket_id = 'hikaye-gorselleri');

DROP POLICY IF EXISTS "Ziyaretciler hikaye gorseli yukleyebilir" ON storage.objects;
CREATE POLICY "Ziyaretciler hikaye gorseli yukleyebilir"
  ON storage.objects
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (bucket_id = 'hikaye-gorselleri');

DROP POLICY IF EXISTS "Admin hikaye gorsellerini silebilir ve yonetebilir" ON storage.objects;
CREATE POLICY "Admin hikaye gorsellerini silebilir ve yonetebilir"
  ON storage.objects
  FOR ALL
  USING (auth.role() = 'authenticated' AND bucket_id = 'hikaye-gorselleri');
