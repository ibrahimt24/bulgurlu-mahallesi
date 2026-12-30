-- ============================================================================
-- ÜYELİK & MAHALLE DESTEKÇİSİ — FAZ 1 (VERİTABANI & RPC)
-- Mevcut kayıtlar varsayılan olarak paket = 'mahalle_destekcisi',
-- paket_bitis_tarihi = NULL kalır; hiçbir mevcut işletme etkilenmez.
-- ============================================================================

-- 1. esnaf_isletmeler yeni sütunlar
ALTER TABLE public.esnaf_isletmeler
  ADD COLUMN IF NOT EXISTS paket TEXT NOT NULL DEFAULT 'mahalle_destekcisi'
    CHECK (paket IN ('standart', 'mahalle_destekcisi')),
  ADD COLUMN IF NOT EXISTS paket_bitis_tarihi DATE NULL,
  ADD COLUMN IF NOT EXISTS kurucu_uye BOOLEAN NOT NULL DEFAULT FALSE;

GRANT SELECT (paket, paket_bitis_tarihi, kurucu_uye)
  ON public.esnaf_isletmeler TO anon, authenticated;

-- 2. Şeffaf aylık sokak hayvanları desteği özet tablosu
CREATE TABLE IF NOT EXISTS public.hayvan_destegi_ozet (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ay_etiket TEXT NOT NULL,
  destekci_sayisi INTEGER NOT NULL DEFAULT 0,
  ayrilan_tutar NUMERIC(10, 2) NOT NULL DEFAULT 0,
  aciklama TEXT,
  kanit_gorsel_url TEXT,
  yayinda BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.hayvan_destegi_ozet ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.hayvan_destegi_ozet FROM anon, PUBLIC;
GRANT SELECT ON public.hayvan_destegi_ozet TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hayvan_destegi_ozet TO authenticated;

DROP POLICY IF EXISTS "hayvan_destegi_ozet_public_select" ON public.hayvan_destegi_ozet;
CREATE POLICY "hayvan_destegi_ozet_public_select"
  ON public.hayvan_destegi_ozet FOR SELECT
  TO anon
  USING (yayinda = TRUE);

DROP POLICY IF EXISTS "hayvan_destegi_ozet_admin_all" ON public.hayvan_destegi_ozet;
CREATE POLICY "hayvan_destegi_ozet_admin_all"
  ON public.hayvan_destegi_ozet FOR ALL
  TO authenticated
  USING (TRUE)
  WITH CHECK (TRUE);

-- 3. esnaf_pin_giris RPC (lockout + mesaj sadeleştirme + paket kontrolü)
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

  SELECT
    id,
    aktif,
    pin_hash,
    pin_hatali_deneme,
    kilit_bitis_zamani,
    paket,
    paket_bitis_tarihi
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

    -- Paket ve süre kontrolü (doğru PIN sonrasında kontrol edilerek bilgi sızıntısı önlenir)
    IF v_rec.paket IS DISTINCT FROM 'mahalle_destekcisi'
       OR (v_rec.paket_bitis_tarihi IS NOT NULL AND v_rec.paket_bitis_tarihi < CURRENT_DATE) THEN
      RETURN jsonb_build_object(
        'ok', FALSE,
        'durum', 'paket_kapali',
        'mesaj', 'Bu panel Mahalle Destekçisi paketinde açıktır.'
      );
    END IF;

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

-- 4. esnaf_bilgi_guncelle RPC (lockout + paket/süre kontrolü + maks. 10 görsel)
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
    menu_gorselleri,
    paket,
    paket_bitis_tarihi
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
      'mesaj', 'Giriş doğrulanamadı.'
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

  -- Paket ve süre kontrolü (sadece Mahalle Destekçisi ve süresi geçmemiş kayıtlar güncelleyebilir)
  IF v_rec.paket IS DISTINCT FROM 'mahalle_destekcisi'
     OR (v_rec.paket_bitis_tarihi IS NOT NULL AND v_rec.paket_bitis_tarihi < CURRENT_DATE) THEN
    UPDATE public.esnaf_isletmeler
    SET pin_hatali_deneme = 0,
        kilit_bitis_zamani = NULL
    WHERE id = p_isletme_id;

    RETURN jsonb_build_object(
      'ok', FALSE,
      'durum', 'paket_kapali',
      'mesaj', 'Bu panel Mahalle Destekçisi paketinde açıktır.'
    );
  END IF;

  v_temiz_menu := CASE
    WHEN p_menu_gorselleri IS NOT NULL AND jsonb_typeof(p_menu_gorselleri) = 'array'
      THEN p_menu_gorselleri
    ELSE '[]'::jsonb
  END;

  IF jsonb_array_length(v_temiz_menu) > 10 THEN
    RETURN jsonb_build_object(
      'ok', FALSE,
      'durum', 'gorsel_siniri',
      'mesaj', 'En fazla 10 galeri görseli eklenebilir.'
    );
  END IF;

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
