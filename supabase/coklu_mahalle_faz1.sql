-- =========================================================================
-- FAZ 1: ÇOKLU MAHALLE (MULTI-TENANT) MIGRATION TASLAĞI (BULGURLU + ÜNALAN)
-- =========================================================================
-- ÖNEMLİ:
-- 1. Bu dosya bir taslaktır; kullanıcı onayı olmadan canlıda ÇALIŞTIRILMAMALIDIR.
-- 2. Tüm mahalle_id sütunları NOT NULL DEFAULT 'bulgurlu' ile eklenir;
--    mevcut Bulgurlu verileri ve canlı ekran akışı bozulmaz.
-- 3. Çalıştırmadan önce Supabase SQL Editor'de mevcut `public.onayli_ihbarlar`
--    view tanımında canlıda eklenmiş ekstra sütunlar varsa (ör. gorsel_urls,
--    whatsapp_tel, instagram_kullanici, bitis_zamani, is_admin) aşağıdaki
--    CREATE OR REPLACE VIEW bloğuna dahil edildiğini doğrulayın.
-- =========================================================================

-- -------------------------------------------------------------------------
-- 1. MAHALLE BAZLI + ORTAK ('ortak') DESTEKLEYEN TABLOLAR
-- -------------------------------------------------------------------------

ALTER TABLE public.duyurular
  ADD COLUMN IF NOT EXISTS mahalle_id TEXT NOT NULL DEFAULT 'bulgurlu';
ALTER TABLE public.duyurular
  DROP CONSTRAINT IF EXISTS duyurular_mahalle_id_check;
ALTER TABLE public.duyurular
  ADD CONSTRAINT duyurular_mahalle_id_check
  CHECK (mahalle_id IN ('bulgurlu', 'unalan', 'ortak'));
CREATE INDEX IF NOT EXISTS idx_duyurular_mahalle_id
  ON public.duyurular (mahalle_id);

ALTER TABLE public.neighborhood_news
  ADD COLUMN IF NOT EXISTS mahalle_id TEXT NOT NULL DEFAULT 'bulgurlu';
ALTER TABLE public.neighborhood_news
  DROP CONSTRAINT IF EXISTS neighborhood_news_mahalle_id_check;
ALTER TABLE public.neighborhood_news
  ADD CONSTRAINT neighborhood_news_mahalle_id_check
  CHECK (mahalle_id IN ('bulgurlu', 'unalan', 'ortak'));
CREATE INDEX IF NOT EXISTS idx_neighborhood_news_mahalle_id
  ON public.neighborhood_news (mahalle_id);

-- Not: nobetci_eczaneler içindeki mevcut `mahalle` sütunu eczanenin bulunduğu
-- semt/mahalle bilgisini tutmaya devam eder; `mahalle_id` varsayılan 'ortak' olabilir.
ALTER TABLE public.nobetci_eczaneler
  ADD COLUMN IF NOT EXISTS mahalle_id TEXT NOT NULL DEFAULT 'bulgurlu';
ALTER TABLE public.nobetci_eczaneler
  DROP CONSTRAINT IF EXISTS nobetci_eczaneler_mahalle_id_check;
ALTER TABLE public.nobetci_eczaneler
  ADD CONSTRAINT nobetci_eczaneler_mahalle_id_check
  CHECK (mahalle_id IN ('bulgurlu', 'unalan', 'ortak'));
CREATE INDEX IF NOT EXISTS idx_nobetci_eczaneler_mahalle_id
  ON public.nobetci_eczaneler (mahalle_id);

ALTER TABLE public.important_places
  ADD COLUMN IF NOT EXISTS mahalle_id TEXT NOT NULL DEFAULT 'bulgurlu';
ALTER TABLE public.important_places
  DROP CONSTRAINT IF EXISTS important_places_mahalle_id_check;
ALTER TABLE public.important_places
  ADD CONSTRAINT important_places_mahalle_id_check
  CHECK (mahalle_id IN ('bulgurlu', 'unalan', 'ortak'));
CREATE INDEX IF NOT EXISTS idx_important_places_mahalle_id
  ON public.important_places (mahalle_id);

ALTER TABLE public.app_updates
  ADD COLUMN IF NOT EXISTS mahalle_id TEXT NOT NULL DEFAULT 'bulgurlu';
ALTER TABLE public.app_updates
  DROP CONSTRAINT IF EXISTS app_updates_mahalle_id_check;
ALTER TABLE public.app_updates
  ADD CONSTRAINT app_updates_mahalle_id_check
  CHECK (mahalle_id IN ('bulgurlu', 'unalan', 'ortak'));
CREATE INDEX IF NOT EXISTS idx_app_updates_mahalle_id
  ON public.app_updates (mahalle_id);

ALTER TABLE public.sponsor_tanitimlar
  ADD COLUMN IF NOT EXISTS mahalle_id TEXT NOT NULL DEFAULT 'bulgurlu';
ALTER TABLE public.sponsor_tanitimlar
  DROP CONSTRAINT IF EXISTS sponsor_tanitimlar_mahalle_id_check;
ALTER TABLE public.sponsor_tanitimlar
  ADD CONSTRAINT sponsor_tanitimlar_mahalle_id_check
  CHECK (mahalle_id IN ('bulgurlu', 'unalan', 'ortak'));
CREATE INDEX IF NOT EXISTS idx_sponsor_tanitimlar_mahalle_id
  ON public.sponsor_tanitimlar (mahalle_id);

-- -------------------------------------------------------------------------
-- 2. YALNIZCA TEKİL MAHALLEYE AİT TABLOLAR ('bulgurlu', 'unalan')
-- -------------------------------------------------------------------------

ALTER TABLE public.ihbarlar
  ADD COLUMN IF NOT EXISTS mahalle_id TEXT NOT NULL DEFAULT 'bulgurlu';
ALTER TABLE public.ihbarlar
  DROP CONSTRAINT IF EXISTS ihbarlar_mahalle_id_check;
ALTER TABLE public.ihbarlar
  ADD CONSTRAINT ihbarlar_mahalle_id_check
  CHECK (mahalle_id IN ('bulgurlu', 'unalan'));
CREATE INDEX IF NOT EXISTS idx_ihbarlar_mahalle_id
  ON public.ihbarlar (mahalle_id);

ALTER TABLE public.esnaf_rehberi
  ADD COLUMN IF NOT EXISTS mahalle_id TEXT NOT NULL DEFAULT 'bulgurlu';
ALTER TABLE public.esnaf_rehberi
  DROP CONSTRAINT IF EXISTS esnaf_rehberi_mahalle_id_check;
ALTER TABLE public.esnaf_rehberi
  ADD CONSTRAINT esnaf_rehberi_mahalle_id_check
  CHECK (mahalle_id IN ('bulgurlu', 'unalan'));
CREATE INDEX IF NOT EXISTS idx_esnaf_rehberi_mahalle_id
  ON public.esnaf_rehberi (mahalle_id);

ALTER TABLE public.harita_noktalari
  ADD COLUMN IF NOT EXISTS mahalle_id TEXT NOT NULL DEFAULT 'bulgurlu';
ALTER TABLE public.harita_noktalari
  DROP CONSTRAINT IF EXISTS harita_noktalari_mahalle_id_check;
ALTER TABLE public.harita_noktalari
  ADD CONSTRAINT harita_noktalari_mahalle_id_check
  CHECK (mahalle_id IN ('bulgurlu', 'unalan'));
CREATE INDEX IF NOT EXISTS idx_harita_noktalari_mahalle_id
  ON public.harita_noktalari (mahalle_id);

ALTER TABLE public.mahalle_hikayeleri
  ADD COLUMN IF NOT EXISTS mahalle_id TEXT NOT NULL DEFAULT 'bulgurlu';
ALTER TABLE public.mahalle_hikayeleri
  DROP CONSTRAINT IF EXISTS mahalle_hikayeleri_mahalle_id_check;
ALTER TABLE public.mahalle_hikayeleri
  ADD CONSTRAINT mahalle_hikayeleri_mahalle_id_check
  CHECK (mahalle_id IN ('bulgurlu', 'unalan'));
CREATE INDEX IF NOT EXISTS idx_mahalle_hikayeleri_mahalle_id
  ON public.mahalle_hikayeleri (mahalle_id);

ALTER TABLE public.harita_hikayeleri
  ADD COLUMN IF NOT EXISTS mahalle_id TEXT NOT NULL DEFAULT 'bulgurlu';
ALTER TABLE public.harita_hikayeleri
  DROP CONSTRAINT IF EXISTS harita_hikayeleri_mahalle_id_check;
ALTER TABLE public.harita_hikayeleri
  ADD CONSTRAINT harita_hikayeleri_mahalle_id_check
  CHECK (mahalle_id IN ('bulgurlu', 'unalan'));
CREATE INDEX IF NOT EXISTS idx_harita_hikayeleri_mahalle_id
  ON public.harita_hikayeleri (mahalle_id);

ALTER TABLE public.geri_bildirimler
  ADD COLUMN IF NOT EXISTS mahalle_id TEXT NOT NULL DEFAULT 'bulgurlu';
ALTER TABLE public.geri_bildirimler
  DROP CONSTRAINT IF EXISTS geri_bildirimler_mahalle_id_check;
ALTER TABLE public.geri_bildirimler
  ADD CONSTRAINT geri_bildirimler_mahalle_id_check
  CHECK (mahalle_id IN ('bulgurlu', 'unalan'));
CREATE INDEX IF NOT EXISTS idx_geri_bildirimler_mahalle_id
  ON public.geri_bildirimler (mahalle_id);

ALTER TABLE public.ilan_mesajlari
  ADD COLUMN IF NOT EXISTS mahalle_id TEXT NOT NULL DEFAULT 'bulgurlu';
ALTER TABLE public.ilan_mesajlari
  DROP CONSTRAINT IF EXISTS ilan_mesajlari_mahalle_id_check;
ALTER TABLE public.ilan_mesajlari
  ADD CONSTRAINT ilan_mesajlari_mahalle_id_check
  CHECK (mahalle_id IN ('bulgurlu', 'unalan'));
CREATE INDEX IF NOT EXISTS idx_ilan_mesajlari_mahalle_id
  ON public.ilan_mesajlari (mahalle_id);

-- -------------------------------------------------------------------------
-- 3. TEK SATIRLIK `ozel_kart` TABLOSUNU ÇOKLU MAHALLEYE UYARLA
-- -------------------------------------------------------------------------
-- Mevcut `id = 1` satırı 'bulgurlu' olarak korunur (mevcut .eq('id', 1)
-- sorguları Faz 2/3 tamamlanana kadar kesintisiz çalışmaya devam eder).

ALTER TABLE public.ozel_kart
  ADD COLUMN IF NOT EXISTS mahalle_id TEXT NOT NULL DEFAULT 'bulgurlu';

DO $$
DECLARE
  v_cname TEXT;
BEGIN
  SELECT conname INTO v_cname
  FROM pg_constraint
  WHERE conrelid = 'public.ozel_kart'::regclass
    AND contype = 'c'
    AND pg_get_constraintdef(oid) ILIKE '%id = 1%';
  IF v_cname IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.ozel_kart DROP CONSTRAINT %I', v_cname);
  END IF;
END $$;

ALTER TABLE public.ozel_kart
  DROP CONSTRAINT IF EXISTS ozel_kart_mahalle_id_check;
ALTER TABLE public.ozel_kart
  ADD CONSTRAINT ozel_kart_mahalle_id_check
  CHECK (mahalle_id IN ('bulgurlu', 'unalan'));

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conrelid = 'public.ozel_kart'::regclass
      AND conname = 'ozel_kart_mahalle_id_key'
  ) THEN
    ALTER TABLE public.ozel_kart
      ADD CONSTRAINT ozel_kart_mahalle_id_key UNIQUE (mahalle_id);
  END IF;
END $$;

INSERT INTO public.ozel_kart (id, mahalle_id, aktif)
VALUES (1, 'bulgurlu', FALSE), (2, 'unalan', FALSE)
ON CONFLICT (mahalle_id) DO NOTHING;

-- -------------------------------------------------------------------------
-- 4. `public.onayli_ihbarlar` GÖRÜNÜMÜ (VIEW)
-- -------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.onayli_ihbarlar AS
SELECT id,
    sokak_adi,
    aciklama,
    CASE
        WHEN gorsel_url IS NULL OR gorsel_url = ''::text THEN NULL::text
        WHEN (tur = ANY (ARRAY['kaza'::text, 'trafik'::text])) AND gorsel_durumu <> 'onaylandi'::text THEN NULL::text
        ELSE gorsel_url
    END AS gorsel_url,
    created_at,
    tur,
    CASE
        WHEN telefon_paylas THEN gonderen_iletisim
        ELSE NULL::text
    END AS paylasilan_iletisim,
    cozuldu,
    enlem,
    boylam,
    ana_ihbar_id,
    bitis_zamani,
    gorsel_durumu,
    gonderen_ad,
    is_admin,
    CASE
        WHEN (tur = ANY (ARRAY['kaza'::text, 'trafik'::text])) AND gorsel_durumu <> 'onaylandi'::text THEN '{}'::text[]
        ELSE gorsel_urls
    END AS gorsel_urls,
    whatsapp_tel,
    instagram_kullanici,
    harita_ikon,
    mahalle_id
FROM public.ihbarlar
WHERE durum = 'onaylandi'::text
  AND (bitis_zamani IS NULL OR bitis_zamani > now());

GRANT SELECT ON public.onayli_ihbarlar TO anon, authenticated;

-- PostgREST şema önbelleğini yenile
NOTIFY pgrst, 'reload schema';
