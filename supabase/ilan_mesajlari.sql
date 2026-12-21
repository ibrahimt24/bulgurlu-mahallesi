-- İlanlara gelen "Sahiplendirme İletişimi", "Görüldü / Bilgi" ve "Düzeltme" mesajları
CREATE TABLE IF NOT EXISTS public.ilan_mesajlari (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ana_ihbar_id UUID NOT NULL REFERENCES public.ihbarlar(id) ON DELETE CASCADE,
  ilan_turu TEXT NOT NULL,
  mesaj_turu TEXT NOT NULL CHECK (mesaj_turu IN ('sahiplendirme_iletisimi', 'gordum_bilgi', 'duzeltme_bildirimi')),
  mesaj TEXT NOT NULL,
  gonderen_ad TEXT,
  gonderen_iletisim TEXT,
  fotograflar TEXT[] NOT NULL DEFAULT '{}',
  cihaz_id TEXT,
  okundu_mu BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ilan_mesajlari_ana_ihbar
  ON public.ilan_mesajlari (ana_ihbar_id, created_at DESC);

ALTER TABLE public.ilan_mesajlari ENABLE ROW LEVEL SECURITY;

GRANT INSERT ON public.ilan_mesajlari TO anon, authenticated;
GRANT ALL ON public.ilan_mesajlari TO authenticated;

DROP POLICY IF EXISTS "Herkes ilan mesaji gonderebilir" ON public.ilan_mesajlari;
CREATE POLICY "Herkes ilan mesaji gonderebilir"
  ON public.ilan_mesajlari FOR INSERT
  TO anon, authenticated
  WITH CHECK (okundu_mu = FALSE);

DROP POLICY IF EXISTS "Admin ilan mesajlarini yonetebilir" ON public.ilan_mesajlari;
CREATE POLICY "Admin ilan mesajlarini yonetebilir"
  ON public.ilan_mesajlari FOR ALL
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');
