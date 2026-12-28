-- ============================================================================
-- ESNAF SİSTEMİ: Takı / Bijuteri Kategorisi
-- Mevcut tablolara ve kayıtlara dokunmaz (idempotent).
-- ============================================================================

INSERT INTO public.esnaf_kategorileri (slug, ad, sira, aktif)
VALUES ('taki-bijuteri', 'Takı / Bijuteri', 50, TRUE)
ON CONFLICT (slug) DO NOTHING;
