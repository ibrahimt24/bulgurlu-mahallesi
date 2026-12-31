"use client";

// DOKUNULMAZ (MASTER_SPEC): Alt çekmece modallarında arka plan karartma katmanı ile beyaz kartın bağımsız kardeş katmanlarda kalması (relative z-10, opacity: 1) korunur.
// Açıkça istenmedikçe değiştirme, yeniden formatlama veya sadeleştirme yapma.

import { useEffect, useRef, useState } from "react";
import { MapPin, Plus, TriangleAlert, X, ExternalLink, RefreshCw } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { disBaglantiTikla, guvenliDisUrl } from "@/lib/disBaglanti";
import { instagramUygulamasindaAc } from "@/lib/instagram";
import { useSwipeToDismiss } from "@/lib/useSwipeToDismiss";
import { cozulduGorunurMu, duzeltmeTalebiMi, gordumBilgisiMi, gordumModalBasligi, gorselleriGetir, ihbarSuresiDolduMu, ilanGordumNotlariBul, kayipBulunanMi } from "@/lib/ihbarYardimci";
import DragHandle from "@/components/DragHandle";
import {
  bugunIstanbul, esnafSponsorAktifMi,
  type BuyukGorsel, type DetayEsnaf, type Duyuru, type DuyuruKategori, type Esnaf, type EsnafKategori,
  type GordumHedef, type HaritaNoktasi, type IhbarTuru, type ImportantPlace, type KayipBulunanTuru, type MahalleHikayesi, type NeighborhoodNews, type NobetciEczane,
  type OnayliIhbar,
} from "@/lib/types";
import { esnafTiklaSay } from "@/lib/esnaf";
import HikayeViewerModal from "@/components/HikayeViewerModal";
import HikayeEkleModal from "@/components/HikayeEkleModal";
import HaritaBolumu from "@/components/map/HaritaBolumu";
import BottomNav, { type PortalSekme } from "@/components/BottomNav";
import IhbarForm from "@/components/IhbarForm";
import EsnafDetayModal from "@/components/EsnafDetayModal";
import LightboxModal from "@/components/LightboxModal";
import GordumForm from "@/components/portal/GordumForm";
import type { OzelKart } from "@/components/admin/OzelKartYonetimi";
import {
  eczaneleriMesafeyeGoreSirala,
  VARSAYILAN_MAHALLE,
  type MahalleId,
} from "@/lib/mahalleler";
import AnaSayfaSekmesi, { type AkisFiltre, type AkisOgesi } from "@/components/portal/AnaSayfaSekmesi";
import KayipBulunanSekmesi, { type KayipFiltre, type KayipIlanOgesi } from "@/components/portal/KayipBulunanSekmesi";
import EsnafSekmesi from "@/components/portal/EsnafSekmesi";
import DuyurularSekmesi from "@/components/portal/DuyurularSekmesi";
import BelediyeTalepModal from "@/components/portal/BelediyeTalepModal";
import EsnafIsletmeDetayModal from "@/components/esnaf-panel/EsnafIsletmeDetayModal";
import { aktifEsnafSistemiGetir, esnafIsletmeHeroAktifMi, type EsnafSistemiVeri } from "@/lib/esnafSistemi";
import type { EsnafIsletme } from "@/components/admin/esnaf-sistemi/tipler";

const SEKME_SIRASI: PortalSekme[] = ["ana", "harita", "kayip", "esnaf", "duyurular"];
const LAST_SEEN_DUYURU_KEY = "bulgurlu_last_seen_duyuru_id";

function rozetTemizle() {
  if (typeof navigator !== "undefined" && "clearAppBadge" in navigator) {
    (navigator as Navigator & { clearAppBadge: () => Promise<void> }).clearAppBadge().catch(() => {});
  }
}

function yatayKaydirilabilirMi(el: EventTarget | null): boolean {
  let node = el instanceof HTMLElement ? el : null;
  while (node && node !== document.body) {
    const tag = node.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
    if (node.hasAttribute("data-no-swipe")) return true;
    if (node.classList.contains("maplibregl-map")) return true;
    const style = window.getComputedStyle(node);
    if ((style.overflowX === "auto" || style.overflowX === "scroll") && node.scrollWidth > node.clientWidth) {
      return true;
    }
    node = node.parentElement;
  }
  return false;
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

function aktifNobetTarihiIstanbul(simdiMs = Date.now()): string {
  const d = new Date(simdiMs);
  const parcalar = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Europe/Istanbul",
  }).formatToParts(d);
  const saat = Number(parcalar.find((p) => p.type === "hour")?.value ?? 0);
  const dakika = Number(parcalar.find((p) => p.type === "minute")?.value ?? 0);
  if (saat * 60 + dakika < 8 * 60 + 30) {
    return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(
      new Date(simdiMs - 24 * 60 * 60 * 1000)
    );
  }
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(d);
}

export default function PortalClient({
  aktifMahalle = VARSAYILAN_MAHALLE,
  duyurular,
  eczaneler,
  esnaf,
  sponsorlar,
  noktalar,
  onemliNoktalar = [],
  ihbarlar,
  hikayeler,
  haberler,
  ozelKart = null,
  simdiMs,
  bugun,
}: {
  aktifMahalle?: MahalleId;
  duyurular: Duyuru[];
  eczaneler: NobetciEczane[];
  esnaf: Esnaf[];
  sponsorlar: Esnaf[];
  noktalar: HaritaNoktasi[];
  onemliNoktalar?: ImportantPlace[];
  ihbarlar: OnayliIhbar[];
  hikayeler: MahalleHikayesi[];
  haberler: NeighborhoodNews[];
  ozelKart?: OzelKart | null;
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
      .in("mahalle_id", [aktifMahalle, "ortak"])
      .or(`bitis_zamani.is.null,bitis_zamani.gt.${simdiIso}`)
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (iptal || error || !data) return;
        setCanliDuyurular(data as Duyuru[]);
      });
    return () => {
      iptal = true;
    };
  }, [aktifMahalle]);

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
  const [odakDuyuruId, setOdakDuyuruId] = useState<string | null>(null);
  const [bekleyenDuyuruOdakId, setBekleyenDuyuruOdakId] = useState<string | null>(null);
  const duyurularBolumRef = useRef<HTMLDivElement>(null);
  const odakDuyuruTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const urlOdakTemizlendiRef = useRef(false);

  const duyuruyaVurguVer = (id: string) => {
    setOdakDuyuruId(id);
    if (odakDuyuruTimerRef.current) clearTimeout(odakDuyuruTimerRef.current);
    odakDuyuruTimerRef.current = setTimeout(() => {
      try {
        localStorage.setItem(LAST_SEEN_DUYURU_KEY, id);
      } catch {
        // Yoksay
      }
      setOdakDuyuruId(null);
      odakDuyuruTimerRef.current = null;
    }, 2800);
  };

  useEffect(() => {
    rozetTemizle();
    return () => {
      if (odakDuyuruTimerRef.current) clearTimeout(odakDuyuruTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get("tab");
    const duyuruParam = params.get("duyuru");
    if (tabParam === "duyurular" || duyuruParam) {
      setDuyuruFiltre("tumu");
      setSekme("duyurular");
      if (duyuruParam) {
        setBekleyenDuyuruOdakId(duyuruParam);
      }
    }
  }, []);

  useEffect(() => {
    if (sekme !== "duyurular" || !bekleyenDuyuruOdakId) return;
    const hedefId = bekleyenDuyuruOdakId;
    const varMi = canliDuyurular.some((d) => d.id === hedefId);
    if (!varMi) return;

    const scrollTimer = setTimeout(() => {
      const el = document.getElementById(`duyuru-${hedefId}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        duyuruyaVurguVer(hedefId);
        setBekleyenDuyuruOdakId(null);
        if (!urlOdakTemizlendiRef.current) {
          urlOdakTemizlendiRef.current = true;
          try {
            const url = new URL(window.location.href);
            url.searchParams.delete("duyuru");
            window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
          } catch {
            // Yoksay
          }
        }
      }
    }, 120);

    return () => clearTimeout(scrollTimer);
  }, [sekme, bekleyenDuyuruOdakId, canliDuyurular]);

  useEffect(() => {
    const onDuyurularaGit = () => {
      setDuyuruFiltre("tumu");
      setSekme("duyurular");
      rozetTemizle();
      const enGuncel = canliDuyurular
        .slice()
        .sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at))[0];
      let sonGorulenId: string | null = null;
      try {
        sonGorulenId = localStorage.getItem(LAST_SEEN_DUYURU_KEY);
      } catch {
        sonGorulenId = null;
      }
      if (enGuncel?.id && enGuncel.id !== sonGorulenId) {
        setBekleyenDuyuruOdakId(enGuncel.id);
      } else {
        setOdakDuyuruId(null);
        setBekleyenDuyuruOdakId(null);
        setTimeout(() => {
          duyurularBolumRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 80);
      }
    };
    window.addEventListener("bulgurlu:duyurulara-git", onDuyurularaGit);
    return () => window.removeEventListener("bulgurlu:duyurulara-git", onDuyurularaGit);
  }, [canliDuyurular]);

  useEffect(() => {
    if (sekme !== "duyurular") return;
    rozetTemizle();
    const enGuncel = canliDuyurular
      .slice()
      .sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at))[0];
    try {
      localStorage.setItem("bulgurlu_last_seen_notification_at", new Date().toISOString());
      if (enGuncel?.id) {
        localStorage.setItem(LAST_SEEN_DUYURU_KEY, enGuncel.id);
      }
    } catch {
      // Yoksay
    }
    window.dispatchEvent(new CustomEvent("bulgurlu:duyurular-goruldu"));
  }, [sekme, canliDuyurular]);

  const [akisFiltre, setAkisFiltre] = useState<AkisFiltre>("tumu");
  const [acikAkisKartlar, setAcikAkisKartlar] = useState<Record<string, boolean>>({});
  const [kayipFiltre, setKayipFiltre] = useState<KayipFiltre>("tumu");
  const [esnafFiltre, setEsnafFiltre] = useState<EsnafKategori | "tumu">("tumu");
  const [duyuruFiltre, setDuyuruFiltre] = useState<DuyuruKategori | "tumu">("tumu");
  const [okunanDuyurular, setOkunanDuyurular] = useState<string[]>([]);

  const okunanDuyuruKey = `bulgurlu_read_announcements_${aktifMahalle}`;
  const sonGorulenBildirimKey = `bulgurlu_last_seen_notification_at_${aktifMahalle}`;

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const ham = localStorage.getItem(okunanDuyuruKey);
      if (ham) {
        const parsed = JSON.parse(ham);
        if (Array.isArray(parsed)) {
          setOkunanDuyurular(parsed.filter((x): x is string => typeof x === "string"));
          return;
        }
      }
      setOkunanDuyurular([]);
    } catch {
      setOkunanDuyurular([]);
    }
  }, [okunanDuyuruKey]);

  const duyuruOkunduIsaretle = (id: string) => {
    rozetTemizle();
    const enGuncel = canliDuyurular
      .slice()
      .sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at))[0];
    try {
      localStorage.setItem(LAST_SEEN_DUYURU_KEY, enGuncel?.id || id);
      localStorage.setItem(sonGorulenBildirimKey, new Date().toISOString());
    } catch {
      // Yoksay
    }
    if (odakDuyuruId === id) {
      setOdakDuyuruId(null);
      if (odakDuyuruTimerRef.current) {
        clearTimeout(odakDuyuruTimerRef.current);
        odakDuyuruTimerRef.current = null;
      }
    }
    window.dispatchEvent(new CustomEvent("bulgurlu:duyurular-goruldu"));
    setOkunanDuyurular((prev) => {
      if (prev.includes(id)) return prev;
      const guncel = [...prev, id];
      try {
        localStorage.setItem(okunanDuyuruKey, JSON.stringify(guncel));
      } catch {
        // Yoksay
      }
      return guncel;
    });
  };

  const [eczaneIdx, setEczaneIdx] = useState(0);
  const [canliEczaneler, setCanliEczaneler] = useState<NobetciEczane[]>(() =>
    eczaneleriMesafeyeGoreSirala(eczaneler, aktifMahalle)
  );

  useEffect(() => {
    setCanliEczaneler(eczaneleriMesafeyeGoreSirala(eczaneler, aktifMahalle));
    setEczaneIdx(0);
  }, [eczaneler, aktifMahalle]);

  const guncelEczaneleriGetir = async (): Promise<NobetciEczane[]> => {
    try {
      const r = await fetch("/api/nobetci-eczane", { cache: "no-store" });
      if (r.ok) {
        const j = await r.json();
        if (Array.isArray(j?.liste) && j.liste.length > 0) {
          return eczaneleriMesafeyeGoreSirala(j.liste as NobetciEczane[], aktifMahalle);
        }
      }
    } catch {
      // Canlı API hatasında Supabase yedeğine düş
    }
    const nobetTarihi = aktifNobetTarihiIstanbul();
    const { data, error } = await createClient()
      .from("nobetci_eczaneler")
      .select("*")
      .eq("nobet_tarihi", nobetTarihi)
      .order("mahalle");
    if (error || !data) return [];
    return eczaneleriMesafeyeGoreSirala(data as NobetciEczane[], aktifMahalle);
  };

  useEffect(() => {
    let iptal = false;
    guncelEczaneleriGetir().then((liste) => {
      if (iptal || liste.length === 0) return;
      setCanliEczaneler(liste);
      setEczaneIdx(0);
    });
    return () => {
      iptal = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bugun, aktifMahalle]);

  const [modalMod, setModalMod] = useState<null | "genel" | "kayip">(null);
  const [belediyeModalAcik, setBelediyeModalAcik] = useState(false);
  const [esnafSisVeri, setEsnafSisVeri] = useState<EsnafSistemiVeri>({
    bolgeler: [],
    kategoriler: [],
    isletmeler: [],
  });
  const [seciliHeroIsletme, setSeciliHeroIsletme] = useState<EsnafIsletme | null>(null);

  useEffect(() => {
    let iptal = false;
    void aktifEsnafSistemiGetir(aktifMahalle).then((veri) => {
      if (!iptal) setEsnafSisVeri(veri);
    });
    return () => {
      iptal = true;
    };
  }, [aktifMahalle]);
  const [buyukGorsel, setBuyukGorsel] = useState<BuyukGorsel | null>(null);
  const [kirikGorseller, setKirikGorseller] = useState<Record<string, boolean>>({});
  const [gordumHedef, setGordumHedef] = useState<GordumHedef | null>(null);
  const [seciliEsnaf, setSeciliEsnaf] = useState<DetayEsnaf | null>(null);

  const [acilModalMounted, setAcilModalMounted] = useState(false);
  const [acilModalActive, setAcilModalActive] = useState(false);
  const acilModalTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const acilModalKapat = () => {
    setAcilModalActive(false);
    if (acilModalTimerRef.current) clearTimeout(acilModalTimerRef.current);
    acilModalTimerRef.current = setTimeout(() => {
      setAcilModalMounted(false);
      setSeciliAcilDuyuru(null);
      acilModalTimerRef.current = null;
    }, 400);
  };
  useEffect(() => {
    if (!seciliAcilDuyuru) {
      setAcilModalActive(false);
      setAcilModalMounted(false);
      return;
    }
    if (acilModalTimerRef.current) {
      clearTimeout(acilModalTimerRef.current);
      acilModalTimerRef.current = null;
    }
    setAcilModalMounted(true);
    setAcilModalActive(false);
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        setAcilModalActive(true);
      });
    });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") acilModalKapat();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf1);
      if (raf2) cancelAnimationFrame(raf2);
      window.removeEventListener("keydown", onKey);
    };
  }, [seciliAcilDuyuru]);
  const formModalSwipe = useSwipeToDismiss(() => setModalMod(null), Boolean(modalMod));
  const gordumModalSwipe = useSwipeToDismiss(() => setGordumHedef(null), Boolean(gordumHedef));
  const [odakIlanId, setOdakIlanId] = useState<string | null>(null);
  const [geldigiSekme, setGeldigiSekme] = useState<"ana" | "kayip" | null>(null);
  const [vurgulananIlanId, setVurgulananIlanId] = useState<string | null>(null);
  const [hizliIlanOnDoldur, setHizliIlanOnDoldur] = useState<{
    tur: IhbarTuru;
    enlem: number;
    boylam: number;
    sokakAdi: string;
  } | null>(null);
  const [haritaSecimSifirla, setHaritaSecimSifirla] = useState(0);

  useEffect(() => {
    if (modalMod === null) {
      setHizliIlanOnDoldur(null);
    }
  }, [modalMod]);
  const [odakEczaneId, setOdakEczaneId] = useState<string | null>(null);
  const [haritaHeaderH, setHaritaHeaderH] = useState(86);

  useEffect(() => {
    if (sekme !== "harita") return;
    window.scrollTo(0, 0);
    const headerEl = document.querySelector("header");
    const pwaBarWrap = headerEl?.parentElement?.previousElementSibling ?? null;
    const olc = () => {
      const alt = headerEl?.getBoundingClientRect().bottom;
      if (alt && alt > 0) setHaritaHeaderH(Math.ceil(alt));
    };
    olc();
    const ro = new ResizeObserver(olc);
    if (headerEl) ro.observe(headerEl);
    if (pwaBarWrap) ro.observe(pwaBarWrap);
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
  const [canliNoktalar, setCanliNoktalar] = useState<HaritaNoktasi[]>(noktalar);
  const [canliOnemliNoktalar, setCanliOnemliNoktalar] = useState<ImportantPlace[]>(onemliNoktalar);
  const [canliIhbarlar, setCanliIhbarlar] = useState<OnayliIhbar[]>(ihbarlar);
  const [haritaYenileniyor, setHaritaYenileniyor] = useState(false);
  const [akisYukleniyor, setAkisYukleniyor] = useState(false);
  const [haritaYenileSayac, setHaritaYenileSayac] = useState(0);
  const [aktifHikayeIdx, setAktifHikayeIdx] = useState<number | null>(null);
  const [hikayeEkleAcik, setHikayeEkleAcik] = useState(false);
  const [hikayeSayaclari, setHikayeSayaclari] = useState<
    Record<string, { begeni_sayisi?: number; goruntuleme_sayisi?: number }>
  >({});

  useEffect(() => {
    setCanliNoktalar(noktalar);
  }, [noktalar]);

  useEffect(() => {
    setCanliOnemliNoktalar(onemliNoktalar);
  }, [onemliNoktalar]);

  useEffect(() => {
    setCanliIhbarlar(ihbarlar);
  }, [ihbarlar]);

  useEffect(() => {
    const supabase = createClient();

    const sessizHaritaVerisiTazele = () => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
      supabase
        .from("onayli_ihbarlar")
        .select("*")
        .eq("mahalle_id", aktifMahalle)
        .order("created_at", { ascending: false })
        .limit(40)
        .then(({ data, error }) => {
          if (!error && data) setCanliIhbarlar(data as OnayliIhbar[]);
        });
      supabase
        .from("important_places")
        .select("*")
        .eq("is_active", true)
        .in("mahalle_id", [aktifMahalle, "ortak"])
        .order("name")
        .then(({ data, error }) => {
          if (!error && data) setCanliOnemliNoktalar(data as ImportantPlace[]);
        });
      supabase
        .from("harita_noktalari")
        .select("*")
        .eq("aktif_mi", true)
        .eq("mahalle_id", aktifMahalle)
        .order("ad")
        .then(({ data, error }) => {
          if (!error && data) setCanliNoktalar(data as HaritaNoktasi[]);
        });
    };

    const sessizDuyuruVerisiTazele = () => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
      const simdiIso = new Date().toISOString();
      supabase
        .from("duyurular")
        .select("*")
        .eq("aktif_mi", true)
        .in("mahalle_id", [aktifMahalle, "ortak"])
        .or(`bitis_zamani.is.null,bitis_zamani.gt.${simdiIso}`)
        .order("created_at", { ascending: false })
        .then(({ data, error }) => {
          if (!error && data) setCanliDuyurular(data as Duyuru[]);
        });
    };

    const realtimeKanal = supabase
      .channel("bulgurlu-harita-canli")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "ihbarlar" },
        () => sessizHaritaVerisiTazele()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "important_places" },
        () => sessizHaritaVerisiTazele()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "harita_noktalari" },
        () => sessizHaritaVerisiTazele()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "duyurular" },
        () => sessizDuyuruVerisiTazele()
      )
      .subscribe();

    let pollingId: ReturnType<typeof setInterval> | null = null;
    const pollingBaslat = () => {
      if (pollingId) return;
      pollingId = setInterval(sessizHaritaVerisiTazele, 60_000);
    };
    const pollingDurdur = () => {
      if (!pollingId) return;
      clearInterval(pollingId);
      pollingId = null;
    };

    if (typeof document === "undefined" || document.visibilityState === "visible") {
      pollingBaslat();
    }

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        sessizHaritaVerisiTazele();
        pollingBaslat();
      } else {
        pollingDurdur();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      pollingDurdur();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      supabase.removeChannel(realtimeKanal);
    };
  }, [aktifMahalle]);

  const canliIhbarlariTazele = () => {
    setAkisYukleniyor(true);
    createClient()
      .from("onayli_ihbarlar")
      .select("*")
      .eq("mahalle_id", aktifMahalle)
      .order("created_at", { ascending: false })
      .limit(40)
      .then(({ data, error }) => {
        if (!error && data) setCanliIhbarlar(data as OnayliIhbar[]);
        setAkisYukleniyor(false);
      });
  };

  useEffect(() => {
    if (sekme !== "harita" && sekme !== "kayip") return;
    let iptal = false;
    createClient()
      .from("onayli_ihbarlar")
      .select("*")
      .eq("mahalle_id", aktifMahalle)
      .order("created_at", { ascending: false })
      .limit(40)
      .then(({ data, error }) => {
        if (iptal || error || !data) return;
        setCanliIhbarlar(data as OnayliIhbar[]);
      });
    return () => {
      iptal = true;
    };
  }, [sekme, aktifMahalle]);

  const haritayiYenile = async () => {
    if (haritaYenileniyor) return;
    setHaritaYenileniyor(true);
    try {
      const supabase = createClient();
      const [haritaNoktaRes, noktaRes, ihbarRes, guncelEczaneler] = await Promise.all([
        supabase.from("harita_noktalari").select("*").eq("aktif_mi", true).eq("mahalle_id", aktifMahalle).order("ad"),
        supabase.from("important_places").select("*").eq("is_active", true).in("mahalle_id", [aktifMahalle, "ortak"]).order("name"),
        supabase.from("onayli_ihbarlar").select("*").eq("mahalle_id", aktifMahalle).order("created_at", { ascending: false }).limit(30),
        guncelEczaneleriGetir(),
      ]);
      if (haritaNoktaRes.data) setCanliNoktalar(haritaNoktaRes.data as HaritaNoktasi[]);
      if (noktaRes.data) setCanliOnemliNoktalar(noktaRes.data as ImportantPlace[]);
      if (ihbarRes.data) setCanliIhbarlar(ihbarRes.data as OnayliIhbar[]);
      if (guncelEczaneler.length > 0) {
        setCanliEczaneler(guncelEczaneler);
      }
      setHaritaYenileSayac((s) => s + 1);
    } catch {
      // ağ hatasında mevcut pinleri koru
    } finally {
      setHaritaYenileniyor(false);
    }
  };

  const konumuGor = (ihbarId: string) => {
    setGeldigiSekme(sekme === "ana" || sekme === "kayip" ? sekme : null);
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

  // "[GÖRÜLDÜ / BİLGİ]" bildirimlerini ana akışta ayrı kart olarak gösterme; ilgili ana ilanın altında tüm onaylı notları listele
  // Süresi dolan (bitis_zamani <= şimdi) veya 24 saati geçmiş çözülmüş bildirimleri istemci tarafında da anında gizle
  const aktifIhbarlar = canliIhbarlar.filter(
    (i) => !ihbarSuresiDolduMu(i.bitis_zamani, guncelMs) && cozulduGorunurMu(i, guncelMs)
  );
  const aktifHikayeler = hikayeler
    .filter((h) => !h.yayin_bitis || new Date(h.yayin_bitis).getTime() > guncelMs)
    .map((h) => {
      const yerel = hikayeSayaclari[h.id];
      return yerel ? { ...h, ...yerel } : h;
    });
  const gorulduKaynak = canliIhbarlar;

  // Mahalle Akışı: duyurular + onaylı ihbarlar (Görüldü bildirimleri hariç)
  const akis: AkisOgesi[] = [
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
    ...aktifIhbarlar
      .filter((i) => !gordumBilgisiMi(i.aciklama) && !duzeltmeTalebiMi(i.aciklama))
      .map((i) => ({
        key: `i-${i.id}`,
        kaynak: "ihbar" as const,
        duyuruKat: undefined as DuyuruKategori | undefined,
        isPinned: false,
        ihbarTur: (i.tur ?? "genel") as IhbarTuru,
        baslik: i.sokak_adi,
        aciklama: i.aciklama,
        gorsel: gorselleriGetir(i)[0] ?? null,
        gorselUrls: gorselleriGetir(i),
        gorselDurumu: i.gorsel_durumu,
        bitisZamani: i.bitis_zamani ?? null,
        zaman: i.created_at,
        link: null as string | null,
        yer: null as string | null,
        cozuldu: Boolean(i.cozuldu),
        ihbarId: i.id,
        enlem: i.enlem ?? null,
        boylam: i.boylam ?? null,
        telefon: i.paylasilan_iletisim ?? null,
        whatsappTel: i.whatsapp_tel ?? null,
        instagramKullanici: i.instagram_kullanici ?? null,
        sonGorulme: null as string | null,
        gorulduNotlari: ilanGordumNotlariBul(i, gorulduKaynak),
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
    if (akisFiltre === "kayip_hayvan") return o.ihbarTur === "kayip_hayvan" || o.ihbarTur === "bulunan_hayvan";
    if (akisFiltre === "bulunan_esya") return o.ihbarTur === "bulunan_esya" || o.ihbarTur === "kayip_esya";
    if (akisFiltre === "sahiplendirme") return o.ihbarTur === "sahiplendirme";
    if (akisFiltre === "trafik") return o.ihbarTur === "kaza" || o.ihbarTur === "trafik";
    if (akisFiltre === "etkinlik") return o.ihbarTur === "etkinlik";
    if (akisFiltre === "satilik_araniyor") return o.ihbarTur === "satilik_araniyor";
    if (akisFiltre === "genel") return o.ihbarTur === "genel";
    return true;
  });

  // Bildirimler sekmesi: onaylı bildirimler + kayip_ilan duyuruları
  const kayipListesi: KayipIlanOgesi[] = [
    ...aktifIhbarlar
      .filter((i) => (kayipBulunanMi(i.tur) || !i.tur || i.tur === "genel") && !gordumBilgisiMi(i.aciklama) && !duzeltmeTalebiMi(i.aciklama))
      .map((i) => ({
        key: `kb-${i.id}`,
        ihbarId: i.id as string | null,
        tur: (i.tur ?? "genel") as IhbarTuru,
        konum: i.sokak_adi,
        aciklama: i.aciklama,
        gorsel: gorselleriGetir(i)[0] ?? null,
        gorselUrls: gorselleriGetir(i),
        gorselDurumu: i.gorsel_durumu,
        bitisZamani: i.bitis_zamani ?? null,
        zaman: i.created_at,
        link: null as string | null,
        telefon: i.paylasilan_iletisim ?? null,
        whatsappTel: i.whatsapp_tel ?? null,
        instagramKullanici: i.instagram_kullanici ?? null,
        cozuldu: Boolean(i.cozuldu),
        enlem: i.enlem ?? null,
        boylam: i.boylam ?? null,
        sonGorulme: null as string | null,
        gorulduNotlari: ilanGordumNotlariBul(i, gorulduKaynak),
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
      if (kayipFiltre === "sahiplendirme") return item.tur === "sahiplendirme";
      if (kayipFiltre === "trafik") return item.tur === "kaza" || item.tur === "trafik";
      if (kayipFiltre === "etkinlik") return item.tur === "etkinlik";
      if (kayipFiltre === "satilik_araniyor") return item.tur === "satilik_araniyor";
      if (kayipFiltre === "genel") return item.tur === "genel";
      return true;
    });

  const gorunenEsnaf = esnaf
    .filter((x) => x.esnafta_goster !== false)
    .filter((x) => esnafFiltre === "tumu" || x.kategori === esnafFiltre);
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

  const heroEsnafIsletmeleri = esnafSisVeri.isletmeler.filter((e) =>
    esnafIsletmeHeroAktifMi(e, bugun)
  );
  const heroIsletmeMap = new Map<string, EsnafIsletme>();
  const heroEsnafKartlari: Esnaf[] = heroEsnafIsletmeleri.map((e) => {
    heroIsletmeMap.set(e.id, e);
    const kat = esnafSisVeri.kategoriler.find((k) => k.id === e.kategori_id);
    const esnafKart = {
      id: e.id,
      isletme_adi: e.ad,
      kategori: "diger" as EsnafKategori,
      kategori_adi: kat?.ad?.trim() || null,
      mahalle_id: aktifMahalle,
      telefon: e.telefon ?? "",
      whatsapp_no: e.whatsapp ?? null,
      adres: e.adres ?? null,
      instagram_url: e.instagram ?? null,
      web_sitesi: e.web_sitesi ?? null,
      aciklama: e.aciklama ?? null,
      sira_no: 0,
      aktif_mi: true,
      sponsorlu: Boolean(e.sponsorlu),
      sponsor_bitis: e.sponsor_bitis ?? null,
      siparis_url: e.siparis_url ?? null,
      kampanya_metni: e.kampanya_metni ?? null,
      gorsel_url: e.vitrin_gorseli_url ?? null,
      hero_goster: true,
      hero_bitis_tarihi: e.hero_bitis_tarihi ?? null,
      esnafta_goster: e.esnafta_goster !== false,
      created_at: e.olusturma_tarihi,
    };
    return esnafKart as Esnaf;
  });
  const birlesikHeroSponsorlar = [...heroEsnafKartlari, ...sponsorlar].slice(0, 5);

  const sponsorIncele = (s: Esnaf) => {
    const yeniIsletme = heroIsletmeMap.get(s.id);
    if (yeniIsletme) {
      setSeciliHeroIsletme(yeniIsletme);
      return;
    }
    esnafTiklaSay(s.id);
    setSeciliEsnaf(s);
  };

  const gorselHataIsaretle = (key: string) =>
    setKirikGorseller((prev) => ({ ...prev, [key]: true }));

  const kartAcikDegistir = (key: string, acik: boolean) =>
    setAcikAkisKartlar((prev) => ({ ...prev, [key]: acik }));

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const sekmeGecmisiRef = useRef<PortalSekme[]>([]);
  const oncekiSekmeRef = useRef<PortalSekme>(sekme);
  const sekmeGeriDonusRef = useRef(false);
  const portalModalGeriRef = useRef(false);
  const geriDurumRef = useRef({
    buyukGorsel: false,
    gordumHedef: false,
    seciliEsnaf: false,
    seciliAcilDuyuru: false,
    modalMod: false,
    hikayeEkleAcik: false,
    hikayeAcik: false,
    sekme: "ana" as PortalSekme,
  });

  const baskaModalAcik = Boolean(
    buyukGorsel || gordumHedef || seciliEsnaf || seciliAcilDuyuru || modalMod || hikayeEkleAcik
  );
  const modalGeriKorumaAktif = aktifHikayeIdx === null && baskaModalAcik;

  geriDurumRef.current = {
    buyukGorsel: Boolean(buyukGorsel),
    gordumHedef: Boolean(gordumHedef),
    seciliEsnaf: Boolean(seciliEsnaf),
    seciliAcilDuyuru: Boolean(seciliAcilDuyuru),
    modalMod: Boolean(modalMod),
    hikayeEkleAcik,
    hikayeAcik: aktifHikayeIdx !== null,
    sekme,
  };

  // Alt sekme geçmiş yığını (maks. 15 adım) + history.pushState eşleştirmesi
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onceki = oncekiSekmeRef.current;
    if (onceki === sekme) return;
    oncekiSekmeRef.current = sekme;
    if (sekmeGeriDonusRef.current) {
      sekmeGeriDonusRef.current = false;
      return;
    }
    const yigin = sekmeGecmisiRef.current;
    if (yigin[yigin.length - 1] !== onceki) {
      yigin.push(onceki);
      if (yigin.length > 15) yigin.shift();
    }
    try {
      window.history.pushState({ portalSekme: sekme }, "");
    } catch {
      // yoksay
    }
  }, [sekme]);

  // Açık modal için tek sanal geri adımı
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (modalGeriKorumaAktif && !portalModalGeriRef.current) {
      try {
        window.history.pushState({ portalModal: true }, "");
        portalModalGeriRef.current = true;
      } catch {
        // yoksay
      }
    } else if (!modalGeriKorumaAktif) {
      portalModalGeriRef.current = false;
    }
  }, [modalGeriKorumaAktif]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onPopState = () => {
      if (typeof document !== "undefined" && document.body.dataset.haberModalAcik === "1") {
        return;
      }
      const d = geriDurumRef.current;
      if (d.hikayeAcik) {
        return;
      }
      if (d.buyukGorsel) {
        portalModalGeriRef.current = false;
        setBuyukGorsel(null);
      } else if (d.gordumHedef) {
        portalModalGeriRef.current = false;
        gordumModalSwipe.dismiss();
      } else if (d.seciliEsnaf) {
        portalModalGeriRef.current = false;
        setSeciliEsnaf(null);
      } else if (d.seciliAcilDuyuru) {
        portalModalGeriRef.current = false;
        acilModalKapat();
      } else if (d.modalMod) {
        portalModalGeriRef.current = false;
        formModalSwipe.dismiss();
      } else if (d.hikayeEkleAcik) {
        portalModalGeriRef.current = false;
        setHikayeEkleAcik(false);
      } else if (sekmeGecmisiRef.current.length > 0) {
        const hedefSekme = sekmeGecmisiRef.current.pop()!;
        sekmeGeriDonusRef.current = true;
        setOdakIlanId(null);
        setOdakEczaneId(null);
        setVurgulananIlanId(null);
        setSekme(hedefSekme);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else if (d.sekme !== "ana") {
        sekmeGeriDonusRef.current = true;
        setOdakIlanId(null);
        setOdakEczaneId(null);
        setVurgulananIlanId(null);
        setSekme("ana");
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => {
      window.removeEventListener("popstate", onPopState);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onMainTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    if (e.touches.length !== 1) {
      touchStartRef.current = null;
      return;
    }
    if (
      seciliAcilDuyuru ||
      modalMod ||
      gordumHedef ||
      buyukGorsel ||
      seciliEsnaf ||
      aktifHikayeIdx !== null ||
      hikayeEkleAcik
    ) {
      touchStartRef.current = null;
      return;
    }
    const touch = e.touches[0];
    if (touch.clientX <= 16 || touch.clientX >= window.innerWidth - 16) {
      touchStartRef.current = null;
      return;
    }
    if (yatayKaydirilabilirMi(e.target)) {
      touchStartRef.current = null;
      return;
    }
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const onMainTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || e.changedTouches.length !== 1) return;
    const touch = e.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.2) return;

    const mevcutIdx = SEKME_SIRASI.indexOf(sekme);
    if (mevcutIdx === -1) return;
    const hedefIdx = dx < 0 ? mevcutIdx + 1 : mevcutIdx - 1;
    if (hedefIdx < 0 || hedefIdx >= SEKME_SIRASI.length) return;

    const yeniSekme = SEKME_SIRASI[hedefIdx];
    if (yeniSekme !== "harita") {
      setOdakIlanId(null);
      setOdakEczaneId(null);
    }
    setVurgulananIlanId(null);
    setSekme(yeniSekme);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <>
      <main
        onTouchStart={onMainTouchStart}
        onTouchEnd={onMainTouchEnd}
        onTouchCancel={() => {
          touchStartRef.current = null;
        }}
        style={sekme === "harita" ? { height: `calc(100dvh - ${haritaHeaderH}px)` } : undefined}
        className={
          sekme === "harita"
            ? "flex flex-col overflow-hidden px-3 pb-[calc(67px+env(safe-area-inset-bottom))] touch-pan-y"
            : "min-h-[calc(100dvh-140px)] px-4 pb-36 touch-pan-y"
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
          <AnaSayfaSekmesi
            hikayeler={aktifHikayeler}
            onHikayeAc={(idx) => setAktifHikayeIdx(idx)}
            onHikayeEkleAc={() => setHikayeEkleAcik(true)}
            acilDuyurular={acilDuyurular}
            okunanDuyurular={okunanDuyurular}
            duraklatModalAcik={Boolean(seciliAcilDuyuru)}
            aktifSekmeAna={sekme === "ana"}
            onAcilDuyuruAc={(d) => {
              duyuruOkunduIsaretle(d.id);
              setSeciliAcilDuyuru(d);
            }}
            haberler={haberler}
            ozelKart={ozelKart}
            sponsorlar={birlesikHeroSponsorlar}
            onSponsorIncele={sponsorIncele}
            akisFiltre={akisFiltre}
            onAkisFiltreDegistir={setAkisFiltre}
            gorunenAkis={gorunenAkis}
            yukleniyor={akisYukleniyor}
            acikAkisKartlar={acikAkisKartlar}
            onAcikAkisKartDegistir={kartAcikDegistir}
            kirikGorseller={kirikGorseller}
            onGorselHata={gorselHataIsaretle}
            onBuyukGorsel={setBuyukGorsel}
            onKonumuGor={konumuGor}
            onGordumAc={setGordumHedef}
            vurgulananIlanId={vurgulananIlanId}
            onVurguTemizle={() => setVurgulananIlanId(null)}
            guncelMs={guncelMs}
            canliEczaneler={canliEczaneler}
            eczaneIdx={eczaneIdx}
            onSonrakiEczane={() => setEczaneIdx((i) => (i + 1) % canliEczaneler.length)}
            aktifEczane={aktifEczane}
            aktifMahalle={aktifMahalle}
            onEczaneHaritadaGor={(eczaneId) => {
              setOdakIlanId(null);
              setOdakEczaneId(eczaneId);
              setSekme("harita");
            }}
          />
        )}

        {/* ==================== 2. HARİTA SEKMESİ ==================== */}
        {sekme === "harita" && (
          <div className="mt-3 flex min-h-0 flex-1 flex-col overflow-hidden">
            <div className="mb-2 flex shrink-0 items-center justify-between gap-2">
              <h2 className="min-w-0 truncate text-xs font-semibold uppercase tracking-[0.08em] text-[#1e3d32] sm:text-[13px] dark:text-emerald-300">
                Mahalle Haritası
              </h2>
              <div className="flex shrink-0 items-center gap-1.5">
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 sm:px-3 sm:py-1 sm:text-sm dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300">
                  <span className="relative flex h-2 w-2 shrink-0 sm:h-2.5 sm:w-2.5" aria-hidden="true">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500 sm:h-2.5 sm:w-2.5" />
                  </span>
                  Canlı
                </span>
                <span className="text-xs font-semibold text-slate-400 dark:text-stone-500" aria-hidden="true">·</span>
                <span className="whitespace-nowrap text-[11px] font-medium text-slate-500">
                  {haritaPinSayisi ?? canliNoktalar.length + canliOnemliNoktalar.length} nokta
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
                aktifMahalle={aktifMahalle}
                noktalar={canliNoktalar}
                onemliNoktalar={canliOnemliNoktalar}
                nobetciEczaneler={canliEczaneler}
                ihbarlar={aktifIhbarlar}
                esnaflar={esnaf}
                onEsnafSec={setSeciliEsnaf}
                odakIlanId={odakIlanId}
                geldigiSekme={geldigiSekme}
                odakEczaneId={odakEczaneId}
                onPinSayisi={setHaritaPinSayisi}
                yenileAnahtari={haritaYenileSayac}
                secimSifirlaAnahtari={haritaSecimSifirla}
                onHizliIlanBaslat={(veri) => {
                  setHizliIlanOnDoldur(veri);
                  setModalMod("kayip");
                }}
                onOdakTemizle={() => {
                  setOdakIlanId(null);
                  setOdakEczaneId(null);
                  setGeldigiSekme(null);
                }}
                onDuzeltmeBildir={(i) => {
                  if (i.tur === "kaza" || i.tur === "trafik" || i.tur === "etkinlik") {
                    setGordumHedef({
                      key: `kb-${i.id}`,
                      konum: i.sokak_adi,
                      tur: i.tur,
                      ozet: i.aciklama,
                    });
                  }
                }}
                onIlanaGit={(i, kaynak) => {
                  setOdakIlanId(null);
                  setGeldigiSekme(null);
                  setVurgulananIlanId(i.id);
                  setAcikAkisKartlar((prev) => ({
                    ...prev,
                    [`kb-${i.id}`]: true,
                    [`ihbar-${i.id}`]: true,
                  }));
                  if (kaynak === "ana") {
                    setAkisFiltre("tumu");
                    setSekme("ana");
                  } else {
                    setKayipFiltre("tumu");
                    setSekme("kayip");
                  }
                }}
                tamEkran
              />
            </div>
          </div>
        )}

        {/* ==================== 3. KAYIP & BULUNAN SEKMESİ ==================== */}
        {sekme === "kayip" && (
          <KayipBulunanSekmesi
            kayipFiltre={kayipFiltre}
            onKayipFiltreDegistir={setKayipFiltre}
            kayipListesi={kayipListesi}
            onIlanEkleAc={() => setModalMod("kayip")}
            guncelMs={guncelMs}
            acikAkisKartlar={acikAkisKartlar}
            onAcikAkisKartDegistir={kartAcikDegistir}
            kirikGorseller={kirikGorseller}
            onGorselHata={gorselHataIsaretle}
            onBuyukGorsel={setBuyukGorsel}
            onKonumuGor={konumuGor}
            onGordumAc={setGordumHedef}
            vurgulananIlanId={vurgulananIlanId}
            onVurguTemizle={() => setVurgulananIlanId(null)}
            aktifMahalle={aktifMahalle}
          />
        )}

        {/* ==================== 4. ESNAF REHBERİ SEKMESİ ==================== */}
        {sekme === "esnaf" && (
          <EsnafSekmesi
            aktifMahalle={aktifMahalle}
            esnafFiltre={esnafFiltre}
            onEsnafFiltreDegistir={setEsnafFiltre}
            gorunenEsnaf={gorunenEsnaf}
            sponsorluEsnaf={sponsorluEsnaf}
            standartEsnaf={standartEsnaf}
            kirikGorseller={kirikGorseller}
            onGorselHata={gorselHataIsaretle}
            onEsnafSec={setSeciliEsnaf}
            esnafRehberiBos={esnaf.length === 0}
          />
        )}

        {/* ==================== 5. DUYURULAR SEKMESİ ==================== */}
        {sekme === "duyurular" && (
          <DuyurularSekmesi
            aktifMahalle={aktifMahalle}
            duyurularBolumRef={duyurularBolumRef}
            duyuruFiltre={duyuruFiltre}
            onDuyuruFiltreDegistir={setDuyuruFiltre}
            gorunenDuyuru={gorunenDuyuru}
            okunanDuyurular={okunanDuyurular}
            onDuyuruOkunduIsaretle={duyuruOkunduIsaretle}
            guncelMs={guncelMs}
            kirikGorseller={kirikGorseller}
            onGorselHata={gorselHataIsaretle}
            odakDuyuruId={odakDuyuruId}
          />
        )}
        </div>
      </main>

      {/* Yüzen Aksiyon Butonu (FAB) — Yalnızca Ana Sayfa sekmesinde görünür */}
      {sekme === "ana" && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[calc(84px+env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-lg justify-end px-4">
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

      {/* Yüzen Aksiyon Butonu (FAB) — Yalnızca Bildirimler sekmesinde görünür */}
      {sekme === "kayip" && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[calc(84px+env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-lg justify-end px-4">
          <button
            type="button"
            onClick={() => setModalMod("kayip")}
            className="pointer-events-auto inline-flex h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#EA580C]/40 bg-[#EA580C]/85 px-4 text-xs font-bold text-white shadow-[0_6px_18px_rgba(234,88,12,0.38)] backdrop-blur-md transition-all duration-200 hover:scale-105 hover:bg-[#EA580C]/95 hover:shadow-xl active:scale-95"
          >
            <Plus size={16} /> Bildirim Yap
          </button>
        </div>
      )}

      {/* Acil Duyuru Detay Modalı */}
      {seciliAcilDuyuru && acilModalMounted && (
        <div
          style={{
            transition: "opacity 400ms ease",
            opacity: acilModalActive ? 1 : 0,
          }}
          className="fixed inset-0 z-[3000] flex items-center justify-center bg-black/60 p-4 sm:backdrop-blur-sm"
          onClick={acilModalKapat}
        >
          <article
            role="dialog"
            aria-modal="true"
            style={{
              transition:
                "opacity 450ms cubic-bezier(0.16, 1, 0.3, 1), transform 450ms cubic-bezier(0.16, 1, 0.3, 1)",
              opacity: acilModalActive ? 1 : 0,
              transform: acilModalActive ? "scale(1)" : "scale(0.92)",
            }}
            className="flex max-h-[85vh] w-full max-w-md flex-col overflow-y-auto rounded-3xl border border-[#EAE5DC] bg-[#FAF8F5] text-stone-900 shadow-2xl [scrollbar-gutter:stable] dark:border-white/10 dark:bg-[#16221C] dark:text-[#FAF8F5]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="shrink-0 border-b border-[#EAE5DC]/60 px-5 pb-3 pt-4 dark:border-white/10">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-100 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-red-700">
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
                  onClick={acilModalKapat}
                  aria-label="Kapat"
                  className="shrink-0 rounded-full bg-white p-2 text-[#1B4332] shadow-sm backdrop-blur-sm dark:border dark:border-white/15 dark:bg-black/55 dark:text-white dark:hover:bg-black/75"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <div data-sheet-body="true" className="flex-1 overflow-y-auto px-5 pb-6 pr-4 pt-4 [scrollbar-gutter:stable]">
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

              {seciliAcilDuyuru.instagram_url && guvenliDisUrl(seciliAcilDuyuru.instagram_url) && (
                <a
                  href={guvenliDisUrl(seciliAcilDuyuru.instagram_url)!}
                  target="_blank"
                  rel="noopener noreferrer"
                  draggable={false}
                  onContextMenu={(e) => e.preventDefault()}
                  onClick={(e) => {
                    instagramUygulamasindaAc(e, guvenliDisUrl(seciliAcilDuyuru.instagram_url)!, seciliAcilDuyuru.instagram_url);
                    if (!e.defaultPrevented) disBaglantiTikla(e, seciliAcilDuyuru.instagram_url);
                  }}
                  className="mt-4 flex w-full select-none [-webkit-touch-callout:none] items-center justify-center gap-2 rounded-full bg-[#1B4332] py-2.5 text-xs font-bold text-white shadow-sm transition active:scale-95"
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
        <div className="pointer-events-auto fixed inset-0 z-[3000] flex items-end justify-center overscroll-none">
          <div
            aria-hidden="true"
            style={formModalSwipe.backdropStyle}
            className="fixed inset-0 bg-black/50"
            onClick={formModalSwipe.dismiss}
          />
          <div
            {...formModalSwipe.sheetProps}
            className="relative z-10 max-h-[92vh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-t-3xl bg-[#FAF8F5] p-4 pb-8 pr-3 shadow-2xl [scrollbar-gutter:stable]"
            onClick={(e) => e.stopPropagation()}
          >
            <DragHandle onClick={formModalSwipe.handleClick} />
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-[#1B4332]">
                  {modalMod === "kayip" ? "Bildirim Yap" : "Mahallende Ne Var?"}
                </h2>
                <p className="text-xs text-slate-500">
                  {modalMod === "kayip"
                    ? "Kaza ve trafik bildirimleri anında, diğerleri onay sonrası yayınlanır."
                    : "Yönetici onayından sonra otomatik yayınlanır."}
                </p>
              </div>
              <button
                type="button"
                onClick={formModalSwipe.dismiss}
                aria-label="Kapat"
                className="rounded-full bg-white p-2 text-[#1B4332] shadow-sm backdrop-blur-sm transition-transform duration-200 active:scale-95 dark:border dark:border-white/15 dark:bg-black/55 dark:text-white dark:hover:bg-black/75"
              >
                <X size={18} />
              </button>
            </div>
            <IhbarForm
              varsayilanTur={hizliIlanOnDoldur?.tur ?? null}
              sadeceKayipBulunan={modalMod === "kayip"}
              varsayilanSokak={hizliIlanOnDoldur?.sokakAdi}
              varsayilanEnlem={hizliIlanOnDoldur?.enlem ?? null}
              varsayilanBoylam={hizliIlanOnDoldur?.boylam ?? null}
              aktifMahalle={aktifMahalle}
              onKayitBasarili={() => {
                setHaritaSecimSifirla((n) => n + 1);
                canliIhbarlariTazele();
              }}
              onBasariliKapat={formModalSwipe.dismiss}
              onBelediyeAc={() => {
                setModalMod(null);
                setBelediyeModalAcik(true);
              }}
            />
          </div>
        </div>
      )}

      <BelediyeTalepModal
        isOpen={belediyeModalAcik}
        onClose={() => setBelediyeModalAcik(false)}
        aktifMahalle={aktifMahalle}
      />

      {seciliHeroIsletme && (
        <EsnafIsletmeDetayModal
          isletme={seciliHeroIsletme}
          kategori={esnafSisVeri.kategoriler.find((k) => k.id === seciliHeroIsletme.kategori_id) ?? null}
          bolge={esnafSisVeri.bolgeler.find((b) => b.id === seciliHeroIsletme.bolge_id) ?? null}
          onKapat={() => setSeciliHeroIsletme(null)}
        />
      )}

      {/* "Gördüm / Haber Ver" Hızlı Geri Bildirim Modalı */}
      {gordumHedef && (
        <div className="pointer-events-auto fixed inset-0 z-[3200] flex items-end justify-center overscroll-none sm:items-center sm:p-3">
          <div
            aria-hidden="true"
            style={gordumModalSwipe.backdropStyle}
            className="fixed inset-0 bg-black/50"
            onClick={gordumModalSwipe.dismiss}
          />
          <div
            {...gordumModalSwipe.sheetProps}
            role="dialog"
            aria-modal="true"
            aria-label={gordumModalBasligi(gordumHedef.tur)}
            className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-t-3xl border border-[#EAE5DC] bg-[#FAF8F5] p-4 pb-8 pr-3 shadow-2xl [scrollbar-gutter:stable] sm:rounded-3xl sm:pb-4 dark:border-white/10 dark:bg-[#16221C] dark:text-[#FAF8F5]"
            onClick={(e) => e.stopPropagation()}
          >
            <DragHandle onClick={gordumModalSwipe.handleClick} className="sm:hidden" />
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-[#1B4332] dark:text-[#FAF8F5]">{gordumModalBasligi(gordumHedef.tur)}</h2>
                <p className="mt-0.5 text-sm leading-snug text-slate-600 dark:text-stone-300">
                  {gordumHedef.tur === "sahiplendirme"
                    ? "Mesajınız yöneticiye iletilir, ilan sahibiyle dönüş yapılır."
                    : "Notunuz yönetici paneline iletilir."}
                </p>
              </div>
              <button
                type="button"
                onClick={gordumModalSwipe.dismiss}
                aria-label="Kapat"
                className="rounded-full bg-white p-2 text-[#1B4332] shadow-sm backdrop-blur-sm transition-transform duration-200 active:scale-95 dark:border dark:border-white/15 dark:bg-black/55 dark:text-white dark:hover:bg-black/75"
              >
                <X size={18} />
              </button>
            </div>
            <GordumForm key={gordumHedef.key} hedef={gordumHedef} aktifMahalle={aktifMahalle} onBasariliKapat={gordumModalSwipe.dismiss} />
          </div>
        </div>
      )}

      {/* Fotoğraf Tam Ekran / Lightbox Modalı */}
      <LightboxModal
        url={buyukGorsel?.url ?? null}
        urls={buyukGorsel?.urls}
        alt={buyukGorsel?.baslik}
        onKapat={() => setBuyukGorsel(null)}
      />

      {/* İşletme Detay Modalı */}
      {seciliEsnaf && (
        <EsnafDetayModal
          aktifMahalle={aktifMahalle}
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
          hikayeler={aktifHikayeler}
          baslangicIdx={aktifHikayeIdx}
          onKapat={() => setAktifHikayeIdx(null)}
          onSayacGuncelle={(hikayeId, alan, yeniDeger) => {
            setHikayeSayaclari((prev) => ({
              ...prev,
              [hikayeId]: {
                ...prev[hikayeId],
                [alan]: yeniDeger,
              },
            }));
          }}
        />
      )}

      {/* Hikaye Gönderme Modalı */}
      {hikayeEkleAcik && <HikayeEkleModal aktifMahalle={aktifMahalle} onKapat={() => setHikayeEkleAcik(false)} />}

      {/* 5 Sekmeli Sabit Alt Menü */}
      <BottomNav
        aktif={sekme}
        onDegistir={(s) => {
          if (s !== "harita") {
            setOdakIlanId(null);
            setOdakEczaneId(null);
          }
          setVurgulananIlanId(null);
          setSekme(s);
        }}
      />
    </>
  );
}
