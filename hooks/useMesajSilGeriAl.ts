"use client";

import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { createClient } from "@/lib/supabase/client";
import { storageGorselleriSil } from "@/lib/storageSil";
import type { IlanMesaji } from "@/lib/types";

const GERI_AL_SURE_MS = 8000;

interface BekleyenSilme {
  kayit: IlanMesaji;
  index: number;
  timer: ReturnType<typeof setTimeout>;
}

/** İlan mesajı silme işlemini 8 saniyelik Geri Al (Undo) penceresiyle yönetir. */
export function useMesajSilGeriAl(
  ilanMesajlari: IlanMesaji[],
  setIlanMesajlari: Dispatch<SetStateAction<IlanMesaji[]>>,
  onSayacDegisti?: () => void
) {
  const [bekleyenId, setBekleyenId] = useState<string | null>(null);
  const bekleyenRef = useRef<BekleyenSilme | null>(null);
  const onSayacRef = useRef(onSayacDegisti);
  onSayacRef.current = onSayacDegisti;

  const kaliciSil = useCallback(async (kayit: IlanMesaji) => {
    const { error } = await createClient().from("ilan_mesajlari").delete().eq("id", kayit.id);
    if (!error) {
      if (kayit.fotograflar && kayit.fotograflar.length > 0) {
        try {
          await storageGorselleriSil("ihbar-gorselleri", kayit.fotograflar);
        } catch {
          // yoksay
        }
      }
      onSayacRef.current?.();
    }
  }, []);

  useEffect(() => {
    return () => {
      if (bekleyenRef.current) {
        clearTimeout(bekleyenRef.current.timer);
        const bekleyen = bekleyenRef.current;
        bekleyenRef.current = null;
        void kaliciSil(bekleyen.kayit);
      }
    };
  }, [kaliciSil]);

  const mesajSil = useCallback(
    (mesajId: string) => {
      const idx = ilanMesajlari.findIndex((m) => m.id === mesajId);
      if (idx === -1) return;
      const kayit = ilanMesajlari[idx];

      if (bekleyenRef.current) {
        clearTimeout(bekleyenRef.current.timer);
        const onceki = bekleyenRef.current;
        bekleyenRef.current = null;
        void kaliciSil(onceki.kayit);
      }

      setIlanMesajlari((prev) => prev.filter((m) => m.id !== mesajId));
      setBekleyenId(mesajId);

      const timer = setTimeout(() => {
        if (bekleyenRef.current?.kayit.id === mesajId) {
          const tamamlanacak = bekleyenRef.current;
          bekleyenRef.current = null;
          setBekleyenId(null);
          void kaliciSil(tamamlanacak.kayit);
        }
      }, GERI_AL_SURE_MS);

      bekleyenRef.current = { kayit, index: idx, timer };
    },
    [ilanMesajlari, setIlanMesajlari, kaliciSil]
  );

  const geriAl = useCallback(() => {
    const bekleyen = bekleyenRef.current;
    if (!bekleyen) return;
    clearTimeout(bekleyen.timer);
    bekleyenRef.current = null;
    setBekleyenId(null);
    setIlanMesajlari((prev) => {
      if (prev.some((m) => m.id === bekleyen.kayit.id)) return prev;
      const kopya = [...prev];
      kopya.splice(Math.min(bekleyen.index, kopya.length), 0, bekleyen.kayit);
      return kopya;
    });
  }, [setIlanMesajlari]);

  return { bekleyenId, mesajSil, geriAl };
}
