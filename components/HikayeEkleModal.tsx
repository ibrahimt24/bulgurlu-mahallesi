"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Image as ImageIcon, Send, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { gorselSikistir } from "@/lib/gorselSikistir";

/**
 * "+ Hikaye Ekle" modalı.
 * Seçilen dikey afişi yüklemeden önce <canvas> üzerinden sıkıştırır (max 1080px, 0.82 kalite)
 * ve hikaye-gorselleri bucket'ına yükleyip onayli=false olarak kaydeder.
 */
export default function HikayeEkleModal({ onKapat }: { onKapat: () => void }) {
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
    "w-full rounded-2xl border border-[#EAE5DC] bg-white px-3.5 py-2 text-sm text-[#1B4332] outline-none focus:border-[#EA580C]";

  return (
    <div
      className="fixed inset-0 z-[3400] flex items-end justify-center bg-black/55 sm:items-center"
      onClick={onKapat}
    >
      <div
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-[#FAF8F5] p-4 pb-8 shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-slate-300 sm:hidden" />
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#1B4332]">Mahalle Hikayesi Ekle</h2>
            <p className="text-xs text-slate-500">Onaylandıktan sonra 24 saat boyunca yayında kalır.</p>
          </div>
          <button
            type="button"
            onClick={onKapat}
            aria-label="Kapat"
            className="rounded-full bg-white p-2 text-[#1B4332] shadow-sm transition-transform duration-200 active:scale-95"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={gonder} className="space-y-3 rounded-3xl border border-[#EAE5DC] bg-white p-4 shadow-[0_4px_20px_rgba(27,67,50,0.06)]">
          <input
            className={girdi}
            placeholder="Başlık / İşletme Adı * (örn. Mâhi Atölye)"
            required
            value={baslik}
            onChange={(e) => setBaslik(e.target.value)}
          />
          <textarea
            className={girdi}
            placeholder="Kısa açıklama veya etkinlik notu (opsiyonel)"
            rows={2}
            value={aciklama}
            onChange={(e) => setAciklama(e.target.value)}
          />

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
                className="flex items-center justify-center gap-1.5 rounded-full border border-[#EAE5DC] bg-[#FAF8F5] py-2.5 text-xs font-semibold text-[#1B4332] transition-transform duration-200 active:scale-95"
              >
                <Camera size={15} className="text-[#EA580C]" /> Kamera ile Çek
              </button>
              <button
                type="button"
                onClick={() => galeriRef.current?.click()}
                className="flex items-center justify-center gap-1.5 rounded-full border border-[#EAE5DC] bg-[#FAF8F5] py-2.5 text-xs font-semibold text-[#1B4332] transition-transform duration-200 active:scale-95"
              >
                <ImageIcon size={15} className="text-[#1B4332]" /> Galeriden Seç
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

          <div className="grid grid-cols-2 gap-2">
            <input
              className={girdi}
              placeholder="Telefon (opsiyonel)"
              value={telefon}
              onChange={(e) => setTelefon(e.target.value)}
            />
            <input
              className={girdi}
              placeholder="WhatsApp (905...)"
              value={whatsappNo}
              onChange={(e) => setWhatsappNo(e.target.value)}
            />
          </div>
          <input
            className={girdi}
            placeholder="Instagram / Web Linki (opsiyonel)"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
          />

          <button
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
    </div>
  );
}
