-- BULGURLU MAHALLESİ GERİ BİLDİRİMLER (ŞİKAYET & ÖNERİ) TABLOSU & RLS POLİTİKALARI
-- Mevcut tablolara, RLS kurallarına, görünümlere ve RPC'lere dokunmaz.

CREATE TABLE IF NOT EXISTS public.geri_bildirimler (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tur TEXT NOT NULL CHECK (tur IN ('sikayet', 'oneri')),
  mesaj TEXT NOT NULL,
  gorsel_url TEXT,
  cihaz_id TEXT,
  okundu BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.geri_bildirimler ENABLE ROW LEVEL SECURITY;

GRANT INSERT ON public.geri_bildirimler TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON public.geri_bildirimler TO authenticated;

-- Anonim ve giriş yapmış kullanıcılar yalnızca mesaj uzunluğu 3-400 karakter arasında olmak şartıyla ekleme yapabilir
DROP POLICY IF EXISTS "Herkes geri bildirim gonderebilir" ON public.geri_bildirimler;
CREATE POLICY "Herkes geri bildirim gonderebilir"
  ON public.geri_bildirimler
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (char_length(mesaj) BETWEEN 3 AND 400);

-- Yalnızca yönetici e-postası okuyabilir, güncelleyebilir (okundu) ve silebilir
DROP POLICY IF EXISTS "Yonetici geri bildirimleri okuyabilir" ON public.geri_bildirimler;
CREATE POLICY "Yonetici geri bildirimleri okuyabilir"
  ON public.geri_bildirimler
  FOR SELECT
  TO authenticated
  USING ((auth.jwt() ->> 'email') = 'bulgurlumahallesi.uskudar@gmail.com');

DROP POLICY IF EXISTS "Yonetici geri bildirimleri guncelleyebilir" ON public.geri_bildirimler;
CREATE POLICY "Yonetici geri bildirimleri guncelleyebilir"
  ON public.geri_bildirimler
  FOR UPDATE
  TO authenticated
  USING ((auth.jwt() ->> 'email') = 'bulgurlumahallesi.uskudar@gmail.com')
  WITH CHECK ((auth.jwt() ->> 'email') = 'bulgurlumahallesi.uskudar@gmail.com');

DROP POLICY IF EXISTS "Yonetici geri bildirimleri silebilir" ON public.geri_bildirimler;
CREATE POLICY "Yonetici geri bildirimleri silebilir"
  ON public.geri_bildirimler
  FOR DELETE
  TO authenticated
  USING ((auth.jwt() ->> 'email') = 'bulgurlumahallesi.uskudar@gmail.com');

-- Görsel yüklemesi mevcut 'ihbar-gorselleri' bucket'ındaki 'geri-bildirimler/' klasörünü kullanır.
-- Bucket genel okuma/anonim yükleme politikaları mevcut değilse aşağıdaki kurallarla güvenceye alınır:
INSERT INTO storage.buckets (id, name, public)
VALUES ('ihbar-gorselleri', 'ihbar-gorselleri', TRUE)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Geri bildirim gorseli yukle" ON storage.objects;
CREATE POLICY "Geri bildirim gorseli yukle"
  ON storage.objects
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (bucket_id = 'ihbar-gorselleri' AND (storage.foldername(name))[1] = 'geri-bildirimler');

DROP POLICY IF EXISTS "Geri bildirim gorseli oku" ON storage.objects;
CREATE POLICY "Geri bildirim gorseli oku"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'ihbar-gorselleri' AND (storage.foldername(name))[1] = 'geri-bildirimler');
