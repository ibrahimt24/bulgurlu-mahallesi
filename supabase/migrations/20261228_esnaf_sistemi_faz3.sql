-- ============================================================================
-- ÇOKLU YEREL ESNAF & PIN SİSTEMİ — FAZ 3 MİGRATION
-- Ziyaretçi etkileşim takibi (esnaf_hareketler) için anon INSERT izni.
-- SELECT / UPDATE / DELETE anon rolüne KAPALIDIR.
-- ============================================================================

GRANT INSERT ON public.esnaf_hareketler TO anon;

DROP POLICY IF EXISTS "esnaf_hareketler_public_insert" ON public.esnaf_hareketler;
CREATE POLICY "esnaf_hareketler_public_insert"
  ON public.esnaf_hareketler
  FOR INSERT
  TO anon
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.esnaf_isletmeler e
      WHERE e.id = isletme_id
        AND e.aktif = TRUE
    )
  );
