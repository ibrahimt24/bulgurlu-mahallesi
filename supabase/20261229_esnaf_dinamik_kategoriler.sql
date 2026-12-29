-- ============================================================================
-- ESNAF SİSTEMİ: SQL'SİZ DİNAMİK KATEGORİ YÖNETİMİ
-- `anon` yalnızca aktif kategorileri okuyabilir; admin (`authenticated`) ekleyip düzenler.
-- ============================================================================

ALTER TABLE public.esnaf_kategorileri
  ADD COLUMN IF NOT EXISTS ikon TEXT DEFAULT 'Store',
  ADD COLUMN IF NOT EXISTS renk TEXT DEFAULT '#0F766E',
  ADD COLUMN IF NOT EXISTS gel_al_destegi BOOLEAN DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS paket_servis_destegi BOOLEAN DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS nakit_destegi BOOLEAN DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS kredi_karti_destegi BOOLEAN DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS banka_karti_destegi BOOLEAN DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS yemek_karti_destegi BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS aktif BOOLEAN DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS sira INT DEFAULT 100;

-- Mevcut kategorilerin ikon, renk ve hizmet/ödeme ayarlarını doldur
UPDATE public.esnaf_kategorileri
SET ikon = 'Utensils', renk = '#EA580C', gel_al_destegi = TRUE, paket_servis_destegi = TRUE,
    nakit_destegi = TRUE, kredi_karti_destegi = TRUE, banka_karti_destegi = TRUE, yemek_karti_destegi = TRUE
WHERE slug = 'restoran';

UPDATE public.esnaf_kategorileri
SET ikon = 'Coffee', renk = '#6F4E37', gel_al_destegi = TRUE, paket_servis_destegi = TRUE,
    nakit_destegi = TRUE, kredi_karti_destegi = TRUE, banka_karti_destegi = TRUE, yemek_karti_destegi = TRUE
WHERE slug = 'kafe';

UPDATE public.esnaf_kategorileri
SET ikon = 'ShoppingBag', renk = '#1B4332', gel_al_destegi = TRUE, paket_servis_destegi = TRUE,
    nakit_destegi = TRUE, kredi_karti_destegi = TRUE, banka_karti_destegi = TRUE, yemek_karti_destegi = TRUE
WHERE slug = 'market';

UPDATE public.esnaf_kategorileri
SET ikon = 'PawPrint', renk = '#0F766E', gel_al_destegi = TRUE, paket_servis_destegi = TRUE,
    nakit_destegi = TRUE, kredi_karti_destegi = TRUE, banka_karti_destegi = TRUE, yemek_karti_destegi = FALSE
WHERE slug IN ('pet_shop', 'pet-shop');

UPDATE public.esnaf_kategorileri
SET ikon = 'Sparkles', renk = '#6B4E9B', gel_al_destegi = TRUE, paket_servis_destegi = FALSE,
    nakit_destegi = TRUE, kredi_karti_destegi = TRUE, banka_karti_destegi = TRUE, yemek_karti_destegi = FALSE
WHERE slug IN ('taki-bijuteri', 'taki_bijuteri');

UPDATE public.esnaf_kategorileri
SET ikon = 'Car', renk = '#0369A1', gel_al_destegi = FALSE, paket_servis_destegi = FALSE,
    nakit_destegi = TRUE, kredi_karti_destegi = TRUE, banka_karti_destegi = TRUE, yemek_karti_destegi = FALSE
WHERE slug IN ('surucu-kursu', 'surucu_kursu');

UPDATE public.esnaf_kategorileri
SET ikon = 'Camera', renk = '#334155', gel_al_destegi = TRUE, paket_servis_destegi = FALSE,
    nakit_destegi = TRUE, kredi_karti_destegi = TRUE, banka_karti_destegi = TRUE, yemek_karti_destegi = FALSE
WHERE slug = 'fotografci';

-- RLS ve izinler (anon yalnızca SELECT; admin INSERT/UPDATE/DELETE)
ALTER TABLE public.esnaf_kategorileri ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.esnaf_kategorileri FROM anon, PUBLIC;
GRANT SELECT ON public.esnaf_kategorileri TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.esnaf_kategorileri TO authenticated;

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
