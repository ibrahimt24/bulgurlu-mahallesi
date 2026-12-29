-- ============================================================================
-- ESNAF SİSTEMİ: İŞLETMEYE ÖZEL HARİTA PİN RENGİ
-- Boş bırakılırsa (NULL) kategorinin varsayılan rengi kullanılır.
-- ============================================================================

ALTER TABLE public.esnaf_isletmeler
  ADD COLUMN IF NOT EXISTS pin_rengi TEXT DEFAULT NULL;

GRANT SELECT (pin_rengi) ON public.esnaf_isletmeler TO anon, authenticated;
