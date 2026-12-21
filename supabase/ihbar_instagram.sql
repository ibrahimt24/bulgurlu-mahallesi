-- sahiplendirme ilanları için isteğe bağlı Instagram kullanıcı adı kolonu
ALTER TABLE public.ihbarlar ADD COLUMN IF NOT EXISTS instagram_kullanici TEXT;
