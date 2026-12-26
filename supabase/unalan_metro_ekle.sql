-- Ünalan Mahallesi 4 Metro / İstasyon kaydını 'ulasim' kategorisiyle harita_noktalari tablosuna ekler.
-- Mevcut Bulgurlu verilerine ve diğer kategorilere dokunmaz.

-- 1. harita_noktalari kategori CHECK kısıtını mevcut tüm kategorileri koruyarak 'ulasim' ile güncelle
DO $$
DECLARE
  v_cname TEXT;
BEGIN
  SELECT conname INTO v_cname
  FROM pg_constraint
  WHERE conrelid = 'public.harita_noktalari'::regclass
    AND contype = 'c'
    AND pg_get_constraintdef(oid) ILIKE '%kategori%';
  IF v_cname IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.harita_noktalari DROP CONSTRAINT %I', v_cname);
  END IF;
END $$;

ALTER TABLE public.harita_noktalari
  ADD CONSTRAINT harita_noktalari_kategori_check
  CHECK (kategori IN (
    'muhtarlik',
    'saglik_ocagi',
    'metro_ulasim',
    'otobus_duragi',
    'taksi_duragi',
    'otopark',
    'market_pazar',
    'park_yesil_alan',
    'spor_hali_saha',
    'okul_egitim',
    'cami_ibadethane',
    'kultur_kutuphane',
    'ptt_kargo',
    'banka_atm',
    'polis_guvenlik',
    'geri_donusum',
    'giysi_tekstil_kumbarasi',
    'veteriner',
    'halk_ekmek',
    'afet_toplanma_alani',
    'noter',
    'itfaiye',
    'diger',
    'park_spor',
    'egitim_cami',
    'ulasim'
  ));

-- 2. Ünalan Mahallesi 4 Metro / İstasyon kaydı (mükerrer korumalı)
INSERT INTO public.harita_noktalari (ad, kategori, telefon, adres, enlem, boylam, aktif_mi, mahalle_id)
SELECT 'Ünalan', 'ulasim', NULL, NULL, 40.998094, 29.060026, TRUE, 'unalan'
WHERE NOT EXISTS (
  SELECT 1 FROM public.harita_noktalari
  WHERE mahalle_id = 'unalan' AND lower(ad) = lower('Ünalan')
    AND abs(enlem - 40.998094) < 0.0005 AND abs(boylam - 29.060026) < 0.0005
);

INSERT INTO public.harita_noktalari (ad, kategori, telefon, adres, enlem, boylam, aktif_mi, mahalle_id)
SELECT 'Göztepe', 'ulasim', NULL, NULL, 40.992863, 29.074431, TRUE, 'unalan'
WHERE NOT EXISTS (
  SELECT 1 FROM public.harita_noktalari
  WHERE mahalle_id = 'unalan' AND lower(ad) = lower('Göztepe')
    AND abs(enlem - 40.992863) < 0.0005 AND abs(boylam - 29.074431) < 0.0005
);

INSERT INTO public.harita_noktalari (ad, kategori, telefon, adres, enlem, boylam, aktif_mi, mahalle_id)
SELECT 'İETT Uzunçayır Metrobüs Peronları', 'ulasim', NULL, NULL, 40.997804, 29.057059, TRUE, 'unalan'
WHERE NOT EXISTS (
  SELECT 1 FROM public.harita_noktalari
  WHERE mahalle_id = 'unalan' AND lower(ad) = lower('İETT Uzunçayır Metrobüs Peronları')
    AND abs(enlem - 40.997804) < 0.0005 AND abs(boylam - 29.057059) < 0.0005
);
