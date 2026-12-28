-- ============================================================================
-- ÇOKLU YEREL ESNAF & PIN SİSTEMİ — HAYVAN DOSTU İŞLETME ROZETİ
-- Yalnızca admin tarafından güncellenebilir; esnaf_bilgi_guncelle RPC'sine EKLENMEZ.
-- ============================================================================

ALTER TABLE public.esnaf_isletmeler
  ADD COLUMN IF NOT EXISTS hayvan_dostu BOOLEAN NOT NULL DEFAULT FALSE;

GRANT SELECT (hayvan_dostu) ON public.esnaf_isletmeler TO anon, authenticated;
