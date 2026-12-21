"use client";

import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { Camera, CheckCircle2, Clock, ImagePlus, MapPin, Send, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { gorselSikistir } from "@/lib/gorselSikistir";
import { storageGorselSil } from "@/lib/storageSil";
import { useSwipeToDismiss } from "@/lib/useSwipeToDismiss";
import DragHandle from "@/components/DragHandle";
import type { HaritaHikayeSureSaat } from "@/lib/types";

const SURELER: HaritaHikayeSureSaat[] = [1, 3, 6, 12];

export default function HaritaHikayeGonderModal({
  konum,
  onKapat,
  onBasarili,
}: {
  konum: { enlem: number; boylam: number } | null;
  onKapat: () => void;
  onBasarili?: () => void;
}) {
  const acik = Boolean(konum);
  const swipe = useSwipeToDismiss(onKapat, acik);

  const [dosya, setDosya] = useState<File | null>(null);
  const [onizleme, setOnizleme] = useState<string | null>(null);
  const [kisaNot, setKisaNot] = useState("");
  const [gonderenAdi, setGonderenAdi] = useState("");
  const [sureSaat, setSureSaat] = useState<HaritaHikayeSureSaat>(1);
  const [durum, setDurum] = useState<"bos" | "gonderiliyor" | "tamam" | "hata">("bos");
  const [mesaj, setMesaj] = useState("");

  const kameraInputId = useId();
  const galeriInputId = useId();

  useEffect(() => {
    if (!acik) return;
    setDurum("bos");
    setMesaj("");
    setKisaNot("");
    setGonderenAdi("");
    setSureSaat(1);
    setDosya(null);
  }, [acik]);

  useEffect(() => {
    if (!dosya) {
      setOnizleme(null);
      return;
    }
    const url = URL.createObjectURL(dosya);
    setOnizleme(url);
    return () => URL.revokeObjectURL(url);
  }, [dosya]);

  if (!konum || typeof document === "undefined") return null;

  const gonder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dosya) {
      setDurum("hata");
      setMesaj("Lütfen bir fotoğraf seçin veya çekin.");
      return;
    }
    const son = Number(localStorage.getItem("son_harita_hikaye") || 0);
    if (Date.now() - son < 30_000) {
      setDurum("hata");
      setMesaj("Lütfen 30 saniye sonra tekrar deneyin.");
      return;
    }

    setDurum("gonderiliyor");
    setMesaj("");

    try {
      let sikisik = dosya;
      try {
        sikisik = await gorselSikistir(dosya, 1080, 0.82);
      } catch (sikistirmaHatasi) {
        const heicMi =
          /\.(heic|heif)$/i.test(dosya.name) || /image\/hei(c|f)/i.test(dosya.type);
        if (heicMi) {
          setDurum("hata");
          setMesaj("Bu fotoğraf formatı desteklenmiyor, lütfen JPG veya PNG seçin.");
          return;
        }
        console.warn("[HaritaHikayeGonder] Görsel sıkıştırılamadı, orijinal dosya kullanılıyor:", sikistirmaHatasi);
        sikisik = dosya;
      }
      const uzanti = sikisik.name.split(".").pop() || "webp";
      const benzersizId =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      const yol = `harita-hikaye/${benzersizId}.${uzanti}`;
      const supabase = createClient();

      const { error: yukleHata } = await supabase.storage
        .from("hikaye-gorselleri")
        .upload(yol, sikisik, { contentType: sikisik.type || "image/webp" });

      if (yukleHata) {
        setDurum("hata");
        setMesaj("Fotoğraf yüklenemedi. Depolama alanını kontrol edin.");
        return;
      }

      const fotograf_url = supabase.storage
        .from("hikaye-gorselleri")
        .getPublicUrl(yol).data.publicUrl;

      const cihazId = localStorage.getItem("cihaz_id") || null;

      const { error } = await supabase.from("harita_hikayeleri").insert({
        fotograf_url,
        kisa_not: kisaNot.trim() || null,
        gonderen_adi: gonderenAdi.trim() || null,
        enlem: Number(konum.enlem.toFixed(6)),
        boylam: Number(konum.boylam.toFixed(6)),
        sure_saat: sureSaat,
        durum: "beklemede",
        onay_tarihi: null,
        expires_at: null,
        cihaz_id: cihazId,
      });

      if (error) {
        await storageGorselSil("hikaye-gorselleri", fotograf_url);
        setDurum("hata");
        setMesaj("Gönderim kaydedilemedi, lütfen tekrar deneyin.");
        return;
      }

      localStorage.setItem("son_harita_hikaye", String(Date.now()));
      setDurum("tamam");
      onBasarili?.();
    } catch (err) {
      console.error("[HaritaHikayeGonder] Gönderim hatası:", err);
      setDurum("hata");
      setMesaj(err instanceof Error && err.message ? err.message : "Beklenmeyen bir hata oluştu.");
    }
  };

  return createPortal(
    <div
      data-no-swipe="true"
      className="fixed inset-0 z-[100000] flex items-end justify-center sm:items-center sm:p-3"
    >
      <div
        aria-hidden="true"
        style={swipe.backdropStyle}
        className="fixed inset-0 bg-black/50"
        onClick={swipe.dismiss}
      />
      <div
        {...swipe.sheetProps}
        role="dialog"
        aria-modal="true"
        aria-label="Haritada Anlık Fotoğraf Paylaş"
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 max-h-[85vh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-3xl border border-[#EAE5DC] bg-[#FAF8F5] p-4 pb-[calc(16px+env(safe-area-inset-bottom))] pr-3 text-stone-900 shadow-2xl [scrollbar-gutter:stable] sm:rounded-3xl sm:pb-4 dark:border-white/10 dark:bg-[#16221C] dark:text-[#FAF8F5]"
      >
        <DragHandle onClick={swipe.handleClick} className="sm:hidden" />
        <div className="mb-3 flex items-start justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#EA580C]/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#EA580C]">
              <MapPin size={11} /> Konumlu Anlık Hikaye
            </span>
            <h2 className="mt-1 text-base font-bold text-[#1B4332] dark:text-[#FAF8F5]">
              Anlık Fotoğraf Paylaş
            </h2>
          </div>
          <button
            type="button"
            onClick={swipe.dismiss}
            aria-label="Kapat"
            className="rounded-full bg-white p-2 text-[#1B4332] shadow-sm transition active:scale-95 dark:bg-white/10 dark:text-[#FAF8F5]"
          >
            <X size={17} />
          </button>
        </div>

        {durum === "tamam" ? (
          <div className="space-y-3 rounded-2xl border border-[#EAE5DC] bg-white p-5 text-center dark:border-white/10 dark:bg-white/5">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <CheckCircle2 size={26} />
            </div>
            <p className="text-sm font-bold text-[#1B4332] dark:text-[#FAF8F5]">
              Onay için gönderildi
            </p>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-stone-300">
              Yönetici onayladığı anda seçtiğiniz {sureSaat} saatlik süre başlayacak ve haritada ufak fotoğraf pini olarak görünecektir.
            </p>
            <button
              type="button"
              onClick={swipe.dismiss}
              className="w-full rounded-full bg-[#1B4332] py-2.5 text-sm font-semibold text-white transition active:scale-95"
            >
              Tamam
            </button>
          </div>
        ) : (
          <form onSubmit={gonder} className="space-y-3">
            <input
              id={kameraInputId}
              type="file"
              accept="image/*"
              capture="environment"
              className="sr-only"
              onChange={(e) => {
                const secilen = e.target.files?.[0] ?? null;
                e.target.value = "";
                if (secilen) {
                  setDosya(secilen);
                  setDurum("bos");
                  setMesaj("");
                }
              }}
            />
            <input
              id={galeriInputId}
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => {
                const secilen = e.target.files?.[0] ?? null;
                e.target.value = "";
                if (secilen) {
                  setDosya(secilen);
                  setDurum("bos");
                  setMesaj("");
                }
              }}
            />

            {onizleme ? (
              <div className="relative overflow-hidden rounded-2xl border border-[#EAE5DC] bg-stone-900 dark:border-white/10">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={onizleme}
                  alt="Seçilen fotoğraf"
                  className="h-56 w-full object-cover object-center"
                />
                <div className="absolute right-2.5 top-2.5 flex items-center gap-1.5">
                  <label
                    htmlFor={kameraInputId}
                    className="cursor-pointer rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm transition hover:bg-black/80 active:scale-95"
                  >
                    Kamera
                  </label>
                  <label
                    htmlFor={galeriInputId}
                    className="cursor-pointer rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm transition hover:bg-black/80 active:scale-95"
                  >
                    Galeri
                  </label>
                </div>
                <div className="absolute inset-x-0 bottom-0 bg-black/65 px-3 py-2 backdrop-blur-sm">
                  <input
                    type="text"
                    maxLength={90}
                    value={kisaNot}
                    onChange={(e) => setKisaNot(e.target.value)}
                    placeholder="Kısa not ekle… (isteğe bağlı, maks. 90 karakter)"
                    className="w-full bg-transparent text-base font-medium text-white placeholder:text-white/70 outline-none sm:text-xs"
                  />
                  <div className="mt-0.5 text-right text-[10px] tabular-nums text-white/65">
                    {kisaNot.length}/90
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2.5">
                  <label
                    htmlFor={kameraInputId}
                    className="flex min-h-[116px] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#1B4332]/25 bg-white p-3 text-center text-[#1B4332] transition hover:border-[#EA580C]/60 hover:bg-orange-50/40 active:scale-[0.98] dark:border-white/20 dark:bg-white/5 dark:text-[#FAF8F5]"
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#EA580C]/15 text-[#EA580C]">
                      <Camera size={20} />
                    </span>
                    <span className="text-xs font-bold">Kameradan Ekle</span>
                  </label>
                  <label
                    htmlFor={galeriInputId}
                    className="flex min-h-[116px] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#1B4332]/25 bg-white p-3 text-center text-[#1B4332] transition hover:border-[#EA580C]/60 hover:bg-orange-50/40 active:scale-[0.98] dark:border-white/20 dark:bg-white/5 dark:text-[#FAF8F5]"
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#1B4332]/10 text-[#1B4332] dark:bg-white/10 dark:text-[#FAF8F5]">
                      <ImagePlus size={20} />
                    </span>
                    <span className="text-xs font-bold">Galeriden Ekle</span>
                  </label>
                </div>
                <p className="text-center text-[11px] text-slate-500 dark:text-stone-400">
                  Otomatik sıkıştırılır (maks. 1080px)
                </p>
              </div>
            )}

            <div>
              <p className="mb-1.5 flex items-center gap-1 text-xs font-bold text-[#1B4332] dark:text-stone-200">
                <Clock size={12} className="text-[#EA580C]" /> Haritada Kalış Süresi (Onaydan itibaren)
              </p>
              <div className="grid grid-cols-4 gap-1.5">
                {SURELER.map((s) => {
                  const secili = sureSaat === s;
                  return (
                    <button
                      key={s}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onPointerDown={(e) => {
                        if (e.pointerType === "touch") e.preventDefault();
                      }}
                      onClick={() => setSureSaat(s)}
                      className={`rounded-full border py-1.5 text-xs font-bold transition active:scale-95 ${
                        secili
                          ? "border-[#EA580C] bg-[#EA580C] text-white shadow-sm"
                          : "border-[#EAE5DC] bg-white text-[#1B4332] hover:bg-stone-50 dark:border-white/10 dark:bg-white/5 dark:text-stone-200"
                      }`}
                    >
                      {s} sa
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <input
                type="text"
                maxLength={40}
                value={gonderenAdi}
                onChange={(e) => setGonderenAdi(e.target.value)}
                placeholder="Adınız (İsteğe bağlı)"
                className="w-full rounded-xl border border-[#EAE5DC] bg-white px-3 py-2 text-base text-[#1B4332] placeholder:text-slate-400 outline-none focus:border-[#EA580C] sm:text-xs dark:border-white/10 dark:bg-white/5 dark:text-[#FAF8F5] dark:placeholder:text-stone-400"
              />
            </div>

            {durum === "hata" && mesaj && (
              <p className="text-xs font-semibold text-red-600 dark:text-red-400">{mesaj}</p>
            )}

            <button
              type="submit"
              disabled={durum === "gonderiliyor"}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#1B4332] py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#143326] active:scale-95 disabled:opacity-60"
            >
              <Send size={15} />
              {durum === "gonderiliyor" ? "Sıkıştırılıyor ve Gönderiliyor…" : "Onaya Gönder"}
            </button>
          </form>
        )}
      </div>
    </div>,
    document.body
  );
}
