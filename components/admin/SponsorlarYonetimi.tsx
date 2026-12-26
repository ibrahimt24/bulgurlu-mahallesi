"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { ChevronDown, ChevronUp, MapPin, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { telefonMaskele } from "@/lib/formYardimci";
import { koordinatCoz, tersGeocodeAdresGetir } from "@/lib/esnaf";
import { gorselSikistir } from "@/lib/gorselSikistir";
import { storageGorselSil } from "@/lib/storageSil";
import { gorselYukle, useListe } from "@/hooks/useAdminListe";
import { bugunIstanbul, ESNAF_ETIKET, type EsnafKategori, type Sponsor } from "@/lib/types";
import { VARSAYILAN_MAHALLE, type MahalleId } from "@/lib/mahalleler";
import { ADMIN_BTN, ADMIN_GIRDI, ADMIN_KART } from "./types";

const MapPicker = dynamic(() => import("@/components/map/MapPicker"), {
  ssr: false,
  loading: () => (
    <div className="flex h-48 items-center justify-center rounded-xl bg-gumus text-xs text-slate-500">
      Harita yükleniyor…
    </div>
  ),
});

export default function SponsorlarYonetimi({
  aktifMahalle = VARSAYILAN_MAHALLE,
}: {
  aktifMahalle?: MahalleId;
} = {}) {
  const [liste, yenile] = useListe<Sponsor>("sponsor_tanitimlar", "sira_no", true, {
    mahalleId: aktifMahalle,
    ortakDahil: true,
  });
  const bugun = bugunIstanbul();
  const aktifSayi = liste.filter((s) => s.aktif_mi && s.bitis_tarihi >= bugun).length;
  const bosForm = {
    firma_adi: "",
    kategori: "" as "" | EsnafKategori,
    kisa_etiket: "",
    telefon: "",
    whatsapp_no: "",
    instagram_url: "",
    adres: "",
    harita_url: "",
    aciklama: "",
    kampanya_metni: "",
    siparis_url: "",
    gorsel_url: "",
    bitis_tarihi: "",
    sira_no: 1,
  };
  const [f, setF] = useState(bosForm);
  const [duzenleId, setDuzenleId] = useState<string | null>(null);
  const [dosya, setDosya] = useState<File | null>(null);
  const [haritaAcik, setHaritaAcik] = useState(false);
  const [secilenKonum, setSecilenKonum] = useState<[number, number] | null>(null);
  const [mesaj, setMesaj] = useState("");
  const [mesgul, setMesgul] = useState(false);

  const kaydet = async (e: React.FormEvent) => {
    e.preventDefault();
    const waRakam = f.whatsapp_no.replace(/\D/g, "");
    if (!/^05\d{9}$/.test(waRakam)) {
      return setMesaj("Lütfen geçerli bir 11 haneli WhatsApp numarası girin (05XX XXX XX XX).");
    }
    if (!duzenleId && !dosya && !f.gorsel_url.trim()) {
      return setMesaj("Afiş görseli zorunlu.");
    }
    if (!duzenleId && aktifSayi >= 5 && f.bitis_tarihi >= bugun) {
      return setMesaj("Aynı anda en fazla 5 adet aktif firma tanıtım kartı yayında olabilir.");
    }
    setMesgul(true);
    setMesaj("");
    try {
      const whatsapp_no = `90${waRakam.slice(1)}`;
      const gorsel_url = dosya
        ? await gorselYukle("sponsor-gorselleri", await gorselSikistir(dosya, 1080, 0.82))
        : f.gorsel_url.trim();
      const veri = {
        firma_adi: f.firma_adi.trim(),
        kategori: f.kategori || null,
        kisa_etiket: f.kisa_etiket.trim() || null,
        telefon: f.telefon.trim() || null,
        whatsapp_no,
        instagram_url: f.instagram_url.trim(),
        adres: f.adres.trim() || null,
        harita_url: f.harita_url.trim() || null,
        aciklama: f.aciklama.trim() || null,
        kampanya_metni: f.kampanya_metni.trim() || null,
        siparis_url: f.siparis_url.trim() || null,
        gorsel_url,
        bitis_tarihi: f.bitis_tarihi,
        sira_no: Number(f.sira_no) || 1,
      };
      const { error } = duzenleId
        ? await createClient().from("sponsor_tanitimlar").update(veri).eq("id", duzenleId)
        : await createClient().from("sponsor_tanitimlar").insert({ ...veri, mahalle_id: aktifMahalle });
      if (error) throw error;
      setMesaj(duzenleId ? "Güncellendi." : "Eklendi.");
      setF(bosForm);
      setDuzenleId(null);
      setDosya(null);
      setHaritaAcik(false);
      setSecilenKonum(null);
      yenile();
    } catch (err: any) {
      setMesaj(err.message ?? "Hata");
    }
    setMesgul(false);
  };

  const duzenle = (s: Sponsor) => {
    setDuzenleId(s.id);
    setF({
      firma_adi: s.firma_adi,
      kategori: s.kategori ?? "",
      kisa_etiket: s.kisa_etiket ?? "",
      telefon: s.telefon ? telefonMaskele(s.telefon) : "",
      whatsapp_no: s.whatsapp_no ? telefonMaskele(s.whatsapp_no.replace(/^90(?=5)/, "0")) : "",
      instagram_url: s.instagram_url ?? "",
      adres: s.adres ?? "",
      harita_url: s.harita_url ?? "",
      aciklama: s.aciklama ?? "",
      kampanya_metni: s.kampanya_metni ?? "",
      siparis_url: s.siparis_url ?? "",
      gorsel_url: s.gorsel_url ?? "",
      bitis_tarihi: s.bitis_tarihi,
      sira_no: s.sira_no,
    });
    setDosya(null);
    setSecilenKonum(s.harita_url ? koordinatCoz(s.harita_url) : null);
    setHaritaAcik(false);
    setMesaj("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const degistir = async (id: string, aktif_mi: boolean) => {
    const { error } = await createClient().from("sponsor_tanitimlar").update({ aktif_mi }).eq("id", id);
    setMesaj(error ? error.message : "");
    yenile();
  };

  const sil = async (id: string) => {
    if (confirm("Silinsin mi?")) {
      const kayit = liste.find((x) => x.id === id);
      await createClient().from("sponsor_tanitimlar").delete().eq("id", id);
      await storageGorselSil("sponsor-gorselleri", kayit?.gorsel_url);
      yenile();
    }
  };

  return (
    <>
      <p className="text-sm font-semibold text-lacivert">
        Aktif sponsor: <span className={aktifSayi >= 5 ? "text-acil" : "text-vurgu"}>{aktifSayi} / 5</span>
      </p>
      <form onSubmit={kaydet} className={`${ADMIN_KART} space-y-2.5`}>
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-lacivert">
            {duzenleId ? "Hero Sponsor Kartı Düzenle" : "Hero Sponsor Kartı Ekle"}
          </h2>
          {duzenleId && (
            <button
              type="button"
              onClick={() => {
                setDuzenleId(null);
                setF(bosForm);
                setDosya(null);
                setHaritaAcik(false);
                setSecilenKonum(null);
              }}
              className="text-xs font-semibold text-slate-500 underline"
            >
              Vazgeç
            </button>
          )}
        </div>
        <input className={ADMIN_GIRDI} placeholder="Firma adı *" required value={f.firma_adi} onChange={(e) => setF({ ...f, firma_adi: e.target.value })} />
        <select className={ADMIN_GIRDI} value={f.kategori} onChange={(e) => setF({ ...f, kategori: e.target.value as "" | EsnafKategori })}>
          <option value="">Kategori seçiniz (opsiyonel)</option>
          {Object.entries(ESNAF_ETIKET).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
        <input
          type="tel"
          inputMode="tel"
          maxLength={14}
          className={ADMIN_GIRDI}
          placeholder="Telefon (05XX XXX XX XX)"
          value={f.telefon}
          onChange={(e) => setF({ ...f, telefon: telefonMaskele(e.target.value) })}
        />
        <input
          type="tel"
          inputMode="tel"
          maxLength={14}
          className={ADMIN_GIRDI}
          placeholder="WhatsApp * (05XX XXX XX XX)"
          required
          value={f.whatsapp_no}
          onChange={(e) => setF({ ...f, whatsapp_no: telefonMaskele(e.target.value) })}
        />
        <input className={ADMIN_GIRDI} placeholder="Instagram URL * (veya @kullanici)" required value={f.instagram_url} onChange={(e) => setF({ ...f, instagram_url: e.target.value })} />
        <input className={ADMIN_GIRDI} placeholder="Adres" value={f.adres} onChange={(e) => setF({ ...f, adres: e.target.value })} />
        <input className={ADMIN_GIRDI} placeholder="Harita Linki (opsiyonel, Google Maps URL)" value={f.harita_url} onChange={(e) => setF({ ...f, harita_url: e.target.value })} />
        <div className="rounded-xl border border-slate-200/80 bg-gumus/60 p-2.5">
          <button
            type="button"
            onClick={() => setHaritaAcik((v) => !v)}
            className="flex w-full items-center justify-between gap-2 text-left text-xs font-bold text-lacivert"
          >
            <span className="inline-flex items-center gap-1.5">
              <MapPin size={14} className="shrink-0 text-vurgu" />
              <span>Haritadan Konum Seç (İsteğe Bağlı)</span>
              {secilenKonum && (
                <span className="h-2 w-2 shrink-0 rounded-full bg-green-600" title="Konum seçildi" />
              )}
            </span>
            {haritaAcik ? <ChevronUp size={14} className="text-slate-400" /> : <ChevronDown size={14} className="text-slate-400" />}
          </button>
          {haritaAcik && (
            <div className="mt-2.5 space-y-2">
              <MapPicker
                enlem={secilenKonum?.[0] ?? null}
                boylam={secilenKonum?.[1] ?? null}
                yukseklik="h-48"
                onSec={(la, lo) => {
                  const lat = Number(la.toFixed(6));
                  const lng = Number(lo.toFixed(6));
                  setSecilenKonum([lat, lng]);
                  setF((prev) => ({
                    ...prev,
                    harita_url: `https://www.google.com/maps?q=${lat.toFixed(6)},${lng.toFixed(6)}`,
                  }));
                  if (!f.adres.trim()) {
                    tersGeocodeAdresGetir(lat, lng)
                      .then((adresMetni) => {
                        if (!adresMetni) return;
                        setF((prev) =>
                          prev.adres.trim() ? prev : { ...prev, adres: adresMetni }
                        );
                      })
                      .catch(() => {});
                  }
                }}
              />
              {secilenKonum && (
                <p className="text-[11px] text-slate-600">
                  Seçilen koordinat: {secilenKonum[0].toFixed(6)}, {secilenKonum[1].toFixed(6)}
                </p>
              )}
            </div>
          )}
        </div>
        <input className={ADMIN_GIRDI} placeholder="Açıklama" value={f.aciklama} onChange={(e) => setF({ ...f, aciklama: e.target.value })} />
        <input className={ADMIN_GIRDI} placeholder="Kısa etiket (Açılışa Özel %20 İndirim)" value={f.kisa_etiket} onChange={(e) => setF({ ...f, kisa_etiket: e.target.value })} />
        <input className={ADMIN_GIRDI} placeholder="Kampanya Metni (opsiyonel)" value={f.kampanya_metni} onChange={(e) => setF({ ...f, kampanya_metni: e.target.value })} />
        <input className={ADMIN_GIRDI} placeholder="Online Sipariş / Web Linki (https://...)" value={f.siparis_url} onChange={(e) => setF({ ...f, siparis_url: e.target.value })} />
        <label className="block text-xs text-slate-500">
          Bitiş tarihi *
          <input type="date" required className={`${ADMIN_GIRDI} mt-1`} value={f.bitis_tarihi} onChange={(e) => setF({ ...f, bitis_tarihi: e.target.value })} />
        </label>
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">
            Sıra No (küçük sayı üstte görünür)
          </label>
          <input type="number" className={ADMIN_GIRDI} placeholder="Sıra no" value={f.sira_no} onChange={(e) => setF({ ...f, sira_no: Number(e.target.value) })} />
        </div>
        <input className={ADMIN_GIRDI} placeholder="Vitrin Görseli URL (veya aşağıdan dosya seç)" value={f.gorsel_url} onChange={(e) => setF({ ...f, gorsel_url: e.target.value })} />
        <input type="file" accept="image/jpeg,image/png,image/webp" className="text-sm" onChange={(e) => setDosya(e.target.files?.[0] ?? null)} />
        <button disabled={mesgul} className={ADMIN_BTN}>
          {mesgul ? "Kaydediliyor…" : duzenleId ? "Değişiklikleri Kaydet" : "Ekle"}
        </button>
        {mesaj && <p className="text-sm text-lacivert">{mesaj}</p>}
      </form>
      {liste.map((s) => (
        <div key={s.id} className={`${ADMIN_KART} flex items-center justify-between gap-2`}>
          <div className="min-w-0">
            <p className="truncate font-semibold text-lacivert">{s.firma_adi}</p>
            <p className="text-xs text-slate-500">
              {s.kategori && ESNAF_ETIKET[s.kategori] ? `${ESNAF_ETIKET[s.kategori]} · ` : ""}
              Bitiş: {s.bitis_tarihi} · Tık: {s.tiklanma_sayisi} · {s.aktif_mi ? "Aktif" : "Pasif"}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2 text-xs">
            <button onClick={() => duzenle(s)} className="rounded bg-lacivert px-2.5 py-1 font-semibold text-white">Düzenle</button>
            <button onClick={() => degistir(s.id, !s.aktif_mi)} className="rounded bg-gumus px-2 py-1">{s.aktif_mi ? "Pasifleştir" : "Aktifleştir"}</button>
            <button onClick={() => sil(s.id)} className="text-acil"><Trash2 size={16} /></button>
          </div>
        </div>
      ))}
    </>
  );
}
