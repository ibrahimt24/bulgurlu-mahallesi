-- ============================================================================
-- ESNAF & HİZMET TALEPLERİ (Yeni İşletme Ekle / Bilgi Güncelleme)
-- RLS: Herkes `durum = 'bekliyor'` ile INSERT edebilir;
--      SELECT / UPDATE / DELETE yalnızca admin (`authenticated`).
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.esnaf_talepleri (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tur TEXT NOT NULL CHECK (tur IN ('ekleme', 'guncelleme')),
  mahalle TEXT NULL,
  isletme_tipi TEXT NULL CHECK (isletme_tipi IS NULL OR isletme_tipi IN ('isletme', 'bireysel')),
  isletme_adi TEXT NOT NULL,
  kategori_id UUID NULL,
  kategori_adi TEXT NULL,
  telefon TEXT NULL,
  whatsapp TEXT NULL,
  instagram TEXT NULL,
  adres TEXT NULL,
  calisma_saatleri TEXT NULL,
  aciklama TEXT NULL,
  iletisim TEXT NULL,
  durum TEXT NOT NULL DEFAULT 'bekliyor' CHECK (durum IN ('bekliyor', 'tamamlandi')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_esnaf_talepleri_durum_tarih
  ON public.esnaf_talepleri (durum, created_at DESC);

ALTER TABLE public.esnaf_talepleri ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.esnaf_talepleri FROM anon, PUBLIC;
GRANT INSERT ON public.esnaf_talepleri TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.esnaf_talepleri TO authenticated;

DROP POLICY IF EXISTS "esnaf_talepleri_public_insert" ON public.esnaf_talepleri;
CREATE POLICY "esnaf_talepleri_public_insert"
  ON public.esnaf_talepleri FOR INSERT
  TO anon, authenticated
  WITH CHECK (durum = 'bekliyor');

DROP POLICY IF EXISTS "esnaf_talepleri_admin_select" ON public.esnaf_talepleri;
CREATE POLICY "esnaf_talepleri_admin_select"
  ON public.esnaf_talepleri FOR SELECT
  TO authenticated
  USING (TRUE);

DROP POLICY IF EXISTS "esnaf_talepleri_admin_update" ON public.esnaf_talepleri;
CREATE POLICY "esnaf_talepleri_admin_update"
  ON public.esnaf_talepleri FOR UPDATE
  TO authenticated
  USING (TRUE)
  WITH CHECK (TRUE);

DROP POLICY IF EXISTS "esnaf_talepleri_admin_delete" ON public.esnaf_talepleri;
CREATE POLICY "esnaf_talepleri_admin_delete"
  ON public.esnaf_talepleri FOR DELETE
  TO authenticated
  USING (TRUE);
