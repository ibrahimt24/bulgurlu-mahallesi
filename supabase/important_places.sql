-- BULGURLU MAHALLESİ SABİT ÖNEMLİ NOKTALAR TABLOSU & RLS POLİTİKALARI
-- Mevcut tablolara, RLS kurallarına, görünümlere ve RPC'lere dokunmaz.

CREATE TABLE IF NOT EXISTS public.important_places (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  category TEXT NOT NULL
    CHECK (category IN ('ECZANE', 'SAGLIK_OCAGI', 'BENZINLIK', 'MUHTARLIK')),
  address TEXT,
  phone TEXT,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  is_on_duty BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.important_places
  ADD COLUMN IF NOT EXISTS is_on_duty BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE public.important_places ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.important_places TO anon, authenticated;
GRANT ALL ON public.important_places TO authenticated;

-- Ziyaretçiler yalnızca aktif sabit noktaları okuyabilir
DROP POLICY IF EXISTS "Herkes aktif onemli noktalari okuyabilir" ON public.important_places;
CREATE POLICY "Herkes aktif onemli noktalari okuyabilir"
  ON public.important_places
  FOR SELECT
  TO anon
  USING (is_active = TRUE);

-- Yönetici (authenticated) tüm noktaları yönetebilir
DROP POLICY IF EXISTS "Yonetici onemli noktalari yonetebilir" ON public.important_places;
CREATE POLICY "Yonetici onemli noktalari yonetebilir"
  ON public.important_places
  FOR ALL
  TO authenticated
  USING (TRUE)
  WITH CHECK (TRUE);
