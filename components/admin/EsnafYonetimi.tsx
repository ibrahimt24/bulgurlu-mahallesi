"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Camera, ChevronDown, ChevronUp, ImagePlus, Loader2, LocateFixed, MapPin, Search, Trash2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { telefonMaskele } from "@/lib/formYardimci";
import { koordinatCoz, tersGeocodeAdresGetir } from "@/lib/esnaf";
import { gorselSikistir } from "@/lib/gorselSikistir";
import { storageGorselSil, storageGorselleriSil } from "@/lib/storageSil";
import { useScrollLock } from "@/lib/scrollLock";
import { gorselYukle } from "@/hooks/useAdminListe";
import { bugunIstanbul, ESNAF_ETIKET, esnafHeroAktifMi, esnafSponsorAktifMi, type Esnaf } from "@/lib/types";
import { unalanSinirIcindeMi, VARSAYILAN_MAHALLE, type MahalleId } from "@/lib/mahalleler";
import { ADMIN_BTN, ADMIN_GIRDI, ADMIN_KART } from "./types";

const MapPicker = dynamic(() => import("@/components/map/MapPicker"), {
  ssr: false,
  loading: () => (
    <div className="flex h-48 items-center justify-center rounded-xl bg-gumus text-xs text-slate-500">
      Harita yükleniyor…
    </div>
  ),
});

export default function EsnafYonetimi({
  aktifMahalle = VARSAYILAN_MAHALLE,
}: {
  aktifMahalle?: MahalleId;
} = {}) {
  const [liste, setListe] = useState<Esnaf[]>([]);
  const yenile = useCallback(async () => {
    const { data } = await createClient()
      .from("esnaf_rehberi")
      .select("*")
      .eq("mahalle_id", aktifMahalle)
      .order("sira_no", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: false });
    setListe((data ?? []) as Esnaf[]);
  }, [aktifMahalle]);
  useEffect(() => {
    yenile();
  }, [yenile]);
  const bugun = bugunIstanbul();
  const aktifHeroSayi = liste.filter((x) => esnafHeroAktifMi(x, bugun)).length;
  const bosForm = {
    isletme_adi: "", kategori: "cilingir", telefon: "", whatsapp_no: "", adres: "", harita_url: "", instagram_url: "", facebook_url: "", web_sitesi: "", aciklama: "", sira_no: 99,
    sponsorlu: false, sponsor_bitis: "", siparis_url: "", kampanya_metni: "", gorsel_url: "",
    hero_goster: false, hero_bitis_tarihi: "", hero_sira_no: "", esnafta_goster: true,
  };
  const [f, setF] = useState(bosForm);
  const [duzenleId, setDuzenleId] = useState<string | null>(null);
  const [dosya, setDosya] = useState<File | null>(null);
  const [haritaAcik, setHaritaAcik] = useState(false);
  const [secilenKonum, setSecilenKonum] = useState<[number, number] | null>(null);
  const [mesaj, setMesaj] = useState("");
  const [mesgul, setMesgul] = useState(false);
  const [arama, setArama] = useState("");
  const [taraniyor, setTaraniyor] = useState(false);
  const [taraHata, setTaraHata] = useState("");
  const [taraBasari, setTaraBasari] = useState("");
  const [konumAliniyor, setKonumAliniyor] = useState(false);
  const [konumUyari, setKonumUyari] = useState("");
  const [silinecekEsnaf, setSilinecekEsnaf] = useState<Esnaf | null>(null);
  const [tekSiliniyor, setTekSiliniyor] = useState(false);
  const [topluSilOnayAcik, setTopluSilOnayAcik] = useState(false);
  const kameraInputRef = useRef<HTMLInputElement>(null);
  const galeriInputRef = useRef<HTMLInputElement>(null);
  const vitrinInputRef = useRef<HTMLInputElement>(null);
  const [dosyaOnizleme, setDosyaOnizleme] = useState<string | null>(null);

  useEffect(() => {
    if (!dosya) {
      setDosyaOnizleme(null);
      return;
    }
    const url = URL.createObjectURL(dosya);
    setDosyaOnizleme(url);
    return () => URL.revokeObjectURL(url);
  }, [dosya]);

  const vitrinOnizlemeUrl = dosyaOnizleme || f.gorsel_url.trim() || null;

  useScrollLock(Boolean(silinecekEsnaf) || topluSilOnayAcik);

  const gorselJpegBase64 = async (dosyaGirdi: File): Promise<{ base64: string; mimeType: string }> => {
    const kaynakUrl = URL.createObjectURL(dosyaGirdi);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("Görsel okunamadı."));
        el.src = kaynakUrl;
      });
      const maxW = 1200;
      const olcek = img.naturalWidth > maxW ? maxW / img.naturalWidth : 1;
      const w = Math.max(1, Math.round(img.naturalWidth * olcek));
      const h = Math.max(1, Math.round(img.naturalHeight * olcek));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Görsel işlenemedi.");
      ctx.drawImage(img, 0, 0, w, h);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.8);
      const base64 = dataUrl.replace(/^data:image\/jpeg;base64,/, "");
      return { base64, mimeType: "image/jpeg" };
    } finally {
      URL.revokeObjectURL(kaynakUrl);
    }
  };

  const kartvizitTara = async (secilen: File | null) => {
    if (!secilen || taraniyor) return;
    setTaraniyor(true);
    setTaraHata("");
    setTaraBasari("");
    setMesaj("");
    try {
      const { base64, mimeType } = await gorselJpegBase64(secilen);
      const res = await fetch("/api/admin/kartvizit-tara", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: base64,
          mimeType,
          aktifMahalle,
        }),
      });
      let veri: Record<string, unknown> = {};
      try {
        veri = await res.json();
      } catch {
        veri = {};
      }
      if (!res.ok) {
        const hataMetni =
          typeof veri?.error === "string" && veri.error.trim()
            ? veri.error
            : `Kartvizit taranamadı (HTTP ${res.status}).`;
        setTaraHata(hataMetni);
        setMesaj(hataMetni);
        return;
      }
      setF((prev) => ({
        ...prev,
        isletme_adi: typeof veri.ad === "string" && veri.ad ? veri.ad : prev.isletme_adi,
        kategori: typeof veri.kategori === "string" && veri.kategori ? veri.kategori : prev.kategori,
        telefon: typeof veri.telefon === "string" && veri.telefon ? telefonMaskele(veri.telefon) : prev.telefon,
        whatsapp_no: typeof veri.whatsapp_no === "string" && veri.whatsapp_no ? telefonMaskele(veri.whatsapp_no) : prev.whatsapp_no,
        instagram_url: typeof veri.instagram_url === "string" && veri.instagram_url ? veri.instagram_url : prev.instagram_url,
        facebook_url: typeof veri.facebook_url === "string" && veri.facebook_url ? veri.facebook_url : prev.facebook_url,
        web_sitesi: typeof veri.web_sitesi === "string" && veri.web_sitesi ? veri.web_sitesi : prev.web_sitesi,
        adres: typeof veri.adres === "string" && veri.adres ? veri.adres : prev.adres,
        aciklama: typeof veri.aciklama === "string" && veri.aciklama ? veri.aciklama : prev.aciklama,
      }));
      const bilgiMetni = "Bilgiler dolduruldu, kontrol edip kaydedebilirsiniz.";
      setTaraBasari(bilgiMetni);
      setMesaj(bilgiMetni);
    } catch (err) {
      const hataMetni =
        err instanceof Error ? err.message : "Kartvizit tarama sırasında hata oluştu.";
      setTaraHata(hataMetni);
      setMesaj(hataMetni);
    } finally {
      setTaraniyor(false);
    }
  };

  const mevcutKonumuLinkYap = () => {
    if (konumAliniyor) return;
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setMesaj("Tarayıcınız konum özelliğini desteklemiyor.");
      return;
    }
    setKonumAliniyor(true);
    setKonumUyari("");
    setMesaj("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        const link = `https://www.google.com/maps?q=${lat.toFixed(6)},${lng.toFixed(6)}`;
        setF((prev) => ({ ...prev, harita_url: link }));
        setSecilenKonum([lat, lng]);
        if (aktifMahalle === "unalan" && !unalanSinirIcindeMi(lat)) {
          setKonumUyari("Konum Ünalan sınırı (D-100 kuzeyi) dışında görünüyor.");
        }
        setMesaj("Mevcut konum harita linki olarak eklendi.");
        setKonumAliniyor(false);
      },
      (err) => {
        setKonumAliniyor(false);
        setMesaj(
          err.code === err.PERMISSION_DENIED
            ? "Konum izni reddedildi."
            : "Konum alınamadı, lütfen tekrar deneyin."
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };
  const [turFiltre, setTurFiltre] = useState<"tumu" | "sponsor" | "hero" | "normal" | "gizli">("tumu");
  const [tarihFiltre, setTarihFiltre] = useState<"tumu" | "24s" | "7g" | "30g">("tumu");
  const [gorunenAdet, setGorunenAdet] = useState(15);
  const [topluSiliniyor, setTopluSiliniyor] = useState(false);

  useEffect(() => {
    if (!silinecekEsnaf && !topluSilOnayAcik) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !tekSiliniyor && !topluSiliniyor) {
        setSilinecekEsnaf(null);
        setTopluSilOnayAcik(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [silinecekEsnaf, topluSilOnayAcik, tekSiliniyor, topluSiliniyor]);

  useEffect(() => {
    setGorunenAdet(15);
  }, [arama, turFiltre, tarihFiltre]);

  const tarihEsikMs = useMemo(() => {
    if (tarihFiltre === "24s") return Date.now() - 24 * 60 * 60 * 1000;
    if (tarihFiltre === "7g") return Date.now() - 7 * 24 * 60 * 60 * 1000;
    if (tarihFiltre === "30g") return Date.now() - 30 * 24 * 60 * 60 * 1000;
    return null;
  }, [tarihFiltre]);

  const tarihUygunListe = useMemo(() => {
    if (tarihEsikMs === null) return liste;
    return liste.filter((x) => new Date(x.created_at).getTime() >= tarihEsikMs);
  }, [liste, tarihEsikMs]);

  const silinebilirAdaylar = useMemo(() => {
    if (tarihFiltre === "tumu") return [];
    return tarihUygunListe.filter(
      (x) => !esnafSponsorAktifMi(x, bugun) && !esnafHeroAktifMi(x, bugun)
    );
  }, [tarihFiltre, tarihUygunListe, bugun]);

  const filtrelenmisListe = useMemo(() => {
    const q = arama.trim().toLocaleLowerCase("tr-TR");
    return tarihUygunListe.filter((x) => {
      const sponsorAktif = esnafSponsorAktifMi(x, bugun);
      const heroAktif = esnafHeroAktifMi(x, bugun);
      if (turFiltre === "sponsor" && !sponsorAktif) return false;
      if (turFiltre === "hero" && !heroAktif) return false;
      if (turFiltre === "normal" && (sponsorAktif || heroAktif || !x.aktif_mi)) return false;
      if (turFiltre === "gizli" && x.aktif_mi) return false;
      if (!q) return true;
      const ad = x.isletme_adi.toLocaleLowerCase("tr-TR");
      const kat = (ESNAF_ETIKET[x.kategori] ?? "").toLocaleLowerCase("tr-TR");
      return ad.includes(q) || kat.includes(q);
    });
  }, [tarihUygunListe, arama, turFiltre, bugun]);

  const gorunenListe = filtrelenmisListe.slice(0, gorunenAdet);
  const kalanAdet = filtrelenmisListe.length - gorunenListe.length;

  const topluSil = () => {
    if (tarihFiltre === "tumu" || silinebilirAdaylar.length === 0 || topluSiliniyor) return;
    setTopluSilOnayAcik(true);
  };

  const topluSilOnayla = async () => {
    if (tarihFiltre === "tumu" || silinebilirAdaylar.length === 0 || topluSiliniyor) return;
    const adet = silinebilirAdaylar.length;
    setTopluSiliniyor(true);
    setMesaj("");
    try {
      const idler = silinebilirAdaylar.map((x) => x.id);
      const gorseller = silinebilirAdaylar.map((x) => x.gorsel_url).filter((u): u is string => Boolean(u));
      const { error } = await createClient().from("esnaf_rehberi").delete().in("id", idler);
      if (error) throw error;
      if (gorseller.length > 0) {
        await storageGorselleriSil("sponsor-gorselleri", gorseller);
      }
      setTopluSilOnayAcik(false);
      setMesaj(`${adet} kayıt silindi.`);
      await yenile();
    } catch (err: any) {
      setMesaj(err?.message ?? "Toplu silme sırasında hata oluştu.");
    } finally {
      setTopluSiliniyor(false);
    }
  };

  const kaydet = async (e: React.FormEvent) => {
    e.preventDefault();
    const mevcutKayit = duzenleId ? liste.find((x) => x.id === duzenleId) : undefined;
    const mevcutHeroAktif = mevcutKayit ? esnafHeroAktifMi(mevcutKayit, bugun) : false;
    const yeniHeroAktif =
      Boolean(f.hero_goster) && (!f.hero_bitis_tarihi || f.hero_bitis_tarihi >= bugun);
    if (yeniHeroAktif && !mevcutHeroAktif && aktifHeroSayi >= 5) {
      setMesaj("Ana Sayfa Hero alanında en fazla 5 aktif kart gösterilebilir (5 / 5). Önce mevcut bir Hero kartını pasifleştirin.");
      return;
    }
    setMesgul(true);
    setMesaj("");
    try {
      const yuklenenUrl = dosya ? await gorselYukle("sponsor-gorselleri", await gorselSikistir(dosya, 1080, 0.82)) : (f.gorsel_url.trim() || null);
      const heroSiraNum = f.hero_sira_no.trim() ? Number(f.hero_sira_no) : null;
      const veri = {
        isletme_adi: f.isletme_adi,
        kategori: f.kategori,
        telefon: f.telefon,
        whatsapp_no: f.whatsapp_no.replace(/\D/g, "") || null,
        adres: f.adres.trim() || null,
        harita_url: f.harita_url.trim() || null,
        instagram_url: f.instagram_url.trim() || null,
        facebook_url: f.facebook_url.trim() || null,
        web_sitesi: f.web_sitesi.trim() || null,
        aciklama: f.aciklama.trim() || null,
        sira_no: Number(f.sira_no) || 99,
        sponsorlu: f.sponsorlu,
        sponsor_bitis: f.sponsor_bitis || null,
        siparis_url: f.siparis_url.trim() || null,
        kampanya_metni: f.kampanya_metni.trim() || null,
        gorsel_url: yuklenenUrl,
        hero_goster: f.hero_goster,
        hero_bitis_tarihi: f.hero_goster ? f.hero_bitis_tarihi || null : null,
        hero_sira_no: f.hero_goster && heroSiraNum !== null && Number.isFinite(heroSiraNum) ? heroSiraNum : null,
        esnafta_goster: f.esnafta_goster,
      };
      const oncekiKayit = duzenleId ? liste.find((x) => x.id === duzenleId) : null;
      const { error } = duzenleId
        ? await createClient().from("esnaf_rehberi").update(veri).eq("id", duzenleId)
        : await createClient().from("esnaf_rehberi").insert({ ...veri, mahalle_id: aktifMahalle });
      if (error) throw error;
      if (oncekiKayit?.gorsel_url && oncekiKayit.gorsel_url !== yuklenenUrl) {
        await storageGorselSil("sponsor-gorselleri", oncekiKayit.gorsel_url);
      }
      setMesaj(duzenleId ? "Güncellendi." : "Eklendi.");
      setF(bosForm);
      setDuzenleId(null);
      setDosya(null);
      setHaritaAcik(false);
      setSecilenKonum(null);
      yenile();
    } catch (err: any) {
      setMesaj(err?.message ?? "Hata oluştu.");
    }
    setMesgul(false);
  };

  const duzenle = (x: Esnaf) => {
    setDuzenleId(x.id);
    setF({
      isletme_adi: x.isletme_adi,
      kategori: x.kategori,
      telefon: x.telefon,
      whatsapp_no: x.whatsapp_no ? telefonMaskele(x.whatsapp_no.replace(/^90(?=5)/, "0")) : "",
      adres: x.adres ?? "",
      harita_url: x.harita_url ?? "",
      instagram_url: x.instagram_url ?? "",
      facebook_url: x.facebook_url ?? "",
      web_sitesi: x.web_sitesi ?? "",
      aciklama: x.aciklama ?? "",
      sira_no: x.sira_no,
      sponsorlu: Boolean(x.sponsorlu),
      sponsor_bitis: x.sponsor_bitis ?? "",
      siparis_url: x.siparis_url ?? "",
      kampanya_metni: x.kampanya_metni ?? "",
      gorsel_url: x.gorsel_url ?? "",
      hero_goster: Boolean(x.hero_goster),
      hero_bitis_tarihi: x.hero_bitis_tarihi ?? "",
      hero_sira_no: x.hero_sira_no != null ? String(x.hero_sira_no) : "",
      esnafta_goster: x.esnafta_goster !== false,
    });
    setDosya(null);
    setSecilenKonum(x.harita_url ? koordinatCoz(x.harita_url) : null);
    setHaritaAcik(false);
    setMesaj("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const degistir = async (id: string, aktif_mi: boolean) => { await createClient().from("esnaf_rehberi").update({ aktif_mi }).eq("id", id); yenile(); };
  const tekSilOnayla = async () => {
    if (!silinecekEsnaf || tekSiliniyor) return;
    setTekSiliniyor(true);
    setMesaj("");
    try {
      const kayit = silinecekEsnaf;
      const { error } = await createClient().from("esnaf_rehberi").delete().eq("id", kayit.id);
      if (error) throw error;
      await storageGorselSil("sponsor-gorselleri", kayit.gorsel_url);
      if (duzenleId === kayit.id) {
        setDuzenleId(null);
        setF(bosForm);
        setDosya(null);
        setHaritaAcik(false);
        setSecilenKonum(null);
      }
      setSilinecekEsnaf(null);
      await yenile();
    } catch (err: any) {
      setMesaj(err?.message ?? "Kayıt silinirken hata oluştu.");
    } finally {
      setTekSiliniyor(false);
    }
  };

  return (
    <>
      <form onSubmit={kaydet} className={`${ADMIN_KART} space-y-2.5`}>
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-lacivert">{duzenleId ? "İşletme Düzenle" : "Esnaf / Hizmet Ekle"}</h2>
          {duzenleId && (
            <button type="button" onClick={() => { setDuzenleId(null); setF(bosForm); setDosya(null); setHaritaAcik(false); setSecilenKonum(null); setKonumUyari(""); }} className="text-xs font-semibold text-slate-500 underline">
              Vazgeç
            </button>
          )}
        </div>
        <div className="space-y-1.5">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="flex gap-1.5">
              <button
                type="button"
                disabled={taraniyor}
                onClick={() => kameraInputRef.current?.click()}
                className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-orange-200 bg-orange-50 px-2.5 text-xs font-semibold text-orange-800 transition hover:bg-orange-100 active:scale-[0.99] disabled:opacity-60"
              >
                {taraniyor ? <Loader2 size={14} className="animate-spin" /> : <Camera size={14} />}
                <span>{taraniyor ? "Taranıyor..." : "Kartvizit / Tabela Tara"}</span>
              </button>
              <button
                type="button"
                disabled={taraniyor}
                onClick={() => galeriInputRef.current?.click()}
                title="Galeriden Seç"
                aria-label="Galeriden Seç"
                className="inline-flex h-9 shrink-0 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 active:scale-[0.99] disabled:opacity-60"
              >
                <ImagePlus size={14} />
                <span className="hidden sm:inline">Galeri</span>
              </button>
            </div>
            <button
              type="button"
              disabled={konumAliniyor}
              onClick={mevcutKonumuLinkYap}
              className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100 active:scale-[0.99] disabled:opacity-60"
            >
              {konumAliniyor ? <Loader2 size={14} className="animate-spin" /> : <LocateFixed size={14} />}
              <span>{konumAliniyor ? "Konum alınıyor..." : "Mevcut Konumumu Harita Linki Yap"}</span>
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => vitrinInputRef.current?.click()}
              className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 active:scale-[0.99] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <ImagePlus size={14} />
              <span>{vitrinOnizlemeUrl ? "Fotoğrafı Değiştir" : "Fotoğraf Çek / Yükle"}</span>
            </button>
            <input
              ref={vitrinInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const secilen = e.target.files?.[0] ?? null;
                e.target.value = "";
                if (secilen) setDosya(secilen);
              }}
            />
            {vitrinOnizlemeUrl && (
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/80 p-1 pr-2 dark:border-slate-700 dark:bg-slate-800/70">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={vitrinOnizlemeUrl}
                  alt="Vitrin fotoğrafı önizleme"
                  className="h-14 w-20 rounded-lg object-cover"
                />
                <button
                  type="button"
                  onClick={() => {
                    setDosya(null);
                    setF((prev) => ({ ...prev, gorsel_url: "" }));
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2 py-1 text-[11px] font-semibold text-red-700 transition hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/50 dark:text-red-300"
                  aria-label="Vitrin fotoğrafını kaldır"
                >
                  <X size={12} /> Kaldır
                </button>
              </div>
            )}
          </div>
          <input
            ref={kameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              const fSec = e.target.files?.[0] ?? null;
              e.target.value = "";
              void kartvizitTara(fSec);
            }}
          />
          <input
            ref={galeriInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const fSec = e.target.files?.[0] ?? null;
              e.target.value = "";
              void kartvizitTara(fSec);
            }}
          />
          {taraHata && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] font-medium text-red-700">
              {taraHata}
            </p>
          )}
          {taraBasari && (
            <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-medium text-emerald-800">
              {taraBasari}
            </p>
          )}
          {konumUyari && (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-800">
              {konumUyari}
            </p>
          )}
        </div>
        <input className={ADMIN_GIRDI} placeholder="İşletme adı *" required value={f.isletme_adi} onChange={(e) => setF({ ...f, isletme_adi: e.target.value })} />
        <select className={ADMIN_GIRDI} value={f.kategori} onChange={(e) => setF({ ...f, kategori: e.target.value })}>
          {Object.entries(ESNAF_ETIKET)
            .sort(([kA, vA], [kB, vB]) => {
              if (kA === "market_bakkal") return -1;
              if (kB === "market_bakkal") return 1;
              if (kA === "diger") return 1;
              if (kB === "diger") return -1;
              return vA.localeCompare(vB, "tr");
            })
            .map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
        </select>
        <input
          type="tel"
          inputMode="numeric"
          maxLength={14}
          className={ADMIN_GIRDI}
          placeholder="Telefon (05XX XXX XX XX) *"
          required
          value={f.telefon}
          onChange={(e) => setF({ ...f, telefon: telefonMaskele(e.target.value) })}
        />
        <input
          type="tel"
          inputMode="tel"
          maxLength={14}
          className={ADMIN_GIRDI}
          placeholder="WhatsApp (05XX XXX XX XX)"
          value={f.whatsapp_no}
          onChange={(e) => setF({ ...f, whatsapp_no: telefonMaskele(e.target.value) })}
        />
        <input className={ADMIN_GIRDI} placeholder="Instagram (@kullaniciadi veya URL)" value={f.instagram_url} onChange={(e) => setF({ ...f, instagram_url: e.target.value })} />
        <input className={ADMIN_GIRDI} placeholder="Facebook (sayfa adı veya URL)" value={f.facebook_url} onChange={(e) => setF({ ...f, facebook_url: e.target.value })} />
        <input className={ADMIN_GIRDI} placeholder="Web Sitesi (ornek.com veya https://...)" value={f.web_sitesi} onChange={(e) => setF({ ...f, web_sitesi: e.target.value })} />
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
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">
            Sıra No (küçük sayı üstte görünür)
          </label>
          <input type="number" className={ADMIN_GIRDI} placeholder="Sıra no" value={f.sira_no} onChange={(e) => setF({ ...f, sira_no: Number(e.target.value) })} />
        </div>

        {/* Sponsorlu Vitrin Ayarları */}
        <div className="space-y-2 rounded-xl border border-orange-200 bg-orange-50/50 p-3">
          <p className="text-xs font-extrabold uppercase tracking-wide text-vurgu">Sponsorlu Vitrin Ayarları</p>
          <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-lacivert">
            <input type="checkbox" className="h-4 w-4 accent-vurgu" checked={f.sponsorlu} onChange={(e) => setF({ ...f, sponsorlu: e.target.checked })} />
            Sponsorlu Olarak Öne Çıkar
          </label>
          <label className="block text-xs text-slate-600">
            Sponsorluk Bitiş Tarihi (boşsa süresiz)
            <input type="date" className={`${ADMIN_GIRDI} mt-1`} value={f.sponsor_bitis} onChange={(e) => setF({ ...f, sponsor_bitis: e.target.value })} />
          </label>
          <input className={ADMIN_GIRDI} placeholder="Online Sipariş / Web Linki (https://...)" value={f.siparis_url} onChange={(e) => setF({ ...f, siparis_url: e.target.value })} />
          <input className={ADMIN_GIRDI} placeholder="Kampanya Metni (örn: Mahalle sakinlerine %15 indirim)" value={f.kampanya_metni} onChange={(e) => setF({ ...f, kampanya_metni: e.target.value })} />
          <input className={ADMIN_GIRDI} placeholder="Vitrin Görseli URL (isteğe bağlı)" value={f.gorsel_url} onChange={(e) => setF({ ...f, gorsel_url: e.target.value })} />
        </div>

        {/* Ana Sayfa Hero Vitrini Ayarları */}
        <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-extrabold uppercase tracking-wide text-lacivert">
              Ana Sayfa Hero Vitrini
            </p>
            <span className={`text-xs font-bold ${aktifHeroSayi >= 5 ? "text-acil" : "text-emerald-700"}`}>
              Aktif Hero: {aktifHeroSayi} / 5
            </span>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-lacivert">
            <input
              type="checkbox"
              className="h-4 w-4 accent-vurgu"
              checked={f.hero_goster}
              onChange={(e) => setF({ ...f, hero_goster: e.target.checked })}
            />
            Ana Sayfa Hero&apos;da da göster
          </label>
          {f.hero_goster && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <label className="block text-xs text-slate-600">
                Hero Bitiş Tarihi (boşsa süresiz)
                <input
                  type="date"
                  className={`${ADMIN_GIRDI} mt-1`}
                  value={f.hero_bitis_tarihi}
                  onChange={(e) => setF({ ...f, hero_bitis_tarihi: e.target.value })}
                />
              </label>
              <label className="block text-xs text-slate-600">
                Hero Sıra No (opsiyonel)
                <input
                  type="number"
                  className={`${ADMIN_GIRDI} mt-1`}
                  placeholder="Örn: 1"
                  value={f.hero_sira_no}
                  onChange={(e) => setF({ ...f, hero_sira_no: e.target.value })}
                />
              </label>
            </div>
          )}
          <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              className="h-4 w-4 accent-lacivert"
              checked={f.esnafta_goster}
              onChange={(e) => setF({ ...f, esnafta_goster: e.target.checked })}
            />
            Esnaf listesinde de göster
          </label>
        </div>

        <button disabled={mesgul} className={ADMIN_BTN}>{mesgul ? "Kaydediliyor…" : duzenleId ? "Değişiklikleri Kaydet" : "Ekle"}</button>
        {mesaj && <p className="text-sm text-lacivert">{mesaj}</p>}
      </form>

      {/* Liste Arama, Filtre ve Güvenli Toplu Silme Çubuğu */}
      <div className={`${ADMIN_KART} space-y-2.5`}>
        <div className="relative">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            className={`${ADMIN_GIRDI} pl-8`}
            placeholder="İşletme adı veya kategori ara..."
            value={arama}
            onChange={(e) => setArama(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {([
            ["tumu", "Tümü"],
            ["sponsor", "Esnaf Sponsorlu"],
            ["hero", "Hero Sponsorlu"],
            ["normal", "Normal"],
            ["gizli", "Gizli"],
          ] as const).map(([kod, ad]) => (
            <button
              key={kod}
              type="button"
              onClick={() => setTurFiltre(kod)}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                turFiltre === kod
                  ? "border-vurgu bg-vurgu text-white"
                  : "border-slate-200 bg-gumus text-lacivert hover:bg-slate-100"
              }`}
            >
              {ad}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {([
              ["tumu", "Tüm Zamanlar"],
              ["24s", "Son 24 Saat"],
              ["7g", "Son 7 Gün"],
              ["30g", "Son 30 Gün"],
            ] as const).map(([kod, ad]) => (
              <button
                key={kod}
                type="button"
                onClick={() => setTarihFiltre(kod)}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                  tarihFiltre === kod
                    ? "border-lacivert bg-lacivert text-white"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {ad}
              </button>
            ))}
          </div>
          {tarihFiltre !== "tumu" && (
            <button
              type="button"
              disabled={topluSiliniyor || silinebilirAdaylar.length === 0}
              onClick={topluSil}
              className="inline-flex items-center gap-1 rounded-full bg-acil px-3 py-1 text-[11px] font-bold text-white transition active:scale-95 disabled:opacity-45"
            >
              <Trash2 size={12} />
              {topluSiliniyor ? "Siliniyor…" : `Gereksizleri Sil (${silinebilirAdaylar.length})`}
            </button>
          )}
        </div>
      </div>

      {filtrelenmisListe.length === 0 && (
        <p className="text-sm text-slate-500">Filtreye uygun esnaf kaydı bulunamadı.</p>
      )}

      {gorunenListe.map((x) => {
        const sponsorAktif = esnafSponsorAktifMi(x, bugun);
        const heroAktif = esnafHeroAktifMi(x, bugun);
        const kartSinif =
          sponsorAktif && heroAktif
            ? "space-y-2 rounded-2xl border border-amber-400/50 bg-gradient-to-r from-amber-500/10 to-emerald-500/10 p-3 shadow-sm dark:border-amber-500/40 dark:from-amber-500/15 dark:to-emerald-500/15"
            : sponsorAktif
              ? "space-y-2 rounded-2xl border border-amber-400/50 bg-amber-500/10 p-3 shadow-sm dark:border-amber-500/40 dark:bg-amber-500/15"
              : heroAktif
                ? "space-y-2 rounded-2xl border border-emerald-400/50 bg-emerald-500/10 p-3 shadow-sm dark:border-emerald-500/40 dark:bg-emerald-500/15"
                : `${ADMIN_KART} space-y-2`;
        return (
        <div key={x.id} className={kartSinif}>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <p className="font-semibold text-lacivert">{x.isletme_adi}</p>
                {x.sponsorlu && (
                  <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-vurgu">
                    ESNAF SPONSORLU{x.sponsor_bitis ? ` · ${x.sponsor_bitis}` : ""}
                  </span>
                )}
                {esnafHeroAktifMi(x, bugun) && (
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-800">
                    HERO SPONSORLU{x.hero_bitis_tarihi ? ` · ${x.hero_bitis_tarihi}` : ""}
                  </span>
                )}
              </div>
              <p className="flex flex-wrap items-center gap-x-1.5 text-xs text-slate-500">
                <span>{ESNAF_ETIKET[x.kategori]}</span>
                {x.telefon && <span className="shrink-0 whitespace-nowrap font-medium text-slate-700">· {x.telefon}</span>}
                <span>· #{x.sira_no}</span>
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-lacivert">
              Yönlendirme: {x.tiklanma_sayaci ?? 0} tıklanma
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <button onClick={() => duzenle(x)} className="rounded bg-lacivert px-2.5 py-1 font-semibold text-white">Düzenle</button>
            <button onClick={() => degistir(x.id, !x.aktif_mi)} className="rounded bg-gumus px-2.5 py-1 font-semibold text-lacivert">{x.aktif_mi ? "Gizle" : "Aç"}</button>
            <button type="button" onClick={() => setSilinecekEsnaf(x)} className="ml-auto text-acil" aria-label={`${x.isletme_adi} kaydını sil`}><Trash2 size={16} /></button>
          </div>
        </div>
        );
      })}
      {kalanAdet > 0 && (
        <button
          type="button"
          onClick={() => setGorunenAdet((n) => n + 15)}
          className="w-full rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-bold text-lacivert shadow-sm transition hover:bg-slate-50 active:scale-[0.99]"
        >
          Daha Fazla Göster ({kalanAdet})
        </button>
      )}

      {(silinecekEsnaf || topluSilOnayAcik) && (
        <div
          className="fixed inset-0 z-[1200] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="esnaf-sil-modal-baslik"
          onClick={() => {
            if (!tekSiliniyor && !topluSiliniyor) {
              setSilinecekEsnaf(null);
              setTopluSilOnayAcik(false);
            }
          }}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-700/70 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-400">
              <Trash2 size={20} />
            </div>
            <h3
              id="esnaf-sil-modal-baslik"
              className="mt-3 text-center text-base font-bold text-slate-900 dark:text-slate-100"
            >
              {silinecekEsnaf ? "Kaydı Sil" : "Toplu Kayıt Sil"}
            </h3>
            <p className="mt-1.5 text-center text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {silinecekEsnaf ? (
                <>
                  &ldquo;{silinecekEsnaf.isletme_adi}&rdquo; kaydını silmek istediğinize emin misiniz? Bu işlem geri alınamaz.
                </>
              ) : (
                <>
                  Seçili tarih aralığındaki aktif ESNAF SPONSORLU / HERO SPONSORLU olmayan{" "}
                  <strong>{silinebilirAdaylar.length}</strong> kayıt kalıcı olarak silinecek. Bu işlem geri alınamaz.
                </>
              )}
            </p>
            <div className="mt-5 flex items-center gap-2.5">
              <button
                type="button"
                disabled={tekSiliniyor || topluSiliniyor}
                onClick={() => {
                  setSilinecekEsnaf(null);
                  setTopluSilOnayAcik(false);
                }}
                className="flex-1 rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                Vazgeç
              </button>
              <button
                type="button"
                disabled={tekSiliniyor || topluSiliniyor}
                onClick={() => {
                  if (silinecekEsnaf) {
                    void tekSilOnayla();
                  } else {
                    void topluSilOnayla();
                  }
                }}
                className="flex-1 rounded-xl bg-red-600 py-2.5 text-xs font-bold text-white transition hover:bg-red-700 disabled:opacity-60"
              >
                {tekSiliniyor || topluSiliniyor ? "Siliniyor..." : "Evet, Sil"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
