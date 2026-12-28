"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Camera, ImagePlus, Send, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  ACIKLAMA_TELEFON_UYARI,
  metindeTelefonVarMi,
  telefonMaskele,
} from "@/lib/formYardimci";
import KvkkToplulukEtiket from "@/components/KvkkToplulukEtiket";
import { gorselSikistir } from "@/lib/gorselSikistir";
import { storageGorselleriSil } from "@/lib/storageSil";
import type { GordumHedef, IlanMesajiTuru } from "@/lib/types";
import KarakterSayaci from "@/components/KarakterSayaci";
import FormOnayModal from "@/components/FormOnayModal";
import { VARSAYILAN_MAHALLE, type MahalleId } from "@/lib/mahalleler";

function getCihazId(): string {
  if (typeof window === "undefined") return "";
  let id = localStorage.getItem("cihaz_id");
  if (!id) {
    id =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `cihaz-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem("cihaz_id", id);
  }
  return id;
}

export default function GordumForm({
  hedef,
  onBasariliKapat,
  aktifMahalle = VARSAYILAN_MAHALLE,
}: {
  hedef: GordumHedef;
  onBasariliKapat?: () => void;
  aktifMahalle?: MahalleId;
}) {
  const [mesaj, setMesaj] = useState("");
  const [adSoyad, setAdSoyad] = useState("");
  const [iletisim, setIletisim] = useState("");
  const [dosyalar, setDosyalar] = useState<File[]>([]);
  const [onizlemeler, setOnizlemeler] = useState<string[]>([]);
  const [durum, setDurum] = useState<"bos" | "gonderiliyor" | "tamam" | "hata">("bos");
  const [hata, setHata] = useState("");
  const [toplulukKabul, setToplulukKabul] = useState(false);
  const gonderiliyorRef = useRef(false);
  const kameraId = useId();
  const galeriId = useId();
  const fotoIzinli = hedef.tur !== "sahiplendirme" && hedef.tur !== "satilik_araniyor";

  useEffect(() => {
    const urller = dosyalar.map((d) => URL.createObjectURL(d));
    setOnizlemeler(urller);
    return () => {
      for (const u of urller) URL.revokeObjectURL(u);
    };
  }, [dosyalar]);

  const dosyaEkle = (yeni: FileList | null) => {
    if (!yeni || yeni.length === 0) return;
    setDosyalar((prev) => [...prev, ...Array.from(yeni)].slice(0, 3));
  };

  const gonder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (gonderiliyorRef.current) return;
    const son = Number(localStorage.getItem("son_gordum") || 0);
    if (Date.now() - son < 30_000) {
      setDurum("hata");
      setHata("Lütfen 30 saniye sonra tekrar deneyin.");
      return;
    }
    if (!mesaj.trim()) return;
    if (metindeTelefonVarMi(mesaj)) {
      setDurum("hata");
      setHata(ACIKLAMA_TELEFON_UYARI);
      return;
    }
    if (!toplulukKabul) {
      setDurum("hata");
      setHata("Lütfen gönderim öncesi onay kutusunu işaretleyin.");
      return;
    }
    gonderiliyorRef.current = true;
    setDurum("gonderiliyor");
    setHata("");

    try {
      const duzeltmeMi =
        hedef.tur === "kaza" || hedef.tur === "trafik" || hedef.tur === "etkinlik";
      const mesajTuru: IlanMesajiTuru =
        hedef.tur === "sahiplendirme"
          ? "sahiplendirme_iletisimi"
          : duzeltmeMi
            ? "duzeltme_bildirimi"
            : "gordum_bilgi";

      const anaIlanId = hedef.key.startsWith("kb-") ? hedef.key.slice(3) : hedef.key;
      const supabase = createClient();
      const yuklenenUrller: string[] = [];

      if (fotoIzinli && dosyalar.length > 0) {
        for (const f of dosyalar.slice(0, 3)) {
          let sikisik = f;
          try {
            sikisik = await gorselSikistir(f, 1080, 0.82);
          } catch {
            const heicMi = /\.(heic|heif)$/i.test(f.name) || /image\/hei(c|f)/i.test(f.type);
            if (heicMi) {
              if (yuklenenUrller.length > 0) {
                await storageGorselleriSil("ihbar-gorselleri", yuklenenUrller);
              }
              setDurum("hata");
              setHata("Bu fotoğraf formatı desteklenmiyor, lütfen JPG veya PNG seçin.");
              return;
            }
          }
          const uzanti = sikisik.name.split(".").pop() || "webp";
          const benzersizId =
            typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
              ? crypto.randomUUID()
              : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
          const yol = `mesajlar/${benzersizId}.${uzanti}`;
          const { error: yukleHata } = await supabase.storage
            .from("ihbar-gorselleri")
            .upload(yol, sikisik, { contentType: sikisik.type || "image/webp" });
          if (yukleHata) {
            if (yuklenenUrller.length > 0) {
              await storageGorselleriSil("ihbar-gorselleri", yuklenenUrller);
            }
            setDurum("hata");
            setHata("Fotoğraf yüklenemedi, lütfen tekrar deneyin.");
            return;
          }
          yuklenenUrller.push(
            supabase.storage.from("ihbar-gorselleri").getPublicUrl(yol).data.publicUrl
          );
        }
      }

      const { error } = await supabase.from("ilan_mesajlari").insert({
        mahalle_id: aktifMahalle,
        ana_ihbar_id: anaIlanId,
        ilan_turu: hedef.tur,
        mesaj_turu: mesajTuru,
        mesaj: mesaj.trim(),
        gonderen_ad: adSoyad.trim() || null,
        gonderen_iletisim: iletisim.trim() || null,
        fotograflar: yuklenenUrller,
        cihaz_id: getCihazId(),
        okundu_mu: false,
      });

      if (error) {
        if (yuklenenUrller.length > 0) {
          await storageGorselleriSil("ihbar-gorselleri", yuklenenUrller);
        }
        setDurum("hata");
        setHata("Bilgi gönderilemedi, lütfen tekrar deneyin.");
        return;
      }
      localStorage.setItem("son_gordum", String(Date.now()));
      setDurum("tamam");
      setMesaj("");
      setAdSoyad("");
      setIletisim("");
      setDosyalar([]);
      setToplulukKabul(false);
    } finally {
      gonderiliyorRef.current = false;
    }
  };

  const girdi = "w-full rounded-2xl border border-[#EAE5DC] bg-white px-3.5 py-2.5 text-base text-[#1B4332] outline-none focus:border-[#EA580C] sm:text-sm dark:border-white/10 dark:bg-white/5 dark:text-[#FAF8F5]";

  const duzeltmeMi =
    hedef.tur === "kaza" || hedef.tur === "trafik" || hedef.tur === "etkinlik";
  const placeholderMetni =
    hedef.tur === "sahiplendirme"
      ? "Kendinizden ve yaşam koşullarınızdan kısaca bahsedin... *"
      : hedef.tur === "satilik_araniyor"
        ? "İlanla ilgili sorunuzu veya iletişim bilginizi yazın... *"
        : hedef.tur === "bulunan_hayvan"
          ? "Ayırt edici özellik, isim veya tasma bilgisi yazın... *"
          : hedef.tur === "bulunan_esya"
            ? "Eşyanın size ait olduğunu gösteren detayları yazın... *"
            : duzeltmeMi
              ? "Düzeltme notu yazın (ör. Saat 19:00 yerine 20:00 olacak veya iptal)... *"
              : "Nerede, ne zaman gördünüz? Kısa bilgi yazın... *";

  const konumTemiz = (hedef.konum ?? "").trim();
  const ozetTemiz = (hedef.ozet ?? "").trim();
  const ozetGoster = Boolean(ozetTemiz && ozetTemiz !== konumTemiz);
  const satirIdx = ozetGoster ? ozetTemiz.indexOf("\n") : -1;
  const ilkSatir = satirIdx !== -1 ? ozetTemiz.slice(0, satirIdx).trim() : "";
  const baslikVar = satirIdx !== -1 && ilkSatir.length > 0 && ilkSatir.length <= 70;
  const ozetBaslik = baslikVar ? ilkSatir : "";
  const ozetDevam = baslikVar ? ozetTemiz.slice(satirIdx + 1).trim() : ozetTemiz;

  return (
    <>
      <form onSubmit={gonder} className="space-y-3 rounded-3xl border border-[#EAE5DC] bg-white p-3 shadow-[0_4px_20px_rgba(27,67,50,0.06)] dark:border-white/10 dark:bg-[#16221C]">
        {(konumTemiz || ozetGoster) && (
          <div className="rounded-2xl border border-[#EAE5DC] bg-[#FAF8F5] px-2.5 py-2.5 text-sm leading-relaxed text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-stone-300">
            {konumTemiz && (
              <p className="text-sm font-bold text-[#1B4332] dark:text-[#FAF8F5]">{konumTemiz}</p>
            )}
            {ozetGoster && (
              <div className="mt-1.5 max-h-28 overflow-y-auto break-words [overflow-wrap:anywhere] pr-1.5 [scrollbar-gutter:stable]">
                {ozetBaslik && (
                  <p className="w-full font-semibold text-slate-900 dark:text-[#FAF8F5]">{ozetBaslik}</p>
                )}
                {ozetDevam && (
                  <p className={`${ozetBaslik ? "mt-0.5 " : ""}w-full whitespace-pre-line text-[13px] leading-snug text-slate-700 dark:text-stone-300`}>
                    {ozetDevam}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
        <div>
          <textarea
            className={girdi}
            rows={3}
            maxLength={400}
            required
            placeholder={placeholderMetni}
            value={mesaj}
            onChange={(e) => setMesaj(e.target.value)}
          />
          <KarakterSayaci uzunluk={mesaj.length} sinir={400} />
        </div>
        {fotoIzinli && (
          <div className="space-y-2">
            <p className="text-sm font-semibold text-[#1B4332] dark:text-[#FAF8F5]">
              Fotoğraf Ekle (Opsiyonel)
            </p>
            <input
              id={kameraId}
              type="file"
              accept="image/*"
              capture="environment"
              disabled={dosyalar.length >= 3}
              className="sr-only"
              onChange={(e) => {
                dosyaEkle(e.target.files);
                e.target.value = "";
              }}
            />
            <input
              id={galeriId}
              type="file"
              accept="image/*"
              multiple
              disabled={dosyalar.length >= 3}
              className="sr-only"
              onChange={(e) => {
                dosyaEkle(e.target.files);
                e.target.value = "";
              }}
            />
            <div className="grid grid-cols-2 gap-2.5">
              <label
                htmlFor={kameraId}
                className={`btn-bevel-light flex min-w-0 items-center justify-center gap-1.5 rounded-full border border-[#EAE5DC] bg-white px-2.5 py-2.5 text-[13px] font-semibold text-[#1B4332] hover:bg-stone-50 dark:border-white/12 dark:bg-white/8 dark:text-[#FAF8F5] dark:hover:bg-white/12 ${
                  dosyalar.length >= 3 ? "pointer-events-none opacity-50" : "cursor-pointer"
                }`}
              >
                <Camera size={15} className="shrink-0 text-[#EA580C]" />
                <span className="truncate whitespace-nowrap">Kamera ile Çek</span>
              </label>
              <label
                htmlFor={galeriId}
                className={`btn-bevel-light flex min-w-0 items-center justify-center gap-1.5 rounded-full border border-[#EAE5DC] bg-white px-2.5 py-2.5 text-[13px] font-semibold text-[#1B4332] hover:bg-stone-50 dark:border-white/12 dark:bg-white/8 dark:text-[#FAF8F5] dark:hover:bg-white/12 ${
                  dosyalar.length >= 3 ? "pointer-events-none opacity-50" : "cursor-pointer"
                }`}
              >
                <ImagePlus size={15} className="shrink-0 text-[#1B4332] dark:text-emerald-300" />
                <span className="truncate whitespace-nowrap">Galeriden Seç</span>
              </label>
            </div>
            <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-stone-400">
              <span>En fazla 3 fotoğraf ekleyebilirsiniz.</span>
              <span className="shrink-0 tabular-nums">{dosyalar.length} / 3</span>
            </div>
            {onizlemeler.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {onizlemeler.map((src, i) => (
                  <div
                    key={src}
                    className="relative h-16 w-16 overflow-hidden rounded-xl border border-[#EAE5DC] bg-stone-100 dark:border-white/10 dark:bg-white/5"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt={`Seçilen ${i + 1}`} className="h-full w-full object-cover" />
                    <button
                      type="button"
                      aria-label="Fotoğrafı kaldır"
                      onClick={() => setDosyalar((prev) => prev.filter((_, idx) => idx !== i))}
                      className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/70 text-white transition hover:bg-black"
                    >
                      <X size={11} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        <input
          type="text"
          maxLength={50}
          className={girdi}
          placeholder="Ad Soyad (İsteğe bağlı)"
          value={adSoyad}
          onChange={(e) => setAdSoyad(e.target.value)}
        />
        <input
          type="tel"
          inputMode="numeric"
          maxLength={14}
          className={girdi}
          placeholder="Telefon (05XX XXX XX XX)"
          value={iletisim}
          onChange={(e) => setIletisim(telefonMaskele(e.target.value))}
        />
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
          disabled={durum === "gonderiliyor" || !toplulukKabul}
          className="btn-bevel-solid flex w-full items-center justify-center gap-2 rounded-full bg-[#1B4332] py-2.5 text-sm font-semibold text-white hover:bg-[#143326] disabled:opacity-60"
        >
          <Send size={15} /> {durum === "gonderiliyor" ? "Gönderiliyor…" : "Yöneticiye İlet"}
        </button>
        {durum === "hata" && <p className="text-sm font-medium text-acil">{hata}</p>}
      </form>
      <FormOnayModal
        acik={durum === "tamam"}
        baslik={duzeltmeMi ? "Düzeltme Talebiniz İletildi" : "Bilginiz İletildi"}
        aciklama={
          duzeltmeMi
            ? "Düzeltme notunuz yöneticiye iletildi. İncelendikten sonra güncellenecektir."
            : "Bilginiz yöneticiye iletildi. Desteğiniz için teşekkürler!"
        }
        onKapat={() => {
          setDurum("bos");
          onBasariliKapat?.();
        }}
      />
    </>
  );
}
