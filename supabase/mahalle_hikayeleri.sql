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
  begeni_sayisi INTEGER NOT NULL DEFAULT 0,
  goruntuleme_sayisi INTEGER NOT NULL DEFAULT 0,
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

-- =========================================================================
-- BEĞENİ & GÖRÜNTÜLENME SÜTUNLARI VE RPC FONKSİYONLARI:
-- =========================================================================

ALTER TABLE public.mahalle_hikayeleri
  ADD COLUMN IF NOT EXISTS begeni_sayisi INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS goruntuleme_sayisi INTEGER NOT NULL DEFAULT 0;

CREATE OR REPLACE FUNCTION public.mahalle_hikaye_begeni_guncelle(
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

  UPDATE public.mahalle_hikayeleri
  SET begeni_sayisi = GREATEST(0, begeni_sayisi + p_delta)
  WHERE id = p_hikaye_id
  RETURNING begeni_sayisi INTO v_yeni;

  RETURN COALESCE(v_yeni, 0);
END;
$$;

GRANT EXECUTE ON FUNCTION public.mahalle_hikaye_begeni_guncelle(UUID, INTEGER) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.increment_mahalle_hikaye_goruntuleme(
  p_hikaye_id UUID
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_yeni INTEGER;
BEGIN
  UPDATE public.mahalle_hikayeleri
  SET goruntuleme_sayisi = goruntuleme_sayisi + 1
  WHERE id = p_hikaye_id
  RETURNING goruntuleme_sayisi INTO v_yeni;

  RETURN COALESCE(v_yeni, 0);
END;
$$;

GRANT EXECUTE ON FUNCTION public.increment_mahalle_hikaye_goruntuleme(UUID) TO anon, authenticated;
