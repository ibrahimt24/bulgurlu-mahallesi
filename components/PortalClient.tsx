"use client";

import { useEffect, useRef, useState } from "react";
import {
  Phone, MapPin, Camera, MessageCircle, Landmark, Navigation, Pill, ShoppingBasket,
  Zap, PawPrint, Megaphone, TriangleAlert, Plus, X, ChevronRight,
  Package, CheckCircle2, Eye, Send, Sparkles, Tag, ExternalLink, ZoomIn, RefreshCw, Pin,
  type LucideIcon,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useSwipeToDismiss } from "@/lib/useSwipeToDismiss";
import { zamanOnce } from "@/lib/tarihYardimci";
import {
  cozulenDurumEtiketi,
  gordumBilgisiMi,
  kayipBulunanMi,
} from "@/lib/ihbarYardimci";
import DragHandle from "@/components/DragHandle";
import {
  bugunIstanbul, ESNAF_ETIKET, KATEGORI_ETIKET,
  esnafSponsorAktifMi, haritaAra, waLink,
  type BuyukGorsel, type Duyuru, type DuyuruKategori, type Esnaf, type EsnafKategori,
  type GordumHedef, type HaritaNoktasi, type IhbarTuru, type ImportantPlace, type KayipBulunanTuru, type MahalleHikayesi, type NeighborhoodNews, type NobetciEczane,
  type OnayliIhbar, type Sponsor,
} from "@/lib/types";
import SponsorHeroVitrin from "@/components/SponsorHeroVitrin";
import MahalleHikayeleriBar from "@/components/MahalleHikayeleriBar";
import MahalleHaberleriHero from "@/components/MahalleHaberleriHero";
import HikayeViewerModal from "@/components/HikayeViewerModal";
import HikayeEkleModal from "@/components/HikayeEkleModal";
import HaritaBolumu from "@/components/map/HaritaBolumu";
import GeriBildirimKart from "@/components/GeriBildirimKart";
import PushStatusBar from "@/components/PushStatusBar";
import BottomNav, { type PortalSekme } from "@/components/BottomNav";
import IhbarForm from "@/components/IhbarForm";
import EsnafDetayModal from "@/components/EsnafDetayModal";
import LightboxModal from "@/components/LightboxModal";
import UzunMetin from "@/components/portal/UzunMetin";
import GordumForm from "@/components/portal/GordumForm";
import BildirimIlanKarti from "@/components/portal/BildirimIlanKarti";
import AcilDuyuruCarousel from "@/components/portal/AcilDuyuruCarousel";

const KART = "rounded-3xl border border-[#EAE5DC] bg-white p-3.5 shadow-[0_4px_20px_rgba(27,67,50,0.06)]";
const PILL = "inline-flex items-center justify-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold transition-transform duration-200 active:scale-95";
const FILTRE_SATIR = "-mx-4 mb-3 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

const KAT_STIL: Record<DuyuruKategori, { Ikon: LucideIcon; renk: string; serit: string; rozet: string }> = {
  acil_kesinti: { Ikon: Zap, renk: "text-red-700", serit: "border-l-acil", rozet: "border border-red-200 bg-red-100 text-red-700" },
  kayip_ilan: { Ikon: PawPrint, renk: "text-red-700", serit: "border-l-acil", rozet: "border border-red-200 bg-red-100 text-red-700" },
  yol_ulasim: { Ikon: Megaphone, renk: "text-emerald-700", serit: "border-l-emerald-500", rozet: "border border-emerald-200 bg-emerald-100 text-emerald-700" },
  belediye_muhtarlik: { Ikon: Landmark, renk: "text-emerald-700", serit: "border-l-emerald-500", rozet: "border border-emerald-200 bg-emerald-100 text-emerald-700" },
};

function Baslik({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-2.5 mt-5 text-xs font-semibold uppercase tracking-[0.08em] text-[#1e3d32] sm:text-[13px] dark:text-emerald-300">{children}</h2>;
}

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

function gordumModalBasligi(tur?: KayipBulunanTuru): string {
  if (tur === "bulunan_esya") return "Bana Ait / Haber Ver";
  if (tur === "bulunan_hayvan") return "Benim / Sahibi Benim";
  return "Görüldü / Bilgi Ver";
}

export default function PortalClient({
  duyurular,
  eczaneler,
  esnaf,
  sponsorlar,
  noktalar,
  onemliNoktalar = [],
  ihbarlar,
  hikayeler,
  haberler,
  simdiMs,
  bugun,
}: {
  duyurular: Duyuru[];
  eczaneler: NobetciEczane[];
  esnaf: Esnaf[];
  sponsorlar: Sponsor[];
  noktalar: HaritaNoktasi[];
  onemliNoktalar?: ImportantPlace[];
  ihbarlar: OnayliIhbar[];
  hikayeler: MahalleHikayesi[];
  haberler: NeighborhoodNews[];
  simdiMs: number;
  bugun: string;
}) {
  const [guncelMs, setGuncelMs] = useState(simdiMs);
  const [canliDuyurular, setCanliDuyurular] = useState<Duyuru[]>(duyurular);

  useEffect(() => {
    setCanliDuyurular(duyurular);
  }, [duyurular]);

  useEffect(() => {
    let iptal = false;
    const simdiIso = new Date().toISOString();
    createClient()
      .from("duyurular")
      .select("*")
      .eq("aktif_mi", true)
      .or(`bitis_zamani.is.null,bitis_zamani.gt.${simdiIso}`)
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (iptal || error || !data) return;
        setCanliDuyurular(data as Duyuru[]);
      });
    return () => {
      iptal = true;
    };
  }, []);

  useEffect(() => {
    const aralik = setInterval(() => setGuncelMs(Date.now()), 60_000);
    return () => clearInterval(aralik);
  }, []);

  useEffect(() => {
    const supabase = createClient();
    const cihazId = getCihazId();
    const channel = supabase.channel("bulgurlu-online", {
      config: { presence: { key: cihazId } },
    });

    channel.subscribe(async (status) => {
      if (status === "SUBSCRIBED") {
        await channel.track({ online_at: new Date().toISOString() });
      }
    });

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);
  const [sekme, setSekme] = useState<PortalSekme>("ana");
  const [seciliAcilDuyuru, setSeciliAcilDuyuru] = useState<Duyuru | null>(null);
  const duyurularBolumRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDuyurularaGit = () => {
      setSekme("duyurular");
      setTimeout(() => {
        duyurularBolumRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 80);
    };
    window.addEventListener("bulgurlu:duyurulara-git", onDuyurularaGit);
    return () => window.removeEventListener("bulgurlu:duyurulara-git", onDuyurularaGit);
  }, []);

  useEffect(() => {
    if (sekme !== "duyurular") return;
    try {
      localStorage.setItem("bulgurlu_last_seen_notification_at", new Date().toISOString());
    } catch {
      // Yoksay
    }
    window.dispatchEvent(new CustomEvent("bulgurlu:duyurular-goruldu"));
  }, [sekme]);
  const [akisFiltre, setAkisFiltre] = useState<"tumu" | "kayip_hayvan" | "bulunan_esya" | "sorun" | "cozulenler">("tumu");
  const [acikAkisKartlar, setAcikAkisKartlar] = useState<Record<string, boolean>>({});
  const [kayipFiltre, setKayipFiltre] = useState<"tumu" | "hayvan" | "esya">("tumu");
  const [esnafFiltre, setEsnafFiltre] = useState<EsnafKategori | "tumu">("tumu");
  const [duyuruFiltre, setDuyuruFiltre] = useState<DuyuruKategori | "tumu">("tumu");
  const [okunanDuyurular, setOkunanDuyurular] = useState<string[]>([]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const ham = localStorage.getItem("bulgurlu_read_announcements");
      if (ham) {
        const parsed = JSON.parse(ham);
        if (Array.isArray(parsed)) {
          setOkunanDuyurular(parsed.filter((x): x is string => typeof x === "string"));
        }
      }
    } catch {
      // Yoksay
    }
  }, []);

  const duyuruOkunduIsaretle = (id: string) => {
    setOkunanDuyurular((prev) => {
      if (prev.includes(id)) return prev;
      const guncel = [...prev, id];
      try {
        localStorage.setItem("bulgurlu_read_announcements", JSON.stringify(guncel));
      } catch {
        // Yoksay
      }
      return guncel;
    });
  };
  const [eczaneIdx, setEczaneIdx] = useState(0);
  const [canliEczaneler, setCanliEczaneler] = useState<NobetciEczane[]>(eczaneler);

  useEffect(() => {
    setCanliEczaneler(eczaneler);
    setEczaneIdx(0);
  }, [eczaneler]);

  useEffect(() => {
    let iptal = false;
    const guncelBugun = bugunIstanbul();
    const dun = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(
      new Date(Date.now() - 24 * 60 * 60 * 1000)
    );
    createClient()
      .from("nobetci_eczaneler")
      .select("*")
      .in("nobet_tarihi", Array.from(new Set([bugun, guncelBugun, dun])))
      .order("mahalle")
      .then(({ data, error }) => {
        if (iptal || error || !data) return;
        if (data.length > 0) {
          setCanliEczaneler(data as NobetciEczane[]);
          setEczaneIdx((idx) => (idx >= data.length ? 0 : idx));
        }
      });
    return () => {
      iptal = true;
    };
  }, [bugun]);
  const [modalMod, setModalMod] = useState<null | "genel" | "kayip">(null);
  const [buyukGorsel, setBuyukGorsel] = useState<BuyukGorsel | null>(null);
  const [kirikGorseller, setKirikGorseller] = useState<Record<string, boolean>>({});
  const [gordumHedef, setGordumHedef] = useState<GordumHedef | null>(null);
  const [seciliEsnaf, setSeciliEsnaf] = useState<Esnaf | null>(null);

  const acilModalSwipe = useSwipeToDismiss(() => setSeciliAcilDuyuru(null), Boolean(seciliAcilDuyuru));
  const formModalSwipe = useSwipeToDismiss(() => setModalMod(null), Boolean(modalMod));
  const gordumModalSwipe = useSwipeToDismiss(() => setGordumHedef(null), Boolean(gordumHedef));
  const [odakIlanId, setOdakIlanId] = useState<string | null>(null);
  const [odakEczaneId, setOdakEczaneId] = useState<string | null>(null);
  const [haritaHeaderH, setHaritaHeaderH] = useState(86);

  useEffect(() => {
    if (sekme !== "harita") return;
    window.scrollTo(0, 0);
    const headerEl = document.querySelector("header");
    const olc = () => {
      const h = headerEl?.getBoundingClientRect().height;
      if (h && h > 0) setHaritaHeaderH(Math.ceil(h));
    };
    olc();
    const ro = headerEl ? new ResizeObserver(olc) : null;
    if (headerEl && ro) ro.observe(headerEl);
    window.addEventListener("resize", olc);
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", olc);
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, [sekme]);
  const [haritaPinSayisi, setHaritaPinSayisi] = useState<number | null>(null);
  const [canliOnemliNoktalar, setCanliOnemliNoktalar] = useState<ImportantPlace[]>(onemliNoktalar);
  const [canliIhbarlar, setCanliIhbarlar] = useState<OnayliIhbar[]>(ihbarlar);
  const [haritaYenileniyor, setHaritaYenileniyor] = useState(false);
  const [haritaYenileSayac, setHaritaYenileSayac] = useState(0);
  const [aktifHikayeIdx, setAktifHikayeIdx] = useState<number | null>(null);
  const [hikayeEkleAcik, setHikayeEkleAcik] = useState(false);

  useEffect(() => {
    setCanliOnemliNoktalar(onemliNoktalar);
  }, [onemliNoktalar]);

  useEffect(() => {
    setCanliIhbarlar(ihbarlar);
  }, [ihbarlar]);

  const haritayiYenile = async () => {
    if (haritaYenileniyor) return;
    setHaritaYenileniyor(true);
    try {
      const supabase = createClient();
      const guncelBugun = bugunIstanbul();
      const dun = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(
        new Date(Date.now() - 24 * 60 * 60 * 1000)
      );
      const [noktaRes, ihbarRes, eczaneRes] = await Promise.all([
        supabase.from("important_places").select("*").eq("is_active", true).order("name"),
        supabase.from("onayli_ihbarlar").select("*").order("created_at", { ascending: false }).limit(30),
        supabase
          .from("nobetci_eczaneler")
          .select("*")
          .in("nobet_tarihi", Array.from(new Set([bugun, guncelBugun, dun])))
          .order("mahalle"),
      ]);
      if (noktaRes.data) setCanliOnemliNoktalar(noktaRes.data as ImportantPlace[]);
      if (ihbarRes.data) setCanliIhbarlar(ihbarRes.data as OnayliIhbar[]);
      if (eczaneRes.data && eczaneRes.data.length > 0) {
        setCanliEczaneler(eczaneRes.data as NobetciEczane[]);
      }
      setHaritaYenileSayac((s) => s + 1);
    } catch {
      // ağ hatasında mevcut pinleri koru
    } finally {
      setHaritaYenileniyor(false);
    }
  };

  const konumuGor = (ihbarId: string) => {
    setOdakIlanId(ihbarId);
    setSekme("harita");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  useEffect(() => {
    if (!buyukGorsel) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setBuyukGorsel(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [buyukGorsel]);

  const acilDuyurular = canliDuyurular.filter(
    (d) =>
      d.aktif_mi !== false &&
      d.kategori === "acil_kesinti" &&
      (!d.bitis_zamani || new Date(d.bitis_zamani).getTime() > guncelMs)
  );
  const aktifEczane = canliEczaneler[eczaneIdx] ?? canliEczaneler[0];
  const muhtarlik = noktalar.find((n) => n.kategori === "muhtarlik");
  const pazar =
    noktalar.find((n) => n.kategori === "market_pazar" && /pazar/i.test(n.ad)) ??
    noktalar.find((n) => n.kategori === "market_pazar");

  // "[GÖRÜLDÜ / BİLGİ]" bildirimlerini ana akışta ayrı kart olarak gösterme; ilgili ana ilanın altında son görülme notu olarak eşle
  const gordumNotuHaritasi = new Map<string, string>();
  for (const i of ihbarlar) {
    const metin = i.aciklama?.trim() ?? "";
    if (!gordumBilgisiMi(metin)) continue;
    const temizNot = metin
      .replace(/^\[GÖRÜLDÜ \/ BİLGİ\]\s*/i, "")
      .replace(/\s*\(İlan:[\s\S]*\)$/, "")
      .trim();
    if (!temizNot) continue;
    const anahtar = `${i.tur ?? "genel"}|${i.sokak_adi.trim().toLocaleLowerCase("tr-TR")}`;
    if (!gordumNotuHaritasi.has(anahtar)) {
      gordumNotuHaritasi.set(anahtar, temizNot);
    }
  }

  // Mahalle Akışı: duyurular + onaylı ihbarlar (Görüldü bildirimleri hariç)
  const akis = [
    ...canliDuyurular.map((d) => ({
      key: `d-${d.id}`,
      kaynak: "duyuru" as const,
      duyuruKat: d.kategori,
      isPinned: Boolean(d.is_pinned),
      ihbarTur: undefined as IhbarTuru | undefined,
      baslik: d.baslik,
      aciklama: d.aciklama,
      gorsel: d.gorsel_url,
      zaman: d.created_at,
      link: d.instagram_url,
      yer: d.etkilenen_sokaklar,
    })),
    ...ihbarlar
      .filter((i) => !gordumBilgisiMi(i.aciklama))
      .map((i) => ({
        key: `i-${i.id}`,
        kaynak: "ihbar" as const,
        duyuruKat: undefined as DuyuruKategori | undefined,
        isPinned: false,
        ihbarTur: (i.tur ?? "genel") as IhbarTuru,
        baslik: i.sokak_adi,
        aciklama: i.aciklama,
        gorsel: i.gorsel_url,
        zaman: i.created_at,
        link: null as string | null,
        yer: null as string | null,
        cozuldu: Boolean(i.cozuldu),
        ihbarId: i.id,
        enlem: i.enlem ?? null,
        boylam: i.boylam ?? null,
        telefon: i.paylasilan_iletisim ?? null,
        sonGorulme:
          gordumNotuHaritasi.get(
            `${i.tur ?? "genel"}|${i.sokak_adi.trim().toLocaleLowerCase("tr-TR")}`
          ) ?? null,
      })),
  ].sort((a, b) => {
    const aCoz = "cozuldu" in a && Boolean(a.cozuldu) ? 1 : 0;
    const bCoz = "cozuldu" in b && Boolean(b.cozuldu) ? 1 : 0;
    if (aCoz !== bCoz) return aCoz - bCoz;
    const aPin = a.isPinned ? 1 : 0;
    const bPin = b.isPinned ? 1 : 0;
    if (aPin !== bPin) return bPin - aPin;
    return +new Date(b.zaman) - +new Date(a.zaman);
  });

  const gorunenAkis = akis.filter((o) => {
    if (o.isPinned && akisFiltre !== "tumu") return false;
    const cozuldu = "cozuldu" in o && Boolean(o.cozuldu);
    if (akisFiltre === "cozulenler") return cozuldu;
    if (akisFiltre === "kayip_hayvan") return o.ihbarTur === "kayip_hayvan" || o.ihbarTur === "bulunan_hayvan";
    if (akisFiltre === "bulunan_esya") return o.ihbarTur === "bulunan_esya" || o.ihbarTur === "kayip_esya";
    if (akisFiltre === "sorun") return o.kaynak === "duyuru" || !kayipBulunanMi(o.ihbarTur);
    return true;
  });

  // Kayıp & Bulunan sekmesi: onaylı kayıp/bulunan ihbarları + kayip_ilan duyuruları
  const kayipListesi = [
    ...ihbarlar
      .filter((i) => kayipBulunanMi(i.tur) && !gordumBilgisiMi(i.aciklama))
      .map((i) => ({
        key: `kb-${i.id}`,
        ihbarId: i.id as string | null,
        tur: i.tur as KayipBulunanTuru,
        konum: i.sokak_adi,
        aciklama: i.aciklama,
        gorsel: i.gorsel_url,
        zaman: i.created_at,
        link: null as string | null,
        telefon: i.paylasilan_iletisim ?? null,
        cozuldu: Boolean(i.cozuldu),
        enlem: i.enlem ?? null,
        boylam: i.boylam ?? null,
        sonGorulme: gordumNotuHaritasi.get(i.sokak_adi.trim().toLowerCase()) ?? null,
      })),
    ...duyurular
      .filter((d) => d.kategori === "kayip_ilan")
      .map((d) => ({
        key: `kd-${d.id}`,
        ihbarId: null as string | null,
        tur: "kayip_hayvan" as KayipBulunanTuru,
        konum: d.etkilenen_sokaklar || d.baslik,
        aciklama: d.etkilenen_sokaklar ? `${d.baslik} — ${d.aciklama}` : d.aciklama,
        gorsel: d.gorsel_url,
        zaman: d.created_at,
        link: d.instagram_url,
        telefon: null as string | null,
        cozuldu: false,
        enlem: null as number | null,
        boylam: null as number | null,
        sonGorulme: null as string | null,
      })),
  ]
    .sort((a, b) => +new Date(b.zaman) - +new Date(a.zaman))
    .filter((item) => {
      if (kayipFiltre === "hayvan") return item.tur === "kayip_hayvan" || item.tur === "bulunan_hayvan";
      if (kayipFiltre === "esya") return item.tur === "kayip_esya" || item.tur === "bulunan_esya";
      return true;
    });

  const gorunenEsnaf = esnafFiltre === "tumu" ? esnaf : esnaf.filter((x) => x.kategori === esnafFiltre);
  const sponsorluEsnaf = gorunenEsnaf.filter((x) => esnafSponsorAktifMi(x, bugun));
  const standartEsnaf = gorunenEsnaf.filter((x) => !esnafSponsorAktifMi(x, bugun));
  const gorunenDuyuru = (duyuruFiltre === "tumu" ? canliDuyurular : canliDuyurular.filter((x) => x.kategori === duyuruFiltre))
    .slice()
    .sort((a, b) => {
      const pA = a.is_pinned ? 1 : 0;
      const pB = b.is_pinned ? 1 : 0;
      if (pA !== pB) return pB - pA;
      return +new Date(b.created_at) - +new Date(a.created_at);
    });

  const sponsorIncele = (s: Sponsor) => {
    createClient()
      .rpc("increment_sponsor_click", { sponsor_id: s.id })
      .then(
        () => {},
        () => {}
      );
    const normTel = (v: string | null | undefined) => (v ?? "").replace(/\D/g, "");
    const sTel = normTel(s.whatsapp_no);
    const eslesen = esnaf.find(
      (x) =>
        x.isletme_adi.trim().toLocaleLowerCase("tr-TR") === s.firma_adi.trim().toLocaleLowerCase("tr-TR") ||
        (sTel.length >= 10 && normTel(x.whatsapp_no) === sTel)
    );
    setSeciliEsnaf(
      eslesen ?? {
        id: s.id,
        isletme_adi: s.firma_adi,
        kategori: "diger",
        telefon: s.whatsapp_no,
        whatsapp_no: s.whatsapp_no,
        adres: null,
        aciklama: null,
        sira_no: s.sira_no,
        aktif_mi: s.aktif_mi,
        sponsorlu: true,
        sponsor_bitis: s.bitis_tarihi,
        siparis_url: s.instagram_url,
        kampanya_metni: s.kisa_etiket,
        gorsel_url: s.gorsel_url,
        created_at: s.created_at,
      }
    );
  };

  return (
    <>
      <main
        style={sekme === "harita" ? { height: `calc(100dvh - ${haritaHeaderH}px)` } : undefined}
        className={
          sekme === "harita"
            ? "flex flex-col overflow-hidden px-3 pb-[calc(104px+env(safe-area-inset-bottom))]"
            : "px-4 pb-28"
        }
      >
        <div
          key={sekme}
          className={
            sekme === "harita"
              ? "animate-map-fade-in flex min-h-0 flex-1 flex-col overflow-hidden"
              : "animate-page-fade-in"
          }
        >
        {/* ==================== 1. ANA SAYFA ==================== */}
        {sekme === "ana" && (
          <>
            {/* MAHALLE HİKAYELERİ (24 Saatlik Günün Paylaşımları) */}
            <MahalleHikayeleriBar
              hikayeler={hikayeler}
              onHikayeAc={(idx) => setAktifHikayeIdx(idx)}
              onEkleAc={() => setHikayeEkleAcik(true)}
            />

            <AcilDuyuruCarousel
              acilDuyurular={acilDuyurular}
              okunanDuyurular={okunanDuyurular}
              duraklatModalAcik={Boolean(seciliAcilDuyuru)}
              aktifSekmeAna={sekme === "ana"}
              onDuyuruAc={(d) => {
                duyuruOkunduIsaretle(d.id);
                setSeciliAcilDuyuru(d);
              }}
            />

            {/* MAHALLE HABERLERİ / ÖNE ÇIKANLAR HERO VİTRİN */}
            <MahalleHaberleriHero haberler={haberler} />

            {/* SPONSOR HERO VİTRİN */}
            <SponsorHeroVitrin sponsorlar={sponsorlar} onIncele={sponsorIncele} />

            {/* MAHALLE AKIŞI (duyurular + onaylı ihbarlar) */}
            <Baslik>Mahalle Akışı</Baslik>
            <div className="mb-3 flex w-full items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {(
                [
                  ["tumu", "Tümü"],
                  ["kayip_hayvan", "Kayıp / Bulunan Hayvan"],
                  ["bulunan_esya", "Kayıp / Bulunan Eşya"],
                  ["sorun", "Mahalle Sorunu"],
                  ["cozulenler", "Çözülenler"],
                ] as const
              ).map(([k, ad]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setAkisFiltre(k)}
                  className={`shrink-0 whitespace-nowrap rounded-full border px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide transition-all duration-200 active:scale-95 ${
                    akisFiltre === k
                      ? "border-[#EA580C] bg-[#EA580C] text-white shadow-sm"
                      : "border-stone-200/80 bg-white text-[#1B4332] hover:bg-[#FAF8F5] dark:border-white/10 dark:bg-[#16221C] dark:text-[#FAF8F5]"
                  }`}
                >
                  {ad}
                </button>
              ))}
            </div>

            <div className="min-h-[280px] [overflow-anchor:none]">
              {gorunenAkis.length === 0 ? (
                <div className="flex min-h-[280px] items-center justify-center rounded-2xl border border-stone-200/80 bg-white/60 p-6 text-center dark:border-white/10 dark:bg-[#16221C]/60">
                  <p className="text-sm text-slate-500 dark:text-stone-300">Bu filtre için kayıt bulunamadı.</p>
                </div>
              ) : (
                <div className="space-y-3">
              {gorunenAkis.map((o) => {
                if (o.kaynak === "duyuru" && o.duyuruKat) {
                  const kartAcik = Boolean(acikAkisKartlar[o.key]);
                  const st = KAT_STIL[o.duyuruKat];
                  return (
                    <article
                      key={o.key}
                      className="flex items-center gap-3 rounded-2xl border border-stone-200/80 bg-white p-3.5 shadow-[0_4px_20px_rgba(27,67,50,0.06)] dark:border-white/10 dark:bg-[#16221C]"
                    >
                      {o.gorsel && !kirikGorseller[o.key] && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setBuyukGorsel({
                              url: o.gorsel!,
                              baslik: o.baslik,
                              rozet: KATEGORI_ETIKET[o.duyuruKat!],
                              rozetStil: "border-[#EAE5DC] bg-[#FAF8F5] text-[#1B4332]",
                              aciklama: o.aciklama,
                            });
                          }}
                          aria-label="Fotoğrafı büyüt"
                          className="group relative h-[84px] w-[84px] shrink-0 cursor-pointer overflow-hidden rounded-xl border border-stone-200/80 bg-[#FAF8F5] transition-transform duration-200 active:scale-95 sm:h-24 sm:w-24 dark:border-white/10"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={o.gorsel}
                            alt={o.baslik}
                            loading="lazy"
                            onError={() => setKirikGorseller((prev) => ({ ...prev, [o.key]: true }))}
                            className="block h-full w-full object-cover object-center"
                          />
                          <span className="pointer-events-none absolute bottom-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-[2px] transition group-hover:bg-black/75">
                            <ZoomIn size={11} />
                          </span>
                        </button>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          {!o.isPinned && (
                            <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${st.rozet}`}>
                              <st.Ikon size={12} /> {KATEGORI_ETIKET[o.duyuruKat]}
                            </span>
                          )}
                          <div className={`flex items-center gap-1.5 ${o.isPinned ? "w-full" : "shrink-0"}`}>
                            {o.isPinned && (
                              <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-[#1B4332]/25 bg-[#1B4332]/10 px-2 py-0.5 text-[10px] font-bold text-[#1B4332] dark:border-emerald-500/30 dark:bg-emerald-500/20 dark:text-emerald-300">
                                <Pin size={10} /> Sabitlendi
                              </span>
                            )}
                            <span className="shrink-0 whitespace-nowrap rounded-full bg-[#FAF8F5] px-2 py-0.5 text-[10px] font-semibold text-slate-500 dark:bg-white/10 dark:text-stone-300">
                              {zamanOnce(o.zaman, guncelMs)}
                            </span>
                            {o.isPinned && (
                              <span
                                aria-label="Sabitlenmiş bildirim"
                                className="ml-auto flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-orange-200/80 bg-orange-100 text-orange-700 dark:border-orange-800/60 dark:bg-orange-950/50 dark:text-orange-300"
                              >
                                <Pin className="h-3.5 w-3.5 rotate-45" />
                              </span>
                            )}
                          </div>
                        </div>
                        <h3 className={`mt-1 min-w-0 w-full break-words [overflow-wrap:anywhere] text-[15px] font-semibold leading-snug text-[#1B4332] dark:text-[#FAF8F5] ${!kartAcik ? "line-clamp-2" : ""}`}>{o.baslik}</h3>
                        <UzunMetin
                          metin={o.aciklama}
                          acik={kartAcik}
                          satirSiniri={o.isPinned ? 2 : 4}
                          onDegistir={(v) => setAcikAkisKartlar((prev) => ({ ...prev, [o.key]: v }))}
                        />
                        {o.yer && <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-slate-500 dark:text-stone-300"><MapPin size={11} />{o.yer}</p>}
                        {o.link && (
                          <a href={o.link} target="_blank" rel="noopener noreferrer" className={`${PILL} mt-2 bg-[#1B4332] text-white`}>
                            <Camera size={12} /> Detay
                          </a>
                        )}
                      </div>
                    </article>
                  );
                }

                const kartAcik = Boolean(acikAkisKartlar[o.key]);
                return (
                  <BildirimIlanKarti
                    key={o.key}
                    itemKey={o.key}
                    ihbarId={"ihbarId" in o ? o.ihbarId : null}
                    tur={o.ihbarTur ?? "genel"}
                    konum={o.baslik}
                    aciklama={o.aciklama}
                    gorsel={o.gorsel ?? null}
                    zaman={o.zaman}
                    telefon={"telefon" in o ? o.telefon : null}
                    cozuldu={"cozuldu" in o && Boolean(o.cozuldu)}
                    enlem={"enlem" in o ? o.enlem : null}
                    boylam={"boylam" in o ? o.boylam : null}
                    sonGorulme={"sonGorulme" in o ? o.sonGorulme : null}
                    guncelMs={guncelMs}
                    kartAcik={kartAcik}
                    onAcikDegistir={(v) => setAcikAkisKartlar((prev) => ({ ...prev, [o.key]: v }))}
                    kirikGorsel={Boolean(kirikGorseller[o.key])}
                    onGorselHata={() => setKirikGorseller((prev) => ({ ...prev, [o.key]: true }))}
                    onBuyukGorsel={setBuyukGorsel}
                    onKonumuGor={konumuGor}
                    onGordumAc={setGordumHedef}
                  />
                );
              })}
                </div>
              )}
            </div>

            {/* BUGÜN BULGURLU — Tam Genişlik Nöbetçi Eczane */}
            <div className="mt-6">
              <Baslik>Bugün Bulgurlu</Baslik>
              <div className="grid grid-cols-1">
                <div className="flex w-full min-w-0 flex-col justify-between rounded-3xl border border-[#EAE5DC] bg-white p-4 shadow-[0_4px_20px_rgba(27,67,50,0.06)] dark:border-white/10 dark:bg-[#16221C]">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-acil">
                        <Pill size={13} /> Nöbetçi Eczane
                      </p>
                      {canliEczaneler.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setEczaneIdx((i) => (i + 1) % canliEczaneler.length)}
                          className="inline-flex items-center gap-0.5 rounded-full border border-[#EAE5DC] bg-[#FAF8F5] px-2.5 py-0.5 text-[11px] font-bold text-[#1B4332] transition-transform duration-200 active:scale-95 dark:border-white/10 dark:bg-white/10 dark:text-[#FAF8F5]"
                          title="Sonraki nöbetçi eczane"
                        >
                          {eczaneIdx + 1}/{canliEczaneler.length}
                          <ChevronRight size={11} />
                        </button>
                      )}
                    </div>
                    {aktifEczane ? (
                      <>
                        <p className="mt-1.5 min-w-0 break-words [overflow-wrap:anywhere] text-sm font-bold text-[#1B4332] dark:text-[#FAF8F5]">
                          {aktifEczane.eczane_adi}
                        </p>
                        <p className="mt-1 min-w-0 break-words [overflow-wrap:anywhere] text-xs leading-relaxed text-slate-600 dark:text-stone-300">
                          {aktifEczane.adres}
                        </p>
                      </>
                    ) : (
                      <p className="mt-2 text-xs text-slate-500 dark:text-stone-300">Bugün için kayıt yok.</p>
                    )}
                  </div>
                  {aktifEczane && (
                    <div className="mt-3 flex items-center gap-1.5">
                      <a
                        href={`tel:${aktifEczane.telefon}`}
                        className="inline-flex h-9 flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-full border border-orange-300 bg-orange-100 px-2 text-[11px] font-semibold text-orange-800 transition-all duration-200 hover:bg-orange-200/80 active:scale-95 sm:px-2.5 sm:text-xs dark:border-orange-800/60 dark:bg-orange-950/40 dark:text-orange-300"
                      >
                        <Phone size={12} className="shrink-0" /> Ara
                      </a>
                      <a
                        href={aktifEczane.harita_url || haritaAra(`${aktifEczane.eczane_adi} ${aktifEczane.adres}`)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-9 flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-full border border-stone-200 bg-stone-100/80 px-2 text-[11px] font-semibold text-stone-700 transition-all duration-200 hover:bg-stone-200/70 active:scale-95 sm:px-2.5 sm:text-xs dark:border-white/10 dark:bg-white/10 dark:text-stone-200"
                      >
                        <Navigation size={12} className="shrink-0" /> Yol Tarifi
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          setOdakIlanId(null);
                          setOdakEczaneId(aktifEczane.id);
                          setSekme("harita");
                        }}
                        className="inline-flex h-9 flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-full border border-stone-200 bg-stone-100/80 px-2 text-[11px] font-semibold text-stone-700 transition-all duration-200 hover:bg-stone-200/70 active:scale-95 sm:px-2.5 sm:text-xs dark:border-white/10 dark:bg-white/10 dark:text-stone-200"
                      >
                        <MapPin size={12} className="shrink-0" /> Haritada Gör
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </>
        )}

        {/* ==================== 2. HARİTA SEKMESİ ==================== */}
        {sekme === "harita" && (
          <div className="mt-3 flex min-h-0 flex-1 flex-col overflow-hidden">
            <div className="mb-2 flex shrink-0 items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-[#1e3d32] sm:text-[13px] dark:text-emerald-300">Mahalle Haritası</h2>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-medium text-slate-500">
                  {haritaPinSayisi ?? noktalar.length + canliOnemliNoktalar.length} nokta
                </span>
                <button
                  type="button"
                  onClick={haritayiYenile}
                  disabled={haritaYenileniyor}
                  title="Haritayı ve noktaları yenile"
                  aria-label="Haritayı ve noktaları yenile"
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-stone-200/80 bg-white/80 text-[#1B4332] shadow-sm transition hover:bg-white active:scale-95 disabled:opacity-60 dark:border-white/10 dark:bg-[#16221C] dark:text-[#FAF8F5]"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${haritaYenileniyor ? "animate-spin" : ""}`} />
                </button>
              </div>
            </div>
            <div className="mb-2 flex min-h-0 flex-1 flex-col overflow-hidden rounded-3xl border border-[#EAE5DC] bg-white p-2.5 shadow-[0_4px_20px_rgba(27,67,50,0.06)]">
              <HaritaBolumu
                noktalar={noktalar}
                onemliNoktalar={canliOnemliNoktalar}
                nobetciEczaneler={canliEczaneler}
                ihbarlar={canliIhbarlar}
                odakIlanId={odakIlanId}
                odakEczaneId={odakEczaneId}
                onPinSayisi={setHaritaPinSayisi}
                yenileAnahtari={haritaYenileSayac}
                onOdakTemizle={() => {
                  setOdakIlanId(null);
                  setOdakEczaneId(null);
                }}
                onIlanaGit={(i) => {
                  setOdakIlanId(null);
                  setSekme("kayip");
                  if (!i.paylasilan_iletisim && kayipBulunanMi(i.tur)) {
                    setGordumHedef({
                      key: `kb-${i.id}`,
                      konum: i.sokak_adi,
                      tur: i.tur,
                      ozet: i.aciklama,
                    });
                  }
                }}
                tamEkran
              />
            </div>
          </div>
        )}

        {/* ==================== 3. KAYIP & BULUNAN SEKMESİ ==================== */}
        {sekme === "kayip" && (
          <div className="mt-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-[#1e3d32] sm:text-[13px] dark:text-emerald-300">Kayıp &amp; Bulunan</h2>
              <button
                type="button"
                onClick={() => setModalMod("kayip")}
                className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-[#EA580C] px-3.5 py-2 text-xs font-bold text-white shadow-sm transition-transform duration-200 active:scale-95"
              >
                <Plus size={14} /> İlan Ekle
              </button>
            </div>

            <div className="mb-3 flex w-full items-center justify-center gap-1.5">
              {([
                ["tumu", "Tümü"],
                ["hayvan", "Kayıp / Bulunan Hayvan"],
                ["esya", "Kayıp / Bulunan Eşya"],
              ] as const).map(([k, ad]) => {
                const aktif = kayipFiltre === k;
                const stil =
                  k === "tumu"
                    ? aktif
                      ? "border border-[#1e3d32] bg-[#1e3d32] text-white shadow-sm dark:border-emerald-500 dark:bg-emerald-700 dark:text-white"
                      : "border border-[#1e3d32]/25 bg-[#1e3d32]/10 text-[#1e3d32] hover:bg-[#1e3d32]/15 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-200"
                    : k === "hayvan"
                      ? aktif
                        ? "border border-red-600 bg-red-600 text-white"
                        : "border border-red-200 bg-red-50/80 text-red-700 dark:border-red-800/60 dark:bg-red-950/50 dark:text-red-300"
                      : aktif
                        ? "border border-emerald-600 bg-emerald-600 text-white"
                        : "border border-emerald-200 bg-emerald-50/80 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300";
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setKayipFiltre(k)}
                    className={`whitespace-nowrap rounded-full px-2.5 py-1.5 text-[11px] font-semibold transition-all duration-200 active:scale-95 sm:px-3 sm:text-xs ${stil}`}
                  >
                    {ad}
                  </button>
                );
              })}
            </div>

            {kayipListesi.length === 0 ? (
              <div className={`${KART} text-center`}>
                <p className="text-sm font-semibold text-[#1B4332]">Henüz onaylı ilan yok.</p>
                <p className="mt-1 text-xs text-slate-500">Kayıp veya bulduğunuz bir hayvan/eşya varsa yukarıdaki butondan ilan ekleyebilirsiniz.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {kayipListesi.map((item) => (
                  <BildirimIlanKarti
                    key={item.key}
                    itemKey={item.key}
                    ihbarId={item.ihbarId}
                    tur={item.tur}
                    konum={item.konum}
                    aciklama={item.aciklama}
                    gorsel={item.gorsel}
                    zaman={item.zaman}
                    telefon={item.telefon}
                    link={item.link}
                    cozuldu={item.cozuldu}
                    enlem={item.enlem}
                    boylam={item.boylam}
                    sonGorulme={item.sonGorulme}
                    guncelMs={guncelMs}
                    kartAcik={Boolean(acikAkisKartlar[item.key])}
                    onAcikDegistir={(v) => setAcikAkisKartlar((prev) => ({ ...prev, [item.key]: v }))}
                    kirikGorsel={Boolean(kirikGorseller[item.key])}
                    onGorselHata={() => setKirikGorseller((prev) => ({ ...prev, [item.key]: true }))}
                    onBuyukGorsel={setBuyukGorsel}
                    onKonumuGor={konumuGor}
                    onGordumAc={setGordumHedef}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* ==================== 4. ESNAF REHBERİ SEKMESİ ==================== */}
        {sekme === "esnaf" && (
          <div className="mt-4">
            <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-[0.08em] text-[#1e3d32] sm:text-[13px] dark:text-emerald-300">Esnaf &amp; Acil Hizmet Rehberi</h2>
            <div className={FILTRE_SATIR}>
              <button
                type="button"
                onClick={() => setEsnafFiltre("tumu")}
                className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-95 ${
                  esnafFiltre === "tumu" ? "border-[#EA580C] bg-[#EA580C] text-white" : "border-[#EAE5DC] bg-white text-[#1B4332]"
                }`}
              >
                Tümü
              </button>
              {(Object.entries(ESNAF_ETIKET) as [EsnafKategori, string][]).map(([k, ad]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setEsnafFiltre(k)}
                  className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-95 ${
                    esnafFiltre === k ? "border-[#EA580C] bg-[#EA580C] text-white" : "border-[#EAE5DC] bg-white text-[#1B4332]"
                  }`}
                >
                  {ad}
                </button>
              ))}
            </div>

            {gorunenEsnaf.length === 0 && <p className="text-sm text-slate-500">Bu kategoride kayıt yok.</p>}

            {/* ÖNE ÇIKAN / SPONSORLU VİTRİN */}
            {sponsorluEsnaf.length > 0 && (
              <div className="mb-5">
                <p className="mb-2 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#EA580C]">
                  <Sparkles size={13} /> Öne Çıkan · Sponsorlu İşletmeler
                </p>
                <div className="space-y-3">
                  {sponsorluEsnaf.map((x) => (
                    <div
                      key={x.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => setSeciliEsnaf(x)}
                      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSeciliEsnaf(x); } }}
                      className="cursor-pointer overflow-hidden rounded-3xl border-2 border-orange-300/90 bg-gradient-to-br from-orange-50/70 via-white to-white shadow-[0_4px_20px_rgba(27,67,50,0.06)] transition-transform duration-200 active:scale-[0.99]"
                    >
                      {x.gorsel_url && !kirikGorseller[`es-${x.id}`] && (
                        <div className="relative h-36 w-full bg-[#FAF8F5]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={x.gorsel_url}
                            alt={x.isletme_adi}
                            loading="lazy"
                            onError={() => setKirikGorseller((prev) => ({ ...prev, [`es-${x.id}`]: true }))}
                            className="h-full w-full object-cover"
                          />
                          <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-[#EA580C] px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-white shadow">
                            <Sparkles size={10} /> Sponsorlu
                          </span>
                        </div>
                      )}
                      <div className="p-4">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            {!x.gorsel_url && (
                              <span className="mb-1 inline-flex items-center gap-1 rounded-full bg-[#EA580C] px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-white">
                                <Sparkles size={10} /> Sponsorlu
                              </span>
                            )}
                            <p className="truncate text-base font-bold text-[#1B4332]">{x.isletme_adi}</p>
                          </div>
                          <span className="shrink-0 rounded-full bg-orange-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#EA580C]">
                            {ESNAF_ETIKET[x.kategori]}
                          </span>
                        </div>

                        {x.kampanya_metni && (
                          <p className="mt-1.5 inline-flex items-center gap-1 rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-[11px] font-bold text-[#EA580C]">
                            <Tag size={12} className="shrink-0" /> {x.kampanya_metni}
                          </p>
                        )}
                        {x.aciklama && <p className="mt-1.5 line-clamp-2 text-xs text-slate-600">{x.aciklama}</p>}
                        {x.adres && (
                          <p className="mt-1 flex items-center gap-1 truncate text-[11px] text-slate-500">
                            <MapPin size={11} className="shrink-0 text-[#EA580C]" /> {x.adres}
                          </p>
                        )}

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSeciliEsnaf(x);
                          }}
                          className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-full bg-[#EA580C] py-2.5 text-xs font-bold text-white shadow-sm transition-transform duration-200 active:scale-95"
                        >
                          <ExternalLink size={14} /> İncele &amp; Sipariş Ver
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* STANDART ESNAF LİSTESİ */}
            {standartEsnaf.length > 0 && sponsorluEsnaf.length > 0 && (
              <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Mahalle Esnafı</p>
            )}
            <div className="space-y-3">
              {standartEsnaf.map((x) => {
                const wa = waLink(x.whatsapp_no);
                return (
                  <div
                    key={x.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSeciliEsnaf(x)}
                    onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSeciliEsnaf(x); } }}
                    className={`${KART} cursor-pointer transition-transform duration-200 active:scale-[0.99]`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="min-w-0 flex-1 break-words [overflow-wrap:anywhere] font-bold text-[#1B4332]">{x.isletme_adi}</p>
                      <span className="shrink-0 rounded-full border border-[#EAE5DC] bg-[#FAF8F5] px-2.5 py-0.5 text-[10px] font-bold uppercase text-slate-600">
                        {ESNAF_ETIKET[x.kategori]}
                      </span>
                    </div>
                    {x.aciklama && <p className="mt-1 min-w-0 w-full break-words [overflow-wrap:anywhere] text-xs text-slate-600">{x.aciklama}</p>}
                    {x.adres && <p className="mt-1 min-w-0 w-full break-words [overflow-wrap:anywhere] text-xs text-slate-500">{x.adres}</p>}
                    <div className="mt-3 flex gap-2" onClick={(e) => e.stopPropagation()}>
                      <a href={`tel:${x.telefon}`} className={`${PILL} flex-1 whitespace-nowrap border border-orange-300 bg-orange-100 text-orange-800 hover:bg-orange-200/80`}><Phone size={13} className="shrink-0" /> Ara</a>
                      {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className={`${PILL} flex-1 whitespace-nowrap bg-[#1B4332] text-white`}><MessageCircle size={13} className="shrink-0" /> WhatsApp</a>}
                      {x.adres && <a href={haritaAra(`${x.isletme_adi} ${x.adres}`)} target="_blank" rel="noopener noreferrer" className={`${PILL} flex-1 whitespace-nowrap border border-stone-200 bg-stone-100/80 text-stone-700 hover:bg-stone-200/70`}><MapPin size={13} className="shrink-0" /> Harita</a>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ==================== 5. DUYURULAR SEKMESİ ==================== */}
        {sekme === "duyurular" && (
          <div ref={duyurularBolumRef} className="mt-4 scroll-mt-20 pb-24">
            <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-[0.08em] text-[#1e3d32] sm:text-[13px] dark:text-emerald-300">Mahalle Duyuruları</h2>
            <PushStatusBar />
            <div className={FILTRE_SATIR}>
              <button
                type="button"
                onClick={() => setDuyuruFiltre("tumu")}
                className={`whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-95 ${
                  duyuruFiltre === "tumu"
                    ? "border-[#1e3d32] bg-[#1e3d32] text-white shadow-sm dark:border-emerald-500 dark:bg-emerald-700 dark:text-white"
                    : "border-[#1e3d32]/25 bg-[#1e3d32]/10 text-[#1e3d32] hover:bg-[#1e3d32]/15 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-200"
                }`}
              >
                Tümü
              </button>
              {(Object.entries(KATEGORI_ETIKET) as [DuyuruKategori, string][])
                .filter(([k]) => k !== "kayip_ilan" && k !== "belediye_muhtarlik")
                .sort(([a], [b]) => (a === "acil_kesinti" ? 1 : b === "acil_kesinti" ? -1 : 0))
                .map(([k, ad]) => {
                  const aktif = duyuruFiltre === k;
                  const stil =
                    k === "acil_kesinti"
                      ? aktif
                        ? "border-red-600 bg-red-600 text-white"
                        : "border-red-200 bg-red-50/80 text-red-700 dark:border-red-800/60 dark:bg-red-950/50 dark:text-red-300"
                      : aktif
                        ? "border-emerald-600 bg-emerald-600 text-white"
                        : "border-emerald-200 bg-emerald-50/80 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300";
                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setDuyuruFiltre(k)}
                      className={`whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-95 ${stil}`}
                    >
                      {ad}
                    </button>
                  );
                })}
            </div>

            {gorunenDuyuru.length === 0 && <p className="text-sm text-slate-500">Bu kategoride aktif duyuru yok.</p>}
            <div className="space-y-3">
              {gorunenDuyuru.map((d) => {
                const st = KAT_STIL[d.kategori];
                const acilMi = d.kategori === "acil_kesinti";
                const isRead = okunanDuyurular.includes(d.id);
                const sabitMi = Boolean(d.is_pinned);
                return (
                  <article
                    key={d.id}
                    onClick={() => duyuruOkunduIsaretle(d.id)}
                    className={`rounded-3xl border p-4 shadow-[0_4px_20px_rgba(27,67,50,0.06)] ${
                      sabitMi
                        ? "border-[#1B4332]/35 bg-[#FAF8F5]/80 dark:border-emerald-500/40 dark:bg-[#1B4332]/25"
                        : "border-[#EAE5DC] bg-white dark:border-white/10 dark:bg-[#16221C]"
                    } ${acilMi && !isRead ? "cursor-pointer animate-nefes" : ""}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {!sabitMi && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${st.rozet}`}>
                            <st.Ikon size={12} /> {KATEGORI_ETIKET[d.kategori]}
                          </span>
                          {d.kurum_adi && <span className="text-[11px] font-semibold text-slate-400">· {d.kurum_adi}</span>}
                        </div>
                      )}
                      <div className={`flex items-center gap-1.5 ${sabitMi ? "w-full" : "shrink-0"}`}>
                        {sabitMi && (
                          <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-[#1B4332]/25 bg-[#1B4332]/10 px-2 py-0.5 text-[10px] font-bold text-[#1B4332] dark:border-emerald-500/30 dark:bg-emerald-500/20 dark:text-emerald-300">
                            <Pin size={10} /> Sabitlendi
                          </span>
                        )}
                        <span className="shrink-0 text-[10px] font-semibold text-slate-400">{zamanOnce(d.created_at, guncelMs)}</span>
                        {sabitMi && (
                          <span
                            aria-label="Sabitlenmiş bildirim"
                            className="ml-auto flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-orange-200/80 bg-orange-100 text-orange-700 dark:border-orange-800/60 dark:bg-orange-950/50 dark:text-orange-300"
                          >
                            <Pin className="h-3.5 w-3.5 rotate-45" />
                          </span>
                        )}
                      </div>
                    </div>
                    <h3 className="mt-1 font-bold text-[#1B4332]">{d.baslik}</h3>
                    {sabitMi ? (
                      <UzunMetin
                        metin={d.aciklama}
                        satirSiniri={2}
                        sinif="mt-1 text-slate-700 dark:text-stone-300"
                      />
                    ) : (
                      <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-slate-700">{d.aciklama}</p>
                    )}
                    {d.etkilenen_sokaklar && (
                      <p className="mt-2 flex gap-1 text-xs text-slate-600"><MapPin size={13} className="mt-0.5 shrink-0 text-[#EA580C]" />{d.etkilenen_sokaklar}</p>
                    )}
                    {d.gorsel_url && !kirikGorseller[`duy-${d.id}`] && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={d.gorsel_url}
                        alt={d.baslik}
                        loading="lazy"
                        onError={() => setKirikGorseller((prev) => ({ ...prev, [`duy-${d.id}`]: true }))}
                        className="mt-3 w-full rounded-2xl object-cover"
                      />
                    )}
                    {d.instagram_url && (
                      <a href={d.instagram_url} target="_blank" rel="noopener noreferrer" className={`${PILL} mt-2.5 bg-[#1B4332] text-white`}>
                        <Camera size={12} /> Instagram’da Gör
                      </a>
                    )}
                  </article>
                );
              })}
            </div>

            <GeriBildirimKart />
          </div>
        )}
        </div>
      </main>

      {/* Yüzen Aksiyon Butonu (FAB) — Yalnızca Ana Sayfa sekmesinde görünür */}
      {sekme === "ana" && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[calc(70px+env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-lg justify-end px-4">
          <button
            type="button"
            onClick={() => setModalMod("genel")}
            className="group pointer-events-auto flex h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-white/15 bg-[#1e3d32]/80 py-2 pl-2 pr-3.5 text-left text-white shadow-lg backdrop-blur-md transition-all duration-200 ease-out hover:scale-105 hover:shadow-xl hover:brightness-105 active:scale-95"
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#f97316]/90">
              <Plus size={16} className="transition-transform duration-200 group-hover:rotate-90" />
            </span>
            <span className="leading-tight">
              <span className="block text-xs font-semibold leading-tight">Mahallende Ne Var?</span>
              <span className="block text-[10px] leading-tight text-white/80">(Sorun Bildir)</span>
            </span>
          </button>
        </div>
      )}

      {/* Acil Duyuru Detay Modalı */}
      {seciliAcilDuyuru && (
        <div
          style={acilModalSwipe.backdropStyle}
          className="fixed inset-0 z-[3000] flex items-end justify-center bg-black/60 p-4 backdrop-blur-sm sm:items-center"
          onClick={acilModalSwipe.dismiss}
        >
          <article
            {...acilModalSwipe.sheetProps}
            role="dialog"
            aria-modal="true"
            className="flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-[#EAE5DC] bg-[#FAF8F5] text-stone-900 shadow-2xl dark:border-white/10 dark:bg-[#16221C] dark:text-[#FAF8F5]"
            onClick={(e) => e.stopPropagation()}
          >
            <div data-drag-handle="true" className="shrink-0 border-b border-[#EAE5DC]/60 px-5 pb-3 pt-1 dark:border-white/10">
              <DragHandle onClick={acilModalSwipe.handleClick} className="sm:hidden" />
              <div className="flex items-start justify-between gap-2 pt-1 sm:pt-3">
                <div className="min-w-0">
                  <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-100 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-red-700">
                    <TriangleAlert size={12} /> Acil Duyuru{seciliAcilDuyuru.kurum_adi ? ` · ${seciliAcilDuyuru.kurum_adi}` : ""}
                  </span>
                  <p className="mt-1.5 text-[11px] text-slate-500 dark:text-stone-400">
                    {new Intl.DateTimeFormat("tr-TR", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                      timeZone: "Europe/Istanbul",
                    }).format(new Date(seciliAcilDuyuru.created_at))}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={acilModalSwipe.dismiss}
                  aria-label="Kapat"
                  className="shrink-0 rounded-full bg-white p-2 text-[#1B4332] shadow-sm dark:bg-white/10 dark:text-[#FAF8F5]"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <div data-sheet-body="true" className="flex-1 overflow-y-auto px-5 pb-6 pt-4">
              {seciliAcilDuyuru.gorsel_url && (
                <button
                  type="button"
                  onClick={() =>
                    setBuyukGorsel({
                      url: seciliAcilDuyuru.gorsel_url!,
                      baslik: seciliAcilDuyuru.baslik,
                      rozet: `Acil Duyuru${seciliAcilDuyuru.kurum_adi ? ` · ${seciliAcilDuyuru.kurum_adi}` : ""}`,
                      rozetStil: "border-red-200 bg-red-100 text-red-700",
                      aciklama: seciliAcilDuyuru.aciklama,
                    })
                  }
                  className="mb-4 flex max-h-[260px] w-full cursor-pointer items-center justify-center overflow-hidden rounded-xl bg-stone-100 sm:max-h-[300px] dark:bg-stone-800"
                  aria-label="Görseli büyüt"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={seciliAcilDuyuru.gorsel_url}
                    alt={seciliAcilDuyuru.baslik}
                    className="mx-auto max-h-[260px] w-auto max-w-full object-contain sm:max-h-[300px]"
                  />
                </button>
              )}

              <h2 className="min-w-0 w-full break-words [overflow-wrap:anywhere] text-lg font-semibold leading-snug text-[#1B4332] dark:text-[#FAF8F5]">
                {seciliAcilDuyuru.baslik}
              </h2>

              <p className="mt-2.5 min-w-0 w-full whitespace-pre-line break-words [overflow-wrap:anywhere] text-sm leading-relaxed text-slate-700 dark:text-stone-200">
                {seciliAcilDuyuru.aciklama}
              </p>

              {seciliAcilDuyuru.etkilenen_sokaklar && (
                <p className="mt-3 flex items-start gap-1.5 rounded-2xl border border-[#EAE5DC] bg-white px-3 py-2 text-xs text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-stone-200">
                  <MapPin size={14} className="mt-0.5 shrink-0 text-[#EA580C]" />
                  <span className="min-w-0 break-words [overflow-wrap:anywhere]">{seciliAcilDuyuru.etkilenen_sokaklar}</span>
                </p>
              )}

              {seciliAcilDuyuru.instagram_url && (
                <a
                  href={seciliAcilDuyuru.instagram_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[#1B4332] py-2.5 text-xs font-bold text-white shadow-sm transition active:scale-95"
                >
                  <ExternalLink size={14} /> Bağlantıyı Aç
                </a>
              )}
            </div>
          </article>
        </div>
      )}

      {/* Alt Çekmece / Modal (Genel Bildirim veya Kayıp & Bulunan İlanı) */}
      {modalMod && (
        <div style={formModalSwipe.backdropStyle} className="pointer-events-auto fixed inset-0 z-[3000] flex items-end justify-center overscroll-none bg-black/50" onClick={formModalSwipe.dismiss}>
          <div
            {...formModalSwipe.sheetProps}
            className="max-h-[92vh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-t-3xl bg-[#FAF8F5] p-4 pb-8 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <DragHandle onClick={formModalSwipe.handleClick} />
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-[#1B4332]">
                  {modalMod === "kayip" ? "Kayıp / Bulunan İlanı Ekle" : "Mahallende Ne Var?"}
                </h2>
                <p className="text-xs text-slate-500">Yönetici onayından sonra otomatik yayınlanır.</p>
              </div>
              <button
                type="button"
                onClick={formModalSwipe.dismiss}
                aria-label="Kapat"
                className="rounded-full bg-white p-2 text-[#1B4332] shadow-sm transition-transform duration-200 active:scale-95"
              >
                <X size={18} />
              </button>
            </div>
            <IhbarForm
              varsayilanTur={modalMod === "kayip" ? "kayip_hayvan" : "genel"}
              sadeceKayipBulunan={modalMod === "kayip"}
              onBasariliKapat={formModalSwipe.dismiss}
            />
          </div>
        </div>
      )}

      {/* "Gördüm / Haber Ver" Hızlı Geri Bildirim Modalı */}
      {gordumHedef && (
        <div style={gordumModalSwipe.backdropStyle} className="pointer-events-auto fixed inset-0 z-[3200] flex items-end justify-center overscroll-none bg-black/50" onClick={gordumModalSwipe.dismiss}>
          <div
            {...gordumModalSwipe.sheetProps}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-t-3xl bg-[#FAF8F5] p-4 pb-8 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <DragHandle onClick={gordumModalSwipe.handleClick} />
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-[#1B4332]">{gordumModalBasligi(gordumHedef.tur)}</h2>
                <p className="text-xs text-slate-500">Notunuz yönetici paneline iletilir.</p>
              </div>
              <button
                type="button"
                onClick={gordumModalSwipe.dismiss}
                aria-label="Kapat"
                className="rounded-full bg-white p-2 text-[#1B4332] shadow-sm transition-transform duration-200 active:scale-95"
              >
                <X size={18} />
              </button>
            </div>
            <GordumForm hedef={gordumHedef} onBasariliKapat={gordumModalSwipe.dismiss} />
          </div>
        </div>
      )}

      {/* Fotoğraf Tam Ekran / Lightbox Modalı */}
      <LightboxModal
        url={buyukGorsel?.url ?? null}
        alt={buyukGorsel?.baslik}
        onKapat={() => setBuyukGorsel(null)}
      />

      {/* İşletme Detay Modalı */}
      {seciliEsnaf && (
        <EsnafDetayModal
          esnaf={seciliEsnaf}
          onKapat={() => setSeciliEsnaf(null)}
          onHaritaGit={() => {
            setSeciliEsnaf(null);
            setSekme("harita");
          }}
        />
      )}

      {/* 24 Saatlik Hikaye Oynatıcı */}
      {aktifHikayeIdx !== null && (
        <HikayeViewerModal
          hikayeler={hikayeler}
          baslangicIdx={aktifHikayeIdx}
          onKapat={() => setAktifHikayeIdx(null)}
        />
      )}

      {/* Hikaye Gönderme Modalı */}
      {hikayeEkleAcik && <HikayeEkleModal onKapat={() => setHikayeEkleAcik(false)} />}

      {/* 5 Sekmeli Sabit Alt Menü */}
      <BottomNav
        aktif={sekme}
        onDegistir={(s) => {
          if (s !== "harita") {
            setOdakIlanId(null);
            setOdakEczaneId(null);
          }
          setSekme(s);
        }}
      />
    </>
  );
}
