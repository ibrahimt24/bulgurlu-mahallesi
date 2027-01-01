"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Clock,
  FileUp,
  ImageIcon,
  ImagePlus,
  Link2,
  Loader2,
  LocateFixed,
  MapPin,
  Pencil,
  Plus,
  Store,
  Trash2,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { telefonMaskele } from "@/lib/formYardimci";
import { gorselSikistir } from "@/lib/gorselSikistir";
import { storageGorselSil, storageGorselleriSil } from "@/lib/storageSil";
import { koordinatCoz, tersGeocodeAdresGetir } from "@/lib/esnaf";
import {
  esnafInstagramEtiketi,
  esnafKategoriYardimci,
  geciciDurumAktifMi,
  geciciDurumSaatMetni,
  vitrinOdakFormatla,
  vitrinOdakParse,
} from "@/lib/esnafSistemi";
import {
  ESNAF_IKON_HAVUZU,
  ESNAF_PIN_RENKLERI,
  EsnafKategoriIkon,
  esnafPinIkonuNormalize,
} from "@/lib/esnafKategorileriIkon";
import FormOnayModal from "@/components/FormOnayModal";
import LightboxModal from "@/components/LightboxModal";
import CalismaSaatleriSecici from "@/components/common/CalismaSaatleriSecici";
import { ADMIN_BTN, ADMIN_GIRDI, ADMIN_KART } from "../types";
import type { EsnafBolge, EsnafIsletme, EsnafKategoriKayit, EsnafTalep } from "./tipler";

const MapPicker = dynamic(() => import("@/components/map/MapPicker"), {
  ssr: false,
  loading: () => (
    <div className="flex h-48 items-center justify-center rounded-xl bg-gumus text-xs text-slate-500">
      Harita yükleniyor…
    </div>
  ),
});

type TarihFiltre = "tumu" | "bugun" | "son7" | "son30" | "ozel";
type TarihSiralama = "yeni" | "eski";

function bugunTarihInput(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function isoToTarihInput(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function tarihInputToIso(deger: string): string {
  const [y, m, g] = deger.split("-").map(Number);
  if (!y || !m || !g) return new Date().toISOString();
  return new Date(y, m - 1, g, 12, 0, 0).toISOString();
}

function tarihTrFormat(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function ayEkleTarih(mevcut?: string | null, aySayisi = 1): string {
  const bugun = new Date();
  const taban = new Date(bugun.getFullYear(), bugun.getMonth(), bugun.getDate());
  if (mevcut) {
    const [y, m, g] = mevcut.split("-").map(Number);
    if (y && m && g) {
      const mTarih = new Date(y, m - 1, g);
      if (mTarih.getTime() > taban.getTime()) {
        mTarih.setMonth(mTarih.getMonth() + aySayisi);
        return `${mTarih.getFullYear()}-${String(mTarih.getMonth() + 1).padStart(2, "0")}-${String(mTarih.getDate()).padStart(2, "0")}`;
      }
    }
  }
  taban.setMonth(taban.getMonth() + aySayisi);
  return `${taban.getFullYear()}-${String(taban.getMonth() + 1).padStart(2, "0")}-${String(taban.getDate()).padStart(2, "0")}`;
}

function kisaTarihTr(tarihStr?: string | null): string {
  if (!tarihStr) return "";
  const [y, m, g] = tarihStr.split("-");
  if (!y || !m || !g) return tarihStr;
  return `${g}.${m}.${y}`;
}

interface EsnafFormState {
  bolge_id: string;
  kategori_id: string;
  ad: string;
  adres: string;
  harita_url: string;
  lat: number | null;
  lng: number | null;
  telefon: string;
  whatsapp: string;
  instagram: string;
  web_sitesi: string;
  katalog_url: string;
  pin_ikonu: string;
  pin_rengi: string;
  calisma_saatleri: string;
  aciklama: string;
  ek_aciklama: string;
  isletme_tipi: "isletme" | "bireysel";
  gel_al_aktif: boolean;
  paket_aktif: boolean;
  min_paket_tutari: string;
  kapida_nakit: boolean;
  kapida_kart: boolean;
  yemek_karti: boolean;
  nakit: boolean;
  kredi_karti: boolean;
  banka_karti: boolean;
  hayvan_dostu: boolean;
  paket: "standart" | "mahalle_destekcisi";
  paket_bitis_tarihi: string;
  kurucu_uye: boolean;
  sponsorlu: boolean;
  sponsor_bitis: string;
  siparis_url: string;
  kampanya_metni: string;
  hero_goster: boolean;
  hero_bitis_tarihi: string;
  esnafta_goster: boolean;
  vitrin_gorseli_url: string;
  vitrin_odak: string;
  gecici_paket_servis_kapali_bitis: string | null;
  gecici_sadece_nakit_bitis: string | null;
  aktif: boolean;
  olusturma_tarihi: string;
  menu_gorselleri: string[];
}

const BOS_FORM = (bolgeId = "", kategoriId = ""): EsnafFormState => ({
  bolge_id: bolgeId,
  kategori_id: kategoriId,
  ad: "",
  adres: "",
  harita_url: "",
  lat: null,
  lng: null,
  telefon: "",
  whatsapp: "",
  instagram: "",
  web_sitesi: "",
  katalog_url: "",
  pin_ikonu: "varsayilan",
  pin_rengi: "",
  calisma_saatleri: "",
  aciklama: "",
  ek_aciklama: "",
  isletme_tipi: "isletme",
  gel_al_aktif: false,
  paket_aktif: false,
  min_paket_tutari: "",
  kapida_nakit: false,
  kapida_kart: false,
  yemek_karti: false,
  nakit: false,
  kredi_karti: false,
  banka_karti: false,
  hayvan_dostu: false,
  paket: "standart",
  paket_bitis_tarihi: "",
  kurucu_uye: false,
  sponsorlu: false,
  sponsor_bitis: "",
  siparis_url: "",
  kampanya_metni: "",
  hero_goster: false,
  hero_bitis_tarihi: "",
  esnafta_goster: true,
  vitrin_gorseli_url: "",
  vitrin_odak: "50% 50%",
  gecici_paket_servis_kapali_bitis: null,
  gecici_sadece_nakit_bitis: null,
  aktif: true,
  olusturma_tarihi: bugunTarihInput(),
  menu_gorselleri: [],
});

async function gorselJpegBase64(dosyaGirdi: File): Promise<{ base64: string; mimeType: string }> {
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
}

export default function EsnaflarAltSekmesi({
  isletmeler,
  bolgeler,
  kategoriler,
  yukleniyor,
  onYenile,
  doldurulacakTalep = null,
  onTalepKullanildi,
}: {
  isletmeler: EsnafIsletme[];
  bolgeler: EsnafBolge[];
  kategoriler: EsnafKategoriKayit[];
  yukleniyor: boolean;
  onYenile: () => Promise<void> | void;
  doldurulacakTalep?: EsnafTalep | null;
  onTalepKullanildi?: () => void;
}) {
  const [formAcik, setFormAcik] = useState(false);
  const [duzenleId, setDuzenleId] = useState<string | null>(null);
  const [f, setF] = useState<EsnafFormState>(BOS_FORM());
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [durumDegisenId, setDurumDegisenId] = useState<string | null>(null);
  const [hata, setHata] = useState("");
  const [arama, setArama] = useState("");
  const [bolgeFiltre, setBolgeFiltre] = useState("tumu");
  const [katFiltre, setKatFiltre] = useState("tumu");
  const [tarihFiltre, setTarihFiltre] = useState<TarihFiltre>("tumu");
  const [ozelTarih, setOzelTarih] = useState("");
  const [tarihSiralama, setTarihSiralama] = useState<TarihSiralama>("yeni");
  const [duzenleOrijinalTarih, setDuzenleOrijinalTarih] = useState<string | null>(null);
  const [onayModal, setOnayModal] = useState<{ baslik: string; aciklama: string } | null>(null);
  const [lightbox, setLightbox] = useState<{ url: string; urls: string[]; alt: string } | null>(null);

  // Hızlı ekleme & konum araçları
  const [taraniyor, setTaraniyor] = useState(false);
  const [taraHata, setTaraHata] = useState("");
  const [taraBasari, setTaraBasari] = useState("");
  const [konumAliniyor, setKonumAliniyor] = useState(false);
  const [konumBilgi, setKonumBilgi] = useState("");
  const [haritaAcik, setHaritaAcik] = useState(false);
  const [vitrinYukleniyor, setVitrinYukleniyor] = useState(false);
  const [galeriYukleniyor, setGaleriYukleniyor] = useState(false);
  const [pdfYukleniyor, setPdfYukleniyor] = useState(false);
  const [pdfIlerleme, setPdfIlerleme] = useState("");
  const [pdfGuncellendi, setPdfGuncellendi] = useState(false);
  const [seciliPaketDk, setSeciliPaketDk] = useState<number | null>(null);
  const [seciliNakitDk, setSeciliNakitDk] = useState<number | null>(null);
  const surukleBasRef = useRef<{
    pointerX: number;
    pointerY: number;
    startX: number;
    startY: number;
    w: number;
    h: number;
  } | null>(null);

  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!doldurulacakTalep) return;
    const mahalleBolge = doldurulacakTalep.mahalle
      ? bolgeler.find((b) =>
          b.slug.toLocaleLowerCase("tr-TR").includes(doldurulacakTalep.mahalle!.toLocaleLowerCase("tr-TR"))
        )
      : undefined;
    const eslesenKat = doldurulacakTalep.kategori_id
      ? kategoriler.find((k) => k.id === doldurulacakTalep.kategori_id)
      : doldurulacakTalep.kategori_adi
        ? kategoriler.find((k) => k.ad.toLocaleLowerCase("tr-TR") === doldurulacakTalep.kategori_adi!.toLocaleLowerCase("tr-TR"))
        : undefined;
    setDuzenleId(null);
    setDuzenleOrijinalTarih(null);
    setHata("");
    setTaraHata("");
    setTaraBasari("");
    setKonumBilgi("");
    setHaritaAcik(false);
    setSeciliPaketDk(null);
    setSeciliNakitDk(null);
    setF({
      ...BOS_FORM(mahalleBolge?.id ?? bolgeler[0]?.id ?? "", eslesenKat?.id ?? kategoriler[0]?.id ?? ""),
      isletme_tipi: doldurulacakTalep.isletme_tipi === "bireysel" ? "bireysel" : "isletme",
      ad: doldurulacakTalep.isletme_adi,
      telefon: doldurulacakTalep.telefon ? telefonMaskele(doldurulacakTalep.telefon) : "",
      whatsapp: doldurulacakTalep.whatsapp ? telefonMaskele(doldurulacakTalep.whatsapp) : "",
      instagram: doldurulacakTalep.instagram ?? "",
      adres: doldurulacakTalep.adres ?? "",
      calisma_saatleri: doldurulacakTalep.calisma_saatleri ?? "",
      aciklama: doldurulacakTalep.aciklama ?? "",
      paket: "standart",
    });
    setFormAcik(true);
    onTalepKullanildi?.();
    requestAnimationFrame(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }, [doldurulacakTalep, bolgeler, kategoriler, onTalepKullanildi]);
  const kameraInputRef = useRef<HTMLInputElement>(null);
  const galeriInputRef = useRef<HTMLInputElement>(null);
  const vitrinDosyaRef = useRef<HTMLInputElement>(null);
  const menuDosyaRef = useRef<HTMLInputElement>(null);
  const pdfDosyaRef = useRef<HTMLInputElement>(null);

  const ESNAF_BUCKET = "esnaf-gorselleri";

  const vitrinGorselYukle = async (dosya: File | null) => {
    if (!dosya) return;
    setHata("");
    setVitrinYukleniyor(true);
    try {
      const sikisik = await gorselSikistir(dosya, 1080, 0.82);
      const uzanti = sikisik.name.split(".").pop() || "webp";
      const klasor = duzenleId || "admin-yeni";
      const yol = `${klasor}/vitrin-${Date.now()}.${uzanti}`;
      const supabase = createClient();
      const { error: uploadErr } = await supabase.storage
        .from(ESNAF_BUCKET)
        .upload(yol, sikisik, { contentType: sikisik.type || "image/webp" });
      if (uploadErr) {
        setHata(`Vitrin görseli yüklenemedi: ${uploadErr.message}`);
        return;
      }
      const publicUrl = supabase.storage.from(ESNAF_BUCKET).getPublicUrl(yol).data.publicUrl;
      setF((prev) => ({
        ...prev,
        vitrin_gorseli_url: publicUrl,
        vitrin_odak: "50% 50%",
      }));
    } catch {
      setHata("Vitrin görseli sıkıştırılamadı veya yüklenemedi.");
    } finally {
      setVitrinYukleniyor(false);
    }
  };

  const menuGorselEkle = async (dosya: File | null) => {
    if (!dosya) return;
    if (f.menu_gorselleri.length >= 10) {
      setHata("En fazla 10 menü/ürün görseli ekleyebilirsiniz.");
      return;
    }
    setHata("");
    setGaleriYukleniyor(true);
    try {
      const sikisik = await gorselSikistir(dosya, 1080, 0.82);
      const uzanti = sikisik.name.split(".").pop() || "webp";
      const klasor = duzenleId || "admin-yeni";
      const yol = `${klasor}/menu-${Date.now()}-${f.menu_gorselleri.length}.${uzanti}`;
      const supabase = createClient();
      const { error: uploadErr } = await supabase.storage
        .from(ESNAF_BUCKET)
        .upload(yol, sikisik, { contentType: sikisik.type || "image/webp" });
      if (uploadErr) {
        setHata(`Görsel yüklenemedi: ${uploadErr.message}`);
        return;
      }
      const publicUrl = supabase.storage.from(ESNAF_BUCKET).getPublicUrl(yol).data.publicUrl;
      setF((prev) => ({
        ...prev,
        menu_gorselleri: [...prev.menu_gorselleri, publicUrl],
      }));
    } catch {
      setHata("Görsel sıkıştırılamadı veya yüklenemedi.");
    } finally {
      setGaleriYukleniyor(false);
    }
  };

  const pdfKatalogYukle = async (dosya: File | null) => {
    if (!dosya) return;
    if (dosya.type !== "application/pdf" && !dosya.name.toLowerCase().endsWith(".pdf")) {
      setHata("Lütfen geçerli bir PDF dosyası seçin.");
      return;
    }
    setHata("");
    setPdfYukleniyor(true);
    setPdfIlerleme("PDF okunuyor...");
    try {
      const pdfjsLib = await import("pdfjs-dist");
      pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

      const buffer = await dosya.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
      const toplam = pdf.numPages;
      if (toplam === 0) {
        setHata("PDF dosyasında sayfa bulunamadı.");
        return;
      }

      const supabase = createClient();
      const klasor = duzenleId || "admin-yeni";
      const yeniUrller: string[] = [];

      for (let sayfaNo = 1; sayfaNo <= toplam; sayfaNo++) {
        setPdfIlerleme(`Sayfa ${sayfaNo} / ${toplam} yükleniyor...`);
        const page = await pdf.getPage(sayfaNo);
        const bazViewport = page.getViewport({ scale: 1 });
        const hedefGenislik = 1200;
        const olcek = Math.min(2, Math.max(1, hedefGenislik / Math.max(1, bazViewport.width)));
        const viewport = page.getViewport({ scale: olcek });

        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(viewport.width));
        canvas.height = Math.max(1, Math.round(viewport.height));
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Canvas bağlamı oluşturulamadı.");

        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        await page.render({ canvas, canvasContext: ctx, viewport }).promise;

        const blob = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob(
            (b) => (b ? resolve(b) : reject(new Error(`Sayfa ${sayfaNo} görsele çevrilemedi.`))),
            "image/jpeg",
            0.85
          );
        });
        canvas.width = 0;
        canvas.height = 0;

        const hamDosya = new File([blob], `katalog-${sayfaNo}.jpg`, { type: "image/jpeg" });
        const sikisik = await gorselSikistir(hamDosya, 1200, 0.82);
        const uzanti = sikisik.name.split(".").pop() || "webp";
        const yol = `${klasor}/katalog-${Date.now()}-${sayfaNo}.${uzanti}`;

        const { error: uploadErr } = await supabase.storage
          .from(ESNAF_BUCKET)
          .upload(yol, sikisik, { contentType: sikisik.type || "image/webp" });
        if (uploadErr) {
          throw new Error(`Sayfa ${sayfaNo} yüklenemedi: ${uploadErr.message}`);
        }

        const publicUrl = supabase.storage.from(ESNAF_BUCKET).getPublicUrl(yol).data.publicUrl;
        yeniUrller.push(publicUrl);
      }

      if (yeniUrller.length > 0) {
        setF((prev) => ({
          ...prev,
          menu_gorselleri: [...prev.menu_gorselleri, ...yeniUrller],
        }));
        setPdfGuncellendi(true);
        setPdfIlerleme(`${yeniUrller.length} sayfa başarıyla eklendi. Kaydetmeyi unutmayın.`);
      }
    } catch (err) {
      setHata(err instanceof Error ? err.message : "PDF işlenirken bir hata oluştu.");
      setPdfIlerleme("");
    } finally {
      setPdfYukleniyor(false);
    }
  };

  const pdfLinktenYukle = async () => {
    const hedefUrl = f.katalog_url.trim();
    if (!hedefUrl) {
      setHata("Önce Güncel Katalog Linki alanına geçerli bir https:// PDF bağlantısı girin.");
      return;
    }
    setHata("");
    setPdfYukleniyor(true);
    setPdfIlerleme("Bağlantıdan PDF indiriliyor...");
    try {
      const res = await fetch("/api/admin/pdf-proxy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: hedefUrl }),
      });
      if (!res.ok) {
        let mesaj = `PDF indirilemedi (HTTP ${res.status}).`;
        try {
          const j = await res.json();
          if (typeof j?.error === "string" && j.error.trim()) mesaj = j.error;
        } catch {
          // json değilse varsayılan mesaj
        }
        setHata(mesaj);
        setPdfIlerleme("");
        setPdfYukleniyor(false);
        return;
      }
      const blob = await res.blob();
      const dosya = new File([blob], "katalog.pdf", { type: "application/pdf" });
      await pdfKatalogYukle(dosya);
    } catch {
      setHata("PDF bağlantısına ulaşılamadı. Lütfen bağlantıyı kontrol edip tekrar deneyin.");
      setPdfIlerleme("");
      setPdfYukleniyor(false);
    }
  };

  const bolgeAdi = (id: string) => bolgeler.find((b) => b.id === id)?.mahalle ?? "—";
  const katAdi = (id: string) => kategoriler.find((k) => k.id === id)?.ad ?? "—";
  const konumVar = f.lat !== null && f.lng !== null && Number.isFinite(f.lat) && Number.isFinite(f.lng);

  const filtrelenmis = useMemo(() => {
    const q = arama.trim().toLocaleLowerCase("tr-TR");
    const simdi = new Date();
    const bugunStr = bugunTarihInput();
    const gunBas = new Date(simdi.getFullYear(), simdi.getMonth(), simdi.getDate()).getTime();

    const sonuc = isletmeler.filter((e) => {
      if (bolgeFiltre !== "tumu" && e.bolge_id !== bolgeFiltre) return false;
      if (katFiltre !== "tumu" && e.kategori_id !== katFiltre) return false;

      if (tarihFiltre !== "tumu") {
        const kayitTarih = isoToTarihInput(e.olusturma_tarihi);
        const kayitMs = e.olusturma_tarihi ? new Date(e.olusturma_tarihi).getTime() : Number.NaN;
        if (tarihFiltre === "bugun" && kayitTarih !== bugunStr) return false;
        if (tarihFiltre === "son7" && (Number.isNaN(kayitMs) || kayitMs < gunBas - 6 * 86_400_000)) return false;
        if (tarihFiltre === "son30" && (Number.isNaN(kayitMs) || kayitMs < gunBas - 29 * 86_400_000)) return false;
        if (tarihFiltre === "ozel" && ozelTarih && kayitTarih !== ozelTarih) return false;
      }

      if (!q) return true;
      const ad = e.ad.toLocaleLowerCase("tr-TR");
      const bolge = bolgeAdi(e.bolge_id).toLocaleLowerCase("tr-TR");
      const kat = katAdi(e.kategori_id).toLocaleLowerCase("tr-TR");
      return ad.includes(q) || bolge.includes(q) || kat.includes(q);
    });

    return sonuc.sort((a, b) => {
      const ta = a.olusturma_tarihi ? new Date(a.olusturma_tarihi).getTime() : 0;
      const tb = b.olusturma_tarihi ? new Date(b.olusturma_tarihi).getTime() : 0;
      return tarihSiralama === "yeni" ? tb - ta : ta - tb;
    });
  }, [isletmeler, arama, bolgeFiltre, katFiltre, tarihFiltre, ozelTarih, tarihSiralama, bolgeler, kategoriler]);

  const formSifirla = () => {
    setFormAcik(false);
    setDuzenleId(null);
    setDuzenleOrijinalTarih(null);
    setF(BOS_FORM());
    setHata("");
    setTaraHata("");
    setTaraBasari("");
    setKonumBilgi("");
    setHaritaAcik(false);
    setSeciliPaketDk(null);
    setSeciliNakitDk(null);
  };

  const yeniAc = () => {
    setDuzenleId(null);
    setDuzenleOrijinalTarih(null);
    setHata("");
    setTaraHata("");
    setTaraBasari("");
    setKonumBilgi("");
    setHaritaAcik(false);
    setSeciliPaketDk(null);
    setSeciliNakitDk(null);
    setF(BOS_FORM(bolgeler[0]?.id ?? "", kategoriler[0]?.id ?? ""));
    setFormAcik(true);
    requestAnimationFrame(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const duzenleAc = (e: EsnafIsletme) => {
    setDuzenleId(e.id);
    setDuzenleOrijinalTarih(e.olusturma_tarihi ?? null);
    setHata("");
    setTaraHata("");
    setTaraBasari("");
    setKonumBilgi("");
    setHaritaAcik(false);
    setSeciliPaketDk(null);
    setSeciliNakitDk(null);
    setF({
      bolge_id: e.bolge_id,
      kategori_id: e.kategori_id,
      ad: e.ad,
      adres: e.adres ?? "",
      harita_url: "",
      lat: typeof e.lat === "number" && Number.isFinite(e.lat) ? e.lat : null,
      lng: typeof e.lng === "number" && Number.isFinite(e.lng) ? e.lng : null,
      telefon: e.telefon ?? "",
      whatsapp: e.whatsapp ?? "",
      instagram: e.instagram ?? "",
      web_sitesi: e.web_sitesi ?? "",
      katalog_url: e.katalog_url ?? "",
      pin_ikonu: esnafPinIkonuNormalize(e.pin_ikonu) ?? "varsayilan",
      pin_rengi: e.pin_rengi ?? "",
      calisma_saatleri: e.calisma_saatleri ?? "",
      aciklama: e.aciklama ?? "",
      ek_aciklama: e.ek_aciklama ?? "",
      isletme_tipi: e.isletme_tipi === "bireysel" ? "bireysel" : "isletme",
      gel_al_aktif: Boolean(e.gel_al_aktif),
      paket_aktif: Boolean(e.paket_aktif),
      min_paket_tutari: e.min_paket_tutari != null ? String(e.min_paket_tutari) : "",
      kapida_nakit: Boolean(e.kapida_nakit),
      kapida_kart: Boolean(e.kapida_kart),
      yemek_karti: Boolean(e.yemek_karti),
      nakit: Boolean(e.nakit),
      kredi_karti: Boolean(e.kredi_karti),
      banka_karti: Boolean(e.banka_karti),
      hayvan_dostu: Boolean(e.hayvan_dostu),
      paket: e.paket === "standart" ? "standart" : "mahalle_destekcisi",
      paket_bitis_tarihi: e.paket_bitis_tarihi ? e.paket_bitis_tarihi.slice(0, 10) : "",
      kurucu_uye: Boolean(e.kurucu_uye),
      sponsorlu: Boolean(e.sponsorlu),
      sponsor_bitis: e.sponsor_bitis ? e.sponsor_bitis.slice(0, 10) : "",
      siparis_url: e.siparis_url ?? "",
      kampanya_metni: e.kampanya_metni ?? "",
      hero_goster: Boolean(e.hero_goster),
      hero_bitis_tarihi: e.hero_bitis_tarihi ? e.hero_bitis_tarihi.slice(0, 10) : "",
      esnafta_goster: e.esnafta_goster !== false,
      vitrin_gorseli_url: e.vitrin_gorseli_url ?? "",
      vitrin_odak: e.vitrin_odak ?? "50% 50%",
      gecici_paket_servis_kapali_bitis: e.gecici_paket_servis_kapali_bitis ?? null,
      gecici_sadece_nakit_bitis: e.gecici_sadece_nakit_bitis ?? null,
      aktif: Boolean(e.aktif),
      olusturma_tarihi: isoToTarihInput(e.olusturma_tarihi) || bugunTarihInput(),
      menu_gorselleri: Array.isArray(e.menu_gorselleri) ? [...e.menu_gorselleri] : [],
    });
    setFormAcik(true);
    requestAnimationFrame(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const kartvizitTara = async (secilen: File | null) => {
    if (!secilen || taraniyor) return;
    setTaraniyor(true);
    setTaraHata("");
    setTaraBasari("");
    setHata("");
    try {
      const seciliBolge = bolgeler.find((b) => b.id === f.bolge_id);
      const aktifMahalleParam = seciliBolge?.slug?.includes("unalan") ? "unalan" : "bulgurlu";
      const { base64, mimeType } = await gorselJpegBase64(secilen);
      const res = await fetch("/api/admin/kartvizit-tara", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: base64,
          mimeType,
          aktifMahalle: aktifMahalleParam,
        }),
      });
      let veri: Record<string, unknown> = {};
      try {
        veri = await res.json();
      } catch {
        veri = {};
      }
      if (!res.ok) {
        setTaraHata(
          typeof veri?.error === "string" && veri.error.trim()
            ? veri.error
            : `Kartvizit taranamadı (HTTP ${res.status}).`
        );
        return;
      }

      setF((prev) => ({
        ...prev,
        ad: typeof veri.ad === "string" && veri.ad ? veri.ad : prev.ad,
        telefon:
          typeof veri.telefon === "string" && veri.telefon
            ? telefonMaskele(veri.telefon)
            : prev.telefon,
        whatsapp:
          typeof veri.whatsapp_no === "string" && veri.whatsapp_no
            ? telefonMaskele(veri.whatsapp_no)
            : prev.whatsapp,
        adres: typeof veri.adres === "string" && veri.adres ? veri.adres : prev.adres,
        aciklama:
          typeof veri.aciklama === "string" && veri.aciklama ? veri.aciklama : prev.aciklama,
        calisma_saatleri:
          typeof veri.calisma_saatleri === "string" && veri.calisma_saatleri
            ? veri.calisma_saatleri
            : prev.calisma_saatleri,
      }));
      setTaraBasari("Bilgiler dolduruldu, kontrol edip kaydedebilirsiniz.");
    } catch (err) {
      setTaraHata(err instanceof Error ? err.message : "Kartvizit tarama sırasında hata oluştu.");
    } finally {
      setTaraniyor(false);
    }
  };

  const mevcutKonumAl = () => {
    if (konumAliniyor) return;
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setKonumBilgi("Tarayıcınız konum özelliğini desteklemiyor.");
      return;
    }
    setKonumAliniyor(true);
    setKonumBilgi("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setF((prev) => ({
          ...prev,
          lat,
          lng,
          harita_url: `https://www.google.com/maps?q=${lat.toFixed(6)},${lng.toFixed(6)}`,
        }));
        setKonumBilgi("Mevcut konum eklendi.");
        setKonumAliniyor(false);
      },
      (err) => {
        setKonumAliniyor(false);
        setKonumBilgi(
          err.code === err.PERMISSION_DENIED
            ? "Konum izni reddedildi."
            : "Konum alınamadı, lütfen tekrar deneyin."
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const haritaLinkDegisti = (link: string) => {
    const cozulmus = link.trim() ? koordinatCoz(link) : null;
    if (cozulmus) {
      setF((prev) => ({ ...prev, harita_url: link, lat: cozulmus[0], lng: cozulmus[1] }));
      setKonumBilgi("Harita linkinden konum algılandı.");
    } else {
      setF((prev) => ({ ...prev, harita_url: link }));
      if (!link.trim()) setKonumBilgi("");
    }
  };

  const kaydet = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setHata("");

    const temizAd = f.ad.trim();
    if (!temizAd || !f.bolge_id || !f.kategori_id) {
      setHata("Bölge, kategori ve işletme adı zorunludur.");
      return;
    }

    const minTutar =
      f.paket_aktif && f.min_paket_tutari.trim()
        ? Number(f.min_paket_tutari.replace(",", "."))
        : null;
    if (minTutar !== null && (!Number.isFinite(minTutar) || minTutar < 0)) {
      setHata("Minimum paket tutarı geçerli bir sayı olmalıdır.");
      return;
    }

    setKaydediliyor(true);
    try {
      const orijinalTarihInput = isoToTarihInput(duzenleOrijinalTarih);
      const tarihDegisti = !duzenleId || (f.olusturma_tarihi && f.olusturma_tarihi !== orijinalTarihInput);
      const payload = {
        bolge_id: f.bolge_id,
        kategori_id: f.kategori_id,
        ad: temizAd,
        adres: f.adres.trim() || null,
        lat: konumVar ? f.lat : null,
        lng: konumVar ? f.lng : null,
        telefon: f.telefon.trim() || null,
        whatsapp: f.whatsapp.trim() || null,
        instagram: f.instagram.trim() || null,
        web_sitesi: f.web_sitesi.trim() || null,
        katalog_url: f.katalog_url.trim() || null,
        pin_ikonu: esnafPinIkonuNormalize(f.pin_ikonu) ?? "varsayilan",
        pin_rengi: f.pin_rengi.trim() || null,
        calisma_saatleri: f.calisma_saatleri.trim() || null,
        aciklama: f.aciklama.trim() || null,
        ek_aciklama: f.ek_aciklama.trim() || null,
        isletme_tipi: f.isletme_tipi,
        gel_al_aktif: f.gel_al_aktif,
        paket_aktif: f.paket_aktif,
        min_paket_tutari: minTutar,
        kapida_nakit: f.kapida_nakit,
        kapida_kart: f.kapida_kart,
        yemek_karti: esnafKategoriYardimci(kategoriler.find((k) => k.id === f.kategori_id)).yemekKartiGoster
          ? f.yemek_karti
          : false,
        nakit: f.nakit,
        kredi_karti: f.kredi_karti,
        banka_karti: f.banka_karti,
        hayvan_dostu: f.hayvan_dostu,
        paket: f.paket,
        paket_bitis_tarihi: f.paket_bitis_tarihi.trim() || null,
        kurucu_uye: f.kurucu_uye,
        sponsorlu: f.sponsorlu,
        sponsor_bitis: f.sponsor_bitis.trim() || null,
        siparis_url: f.siparis_url.trim() || null,
        kampanya_metni: f.kampanya_metni.trim() || null,
        hero_goster: f.hero_goster,
        hero_bitis_tarihi: f.hero_goster ? f.hero_bitis_tarihi.trim() || null : null,
        esnafta_goster: f.esnafta_goster,
        vitrin_gorseli_url: f.vitrin_gorseli_url.trim() || null,
        vitrin_odak: f.vitrin_gorseli_url.trim() ? f.vitrin_odak || "50% 50%" : "50% 50%",
        gecici_paket_servis_kapali_bitis: f.gecici_paket_servis_kapali_bitis,
        gecici_sadece_nakit_bitis: f.gecici_sadece_nakit_bitis,
        aktif: f.aktif,
        ...(tarihDegisti && f.olusturma_tarihi
          ? { olusturma_tarihi: tarihInputToIso(f.olusturma_tarihi) }
          : {}),
        ...(pdfGuncellendi ? { menu_guncelleme_tarihi: new Date().toISOString() } : {}),
        menu_gorselleri: f.menu_gorselleri,
      };

      const db = createClient();
      const { error } = duzenleId
        ? await db.from("esnaf_isletmeler").update(payload).eq("id", duzenleId)
        : await db.from("esnaf_isletmeler").insert(payload);

      if (error) {
        setHata(`Kayıt hatası: ${error.message}`);
        return;
      }

      const yeniKayitMi = !duzenleId;
      setPdfGuncellendi(false);
      setPdfIlerleme("");
      formSifirla();
      await onYenile();

      setOnayModal(
        yeniKayitMi
          ? {
              baslik: "İşletme Eklendi",
              aciklama:
                "Yeni işletme başarıyla kaydedildi. PIN Yönetimi sekmesinden 6–8 haneli PIN atayabilirsiniz.",
            }
          : {
              baslik: "İşletme Güncellendi",
              aciklama: "İşletme bilgileri başarıyla güncellendi.",
            }
      );
    } catch {
      setHata("Beklenmeyen bir hata oluştu.");
    } finally {
      setKaydediliyor(false);
    }
  };

  const aktifDegistir = async (e: EsnafIsletme) => {
    setDurumDegisenId(e.id);
    setHata("");
    try {
      const { error } = await createClient()
        .from("esnaf_isletmeler")
        .update({ aktif: !e.aktif })
        .eq("id", e.id);
      if (error) {
        setHata(`Durum güncellenemedi: ${error.message}`);
        return;
      }
      await onYenile();
    } catch {
      setHata("Durum güncellenirken hata oluştu.");
    } finally {
      setDurumDegisenId(null);
    }
  };

  const hayvanDostuDegistir = async (e: EsnafIsletme) => {
    setDurumDegisenId(e.id);
    setHata("");
    try {
      const { error } = await createClient()
        .from("esnaf_isletmeler")
        .update({ hayvan_dostu: !e.hayvan_dostu })
        .eq("id", e.id);
      if (error) {
        setHata(`Hayvan Dostu durumu güncellenemedi: ${error.message}`);
        return;
      }
      await onYenile();
    } catch {
      setHata("Hayvan Dostu durumu güncellenirken hata oluştu.");
    } finally {
      setDurumDegisenId(null);
    }
  };

  return (
    <div className="space-y-3">
      {/* Üst Başlık ve Filtreler */}
      <div className={`${ADMIN_KART} space-y-2.5`}>
        <div className="flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-1.5 text-sm font-bold text-lacivert">
            <Store size={15} className="text-vurgu" />
            Esnaflar ({filtrelenmis.length})
          </h3>
          <button
            type="button"
            onClick={yeniAc}
            className={`${ADMIN_BTN} inline-flex items-center gap-1 py-1.5 text-xs`}
          >
            <Plus size={14} /> Yeni Esnaf
          </button>
        </div>

        <input
          className={ADMIN_GIRDI}
          placeholder="İşletme adı, bölge veya kategori ara…"
          value={arama}
          onChange={(e) => setArama(e.target.value)}
        />

        <div className="grid grid-cols-2 gap-2">
          <select
            className={ADMIN_GIRDI}
            value={bolgeFiltre}
            onChange={(e) => setBolgeFiltre(e.target.value)}
            aria-label="Bölgeye göre filtrele"
          >
            <option value="tumu">Tüm Bölgeler</option>
            {bolgeler.map((b) => (
              <option key={b.id} value={b.id}>
                {b.mahalle}
              </option>
            ))}
          </select>
          <select
            className={ADMIN_GIRDI}
            value={katFiltre}
            onChange={(e) => setKatFiltre(e.target.value)}
            aria-label="Kategoriye göre filtrele"
          >
            <option value="tumu">Tüm Kategoriler</option>
            {kategoriler.map((k) => (
              <option key={k.id} value={k.id}>
                {k.ad}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            className={`${ADMIN_GIRDI} min-w-[130px] flex-1`}
            value={tarihFiltre}
            onChange={(e) => {
              const yeni = e.target.value as TarihFiltre;
              setTarihFiltre(yeni);
              if (yeni !== "ozel") setOzelTarih("");
            }}
            aria-label="Tarihe göre filtrele"
          >
            <option value="tumu">Tüm Tarihler</option>
            <option value="bugun">Bugün</option>
            <option value="son7">Son 7 Gün</option>
            <option value="son30">Son 30 Gün</option>
            <option value="ozel">Özel Tarih</option>
          </select>
          {tarihFiltre === "ozel" && (
            <input
              type="date"
              className={`${ADMIN_GIRDI} min-w-[140px] flex-1`}
              value={ozelTarih}
              onChange={(e) => setOzelTarih(e.target.value)}
              aria-label="Özel tarih seçin"
            />
          )}
          <select
            className={`${ADMIN_GIRDI} min-w-[110px] flex-1`}
            value={tarihSiralama}
            onChange={(e) => setTarihSiralama(e.target.value as TarihSiralama)}
            aria-label="Tarihe göre sırala"
          >
            <option value="yeni">En Yeni</option>
            <option value="eski">En Eski</option>
          </select>
        </div>
      </div>

      {/* Ekleme / Düzenleme Formu */}
      {formAcik && (
        <form ref={formRef} onSubmit={kaydet} className={`${ADMIN_KART} scroll-mt-4 space-y-2.5`}>
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-lacivert">
              {duzenleId ? "İşletme Düzenle" : "Yeni İşletme Ekle"}
            </h4>
            <button
              type="button"
              onClick={formSifirla}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-lacivert"
            >
              <X size={14} /> Kapat
            </button>
          </div>

          {/* Hızlı Ekleme Araçları (OCR + GPS) */}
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
                  <span>{taraniyor ? "Taranıyor…" : "Kartvizit / Tabela Tara"}</span>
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
                onClick={mevcutKonumAl}
                className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100 active:scale-[0.99] disabled:opacity-60"
              >
                {konumAliniyor ? <Loader2 size={14} className="animate-spin" /> : <LocateFixed size={14} />}
                <span>{konumAliniyor ? "Konum alınıyor…" : "Mevcut Konumumu Kullan"}</span>
              </button>
            </div>
            <input
              ref={kameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(ev) => {
                const secilen = ev.target.files?.[0] ?? null;
                ev.target.value = "";
                void kartvizitTara(secilen);
              }}
            />
            <input
              ref={galeriInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(ev) => {
                const secilen = ev.target.files?.[0] ?? null;
                ev.target.value = "";
                void kartvizitTara(secilen);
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
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <select
              className={ADMIN_GIRDI}
              required
              value={f.bolge_id}
              onChange={(e) => setF({ ...f, bolge_id: e.target.value })}
            >
              <option value="">Bölge seçiniz *</option>
              {bolgeler.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.mahalle} ({b.ilce} / {b.il})
                </option>
              ))}
            </select>
            <select
              className={ADMIN_GIRDI}
              required
              value={f.kategori_id}
              onChange={(e) => {
                const yeniKatId = e.target.value;
                const yeniYardimci = esnafKategoriYardimci(
                  kategoriler.find((k) => k.id === yeniKatId)
                );
                setF((prev) => ({
                  ...prev,
                  kategori_id: yeniKatId,
                  yemek_karti: yeniYardimci.yemekKartiGoster ? prev.yemek_karti : false,
                }));
              }}
            >
              <option value="">Kategori seçiniz *</option>
              {kategoriler.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.ad}
                </option>
              ))}
            </select>
          </div>

          <input
            className={ADMIN_GIRDI}
            placeholder="İşletme Adı *"
            required
            value={f.ad}
            onChange={(e) => setF({ ...f, ad: e.target.value })}
          />
          <div className="space-y-1">
            <div className="grid grid-cols-2 gap-2">
              {([
                ["isletme", "İşletme / Dükkân"],
                ["bireysel", "Bireysel Hizmet"],
              ] as const).map(([deger, etiket]) => (
                <button
                  key={deger}
                  type="button"
                  onClick={() => setF((prev) => ({ ...prev, isletme_tipi: deger }))}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    f.isletme_tipi === deger
                      ? "border-vurgu bg-orange-50 text-lacivert ring-1 ring-vurgu/30"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {etiket}
                </button>
              ))}
            </div>
            <p className="text-[10.5px] text-slate-500">
              Dükkânı olmayan, evden veya bireysel hizmet verenler için seçin; kartta &apos;Bireysel&apos; rozeti görünür.
            </p>
          </div>
          <input
            className={ADMIN_GIRDI}
            placeholder="Adres"
            value={f.adres}
            onChange={(e) => setF({ ...f, adres: e.target.value })}
          />

          {/* Harita Linki + Haritadan Konum Seç (manuel Enlem/Boylam kutusu yok) */}
          <input
            className={ADMIN_GIRDI}
            placeholder="Harita Linki (opsiyonel, Google Maps URL)"
            value={f.harita_url}
            onChange={(e) => haritaLinkDegisti(e.target.value)}
          />

          <div className="rounded-xl border border-slate-200/80 bg-gumus/60 p-2.5">
            <button
              type="button"
              onClick={() => setHaritaAcik((v) => !v)}
              className="flex w-full items-center justify-between gap-2 text-left text-xs font-bold text-lacivert"
            >
              <span className="inline-flex items-center gap-1.5">
                <MapPin size={14} className="shrink-0 text-vurgu" />
                <span>Haritadan Konum Seç (İsteğe Bağlı)</span>
                {konumVar && (
                  <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-600" title="Konum eklendi" />
                )}
              </span>
              {haritaAcik ? (
                <ChevronUp size={14} className="text-slate-400" />
              ) : (
                <ChevronDown size={14} className="text-slate-400" />
              )}
            </button>

            {konumVar && (
              <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50/80 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-800">
                <span>Haritada işaretlendi · Konum eklendi</span>
                <button
                  type="button"
                  onClick={() => {
                    setF((prev) => ({ ...prev, lat: null, lng: null, harita_url: "" }));
                    setKonumBilgi("");
                  }}
                  className="text-red-700 underline underline-offset-2 hover:text-red-800"
                >
                  Konumu Temizle
                </button>
              </div>
            )}

            {konumBilgi && !konumVar && (
              <p className="mt-1.5 text-[11px] font-medium text-amber-800">{konumBilgi}</p>
            )}

            {haritaAcik && (
              <div className="mt-2.5 space-y-2">
                <MapPicker
                  enlem={konumVar ? f.lat : null}
                  boylam={konumVar ? f.lng : null}
                  yukseklik="h-48"
                  onSec={(la, lo) => {
                    const lat = Number(la.toFixed(6));
                    const lng = Number(lo.toFixed(6));
                    setF((prev) => ({
                      ...prev,
                      lat,
                      lng,
                      harita_url: `https://www.google.com/maps?q=${lat.toFixed(6)},${lng.toFixed(6)}`,
                    }));
                    setKonumBilgi("Konum eklendi.");
                    if (!f.adres.trim()) {
                      tersGeocodeAdresGetir(lat, lng)
                        .then((adresMetni) => {
                          if (!adresMetni) return;
                          setF((prev) =>
                            prev.adres.trim() ? prev : { ...prev, adres: adresMetni }
                          );
                        })
                        .catch(() => undefined);
                    }
                  }}
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input
              type="tel"
              inputMode="numeric"
              maxLength={14}
              className={ADMIN_GIRDI}
              placeholder="Telefon (05XX XXX XX XX)"
              value={f.telefon}
              onChange={(e) => setF({ ...f, telefon: telefonMaskele(e.target.value) })}
            />
            <input
              type="tel"
              inputMode="numeric"
              maxLength={14}
              className={ADMIN_GIRDI}
              placeholder="WhatsApp (05XX XXX XX XX)"
              value={f.whatsapp}
              onChange={(e) => setF({ ...f, whatsapp: telefonMaskele(e.target.value) })}
            />
          </div>
          <input
            className={ADMIN_GIRDI}
            placeholder="Instagram (@kullaniciadi veya link)"
            value={f.instagram}
            onChange={(e) => setF({ ...f, instagram: e.target.value })}
          />
          <input
            className={ADMIN_GIRDI}
            placeholder="Web Sitesi (https://...)"
            value={f.web_sitesi}
            onChange={(e) => setF({ ...f, web_sitesi: e.target.value })}
          />
          <input
            className={ADMIN_GIRDI}
            placeholder="Güncel Katalog Linki (https://...)"
            value={f.katalog_url}
            onChange={(e) => setF({ ...f, katalog_url: e.target.value })}
          />

          {(() => {
            const seciliKategori = kategoriler.find((k) => k.id === f.kategori_id);
            const pinRenk = f.pin_rengi.trim() || seciliKategori?.renk || "#1B4332";
            const varsayilanSecili = !f.pin_ikonu || f.pin_ikonu === "varsayilan";
            return (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-slate-600">
                    Harita Pini İkonu
                  </p>
                  <button
                    type="button"
                    onClick={() => setF((prev) => ({ ...prev, pin_ikonu: "varsayilan" }))}
                    title="Kategorinin varsayılan ikonunu kullan"
                    aria-label="Varsayılan kategori ikonu"
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                      varsayilanSecili
                        ? "border-vurgu bg-orange-50 text-lacivert ring-1 ring-vurgu/30"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <span
                      style={{ backgroundColor: pinRenk }}
                      className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-white text-white shadow-sm"
                    >
                      <EsnafKategoriIkon ikon={seciliKategori?.ikon} size={11} />
                    </span>
                    <span>Varsayılan</span>
                  </button>
                </div>

                {/* Renk Seçici (Canlı Önizleme) */}
                <div className="flex flex-wrap items-center gap-2 py-0.5">
                  <button
                    type="button"
                    onClick={() => setF((prev) => ({ ...prev, pin_rengi: "" }))}
                    title="Varsayılan kategori rengi"
                    aria-label="Varsayılan kategori rengi"
                    className={`inline-flex h-6 items-center rounded-full border px-2 text-[10px] font-semibold transition ${
                      !f.pin_rengi
                        ? "border-lacivert bg-white text-lacivert ring-2 ring-lacivert/30 ring-offset-2"
                        : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
                    }`}
                  >
                    Varsayılan
                  </button>
                  {ESNAF_PIN_RENKLERI.map((r) => {
                    const secili = f.pin_rengi.toLowerCase() === r.hex.toLowerCase();
                    return (
                      <button
                        key={r.hex}
                        type="button"
                        title={r.ad}
                        aria-label={r.ad}
                        onClick={() => setF((prev) => ({ ...prev, pin_rengi: r.hex }))}
                        style={{ backgroundColor: r.hex }}
                        className={`h-6 w-6 shrink-0 rounded-full border-2 border-white shadow-sm transition hover:scale-105 ${
                          secili ? "ring-2 ring-lacivert ring-offset-2" : ""
                        }`}
                      />
                    );
                  })}
                </div>

                <div className="grid grid-cols-6 gap-2 sm:grid-cols-8">
                  {ESNAF_IKON_HAVUZU.map(({ ad, etiket, Bilesen }) => {
                    const secili = f.pin_ikonu === ad;
                    return (
                      <button
                        key={ad}
                        type="button"
                        title={etiket}
                        aria-label={etiket}
                        onClick={() => setF((prev) => ({ ...prev, pin_ikonu: ad }))}
                        className={`flex h-10 items-center justify-center rounded-xl border transition ${
                          secili
                            ? "border-vurgu bg-orange-50 ring-2 ring-vurgu/30"
                            : "border-slate-200 bg-white hover:bg-slate-50"
                        }`}
                      >
                        <span
                          style={{ backgroundColor: pinRenk }}
                          className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white text-white shadow-sm"
                        >
                          <Bilesen size={14} />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          <div className="space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-wide text-slate-600">
              Çalışma Saatleri
            </p>
            <CalismaSaatleriSecici
              value={f.calisma_saatleri}
              onChange={(yeniMetin) => setF((prev) => ({ ...prev, calisma_saatleri: yeniMetin }))}
            />
          </div>
          <textarea
            rows={2}
            className={ADMIN_GIRDI}
            placeholder="Kısa açıklama"
            value={f.aciklama}
            onChange={(e) => setF({ ...f, aciklama: e.target.value })}
          />
          <div className="space-y-1">
            <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-600">
              Ek Açıklama (Opsiyonel)
            </label>
            <textarea
              rows={3}
              className={ADMIN_GIRDI}
              placeholder="Detaylı bilgi, kampanya koşulları veya özel notlar…"
              value={f.ek_aciklama}
              onChange={(e) => setF({ ...f, ek_aciklama: e.target.value })}
            />
            <p className="text-[10.5px] text-slate-500">
              Kartta açılır-kapanır &apos;Ek Açıklama&apos; rozeti olarak görünür.
            </p>
          </div>

          {(() => {
            const seciliKatYardimci = esnafKategoriYardimci(
              kategoriler.find((k) => k.id === f.kategori_id)
            );
            if (!seciliKatYardimci.gelAlGoster && !seciliKatYardimci.paketServisGoster) return null;
            return (
              <div className="grid grid-cols-2 gap-2 text-xs font-semibold text-lacivert">
                {seciliKatYardimci.gelAlGoster && (
                  <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-gumus/50 px-2.5 py-2">
                    <input
                      type="checkbox"
                      checked={f.gel_al_aktif}
                      onChange={(e) => setF({ ...f, gel_al_aktif: e.target.checked })}
                      className="h-4 w-4 accent-vurgu"
                    />
                    Gel-Al
                  </label>
                )}
                {seciliKatYardimci.paketServisGoster && (
                  <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-gumus/50 px-2.5 py-2">
                    <input
                      type="checkbox"
                      checked={f.paket_aktif}
                      onChange={(e) => setF({ ...f, paket_aktif: e.target.checked })}
                      className="h-4 w-4 accent-vurgu"
                    />
                    {seciliKatYardimci.paketServisEtiketi}
                  </label>
                )}
              </div>
            );
          })()}

          {f.paket_aktif && esnafKategoriYardimci(kategoriler.find((k) => k.id === f.kategori_id)).paketServisGoster && (
            <input
              className={ADMIN_GIRDI}
              placeholder="Minimum Paket Tutarı (₺)"
              inputMode="decimal"
              value={f.min_paket_tutari}
              onChange={(e) => setF({ ...f, min_paket_tutari: e.target.value })}
            />
          )}

          <div className="grid grid-cols-1 gap-2 text-xs font-semibold text-lacivert sm:grid-cols-3">
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-gumus/50 px-2.5 py-2">
              <input
                type="checkbox"
                checked={f.kapida_nakit}
                onChange={(e) => setF({ ...f, kapida_nakit: e.target.checked })}
                className="h-4 w-4 accent-vurgu"
              />
              Kapıda Nakit
            </label>
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-gumus/50 px-2.5 py-2">
              <input
                type="checkbox"
                checked={f.kapida_kart}
                onChange={(e) => setF({ ...f, kapida_kart: e.target.checked })}
                className="h-4 w-4 accent-vurgu"
              />
              Kapıda Kart
            </label>
            {esnafKategoriYardimci(kategoriler.find((k) => k.id === f.kategori_id)).yemekKartiGoster && (
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-gumus/50 px-2.5 py-2">
                <input
                  type="checkbox"
                  checked={f.yemek_karti}
                  onChange={(e) => setF({ ...f, yemek_karti: e.target.checked })}
                  className="h-4 w-4 accent-vurgu"
                />
                Yemek Kartı
              </label>
            )}
          </div>

          {(() => {
            const seciliKatYardimci = esnafKategoriYardimci(
              kategoriler.find((k) => k.id === f.kategori_id)
            );
            const gosterOdeme =
              seciliKatYardimci.nakitGoster ||
              seciliKatYardimci.krediKartiGoster ||
              seciliKatYardimci.bankaKartiGoster;
            if (!gosterOdeme) return null;
            return (
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wide text-slate-600">
                  Ödeme Şekilleri
                </p>
                <div className="grid grid-cols-1 gap-2 text-xs font-semibold text-lacivert sm:grid-cols-3">
                  {seciliKatYardimci.nakitGoster && (
                    <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-gumus/50 px-2.5 py-2">
                      <input
                        type="checkbox"
                        checked={f.nakit}
                        onChange={(e) => setF({ ...f, nakit: e.target.checked })}
                        className="h-4 w-4 accent-vurgu"
                      />
                      Nakit
                    </label>
                  )}
                  {seciliKatYardimci.krediKartiGoster && (
                    <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-gumus/50 px-2.5 py-2">
                      <input
                        type="checkbox"
                        checked={f.kredi_karti}
                        onChange={(e) => setF({ ...f, kredi_karti: e.target.checked })}
                        className="h-4 w-4 accent-vurgu"
                      />
                      Kredi Kartı
                    </label>
                  )}
                  {seciliKatYardimci.bankaKartiGoster && (
                    <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-gumus/50 px-2.5 py-2">
                      <input
                        type="checkbox"
                        checked={f.banka_karti}
                        onChange={(e) => setF({ ...f, banka_karti: e.target.checked })}
                        className="h-4 w-4 accent-vurgu"
                      />
                      Banka Kartı
                    </label>
                  )}
                </div>
              </div>
            );
          })()}

          <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-amber-200 bg-amber-50/70 px-2.5 py-2 text-xs font-semibold text-amber-900">
            <input
              type="checkbox"
              checked={f.hayvan_dostu}
              onChange={(e) => setF({ ...f, hayvan_dostu: e.target.checked })}
              className="h-4 w-4 accent-amber-600"
            />
            ★ Hayvan Dostu İşletme
          </label>

          {/* Üyelik / Paket Alanları (Faz 2) */}
          <div className="space-y-2 rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-2.5">
            <p className="text-[11px] font-bold uppercase tracking-wide text-emerald-900">
              Üyelik / Paket
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <select
                className={ADMIN_GIRDI}
                value={f.paket}
                onChange={(e) =>
                  setF((prev) => ({
                    ...prev,
                    paket: e.target.value === "standart" ? "standart" : "mahalle_destekcisi",
                  }))
                }
                aria-label="Üyelik paketi"
              >
                <option value="mahalle_destekcisi">Mahalle Destekçisi</option>
                <option value="standart">Standart (Ücretsiz)</option>
              </select>
              <div>
                <input
                  type="date"
                  className={ADMIN_GIRDI}
                  value={f.paket_bitis_tarihi}
                  onChange={(e) => setF((prev) => ({ ...prev, paket_bitis_tarihi: e.target.value }))}
                  aria-label="Paket bitiş tarihi"
                />
                {!f.paket_bitis_tarihi && (
                  <p className="mt-0.5 text-[10px] text-emerald-800/80">
                    Boşsa: Süresiz / Kurucu Üye
                  </p>
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setF((prev) => ({
                    ...prev,
                    paket: "mahalle_destekcisi",
                    paket_bitis_tarihi: ayEkleTarih(prev.paket_bitis_tarihi, 1),
                  }))
                }
                className="rounded-full border border-emerald-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-emerald-800 transition hover:bg-emerald-100"
              >
                +1 Ay Uzat
              </button>
              <button
                type="button"
                onClick={() =>
                  setF((prev) => ({
                    ...prev,
                    paket: "mahalle_destekcisi",
                    paket_bitis_tarihi: ayEkleTarih(prev.paket_bitis_tarihi, 3),
                  }))
                }
                className="rounded-full border border-emerald-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-emerald-800 transition hover:bg-emerald-100"
              >
                +3 Ay Uzat
              </button>
              <button
                type="button"
                onClick={() => setF((prev) => ({ ...prev, paket: "standart" }))}
                className="rounded-full border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                Standart&apos;a Çek
              </button>
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-emerald-950">
              <input
                type="checkbox"
                checked={f.kurucu_uye}
                onChange={(e) => setF((prev) => ({ ...prev, kurucu_uye: e.target.checked }))}
                className="h-4 w-4 accent-emerald-600"
              />
              Kurucu Üye
            </label>
          </div>

          {/* Sponsorlu Vitrin Ayarları */}
          <div className="space-y-2 rounded-xl border border-orange-200 bg-orange-50/50 p-3">
            <p className="text-xs font-extrabold uppercase tracking-wide text-vurgu">
              Sponsorlu Vitrin Ayarları
            </p>
            <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-lacivert">
              <input
                type="checkbox"
                className="h-4 w-4 accent-vurgu"
                checked={f.sponsorlu}
                onChange={(e) => setF((prev) => ({ ...prev, sponsorlu: e.target.checked }))}
              />
              Sponsorlu Olarak Öne Çıkar
            </label>
            <label className="block text-xs text-slate-600">
              Sponsorluk Bitiş Tarihi (boşsa süresiz)
              <input
                type="date"
                className={`${ADMIN_GIRDI} mt-1`}
                value={f.sponsor_bitis}
                onChange={(e) => setF((prev) => ({ ...prev, sponsor_bitis: e.target.value }))}
              />
            </label>
            <input
              className={ADMIN_GIRDI}
              placeholder="Online Sipariş / Web Linki (https://...)"
              value={f.siparis_url}
              onChange={(e) => setF((prev) => ({ ...prev, siparis_url: e.target.value }))}
            />
            <input
              className={ADMIN_GIRDI}
              placeholder="Kampanya Metni (örn: Mahalle sakinlerine %15 indirim)"
              value={f.kampanya_metni}
              onChange={(e) => setF((prev) => ({ ...prev, kampanya_metni: e.target.value }))}
            />
            <p className="text-[11px] text-slate-500">
              Vitrin görseli aşağıdaki mevcut Vitrin Görseli (esnaf-gorselleri) alanından yüklenir.
            </p>
          </div>

          {/* Ana Sayfa Hero Vitrini Ayarları */}
          {(() => {
            const bugunStr = bugunTarihInput();
            const aktifHeroSayi = isletmeler.filter(
              (x) =>
                x.aktif &&
                x.hero_goster &&
                (!x.hero_bitis_tarihi || x.hero_bitis_tarihi.slice(0, 10) >= bugunStr)
            ).length;
            return (
              <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-extrabold uppercase tracking-wide text-lacivert">
                    Ana Sayfa Hero Vitrini
                  </p>
                  <span
                    className={`text-xs font-bold ${
                      aktifHeroSayi >= 5 ? "text-acil" : "text-emerald-700"
                    }`}
                  >
                    Aktif Hero: {aktifHeroSayi} / 5
                  </span>
                </div>
                <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-lacivert">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-vurgu"
                    checked={f.hero_goster}
                    onChange={(e) => setF((prev) => ({ ...prev, hero_goster: e.target.checked }))}
                  />
                  Ana Sayfa Hero&apos;da da göster
                </label>
                {f.hero_goster && (
                  <label className="block text-xs text-slate-600">
                    Hero Bitiş Tarihi (boşsa süresiz)
                    <input
                      type="date"
                      className={`${ADMIN_GIRDI} mt-1`}
                      value={f.hero_bitis_tarihi}
                      onChange={(e) =>
                        setF((prev) => ({ ...prev, hero_bitis_tarihi: e.target.value }))
                      }
                    />
                  </label>
                )}
                <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-lacivert"
                    checked={f.esnafta_goster}
                    onChange={(e) =>
                      setF((prev) => ({ ...prev, esnafta_goster: e.target.checked }))
                    }
                  />
                  Esnaf listesinde de göster
                </label>
              </div>
            );
          })()}

          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-600">
              Eklenen Tarih
            </label>
            <input
              type="date"
              className={ADMIN_GIRDI}
              value={f.olusturma_tarihi}
              onChange={(e) => setF({ ...f, olusturma_tarihi: e.target.value })}
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-lacivert">
            <input
              type="checkbox"
              checked={f.aktif}
              onChange={(e) => setF({ ...f, aktif: e.target.checked })}
              className="h-4 w-4 accent-emerald-600"
            />
            Aktif (yayında görünsün)
          </label>

          {/* Geçici Dükkan Durumu (Düzenleme modunda) */}
          {duzenleId && (() => {
            const paketAktifGecici = geciciDurumAktifMi(f.gecici_paket_servis_kapali_bitis);
            const nakitAktifGecici = geciciDurumAktifMi(f.gecici_sadece_nakit_bitis);
            const ayarla = (alan: "gecici_paket_servis_kapali_bitis" | "gecici_sadece_nakit_bitis", dk: number | null) => {
              const bitis = dk !== null ? new Date(Date.now() + dk * 60_000).toISOString() : null;
              setF((prev) => ({ ...prev, [alan]: bitis }));
              if (alan === "gecici_paket_servis_kapali_bitis") setSeciliPaketDk(dk);
              else setSeciliNakitDk(dk);
            };
            return (
              <div className="space-y-2 rounded-xl border border-amber-200/90 bg-amber-50/40 p-2.5">
                <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-amber-900">
                  <Clock size={13} className="shrink-0" /> Geçici Dükkan Durumu
                </p>
                <div
                  className={`space-y-2 rounded-lg border p-2.5 transition ${
                    paketAktifGecici
                      ? "border-amber-500 bg-amber-50"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="text-[11px] font-bold text-lacivert">Kurye Yok (Sadece Gel-Al)</span>
                    {paketAktifGecici ? (
                      <span className="rounded-full border border-red-200 bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-800">
                        Aktif — {geciciDurumSaatMetni(f.gecici_paket_servis_kapali_bitis)}&apos;ye kadar
                      </span>
                    ) : (
                      <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                        Normal (Açık)
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {([[30, "30 dk"], [60, "1 sa"], [120, "2 sa"]] as const).map(([dk, et]) => {
                      const secili = paketAktifGecici && seciliPaketDk === dk;
                      return (
                        <button
                          key={dk}
                          type="button"
                          onClick={() => ayarla("gecici_paket_servis_kapali_bitis", dk)}
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition ${
                            secili
                              ? "border-amber-700 bg-amber-600 text-white shadow-sm"
                              : "border-amber-300 bg-white text-amber-900 hover:bg-amber-100"
                          }`}
                        >
                          {et}
                        </button>
                      );
                    })}
                    {paketAktifGecici && (
                      <button
                        type="button"
                        onClick={() => ayarla("gecici_paket_servis_kapali_bitis", null)}
                        className="ml-auto rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-bold text-white shadow-sm hover:bg-emerald-700"
                      >
                        Hemen Geri Aç
                      </button>
                    )}
                  </div>
                </div>
                <div
                  className={`space-y-2 rounded-lg border p-2.5 transition ${
                    nakitAktifGecici
                      ? "border-amber-500 bg-amber-50"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="text-[11px] font-bold text-lacivert">POS Arızalı (Sadece Nakit)</span>
                    {nakitAktifGecici ? (
                      <span className="rounded-full border border-red-200 bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-800">
                        Aktif — {geciciDurumSaatMetni(f.gecici_sadece_nakit_bitis)}&apos;ye kadar
                      </span>
                    ) : (
                      <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                        Normal (Açık)
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {([[30, "30 dk"], [60, "1 sa"], [120, "2 sa"]] as const).map(([dk, et]) => {
                      const secili = nakitAktifGecici && seciliNakitDk === dk;
                      return (
                        <button
                          key={dk}
                          type="button"
                          onClick={() => ayarla("gecici_sadece_nakit_bitis", dk)}
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition ${
                            secili
                              ? "border-amber-700 bg-amber-600 text-white shadow-sm"
                              : "border-amber-300 bg-white text-amber-900 hover:bg-amber-100"
                          }`}
                        >
                          {et}
                        </button>
                      );
                    })}
                    {nakitAktifGecici && (
                      <button
                        type="button"
                        onClick={() => ayarla("gecici_sadece_nakit_bitis", null)}
                        className="ml-auto rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-bold text-white shadow-sm hover:bg-emerald-700"
                      >
                        Hemen Geri Aç
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Vitrin / Kapak Görseli + Odak Noktası */}
          {(() => {
            const odak = vitrinOdakParse(f.vitrin_odak);
            const odakAyarla = (
              nx: number,
              ny: number,
              nz = odak.zoom,
              nmod = odak.mod
            ) =>
              setF((prev) => ({
                ...prev,
                vitrin_odak: vitrinOdakFormatla(nx, ny, nz, nmod),
              }));
            const odakPos = `${odak.x}% ${odak.y}%`;
            const scaleDeger = odak.zoom / 100;
            return (
              <div className="space-y-2 rounded-xl border border-slate-200 bg-gumus/40 p-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-lacivert">
                    Vitrin / Kapak Görseli
                  </p>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={vitrinYukleniyor}
                      onClick={() => vitrinDosyaRef.current?.click()}
                      className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-lacivert hover:bg-slate-50 disabled:opacity-50"
                    >
                      {vitrinYukleniyor ? <Loader2 size={12} className="animate-spin" /> : <ImagePlus size={12} />}
                      {vitrinYukleniyor ? "Yükleniyor…" : f.vitrin_gorseli_url ? "Değiştir" : "Görsel Ekle"}
                    </button>
                    {f.vitrin_gorseli_url && (
                      <button
                        type="button"
                        onClick={() => setF((prev) => ({ ...prev, vitrin_gorseli_url: "", vitrin_odak: "50% 50%" }))}
                        className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-100"
                      >
                        <Trash2 size={11} /> Kaldır
                      </button>
                    )}
                  </div>
                  <input
                    ref={vitrinDosyaRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(ev) => {
                      const sec = ev.target.files?.[0] ?? null;
                      ev.target.value = "";
                      void vitrinGorselYukle(sec);
                    }}
                  />
                </div>
                {f.vitrin_gorseli_url && (
                  <div className="space-y-1.5">
                    <div
                      onPointerDown={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        e.currentTarget.setPointerCapture(e.pointerId);
                        surukleBasRef.current = {
                          pointerX: e.clientX,
                          pointerY: e.clientY,
                          startX: odak.x,
                          startY: odak.y,
                          w: Math.max(1, rect.width),
                          h: Math.max(1, rect.height),
                        };
                      }}
                      onPointerMove={(e) => {
                        const bas = surukleBasRef.current;
                        if (!bas) return;
                        const dxPct = ((bas.pointerX - e.clientX) / bas.w) * 100;
                        const dyPct = ((bas.pointerY - e.clientY) / bas.h) * 100;
                        odakAyarla(bas.startX + dxPct, bas.startY + dyPct);
                      }}
                      onPointerUp={() => { surukleBasRef.current = null; }}
                      onPointerCancel={() => { surukleBasRef.current = null; }}
                      className="relative h-36 w-full cursor-grab touch-none select-none overflow-hidden rounded-xl border border-slate-200 bg-stone-100 active:cursor-grabbing"
                    >
                      {odak.mod === "contain" ? (
                        <>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={f.vitrin_gorseli_url}
                            alt=""
                            aria-hidden="true"
                            draggable={false}
                            className="pointer-events-none absolute inset-0 h-full w-full scale-110 select-none object-cover opacity-55 blur-xl"
                          />
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={f.vitrin_gorseli_url}
                            alt="Vitrin önizleme"
                            draggable={false}
                            style={{
                              objectPosition: odakPos,
                              transform: scaleDeger !== 1 ? `scale(${scaleDeger})` : undefined,
                              transformOrigin: odakPos,
                            }}
                            className="pointer-events-none relative z-10 h-full w-full select-none object-contain"
                          />
                        </>
                      ) : (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={f.vitrin_gorseli_url}
                          alt="Vitrin önizleme"
                          draggable={false}
                          style={{
                            objectPosition: odakPos,
                            transform: scaleDeger !== 1 ? `scale(${scaleDeger})` : undefined,
                            transformOrigin: odakPos,
                          }}
                          className="pointer-events-none h-full w-full select-none object-cover"
                        />
                      )}
                    </div>
                    <div className="space-y-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2">
                      {/* Konum yön okları (görseli ok yönüne taşır) + Mod + Sıfırla */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1">
                          {([["←", 5, 0], ["↑", 0, 5], ["↓", 0, -5], ["→", -5, 0]] as const).map(([ik, dx, dy]) => (
                            <button
                              key={ik}
                              type="button"
                              onClick={() => odakAyarla(odak.x + dx, odak.y + dy)}
                              aria-label={`Görseli ${ik === "←" ? "sola" : ik === "→" ? "sağa" : ik === "↑" ? "yukarı" : "aşağı"} taşı`}
                              className="flex h-7 w-7 items-center justify-center rounded border border-slate-200 text-xs font-bold text-lacivert hover:bg-slate-50 active:scale-95"
                            >
                              {ik}
                            </button>
                          ))}
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => odakAyarla(odak.x, odak.y, odak.zoom, "cover")}
                            className={`rounded border px-2 py-0.5 text-[10.5px] font-semibold transition ${
                              odak.mod === "cover"
                                ? "border-vurgu bg-orange-50 text-vurgu"
                                : "border-slate-200 text-slate-600 hover:bg-slate-50"
                            }`}
                          >
                            Kapla
                          </button>
                          <button
                            type="button"
                            onClick={() => odakAyarla(odak.x, odak.y, odak.zoom, "contain")}
                            className={`rounded border px-2 py-0.5 text-[10.5px] font-semibold transition ${
                              odak.mod === "contain"
                                ? "border-vurgu bg-orange-50 text-vurgu"
                                : "border-slate-200 text-slate-600 hover:bg-slate-50"
                            }`}
                          >
                            Sığdır
                          </button>
                          <button
                            type="button"
                            onClick={() => odakAyarla(50, 50, 100, "cover")}
                            className="rounded border border-slate-200 px-2 py-0.5 text-[10.5px] font-semibold text-lacivert hover:bg-slate-50"
                          >
                            Sıfırla
                          </button>
                        </div>
                      </div>
                      {/* Yakınlaştırma (Zoom) -/+ ve sürgü */}
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => odakAyarla(odak.x, odak.y, odak.zoom - 10)}
                          aria-label="Küçült"
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded border border-slate-200 text-xs font-bold text-lacivert hover:bg-slate-50 active:scale-95"
                        >
                          −
                        </button>
                        <input
                          type="range"
                          min={50}
                          max={250}
                          step={5}
                          value={odak.zoom}
                          onChange={(e) => odakAyarla(odak.x, odak.y, Number(e.target.value))}
                          aria-label="Görsel yakınlaştırma"
                          className="h-1.5 w-full cursor-pointer accent-vurgu"
                        />
                        <button
                          type="button"
                          onClick={() => odakAyarla(odak.x, odak.y, odak.zoom + 10)}
                          aria-label="Büyüt"
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded border border-slate-200 text-xs font-bold text-lacivert hover:bg-slate-50 active:scale-95"
                        >
                          +
                        </button>
                        <span className="w-10 shrink-0 text-right text-[11px] font-semibold tabular-nums text-slate-600">
                          {odak.zoom}%
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {/* Menü / Katalog / Ürün Görselleri */}
          <div className="space-y-2 rounded-xl border border-slate-200 bg-gumus/40 p-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] font-bold uppercase tracking-wide text-lacivert">
                Menü / Katalog Görselleri ({f.menu_gorselleri.length})
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                {f.menu_gorselleri.length > 0 && (
                  <button
                    type="button"
                    disabled={pdfYukleniyor || galeriYukleniyor}
                    onClick={() => {
                      const silinecekler = [...f.menu_gorselleri];
                      setF((prev) => ({ ...prev, menu_gorselleri: [] }));
                      setPdfGuncellendi(true);
                      setPdfIlerleme("");
                      void storageGorselleriSil(ESNAF_BUCKET, silinecekler);
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                  >
                    <Trash2 size={11} />
                    Tümünü Temizle
                  </button>
                )}
                <button
                  type="button"
                  disabled={galeriYukleniyor || pdfYukleniyor}
                  onClick={() => menuDosyaRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-lacivert hover:bg-slate-50 disabled:opacity-50"
                >
                  {galeriYukleniyor ? <Loader2 size={12} className="animate-spin" /> : <ImagePlus size={12} />}
                  {galeriYukleniyor ? "Yükleniyor…" : "Görsel Ekle"}
                </button>
              </div>
              <input
                ref={menuDosyaRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(ev) => {
                  const sec = ev.target.files?.[0] ?? null;
                  ev.target.value = "";
                  void menuGorselEkle(sec);
                }}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={pdfYukleniyor || galeriYukleniyor}
                onClick={() => pdfDosyaRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1.5 text-[11px] font-semibold text-amber-900 transition hover:bg-amber-100 disabled:opacity-60"
              >
                {pdfYukleniyor ? <Loader2 size={12} className="animate-spin" /> : <FileUp size={12} />}
                <span>
                  {pdfYukleniyor ? "PDF İşleniyor..." : "PDF'ten Otomatik Sayfa Çıkar & Yükle"}
                </span>
              </button>
              <button
                type="button"
                disabled={pdfYukleniyor || galeriYukleniyor || !f.katalog_url.trim()}
                onClick={() => void pdfLinktenYukle()}
                className="inline-flex items-center gap-1.5 rounded-full border border-sky-300 bg-sky-50 px-3 py-1.5 text-[11px] font-semibold text-sky-900 transition hover:bg-sky-100 disabled:opacity-50"
              >
                {pdfYukleniyor ? <Loader2 size={12} className="animate-spin" /> : <Link2 size={12} />}
                <span>Linkten PDF Çek &amp; Yükle</span>
              </button>
              <input
                ref={pdfDosyaRef}
                type="file"
                accept="application/pdf"
                className="hidden"
                onChange={(ev) => {
                  const sec = ev.target.files?.[0] ?? null;
                  ev.target.value = "";
                  void pdfKatalogYukle(sec);
                }}
              />
              {pdfIlerleme && (
                <span className="text-[11px] font-medium text-emerald-700">{pdfIlerleme}</span>
              )}
            </div>

            {f.menu_gorselleri.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-300 py-4 text-center text-[11px] text-slate-500">
                Henüz görsel eklenmemiş.
              </p>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {f.menu_gorselleri.map((url, idx) => (
                  <div
                    key={`${url}-${idx}`}
                    className="relative aspect-square overflow-hidden rounded-xl border border-slate-200 bg-white"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={url}
                      alt={`Menü ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                    <span className="pointer-events-none absolute left-1 top-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-black/70 px-1 text-[10px] font-bold tabular-nums text-white">
                      {idx + 1}
                    </span>
                    <button
                      type="button"
                      aria-label="Görseli sil"
                      onClick={(e) => {
                        e.stopPropagation();
                        setF((prev) => ({
                          ...prev,
                          menu_gorselleri: prev.menu_gorselleri.filter((_, i) => i !== idx),
                        }));
                        setPdfGuncellendi(true);
                        void storageGorselSil(ESNAF_BUCKET, url);
                      }}
                      className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-white shadow hover:bg-red-600"
                    >
                      <Trash2 size={11} />
                    </button>
                    {f.menu_gorselleri.length > 1 && (
                      <div className="absolute inset-x-1 bottom-1 flex items-center justify-between gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          aria-label="Sola taşı"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (idx === 0) return;
                            setF((prev) => {
                              const kopya = [...prev.menu_gorselleri];
                              [kopya[idx - 1], kopya[idx]] = [kopya[idx], kopya[idx - 1]];
                              return { ...prev, menu_gorselleri: kopya };
                            });
                          }}
                          className="flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-xs font-bold text-white shadow hover:bg-black/90 disabled:opacity-35"
                        >
                          ←
                        </button>
                        <button
                          type="button"
                          disabled={idx === f.menu_gorselleri.length - 1}
                          aria-label="Sağa taşı"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (idx >= f.menu_gorselleri.length - 1) return;
                            setF((prev) => {
                              const kopya = [...prev.menu_gorselleri];
                              [kopya[idx], kopya[idx + 1]] = [kopya[idx + 1], kopya[idx]];
                              return { ...prev, menu_gorselleri: kopya };
                            });
                          }}
                          className="flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-xs font-bold text-white shadow hover:bg-black/90 disabled:opacity-35"
                        >
                          →
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {hata && <p className="text-xs font-semibold text-red-600">{hata}</p>}

          <button type="submit" disabled={kaydediliyor} className={`${ADMIN_BTN} w-full`}>
            {kaydediliyor ? "Kaydediliyor…" : duzenleId ? "Değişiklikleri Kaydet" : "İşletmeyi Kaydet"}
          </button>
        </form>
      )}

      {!formAcik && hata && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
          {hata}
        </div>
      )}

      {/* Liste */}
      {yukleniyor ? (
        <div className={`${ADMIN_KART} text-center text-xs text-slate-500`}>
          Esnaflar yükleniyor…
        </div>
      ) : filtrelenmis.length === 0 ? (
        <div className={`${ADMIN_KART} space-y-1 text-center text-xs text-slate-500`}>
          <p className="font-semibold text-lacivert">Eşleşen işletme bulunamadı.</p>
          <p>Yeni Esnaf butonundan ilk kaydı ekleyebilirsiniz.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtrelenmis.map((e) => {
            const gorseller = Array.isArray(e.menu_gorselleri) ? e.menu_gorselleri : [];
            const isleniyor = durumDegisenId === e.id;
            return (
              <div key={e.id} className={`${ADMIN_KART} space-y-2`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-lacivert">{e.ad}</p>
                    <p className="text-[11px] text-slate-500">
                      {bolgeAdi(e.bolge_id)} · {katAdi(e.kategori_id)} · Eklenen: {tarihTrFormat(e.olusturma_tarihi)}
                    </p>
                    {e.telefon && (
                      <p className="text-[11px] font-medium text-slate-600">{e.telefon}</p>
                    )}
                    {esnafInstagramEtiketi(e.instagram) && (
                      <p className="text-[11px] font-medium text-rose-700">
                        {esnafInstagramEtiketi(e.instagram)}
                      </p>
                    )}
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      e.aktif ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {e.aktif ? "Aktif" : "Pasif"}
                  </span>
                </div>

                {/* Paket / Üyelik Rozetleri */}
                <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-semibold">
                  {e.paket === "standart" ? (
                    <span className="rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-slate-600">
                      Standart
                    </span>
                  ) : (
                    <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-emerald-800">
                      Mahalle Destekçisi
                    </span>
                  )}
                  {e.kurucu_uye && (
                    <span className="rounded-full border border-amber-300 bg-amber-100 px-2 py-0.5 text-amber-900">
                      Kurucu
                    </span>
                  )}
                  {e.paket_bitis_tarihi && (
                    <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-slate-600">
                      Bitiş: {kisaTarihTr(e.paket_bitis_tarihi)}
                    </span>
                  )}
                  {e.sponsorlu && (
                    <span className="rounded-full border border-orange-300 bg-orange-50 px-2 py-0.5 font-bold text-vurgu">
                      Sponsorlu
                    </span>
                  )}
                  {e.hero_goster && (
                    <span className="rounded-full border border-emerald-300 bg-emerald-100 px-2 py-0.5 font-bold text-emerald-900">
                      Hero
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold text-slate-600">
                  {e.gel_al_aktif && <span className="rounded-full bg-gumus px-2 py-0.5">Gel-Al</span>}
                  {e.paket_aktif && !geciciDurumAktifMi(e.gecici_paket_servis_kapali_bitis) && (
                    <span className="rounded-full bg-gumus px-2 py-0.5">
                      {esnafKategoriYardimci(kategoriler.find((k) => k.id === e.kategori_id)).paketServisEtiketi}
                    </span>
                  )}
                  {e.nakit && <span className="rounded-full bg-gumus px-2 py-0.5">Nakit</span>}
                  {e.kredi_karti && !geciciDurumAktifMi(e.gecici_sadece_nakit_bitis) && (
                    <span className="rounded-full bg-gumus px-2 py-0.5">Kredi Kartı</span>
                  )}
                  {e.banka_karti && !geciciDurumAktifMi(e.gecici_sadece_nakit_bitis) && (
                    <span className="rounded-full bg-gumus px-2 py-0.5">Banka Kartı</span>
                  )}
                  {e.yemek_karti &&
                    !geciciDurumAktifMi(e.gecici_sadece_nakit_bitis) &&
                    esnafKategoriYardimci(kategoriler.find((k) => k.id === e.kategori_id)).yemekKartiGoster && (
                      <span className="rounded-full bg-gumus px-2 py-0.5">Yemek Kartı</span>
                    )}
                  {e.kapida_nakit && <span className="rounded-full bg-gumus px-2 py-0.5">Kapıda Nakit</span>}
                  {e.kapida_kart && !geciciDurumAktifMi(e.gecici_sadece_nakit_bitis) && (
                    <span className="rounded-full bg-gumus px-2 py-0.5">Kapıda Kart</span>
                  )}
                  {geciciDurumAktifMi(e.gecici_paket_servis_kapali_bitis) && (
                    <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-amber-900">
                      Sadece Gel-Al · {geciciDurumSaatMetni(e.gecici_paket_servis_kapali_bitis)}&apos;a kadar
                    </span>
                  )}
                  {geciciDurumAktifMi(e.gecici_sadece_nakit_bitis) && (
                    <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-amber-900">
                      POS arızalı · Sadece Nakit ({geciciDurumSaatMetni(e.gecici_sadece_nakit_bitis)}&apos;a kadar)
                    </span>
                  )}
                  {gorseller.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setLightbox({ url: gorseller[0], urls: gorseller, alt: `${e.ad} menü` })}
                      className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-lacivert"
                    >
                      <ImageIcon size={11} /> Menü ({gorseller.length})
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => duzenleAc(e)}
                    className="inline-flex items-center gap-1 rounded-lg bg-lacivert px-2.5 py-1 font-semibold text-white transition hover:opacity-90"
                  >
                    <Pencil size={12} /> Düzenle
                  </button>
                  <button
                    type="button"
                    disabled={isleniyor}
                    onClick={() => void aktifDegistir(e)}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold transition disabled:opacity-50 ${
                      e.aktif
                        ? "bg-gumus text-lacivert hover:bg-gumus-koyu"
                        : "bg-emerald-600 text-white hover:bg-emerald-700"
                    }`}
                  >
                    {isleniyor && <Loader2 size={12} className="animate-spin" />}
                    {e.aktif ? "Pasif Yap" : "Aktif Yap"}
                  </button>
                  <button
                    type="button"
                    disabled={isleniyor}
                    onClick={() => void hayvanDostuDegistir(e)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-semibold transition disabled:opacity-50 ${
                      e.hayvan_dostu
                        ? "border-amber-300 bg-amber-100 text-amber-900 hover:bg-amber-200"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {e.hayvan_dostu ? "★ Hayvan Dostu" : "☆ Hayvan Dostu Yap"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <LightboxModal
        url={lightbox?.url ?? null}
        urls={lightbox?.urls}
        alt={lightbox?.alt}
        onKapat={() => setLightbox(null)}
      />

      <FormOnayModal
        acik={Boolean(onayModal)}
        baslik={onayModal?.baslik ?? "Bilgi"}
        aciklama={onayModal?.aciklama ?? ""}
        onKapat={() => setOnayModal(null)}
      />
    </div>
  );
}
