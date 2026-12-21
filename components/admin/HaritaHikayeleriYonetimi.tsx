"use client";

import { useState } from "react";
import { Check, ChevronDown, Clock, Edit3, MapPin, Trash2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { storageGorselSil } from "@/lib/storageSil";
import { useListe } from "@/hooks/useAdminListe";
import KarakterSayaci from "@/components/KarakterSayaci";
import type { HaritaHikayesi } from "@/lib/types";
import { ADMIN_GIRDI, ADMIN_KART } from "./types";

export default function HaritaHikayeleriYonetimi() {
  const [liste, yenile] = useListe<HaritaHikayesi>("harita_hikayeleri", "created_at");
  const [mesaj, setMesaj] = useState("");
  const [islemId, setIslemId] = useState<string | null>(null);
  const [dolanlarAcik, setDolanlarAcik] = useState(false);
  const [duzenlenen, setDuzenlenen] = useState<HaritaHikayesi | null>(null);
  const [duzenNot, setDuzenNot] = useState("");
  const [duzenKaydediliyor, setDuzenKaydediliyor] = useState(false);

  const simdiMs = Date.now();
  const bekleyenler = liste.filter((h) => h.durum === "beklemede");
  const aktifler = liste.filter(
    (h) => h.durum === "onaylandi" && h.expires_at && new Date(h.expires_at).getTime() > simdiMs
  );
  const suresiDolanlar = liste.filter(
    (h) => h.durum === "onaylandi" && (!h.expires_at || new Date(h.expires_at).getTime() <= simdiMs)
  );

  const onayla = async (h: HaritaHikayesi) => {
    setIslemId(h.id);
    setMesaj("");
    const simdi = new Date();
    const bitis = new Date(simdi.getTime() + h.sure_saat * 3600_000);
    const { error } = await createClient()
      .from("harita_hikayeleri")
      .update({
        durum: "onaylandi",
        onay_tarihi: simdi.toISOString(),
        expires_at: bitis.toISOString(),
      })
      .eq("id", h.id);
    setIslemId(null);
    if (error) {
      setMesaj(error.message);
      return;
    }
    yenile();
  };

  const reddet = async (h: HaritaHikayesi) => {
    setIslemId(h.id);
    setMesaj("");
    const { error } = await createClient()
      .from("harita_hikayeleri")
      .update({ durum: "reddedildi" })
      .eq("id", h.id);
    setIslemId(null);
    if (error) {
      setMesaj(error.message);
      return;
    }
    yenile();
  };

  const sil = async (h: HaritaHikayesi) => {
    if (!confirm("Harita hikayesi silinsin mi?")) return;
    setIslemId(h.id);
    await createClient().from("harita_hikayeleri").delete().eq("id", h.id);
    await storageGorselSil("hikaye-gorselleri", h.fotograf_url);
    setIslemId(null);
    yenile();
  };

  const duzenleAc = (h: HaritaHikayesi) => {
    setMesaj("");
    setDuzenlenen(h);
    setDuzenNot(h.kisa_not ?? "");
  };

  const duzenlemeKaydet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!duzenlenen || duzenKaydediliyor) return;
    setDuzenKaydediliyor(true);
    setMesaj("");
    const { error } = await createClient()
      .from("harita_hikayeleri")
      .update({ kisa_not: duzenNot.trim() || null })
      .eq("id", duzenlenen.id);
    setDuzenKaydediliyor(false);
    if (error) {
      setMesaj(error.message);
      return;
    }
    setDuzenlenen(null);
    yenile();
  };

  return (
    <div className="space-y-3">
      <h2 className="font-bold text-lacivert">
        Bekleyen Harita Hikayeleri ({bekleyenler.length})
      </h2>
      {mesaj && <p className="text-xs font-semibold text-acil">{mesaj}</p>}
      {bekleyenler.length === 0 ? (
        <p className="rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-500">
          Onay bekleyen anlık harita hikayesi yok.
        </p>
      ) : (
        bekleyenler.map((h) => (
          <div key={h.id} className={`${ADMIN_KART} flex items-start gap-3`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={h.fotograf_url}
              alt={h.kisa_not || "Harita hikayesi"}
              className="h-20 w-16 shrink-0 rounded-xl border border-slate-200 object-cover"
            />
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-amber-800">
                  <Clock size={11} /> {h.sure_saat} saat
                </span>
                <span className="inline-flex items-center gap-1 text-slate-500">
                  <MapPin size={11} /> {h.enlem.toFixed(4)}, {h.boylam.toFixed(4)}
                </span>
              </div>
              <p className="break-words text-xs font-medium text-lacivert">
                {h.kisa_not?.trim() || "Not eklenmemiş"}
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                <button
                  type="button"
                  disabled={islemId === h.id}
                  onClick={() => onayla(h)}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                >
                  <Check size={13} /> Onayla
                </button>
                <button
                  type="button"
                  disabled={islemId === h.id}
                  onClick={() => reddet(h)}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-red-100 px-2.5 py-1 font-semibold text-red-700 transition hover:bg-red-200 disabled:opacity-50"
                >
                  <X size={13} /> Reddet
                </button>
                <button
                  type="button"
                  disabled={islemId === h.id}
                  onClick={() => duzenleAc(h)}
                  className="ml-auto inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-semibold text-lacivert transition hover:bg-slate-200 disabled:opacity-50"
                  aria-label="Düzenle"
                >
                  <Edit3 size={12} /> Düzenle
                </button>
                <button
                  type="button"
                  disabled={islemId === h.id}
                  onClick={() => sil(h)}
                  className="p-1.5 text-acil disabled:opacity-50"
                  aria-label="Sil"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          </div>
        ))
      )}

      {aktifler.length > 0 && (
        <div className="space-y-2 pt-1">
          <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
            Yayındaki Harita Hikayeleri ({aktifler.length})
          </h3>
          {aktifler.map((h) => (
            <div key={h.id} className={`${ADMIN_KART} flex items-center gap-3`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={h.fotograf_url}
                alt={h.kisa_not || "Harita hikayesi"}
                className="h-12 w-12 shrink-0 rounded-lg object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-lacivert">
                  {h.kisa_not?.trim() || "Anlık Fotoğraf"}
                </p>
                <p className="text-[11px] text-slate-500">{h.sure_saat} sa</p>
              </div>
              <button
                type="button"
                disabled={islemId === h.id}
                onClick={() => duzenleAc(h)}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-lacivert transition hover:bg-slate-200 disabled:opacity-50"
                aria-label="Düzenle"
              >
                <Edit3 size={12} /> Düzenle
              </button>
              <button
                type="button"
                disabled={islemId === h.id}
                onClick={() => sil(h)}
                className="p-1.5 text-acil disabled:opacity-50"
                aria-label="Sil"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      )}
      {suresiDolanlar.length > 0 && (
        <div className="space-y-2 pt-1">
          <button
            type="button"
            onClick={() => setDolanlarAcik((v) => !v)}
            className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500 transition hover:text-lacivert"
          >
            <ChevronDown
              size={14}
              className={`transition-transform duration-200 ${dolanlarAcik ? "rotate-180" : ""}`}
            />
            <span>Süresi Dolanlar ({suresiDolanlar.length})</span>
          </button>
          {dolanlarAcik &&
            suresiDolanlar.map((h) => (
              <div key={h.id} className={`${ADMIN_KART} flex items-center gap-3 opacity-75`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={h.fotograf_url}
                  alt={h.kisa_not || "Harita hikayesi"}
                  className="h-12 w-12 shrink-0 rounded-lg object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-lacivert">
                    {h.kisa_not?.trim() || "Anlık Fotoğraf"}
                  </p>
                  <p className="text-[11px] text-slate-500">{h.sure_saat} sa · Süresi doldu</p>
                </div>
                <button
                  type="button"
                  disabled={islemId === h.id}
                  onClick={() => duzenleAc(h)}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-lacivert transition hover:bg-slate-200 disabled:opacity-50"
                  aria-label="Düzenle"
                >
                  <Edit3 size={12} /> Düzenle
                </button>
                <button
                  type="button"
                  disabled={islemId === h.id}
                  onClick={() => sil(h)}
                  className="p-1.5 text-acil disabled:opacity-50"
                  aria-label="Sil"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
        </div>
      )}

      {duzenlenen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Harita Hikayesini Düzenle"
          className="fixed inset-0 z-[1200] flex items-end justify-center bg-black/50 p-3 backdrop-blur-sm sm:items-center"
          onClick={() => !duzenKaydediliyor && setDuzenlenen(null)}
        >
          <form
            onSubmit={duzenlemeKaydet}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] w-full max-w-md space-y-3 overflow-y-auto overscroll-contain rounded-2xl bg-white p-4 pb-[calc(16px+env(safe-area-inset-bottom))] shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-bold text-lacivert">Harita Hikayesini Düzenle</h3>
              <button
                type="button"
                disabled={duzenKaydediliyor}
                onClick={() => setDuzenlenen(null)}
                className="shrink-0 rounded-full bg-gumus p-1.5 text-lacivert"
                aria-label="Kapat"
              >
                <X size={16} />
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Kısa Not</label>
              <textarea
                className={ADMIN_GIRDI}
                rows={3}
                maxLength={90}
                placeholder="Kısa not (isteğe bağlı, maks. 90 karakter)"
                value={duzenNot}
                onChange={(e) => setDuzenNot(e.target.value)}
              />
              <KarakterSayaci uzunluk={duzenNot.length} sinir={90} />
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="submit"
                disabled={duzenKaydediliyor}
                className="min-w-0 flex-1 whitespace-nowrap rounded-lg bg-lacivert px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                {duzenKaydediliyor ? "Kaydediliyor…" : "Kaydet"}
              </button>
              <button
                type="button"
                disabled={duzenKaydediliyor}
                onClick={() => setDuzenlenen(null)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-600 disabled:opacity-50"
              >
                İptal
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
