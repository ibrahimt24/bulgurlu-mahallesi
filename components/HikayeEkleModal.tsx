"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Camera, Image as ImageIcon, Send, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { gorselSikistir } from "@/lib/gorselSikistir";
import { telefonMaskele } from "@/lib/formYardimci";
import { useSwipeToDismiss } from "@/lib/useSwipeToDismiss";
import DragHandle from "@/components/DragHandle";
import KarakterSayaci from "@/components/KarakterSayaci";

/**
 * "+ Hikaye Ekle" modalı.
 * Seçilen dikey afişi yüklemeden önce <canvas> üzerinden sıkıştırır (max 1080px, 0.82 kalite)
 * ve hikaye-gorselleri bucket'ına yükleyip onayli=false olarak kaydeder.
 */
export default function HikayeEkleModal({ onKapat }: { onKapat: () => void }) {
  const swipe = useSwipeToDismiss(onKapat, true);
  const [baslik, setBaslik] = useState("");
  const [aciklama, setAciklama] = useState("");
  const [telefon, setTelefon] = useState("");
  const [whatsappNo, setWhatsappNo] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [dosya, setDosya] = useState<File | null>(null);
  const [onizleme, setOnizleme] = useState<string | null>(null);
  const [durum, setDurum] = useState<"bos" | "gonderiliyor" | "tamam" | "hata">("bos");
  const [mesaj, setMesaj] = useState("");

  const kameraRef = useRef<HTMLInputElement>(null);
  const galeriRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    const prevOverscroll = document.body.style.overscrollBehavior;
    const prevTouchAction = document.body.style.touchAction;
    document.body.style.overflow = "hidden";
    document.body.style.overscrollBehavior = "contain";
    document.body.style.touchAction = "none";
    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.overscrollBehavior = prevOverscroll;
      document.body.style.touchAction = prevTouchAction;
    };
  }, []);

  useEffect(() => {
    if (!dosya) {
      setOnizleme(null);
      return;
    }
    const url = URL.createObjectURL(dosya);
    setOnizleme(url);
    return () => URL.revokeObjectURL(url);
  }, [dosya]);

  const dosyaSec = (f: File | null) => {
    setDosya(f);
    if (kameraRef.current) kameraRef.current.value = "";
    if (galeriRef.current) galeriRef.current.value = "";
  };

  const gonder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dosya) {
      setDurum("hata");
      setMesaj("Lütfen bir dikey afiş veya fotoğraf seçin.");
      return;
    }
    const son = Number(localStorage.getItem("son_hikaye") || 0);
    if (Date.now() - son < 60_000) {
      setDurum("hata");
      setMesaj("Lütfen bir dakika sonra tekrar deneyin.");
      return;
    }

    setDurum("gonderiliyor");
    setMesaj("");

    try {
      const sikisik = await gorselSikistir(dosya, 1080, 0.82);
      const uzanti = sikisik.name.split(".").pop() || "webp";
      const yol = `${crypto.randomUUID()}.${uzanti}`;
      const supabase = createClient();

      const { error: yukleHata } = await supabase.storage
        .from("hikaye-gorselleri")
        .upload(yol, sikisik, { contentType: sikisik.type || "image/webp" });
      if (yukleHata) {
        console.error("[HikayeEkle] Storage yükleme hatası:", yukleHata.message, yukleHata);
        setDurum("hata");
        setMesaj("Görsel yüklenemedi; hikaye-gorselleri depolama alanını kontrol edin.");
        return;
      }

      const gorsel_url = supabase.storage
        .from("hikaye-gorselleri")
        .getPublicUrl(yol).data.publicUrl;

      const { error } = await supabase.from("mahalle_hikayeleri").insert({
        baslik: baslik.trim(),
        aciklama: aciklama.trim() || null,
        gorsel_url,
        telefon: telefon.trim() || null,
        whatsapp_no: whatsappNo.trim() || null,
        link_url: linkUrl.trim() || null,
        onayli: false,
      });

      if (error) {
        console.error("[HikayeEkle] Supabase INSERT hatası:", error.message, error);
        setDurum("hata");
        setMesaj("Hikaye gönderilemedi, lütfen tekrar deneyin.");
        return;
      }

      localStorage.setItem("son_hikaye", String(Date.now()));
      setDurum("tamam");
      setBaslik("");
      setAciklama("");
      setTelefon("");
      setWhatsappNo("");
      setLinkUrl("");
      dosyaSec(null);
    } catch (err) {
      console.error("[HikayeEkle] Beklenmeyen hata:", err instanceof Error ? err.message : err, err);
      setDurum("hata");
      setMesaj("Beklenmeyen bir hata oluştu.");
    }
  };

  const girdi =
    "w-full rounded-2xl border border-[#EAE5DC] bg-white px-3.5 py-2 text-sm text-stone-900 outline-none focus:border-[#EA580C] dark:border-white/10 dark:bg-[#111C17] dark:text-[#FAF8F5] dark:placeholder:text-stone-400";

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      style={swipe.backdropStyle}
      className="pointer-events-auto fixed inset-0 z-[99999] flex touch-none items-end justify-center overscroll-none bg-black/60 backdrop-blur-sm sm:items-center"
      onClick={(e) => {
        e.stopPropagation();
        swipe.dismiss();
      }}
    >
      <div
        {...swipe.sheetProps}
        role="dialog"
        aria-modal="true"
        aria-label="Mahalle Hikayesi Ekle"
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-t-3xl border border-[#EAE5DC] bg-[#FAF8F5] p-4 pb-8 text-stone-900 shadow-2xl sm:rounded-3xl dark:border-white/10 dark:bg-[#16221C] dark:text-[#FAF8F5]"
        onClick={(e) => e.stopPropagation()}
      >
        <DragHandle onClick={swipe.handleClick} className="sm:hidden" />
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#1B4332] dark:text-[#FAF8F5]">Mahalle Hikayesi Ekle</h2>
            <p className="text-xs text-slate-500 dark:text-stone-300">Onaylandıktan sonra 24 saat boyunca yayında kalır.</p>
          </div>
          <button
            type="button"
            onClick={swipe.dismiss}
            aria-label="Kapat"
            className="rounded-full bg-white p-2 text-[#1B4332] shadow-sm transition-transform duration-200 active:scale-95 dark:bg-white/10 dark:text-[#FAF8F5]"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={gonder} className="space-y-3 rounded-3xl border border-[#EAE5DC] bg-white p-4 shadow-[0_4px_20px_rgba(27,67,50,0.06)] dark:border-white/10 dark:bg-[#111C17]/70">
          <div>
            <input
              className={girdi}
              placeholder="Başlık / İşletme Adı * (örn. Mâhi Atölye)"
              maxLength={70}
              required
              value={baslik}
              onChange={(e) => setBaslik(e.target.value)}
            />
            <KarakterSayaci uzunluk={baslik.length} sinir={70} />
          </div>
          <div>
            <textarea
              className={girdi}
              placeholder="Kısa açıklama veya etkinlik notu (opsiyonel)"
              maxLength={400}
              rows={2}
              value={aciklama}
              onChange={(e) => setAciklama(e.target.value)}
            />
            <KarakterSayaci uzunluk={aciklama.length} sinir={400} />
          </div>

          {/* Dikey Afiş / Fotoğraf (Kamera + Galeri) */}
          <div>
            <p className="mb-1.5 text-xs font-bold text-slate-600">
              Dikey Afiş / Fotoğraf * <span className="font-normal text-slate-400">(Otomatik optimize edilir)</span>
            </p>
            <input
              ref={kameraRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => dosyaSec(e.target.files?.[0] ?? null)}
            />
            <input
              ref={galeriRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => dosyaSec(e.target.files?.[0] ?? null)}
            />
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => kameraRef.current?.click()}
                className="flex items-center justify-center gap-1.5 rounded-full border border-[#EAE5DC] bg-[#FAF8F5] py-2.5 text-xs font-semibold text-[#1B4332] transition-transform duration-200 active:scale-95 dark:border-white/10 dark:bg-[#16221C] dark:text-[#FAF8F5]"
              >
                <Camera size={15} className="text-[#EA580C]" /> Kamera ile Çek
              </button>
              <button
                type="button"
                onClick={() => galeriRef.current?.click()}
                className="flex items-center justify-center gap-1.5 rounded-full border border-[#EAE5DC] bg-[#FAF8F5] py-2.5 text-xs font-semibold text-[#1B4332] transition-transform duration-200 active:scale-95 dark:border-white/10 dark:bg-[#16221C] dark:text-[#FAF8F5]"
              >
                <ImageIcon size={15} className="text-[#1B4332] dark:text-[#FAF8F5]" /> Galeriden Seç
              </button>
            </div>

            {onizleme && (
              <div className="relative mt-2.5 overflow-hidden rounded-2xl border border-[#EAE5DC] bg-[#FAF8F5]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={onizleme} alt="Hikaye önizlemesi" className="mx-auto max-h-56 w-auto object-contain" />
                <button
                  type="button"
                  onClick={() => dosyaSec(null)}
                  aria-label="Fotoğrafı kaldır"
                  className="absolute right-2 top-2 rounded-full bg-[#1B4332]/85 p-1.5 text-white shadow transition-transform duration-200 active:scale-95"
                >
                  <X size={14} />
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input
              type="tel"
              inputMode="numeric"
              maxLength={14}
              className={girdi}
              placeholder="Telefon (05XX XXX XX XX)"
              value={telefon}
              onChange={(e) => setTelefon(telefonMaskele(e.target.value))}
            />
            <input
              type="tel"
              inputMode="numeric"
              maxLength={14}
              className={girdi}
              placeholder="WhatsApp (05XX XXX XX XX)"
              value={whatsappNo}
              onChange={(e) => setWhatsappNo(telefonMaskele(e.target.value))}
            />
          </div>
          <input
            className={girdi}
            placeholder="Instagram / Web Linki (opsiyonel)"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
          />

          <button
            type="submit"
            disabled={durum === "gonderiliyor"}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#1B4332] py-2.5 text-sm font-semibold text-white transition-transform duration-200 hover:bg-[#143326] active:scale-95 disabled:opacity-60"
          >
            <Send size={15} /> {durum === "gonderiliyor" ? "Sıkıştırılıyor ve Gönderiliyor…" : "Hikayeyi Gönder"}
          </button>

          {durum === "tamam" && (
            <p className="rounded-xl border border-orange-200 bg-orange-50 p-3 text-xs font-medium leading-relaxed text-orange-800">
              Paylaşımınız alındı; yönetici onayının ardından 24 saat boyunca Mahalle Hikayeleri&apos;nde yayınlanacaktır.
            </p>
          )}
          {durum === "hata" && <p className="text-xs font-medium text-acil">{mesaj}</p>}
        </form>
      </div>
    </div>,
    document.body
  );
}
