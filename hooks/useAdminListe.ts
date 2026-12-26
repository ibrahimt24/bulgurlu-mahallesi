"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function useListe<T>(
  tablo: string,
  siralama: string,
  asc = false,
  mahalleFiltre?: { mahalleId: string; ortakDahil?: boolean }
) {
  const [liste, setListe] = useState<T[]>([]);
  const mahalleId = mahalleFiltre?.mahalleId;
  const ortakDahil = Boolean(mahalleFiltre?.ortakDahil);
  const yenile = useCallback(async () => {
    let query = createClient().from(tablo).select("*");
    if (mahalleId) {
      if (ortakDahil) {
        query = query.in("mahalle_id", [mahalleId, "ortak"]);
      } else {
        query = query.eq("mahalle_id", mahalleId);
      }
    }
    const { data } = await query.order(siralama, { ascending: asc });
    setListe((data ?? []) as T[]);
  }, [tablo, siralama, asc, mahalleId, ortakDahil]);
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
