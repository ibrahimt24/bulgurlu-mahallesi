-- ============================================================================
-- ESNAF SİSTEMİ: İŞLETME TİPİ ('isletme' | 'bireysel')
-- Evden / bireysel hizmet verenler için kartta 'Bireysel' rozeti gösterilir.
-- ============================================================================

ALTER TABLE public.esnaf_isletmeler
  ADD COLUMN IF NOT EXISTS isletme_tipi TEXT NOT NULL DEFAULT 'isletme'
  CHECK (isletme_tipi IN ('isletme', 'bireysel'));

GRANT SELECT (isletme_tipi) ON public.esnaf_isletmeler TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.esnaf_bilgi_guncelle(
  p_isletme_id UUID,
  p_pin TEXT,
  p_calisma_saatleri TEXT DEFAULT NULL,
  p_aciklama TEXT DEFAULT NULL,
  p_telefon TEXT DEFAULT NULL,
  p_whatsapp TEXT DEFAULT NULL,
  p_gel_al_aktif BOOLEAN DEFAULT FALSE,
  p_paket_aktif BOOLEAN DEFAULT FALSE,
  p_min_paket_tutari NUMERIC DEFAULT NULL,
  p_kapida_nakit BOOLEAN DEFAULT FALSE,
  p_kapida_kart BOOLEAN DEFAULT FALSE,
  p_yemek_karti BOOLEAN DEFAULT FALSE,
  p_menu_gorselleri JSONB DEFAULT '[]'::jsonb,
  p_vitrin_gorseli_url TEXT DEFAULT NULL,
  p_instagram TEXT DEFAULT NULL,
  p_vitrin_odak TEXT DEFAULT '50% 50%',
  p_web_sitesi TEXT DEFAULT NULL,
  p_nakit BOOLEAN DEFAULT NULL,
  p_kredi_karti BOOLEAN DEFAULT NULL,
  p_banka_karti BOOLEAN DEFAULT NULL,
  p_gecici_paket_servis_kapali_bitis TIMESTAMPTZ DEFAULT NULL,
  p_gecici_sadece_nakit_bitis TIMESTAMPTZ DEFAULT NULL,
  p_ek_aciklama TEXT DEFAULT NULL,
  p_isletme_tipi TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_rec RECORD;
  v_yeni_deneme INTEGER;
  v_temiz_menu JSONB;
  v_menu_degisti BOOLEAN;
  v_temiz_odak TEXT;
  v_temiz_tip TEXT;
BEGIN
  IF p_isletme_id IS NULL OR p_pin IS NULL OR length(btrim(p_pin)) = 0 THEN
    RETURN jsonb_build_object(
      'ok', FALSE,
      'durum', 'gecersiz_girdi',
      'mesaj', 'İşletme ve PIN zorunludur.'
    );
  END IF;

  SELECT
    id,
    aktif,
    pin_hash,
    pin_hatali_deneme,
    kilit_bitis_zamani,
    menu_gorselleri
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
      'mesaj', 'PIN doğrulanamadı.'
    );
  END IF;

  v_temiz_menu := CASE
    WHEN p_menu_gorselleri IS NOT NULL AND jsonb_typeof(p_menu_gorselleri) = 'array'
      THEN p_menu_gorselleri
    ELSE '[]'::jsonb
  END;

  v_menu_degisti := v_temiz_menu IS DISTINCT FROM COALESCE(v_rec.menu_gorselleri, '[]'::jsonb);

  v_temiz_odak := CASE
    WHEN p_vitrin_odak IS NOT NULL AND btrim(p_vitrin_odak) ~ '^\d{1,3}%\s+\d{1,3}%$'
      THEN btrim(p_vitrin_odak)
    ELSE '50% 50%'
  END;

  v_temiz_tip := CASE
    WHEN p_isletme_tipi IN ('isletme', 'bireysel') THEN p_isletme_tipi
    ELSE NULL
  END;

  UPDATE public.esnaf_isletmeler
  SET
    calisma_saatleri = NULLIF(btrim(COALESCE(p_calisma_saatleri, '')), ''),
    aciklama = NULLIF(btrim(COALESCE(p_aciklama, '')), ''),
    ek_aciklama = NULLIF(btrim(COALESCE(p_ek_aciklama, '')), ''),
    telefon = NULLIF(btrim(COALESCE(p_telefon, '')), ''),
    whatsapp = NULLIF(btrim(COALESCE(p_whatsapp, '')), ''),
    instagram = NULLIF(btrim(COALESCE(p_instagram, '')), ''),
    web_sitesi = NULLIF(btrim(COALESCE(p_web_sitesi, '')), ''),
    gel_al_aktif = COALESCE(p_gel_al_aktif, FALSE),
    paket_aktif = COALESCE(p_paket_aktif, FALSE),
    min_paket_tutari = CASE
      WHEN COALESCE(p_paket_aktif, FALSE) THEN p_min_paket_tutari
      ELSE NULL
    END,
    kapida_nakit = COALESCE(p_kapida_nakit, FALSE),
    kapida_kart = COALESCE(p_kapida_kart, FALSE),
    yemek_karti = COALESCE(p_yemek_karti, FALSE),
    nakit = COALESCE(p_nakit, nakit),
    kredi_karti = COALESCE(p_kredi_karti, kredi_karti),
    banka_karti = COALESCE(p_banka_karti, banka_karti),
    gecici_paket_servis_kapali_bitis = p_gecici_paket_servis_kapali_bitis,
    gecici_sadece_nakit_bitis = p_gecici_sadece_nakit_bitis,
    isletme_tipi = COALESCE(v_temiz_tip, isletme_tipi),
    menu_gorselleri = v_temiz_menu,
    vitrin_gorseli_url = NULLIF(btrim(COALESCE(p_vitrin_gorseli_url, '')), ''),
    vitrin_odak = v_temiz_odak,
    menu_guncelleme_tarihi = CASE
      WHEN v_menu_degisti THEN NOW()
      ELSE menu_guncelleme_tarihi
    END,
    pin_hatali_deneme = 0,
    kilit_bitis_zamani = NULL
  WHERE id = p_isletme_id;

  RETURN jsonb_build_object(
    'ok', TRUE,
    'durum', 'guncellendi',
    'mesaj', 'İşletme bilgileriniz başarıyla güncellendi.'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.esnaf_bilgi_guncelle(
  UUID, TEXT, TEXT, TEXT, TEXT, TEXT, BOOLEAN, BOOLEAN, NUMERIC, BOOLEAN, BOOLEAN, BOOLEAN, JSONB, TEXT, TEXT, TEXT, TEXT, BOOLEAN, BOOLEAN, BOOLEAN, TIMESTAMPTZ, TIMESTAMPTZ, TEXT, TEXT
) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.esnaf_bilgi_guncelle(
  UUID, TEXT, TEXT, TEXT, TEXT, TEXT, BOOLEAN, BOOLEAN, NUMERIC, BOOLEAN, BOOLEAN, BOOLEAN, JSONB, TEXT, TEXT, TEXT, TEXT, BOOLEAN, BOOLEAN, BOOLEAN, TIMESTAMPTZ, TIMESTAMPTZ, TEXT, TEXT
) TO anon, authenticated;
