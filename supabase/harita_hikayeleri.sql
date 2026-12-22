-- Harita Anlık Fotoğraf / Hikaye Paylaşımları (harita_hikayeleri)
CREATE TABLE IF NOT EXISTS public.harita_hikayeleri (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fotograf_url TEXT NOT NULL,
  kisa_not TEXT,
  enlem DOUBLE PRECISION NOT NULL,
  boylam DOUBLE PRECISION NOT NULL,
  sure_saat INTEGER NOT NULL CHECK (sure_saat IN (1, 3, 6, 12)),
  durum TEXT NOT NULL DEFAULT 'beklemede' CHECK (durum IN ('beklemede', 'onaylandi', 'reddedildi')),
  gonderen_adi TEXT,
  begeni_sayisi INTEGER NOT NULL DEFAULT 0,
  goruntuleme_sayisi INTEGER NOT NULL DEFAULT 0,
  cihaz_id TEXT,
  onay_tarihi TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_harita_hikayeleri_durum_expires
  ON public.harita_hikayeleri (durum, expires_at DESC);

ALTER TABLE public.harita_hikayeleri ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON public.harita_hikayeleri TO anon, authenticated;
GRANT ALL ON public.harita_hikayeleri TO authenticated;

DROP POLICY IF EXISTS "Herkes onayli ve suresi dolmamis harita hikayelerini okuyabilir" ON public.harita_hikayeleri;
CREATE POLICY "Herkes onayli ve suresi dolmamis harita hikayelerini okuyabilir"
  ON public.harita_hikayeleri FOR SELECT
  USING (durum = 'onaylandi' AND expires_at > NOW());

DROP POLICY IF EXISTS "Herkes beklemede harita hikayesi gonderebilir" ON public.harita_hikayeleri;
CREATE POLICY "Herkes beklemede harita hikayesi gonderebilir"
  ON public.harita_hikayeleri FOR INSERT
  WITH CHECK (durum = 'beklemede' AND onay_tarihi IS NULL AND expires_at IS NULL);

DROP POLICY IF EXISTS "Admin harita hikayeleri tam yetki" ON public.harita_hikayeleri;
CREATE POLICY "Admin harita hikayeleri tam yetki"
  ON public.harita_hikayeleri FOR ALL
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'harita_hikayeleri'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.harita_hikayeleri;
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.harita_hikaye_begeni_guncelle(
  p_hikaye_id UUID,
  p_delta INTEGER
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_yeni INTEGER;
BEGIN
  IF p_delta NOT IN (1, -1) THEN
    RAISE EXCEPTION 'Gecersiz begeni degisimi';
  END IF;

  UPDATE public.harita_hikayeleri
  SET begeni_sayisi = GREATEST(0, begeni_sayisi + p_delta)
  WHERE id = p_hikaye_id
  RETURNING begeni_sayisi INTO v_yeni;

  RETURN COALESCE(v_yeni, 0);
END;
$$;

GRANT EXECUTE ON FUNCTION public.harita_hikaye_begeni_guncelle(UUID, INTEGER) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.increment_hikaye_goruntuleme(
  p_hikaye_id UUID
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_yeni INTEGER;
BEGIN
  UPDATE public.harita_hikayeleri
  SET goruntuleme_sayisi = goruntuleme_sayisi + 1
  WHERE id = p_hikaye_id
  RETURNING goruntuleme_sayisi INTO v_yeni;

  RETURN COALESCE(v_yeni, 0);
END;
$$;

GRANT EXECUTE ON FUNCTION public.increment_hikaye_goruntuleme(UUID) TO anon, authenticated;
