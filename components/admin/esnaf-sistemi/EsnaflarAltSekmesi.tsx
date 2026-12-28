"use client";

import { useState } from "react";
import { ImageIcon, Plus, Store } from "lucide-react";
import FormOnayModal from "@/components/FormOnayModal";
import LightboxModal from "@/components/LightboxModal";
import { APP_NAME } from "@/lib/uygulamaAyarlari";
import { ADMIN_BTN, ADMIN_GIRDI, ADMIN_KART } from "../types";
import type { EsnafBolge, EsnafIsletme, EsnafKategoriKayit } from "./tipler";

export default function EsnaflarAltSekmesi({
  isletmeler,
  bolgeler,
  kategoriler,
  yukleniyor,
}: {
  isletmeler: EsnafIsletme[];
  bolgeler: EsnafBolge[];
  kategoriler: EsnafKategoriKayit[];
  yukleniyor: boolean;
}) {
  const [bilgiModal, setBilgiModal] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<{ url: string; urls: string[]; alt: string } | null>(null);

  const bolgeAdi = (id: string) => bolgeler.find((b) => b.id === id)?.mahalle ?? "—";
  const katAdi = (id: string) => kategoriler.find((k) => k.id === id)?.ad ?? "—";

  return (
    <div className="space-y-3">
      <div className={`${ADMIN_KART} space-y-2.5`}>
        <div className="flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-1.5 text-sm font-bold text-lacivert">
            <Store size={15} className="text-vurgu" />
            Esnaflar (Faz 1 İskelet)
          </h3>
          <button
            type="button"
            onClick={() =>
              setBilgiModal(
                `${APP_NAME} esnaf ekleme ve düzenleme ekranı Faz 2'de bağlanacaktır. Mevcut eski Esnaf / İlan Yönetimi ekranından tamamen bağımsız çalışır.`
              )
            }
            className={`${ADMIN_BTN} inline-flex items-center gap-1 py-1.5 text-xs`}
          >
            <Plus size={14} /> Yeni Esnaf
          </button>
        </div>
        <input
          className={ADMIN_GIRDI}
          placeholder="İşletme adı veya kategori ara… (Faz 2)"
          disabled
        />
      </div>

      {yukleniyor ? (
        <div className={`${ADMIN_KART} text-center text-xs text-slate-500`}>
          Esnaflar yükleniyor…
        </div>
      ) : isletmeler.length === 0 ? (
        <div className={`${ADMIN_KART} space-y-1 text-center text-xs text-slate-500`}>
          <p className="font-semibold text-lacivert">Kayıtlı esnaf işletmesi yok.</p>
          <p>
            Yeni `esnaf_isletmeler` tablosu eski esnaf rehberinden tamamen ayrıdır.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {isletmeler.map((e) => {
            const gorseller = Array.isArray(e.menu_gorselleri) ? e.menu_gorselleri : [];
            return (
              <div key={e.id} className={`${ADMIN_KART} space-y-2`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-lacivert">{e.ad}</p>
                    <p className="text-[11px] text-slate-500">
                      {bolgeAdi(e.bolge_id)} · {katAdi(e.kategori_id)}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      e.aktif ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {e.aktif ? "Aktif" : "Pasif"}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold text-slate-600">
                  {e.gel_al_aktif && <span className="rounded-full bg-gumus px-2 py-0.5">Gel-Al</span>}
                  {e.paket_aktif && <span className="rounded-full bg-gumus px-2 py-0.5">Paket</span>}
                  {e.randevu_aktif && <span className="rounded-full bg-gumus px-2 py-0.5">Randevu</span>}
                  {gorseller.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setLightbox({ url: gorseller[0], urls: gorseller, alt: `${e.ad} menü` })}
                      className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-lacivert"
                    >
                      <ImageIcon size={11} /> Menü ({gorseller.length})
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <LightboxModal
        url={lightbox?.url ?? null}
        urls={lightbox?.urls}
        alt={lightbox?.alt}
        onKapat={() => setLightbox(null)}
      />

      <FormOnayModal
        acik={Boolean(bilgiModal)}
        baslik="Faz 1 Bilgi"
        aciklama={bilgiModal ?? ""}
        onKapat={() => setBilgiModal(null)}
      />
    </div>
  );
}
