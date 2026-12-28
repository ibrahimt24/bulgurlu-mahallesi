"use client";

import { useState } from "react";
import { KeyRound, ShieldAlert } from "lucide-react";
import FormOnayModal from "@/components/FormOnayModal";
import { ADMIN_BTN, ADMIN_KART } from "../types";
import type { EsnafIsletme } from "./tipler";

export default function PinYonetimiAltSekmesi({
  isletmeler,
  yukleniyor,
}: {
  isletmeler: EsnafIsletme[];
  yukleniyor: boolean;
}) {
  const [bilgiModal, setBilgiModal] = useState<string | null>(null);

  return (
    <div className="space-y-3">
      <div className={`${ADMIN_KART} space-y-2`}>
        <h3 className="flex items-center gap-1.5 text-sm font-bold text-lacivert">
          <KeyRound size={15} className="text-vurgu" />
          PIN Yönetimi (Faz 1 İskelet)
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
            const kilitli = Boolean(
              e.kilit_bitis_zamani && new Date(e.kilit_bitis_zamani).getTime() > Date.now()
            );
            return (
              <div key={e.id} className={`${ADMIN_KART} flex items-center justify-between gap-2`}>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-lacivert">{e.ad}</p>
                  <p className="flex items-center gap-1 text-[11px] text-slate-500">
                    {kilitli ? (
                      <>
                        <ShieldAlert size={12} className="text-red-600" />
                        Kilitli ({e.pin_hatali_deneme ?? 0} hatalı deneme)
                      </>
                    ) : (
                      `Hatalı deneme: ${e.pin_hatali_deneme ?? 0} / 5`
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setBilgiModal(
                      `“${e.ad}” için güvenli PIN atama ve kilit sıfırlama akışı Faz 2'de \`esnaf_pin_ata\` RPC'sine bağlanacaktır.`
                    )
                  }
                  className={`${ADMIN_BTN} shrink-0 py-1.5 text-xs`}
                >
                  PIN Ata
                </button>
              </div>
            );
          })}
        </div>
      )}

      <FormOnayModal
        acik={Boolean(bilgiModal)}
        baslik="PIN Yönetimi"
        aciklama={bilgiModal ?? ""}
        onKapat={() => setBilgiModal(null)}
      />
    </div>
  );
}
