-- Esnaf & Acil Hizmet Rehberi için Sponsorlu Vitrin sütunları ve güvenli tıklanma sayacı RPC'si.
-- Mevcut RLS kuralları bozulmaz; anon kullanıcıya doğrudan UPDATE izni verilmez.

ALTER TABLE public.esnaf_rehberi
  ADD COLUMN IF NOT EXISTS sponsorlu BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE public.esnaf_rehberi
  ADD COLUMN IF NOT EXISTS sponsor_bitis DATE;

ALTER TABLE public.esnaf_rehberi
  ADD COLUMN IF NOT EXISTS siparis_url TEXT;

ALTER TABLE public.esnaf_rehberi
  ADD COLUMN IF NOT EXISTS whatsapp_no TEXT;

ALTER TABLE public.esnaf_rehberi
  ADD COLUMN IF NOT EXISTS kampanya_metni TEXT;

ALTER TABLE public.esnaf_rehberi
  ADD COLUMN IF NOT EXISTS gorsel_url TEXT;

ALTER TABLE public.esnaf_rehberi
  ADD COLUMN IF NOT EXISTS tiklanma_sayaci INTEGER NOT NULL DEFAULT 0;

-- Ziyaretçiler için güvenli yönlendirme sayacı (SECURITY DEFINER)
CREATE OR REPLACE FUNCTION public.artir_esnaf_tiklanma(esnaf_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.esnaf_rehberi
  SET tiklanma_sayaci = COALESCE(tiklanma_sayaci, 0) + 1
  WHERE id = esnaf_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.artir_esnaf_tiklanma(UUID) TO anon, authenticated;
