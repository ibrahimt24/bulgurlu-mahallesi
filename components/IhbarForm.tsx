"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Image as ImageIcon, Send, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { IHBAR_TURU_BILGI, KAYIP_BULUNAN_TURLERI, type IhbarTuru } from "@/lib/types";

function cihazId(): string {
  let id = localStorage.getItem("cihaz_id");
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem("cihaz_id", id);
  }
  return id;
}

export default function IhbarForm({
  varsayilanTur = "genel",
  sadeceKayipBulunan = false,
}: {
  varsayilanTur?: IhbarTuru;
  sadeceKayipBulunan?: boolean;
}) {
  const [tur, setTur] = useState<IhbarTuru>(varsayilanTur);
  const [ad, setAd] = useState("");
  const [iletisim, setIletisim] = useState("");
  const [telefonPaylas, setTelefonPaylas] = useState(false);
  const [sokak, setSokak] = useState("");
  const [aciklama, setAciklama] = useState("");
  const [dosya, setDosya] = useState<File | null>(null);
  const [onizleme, setOnizleme] = useState<string | null>(null);
  const [durum, setDurum] = useState<"bos" | "gonderiliyor" | "tamam" | "hata">("bos");
  const [mesaj, setMesaj] = useState("");

  const kameraRef = useRef<HTMLInputElement>(null);
  const galeriRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setTur(varsayilanTur);
  }, [varsayilanTur]);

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
    const son = Number(localStorage.getItem("son_ihbar") || 0);
    if (Date.now() - son < 60_000) {
      setDurum("hata");
      setMesaj("Lütfen bir dakika sonra tekrar deneyin.");
      return;
    }
    setDurum("gonderiliyor");
    setMesaj("");
    const supabase = createClient();
    let gorsel_url: string | null = null;

    if (dosya) {
      const uzanti = dosya.name.split(".").pop() || "jpg";
      const yol = `${crypto.randomUUID()}.${uzanti}`;
      const { error } = await supabase.storage.from("ihbar-gorselleri").upload(yol, dosya);
      if (error) {
        setDurum("hata");
        setMesaj("Fotoğraf yüklenemedi.");
        return;
      }
      gorsel_url = supabase.storage.from("ihbar-gorselleri").getPublicUrl(yol).data.publicUrl;
    }

    const { error } = await supabase.from("ihbarlar").insert({
      tur,
      gonderen_ad: ad || null,
      gonderen_iletisim: iletisim.trim() || null,
      telefon_paylas: telefonPaylas && Boolean(iletisim.trim()),
      sokak_adi: sokak,
      aciklama,
      gorsel_url,
      cihaz_id: cihazId(),
      durum: "bekliyor",
    });

    if (error) {
      setDurum("hata");
      setMesaj("Gönderilemedi, tekrar deneyin.");
      return;
    }
    localStorage.setItem("son_ihbar", String(Date.now()));
    setDurum("tamam");
    setAd("");
    setIletisim("");
    setTelefonPaylas(false);
    setSokak("");
    setAciklama("");
    dosyaSec(null);
  };

  const secenekler: IhbarTuru[] = sadeceKayipBulunan
    ? KAYIP_BULUNAN_TURLERI
    : ["genel", ...KAYIP_BULUNAN_TURLERI];

  const girdi = "w-full rounded-xl border border-gumus-koyu bg-white px-3 py-2 text-sm text-lacivert outline-none focus:border-vurgu";

  return (
    <form onSubmit={gonder} className="space-y-3 rounded-2xl bg-white p-4 shadow-sm">
      <div>
        <p className="mb-1.5 text-xs font-bold text-slate-600">Bildirim / İlan Türü</p>
        <div className="flex flex-wrap gap-1.5">
          {secenekler.map((t) => {
            const bilgi = IHBAR_TURU_BILGI[t];
            const secili = tur === t;
            const aktifStil =
              t === "kayip_hayvan" || t === "kayip_esya"
                ? "border-acil bg-acil text-white"
                : t === "bulunan_hayvan" || t === "bulunan_esya"
                  ? "border-green-600 bg-green-600 text-white"
                  : "border-lacivert bg-lacivert text-white";
            return (
              <button
                key={t}
                type="button"
                onClick={() => setTur(t)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                  secili ? aktifStil : "border-slate-200 bg-gumus text-lacivert"
                }`}
              >
                {t === "genel" ? "Genel Sorun" : bilgi.etiket}
              </button>
            );
          })}
        </div>
      </div>

      <input
        className={girdi}
        placeholder="Sokak / Konum adı *"
        required
        value={sokak}
        onChange={(e) => setSokak(e.target.value)}
      />
      <textarea
        className={girdi}
        placeholder={sadeceKayipBulunan || tur !== "genel" ? "Özellikler, görüldüğü yer, iletişim notu… *" : "Neler oluyor? *"}
        required
        rows={3}
        value={aciklama}
        onChange={(e) => setAciklama(e.target.value)}
      />
      <div className="grid grid-cols-2 gap-2">
        <input className={girdi} placeholder="Adınız (opsiyonel)" value={ad} onChange={(e) => setAd(e.target.value)} />
        <input className={girdi} placeholder="Telefon / İletişim (opsiyonel)" value={iletisim} onChange={(e) => setIletisim(e.target.value)} />
      </div>

      {/* KVKK Açık Rıza — İletişim Paylaşımı */}
      <label className="flex cursor-pointer items-start gap-2 rounded-xl border border-slate-200/80 bg-gumus/70 px-3 py-2 text-xs text-slate-700">
        <input
          type="checkbox"
          checked={telefonPaylas}
          onChange={(e) => setTelefonPaylas(e.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 accent-vurgu"
        />
        <span>
          <strong className="font-semibold text-lacivert">İletişim Numaram İlanda Görünsün (KVKK Açık Rıza)</strong>
          <span className="block text-[11px] text-slate-500">
            İşaretlenmezse numaranız ilanda gizli kalır, yalnızca yönetici görebilir.
          </span>
        </span>
      </label>

      {/* Fotoğraf Ekleme: Kamera + Galeri */}
      <div>
        <p className="mb-1.5 text-xs font-bold text-slate-600">Fotoğraf Ekle (Opsiyonel)</p>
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
            className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-gumus py-2.5 text-xs font-semibold text-lacivert active:scale-95"
          >
            <Camera size={15} className="text-vurgu" /> Kamera ile Çek
          </button>
          <button
            type="button"
            onClick={() => galeriRef.current?.click()}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-gumus py-2.5 text-xs font-semibold text-lacivert active:scale-95"
          >
            <ImageIcon size={15} className="text-lacivert" /> Galeriden Seç
          </button>
        </div>

        {onizleme && (
          <div className="relative mt-2.5 overflow-hidden rounded-xl border border-slate-200 bg-gumus">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={onizleme} alt="Seçilen fotoğraf önizlemesi" className="max-h-48 w-full object-cover" />
            <button
              type="button"
              onClick={() => dosyaSec(null)}
              aria-label="Fotoğrafı kaldır"
              className="absolute right-2 top-2 rounded-full bg-lacivert/80 p-1.5 text-white shadow"
            >
              <X size={14} />
            </button>
          </div>
        )}
      </div>

      <button
        disabled={durum === "gonderiliyor"}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-vurgu py-2.5 text-sm font-semibold text-white active:scale-95 disabled:opacity-60"
      >
        <Send size={15} /> {durum === "gonderiliyor" ? "Gönderiliyor…" : "Onaya Gönder"}
      </button>
      {durum === "tamam" && <p className="text-xs font-medium text-green-700">Teşekkürler! İlanınız yönetici onayından sonra yayınlanacaktır.</p>}
      {durum === "hata" && <p className="text-xs font-medium text-acil">{mesaj}</p>}
    </form>
  );
}
