"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function useListe<T>(tablo: string, siralama: string, asc = false) {
  const [liste, setListe] = useState<T[]>([]);
  const yenile = useCallback(async () => {
    const { data } = await createClient().from(tablo).select("*").order(siralama, { ascending: asc });
    setListe((data ?? []) as T[]);
  }, [tablo, siralama, asc]);
  useEffect(() => {
    yenile();
  }, [yenile]);
  return [liste, yenile] as const;
}

export async function gorselYukle(bucket: string, dosya: File): Promise<string> {
  const supabase = createClient();
  const yol = `${crypto.randomUUID()}.${dosya.name.split(".").pop() || "jpg"}`;
  const { error } = await supabase.storage.from(bucket).upload(yol, dosya);
  if (error) throw error;
  return supabase.storage.from(bucket).getPublicUrl(yol).data.publicUrl;
}
