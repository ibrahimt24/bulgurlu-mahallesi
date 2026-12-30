-- ============================================================================
-- ESNAF GİRİŞİ: `pin_tanimsiz` MESAJ SADELEŞTİRME
-- 5 hatalı deneme / 15 dk kilit, FOR UPDATE, SECURITY DEFINER ve tüm akış korunur.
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
    RETURN jsonb_build_object('ok', FALSE, 'durum', 'pin_tanimsiz', 'mesaj', 'Giriş doğrulanamadı.');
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
