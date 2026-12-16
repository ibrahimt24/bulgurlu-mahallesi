-- DİNAMİK UYGULAMA GÜNCELLEMELERİ (WHAT'S NEW) TABLOSU & RLS POLİTİKALARI
-- Mevcut tablolara, RLS kurallarına, görünümlere ve RPC'lere dokunmaz.

CREATE TABLE IF NOT EXISTS public.app_updates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  version TEXT NOT NULL,
  title TEXT NOT NULL,
  features JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.app_updates ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.app_updates TO anon, authenticated;
GRANT ALL ON public.app_updates TO authenticated;

-- Herkes aktif/geçmiş uygulama güncellemelerini okuyabilir
DROP POLICY IF EXISTS "Herkes uygulama guncellemelerini okuyabilir" ON public.app_updates;
CREATE POLICY "Herkes uygulama guncellemelerini okuyabilir"
  ON public.app_updates
  FOR SELECT
  TO anon, authenticated
  USING (TRUE);

-- Yönetici (authenticated) ekleme, güncelleme ve silme yapabilir
DROP POLICY IF EXISTS "Yonetici uygulama guncellemelerini yonetebilir" ON public.app_updates;
CREATE POLICY "Yonetici uygulama guncellemelerini yonetebilir"
  ON public.app_updates
  FOR ALL
  TO authenticated
  USING (TRUE)
  WITH CHECK (TRUE);
