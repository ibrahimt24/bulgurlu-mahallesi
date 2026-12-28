-- HARİTA NOKTALARI VE ÖNEMLİ NOKTALAR AÇIKLAMA SÜTUNU
-- Her iki tabloya isteğe bağlı `aciklama` alanı ekler ve Ünalan Metro - Giriş 4 notunu günceller.

ALTER TABLE public.harita_noktalari
  ADD COLUMN IF NOT EXISTS aciklama TEXT;

ALTER TABLE public.important_places
  ADD COLUMN IF NOT EXISTS aciklama TEXT;

UPDATE public.harita_noktalari
SET aciklama = 'Cuma ve Cumartesi geceleri (hafta sonu) Gece Metrosu açıktır. Uzunçayır Metrobüs durağına yaya alt geçidi ile aktarma yapılır.'
WHERE mahalle_id = 'unalan'
  AND lower(ad) = lower('Ünalan Metro - Giriş 4');
