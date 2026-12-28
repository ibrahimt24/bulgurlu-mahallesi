-- ============================================================================
-- ÇOKLU YEREL ESNAF & PIN SİSTEMİ — BAĞIMSIZ `esnaf-gorselleri` STORAGE BUCKET
-- Eski `sponsor-gorselleri` bucket'ına ve sponsor görsellerine dokunmaz.
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'esnaf-gorselleri',
  'esnaf-gorselleri',
  TRUE,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

-- Varsa eski `sponsor-gorselleri` üzerindeki esnaf_menu_* politikalarını temizle
DROP POLICY IF EXISTS "esnaf_menu_upload" ON storage.objects;
DROP POLICY IF EXISTS "esnaf_menu_select" ON storage.objects;
DROP POLICY IF EXISTS "esnaf_menu_delete" ON storage.objects;

-- Yeni `esnaf-gorselleri` politikaları (anon + authenticated: SELECT, INSERT, DELETE)
DROP POLICY IF EXISTS "esnaf_gorselleri_public_select" ON storage.objects;
CREATE POLICY "esnaf_gorselleri_public_select"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'esnaf-gorselleri');

DROP POLICY IF EXISTS "esnaf_gorselleri_public_insert" ON storage.objects;
CREATE POLICY "esnaf_gorselleri_public_insert"
  ON storage.objects
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (bucket_id = 'esnaf-gorselleri');

DROP POLICY IF EXISTS "esnaf_gorselleri_public_delete" ON storage.objects;
CREATE POLICY "esnaf_gorselleri_public_delete"
  ON storage.objects
  FOR DELETE
  TO anon, authenticated
  USING (bucket_id = 'esnaf-gorselleri');
