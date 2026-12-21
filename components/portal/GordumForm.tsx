"use client";

import { useRef, useState } from "react";
import { Send } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { telefonMaskele } from "@/lib/formYardimci";
import { DUZELTME_ON_EK, GORDUM_ON_EK } from "@/lib/ihbarYardimci";
import type { GordumHedef } from "@/lib/types";
import KarakterSayaci from "@/components/KarakterSayaci";
import FormOnayModal from "@/components/FormOnayModal";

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
}: {
  hedef: GordumHedef;
  onBasariliKapat?: () => void;
}) {
  const [mesaj, setMesaj] = useState("");
  const [adSoyad, setAdSoyad] = useState("");
  const [iletisim, setIletisim] = useState("");
  const [durum, setDurum] = useState<"bos" | "gonderiliyor" | "tamam" | "hata">("bos");
  const [hata, setHata] = useState("");
  const gonderiliyorRef = useRef(false);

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
    gonderiliyorRef.current = true;
    setDurum("gonderiliyor");
    setHata("");

    try {
      const duzeltmeMi =
        hedef.tur === "kaza" || hedef.tur === "trafik" || hedef.tur === "etkinlik";
      const onEk = duzeltmeMi ? DUZELTME_ON_EK : GORDUM_ON_EK;
      const adEtiket = adSoyad.trim() ? `[Gönderen: ${adSoyad.trim()}] ` : "";
      const ozetKisa = hedef.ozet.trim().slice(0, 80);
      const tamAciklama = `${onEk} ${adEtiket}${mesaj.trim()}${ozetKisa ? ` (İlan: ${ozetKisa})` : ""}`;

      const anaIlanId = hedef.key.startsWith("kb-") ? hedef.key.slice(3) : null;
      const temelKayit: Record<string, unknown> = {
        tur: hedef.tur,
        sokak_adi: hedef.konum,
        aciklama: tamAciklama,
        gonderen_ad: adSoyad.trim() || null,
        gonderen_iletisim: iletisim.trim() || null,
        telefon_paylas: false,
        cihaz_id: getCihazId(),
        durum: "bekliyor",
      };

      const supabase = createClient();
      const kayit = anaIlanId ? { ...temelKayit, ana_ihbar_id: anaIlanId } : temelKayit;
      let { error } = await supabase.from("ihbarlar").insert(kayit);

      if (error && anaIlanId && (error.code === "PGRST204" || error.message?.includes("ana_ihbar_id"))) {
        ({ error } = await supabase.from("ihbarlar").insert(temelKayit));
      }

      if (error) {
        setDurum("hata");
        setHata("Bilgi gönderilemedi, lütfen tekrar deneyin.");
        return;
      }
      localStorage.setItem("son_gordum", String(Date.now()));
      setDurum("tamam");
      setMesaj("");
      setAdSoyad("");
      setIletisim("");
    } finally {
      gonderiliyorRef.current = false;
    }
  };

  const girdi = "w-full rounded-2xl border border-[#EAE5DC] bg-white px-3.5 py-2 text-sm text-[#1B4332] outline-none focus:border-[#EA580C]";

  const duzeltmeMi =
    hedef.tur === "kaza" || hedef.tur === "trafik" || hedef.tur === "etkinlik";
  const placeholderMetni =
    hedef.tur === "bulunan_hayvan"
      ? "Ayırt edici özellik, isim veya tasma bilgisi yazın... *"
      : hedef.tur === "bulunan_esya"
        ? "Eşyanın size ait olduğunu gösteren detayları yazın... *"
        : duzeltmeMi
          ? "Düzeltme notu yazın (ör. Saat 19:00 yerine 20:00 olacak veya iptal)... *"
          : "Nerede, ne zaman gördünüz? Kısa bilgi yazın... *";

  return (
    <>
      <form onSubmit={gonder} className="space-y-3 rounded-3xl border border-[#EAE5DC] bg-white p-4 shadow-[0_4px_20px_rgba(27,67,50,0.06)]">
        <div className="rounded-2xl bg-[#FAF8F5] p-3 text-xs text-slate-600">
          <p className="font-bold text-[#1B4332]">{hedef.konum}</p>
          {hedef.ozet.trim() && hedef.ozet.trim() !== hedef.konum.trim() && (
            <p className="mt-1 max-h-24 overflow-y-auto whitespace-pre-line break-words [overflow-wrap:anywhere]">{hedef.ozet}</p>
          )}
        </div>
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
        <button
          disabled={durum === "gonderiliyor"}
          className="btn-bevel-solid flex w-full items-center justify-center gap-2 rounded-full bg-[#1B4332] py-2.5 text-sm font-semibold text-white hover:bg-[#143326] disabled:opacity-60"
        >
          <Send size={15} /> {durum === "gonderiliyor" ? "Gönderiliyor…" : "Yöneticiye İlet"}
        </button>
        {durum === "hata" && <p className="text-xs font-medium text-acil">{hata}</p>}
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
