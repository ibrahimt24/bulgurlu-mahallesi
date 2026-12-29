"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, MapPin, PawPrint, Package } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { mesafeKm } from "@/lib/mahalleler";
import {
  duzeltmeTalebiMi,
  gordumBilgisiMi,
  gorselleriGetir,
  ihbarSuresiDolduMu,
} from "@/lib/ihbarYardimci";
import type { OnayliIhbar } from "@/lib/types";
import type { EsnafIsletme } from "@/components/admin/esnaf-sistemi/tipler";

const MAKS_MESAFE_KM = 0.5; // 500 metre

interface YakindakiIlan {
  ilan: OnayliIhbar;
  mesafeMetre: number;
  gorselUrl: string | null;
  baslik: string;
  ozet: string;
}

export default function YakindakiKayipIlanlari({
  isletme,
  pin,
}: {
  isletme: EsnafIsletme;
  pin: string;
}) {
  const lat = isletme.lat;
  const lng = isletme.lng;
  const koordinatVar =
    typeof lat === "number" &&
    typeof lng === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng);

  const [ilanlar, setIlanlar] = useState<YakindakiIlan[]>([]);
  const [bildirilenler, setBildirilenler] = useState<Record<string, boolean>>({});
  const [gonderilenId, setGonderilenId] = useState<string | null>(null);
  const [hata, setHata] = useState("");

  useEffect(() => {
    if (!koordinatVar || lat === null || lng === null) return;
    let iptal = false;

    const yukle = async () => {
      const db = createClient();
      const [ilanRes, bildirimRes] = await Promise.all([
        db
          .from("onayli_ihbarlar")
          .select("*")
          .in("tur", ["kayip_hayvan", "kayip_esya"])
          .order("created_at", { ascending: false })
          .limit(100),
        db
          .from("kayip_ilani_esnaf_bildirimleri")
          .select("ilan_id")
          .eq("isletme_id", isletme.id),
      ]);

      if (iptal) return;

      if (!bildirimRes.error && Array.isArray(bildirimRes.data)) {
        const map: Record<string, boolean> = {};
        for (const row of bildirimRes.data as { ilan_id: string }[]) {
          map[row.ilan_id] = true;
        }
        setBildirilenler(map);
      }

      if (ilanRes.error || !Array.isArray(ilanRes.data)) return;

      const yakin: YakindakiIlan[] = [];
      for (const ham of ilanRes.data as OnayliIhbar[]) {
        if (ham.cozuldu) continue;
        if (ihbarSuresiDolduMu(ham.bitis_zamani)) continue;
        if (gordumBilgisiMi(ham.aciklama) || duzeltmeTalebiMi(ham.aciklama)) continue;
        if (
          typeof ham.enlem !== "number" ||
          typeof ham.boylam !== "number" ||
          !Number.isFinite(ham.enlem) ||
          !Number.isFinite(ham.boylam)
        ) {
          continue;
        }
        const km = mesafeKm(lat, lng, ham.enlem, ham.boylam);
        if (km > MAKS_MESAFE_KM) continue;

        const gorseller = gorselleriGetir(ham);
        const aciklama = (ham.aciklama ?? "").trim();
        const satirIdx = aciklama.indexOf("\n");
        const ilkSatir = satirIdx !== -1 ? aciklama.slice(0, satirIdx).trim() : "";
        const baslik =
          satirIdx !== -1 && ilkSatir.length > 0 && ilkSatir.length <= 70
            ? ilkSatir
            : ham.sokak_adi;
        const ozet =
          satirIdx !== -1 && ilkSatir.length > 0 && ilkSatir.length <= 70
            ? aciklama.slice(satirIdx + 1).trim()
            : aciklama;

        yakin.push({
          ilan: ham,
          mesafeMetre: Math.max(10, Math.round(km * 1000)),
          gorselUrl: gorseller[0] ?? null,
          baslik,
          ozet,
        });
      }

      yakin.sort((a, b) => a.mesafeMetre - b.mesafeMetre);
      setIlanlar(yakin);
    };

    void yukle();
    return () => {
      iptal = true;
    };
  }, [koordinatVar, lat, lng, isletme.id]);

  const bildir = async (ilanId: string) => {
    setHata("");
    setGonderilenId(ilanId);
    try {
      const { data, error } = await createClient().rpc(
        "esnaf_kayip_ilani_goruldu_bildir",
        {
          p_ilan_id: ilanId,
          p_isletme_id: isletme.id,
          p_pin: pin,
          p_not: null,
        }
      );
      if (error) {
        setHata("Bildirim kaydedilemedi.");
        return;
      }
      const sonuc = (data ?? {}) as { ok?: boolean; mesaj?: string };
      if (!sonuc.ok) {
        setHata(sonuc.mesaj ?? "Bildirim kaydedilemedi.");
        return;
      }
      setBildirilenler((prev) => ({ ...prev, [ilanId]: true }));
    } catch {
      setHata("Beklenmeyen bir hata oluştu.");
    } finally {
      setGonderilenId(null);
    }
  };

  if (!koordinatVar || ilanlar.length === 0) return null;

  return (
    <section className="space-y-2.5 rounded-3xl border border-red-200/80 bg-red-50/70 p-4 shadow-[0_4px_20px_rgba(27,67,50,0.05)] dark:border-red-900/40 dark:bg-red-950/25">
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-red-800 dark:text-red-200">
          <MapPin size={14} className="shrink-0" />
          Yakındaki Kayıp İlanları (500 m)
        </h3>
        <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-800 dark:bg-red-900/50 dark:text-red-200">
          {ilanlar.length}
        </span>
      </div>

      <div className="space-y-2">
        {ilanlar.map(({ ilan, mesafeMetre, gorselUrl, baslik, ozet }) => {
          const bildirildi = Boolean(bildirilenler[ilan.id]);
          const gonderiliyor = gonderilenId === ilan.id;
          const Ikon = ilan.tur === "kayip_esya" ? Package : PawPrint;

          return (
            <div
              key={ilan.id}
              className="flex items-start gap-2.5 rounded-2xl border border-red-200/70 bg-white/95 p-2.5 dark:border-white/10 dark:bg-[#16221C]"
            >
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-stone-200 bg-stone-100 dark:border-white/10 dark:bg-white/5">
                {gorselUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={gorselUrl}
                    alt={baslik}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-red-600 dark:text-red-300">
                    <Ikon size={20} />
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="min-w-0 truncate text-xs font-bold text-[#1B4332] dark:text-[#FAF8F5]">
                    {baslik}
                  </p>
                  <span className="shrink-0 whitespace-nowrap rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-800 dark:bg-red-900/50 dark:text-red-200">
                    {mesafeMetre} m
                  </span>
                </div>
                {ozet && (
                  <p className="line-clamp-2 text-[11px] leading-snug text-slate-600 dark:text-stone-300">
                    {ozet}
                  </p>
                )}
                <div className="pt-0.5">
                  {bildirildi ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-200">
                      <CheckCircle2 size={12} /> Bildirildi
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={gonderiliyor}
                      onClick={() => void bildir(ilan.id)}
                      className="inline-flex items-center gap-1 rounded-full bg-[#EA580C] px-3 py-1 text-[11px] font-bold text-white transition hover:bg-[#DC4C06] active:scale-95 disabled:opacity-60"
                    >
                      {gonderiliyor && <Loader2 size={12} className="animate-spin" />}
                      Dükkan önünde gördüm
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {hata && (
        <p className="text-[11px] font-semibold text-red-700 dark:text-red-300">
          {hata}
        </p>
      )}
    </section>
  );
}
