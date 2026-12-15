-- 6. HARİTA NOKTALARI TABLOSU (MASTER_SPEC.md'deki mevcut tablolara dokunmaz; Supabase SQL Editor'da çalıştırın)
CREATE TABLE IF NOT EXISTS public.harita_noktalari (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ad TEXT NOT NULL,
  kategori TEXT NOT NULL CHECK (kategori IN ('muhtarlik', 'saglik_ocagi', 'market_pazar', 'park_spor', 'egitim_cami')),
  telefon TEXT,
  calisma_saatleri TEXT,
  adres TEXT,
  aciklama TEXT,
  gorsel_url TEXT,
  enlem DOUBLE PRECISION NOT NULL,
  boylam DOUBLE PRECISION NOT NULL,
  aktif_mi BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.harita_noktalari ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Herkes aktif harita noktalarini okuyabilir" ON public.harita_noktalari FOR SELECT USING (aktif_mi = TRUE);
CREATE POLICY "Admin harita noktalari tam yetki" ON public.harita_noktalari FOR ALL USING (auth.role() = 'authenticated');
