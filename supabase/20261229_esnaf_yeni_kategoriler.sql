-- ============================================================================
-- ESNAF SİSTEMİ: Sürücü Kursu & Fotoğrafçı Kategorileri (Idempotent)
-- ============================================================================

INSERT INTO public.esnaf_kategorileri (slug, ad, sira, aktif)
VALUES
  ('surucu-kursu', 'Sürücü Kursu', 60, TRUE),
  ('fotografci', 'Fotoğrafçı', 70, TRUE)
ON CONFLICT (slug) DO NOTHING;
