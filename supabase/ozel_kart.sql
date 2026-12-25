-- Ana sayfa için tek satırlık opsiyonel Özel Kart / Duyuru Görseli tablosu
CREATE TABLE IF NOT EXISTS public.ozel_kart (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  aktif BOOLEAN NOT NULL DEFAULT FALSE,
  baslik TEXT,
  gorsel_url TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.ozel_kart (id, aktif)
VALUES (1, FALSE)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.ozel_kart ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.ozel_kart TO anon, authenticated;
GRANT ALL ON public.ozel_kart TO authenticated;

DROP POLICY IF EXISTS "Herkes ozel karti okuyabilir" ON public.ozel_kart;
CREATE POLICY "Herkes ozel karti okuyabilir"
  ON public.ozel_kart FOR SELECT
  TO anon, authenticated
  USING (TRUE);

DROP POLICY IF EXISTS "Admin ozel karti yonetebilir" ON public.ozel_kart;
CREATE POLICY "Admin ozel karti yonetebilir"
  ON public.ozel_kart FOR ALL
  TO authenticated
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');
