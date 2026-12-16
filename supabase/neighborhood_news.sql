-- MAHALLE HABERLERİ / ÖNE ÇIKANLAR TABLOSU & RLS POLİTİKALARI
-- Mevcut tablolara, RLS kurallarına, görünümlere ve RPC'lere dokunmaz.

CREATE TABLE IF NOT EXISTS public.neighborhood_news (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  summary TEXT,
  content TEXT,
  category TEXT NOT NULL DEFAULT 'GÜNDEM'
    CHECK (category IN ('GÜNDEM', 'ÖNEMLİ', 'ETKİNLİK', 'BELEDİYE')),
  image_url TEXT,
  external_link TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.neighborhood_news ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.neighborhood_news TO anon, authenticated;
GRANT ALL ON public.neighborhood_news TO authenticated;

-- Ziyaretçiler yalnızca aktif haberleri okuyabilir
DROP POLICY IF EXISTS "Herkes aktif mahalle haberlerini okuyabilir" ON public.neighborhood_news;
CREATE POLICY "Herkes aktif mahalle haberlerini okuyabilir"
  ON public.neighborhood_news
  FOR SELECT
  TO anon
  USING (is_active = TRUE);

-- Yönetici (authenticated) tüm haberleri okuyabilir, ekleyebilir, güncelleyebilir ve silebilir
DROP POLICY IF EXISTS "Yonetici mahalle haberlerini yonetebilir" ON public.neighborhood_news;
CREATE POLICY "Yonetici mahalle haberlerini yonetebilir"
  ON public.neighborhood_news
  FOR ALL
  TO authenticated
  USING (TRUE)
  WITH CHECK (TRUE);
