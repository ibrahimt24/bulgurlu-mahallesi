"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

function cihazId(): string {
  let id = localStorage.getItem("cihaz_id");
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem("cihaz_id", id);
  }
  return id;
}

export default function IhbarForm() {
  const [ad, setAd] = useState("");
  const [iletisim, setIletisim] = useState("");
  const [sokak, setSokak] = useState("");
  const [aciklama, setAciklama] = useState("");
  const [dosya, setDosya] = useState<File | null>(null);
  const [durum, setDurum] = useState<"bos" | "gonderiliyor" | "tamam" | "hata">("bos");
  const [mesaj, setMesaj] = useState("");

  const gonder = async (e: React.FormEvent) => {
    e.preventDefault();
    // Basit istemci tarafı rate-limit: cihaz başına 60 sn
    const son = Number(localStorage.getItem("son_ihbar") || 0);
    if (Date.now() - son < 60_000) {
      setDurum("hata");
      setMesaj("Lütfen bir dakika sonra tekrar deneyin.");
      return;
    }
    setDurum("gonderiliyor");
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
      gonderen_ad: ad || null,
      gonderen_iletisim: iletisim || null,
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
    setAd(""); setIletisim(""); setSokak(""); setAciklama(""); setDosya(null);
  };

  const girdi = "w-full rounded-lg border border-gumus-koyu bg-white px-3 py-2 text-sm text-lacivert outline-none focus:border-vurgu";

  return (
    <form onSubmit={gonder} className="space-y-3 rounded-2xl bg-white p-4 shadow">
      <input className={girdi} placeholder="Sokak adı *" required value={sokak} onChange={(e) => setSokak(e.target.value)} />
      <textarea className={girdi} placeholder="Neler oluyor? *" required rows={3} value={aciklama} onChange={(e) => setAciklama(e.target.value)} />
      <div className="grid grid-cols-2 gap-2">
        <input className={girdi} placeholder="Adınız (opsiyonel)" value={ad} onChange={(e) => setAd(e.target.value)} />
        <input className={girdi} placeholder="İletişim (opsiyonel)" value={iletisim} onChange={(e) => setIletisim(e.target.value)} />
      </div>
      <input type="file" accept="image/*" className="text-sm" onChange={(e) => setDosya(e.target.files?.[0] ?? null)} />
      <button disabled={durum === "gonderiliyor"} className="flex w-full items-center justify-center gap-2 rounded-lg bg-vurgu py-2.5 font-semibold text-white disabled:opacity-60">
        <Send size={16} /> {durum === "gonderiliyor" ? "Gönderiliyor…" : "İhbarı Gönder"}
      </button>
      {durum === "tamam" && <p className="text-sm text-lacivert">Teşekkürler! İhbarınız incelenmek üzere iletildi.</p>}
      {durum === "hata" && <p className="text-sm text-acil">{mesaj}</p>}
    </form>
  );
}
