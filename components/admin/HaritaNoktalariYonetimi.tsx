"use client";

// DOKUNULMAZ (MASTER_SPEC): Harita noktalarında en fazla 3 fotoğraf sınırı, gorselSikistir + gorselYukle + storageGorselleriSil akışı ve Kapak Yap özelliği korunur.
// Açıkça istenmedikçe değiştirme, yeniden formatlama veya sadeleştirme yapma.

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Edit3, ImagePlus, Trash2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { gorselSikistir } from "@/lib/gorselSikistir";
import { storageGorselleriSil } from "@/lib/storageSil";
import { tersGeocodeAdresGetir } from "@/lib/esnaf";
import { telefonMaskele } from "@/lib/formYardimci";
import { gorselYukle, useListe } from "@/hooks/useAdminListe";
import {
  BULGURLU_MERKEZ,
  HARITA_KATEGORI_LISTESI,
  haritaKategoriBilgi,
  haritaNoktaFotograflari,
  type HaritaKategori,
  type HaritaNoktasi,
} from "@/lib/types";
import { HaritaKategoriIkon } from "@/lib/haritaKategorileri";
import { VARSAYILAN_MAHALLE, type MahalleId } from "@/lib/mahalleler";
import { AdminListeKontrol, AdminSayfalamaButonu } from "./AdminListeAraclari";
import { ADMIN_BTN, ADMIN_GIRDI, ADMIN_KART } from "./types";

type HaritaNoktaFiltre = "tumu" | "aktif" | "pasif" | HaritaKategori;

interface NominatimSonuc {
  place_id: number;
  lat: string;
  lon: string;
  display_name: string;
  address?: {
    road?: string;
    pedestrian?: string;
    footway?: string;
    house_number?: string;
    neighbourhood?: string;
    suburb?: string;
    quarter?: string;
    town?: string;
    city_district?: string;
    district?: string;
    county?: string;
    province?: string;
    city?: string;
  };
}

function koordinatCozumle(metin: string): { lat: number; lng: number } | null {
  const kaliplar = [
    /@(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)/,
    /[?&](?:q|ll)=(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)/,
    /^\s*(-?\d{1,2}\.\d+)\s*[,;\s]\s*(-?\d{1,3}\.\d+)\s*$/,
  ];
  for (const kalip of kaliplar) {
    const m = metin.match(kalip);
    if (m) {
      const lat = Number(m[1]);
      const lng = Number(m[2]);
      if (
        Number.isFinite(lat) &&
        Number.isFinite(lng) &&
        lat >= -90 &&
        lat <= 90 &&
        lng >= -180 &&
        lng <= 180
      ) {
        return { lat, lng };
      }
    }
  }
  return null;
}

function kisaAdresOlustur(sonuc: NominatimSonuc): string {
  const a = sonuc.address;
  if (a) {
    const yol = a.road || a.pedestrian || a.footway;
    const sokak = yol && a.house_number ? `${yol} No: ${a.house_number}` : yol;
    const mahalle = a.neighbourhood || a.suburb || a.quarter;
    const ilce = a.city_district || a.town || a.district || a.county;
    const parcalar = [sokak, mahalle].filter(Boolean);
    if (ilce) {
      parcalar.push(`${ilce} / İstanbul`);
    } else if (parcalar.length > 0) {
      parcalar.push("İstanbul");
    }
    if (parcalar.length > 0) return parcalar.join(", ");
  }

  return sonuc.display_name
    .split(",")
    .map((s) => s.trim())
    .filter(
      (s) =>
        s.length > 0 &&
        !/^\d{5}$/.test(s) &&
        !/marmara bölgesi/i.test(s) &&
        !/türkiye/i.test(s)
    )
    .slice(0, 3)
    .join(", ");
}
type GorselOgesi =
  | { id: string; tip: "mevcut"; url: string }
  | { id: string; tip: "yeni"; file: File; preview: string };

const HARITA_FILTRELER: { kod: HaritaNoktaFiltre; etiket: string }[] = [
  { kod: "tumu", etiket: "Tümü" },
  { kod: "aktif", etiket: "Aktif" },
  { kod: "pasif", etiket: "Pasif" },
  ...HARITA_KATEGORI_LISTESI.map((k) => ({
    kod: k.kod,
    etiket: k.etiket,
  })),
];

const MapPicker = dynamic(() => import("@/components/map/MapPicker"), {
  ssr: false,
  loading: () => <div className="flex h-64 items-center justify-center rounded-xl bg-gumus-koyu text-sm text-slate-500">Harita yükleniyor…</div>,
});

export default function HaritaNoktalariYonetimi({
  aktifMahalle = VARSAYILAN_MAHALLE,
}: {
  aktifMahalle?: MahalleId;
}) {
  const [liste, yenile] = useListe<HaritaNoktasi>("harita_noktalari", "created_at", false, {
    mahalleId: aktifMahalle,
  });
  const bos = { ad: "", kategori: "muhtarlik", telefon: "", calisma_saatleri: "", adres: "", aciklama: "", enlem: "", boylam: "" };
  const [f, setF] = useState(bos);
  const [mesaj, setMesaj] = useState("");
  const [arama, setArama] = useState("");
  const [filtre, setFiltre] = useState<HaritaNoktaFiltre>("tumu");
  const [gorunenAdet, setGorunenAdet] = useState(5);
  const [seciliIdler, setSeciliIdler] = useState<string[]>([]);
  const [topluSiliniyor, setTopluSiliniyor] = useState(false);
  const [adresYukleniyor, setAdresYukleniyor] = useState(false);
  const [adresAramaMetni, setAdresAramaMetni] = useState("");
  const [adresAraniyor, setAdresAraniyor] = useState(false);
  const [adresAramaHata, setAdresAramaHata] = useState("");
  const [aramaSonuclari, setAramaSonuclari] = useState<NominatimSonuc[]>([]);
  const [duzenlenenId, setDuzenlenenId] = useState<string | null>(null);
  const [mesgul, setMesgul] = useState(false);
  const [gorselOgeleri, setGorselOgeleri] = useState<GorselOgesi[]>([]);
  const dosyaInputRef = useRef<HTMLInputElement>(null);
  const adresIstekRef = useRef<AbortController | null>(null);
  const adresAramaRef = useRef<AbortController | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    return () => {
      adresIstekRef.current?.abort();
    };
  }, []);

  const gorselleriTemizle = (ogeler: GorselOgesi[]) => {
    for (const o of ogeler) {
      if (o.tip === "yeni") URL.revokeObjectURL(o.preview);
    }
  };

  const yeniDosyalarEkle = (dosyalar: File[]) => {
    if (!dosyalar.length) return;
    setGorselOgeleri((prev) => {
      const kalan = Math.max(0, 3 - prev.length);
      if (kalan <= 0) {
        setMesaj("En fazla 3 fotoğraf ekleyebilirsiniz.");
        return prev;
      }
      if (dosyalar.length > kalan) {
        setMesaj(`En fazla 3 fotoğraf ekleyebilirsiniz (${kalan} adet eklendi).`);
      }
      const eklenecek = dosyalar.slice(0, kalan).map((file) => ({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        tip: "yeni" as const,
        file,
        preview: URL.createObjectURL(file),
      }));
      return [...prev, ...eklenecek];
    });
  };

  const gorselKaldir = (idx: number) => {
    setGorselOgeleri((prev) => {
      const hedef = prev[idx];
      if (hedef?.tip === "yeni") URL.revokeObjectURL(hedef.preview);
      return prev.filter((_, i) => i !== idx);
    });
  };

  const kapakYap = (idx: number) => {
    if (idx <= 0 || idx >= gorselOgeleri.length) return;
    setGorselOgeleri((prev) => [prev[idx], ...prev.filter((_, i) => i !== idx)]);
  };

  useEffect(() => {
    setGorunenAdet(5);
    setSeciliIdler([]);
  }, [filtre, arama]);

  const filtrelenmisListe = useMemo(() => {
    const q = arama.trim().toLocaleLowerCase("tr-TR");
    return liste.filter((n) => {
      if (filtre === "aktif" && !n.aktif_mi) return false;
      if (filtre === "pasif" && n.aktif_mi) return false;
      if (filtre !== "tumu" && filtre !== "aktif" && filtre !== "pasif" && n.kategori !== filtre) return false;
      if (!q) return true;
      const metin = [n.ad, n.adres ?? "", n.aciklama ?? "", haritaKategoriBilgi(n.kategori).etiket]
        .join(" ")
        .toLocaleLowerCase("tr-TR");
      return metin.includes(q);
    });
  }, [liste, filtre, arama]);

  const gorunenListe = filtrelenmisListe.slice(0, gorunenAdet);
  const kalanAdet = filtrelenmisListe.length - gorunenListe.length;
  const gorunenIdler = gorunenListe.map((n) => n.id);
  const tumuSecili = gorunenIdler.length > 0 && gorunenIdler.every((id) => seciliIdler.includes(id));

  const secimDegistir = (id: string) => {
    setSeciliIdler((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const tumunuSecDegistir = () => {
    if (tumuSecili) {
      setSeciliIdler((prev) => prev.filter((id) => !gorunenIdler.includes(id)));
    } else {
      setSeciliIdler((prev) => Array.from(new Set([...prev, ...gorunenIdler])));
    }
  };

  const topluSil = async () => {
    if (seciliIdler.length === 0 || topluSiliniyor) return;
    const adet = seciliIdler.length;
    if (!confirm(`Seçili ${adet} harita noktası silinecek. Onaylıyor musunuz?`)) return;
    setTopluSiliniyor(true);
    try {
      const silinecekGorseller = liste
        .filter((n) => seciliIdler.includes(n.id))
        .flatMap((n) => haritaNoktaFotograflari(n));
      const { error } = await createClient().from("harita_noktalari").delete().in("id", seciliIdler);
      if (error) throw error;
      await storageGorselleriSil("duyuru-gorselleri", silinecekGorseller);
      setSeciliIdler([]);
      setMesaj(`${adet} harita noktası silindi.`);
      yenile();
    } catch (err: any) {
      setMesaj(err?.message ?? "Toplu silme hatası.");
    } finally {
      setTopluSiliniyor(false);
    }
  };

  const enlem = f.enlem === "" ? null : Number(f.enlem);
  const boylam = f.boylam === "" ? null : Number(f.boylam);

  const formuSifirla = () => {
    adresIstekRef.current?.abort();
    adresAramaRef.current?.abort();
    setAdresYukleniyor(false);
    setAdresAraniyor(false);
    setAdresAramaMetni("");
    setAdresAramaHata("");
    setAramaSonuclari([]);
    setDuzenlenenId(null);
    setF(bos);
    setGorselOgeleri((prev) => {
      gorselleriTemizle(prev);
      return [];
    });
  };

  const duzenleAc = (n: HaritaNoktasi) => {
    adresIstekRef.current?.abort();
    adresAramaRef.current?.abort();
    setAdresYukleniyor(false);
    setAdresAraniyor(false);
    setAdresAramaMetni("");
    setAdresAramaHata("");
    setAramaSonuclari([]);
    setDuzenlenenId(n.id);
    setF({
      ad: n.ad,
      kategori: n.kategori,
      telefon: n.telefon ?? "",
      calisma_saatleri: n.calisma_saatleri ?? "",
      adres: n.adres ?? "",
      aciklama: n.aciklama ?? "",
      enlem: String(n.enlem),
      boylam: String(n.boylam),
    });
    setGorselOgeleri((prev) => {
      gorselleriTemizle(prev);
      return haritaNoktaFotograflari(n).map((url, idx) => ({
        id: `mevcut-${n.id}-${idx}`,
        tip: "mevcut" as const,
        url,
      }));
    });
    setMesaj("");
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const kaydet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (enlem == null || boylam == null || Number.isNaN(enlem) || Number.isNaN(boylam)) {
      return setMesaj("Lütfen haritadan veya adres arayarak geçerli bir konum seçin.");
    }
    if (gorselOgeleri.length > 3) {
      return setMesaj("En fazla 3 fotoğraf ekleyebilirsiniz.");
    }
    setMesgul(true);
    setMesaj("");
    try {
      const sonUrls: string[] = [];
      for (const oge of gorselOgeleri.slice(0, 3)) {
        if (oge.tip === "mevcut") {
          sonUrls.push(oge.url);
        } else {
          const sikisik = await gorselSikistir(oge.file, 1080, 0.82);
          const url = await gorselYukle("duyuru-gorselleri", sikisik);
          sonUrls.push(url);
        }
      }

      const db = createClient();
      const veri = {
        ad: f.ad.trim(),
        kategori: f.kategori,
        telefon: f.telefon || null,
        calisma_saatleri: f.calisma_saatleri || null,
        adres: f.adres || null,
        aciklama: f.aciklama || null,
        enlem,
        boylam,
        gorsel_url: sonUrls[0] ?? null,
        fotograflar: sonUrls,
      };
      if (duzenlenenId) {
        const oncekiKayit = liste.find((x) => x.id === duzenlenenId);
        const { error } = await db.from("harita_noktalari").update(veri).eq("id", duzenlenenId);
        if (error) {
          setMesaj(error.message);
        } else {
          if (oncekiKayit) {
            const kaldirilanlar = haritaNoktaFotograflari(oncekiKayit).filter((u) => !sonUrls.includes(u));
            await storageGorselleriSil("duyuru-gorselleri", kaldirilanlar);
          }
          setMesaj("Pin güncellendi.");
          formuSifirla();
          await yenile();
        }
      } else {
        const { error } = await db.from("harita_noktalari").insert({
          ...veri,
          mahalle_id: aktifMahalle,
          aktif_mi: true,
        });
        if (error) {
          setMesaj(error.message);
        } else {
          setMesaj("Pin eklendi.");
          formuSifirla();
          setArama("");
          setFiltre("tumu");
          await yenile();
        }
      }
    } catch (err: any) {
      setMesaj(err?.message ?? "Fotoğraf yüklenirken hata oluştu.");
    } finally {
      setMesgul(false);
    }
  };

  const durumDegistir = async (id: string, aktif_mi: boolean) => {
    await createClient().from("harita_noktalari").update({ aktif_mi }).eq("id", id);
    await yenile();
  };

  const sil = async (id: string) => {
    if (confirm("Pin silinsin mi?")) {
      const kayit = liste.find((x) => x.id === id);
      await createClient().from("harita_noktalari").delete().eq("id", id);
      if (kayit) {
        await storageGorselleriSil("duyuru-gorselleri", haritaNoktaFotograflari(kayit));
      }
      if (duzenlenenId === id) formuSifirla();
      await yenile();
    }
  };

  const konumSecildi = async (la: number, lo: number) => {
    setF((p) => ({ ...p, enlem: la.toFixed(6), boylam: lo.toFixed(6) }));
    adresIstekRef.current?.abort();
    const controller = new AbortController();
    adresIstekRef.current = controller;
    setAdresYukleniyor(true);
    try {
      const adres = await tersGeocodeAdresGetir(la, lo, controller.signal);
      if (!controller.signal.aborted && adres) {
        setF((p) => ({ ...p, adres }));
      }
    } catch {
      // Ağ hatası veya iptal durumunda enlem/boylam seçimini koru
    } finally {
      if (adresIstekRef.current === controller) {
        setAdresYukleniyor(false);
      }
    }
  };

  const aramaSonucuSec = (sonuc: NominatimSonuc) => {
    const la = Number(sonuc.lat);
    const lo = Number(sonuc.lon);
    if (Number.isNaN(la) || Number.isNaN(lo)) return;
    const kisaAdres = kisaAdresOlustur(sonuc);
    setF((p) => ({
      ...p,
      enlem: la.toFixed(6),
      boylam: lo.toFixed(6),
      adres: kisaAdres || p.adres,
    }));
    setAdresAramaMetni(kisaAdres);
    setAramaSonuclari([]);
    setAdresAramaHata("");
  };

  const adresAra = async () => {
    const ham = adresAramaMetni.trim();
    if (!ham || adresAraniyor) return;

    const dogrudanKoordinat = koordinatCozumle(ham);
    if (dogrudanKoordinat) {
      setAramaSonuclari([]);
      setAdresAramaHata("");
      await konumSecildi(dogrudanKoordinat.lat, dogrudanKoordinat.lng);
      return;
    }

    adresAramaRef.current?.abort();
    const controller = new AbortController();
    adresAramaRef.current = controller;
    setAdresAraniyor(true);
    setAdresAramaHata("");
    setAramaSonuclari([]);

    const sorguYap = async (q: string): Promise<NominatimSonuc[]> => {
      const params = new URLSearchParams({
        q,
        format: "json",
        addressdetails: "1",
        countrycodes: "tr",
        limit: "8",
        viewbox: "28.45,41.35,29.65,40.80",
        bounded: "1",
      });
      const res = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`, {
        signal: controller.signal,
        headers: { "Accept-Language": "tr" },
      });
      if (!res.ok) throw new Error("Arama başarısız");
      const veri = (await res.json()) as NominatimSonuc[];
      return veri.filter((s) => {
        const il = (s.address?.province || s.address?.city || "").toLocaleLowerCase("tr-TR");
        return !il || il.includes("istanbul");
      });
    };

    try {
      const ilkSonuclar = await sorguYap(ham);
      const birlesik = new Map<number, NominatimSonuc>();
      for (const s of ilkSonuclar) birlesik.set(s.place_id, s);

      if (birlesik.size < 8) {
        const varyant = ham
          .replace(/\b(sokak|sok\.?|sk\.?)\b/gi, "sokağı")
          .replace(/\b(cadde|cad\.?|cd\.?)\b/gi, "caddesi");

        if (varyant.toLocaleLowerCase("tr-TR") !== ham.toLocaleLowerCase("tr-TR")) {
          const ekSonuclar = await sorguYap(varyant);
          for (const s of ekSonuclar) {
            if (!birlesik.has(s.place_id)) birlesik.set(s.place_id, s);
          }
        }
      }

      if (controller.signal.aborted) return;

      const sonuclar = Array.from(birlesik.values()).slice(0, 8);
      if (sonuclar.length === 0) {
        setAdresAramaHata(
          "İstanbul genelinde bulunamadı. Haritadan dokunarak seçebilir veya Google Maps koordinatı yapıştırabilirsiniz."
        );
      } else {
        setAramaSonuclari(sonuclar);
      }
    } catch {
      if (!controller.signal.aborted) {
        setAdresAramaHata(
          "İstanbul genelinde bulunamadı. Haritadan dokunarak seçebilir veya Google Maps koordinatı yapıştırabilirsiniz."
        );
      }
    } finally {
      if (adresAramaRef.current === controller) {
        setAdresAraniyor(false);
      }
    }
  };

  return (
    <>
      <form ref={formRef} onSubmit={kaydet} className={`${ADMIN_KART} space-y-2`}>
        <h2 className="font-bold text-lacivert">{duzenlenenId ? "Harita Noktasını Düzenle" : "Yeni Harita Noktası"}</h2>
        <p className="text-xs text-slate-500">Adres arayın veya haritayı kaydırarak kırmızı iğneyi konumun üzerine getirin.</p>

        <div className="space-y-1.5">
          <div className="flex gap-2">
            <input
              type="text"
              className={`${ADMIN_GIRDI} flex-1`}
              placeholder="Adres ara veya yapıştır (ör. Libadiye Cd. No: 12)"
              value={adresAramaMetni}
              onChange={(e) => {
                setAdresAramaMetni(e.target.value);
                if (adresAramaHata) setAdresAramaHata("");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  adresAra();
                }
              }}
            />
            <button
              type="button"
              onClick={adresAra}
              disabled={adresAraniyor || !adresAramaMetni.trim()}
              className={`${ADMIN_BTN} shrink-0`}
            >
              {adresAraniyor ? "Aranıyor…" : "Bul"}
            </button>
          </div>
          {adresAramaHata && (
            <p className="text-xs font-medium text-amber-700">{adresAramaHata}</p>
          )}
          {aramaSonuclari.length > 0 && (
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white shadow-sm">
              {aramaSonuclari.map((s) => (
                <button
                  key={s.place_id}
                  type="button"
                  onClick={() => aramaSonucuSec(s)}
                  className="block w-full px-3 py-2 text-left text-xs text-slate-700 transition hover:bg-slate-50"
                >
                  {s.display_name}
                </button>
              ))}
            </div>
          )}
        </div>

        <MapPicker enlem={enlem} boylam={boylam} onSec={konumSecildi} merkezPinModu />
        <p className="text-[11px] font-medium text-slate-500">
          {enlem != null && boylam != null && !Number.isNaN(enlem) && !Number.isNaN(boylam)
            ? `Seçilen konum: ${enlem.toFixed(4)}, ${boylam.toFixed(4)}`
            : "Henüz konum seçilmedi"}
        </p>
        <input className={ADMIN_GIRDI} placeholder="Mekan adı *" required maxLength={70} value={f.ad} onChange={(e) => setF({ ...f, ad: e.target.value })} />
        <select className={ADMIN_GIRDI} value={f.kategori} onChange={(e) => setF({ ...f, kategori: e.target.value })}>
          {HARITA_KATEGORI_LISTESI.map((k) => (
            <option key={k.kod} value={k.kod}>{k.etiket}</option>
          ))}
        </select>
        <input className={ADMIN_GIRDI} type="tel" inputMode="numeric" maxLength={14} placeholder="Telefon (05XX XXX XX XX)" value={f.telefon} onChange={(e) => setF({ ...f, telefon: telefonMaskele(e.target.value) })} />
        <input className={ADMIN_GIRDI} placeholder="Çalışma saatleri (Hafta içi 08:00-17:00)" value={f.calisma_saatleri} onChange={(e) => setF({ ...f, calisma_saatleri: e.target.value })} />
        <div className="space-y-1">
          <input
            className={ADMIN_GIRDI}
            placeholder={adresYukleniyor ? "Adres alınıyor..." : "Açık adres"}
            value={f.adres}
            onChange={(e) => setF({ ...f, adres: e.target.value })}
          />
          {adresYukleniyor && (
            <p className="text-[11px] font-medium text-slate-500">Adres alınıyor...</p>
          )}
        </div>
        <textarea className={ADMIN_GIRDI} placeholder="Açıklama" rows={2} value={f.aciklama} onChange={(e) => setF({ ...f, aciklama: e.target.value })} />
        <div className="space-y-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600">Fotoğraflar (isteğe bağlı, en fazla 3)</span>
            <span className="text-[11px] font-medium text-slate-500">{gorselOgeleri.length}/3</span>
          </div>
          {gorselOgeleri.length > 0 && (
            <div className="flex flex-wrap gap-3">
              {gorselOgeleri.map((oge, idx) => {
                const src = oge.tip === "mevcut" ? oge.url : oge.preview;
                return (
                  <div key={oge.id} className="flex flex-col items-center gap-1.5">
                    <div
                      className={`relative h-20 w-20 overflow-hidden rounded-xl border border-slate-200 bg-white ${
                        idx === 0 ? "ring-2 ring-[#f97316]" : ""
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={src} alt={`Fotoğraf ${idx + 1}`} className="h-full w-full object-cover" />
                      <button
                        type="button"
                        disabled={mesgul}
                        onClick={() => gorselKaldir(idx)}
                        aria-label="Fotoğrafı kaldır"
                        className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-lacivert/85 text-white shadow transition hover:bg-lacivert"
                      >
                        <X size={12} />
                      </button>
                    </div>
                    {idx === 0 ? (
                      <span className="rounded-md bg-[#f97316]/15 px-2 py-0.5 text-[11px] font-semibold text-[#c2410c]">
                        Kapak
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={mesgul}
                        onClick={() => kapakYap(idx)}
                        className="rounded-md border border-[#d5d0c8] bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 transition hover:bg-stone-50 active:scale-95 disabled:opacity-50"
                      >
                        Kapak Yap
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
          <input
            ref={dosyaInputRef}
            type="file"
            accept="image/*,.heic,.heif,.webp"
            multiple
            className="hidden"
            onChange={(e) => {
              const secilenler = Array.from(e.target.files ?? []);
              e.target.value = "";
              yeniDosyalarEkle(secilenler);
            }}
          />
          <button
            type="button"
            disabled={gorselOgeleri.length >= 3 || mesgul}
            onClick={() => dosyaInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-lacivert transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ImagePlus size={14} />
            {gorselOgeleri.length >= 3 ? "En fazla 3 fotoğraf eklendi" : "Fotoğraf Ekle"}
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button disabled={mesgul} className={ADMIN_BTN}>
            {mesgul ? "Kaydediliyor…" : duzenlenenId ? "Güncelle" : "Pin Ekle"}
          </button>
          {duzenlenenId && (
            <button
              type="button"
              onClick={formuSifirla}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-600"
            >
              Vazgeç
            </button>
          )}
        </div>
        {mesaj && <p className="text-sm text-lacivert">{mesaj}</p>}
      </form>
      <AdminListeKontrol
        arama={arama}
        onAramaDegistir={setArama}
        aramaPlaceholder="Nokta adı veya adres ara..."
        filtre={filtre}
        onFiltreDegistir={setFiltre}
        filtreler={HARITA_FILTRELER}
        gorunenAdet={gorunenListe.length}
        tumuSecili={tumuSecili}
        onTumunuSecDegistir={tumunuSecDegistir}
        seciliAdet={seciliIdler.length}
        onTopluSil={topluSil}
        topluSiliniyor={topluSiliniyor}
      />
      {filtrelenmisListe.length === 0 && <p className="text-sm text-slate-500">Bu filtreye uygun harita noktası yok.</p>}
      {gorunenListe.map((n) => {
        const kat = haritaKategoriBilgi(n.kategori);
        const gizliMi = n.aktif_mi === false;
        const fotolar = haritaNoktaFotograflari(n);
        return (
        <div key={n.id} className={`${ADMIN_KART} ${gizliMi ? "opacity-70" : ""}`}>
          <div className="flex items-start gap-2.5">
            <input
              type="checkbox"
              checked={seciliIdler.includes(n.id)}
              onChange={() => secimDegistir(n.id)}
              aria-label={`${n.ad} noktasını seç`}
              className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-vurgu"
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${kat.rozetSinif}`}>
                  <HaritaKategoriIkon kategori={n.kategori} size={11} />
                  {kat.etiket}
                </span>
                {gizliMi && (
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                    Gizli
                  </span>
                )}
              </div>
              <p className="mt-1 font-semibold text-lacivert">{n.ad}</p>
              <p className="text-xs text-slate-500">{n.enlem.toFixed(4)}, {n.boylam.toFixed(4)}</p>
            </div>
            {fotolar.length > 0 && (
              <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={fotolar[0]}
                  alt={n.ad}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
                {fotolar.length > 1 && (
                  <span className="absolute left-0.5 top-0.5 rounded bg-slate-900/75 px-1 text-[9px] font-bold leading-tight text-white">
                    +{fotolar.length - 1}
                  </span>
                )}
              </div>
            )}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => durumDegistir(n.id, gizliMi)}
              className="rounded bg-gumus px-2 py-1"
            >
              {gizliMi ? "Göster" : "Gizle"}
            </button>
            <button
              type="button"
              onClick={() => duzenleAc(n)}
              className="flex items-center gap-1 rounded bg-slate-100 px-2 py-1 font-semibold text-lacivert"
            >
              <Edit3 size={12} /> Düzenle
            </button>
            <button type="button" onClick={() => sil(n.id)} className="ml-auto text-acil">
              <Trash2 size={16} />
            </button>
          </div>
        </div>
        );
      })}
      <AdminSayfalamaButonu
        toplamAdet={filtrelenmisListe.length}
        kalanAdet={kalanAdet}
        onDahaFazla={() => setGorunenAdet((n) => n + 10)}
        onDahaAz={() => setGorunenAdet(5)}
      />
    </>
  );
}
