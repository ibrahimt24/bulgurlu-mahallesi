-- ============================================================================
-- MODÜL 6: 500 m KAYIP İLANI EŞLEŞTİRME & ESNAF "DÜKKAN ÖNÜNDE GÖRDÜM"
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.kayip_ilani_esnaf_bildirimleri (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ilan_id UUID NOT NULL REFERENCES public.ihbarlar(id) ON DELETE CASCADE,
  isletme_id UUID NOT NULL REFERENCES public.esnaf_isletmeler(id) ON DELETE CASCADE,
  isletme_adi TEXT NOT NULL,
  isletme_telefon TEXT,
  isletme_lat DOUBLE PRECISION,
  isletme_lng DOUBLE PRECISION,
  not_metni TEXT,
  olusturma_tarihi TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT kayip_ilani_esnaf_bildirimleri_uniq UNIQUE (ilan_id, isletme_id)
);

CREATE INDEX IF NOT EXISTS idx_kayip_ilani_esnaf_ilan
  ON public.kayip_ilani_esnaf_bildirimleri (ilan_id, olusturma_tarihi DESC);

CREATE INDEX IF NOT EXISTS idx_kayip_ilani_esnaf_isletme
  ON public.kayip_ilani_esnaf_bildirimleri (isletme_id);

-- RLS: Herkese yalnızca okuma açık; yazma yalnızca PIN doğrulamalı RPC ile yapılır
ALTER TABLE public.kayip_ilani_esnaf_bildirimleri ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.kayip_ilani_esnaf_bildirimleri FROM anon, PUBLIC;
GRANT SELECT ON public.kayip_ilani_esnaf_bildirimleri TO anon, authenticated;

DROP POLICY IF EXISTS kayip_ilani_esnaf_okuma ON public.kayip_ilani_esnaf_bildirimleri;
CREATE POLICY kayip_ilani_esnaf_okuma
  ON public.kayip_ilani_esnaf_bildirimleri
  FOR SELECT
  TO anon, authenticated
  USING (TRUE);

-- PIN doğrulamalı kayıt RPC fonksiyonu
CREATE OR REPLACE FUNCTION public.esnaf_kayip_ilani_goruldu_bildir(
  p_ilan_id UUID,
  p_isletme_id UUID,
  p_pin TEXT,
  p_not TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_rec RECORD;
  v_yeni_deneme INTEGER;
  v_ilan_var BOOLEAN;
BEGIN
  IF p_ilan_id IS NULL OR p_isletme_id IS NULL OR p_pin IS NULL OR length(btrim(p_pin)) = 0 THEN
    RETURN jsonb_build_object(
      'ok', FALSE,
      'durum', 'gecersiz_girdi',
      'mesaj', 'İlan, işletme ve PIN zorunludur.'
    );
  END IF;

  SELECT
    id,
    ad,
    telefon,
    lat,
    lng,
    aktif,
    pin_hash,
    pin_hatali_deneme,
    kilit_bitis_zamani
  INTO v_rec
  FROM public.esnaf_isletmeler
  WHERE id = p_isletme_id
  FOR UPDATE;

  IF NOT FOUND OR v_rec.aktif IS DISTINCT FROM TRUE THEN
    RETURN jsonb_build_object(
      'ok', FALSE,
      'durum', 'bulunamadi',
      'mesaj', 'İşletme bulunamadı veya pasif.'
    );
  END IF;

  IF v_rec.pin_hash IS NULL OR length(v_rec.pin_hash) = 0 THEN
    RETURN jsonb_build_object(
      'ok', FALSE,
      'durum', 'pin_tanimsiz',
      'mesaj', 'Bu işletme için PIN tanımlanmamış.'
    );
  END IF;

  IF v_rec.kilit_bitis_zamani IS NOT NULL AND v_rec.kilit_bitis_zamani > NOW() THEN
    RETURN jsonb_build_object(
      'ok', FALSE,
      'durum', 'kilitli',
      'kilit_bitis_zamani', v_rec.kilit_bitis_zamani,
      'mesaj', 'Çok fazla hatalı deneme nedeniyle hesap geçici olarak kilitlendi.'
    );
  END IF;

  IF crypt(p_pin, v_rec.pin_hash) IS DISTINCT FROM v_rec.pin_hash THEN
    v_yeni_deneme := COALESCE(v_rec.pin_hatali_deneme, 0) + 1;
    IF v_yeni_deneme >= 5 THEN
      UPDATE public.esnaf_isletmeler
      SET pin_hatali_deneme = 0,
          kilit_bitis_zamani = NOW() + INTERVAL '15 minutes'
      WHERE id = p_isletme_id;
      RETURN jsonb_build_object(
        'ok', FALSE,
        'durum', 'kilitlendi',
        'mesaj', '5 ardışık hatalı deneme. Hesap 15 dakika süreyle kilitlendi.'
      );
    END IF;

    UPDATE public.esnaf_isletmeler
    SET pin_hatali_deneme = v_yeni_deneme
    WHERE id = p_isletme_id;
    RETURN jsonb_build_object(
      'ok', FALSE,
      'durum', 'hatali_pin',
      'mesaj', 'PIN doğrulanamadı.'
    );
  END IF;

  SELECT EXISTS(
    SELECT 1 FROM public.ihbarlar
    WHERE id = p_ilan_id
      AND durum = 'onaylandi'
      AND tur IN ('kayip_hayvan', 'kayip_esya')
  ) INTO v_ilan_var;

  IF NOT v_ilan_var THEN
    RETURN jsonb_build_object(
      'ok', FALSE,
      'durum', 'ilan_bulunamadi',
      'mesaj', 'Kayıp ilanı bulunamadı veya aktif değil.'
    );
  END IF;

  INSERT INTO public.kayip_ilani_esnaf_bildirimleri (
    ilan_id,
    isletme_id,
    isletme_adi,
    isletme_telefon,
    isletme_lat,
    isletme_lng,
    not_metni
  )
  VALUES (
    p_ilan_id,
    p_isletme_id,
    v_rec.ad,
    v_rec.telefon,
    v_rec.lat,
    v_rec.lng,
    NULLIF(btrim(COALESCE(p_not, '')), '')
  )
  ON CONFLICT (ilan_id, isletme_id) DO NOTHING;

  UPDATE public.esnaf_isletmeler
  SET pin_hatali_deneme = 0,
      kilit_bitis_zamani = NULL
  WHERE id = p_isletme_id;

  RETURN jsonb_build_object(
    'ok', TRUE,
    'durum', 'bildirildi',
    'mesaj', 'Bildiriminiz kaydedildi.'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.esnaf_kayip_ilani_goruldu_bildir(UUID, UUID, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.esnaf_kayip_ilani_goruldu_bildir(UUID, UUID, TEXT, TEXT) TO anon, authenticated;
