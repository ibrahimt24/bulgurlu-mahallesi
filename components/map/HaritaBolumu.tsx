"use client";

// DOKUNULMAZ (MASTER_SPEC): Sabit noktalarda en fazla 3 fotoğraf sınırı, 72x72px kare önizleme, +{fotolar.length - 1} rozeti (bg-slate-900/75 text-white border border-white/40) ve LightboxModal bağlantısı korunur.
// Açıkça istenmedikçe değiştirme, yeniden formatlama veya sadeleştirme yapma.

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import dynamic from "next/dynamic";
import { AlertTriangle, ArrowLeft, Calendar, Car, CheckCircle2, Clock, Eye, Heart, ImageIcon, MapPin, MessageCircle, MessageSquare, Navigation, Package, PawPrint, Phone, Tag, X } from "lucide-react";
import ResmiOnayRozeti from "@/components/ResmiOnayRozeti";
import { useSwipeToDismiss } from "@/lib/useSwipeToDismiss";
import DragHandle from "@/components/DragHandle";
import LightboxModal from "@/components/LightboxModal";
import DuzeltmeOneriModal from "./DuzeltmeOneriModal";
import EsnafIsletmeDetayModal from "@/components/esnaf-panel/EsnafIsletmeDetayModal";
import {
  aktifEsnafSistemiGetir,
  esnafSistemiHaritaKategori,
  type EsnafSistemiVeri,
} from "@/lib/esnafSistemi";
import type { EsnafIsletme } from "@/components/admin/esnaf-sistemi/tipler";
import { createClient } from "@/lib/supabase/client";
import { mahalleMerkeziGetir, NOBETCI_ECZANE_MAKS_MESAFE_KM, unalanSinirIcindeMi, VARSAYILAN_MAHALLE, type MahalleId } from "@/lib/mahalleler";
import HaritaHikayeGonderModal from "./HaritaHikayeGonderModal";
import HaritaHikayeViewerModal from "./HaritaHikayeViewerModal";
import { bildirimZamanMetni, cozulduGorunurMu, cozulduRozetEtiketi, dogrudanIletisimVarMi, duzeltmeTalebiMi, gordumBilgisiMi, gorselleriGetir, ihbarKalanSureMetni, ihbarSuresiDolduMu, ilanGordumNotlariBul, ilanLinkiCikar, ilanUcretsizAyir, satilikOnEkAyir, whatsappUrlOlustur } from "@/lib/ihbarYardimci";
import { tamTarihSaat, zamanOnce } from "@/lib/tarihYardimci";
import { SABIT_BULGURLU_MUHTARLIK, SABIT_KUCUK_CAMLICA_MUHTARLIK } from "@/constants/harita";
import {
  BULGURLU_MERKEZ, haritaKategoriBilgi, haritaNoktaFotograflari, IHBAR_TURU_BILGI, IMPORTANT_PLACE_BILGI, WHATSAPP_IZINLI_TURLER, yolTarifi,
  type Esnaf, type HaritaHikayesi, type HaritaKategori, type HaritaNoktasi, type IhbarTuru, type ImportantPlace, type NobetciEczane, type OnayliIhbar,
} from "@/lib/types";
import { koordinatCoz } from "@/lib/esnaf";
import { HaritaKategoriIkon } from "@/lib/haritaKategorileri";

const HaritaCanvas = dynamic(() => import("./HaritaCanvas"), {
  ssr: false,
  loading: () => <div className="flex h-80 items-center justify-center rounded-2xl bg-gumus-koyu text-sm text-slate-500">Harita yükleniyor…</div>,
});

type HaritaFiltre = "bildirimler" | "saglik" | "mahalle" | "toplanma" | "esnaf";

const HARITA_FILTRE_STORAGE_KEY = "bulgurlu_harita_filtre";

const normAd = (s: string) =>
  s
    .toLocaleLowerCase("tr-TR")
    .replace(/ı/g, "i")
    .replace(/ç/g, "c")
    .replace(/ş/g, "s")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ö/g, "o")
    .replace(/eczanesi/g, "")
    .replace(/\s+/g, " ")
    .trim();

function mesafeKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLng = (lng2 - lng1) * rad;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function bulgurluVeyaKucukCamlicaMi(ad: string, aciklama?: string | null): boolean {
  const metin = normAd(`${ad} ${aciklama ?? ""}`);
  return metin.includes("bulgurlu") || metin.includes("kucuk camlica");
}

function yakinSaglikMi(ad: string, lat: number, lng: number): boolean {
  if (normAd(ad).includes("bulgurlu")) return true;
  return mesafeKm(lat, lng, BULGURLU_MERKEZ.lat, BULGURLU_MERKEZ.lng) <= 1.2;
}

function haritaKoordinatCoz(url: string | null): [number, number] | null {
  if (!url) return null;
  const m = url.match(/(?:[?&]q=|@|destination=)(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/);
  if (!m) return null;
  const lat = Number(m[1]);
  const lng = Number(m[2]);
  return Number.isFinite(lat) && Number.isFinite(lng) ? [lat, lng] : null;
}

export default function HaritaBolumu({
  aktifMahalle = VARSAYILAN_MAHALLE,
  noktalar,
  onemliNoktalar = [],
  nobetciEczaneler = [],
  ihbarlar = [],
  esnaflar = [],
  onEsnafSec,
  onIlanaGit,
  onDuzeltmeBildir,
  odakIlanId = null,
  geldigiSekme = null,
  odakEczaneId = null,
  onOdakTemizle,
  onPinSayisi,
  yenileAnahtari = 0,
  tamEkran = false,
  onHizliIlanBaslat,
  secimSifirlaAnahtari = 0,
}: {
  aktifMahalle?: MahalleId;
  noktalar: HaritaNoktasi[];
  onemliNoktalar?: ImportantPlace[];
  nobetciEczaneler?: NobetciEczane[];
  ihbarlar?: OnayliIhbar[];
  esnaflar?: Esnaf[];
  onEsnafSec?: (e: Esnaf) => void;
  onIlanaGit?: (i: OnayliIhbar, geldigiSekme?: "ana" | "kayip" | null) => void;
  onDuzeltmeBildir?: (i: OnayliIhbar) => void;
  odakIlanId?: string | null;
  geldigiSekme?: "ana" | "kayip" | null;
  odakEczaneId?: string | null;
  onOdakTemizle?: () => void;
  onPinSayisi?: (sayi: number) => void;
  yenileAnahtari?: number;
  tamEkran?: boolean;
  onHizliIlanBaslat?: (veri: {
    tur: IhbarTuru;
    enlem: number;
    boylam: number;
    sokakAdi: string;
  }) => void;
  secimSifirlaAnahtari?: number;
}) {
  const [filtre, setFiltre] = useState<HaritaFiltre | null>("bildirimler");

  const filtreKaydet = (deger: HaritaFiltre | null) => {
    try {
      window.sessionStorage.setItem(HARITA_FILTRE_STORAGE_KEY, deger === null ? "null" : deger);
    } catch {
      // sessionStorage erişim hatasını yoksay
    }
  };

  useEffect(() => {
    try {
      const kayit = window.sessionStorage.getItem(HARITA_FILTRE_STORAGE_KEY);
      if (kayit === "null" || kayit === "tumu") {
        setFiltre(null);
      } else if (
        kayit === "bildirimler" ||
        kayit === "saglik" ||
        kayit === "toplanma" ||
        kayit === "mahalle"
      ) {
        setFiltre(kayit);
      }
    } catch {
      // sessionStorage erişim hatasında varsayılanı koru
    }
  }, []);
  const [secili, setSecili] = useState<HaritaNoktasi | null>(null);
  const [seciliOnemli, setSeciliOnemli] = useState<ImportantPlace | null>(null);
  const [seciliIhbar, setSeciliIhbar] = useState<OnayliIhbar | null>(null);
  const [esnafGorulduNotlari, setEsnafGorulduNotlari] = useState<
    {
      id: string;
      isletme_adi: string;
      isletme_telefon: string | null;
      isletme_lat: number | null;
      isletme_lng: number | null;
      olusturma_tarihi: string;
    }[]
  >([]);
  const [duzeltmePinAd, setDuzeltmePinAd] = useState<string | null>(null);
  const [esnafSisVeri, setEsnafSisVeri] = useState<EsnafSistemiVeri>({
    bolgeler: [],
    kategoriler: [],
    isletmeler: [],
  });
  const [seciliEsnafIsletme, setSeciliEsnafIsletme] = useState<EsnafIsletme | null>(null);

  useEffect(() => {
    let iptal = false;
    void aktifEsnafSistemiGetir(aktifMahalle).then((veri) => {
      if (!iptal) setEsnafSisVeri(veri);
    });
    return () => {
      iptal = true;
    };
  }, [aktifMahalle]);
  const [sayfaGecisKapaniyor, setSayfaGecisKapaniyor] = useState(false);
  const sayfaGecisTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [karttanGeldiId, setKarttanGeldiId] = useState<string | null>(null);
  const [karttanGeldiKaynak, setKarttanGeldiKaynak] = useState<"ana" | "kayip" | null>(null);
  const [sonOdakIhbar, setSonOdakIhbar] = useState<OnayliIhbar | null>(null);
  const [kirikPinGorsel, setKirikPinGorsel] = useState<Record<string, boolean>>({});
  const [buyukGorsel, setBuyukGorsel] = useState<{ url: string; urls?: string[]; alt: string } | null>(null);
  const [haritaHikayeleri, setHaritaHikayeleri] = useState<HaritaHikayesi[]>([]);
  const [hikayelerGoster, setHikayelerGoster] = useState(true);
  const [hikayeKonumModu, setHikayeKonumModu] = useState(false);
  const [hikayeGonderKonum, setHikayeGonderKonum] = useState<{ enlem: number; boylam: number } | null>(null);
  const [seciliHikayeGrubu, setSeciliHikayeGrubu] = useState<HaritaHikayesi[] | null>(null);

  useEffect(() => {
    let iptal = false;
    const supabase = createClient();

    const yukle = () => {
      const simdiIso = new Date().toISOString();
      supabase
        .from("harita_hikayeleri")
        .select("*")
        .eq("durum", "onaylandi")
        .eq("mahalle_id", aktifMahalle)
        .gt("expires_at", simdiIso)
        .order("onay_tarihi", { ascending: false })
        .then(({ data, error }) => {
          if (error) {
            console.error("[harita_hikayeleri]", error);
            return;
          }
          if (!iptal && Array.isArray(data)) {
            setHaritaHikayeleri(data as HaritaHikayesi[]);
          }
        });
    };

    yukle();

    const channel = supabase
      .channel("harita-hikayeleri-canli")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "harita_hikayeleri" },
        () => {
          yukle();
        }
      )
      .subscribe();

    return () => {
      iptal = true;
      supabase.removeChannel(channel);
    };
  }, [yenileAnahtari, aktifMahalle]);

  const [simdiMs, setSimdiMs] = useState(() => Date.now());

  useEffect(() => {
    if (haritaHikayeleri.length === 0) return;
    setSimdiMs(Date.now());
    const id = window.setInterval(() => setSimdiMs(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, [haritaHikayeleri.length]);

  const aktifHaritaHikayeleri = useMemo(() => {
    return haritaHikayeleri.filter(
      (h) => h.durum === "onaylandi" && h.expires_at && new Date(h.expires_at).getTime() > simdiMs
    );
  }, [haritaHikayeleri, simdiMs]);
  const [secilenNokta, setSecilenNokta] = useState<{
    enlem: number;
    boylam: number;
    adres: string;
    yukleniyor: boolean;
  } | null>(null);
  const [renderNokta, setRenderNokta] = useState<{
    enlem: number;
    boylam: number;
    adres: string;
    yukleniyor: boolean;
  } | null>(null);
  const [noktaGorunur, setNoktaGorunur] = useState(false);
  const noktaKapatTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const adresIstekRef = useRef(0);

  useEffect(() => {
    if (secilenNokta) {
      if (noktaKapatTimerRef.current) {
        clearTimeout(noktaKapatTimerRef.current);
        noktaKapatTimerRef.current = null;
      }
      setRenderNokta(secilenNokta);
      let raf1 = 0;
      let raf2 = 0;
      raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => {
          setNoktaGorunur(true);
        });
      });
      return () => {
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
      };
    }

    setNoktaGorunur(false);
    if (renderNokta) {
      if (noktaKapatTimerRef.current) clearTimeout(noktaKapatTimerRef.current);
      noktaKapatTimerRef.current = setTimeout(() => {
        setRenderNokta(null);
        noktaKapatTimerRef.current = null;
      }, 240);
    }
    return () => {
      if (noktaKapatTimerRef.current) {
        clearTimeout(noktaKapatTimerRef.current);
        noktaKapatTimerRef.current = null;
      }
    };
  }, [secilenNokta]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    adresIstekRef.current += 1;
    setSecilenNokta(null);
  }, [secimSifirlaAnahtari]);

  useEffect(() => {
    setBuyukGorsel(null);
    setSayfaGecisKapaniyor(false);
  }, [seciliIhbar?.id]);

  useEffect(() => {
    if (
      !seciliIhbar ||
      (seciliIhbar.tur !== "kayip_hayvan" && seciliIhbar.tur !== "kayip_esya")
    ) {
      setEsnafGorulduNotlari([]);
      return;
    }
    let iptal = false;
    createClient()
      .from("kayip_ilani_esnaf_bildirimleri")
      .select("id,isletme_adi,isletme_telefon,isletme_lat,isletme_lng,olusturma_tarihi")
      .eq("ilan_id", seciliIhbar.id)
      .order("olusturma_tarihi", { ascending: false })
      .then(({ data, error }) => {
        if (iptal) return;
        if (error || !Array.isArray(data)) {
          setEsnafGorulduNotlari([]);
          return;
        }
        setEsnafGorulduNotlari(data);
      });
    return () => {
      iptal = true;
    };
  }, [seciliIhbar?.id, seciliIhbar?.tur]);

  useEffect(() => {
    return () => {
      if (sayfaGecisTimerRef.current) clearTimeout(sayfaGecisTimerRef.current);
    };
  }, []);

  const seciliSwipe = useSwipeToDismiss(() => setSecili(null), Boolean(secili));
  const onemliSwipe = useSwipeToDismiss(() => {
    setSeciliOnemli(null);
    onOdakTemizle?.();
  }, Boolean(seciliOnemli));
  const ihbarSwipe = useSwipeToDismiss(() => {
    setSeciliIhbar(null);
    setKarttanGeldiId(null);
    setKarttanGeldiKaynak(null);
    onOdakTemizle?.();
  }, Boolean(seciliIhbar));

  const odakIhbar = odakIlanId
    ? ihbarlar.find(
        (i) =>
          i.id === odakIlanId &&
          !ihbarSuresiDolduMu(i.bitis_zamani) &&
          Number.isFinite(i.enlem) &&
          Number.isFinite(i.boylam)
      ) ?? null
    : null;

  useEffect(() => {
    if (!odakIhbar) return;
    setFiltre((prev) => (prev !== null && prev !== "bildirimler" ? "bildirimler" : prev));
    setSecili(null);
    setKarttanGeldiId(odakIhbar.id);
    setKarttanGeldiKaynak(geldigiSekme ?? "kayip");
    setSonOdakIhbar(odakIhbar);
    setSeciliIhbar(odakIhbar);
  }, [odakIhbar, geldigiSekme]);

  useEffect(() => {
    setSeciliIhbar((prev) => {
      if (!prev) return null;
      const guncel = ihbarlar.find((x) => x.id === prev.id);
      if (!guncel || !cozulduGorunurMu(guncel) || ihbarSuresiDolduMu(guncel.bitis_zamani)) return null;
      return {
        ...guncel,
        enlem: Number.isFinite(guncel.enlem) ? guncel.enlem : prev.enlem,
        boylam: Number.isFinite(guncel.boylam) ? guncel.boylam : prev.boylam,
      };
    });
  }, [ihbarlar]);

  const kayipPinleri = useMemo(() => {
    const ham = ihbarlar.filter(
      (i): i is OnayliIhbar & { enlem: number; boylam: number } =>
        !i.cozuldu &&
        cozulduGorunurMu(i) &&
        !ihbarSuresiDolduMu(i.bitis_zamani) &&
        Number.isFinite(i.enlem) &&
        Number.isFinite(i.boylam) &&
        (aktifMahalle !== "unalan" || unalanSinirIcindeMi(i.enlem)) &&
        !gordumBilgisiMi(i.aciklama) &&
        !duzeltmeTalebiMi(i.aciklama)
    );

    const koordinatSayac = new Map<string, number>();
    return ham.map((i) => {
      const key = `${i.enlem.toFixed(6)},${i.boylam.toFixed(6)}`;
      const adet = koordinatSayac.get(key) ?? 0;
      koordinatSayac.set(key, adet + 1);
      if (adet === 0) return i;
      const aci = adet * 1.4;
      const yaricap = 0.00012 * Math.ceil(adet / 2);
      return {
        ...i,
        enlem: Number((i.enlem + Math.sin(aci) * yaricap).toFixed(6)),
        boylam: Number((i.boylam + Math.cos(aci) * yaricap).toFixed(6)),
      };
    });
  }, [ihbarlar, aktifMahalle]);

  const esnafPinMap = useMemo(() => {
    const map = new Map<string, Esnaf>();
    for (const e of esnaflar) {
      map.set(`esnaf-${e.id}`, e);
    }
    return map;
  }, [esnaflar]);

function esnafHaritaKategorisi(kategori?: Esnaf["kategori"] | null): HaritaKategori {
  switch (kategori) {
    case "veteriner":
      return "veteriner";
    case "eczane":
      return "saglik_ocagi";
    case "taksi":
      return "taksi_duragi";
    case "spor_salonu_studyo":
      return "spor_hali_saha";
    case "kres_etut_dershane":
      return "okul_egitim";
    case "nakliyat_kargo":
      return "ptt_kargo";
    case "berber_kuafor":
      return "berber_kuafor";
    case "guzellik_estetik":
      return "guzellik_estetik";
    case "yeme_icme_kafe":
      return "yeme_icme_kafe";
    case "firin_pastane":
      return "firin_pastane";
    case "cilingir":
      return "cilingir";
    case "tesisat_kombi":
      return "tesisat_kombi";
    case "elektrikci":
      return "elektrikci";
    case "oto_servis_yikama":
      return "oto_servis_yikama";
    case "kuru_temizleme_terzi":
      return "kuru_temizleme_terzi";
    case "nalbur_hirdavat":
      return "nalbur_hirdavat";
    case "kirtasiye_fotokopi":
      return "kirtasiye_fotokopi";
    case "telefon_bilgisayar_tamir":
      return "telefon_bilgisayar_tamir";
    case "beyaz_esya_tamir":
      return "beyaz_esya_tamir";
    case "boyaci_tadilat_camci":
      return "boyaci_tadilat_camci";
    case "mobilya_doseme":
      return "mobilya_doseme";
    case "cicekci":
      return "cicekci";
    case "su_tup_bayii":
      return "su_tup_bayii";
    case "internet_elektronik":
      return "internet_elektronik";
    case "surucu_kursu":
      return "esnaf_surucu_kursu";
    case "fotografci":
      return "esnaf_fotografci";
    case "market_bakkal":
    case "nobetci_market_firin":
    case "manav_sarkuteri":
    case "kasap":
    case "tekel_bufe":
    case "pet_shop":
      return "market_pazar";
    default:
      return "esnaf_diger";
  }
}

  const esnafNoktalari = useMemo<HaritaNoktasi[]>(() => {
    const sonuc: HaritaNoktasi[] = [];
    for (const e of esnaflar) {
      if (e.aktif_mi === false) continue;
      const k = e.harita_url ? koordinatCoz(e.harita_url) : null;
      if (!k) continue;
      if (aktifMahalle === "unalan" && !unalanSinirIcindeMi(k[0])) continue;
      sonuc.push({
        id: `esnaf-${e.id}`,
        ad: e.isletme_adi,
        kategori: esnafHaritaKategorisi(e.kategori),
        telefon: e.telefon || null,
        calisma_saatleri: null,
        adres: e.adres || null,
        aciklama: e.aciklama || null,
        enlem: k[0],
        boylam: k[1],
        aktif_mi: true,
        gorsel_url: e.gorsel_url || null,
        created_at: e.created_at,
      });
    }
    for (const isl of esnafSisVeri.isletmeler) {
      if (!isl.aktif) continue;
      if (typeof isl.lat !== "number" || typeof isl.lng !== "number" || !Number.isFinite(isl.lat) || !Number.isFinite(isl.lng)) continue;
      if (aktifMahalle === "unalan" && !unalanSinirIcindeMi(isl.lat)) continue;
      const kat = esnafSisVeri.kategoriler.find((x) => x.id === isl.kategori_id);
      sonuc.push({
        id: `esnaf-sis-${isl.id}`,
        ad: isl.ad,
        kategori: esnafSistemiHaritaKategori(kat?.slug, isl.pin_ikonu),
        telefon: isl.telefon || null,
        calisma_saatleri: isl.calisma_saatleri || null,
        adres: isl.adres || null,
        aciklama: isl.aciklama || null,
        enlem: isl.lat,
        boylam: isl.lng,
        aktif_mi: true,
        gorsel_url: Array.isArray(isl.menu_gorselleri) && isl.menu_gorselleri.length > 0 ? isl.menu_gorselleri[0] : null,
        created_at: isl.olusturma_tarihi,
        ...(isl.pin_rengi || kat?.renk ? { pin_rengi: isl.pin_rengi || kat?.renk } : {}),
      });
    }
    return sonuc;
  }, [esnaflar, esnafSisVeri, aktifMahalle]);

  const gorunenNoktalar = useMemo(() => {
    const sinirli =
      aktifMahalle === "unalan"
        ? noktalar.filter((n) => unalanSinirIcindeMi(n.enlem))
        : noktalar;
    return filtre === null
      ? sinirli
      : filtre === "esnaf"
        ? esnafNoktalari
        : filtre === "mahalle"
          ? sinirli.filter((n) => n.kategori !== "afet_toplanma_alani")
          : filtre === "toplanma"
            ? sinirli.filter((n) => n.kategori === "afet_toplanma_alani")
            : [];
  }, [filtre, noktalar, esnafNoktalari, aktifMahalle]);

  const senkronOnemli = useMemo(() => {
    const muhtarlikMevcut =
      onemliNoktalar.some(
        (p) => p.category === "MUHTARLIK" && normAd(p.name).includes("bulgurlu") && normAd(p.name).includes("muhtar")
      ) ||
      noktalar.some(
        (n) => n.kategori === "muhtarlik" && normAd(n.ad).includes("bulgurlu") && normAd(n.ad).includes("muhtar")
      );

    const kucukCamlicaMuhtarlikMevcut =
      onemliNoktalar.some(
        (p) => p.category === "MUHTARLIK" && normAd(p.name).includes("camlica") && normAd(p.name).includes("muhtar")
      ) ||
      noktalar.some(
        (n) => n.kategori === "muhtarlik" && normAd(n.ad).includes("camlica") && normAd(n.ad).includes("muhtar")
      );

    const sabitMuhtarlik: ImportantPlace[] =
      aktifMahalle === "bulgurlu"
        ? [
            ...(muhtarlikMevcut ? [] : [SABIT_BULGURLU_MUHTARLIK]),
            ...(kucukCamlicaMuhtarlikMevcut ? [] : [SABIT_KUCUK_CAMLICA_MUHTARLIK]),
          ]
        : [];

    const temelOnemli = [...sabitMuhtarlik, ...onemliNoktalar];
    if (!nobetciEczaneler.length) return temelOnemli;

    const merkez = mahalleMerkeziGetir(aktifMahalle);
    const eslesenIdler = new Set<string>();
    const eklenenler: ImportantPlace[] = [];

    for (const e of nobetciEczaneler) {
      const ad = normAd(e.eczane_adi);
      const koords = haritaKoordinatCoz(e.harita_url);
      if (koords && mesafeKm(koords[0], koords[1], merkez.lat, merkez.lng) > NOBETCI_ECZANE_MAKS_MESAFE_KM) {
        continue;
      }

      const mevcut = temelOnemli.find((p) => {
        if (p.category !== "ECZANE") return false;
        if (mesafeKm(p.lat, p.lng, merkez.lat, merkez.lng) > NOBETCI_ECZANE_MAKS_MESAFE_KM) {
          return false;
        }
        const pAd = normAd(p.name);
        if (pAd === ad) return true;
        if (pAd.includes(ad) || ad.includes(pAd)) {
          return koords ? mesafeKm(p.lat, p.lng, koords[0], koords[1]) <= 0.5 : true;
        }
        return false;
      });
      if (mevcut) {
        eslesenIdler.add(mevcut.id);
        continue;
      }
      if (koords) {
        eklenenler.push({
          id: `nobetci-${e.id}`,
          name: e.eczane_adi,
          category: "ECZANE",
          address: e.adres,
          phone: e.telefon,
          lat: koords[0],
          lng: koords[1],
          is_active: true,
          is_on_duty: true,
          created_at: e.created_at,
        });
      }
    }

    const guncellenmis = temelOnemli.map((p) => {
      if (p.category !== "ECZANE") return p;
      return eslesenIdler.has(p.id) ? { ...p, is_on_duty: true } : p;
    });

    return [...eklenenler, ...guncellenmis];
  }, [onemliNoktalar, nobetciEczaneler, noktalar, aktifMahalle]);

  const odakEczane = useMemo(() => {
    if (!odakEczaneId) return null;
    const hedef = nobetciEczaneler.find((e) => e.id === odakEczaneId);
    if (!hedef) return null;
    const byPrefix = senkronOnemli.find((p) => p.id === `nobetci-${hedef.id}`);
    if (byPrefix) return byPrefix;
    const ad = normAd(hedef.eczane_adi);
    return (
      senkronOnemli.find(
        (p) =>
          p.category === "ECZANE" &&
          (normAd(p.name) === ad || normAd(p.name).includes(ad) || ad.includes(normAd(p.name)))
      ) ?? null
    );
  }, [odakEczaneId, nobetciEczaneler, senkronOnemli]);

  useEffect(() => {
    if (!odakEczane) return;
    setFiltre((prev) => (prev !== null && prev !== "saglik" ? "saglik" : prev));
    setSecili(null);
    setSeciliIhbar(null);
    setSeciliOnemli(odakEczane);
  }, [odakEczane]);

  const gorunenOnemli = useMemo(() => {
    const toplanmaAlaniMi = (p: ImportantPlace) =>
      (p.category as string) === "AFET_TOPLANMA_ALANI" ||
      (p.category === "MUHTARLIK" && normAd(p.name).includes("toplanma"));

    const sinirli =
      aktifMahalle === "unalan"
        ? senkronOnemli.filter((p) => p.is_on_duty || unalanSinirIcindeMi(p.lat))
        : senkronOnemli;

    return filtre === null
      ? sinirli
      : filtre === "saglik"
        ? sinirli.filter((p) => p.category === "ECZANE" || p.category === "SAGLIK_OCAGI")
        : filtre === "mahalle"
          ? sinirli.filter(
              (p) => p.category !== "ECZANE" && p.category !== "SAGLIK_OCAGI" && !toplanmaAlaniMi(p)
            )
          : filtre === "toplanma"
            ? sinirli.filter(toplanmaAlaniMi)
            : [];
  }, [filtre, senkronOnemli, aktifMahalle]);

  const aktifOdakIhbar = odakIhbar ?? sonOdakIhbar;

  const gorunenIhbarlar = useMemo(() => {
    const tabanIhbarlar = filtre === null || filtre === "bildirimler" ? kayipPinleri : [];
    return aktifOdakIhbar &&
      (filtre === null || filtre === "bildirimler") &&
      !tabanIhbarlar.some((i) => i.id === aktifOdakIhbar.id)
      ? [aktifOdakIhbar, ...tabanIhbarlar]
      : tabanIhbarlar;
  }, [filtre, kayipPinleri, aktifOdakIhbar]);

  const toplamGorunenPin =
    gorunenNoktalar.length + gorunenOnemli.length + gorunenIhbarlar.length;

  useEffect(() => {
    onPinSayisi?.(toplamGorunenPin);
  }, [toplamGorunenPin, onPinSayisi]);

  const sekmeler: [HaritaFiltre, string][] = [
    ["bildirimler", "Bildirim"],
    ["saglik", "Sağlık"],
    ["toplanma", "Toplanma"],
    ["mahalle", "Yerler"],
    ["esnaf", "Hizmet"],
  ];

  return (
    <div className={tamEkran ? "flex min-h-0 flex-1 flex-col overflow-hidden" : ""}>
      <div className="mb-2.5 flex w-full shrink-0 flex-wrap items-center justify-between gap-1 pb-1 sm:flex-nowrap">
        {sekmeler.map(([k, ad]) => {
          const aktif = filtre === k;
          const pasifStil =
            k === "bildirimler"
              ? "border-amber-300 bg-amber-50/80 text-amber-800 hover:bg-amber-50 dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-300"
              : k === "saglik"
                ? "border-red-200 bg-red-50/80 text-red-700 hover:bg-red-50 dark:border-red-800/60 dark:bg-red-950/50 dark:text-red-300"
                : k === "mahalle"
                  ? "border-[#2563EB]/30 bg-[#2563EB]/10 text-[#2563EB] hover:bg-[#2563EB]/15 dark:border-blue-800/60 dark:bg-blue-950/50 dark:text-blue-300"
                  : k === "esnaf"
                    ? "border-purple-200 bg-purple-50/80 text-purple-700 hover:bg-purple-50 dark:border-purple-800/60 dark:bg-purple-950/50 dark:text-purple-300"
                    : "border-emerald-200 bg-emerald-50/80 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300";
          const aktifStil =
            k === "bildirimler"
              ? "border-[#EA580C] bg-[#EA580C] text-white shadow-sm"
              : k === "saglik"
                ? "border-red-600 bg-red-600 text-white shadow-sm"
                : k === "mahalle"
                  ? "border-[#2563EB] bg-[#2563EB] text-white shadow-sm"
                  : k === "esnaf"
                    ? "border-purple-600 bg-purple-600 text-white shadow-sm"
                    : "border-emerald-600 bg-emerald-600 text-white shadow-sm";
          return (
            <button
              key={k}
              onClick={() =>
                setFiltre((prev) => {
                  const yeni = prev === k ? null : k;
                  filtreKaydet(yeni);
                  return yeni;
                })
              }
              className={`whitespace-nowrap rounded-full border px-2 py-1.5 text-center text-[11px] font-semibold tracking-wide transition-all duration-200 active:scale-95 sm:px-3 sm:text-xs ${
                aktif ? aktifStil : pasifStil
              }`}
            >
              {ad}
            </button>
          );
        })}
      </div>

      <p className="mb-1.5 shrink-0 text-center text-xs font-medium text-[#EA580C]/85 dark:text-orange-400">
        Bildirim yapmak için haritada bir noktaya dokunun.
      </p>

      <HaritaCanvas
        merkez={mahalleMerkeziGetir(aktifMahalle)}
        noktalar={gorunenNoktalar}
        onSec={(n) => {
          if (n.id.startsWith("esnaf-sis-")) {
            const islId = n.id.slice("esnaf-sis-".length);
            const bulunan = esnafSisVeri.isletmeler.find((x) => x.id === islId);
            if (bulunan) {
              setSecilenNokta(null);
              setSeciliIhbar(null);
              setKarttanGeldiId(null);
              setKarttanGeldiKaynak(null);
              setSeciliOnemli(null);
              setSecili(null);
              setSeciliEsnafIsletme(bulunan);
              return;
            }
          }
          if (n.id.startsWith("esnaf-")) {
            const bulunanEsnaf = esnafPinMap.get(n.id);
            if (bulunanEsnaf && onEsnafSec) {
              setSecilenNokta(null);
              setSeciliIhbar(null);
              setKarttanGeldiId(null);
              setKarttanGeldiKaynak(null);
              setSeciliOnemli(null);
              setSecili(null);
              onEsnafSec(bulunanEsnaf);
              return;
            }
          }
          setSecilenNokta(null);
          setSeciliIhbar(null);
          setKarttanGeldiId(null);
          setKarttanGeldiKaynak(null);
          setSeciliOnemli(null);
          setSecili(n);
        }}
        onemliNoktalar={gorunenOnemli}
        onOnemliSec={(p) => {
          setSecilenNokta(null);
          setSecili(null);
          setSeciliIhbar(null);
          setKarttanGeldiId(null);
          setKarttanGeldiKaynak(null);
          setSeciliOnemli(p);
        }}
        ihbarPinleri={gorunenIhbarlar}
        onIhbarSec={(i) => {
          setSecilenNokta(null);
          setSecili(null);
          setSeciliOnemli(null);
          setKarttanGeldiId(null);
          setKarttanGeldiKaynak(null);
          const gercek = ihbarlar.find((x) => x.id === i.id);
          setSeciliIhbar(
            gercek ? { ...gercek, enlem: gercek.enlem ?? i.enlem, boylam: gercek.boylam ?? i.boylam } : i
          );
        }}
        seciliKonumPin={secilenNokta ? [secilenNokta.enlem, secilenNokta.boylam] : null}
        haritaHikayeleri={aktifHaritaHikayeleri}
        hikayelerGoster={hikayelerGoster}
        hikayeKonumModu={hikayeKonumModu}
        onHikayelerToggle={() => {
          setSecilenNokta(null);
          setSecili(null);
          setSeciliOnemli(null);
          setSeciliIhbar(null);
          setHikayeKonumModu((v) => !v);
        }}
        onHikayeKonumSec={(enlem, boylam) => {
          setHikayeGonderKonum({ enlem, boylam });
        }}
        onHikayeKonumIptal={() => setHikayeKonumModu(false)}
        onHaritaHikayeSec={(grup) => {
          setSecilenNokta(null);
          setSecili(null);
          setSeciliOnemli(null);
          setSeciliIhbar(null);
          setKarttanGeldiId(null);
          setKarttanGeldiKaynak(null);
          setSeciliHikayeGrubu(grup);
        }}
        onBosTikla={(enlem, boylam) => {
          if (hikayeKonumModu) return;
          if (seciliIhbar) {
            setSeciliIhbar(null);
            setKarttanGeldiId(null);
            setKarttanGeldiKaynak(null);
            onOdakTemizle?.();
            return;
          }
          if (secili || seciliOnemli) {
            setSecili(null);
            setSeciliOnemli(null);
            return;
          }
          const istekNo = adresIstekRef.current + 1;
          adresIstekRef.current = istekNo;
          setSecilenNokta({ enlem, boylam, adres: "", yukleniyor: true });
          fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${enlem}&lon=${boylam}&accept-language=tr`
          )
            .then((r) => (r.ok ? r.json() : null))
            .then((data) => {
              if (adresIstekRef.current !== istekNo) return;
              const addr = data?.address;
              const yol = addr?.road
                ? [addr.road, addr.house_number].filter(Boolean).join(" ")
                : "";
              const adres = (yol || addr?.suburb || addr?.neighbourhood || "").trim();
              setSecilenNokta((prev) =>
                prev ? { ...prev, adres, yukleniyor: false } : null
              );
            })
            .catch(() => {
              if (adresIstekRef.current !== istekNo) return;
              setSecilenNokta((prev) => (prev ? { ...prev, yukleniyor: false } : null));
            });
        }}
        hedefKoordinat={
          odakIhbar
            ? [odakIhbar.enlem!, odakIhbar.boylam!]
            : odakEczane
              ? [odakEczane.lat, odakEczane.lng]
              : null
        }
        onMerkezeDon={() => {
          setSonOdakIhbar(null);
          onOdakTemizle?.();
        }}
        yenileAnahtari={yenileAnahtari}
        tamEkran={tamEkran}
        nobetciButonGoster={filtre === "saglik"}
      />
      {!tamEkran && noktalar.length === 0 && kayipPinleri.length === 0 && (
        <p className="mt-2 text-xs text-slate-500">Henüz haritaya eklenmiş nokta yok.</p>
      )}

      {/* Sabit Mahalle Noktası Detay Modalı */}
      {secili && typeof document !== "undefined" && (() => {
        const k = haritaKategoriBilgi(secili.kategori);
        const fotolar = haritaNoktaFotograflari(secili);
        const kapakFoto = fotolar[0] ?? null;
        const fotoGoster = Boolean(kapakFoto && !kirikPinGorsel[`n-${secili.id}`]);
        return createPortal(
          <div className="fixed inset-0 z-30 flex items-end justify-center sm:z-[99990] sm:items-center">
            <div
              aria-hidden="true"
              style={seciliSwipe.backdropStyle}
              className="fixed inset-0 bg-black/50"
              onClick={seciliSwipe.dismiss}
            />
            <div
              {...seciliSwipe.sheetProps}
              className="relative z-10 left-0 right-0 mx-auto max-h-[85vh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-t-3xl border-t border-[#EAE5DC] bg-[#FAF8F5] pb-[calc(78px+env(safe-area-inset-bottom))] shadow-2xl [scrollbar-gutter:stable] sm:rounded-3xl sm:pb-0 dark:border-white/10 dark:bg-[#16221C] dark:text-[#FAF8F5]"
              onClick={(e) => e.stopPropagation()}
            >
              <DragHandle onClick={seciliSwipe.handleClick} className="sm:hidden" />
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold tracking-wide text-white" style={{ background: k.renk }}>
                    <HaritaKategoriIkon kategori={secili.kategori} size={13} />
                    {k.etiket}
                  </span>
                  <button onClick={seciliSwipe.dismiss} aria-label="Kapat" className="rounded-full bg-gumus p-2 text-lacivert backdrop-blur-sm dark:border dark:border-white/15 dark:bg-black/55 dark:text-white dark:hover:bg-black/75"><X size={18} /></button>
                </div>

                {fotoGoster ? (
                  <div className="mt-3 flex items-start gap-3">
                    <button
                      type="button"
                      aria-label="Fotoğrafı büyüt"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        setBuyukGorsel({
                          url: kapakFoto!,
                          urls: fotolar,
                          alt: secili.ad,
                        });
                      }}
                      className="relative h-[72px] w-[72px] shrink-0 cursor-pointer overflow-hidden rounded-xl border border-slate-200 transition active:scale-95 dark:border-white/10"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={kapakFoto!}
                        alt={secili.ad}
                        onError={() => setKirikPinGorsel((prev) => ({ ...prev, [`n-${secili.id}`]: true }))}
                        className="h-full w-full object-cover"
                      />
                      {fotolar.length > 1 && (
                        <span className="pointer-events-none absolute left-1 top-1 rounded-full border border-white/40 bg-slate-900/75 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white shadow-sm backdrop-blur-[2px]">
                          +{fotolar.length - 1}
                        </span>
                      )}
                    </button>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-lg font-semibold leading-snug text-lacivert dark:text-[#FAF8F5]">{secili.ad}</h3>
                      <div className="mt-2 space-y-1.5 text-sm text-slate-700 dark:text-stone-300">
                        {secili.calisma_saatleri && <p className="flex gap-2"><Clock size={16} className="mt-0.5 shrink-0 text-vurgu" /><span>{secili.calisma_saatleri}</span></p>}
                        {secili.adres && <p className="flex gap-2"><MapPin size={16} className="mt-0.5 shrink-0 text-vurgu" /><span>{secili.adres}</span></p>}
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                    <h3 className="mt-2 text-xl font-semibold text-lacivert dark:text-[#FAF8F5]">{secili.ad}</h3>
                    <div className="mt-3 space-y-2 text-sm text-slate-700 dark:text-stone-300">
                      {secili.calisma_saatleri && <p className="flex gap-2"><Clock size={16} className="mt-0.5 shrink-0 text-vurgu" />{secili.calisma_saatleri}</p>}
                      {secili.adres && <p className="flex gap-2"><MapPin size={16} className="mt-0.5 shrink-0 text-vurgu" />{secili.adres}</p>}
                    </div>
                  </>
                )}

                {secili.aciklama && (
                  <p
                    onTouchStart={(e) => e.stopPropagation()}
                    onTouchMove={(e) => e.stopPropagation()}
                    onTouchEnd={(e) => e.stopPropagation()}
                    onPointerDown={(e) => e.stopPropagation()}
                    onPointerMove={(e) => e.stopPropagation()}
                    onPointerUp={(e) => e.stopPropagation()}
                    className="mt-2.5 max-h-28 w-full min-w-0 overflow-y-auto overscroll-contain whitespace-pre-line break-words [overflow-wrap:anywhere] pr-3 [scrollbar-gutter:stable] text-sm leading-relaxed text-slate-600 dark:text-stone-300"
                  >
                    {secili.aciklama}
                  </p>
                )}

                <div className="mt-5 flex gap-2">
                  {secili.telefon && (
                    <a
                      href={`tel:${secili.telefon}`}
                      draggable={false}
                      onContextMenu={(e) => e.preventDefault()}
                      className="btn-bevel-light flex flex-1 select-none [-webkit-touch-callout:none] items-center justify-center gap-2 whitespace-nowrap rounded-full border border-orange-300 bg-orange-100 py-3 text-sm font-semibold text-orange-800 hover:bg-orange-200/80 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300 dark:hover:bg-amber-500/25"
                    >
                      <Phone size={16} className="shrink-0" /> Ara
                    </a>
                  )}
                  <a
                    href={yolTarifi(secili.enlem, secili.boylam)}
                    target="_blank"
                    rel="noopener noreferrer"
                    draggable={false}
                    onContextMenu={(e) => e.preventDefault()}
                    className="btn-bevel-light flex flex-1 select-none [-webkit-touch-callout:none] items-center justify-center gap-2 whitespace-nowrap rounded-full border border-[#d5d0c8] bg-white py-3 text-sm font-semibold text-stone-700 hover:bg-stone-50 dark:border-white/12 dark:bg-white/8 dark:text-stone-200 dark:hover:bg-white/12"
                  >
                    <Navigation size={16} className="shrink-0" /> Yol Tarifi Al
                  </a>
                </div>
                <div className="mt-2.5 flex justify-center">
                  <button
                    type="button"
                    onClick={() => {
                      const ad = secili.ad;
                      seciliSwipe.dismiss();
                      setDuzeltmePinAd(ad);
                    }}
                    className="text-[11px] font-medium text-slate-500 underline-offset-2 transition hover:text-[#1B4332] hover:underline dark:text-stone-400 dark:hover:text-emerald-300"
                  >
                    Bilgi düzeltme öner
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        );
      })()}

      {/* Sabit Önemli Nokta (Eczane / Sağlık Ocağı / Benzinlik) Önizleme Kartı */}
      {seciliOnemli && typeof document !== "undefined" && (() => {
        const bilgi = IMPORTANT_PLACE_BILGI[seciliOnemli.category] ?? IMPORTANT_PLACE_BILGI.MUHTARLIK;
        const nobetciMi = seciliOnemli.category === "ECZANE" && Boolean(seciliOnemli.is_on_duty);
        return createPortal(
          <div className="fixed inset-0 z-30 flex items-end justify-center sm:z-[99990] sm:items-center">
            <div
              aria-hidden="true"
              style={onemliSwipe.backdropStyle}
              className="fixed inset-0 bg-black/50"
              onClick={onemliSwipe.dismiss}
            />
            <div
              {...onemliSwipe.sheetProps}
              className="relative z-10 left-0 right-0 mx-auto w-full max-w-lg rounded-t-3xl border-t border-[#EAE5DC] bg-[#FAF8F5] px-4 pb-[calc(78px+env(safe-area-inset-bottom))] pt-4 shadow-2xl sm:rounded-3xl sm:pb-5 dark:border-white/10 dark:bg-[#16221C] dark:text-[#FAF8F5]"
              onClick={(e) => e.stopPropagation()}
            >
              <DragHandle onClick={onemliSwipe.handleClick} className="sm:hidden" />
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  {nobetciMi ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-white">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
                      BUGÜN NÖBETÇİ ECZANE
                    </span>
                  ) : (
                    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${bilgi.rozet}`}>
                      {bilgi.etiket}
                    </span>
                  )}
                  <h3 className="mt-1.5 min-w-0 w-full break-words [overflow-wrap:anywhere] text-base font-semibold text-[#1B4332] dark:text-[#FAF8F5]">
                    {seciliOnemli.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={onemliSwipe.dismiss}
                  aria-label="Kapat"
                  className="rounded-full bg-gumus p-1.5 text-lacivert backdrop-blur-sm dark:border dark:border-white/15 dark:bg-black/55 dark:text-white dark:hover:bg-black/75"
                >
                  <X size={16} />
                </button>
              </div>

              {seciliOnemli.address && (
                <p className="mt-2 flex items-start gap-1.5 text-xs text-slate-600 dark:text-stone-300">
                  <MapPin size={14} className="mt-0.5 shrink-0 text-[#EA580C]" />
                  <span>{seciliOnemli.address}</span>
                </p>
              )}

              {seciliOnemli.aciklama && (
                <p
                  onTouchStart={(e) => e.stopPropagation()}
                  onTouchMove={(e) => e.stopPropagation()}
                  onTouchEnd={(e) => e.stopPropagation()}
                  onPointerDown={(e) => e.stopPropagation()}
                  onPointerMove={(e) => e.stopPropagation()}
                  onPointerUp={(e) => e.stopPropagation()}
                  className="mt-2.5 max-h-28 w-full min-w-0 overflow-y-auto overscroll-contain whitespace-pre-line break-words [overflow-wrap:anywhere] pr-3 [scrollbar-gutter:stable] text-sm leading-relaxed text-slate-600 dark:text-stone-300"
                >
                  {seciliOnemli.aciklama}
                </p>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                {seciliOnemli.phone && (
                  <a
                    href={`tel:${seciliOnemli.phone}`}
                    draggable={false}
                    onContextMenu={(e) => e.preventDefault()}
                    className="btn-bevel-light flex flex-1 select-none [-webkit-touch-callout:none] items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-orange-300 bg-orange-100 py-2.5 text-xs font-bold text-orange-800 hover:bg-orange-200/80 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300 dark:hover:bg-amber-500/25"
                  >
                    <Phone size={14} className="shrink-0" /> Ara
                  </a>
                )}
                <a
                  href={yolTarifi(seciliOnemli.lat, seciliOnemli.lng)}
                  target="_blank"
                  rel="noopener noreferrer"
                  draggable={false}
                  onContextMenu={(e) => e.preventDefault()}
                  className="btn-bevel-light flex flex-1 select-none [-webkit-touch-callout:none] items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-[#d5d0c8] bg-white py-2.5 text-xs font-bold text-stone-700 hover:bg-stone-50 dark:border-white/12 dark:bg-white/8 dark:text-stone-200 dark:hover:bg-white/12"
                >
                  <Navigation size={14} className="shrink-0" /> Yol Tarifi Al
                </a>
              </div>
              <div className="mt-2.5 flex justify-center">
                <button
                  type="button"
                  onClick={() => {
                    const ad = seciliOnemli.name;
                    onemliSwipe.dismiss();
                    setDuzeltmePinAd(ad);
                  }}
                  className="text-[11px] font-medium text-slate-500 underline-offset-2 transition hover:text-[#1B4332] hover:underline dark:text-stone-400 dark:hover:text-emerald-300"
                >
                  Bilgi düzeltme öner
                </button>
              </div>
            </div>
          </div>,
          document.body
        );
      })()}

      {/* Kayıp & Bulunan / Bildirim Pini Önizleme Kartı */}
      {seciliIhbar && typeof document !== "undefined" && (() => {
        const tur = seciliIhbar.tur ?? "genel";
        const bilgi = IHBAR_TURU_BILGI[tur] ?? IHBAR_TURU_BILGI.genel;
        const esyaMi = tur === "kayip_esya" || tur === "bulunan_esya";
        const kazaTrafikMi = tur === "kaza" || tur === "trafik";
        const KutuIkon =
          tur === "kaza"
            ? Car
            : tur === "trafik"
              ? AlertTriangle
              : tur === "etkinlik"
                ? Calendar
                : tur === "sahiplendirme"
                  ? Heart
                  : tur === "satilik_araniyor"
                    ? Tag
                    : tur === "genel"
                      ? MessageSquare
                      : esyaMi
                        ? Package
                        : PawPrint;
        const rozetRenk = bilgi.rozet;
        const kutuRenk =
          tur === "kayip_hayvan"
            ? "border-[#DC2626]/30 bg-[#DC2626]/10 text-[#DC2626]"
            : tur === "kayip_esya"
              ? "border-[#7C3AED]/30 bg-[#7C3AED]/10 text-[#7C3AED]"
              : tur === "bulunan_esya"
                ? "border-[#2563EB]/30 bg-[#2563EB]/10 text-[#2563EB]"
                : tur === "kaza"
                  ? "border-[#E11D48]/30 bg-[#E11D48]/10 text-[#E11D48]"
                  : tur === "trafik"
                    ? "border-[#D97706]/30 bg-[#D97706]/10 text-[#D97706]"
                    : tur === "etkinlik"
                      ? "border-[#0D9488]/30 bg-[#0D9488]/10 text-[#0D9488]"
                      : tur === "sahiplendirme"
                        ? "border-[#DB2777]/30 bg-[#DB2777]/10 text-[#DB2777]"
                        : tur === "satilik_araniyor"
                          ? "border-[#92400E]/30 bg-[#92400E]/10 text-[#92400E]"
                          : tur === "genel"
                            ? "border-slate-300 bg-slate-100 text-slate-600"
                            : "border-[#10B981]/30 bg-[#10B981]/10 text-[#10B981]";

        const gorulduNotlari = ilanGordumNotlariBul(seciliIhbar, ihbarlar);
        const hamSecili = (seciliIhbar.aciklama ?? "").trim();
        const { temizMetin: seciliLinkTemiz, ilanUrl: seciliIlanUrl } = ilanLinkiCikar(hamSecili);
        const { ucretsiz: seciliUcretsiz, temizMetin: seciliUcretsizTemiz } = ilanUcretsizAyir(seciliLinkTemiz);
        const { altRozet: seciliSatilikRozet, temizMetin: temizSeciliMetin } =
          tur === "satilik_araniyor"
            ? satilikOnEkAyir(seciliUcretsizTemiz)
            : { altRozet: null, temizMetin: seciliUcretsizTemiz };
        const seciliRozetEtiket = seciliSatilikRozet ?? bilgi.kisa;
        const satirIdxSecili = temizSeciliMetin.indexOf("\n");
        const ilkSatirSecili = satirIdxSecili !== -1 ? temizSeciliMetin.slice(0, satirIdxSecili).trim() : "";
        const seciliBaslik =
          satirIdxSecili !== -1 && ilkSatirSecili.length > 0 && ilkSatirSecili.length <= 70 && !gordumBilgisiMi(hamSecili)
            ? ilkSatirSecili
            : seciliIhbar.sokak_adi;
        const waUrl = WHATSAPP_IZINLI_TURLER.includes(tur)
          ? whatsappUrlOlustur(seciliIhbar.whatsapp_tel, seciliBaslik)
          : null;
        const kalanSure = ihbarKalanSureMetni(seciliIhbar.bitis_zamani);
        const gorselDurum = seciliIhbar.gorsel_durumu;
        const gorselBekliyor = gorselDurum === "bekliyor";
        const ihbarGorselleri = gorselleriGetir(seciliIhbar);
        const kapakGorsel = ihbarGorselleri[0] ?? null;
        const gorselGoster = Boolean(
          kapakGorsel &&
            !kirikPinGorsel[`i-${seciliIhbar.id}`] &&
            !gorselBekliyor &&
            gorselDurum !== "reddedildi" &&
            (!kazaTrafikMi || gorselDurum === "onaylandi")
        );
        const yedekKutuGoster =
          !gorselGoster &&
          !gorselBekliyor &&
          gorselDurum !== "reddedildi" &&
          !kazaTrafikMi &&
          tur !== "etkinlik";

        const ihbarKapat = () => {
          setSeciliIhbar(null);
          setKarttanGeldiId(null);
          setKarttanGeldiKaynak(null);
          onOdakTemizle?.();
        };

        return createPortal(
          <div className="fixed inset-0 z-30 flex items-end justify-center sm:z-[99990] sm:px-3 sm:pb-4">
            <div
              aria-hidden="true"
              style={
                sayfaGecisKapaniyor
                  ? {
                      opacity: 0,
                      transition: "opacity 400ms cubic-bezier(0.45, 0, 0.55, 1)",
                      pointerEvents: "none",
                    }
                  : ihbarSwipe.backdropStyle
              }
              className="fixed inset-0 bg-black/50"
              onClick={ihbarSwipe.dismiss}
            />
            <div
              {...ihbarSwipe.sheetProps}
              style={
                sayfaGecisKapaniyor
                  ? {
                      transform: "translateY(100%)",
                      opacity: 0,
                      transition:
                        "transform 400ms cubic-bezier(0.45, 0, 0.55, 1), opacity 400ms cubic-bezier(0.45, 0, 0.55, 1)",
                    }
                  : ihbarSwipe.sheetProps.style
              }
              className="relative z-10 left-0 right-0 mx-auto w-full max-w-lg rounded-t-3xl border border-[#EAE5DC] bg-[#FAF8F5] px-4 pb-[calc(78px+env(safe-area-inset-bottom))] pt-3 shadow-2xl sm:rounded-3xl sm:pb-4 dark:border-white/10 dark:bg-[#16221C] dark:text-[#FAF8F5]"
              onClick={(e) => e.stopPropagation()}
            >
              <DragHandle onClick={ihbarSwipe.handleClick} className="sm:hidden" />
              <div className="flex items-start gap-3">
                {gorselGoster ? (
                  <button
                    type="button"
                    aria-label="Fotoğrafı büyüt"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      setBuyukGorsel({
                        url: kapakGorsel!,
                        urls: ihbarGorselleri,
                        alt: seciliIhbar.sokak_adi,
                      });
                    }}
                    className="relative h-16 w-16 shrink-0 self-start cursor-pointer overflow-hidden rounded-xl border border-slate-200 transition active:scale-95"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={kapakGorsel!}
                      alt={seciliIhbar.sokak_adi}
                      onError={() => setKirikPinGorsel((prev) => ({ ...prev, [`i-${seciliIhbar.id}`]: true }))}
                      className="h-full w-full object-cover"
                    />
                    {ihbarGorselleri.length > 1 && (
                      <span className="pointer-events-none absolute left-1 top-1 rounded-full bg-black/65 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white backdrop-blur-[2px]">
                        +{ihbarGorselleri.length - 1}
                      </span>
                    )}
                  </button>
                ) : yedekKutuGoster ? (
                  <div
                    className={`flex h-16 w-16 shrink-0 self-start items-center justify-center rounded-xl border ${kutuRenk}`}
                  >
                    <KutuIkon size={24} />
                  </div>
                ) : null}

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                      {seciliIhbar.cozuldu ? (
                        <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                          <CheckCircle2 size={11} /> {cozulduRozetEtiketi(tur, seciliUcretsizTemiz)}
                        </span>
                      ) : (
                        <>
                          {tur === "satilik_araniyor" && seciliUcretsiz ? (
                            <span className="inline-flex items-center whitespace-nowrap rounded-full border border-emerald-500/30 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700 dark:border-emerald-700/60 dark:bg-emerald-950/50 dark:text-emerald-300">
                              ÜCRETSİZ
                            </span>
                          ) : (
                            <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${rozetRenk}`}>
                              <KutuIkon size={11} /> {seciliRozetEtiket}
                            </span>
                          )}
                          {kalanSure && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                              <Clock size={10} /> {kalanSure}
                            </span>
                          )}
                        </>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {seciliIhbar.created_at && (
                        <span
                          title={tamTarihSaat(seciliIhbar.created_at)}
                          className="whitespace-nowrap text-xs font-medium text-slate-500"
                        >
                          {bildirimZamanMetni(seciliIhbar.created_at, Date.now(), tur)}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={ihbarSwipe.dismiss}
                        aria-label="Kapat"
                        className="rounded-full bg-gumus p-1.5 text-lacivert backdrop-blur-sm dark:border dark:border-white/15 dark:bg-black/55 dark:text-white dark:hover:bg-black/75"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  </div>
                  <div className="mt-1.5">
                    <span className="inline-flex max-w-full items-center gap-1 rounded-md border border-[#e5e0d8] bg-[#f4f1ec] px-2 py-0.5 text-[12px] font-medium text-[#475569] dark:border-white/10 dark:bg-white/[0.06] dark:text-white/90">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-vurgu" />
                      <span className="min-w-0 break-words [overflow-wrap:anywhere]">{seciliIhbar.sokak_adi}</span>
                    </span>
                  </div>
                  {gorselBekliyor && (
                    <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-lg border border-amber-200/80 bg-amber-50/80 px-2.5 py-1 text-[11px] font-medium text-amber-800">
                      <ImageIcon size={12} className="shrink-0" /> Fotoğraf yükleniyor...
                    </p>
                  )}
                </div>
              </div>

              {seciliIhbar.aciklama && (() => {
                const ham = temizSeciliMetin;
                const satirIdx = ham.indexOf("\n");
                const ilkSatir = satirIdx !== -1 ? ham.slice(0, satirIdx).trim() : "";
                const baslikVar = satirIdx !== -1 && ilkSatir.length > 0 && ilkSatir.length <= 70 && !gordumBilgisiMi(hamSecili);
                const kalanAciklama = baslikVar ? ham.slice(satirIdx + 1).trim() : ham;
                if (!baslikVar && !kalanAciklama) return null;
                return (
                  <div className="mt-2.5 w-full">
                    {baslikVar && (
                      <p className="min-w-0 w-full break-words [overflow-wrap:anywhere] text-[15px] font-bold leading-snug text-[#1B4332] dark:text-[#FAF8F5]">
                        {ilkSatir}
                      </p>
                    )}
                    {kalanAciklama && (
                      <p
                        onTouchStart={(e) => e.stopPropagation()}
                        onTouchMove={(e) => e.stopPropagation()}
                        onTouchEnd={(e) => e.stopPropagation()}
                        onPointerDown={(e) => e.stopPropagation()}
                        onPointerMove={(e) => e.stopPropagation()}
                        onPointerUp={(e) => e.stopPropagation()}
                        className={`${baslikVar ? "mt-1 " : ""}max-h-24 min-w-0 w-full overflow-y-auto overscroll-contain whitespace-pre-line break-words [overflow-wrap:anywhere] pr-3 [scrollbar-gutter:stable] text-sm font-normal leading-relaxed text-slate-600 dark:text-stone-300`}
                      >
                        {kalanAciklama}
                      </p>
                    )}
                  </div>
                );
              })()}
              {seciliIhbar.gonderen_ad?.trim() && (
                <p className="mt-1.5 flex min-w-0 flex-wrap items-center gap-1 text-[13px] font-medium leading-snug text-slate-500">
                  <span className="min-w-0 break-words">Gönderen: {seciliIhbar.gonderen_ad.trim()}</span>
                  {seciliIhbar.is_admin === true && <ResmiOnayRozeti />}
                </p>
              )}

              {esnafGorulduNotlari.length > 0 && (
                <div className="mt-3 space-y-1.5 border-t border-[#EAE5DC] pt-3 dark:border-white/10">
                  {esnafGorulduNotlari.map((eb) => {
                    const saat = new Date(eb.olusturma_tarihi).toLocaleTimeString("tr-TR", {
                      hour: "2-digit",
                      minute: "2-digit",
                    });
                    const konumVar =
                      typeof eb.isletme_lat === "number" &&
                      typeof eb.isletme_lng === "number" &&
                      Number.isFinite(eb.isletme_lat) &&
                      Number.isFinite(eb.isletme_lng);
                    return (
                      <div
                        key={eb.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 py-2 text-[11px] font-semibold text-emerald-900 dark:border-emerald-800/50 dark:bg-emerald-950/40 dark:text-emerald-200"
                      >
                        <span className="min-w-0">
                          {eb.isletme_adi} — Dükkan önünde gördü ({saat})
                        </span>
                        <div className="flex shrink-0 items-center gap-1.5">
                          {eb.isletme_telefon && (
                            <a
                              href={`tel:${eb.isletme_telefon.replace(/\s+/g, "")}`}
                              className="rounded-full border border-emerald-300 bg-white px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:border-emerald-700/60 dark:bg-emerald-900/40 dark:text-emerald-200"
                            >
                              Ara
                            </a>
                          )}
                          {konumVar && (
                            <a
                              href={yolTarifi(eb.isletme_lat!, eb.isletme_lng!)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rounded-full border border-emerald-300 bg-white px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:border-emerald-700/60 dark:bg-emerald-900/40 dark:text-emerald-200"
                            >
                              Konum
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {gorulduNotlari.length > 0 && (
                <div className="mt-3 border-t border-[#EAE5DC] pt-3">
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-amber-800">
                    Görüldü / Bilgi Notları ({gorulduNotlari.length})
                  </p>
                  <div className="space-y-2">
                    {gorulduNotlari.map((not) => (
                      <div
                        key={not.id}
                        className="rounded-xl border border-amber-200/80 bg-amber-50/70 px-3 py-2 text-xs text-slate-700"
                      >
                        <div className="mb-0.5 flex items-center justify-between gap-2">
                          <span className="inline-flex min-w-0 items-center gap-1 font-semibold text-[#1B4332]">
                            <span className="truncate">{not.gonderen}</span>
                            {not.is_admin === true && <ResmiOnayRozeti />}
                          </span>
                          <span className="shrink-0 text-[10px] font-medium text-slate-500">
                            {zamanOnce(not.created_at, Date.now())}
                          </span>
                        </div>
                        <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere] leading-relaxed">
                          {not.metin}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {(() => {
                const araVar = Boolean(
                  seciliIhbar.paylasilan_iletisim &&
                    seciliIhbar.tur !== "kaza" &&
                    seciliIhbar.tur !== "trafik"
                );
                const geriDonMi = karttanGeldiId === seciliIhbar.id;
                return (
                  <div className="mt-4 flex w-full flex-col gap-2">
                    {(waUrl || araVar) && (
                      <div className="grid w-full grid-cols-2 gap-2">
                        {waUrl && (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            draggable={false}
                            onContextMenu={(e) => e.preventDefault()}
                            className={`${
                              araVar ? "" : "col-span-2 "
                            }btn-bevel-light flex h-[38px] w-full min-w-0 select-none [-webkit-touch-callout:none] items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-emerald-200 bg-emerald-50 px-3 text-[13px] font-bold leading-none text-emerald-800 hover:bg-emerald-100 sm:text-sm dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200 dark:hover:bg-emerald-900/50`}
                          >
                            <MessageCircle size={15} className="shrink-0" />
                            <span>{araVar ? "WhatsApp" : "WhatsApp'tan Yaz"}</span>
                          </a>
                        )}
                        {araVar && (
                          <a
                            href={`tel:${seciliIhbar.paylasilan_iletisim}`}
                            draggable={false}
                            onContextMenu={(e) => e.preventDefault()}
                            className={`${
                              waUrl ? "" : "col-span-2 "
                            }btn-bevel-light flex h-[38px] w-full min-w-0 select-none [-webkit-touch-callout:none] items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-orange-300 bg-orange-100 px-2 text-[13px] font-bold leading-none text-orange-800 hover:bg-orange-200/80 sm:text-sm dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300 dark:hover:bg-amber-500/25`}
                          >
                            <Phone size={14} className="shrink-0" /> Ara
                          </a>
                        )}
                      </div>
                    )}
                    <div className="grid w-full grid-cols-2 gap-2">
                      {onIlanaGit && (
                        <button
                          type="button"
                          onClick={() => {
                            if (sayfaGecisKapaniyor) return;
                            const hedef = seciliIhbar;
                            const kaynak = geriDonMi ? karttanGeldiKaynak : null;
                            setSayfaGecisKapaniyor(true);
                            if (sayfaGecisTimerRef.current) clearTimeout(sayfaGecisTimerRef.current);
                            sayfaGecisTimerRef.current = setTimeout(() => {
                              sayfaGecisTimerRef.current = null;
                              setSayfaGecisKapaniyor(false);
                              ihbarKapat();
                              onIlanaGit(hedef, kaynak);
                            }, 400);
                          }}
                          className="btn-bevel-light flex h-[38px] w-full min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-[#d5d0c8] bg-white px-2 text-[13px] font-bold leading-none text-stone-700 hover:bg-stone-50 sm:text-sm dark:border-white/12 dark:bg-white/8 dark:text-stone-200 dark:hover:bg-white/12"
                        >
                          {geriDonMi ? (
                            <>
                              <ArrowLeft size={14} className="shrink-0" /> Geri Dön
                            </>
                          ) : (
                            <>
                              <Eye size={14} className="shrink-0" /> Detayı Gör
                            </>
                          )}
                        </button>
                      )}
                      <a
                        href={yolTarifi(seciliIhbar.enlem!, seciliIhbar.boylam!)}
                        target="_blank"
                        rel="noopener noreferrer"
                        draggable={false}
                        onContextMenu={(e) => e.preventDefault()}
                        className={`${
                          onIlanaGit ? "" : "col-span-2 "
                        }btn-bevel-light flex h-[38px] w-full min-w-0 select-none [-webkit-touch-callout:none] items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-[#d5d0c8] bg-white px-2 text-[13px] font-bold leading-none text-stone-700 hover:bg-stone-50 sm:text-sm dark:border-white/12 dark:bg-white/8 dark:text-stone-200 dark:hover:bg-white/12`}
                      >
                        <Navigation size={14} className="shrink-0" /> Yol Tarifi
                      </a>
                    </div>
                  </div>
                );
              })()}
              {onDuzeltmeBildir &&
                !seciliIhbar.cozuldu &&
                (tur === "kaza" || tur === "trafik" || tur === "etkinlik") &&
                !dogrudanIletisimVarMi({
                  telefon: seciliIhbar.paylasilan_iletisim && tur !== "kaza" && tur !== "trafik" ? seciliIhbar.paylasilan_iletisim : null,
                  whatsapp: waUrl,
                  instagram: seciliIhbar.instagram_kullanici,
                  ilanUrl: seciliIlanUrl,
                }) && (
                <div className="mt-2.5 flex justify-center">
                  <button
                    type="button"
                    onClick={() => {
                      const hedef = seciliIhbar;
                      ihbarKapat();
                      onDuzeltmeBildir(hedef);
                    }}
                    className="text-[11px] font-medium text-slate-500 underline underline-offset-2 transition hover:text-slate-700"
                  >
                    Hata / Düzeltme Bildir
                  </button>
                </div>
              )}
            </div>
          </div>,
          document.body
        );
      })()}
      <LightboxModal
        url={buyukGorsel?.url ?? null}
        urls={buyukGorsel?.urls}
        alt={buyukGorsel?.alt}
        onKapat={() => setBuyukGorsel(null)}
      />

      {/* Boş Noktaya Tek Tıkla Hızlı İlan Başlatma Kartı */}
      {renderNokta && typeof document !== "undefined" && createPortal(
        <div className="pointer-events-none fixed inset-x-0 bottom-[calc(72px+env(safe-area-inset-bottom))] z-30 flex justify-center px-3 sm:bottom-4">
          <div
            className={`w-full max-w-md rounded-2xl border border-[#EAE5DC] bg-[#FAF8F5]/95 p-3 shadow-2xl backdrop-blur-md transition-all duration-[240ms] ease-out dark:border-white/10 dark:bg-[#141f19] ${
              noktaGorunur
                ? "pointer-events-auto translate-y-0 opacity-100"
                : "pointer-events-none translate-y-4 opacity-0"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2.5 flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:text-white/60">
                  Seçilen Konumda Bildirim Yap
                </p>
                <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-[#1B4332] dark:text-white/90">
                  <MapPin size={13} className="shrink-0 text-[#EA580C]" />
                  <span className="truncate">
                    {renderNokta.yukleniyor
                      ? "Adres alınıyor..."
                      : renderNokta.adres || "Adres bulunamadı (elle yazabilirsiniz)"}
                  </span>
                </p>
              </div>
              <button
                type="button"
                aria-label="Kapat"
                onClick={() => {
                  adresIstekRef.current += 1;
                  setSecilenNokta(null);
                }}
                className="shrink-0 rounded-full bg-gumus p-1.5 text-lacivert dark:bg-white/10 dark:text-white/90 dark:hover:bg-white/15"
              >
                <X size={15} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {([
                { tur: "kayip_hayvan", etiket: "Kayıp Hayvan", renk: "bg-[#DC2626] hover:bg-[#b91c1c]" },
                { tur: "bulunan_hayvan", etiket: "Bulunan Hayvan", renk: "bg-[#10B981] hover:bg-[#059669]" },
                { tur: "kayip_esya", etiket: "Kayıp Eşya", renk: "bg-[#7C3AED] hover:bg-[#6d28d9]" },
                { tur: "bulunan_esya", etiket: "Bulunan Eşya", renk: "bg-[#2563EB] hover:bg-[#1d4ed8]" },
              ] as const).map((b) => (
                <button
                  key={b.tur}
                  type="button"
                  onClick={() =>
                    onHizliIlanBaslat?.({
                      tur: b.tur,
                      enlem: renderNokta.enlem,
                      boylam: renderNokta.boylam,
                      sokakAdi: renderNokta.adres,
                    })
                  }
                  className={`flex h-9 items-center justify-center rounded-full px-3 text-xs font-semibold text-white shadow-sm transition active:scale-95 ${b.renk}`}
                >
                  {b.etiket}
                </button>
              ))}
            </div>
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              {([
                { tur: "sahiplendirme", etiket: "Sahiplendirme", renk: "bg-[#DB2777] hover:bg-[#be185d]" },
                { tur: "etkinlik", etiket: "Etkinlik", renk: "bg-[#0D9488] hover:bg-[#0f766e]" },
                { tur: "trafik", etiket: "Trafik / Yol", renk: "bg-[#D97706] hover:bg-[#b45309]" },
                { tur: "kaza", etiket: "Kaza", renk: "bg-[#E11D48] hover:bg-[#be123c]" },
                { tur: "satilik_araniyor", etiket: "Satılık / Kiralık / Aranıyor", renk: "bg-[#92400E] hover:bg-[#78350F]" },
                { tur: "genel", etiket: "Genel / Diğer", renk: "bg-[#475569] hover:bg-[#334155]" },
              ] as const).map((b) => (
                <button
                  key={b.tur}
                  type="button"
                  onClick={() =>
                    onHizliIlanBaslat?.({
                      tur: b.tur,
                      enlem: renderNokta.enlem,
                      boylam: renderNokta.boylam,
                      sokakAdi: renderNokta.adres,
                    })
                  }
                  className={`flex h-8 items-center justify-center whitespace-nowrap rounded-full font-semibold text-white shadow-sm transition active:scale-95 ${
                    b.tur === "satilik_araniyor" ? "px-1.5 text-[10px] sm:text-[11px]" : "px-2 text-[11px]"
                  } ${b.renk}`}
                >
                  {b.etiket}
                </button>
              ))}
            </div>
          </div>
        </div>,
        document.body
      )}
      <HaritaHikayeGonderModal
        aktifMahalle={aktifMahalle}
        konum={hikayeGonderKonum}
        onKapat={() => setHikayeGonderKonum(null)}
        onBasarili={() => setHikayeKonumModu(false)}
      />
      <HaritaHikayeViewerModal
        hikayeler={seciliHikayeGrubu}
        onKapat={() => setSeciliHikayeGrubu(null)}
      />
      {seciliEsnafIsletme && (
        <EsnafIsletmeDetayModal
          isletme={seciliEsnafIsletme}
          kategori={esnafSisVeri.kategoriler.find((k) => k.id === seciliEsnafIsletme.kategori_id) ?? null}
          bolge={esnafSisVeri.bolgeler.find((b) => b.id === seciliEsnafIsletme.bolge_id) ?? null}
          onKapat={() => setSeciliEsnafIsletme(null)}
        />
      )}
      <DuzeltmeOneriModal
        pinAd={duzeltmePinAd}
        aktifMahalle={aktifMahalle}
        onKapat={() => {
          setDuzeltmePinAd(null);
          setSecili(null);
          setSeciliOnemli(null);
        }}
      />
    </div>
  );
}
