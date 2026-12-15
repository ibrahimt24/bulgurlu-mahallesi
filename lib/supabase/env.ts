/** Zorunlu ortam değişkenlerini okur; eksikse terminalde net hata verir. */
export function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  const eksik: string[] = [];
  if (!url) eksik.push("NEXT_PUBLIC_SUPABASE_URL");
  if (!anonKey) eksik.push("NEXT_PUBLIC_SUPABASE_ANON_KEY");
  if (eksik.length) {
    const msg = `[supabase] Eksik ortam değişkeni: ${eksik.join(", ")}. .env.local dosyasını kontrol edin ve sunucuyu yeniden başlatın.`;
    console.error(msg);
    throw new Error(msg);
  }
  try {
    new URL(url!);
  } catch {
    const msg = `[supabase] NEXT_PUBLIC_SUPABASE_URL geçersiz: "${url}" (https://xxxx.supabase.co biçiminde olmalı).`;
    console.error(msg);
    throw new Error(msg);
  }
  return { url: url!, anonKey: anonKey! };
}

export function envEksikMi(): boolean {
  return !process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
}
