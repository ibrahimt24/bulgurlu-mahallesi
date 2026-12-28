-- ============================================================================
-- ÇOKLU YEREL ESNAF & PIN SİSTEMİ — FAZ 1 MİGRATION (TAMAMEN BAĞIMSIZ)
-- Mevcut tablolara, RLS politikalarına ve RPC fonksiyonlarına dokunmaz.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. BÖLGELER
CREATE TABLE IF NOT EXISTS public.esnaf_bolgeler (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  il TEXT NOT NULL,
  ilce TEXT NOT NULL,
  mahalle TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  aktif BOOLEAN NOT NULL DEFAULT TRUE,
  olusturma_tarihi TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. KATEGORİLER
CREATE TABLE IF NOT EXISTS public.esnaf_kategorileri (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  ad TEXT NOT NULL,
  sira INTEGER NOT NULL DEFAULT 100,
  aktif BOOLEAN NOT NULL DEFAULT TRUE
);

-- 3. İŞLETMELER
CREATE TABLE IF NOT EXISTS public.esnaf_isletmeler (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bolge_id UUID NOT NULL REFERENCES public.esnaf_bolgeler(id) ON DELETE RESTRICT,
  kategori_id UUID NOT NULL REFERENCES public.esnaf_kategorileri(id) ON DELETE RESTRICT,
  ad TEXT NOT NULL,
  adres TEXT,
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  telefon TEXT,
  whatsapp TEXT,
  calisma_saatleri TEXT,
  aciklama TEXT,
  gel_al_aktif BOOLEAN NOT NULL DEFAULT FALSE,
  paket_aktif BOOLEAN NOT NULL DEFAULT FALSE,
  min_paket_tutari NUMERIC(10, 2),
  kapida_nakit BOOLEAN NOT NULL DEFAULT FALSE,
  kapida_kart BOOLEAN NOT NULL DEFAULT FALSE,
  yemek_karti BOOLEAN NOT NULL DEFAULT FALSE,
  randevu_aktif BOOLEAN NOT NULL DEFAULT FALSE,
  menu_gorselleri JSONB NOT NULL DEFAULT '[]'::jsonb,
  menu_guncelleme_tarihi TIMESTAMPTZ,
  pin_hash TEXT,
  pin_hatali_deneme INTEGER NOT NULL DEFAULT 0,
  kilit_bitis_zamani TIMESTAMPTZ,
  aktif BOOLEAN NOT NULL DEFAULT TRUE,
  olusturma_tarihi TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  guncelleme_tarihi TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_esnaf_isletmeler_bolge
  ON public.esnaf_isletmeler (bolge_id);
CREATE INDEX IF NOT EXISTS idx_esnaf_isletmeler_kategori
  ON public.esnaf_isletmeler (kategori_id);

-- 4. HAREKETLER (Tıklama / Etkileşim Sayaçları)
CREATE TABLE IF NOT EXISTS public.esnaf_hareketler (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  isletme_id UUID NOT NULL REFERENCES public.esnaf_isletmeler(id) ON DELETE CASCADE,
  tur TEXT NOT NULL CHECK (tur IN ('whatsapp_siparis', 'telefon_ara', 'menu_goruntuleme')),
  olusturma_tarihi TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_esnaf_hareketler_isletme
  ON public.esnaf_hareketler (isletme_id, olusturma_tarihi DESC);

-- GÜNCELLEME TARİHİ TETİKLEYİCİSİ
CREATE OR REPLACE FUNCTION public.esnaf_isletmeler_guncelle_ts()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.guncelleme_tarihi := NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_esnaf_isletmeler_guncelle_ts ON public.esnaf_isletmeler;
CREATE TRIGGER trg_esnaf_isletmeler_guncelle_ts
  BEFORE UPDATE ON public.esnaf_isletmeler
  FOR EACH ROW
  EXECUTE FUNCTION public.esnaf_isletmeler_guncelle_ts();

-- ============================================================================
-- BAŞLANGIÇ VERİLERİ (Idempotent)
-- ============================================================================
INSERT INTO public.esnaf_bolgeler (il, ilce, mahalle, slug, aktif)
VALUES
  ('İstanbul', 'Üsküdar', 'Bulgurlu', 'istanbul-uskudar-bulgurlu', TRUE),
  ('İstanbul', 'Üsküdar', 'Ünalan', 'istanbul-uskudar-unalan', TRUE)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.esnaf_kategorileri (slug, ad, sira, aktif)
VALUES
  ('restoran', 'Restoran', 10, TRUE),
  ('kafe', 'Kafe', 20, TRUE),
  ('market', 'Market', 30, TRUE),
  ('pet_shop', 'Pet Shop', 40, TRUE)
ON CONFLICT (slug) DO NOTHING;

-- ============================================================================
-- RLS VE FAIL-CLOSED YETKİLENDİRME
-- pin_hash / pin_hatali_deneme / kilit_bitis_zamani istemciye (anon) KAPALIDIR.
-- ============================================================================
ALTER TABLE public.esnaf_bolgeler ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.esnaf_kategorileri ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.esnaf_isletmeler ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.esnaf_hareketler ENABLE ROW LEVEL SECURITY;

-- Tablo bazlı anon yetkilerini sıfırla
REVOKE ALL ON public.esnaf_bolgeler FROM anon, PUBLIC;
REVOKE ALL ON public.esnaf_kategorileri FROM anon, PUBLIC;
REVOKE ALL ON public.esnaf_isletmeler FROM anon, PUBLIC;
REVOKE ALL ON public.esnaf_hareketler FROM anon, PUBLIC;

-- Anon sadece güvenli alanları okuyabilir (pin_hash, pin_hatali_deneme, kilit_bitis_zamani HARİÇ)
GRANT SELECT ON public.esnaf_bolgeler TO anon;
GRANT SELECT ON public.esnaf_kategorileri TO anon;
GRANT SELECT (
  id, bolge_id, kategori_id, ad, adres, lat, lng, telefon, whatsapp,
  calisma_saatleri, aciklama, gel_al_aktif, paket_aktif, min_paket_tutari,
  kapida_nakit, kapida_kart, yemek_karti, randevu_aktif, menu_gorselleri,
  menu_guncelleme_tarihi, aktif, olusturma_tarihi, guncelleme_tarihi
) ON public.esnaf_isletmeler TO anon;

-- Authenticated (yönetici) yetkileri (pin_hash yine doğrudan SELECT edilmez)
GRANT ALL ON public.esnaf_bolgeler TO authenticated;
GRANT ALL ON public.esnaf_kategorileri TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.esnaf_isletmeler TO authenticated;
GRANT SELECT (
  id, bolge_id, kategori_id, ad, adres, lat, lng, telefon, whatsapp,
  calisma_saatleri, aciklama, gel_al_aktif, paket_aktif, min_paket_tutari,
  kapida_nakit, kapida_kart, yemek_karti, randevu_aktif, menu_gorselleri,
  menu_guncelleme_tarihi, pin_hatali_deneme, kilit_bitis_zamani,
  aktif, olusturma_tarihi, guncelleme_tarihi
) ON public.esnaf_isletmeler TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.esnaf_hareketler TO authenticated;

-- RLS Politikaları: esnaf_bolgeler
DROP POLICY IF EXISTS "esnaf_bolgeler_public_select" ON public.esnaf_bolgeler;
CREATE POLICY "esnaf_bolgeler_public_select"
  ON public.esnaf_bolgeler FOR SELECT
  TO anon
  USING (aktif = TRUE);

DROP POLICY IF EXISTS "esnaf_bolgeler_admin_all" ON public.esnaf_bolgeler;
CREATE POLICY "esnaf_bolgeler_admin_all"
  ON public.esnaf_bolgeler FOR ALL
  TO authenticated
  USING (TRUE)
  WITH CHECK (TRUE);

-- RLS Politikaları: esnaf_kategorileri
DROP POLICY IF EXISTS "esnaf_kategorileri_public_select" ON public.esnaf_kategorileri;
CREATE POLICY "esnaf_kategorileri_public_select"
  ON public.esnaf_kategorileri FOR SELECT
  TO anon
  USING (aktif = TRUE);

DROP POLICY IF EXISTS "esnaf_kategorileri_admin_all" ON public.esnaf_kategorileri;
CREATE POLICY "esnaf_kategorileri_admin_all"
  ON public.esnaf_kategorileri FOR ALL
  TO authenticated
  USING (TRUE)
  WITH CHECK (TRUE);

-- RLS Politikaları: esnaf_isletmeler (anon için doğrudan UPDATE/INSERT/DELETE kapalı)
DROP POLICY IF EXISTS "esnaf_isletmeler_public_select" ON public.esnaf_isletmeler;
CREATE POLICY "esnaf_isletmeler_public_select"
  ON public.esnaf_isletmeler FOR SELECT
  TO anon
  USING (aktif = TRUE);

DROP POLICY IF EXISTS "esnaf_isletmeler_admin_all" ON public.esnaf_isletmeler;
CREATE POLICY "esnaf_isletmeler_admin_all"
  ON public.esnaf_isletmeler FOR ALL
  TO authenticated
  USING (TRUE)
  WITH CHECK (TRUE);

-- RLS Politikaları: esnaf_hareketler
DROP POLICY IF EXISTS "esnaf_hareketler_admin_all" ON public.esnaf_hareketler;
CREATE POLICY "esnaf_hareketler_admin_all"
  ON public.esnaf_hareketler FOR ALL
  TO authenticated
  USING (TRUE)
  WITH CHECK (TRUE);

-- ============================================================================
-- PIN DOĞRULAMA RPC (SECURITY DEFINER, 5 hatalı denemede 15 dk kilit)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.esnaf_pin_giris(
  p_isletme_id UUID,
  p_pin TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_rec RECORD;
  v_yeni_deneme INTEGER;
BEGIN
  IF p_isletme_id IS NULL OR p_pin IS NULL OR length(btrim(p_pin)) = 0 THEN
    RETURN jsonb_build_object('ok', FALSE, 'durum', 'gecersiz_girdi', 'mesaj', 'İşletme ve PIN zorunludur.');
  END IF;

  SELECT id, aktif, pin_hash, pin_hatali_deneme, kilit_bitis_zamani
  INTO v_rec
  FROM public.esnaf_isletmeler
  WHERE id = p_isletme_id
  FOR UPDATE;

  IF NOT FOUND OR v_rec.aktif IS DISTINCT FROM TRUE THEN
    RETURN jsonb_build_object('ok', FALSE, 'durum', 'bulunamadi', 'mesaj', 'İşletme bulunamadı.');
  END IF;

  IF v_rec.pin_hash IS NULL OR length(v_rec.pin_hash) = 0 THEN
    RETURN jsonb_build_object('ok', FALSE, 'durum', 'pin_tanimsiz', 'mesaj', 'Bu işletme için henüz PIN tanımlanmamış.');
  END IF;

  IF v_rec.kilit_bitis_zamani IS NOT NULL AND v_rec.kilit_bitis_zamani > NOW() THEN
    RETURN jsonb_build_object(
      'ok', FALSE,
      'durum', 'kilitli',
      'kilit_bitis_zamani', v_rec.kilit_bitis_zamani,
      'mesaj', 'Çok fazla hatalı deneme nedeniyle hesap geçici olarak kilitlendi.'
    );
  END IF;

  IF crypt(p_pin, v_rec.pin_hash) = v_rec.pin_hash THEN
    UPDATE public.esnaf_isletmeler
    SET pin_hatali_deneme = 0,
        kilit_bitis_zamani = NULL
    WHERE id = p_isletme_id;

    RETURN jsonb_build_object('ok', TRUE, 'durum', 'basarili', 'mesaj', 'Giriş doğrulandı.');
  END IF;

  v_yeni_deneme := COALESCE(v_rec.pin_hatali_deneme, 0) + 1;

  IF v_yeni_deneme >= 5 THEN
    UPDATE public.esnaf_isletmeler
    SET pin_hatali_deneme = 0,
        kilit_bitis_zamani = NOW() + INTERVAL '15 minutes'
    WHERE id = p_isletme_id;

    RETURN jsonb_build_object(
      'ok', FALSE,
      'durum', 'kilitlendi',
      'kilit_bitis_zamani', NOW() + INTERVAL '15 minutes',
      'mesaj', '5 ardışık hatalı deneme. Hesap 15 dakika süreyle kilitlendi.'
    );
  END IF;

  UPDATE public.esnaf_isletmeler
  SET pin_hatali_deneme = v_yeni_deneme
  WHERE id = p_isletme_id;

  RETURN jsonb_build_object(
    'ok', FALSE,
    'durum', 'hatali_pin',
    'kalan_hak', 5 - v_yeni_deneme,
    'mesaj', 'PIN hatalı.'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.esnaf_pin_giris(UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.esnaf_pin_giris(UUID, TEXT) TO anon, authenticated;

-- Yönetici için güvenli PIN atama RPC'si (yalnızca authenticated)
CREATE OR REPLACE FUNCTION public.esnaf_pin_ata(
  p_isletme_id UUID,
  p_pin TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
  IF p_isletme_id IS NULL OR p_pin IS NULL OR length(btrim(p_pin)) < 4 THEN
    RAISE EXCEPTION 'PIN en az 4 karakter olmalıdır.';
  END IF;

  UPDATE public.esnaf_isletmeler
  SET pin_hash = crypt(btrim(p_pin), gen_salt('bf')),
      pin_hatali_deneme = 0,
      kilit_bitis_zamani = NULL
  WHERE id = p_isletme_id;

  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.esnaf_pin_ata(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.esnaf_pin_ata(UUID, TEXT) TO authenticated;
