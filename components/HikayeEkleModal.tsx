"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { createPortal } from "react-dom";
import { Camera, Image as ImageIcon, LocateFixed, MapPin, Send, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { gorselSikistir } from "@/lib/gorselSikistir";
import { storageGorselSil } from "@/lib/storageSil";
import {
  ACIKLAMA_TELEFON_UYARI,
  metindeTelefonVarMi,
  telefonMaskele,
} from "@/lib/formYardimci";
import KvkkToplulukEtiket from "@/components/KvkkToplulukEtiket";
import { useSwipeToDismiss } from "@/lib/useSwipeToDismiss";
import DragHandle from "@/components/DragHandle";
import FormOnayModal from "@/components/FormOnayModal";
import KarakterSayaci from "@/components/KarakterSayaci";
import { VARSAYILAN_MAHALLE, type MahalleId } from "@/lib/mahalleler";

const MapPicker = dynamic(() => import("@/components/map/MapPicker"), {
  ssr: false,
  loading: () => (
    <div className="flex h-48 items-center justify-center rounded-xl bg-[#FAF8F5] text-xs text-slate-500 dark:bg-white/5 dark:text-stone-300">
      Harita yükleniyor…
    </div>
  ),
});

/**
 * "+ Hikaye Ekle" modalı.
 * Seçilen dikey afişi yüklemeden önce <canvas> üzerinden sıkıştırır (max 1080px, 0.82 kalite)
 * ve hikaye-gorselleri bucket'ına yükleyip onayli=false olarak kaydeder.
 */
export default function HikayeEkleModal({
  onKapat,
  aktifMahalle = VARSAYILAN_MAHALLE,
}: {
  onKapat: () => void;
  aktifMahalle?: MahalleId;
}) {
  const swipe = useSwipeToDismiss(onKapat, true);
  const [baslik, setBaslik] = useState("");
  const [aciklama, setAciklama] = useState("");
  const [whatsappNo, setWhatsappNo] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [konum, setKonum] = useState("");
  const [konumMapsUrl, setKonumMapsUrl] = useState("");
  const [enlem, setEnlem] = useState<number | null>(null);
  const [boylam, setBoylam] = useState<number | null>(null);
  const [haritaAcik, setHaritaAcik] = useState(false);
  const [haritaYuklendi, setHaritaYuklendi] = useState(false);
  const [konumAliniyor, setKonumAliniyor] = useState(false);
  const [konumHata, setKonumHata] = useState("");
  const [dosya, setDosya] = useState<File | null>(null);
  const [onizleme, setOnizleme] = useState<string | null>(null);
  const [durum, setDurum] = useState<"bos" | "gonderiliyor" | "tamam" | "hata">("bos");
  const [mesaj, setMesaj] = useState("");
  const [toplulukKabul, setToplulukKabul] = useState(false);

  const kameraRef = useRef<HTMLInputElement>(null);
  const galeriRef = useRef<HTMLInputElement>(null);
  const geocodeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const geocodeAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      if (geocodeTimerRef.current) clearTimeout(geocodeTimerRef.current);
      if (geocodeAbortRef.current) geocodeAbortRef.current.abort();
    };
  }, []);

  const tersGeokodla = (lat: number, lng: number) => {
    const mapsUrl = `https://www.google.com/maps?q=${lat.toFixed(6)},${lng.toFixed(6)}`;
    setKonumMapsUrl(mapsUrl);
    setKonum("Adres alınıyor...");

    if (geocodeTimerRef.current) clearTimeout(geocodeTimerRef.current);
    if (geocodeAbortRef.current) geocodeAbortRef.current.abort();

    geocodeTimerRef.current = setTimeout(async () => {
      const controller = new AbortController();
      geocodeAbortRef.current = controller;
      const fallback = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${encodeURIComponent(
            lat
          )}&lon=${encodeURIComponent(lng)}&accept-language=tr`,
          { signal: controller.signal }
        );
        if (!res.ok) throw new Error("Nominatim HTTP hatası");
        const data = (await res.json()) as {
          display_name?: string;
          address?: {
            road?: string;
            pedestrian?: string;
            footway?: string;
            path?: string;
            neighbourhood?: string;
            suburb?: string;
            quarter?: string;
            city_district?: string;
            town?: string;
            county?: string;
          };
        };
        if (controller.signal.aborted) return;
        const addr = data?.address;
        const parcalar = [
          addr?.road || addr?.pedestrian || addr?.footway || addr?.path,
          addr?.neighbourhood || addr?.suburb || addr?.quarter,
          addr?.city_district || addr?.town || addr?.county,
        ].filter((p): p is string => Boolean(p && p.trim()));

        const benzersiz = Array.from(new Set(parcalar.map((p) => p.trim())));
        if (benzersiz.length > 0) {
          setKonum(benzersiz.join(", "));
        } else if (data?.display_name) {
          const kisa = data.display_name
            .split(",")
            .slice(0, 3)
            .map((s) => s.trim())
            .filter(Boolean)
            .join(", ");
          setKonum(kisa || fallback);
        } else {
          setKonum(fallback);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setKonum(fallback);
      }
    }, 450);
  };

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

  const konumumuAl = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setKonumHata("Tarayıcınız konum özelliğini desteklemiyor.");
      return;
    }
    setKonumAliniyor(true);
    setKonumHata("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setEnlem(lat);
        setBoylam(lng);
        tersGeokodla(lat, lng);
        setHaritaAcik(false);
        setKonumAliniyor(false);
      },
      (err) => {
        setKonumAliniyor(false);
        setKonumHata(
          err.code === 1
            ? "Konum izni reddedildi. Lütfen tarayıcı izinlerini kontrol edin."
            : "Konum alınamadı, lütfen tekrar deneyin veya haritadan seçin."
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const gonder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dosya) {
      setDurum("hata");
      setMesaj("Lütfen bir dikey afiş veya fotoğraf seçin.");
      return;
    }
    if (metindeTelefonVarMi(baslik) || metindeTelefonVarMi(aciklama)) {
      setDurum("hata");
      setMesaj(ACIKLAMA_TELEFON_UYARI);
      return;
    }
    if (!toplulukKabul) {
      setDurum("hata");
      setMesaj("Lütfen gönderim öncesi onay kutusunu işaretleyin.");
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
        mahalle_id: aktifMahalle,
        baslik: baslik.trim(),
        aciklama: aciklama.trim() || null,
        gorsel_url,
        telefon: null,
        whatsapp_no: whatsappNo.trim() || null,
        link_url: linkUrl.trim() || null,
        konum: konumMapsUrl.trim() || konum.trim() || null,
        onayli: false,
      });

      if (error) {
        await storageGorselSil("hikaye-gorselleri", gorsel_url);
        console.error("[HikayeEkle] Supabase INSERT hatası:", error.message, error);
        setDurum("hata");
        setMesaj("Hikaye gönderilemedi, lütfen tekrar deneyin.");
        return;
      }

      localStorage.setItem("son_hikaye", String(Date.now()));
      setDurum("tamam");
      setBaslik("");
      setAciklama("");
      setWhatsappNo("");
      setLinkUrl("");
      setKonum("");
      setKonumMapsUrl("");
      setEnlem(null);
      setBoylam(null);
      setHaritaAcik(false);
      setKonumHata("");
      setToplulukKabul(false);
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
    <>
      {durum !== "tamam" && (
        <div className="pointer-events-auto fixed inset-0 z-[99990] flex items-end justify-center overscroll-none sm:items-center">
          <div
            aria-hidden="true"
            style={swipe.backdropStyle}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={(e) => {
              e.stopPropagation();
              swipe.dismiss();
            }}
          />
          <div
            {...swipe.sheetProps}
            role="dialog"
            aria-modal="true"
            aria-label="Mahalle Hikayesi Ekle"
            className="relative z-10 max-h-[92vh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-t-3xl border border-[#EAE5DC] bg-[#FAF8F5] p-4 pb-8 pr-3 text-stone-900 shadow-2xl [scrollbar-gutter:stable] sm:rounded-3xl dark:border-white/10 dark:bg-[#16221C] dark:text-[#FAF8F5]"
            onClick={(e) => e.stopPropagation()}
          >
        <DragHandle onClick={swipe.handleClick} className="sm:hidden" />
        <div className="mb-3 flex items-center justify-between px-4">
          <div>
            <h2 className="text-lg font-bold text-[#1B4332] dark:text-[#FAF8F5]">Mahalle Hikayesi Ekle</h2>
            <p className="text-xs text-slate-500 dark:text-stone-300">Onaylandıktan sonra 24 saat boyunca yayında kalır.</p>
          </div>
          <button
            type="button"
            onClick={swipe.dismiss}
            aria-label="Kapat"
            className="rounded-full bg-white p-2 text-[#1B4332] shadow-sm backdrop-blur-sm transition-transform duration-200 active:scale-95 dark:border dark:border-white/15 dark:bg-black/55 dark:text-white dark:hover:bg-black/75"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={gonder} className="space-y-3 rounded-3xl border border-[#EAE5DC] bg-white p-4 shadow-[0_4px_20px_rgba(27,67,50,0.06)] dark:border-white/10 dark:bg-[#111C17]/70">
          <div>
            <input
              className={girdi}
              placeholder="Başlık / İşletme Adı * (örn. Kafe, Etkinlik, Duyuru)"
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
              <div className="relative mt-2.5 flex items-center justify-center overflow-hidden rounded-2xl border border-white/15 bg-[#0F1419] p-2.5 shadow-inner">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={onizleme}
                  alt="Hikaye önizlemesi"
                  className="mx-auto h-auto max-h-64 w-auto max-w-full rounded-xl object-contain"
                />
                <button
                  type="button"
                  onClick={() => dosyaSec(null)}
                  aria-label="Fotoğrafı kaldır"
                  className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-md transition hover:bg-white/25 active:scale-95"
                >
                  <X size={16} />
                </button>
              </div>
            )}
          </div>

          <input
            type="tel"
            inputMode="numeric"
            maxLength={14}
            className={girdi}
            placeholder="WhatsApp (05XX XXX XX XX) (opsiyonel)"
            value={whatsappNo}
            onChange={(e) => setWhatsappNo(telefonMaskele(e.target.value))}
          />
          <input
            className={girdi}
            placeholder="Instagram / Web Linki (opsiyonel)"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
          />
          <div className="space-y-2">
            <input
              className={girdi}
              placeholder="Adres veya Maps linki (opsiyonel)"
              maxLength={150}
              value={konum}
              onChange={(e) => {
                if (geocodeTimerRef.current) clearTimeout(geocodeTimerRef.current);
                if (geocodeAbortRef.current) geocodeAbortRef.current.abort();
                setKonumMapsUrl("");
                setKonum(e.target.value);
              }}
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={konumumuAl}
                disabled={konumAliniyor}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-full border border-[#EAE5DC] bg-[#FAF8F5] px-3 py-2 text-xs font-semibold text-[#1B4332] transition-transform duration-200 active:scale-95 disabled:opacity-60 dark:border-white/10 dark:bg-[#16221C] dark:text-[#FAF8F5]"
              >
                <LocateFixed size={14} className="shrink-0 text-[#EA580C]" />
                {konumAliniyor ? "Alınıyor..." : "Konumumu Al"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setKonumHata("");
                  setHaritaYuklendi(true);
                  setHaritaAcik((v) => !v);
                }}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-full border border-[#EAE5DC] bg-[#FAF8F5] px-3 py-2 text-xs font-semibold text-[#1B4332] transition-transform duration-200 active:scale-95 dark:border-white/10 dark:bg-[#16221C] dark:text-[#FAF8F5]"
              >
                <MapPin size={14} className="shrink-0 text-[#1B4332] dark:text-emerald-400" />
                Haritadan Seç
              </button>
            </div>
            {konumHata && (
              <p className="text-[11px] font-medium text-acil">{konumHata}</p>
            )}
            <div
              aria-hidden={!haritaAcik}
              className={`grid transition-all duration-300 ease-in-out ${
                haritaAcik
                  ? "grid-rows-[1fr] opacity-100"
                  : "pointer-events-none !mt-0 grid-rows-[0fr] opacity-0"
              }`}
            >
              <div className="overflow-hidden">
                {haritaYuklendi && (
                  <div className="space-y-2 rounded-2xl border border-[#EAE5DC] bg-[#FAF8F5] p-2.5 dark:border-white/10 dark:bg-[#16221C]">
                    <div className="flex items-center justify-between gap-2 px-0.5">
                      <p className="text-[11px] text-slate-600 dark:text-stone-300">
                        Haritayı kaydırarak kırmızı iğneyi konumun üzerine getirin.
                      </p>
                    </div>
                    <MapPicker
                      enlem={enlem}
                      boylam={boylam}
                      yukseklik="h-48"
                      merkezPinModu
                      onSec={(la, lo) => {
                        const lat = Number(la.toFixed(6));
                        const lng = Number(lo.toFixed(6));
                        setEnlem(lat);
                        setBoylam(lng);
                        tersGeokodla(lat, lng);
                        setKonumHata("");
                      }}
                    />
                    <div className="flex items-center justify-between gap-2 px-0.5">
                      <span className="text-[11px] font-medium text-slate-500 dark:text-stone-400">
                        {enlem != null && boylam != null
                          ? `Seçilen: ${enlem.toFixed(4)}, ${boylam.toFixed(4)}`
                          : "Konum seçmek için haritayı kaydırın"}
                      </span>
                      <button
                        type="button"
                        onClick={() => setHaritaAcik(false)}
                        className="rounded-full bg-[#1B4332] px-3 py-1 text-[11px] font-semibold text-white transition active:scale-95"
                      >
                        Tamam
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-2 rounded-xl border border-[#EAE5DC] bg-[#FAF8F5] px-3 py-2 text-[11px] leading-snug text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-stone-200">
            <input
              type="checkbox"
              required
              checked={toplulukKabul}
              onChange={(e) => setToplulukKabul(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-[#1B4332]"
            />
            <KvkkToplulukEtiket />
          </label>

          <button
            type="submit"
            disabled={durum === "gonderiliyor" || !toplulukKabul}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#1B4332] py-2.5 text-sm font-semibold text-white transition-transform duration-200 hover:bg-[#143326] active:scale-95 disabled:opacity-60"
          >
            <Send size={15} /> {durum === "gonderiliyor" ? "Sıkıştırılıyor ve Gönderiliyor…" : "Hikayeyi Gönder"}
          </button>

          {durum === "hata" && <p className="text-xs font-medium text-acil">{mesaj}</p>}
        </form>
        </div>
        </div>
      )}
      <FormOnayModal
        acik={durum === "tamam"}
        baslik="Hikayeniz Onaya Gönderildi"
        aciklama="Yönetici onayının ardından 24 saat boyunca Mahalle Hikayeleri'nde yayınlanacaktır."
        onKapat={() => {
          setDurum("bos");
          swipe.dismiss();
        }}
      />
    </>,
    document.body
  );
}
