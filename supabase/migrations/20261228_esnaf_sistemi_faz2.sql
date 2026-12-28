-- ============================================================================
-- ÇOKLU YEREL ESNAF & PIN SİSTEMİ — FAZ 2 MİGRATION
-- Mevcut Faz 1 dosyasına ve eski tablolara dokunmaz.
-- ============================================================================

-- STORAGE NOTU:
-- Menü/ürün görselleri için yeni bucket açılmasına gerek yoktur (AGENTS.md kuralı).
-- Mevcut `sponsor-gorselleri` bucket'ı altında `esnaf-menu/{isletme_id}/...` yolu
-- kullanılabilir. Esnaf panelinden yükleme yapılabilmesi için gerekirse aşağıdaki
-- Storage RLS politikasını (dosya boyutu/klasör prefix kısıtıyla) ayrıca onaylayıp
-- uygulayabilirsiniz:
--
--   CREATE POLICY "esnaf_menu_upload" ON storage.objects
--     FOR INSERT TO anon
--     WITH CHECK (bucket_id = 'sponsor-gorselleri' AND name LIKE 'esnaf-menu/%');

-- ============================================================================
-- ESNAF BİLGİ GÜNCELLEME RPC (SECURITY DEFINER)
-- Her çağrıda PIN'i crypt() ile yeniden doğrular; yalnızca izin verilen
-- alanları günceller (ad, bolge_id, kategori_id, lat, lng, aktif, pin_hash KAPALI).
-- ============================================================================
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
  p_menu_gorselleri JSONB DEFAULT '[]'::jsonb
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

  UPDATE public.esnaf_isletmeler
  SET
    calisma_saatleri = NULLIF(btrim(COALESCE(p_calisma_saatleri, '')), ''),
    aciklama = NULLIF(btrim(COALESCE(p_aciklama, '')), ''),
    telefon = NULLIF(btrim(COALESCE(p_telefon, '')), ''),
    whatsapp = NULLIF(btrim(COALESCE(p_whatsapp, '')), ''),
    gel_al_aktif = COALESCE(p_gel_al_aktif, FALSE),
    paket_aktif = COALESCE(p_paket_aktif, FALSE),
    min_paket_tutari = CASE
      WHEN COALESCE(p_paket_aktif, FALSE) THEN p_min_paket_tutari
      ELSE NULL
    END,
    kapida_nakit = COALESCE(p_kapida_nakit, FALSE),
    kapida_kart = COALESCE(p_kapida_kart, FALSE),
    yemek_karti = COALESCE(p_yemek_karti, FALSE),
    menu_gorselleri = v_temiz_menu,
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
  UUID, TEXT, TEXT, TEXT, TEXT, TEXT, BOOLEAN, BOOLEAN, NUMERIC, BOOLEAN, BOOLEAN, BOOLEAN, JSONB
) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.esnaf_bilgi_guncelle(
  UUID, TEXT, TEXT, TEXT, TEXT, TEXT, BOOLEAN, BOOLEAN, NUMERIC, BOOLEAN, BOOLEAN, BOOLEAN, JSONB
) TO anon, authenticated;
