"use client";

import { useState } from "react";
import { KeyRound, Loader2, ShieldAlert, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import FormOnayModal from "@/components/FormOnayModal";
import { ADMIN_BTN, ADMIN_GIRDI, ADMIN_KART } from "../types";
import type { EsnafIsletme } from "./tipler";

export default function PinYonetimiAltSekmesi({
  isletmeler,
  yukleniyor,
  onYenile,
}: {
  isletmeler: EsnafIsletme[];
  yukleniyor: boolean;
  onYenile: () => Promise<void> | void;
}) {
  const [pinDegerleri, setPinDegerleri] = useState<Record<string, string>>({});
  const [islenenId, setIslenenId] = useState<string | null>(null);
  const [onayModal, setOnayModal] = useState<{ baslik: string; aciklama: string } | null>(null);

  const pinAta = async (e: EsnafIsletme) => {
    const temizPin = (pinDegerleri[e.id] ?? "").replace(/\D/g, "");
    if (!/^\d{6,8}$/.test(temizPin)) {
      setOnayModal({
        baslik: "Geçersiz PIN",
        aciklama: "Lütfen 6 ile 8 hane arasında yalnızca rakamlardan oluşan bir PIN girin.",
      });
      return;
    }

    setIslenenId(e.id);
    try {
      const { data, error } = await createClient().rpc("esnaf_pin_ata", {
        p_isletme_id: e.id,
        p_pin: temizPin,
      });

      if (error) {
        setOnayModal({
          baslik: "PIN Güncellenemedi",
          aciklama: error.message || "PIN atanırken bir hata oluştu.",
        });
        return;
      }

      if (!data) {
        setOnayModal({
          baslik: "PIN Güncellenemedi",
          aciklama: "İşletme kaydı bulunamadı veya güncellenemedi.",
        });
        return;
      }

      setPinDegerleri((prev) => ({ ...prev, [e.id]: "" }));
      await onYenile();
      setOnayModal({
        baslik: "PIN Güncellendi",
        aciklama: "PIN başarıyla güncellendi ve varsa kilit sıfırlandı.",
      });
    } catch {
      setOnayModal({
        baslik: "Hata",
        aciklama: "Beklenmeyen bir hata oluştu. Lütfen tekrar deneyin.",
      });
    } finally {
      setIslenenId(null);
    }
  };

  return (
    <div className="space-y-3">
      <div className={`${ADMIN_KART} space-y-2`}>
        <h3 className="flex items-center gap-1.5 text-sm font-bold text-lacivert">
          <KeyRound size={15} className="text-vurgu" />
          PIN Yönetimi
        </h3>
        <p className="text-[11px] leading-relaxed text-slate-600">
          PIN değerleri yalnızca veritabanında `pgcrypto` (`crypt`) ile hashlenmiş olarak tutulur ve
          istemciye asla döndürülmez. 5 ardışık hatalı denemede hesap 15 dakika kilitlenir.
        </p>
      </div>

      {yukleniyor ? (
        <div className={`${ADMIN_KART} text-center text-xs text-slate-500`}>
          PIN durumları yükleniyor…
        </div>
      ) : isletmeler.length === 0 ? (
        <div className={`${ADMIN_KART} text-center text-xs text-slate-500`}>
          PIN yönetilecek işletme bulunamadı.
        </div>
      ) : (
        <div className="space-y-2">
          {isletmeler.map((e) => {
            const kilitBitisMs = e.kilit_bitis_zamani
              ? new Date(e.kilit_bitis_zamani).getTime()
              : 0;
            const kilitli = kilitBitisMs > Date.now();
            const isleniyor = islenenId === e.id;
            const mevcutPin = pinDegerleri[e.id] ?? "";
            const gecerli = /^\d{6,8}$/.test(mevcutPin);

            return (
              <div key={e.id} className={`${ADMIN_KART} space-y-2.5`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-lacivert">{e.ad}</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Hatalı deneme: {e.pin_hatali_deneme ?? 0} / 5
                    </p>
                  </div>
                  {kilitli ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-[10px] font-bold text-red-700">
                      <ShieldAlert size={11} />
                      Kilitli (
                      {new Date(kilitBitisMs).toLocaleTimeString("tr-TR", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                      )
                    </span>
                  ) : (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                      <ShieldCheck size={11} />
                      Açık
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <input
                    type="password"
                    inputMode="numeric"
                    autoComplete="off"
                    maxLength={8}
                    placeholder="6–8 haneli rakam PIN"
                    value={mevcutPin}
                    onChange={(ev) =>
                      setPinDegerleri((prev) => ({
                        ...prev,
                        [e.id]: ev.target.value.replace(/\D/g, "").slice(0, 8),
                      }))
                    }
                    className={`${ADMIN_GIRDI} tracking-[0.2em] sm:flex-1`}
                  />
                  <button
                    type="button"
                    disabled={isleniyor || !gecerli}
                    onClick={() => void pinAta(e)}
                    className={`${ADMIN_BTN} inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap py-2 text-xs`}
                  >
                    {isleniyor && <Loader2 size={13} className="animate-spin" />}
                    {isleniyor ? "Kaydediliyor…" : "PIN Ata / Güncelle"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <FormOnayModal
        acik={Boolean(onayModal)}
        baslik={onayModal?.baslik ?? "PIN Yönetimi"}
        aciklama={onayModal?.aciklama ?? ""}
        onKapat={() => setOnayModal(null)}
      />
    </div>
  );
}
