"use client";

// DOKUNULMAZ (MASTER_SPEC): Eksen kilitli yatay hikaye geçişi (eksenRef, 260ms çıkış), aşağı sürükleyerek kapatma (swipe-down), min-h-0 / shrink-0 alt aksiyon-link çubuğu ve safe-area boşluğu korunur.
// Açıkça istenmedikçe değiştirme, yeniden formatlama veya sadeleştirme yapma.

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Clock, ExternalLink, Eye, Heart, MapPin, MessageCircle, Phone, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { kalanSureMetni, utmEkle, waLink, type MahalleHikayesi } from "@/lib/types";
import { disBaglantiTikla, guvenliDisUrl } from "@/lib/disBaglanti";
import { useScrollLock } from "@/lib/scrollLock";

const HIKAYE_SURESI_MS = 5000;
const SWIPE_ESIK_PX = 60;
const SWIPE_DOWN_ESIK_PX = 100;
const BEGENI_STORAGE_KEY = "bulgurlu_mahalle_hikaye_begeniler";
const GORUNTULEME_STORAGE_KEY = "goruntulenen_mahalle_hikayeleri";

/**
 * Instagram Stories tarzı tam ekran geçişli hikaye oynatıcısı.
 * - Üstte segmentli ilerleme çubukları (her hikaye 5 sn)
 * - Sol %35 önceki, sağ %65 sonraki hikaye
 * - Sağa kaydırma (>50px): önceki hikaye veya ilk hikayedeyse modalı kapat
 * - Sola kaydırma (>50px): sonraki hikaye veya son hikayedeyse modalı kapat
 * - Tarayıcı geri çıkışını engeller (overscroll-behavior-x: none + pushState/popstate)
 * - Basılı tutunca duraklar, bırakınca devam eder
 */
export default function HikayeViewerModal({
  hikayeler,
  baslangicIdx,
  onKapat,
  onSayacGuncelle,
}: {
  hikayeler: MahalleHikayesi[];
  baslangicIdx: number;
  onKapat: () => void;
  onSayacGuncelle?: (
    hikayeId: string,
    alan: "begeni_sayisi" | "goruntuleme_sayisi",
    yeniDeger: number
  ) => void;
}) {
  useScrollLock(true);
  const [idx, setIdx] = useState(() =>
    Math.min(Math.max(0, baslangicIdx), Math.max(0, hikayeler.length - 1))
  );
  const [ilerleme, setIlerleme] = useState(0); // 0..1 arası
  const [duraklatildi, setDuraklatildi] = useState(false);
  const [suruklemeX, setSuruklemeX] = useState(0);
  const [suruklemeY, setSuruklemeY] = useState(0);
  const [surukleniyor, setSurukleniyor] = useState(false);
  const [cikisYon, setCikisYon] = useState<"left" | "right" | "down" | null>(null);
  const [scale, setScale] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoomAktif, setZoomAktif] = useState(false);
  const [kapaniyor, setKapaniyor] = useState(false);
  const [begenilenler, setBegenilenler] = useState<Record<string, boolean>>({});
  const [begeniSayilari, setBegeniSayilari] = useState<Record<string, number>>({});
  const [goruntulemeSayilari, setGoruntulemeSayilari] = useState<Record<string, number>>({});

  const gecenRef = useRef(0);
  const basimZamaniRef = useRef(0);
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const eksenRef = useRef<"horizontal" | "vertical" | null>(null);
  const cikisTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const kapanisTimerRef = useRef<number | null>(null);
  const islemdeRef = useRef<Record<string, boolean>>({});
  const goruntulendiRef = useRef<Record<string, boolean>>({});
  const poppedRef = useRef(false);
  const onKapatRef = useRef(onKapat);
  onKapatRef.current = onKapat;
  const onSayacGuncelleRef = useRef(onSayacGuncelle);
  onSayacGuncelleRef.current = onSayacGuncelle;

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const imgBoxRef = useRef<HTMLDivElement | null>(null);
  const scaleRef = useRef(1);
  const panRef = useRef({ x: 0, y: 0 });
  const pinchBasRef = useRef<{ dist: number; startScale: number } | null>(null);
  const panBasRef = useRef<{ x: number; y: number; startX: number; startY: number; moved: boolean } | null>(null);
  const sonTapRef = useRef<{ time: number; x: number; y: number } | null>(null);

  const sinirliPan = useCallback((nx: number, ny: number, s: number) => {
    if (s <= 1) return { x: 0, y: 0 };
    const rect = imgBoxRef.current?.getBoundingClientRect();
    const maxX = ((rect?.width ?? window.innerWidth) * (s - 1)) / 2;
    const maxY = ((rect?.height ?? window.innerHeight) * (s - 1)) / 2;
    return {
      x: Math.max(-maxX, Math.min(maxX, nx)),
      y: Math.max(-maxY, Math.min(maxY, ny)),
    };
  }, []);

  const zoomSifirla = useCallback(() => {
    scaleRef.current = 1;
    panRef.current = { x: 0, y: 0 };
    pinchBasRef.current = null;
    panBasRef.current = null;
    setZoomAktif(false);
    setScale(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const ciftDokunZoom = useCallback(
    (clientX: number, clientY: number) => {
      if (scaleRef.current > 1.05) {
        zoomSifirla();
        return;
      }
      const yeniScale = 2;
      scaleRef.current = yeniScale;
      setScale(yeniScale);
      const rect = imgBoxRef.current?.getBoundingClientRect();
      if (rect) {
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const sinirli = sinirliPan((cx - clientX) * (yeniScale - 1), (cy - clientY) * (yeniScale - 1), yeniScale);
        panRef.current = sinirli;
        setPan(sinirli);
      } else {
        panRef.current = { x: 0, y: 0 };
        setPan({ x: 0, y: 0 });
      }
    },
    [sinirliPan, zoomSifirla]
  );

  useEffect(() => {
    return () => {
      if (cikisTimerRef.current) clearTimeout(cikisTimerRef.current);
      if (tapTimerRef.current) clearTimeout(tapTimerRef.current);
      if (kapanisTimerRef.current !== null) window.clearTimeout(kapanisTimerRef.current);
      zoomSifirla();
    };
  }, [zoomSifirla]);

  const kapatBaslat = useCallback(() => {
    if (kapaniyor) return;
    if (kapanisTimerRef.current !== null) {
      window.clearTimeout(kapanisTimerRef.current);
    }
    const azaltilmis =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (azaltilmis) {
      setKapaniyor(false);
      onKapatRef.current();
      return;
    }
    setKapaniyor(true);
    kapanisTimerRef.current = window.setTimeout(() => {
      kapanisTimerRef.current = null;
      setKapaniyor(false);
      onKapatRef.current();
    }, 350);
  }, [kapaniyor]);

  const aktif = hikayeler[idx];

  const sonraki = useCallback(() => {
    if (idx + 1 >= hikayeler.length) {
      kapatBaslat();
    } else {
      gecenRef.current = 0;
      setIlerleme(0);
      setIdx((i) => i + 1);
    }
  }, [idx, hikayeler.length, kapatBaslat]);

  const onceki = useCallback(() => {
    gecenRef.current = 0;
    setIlerleme(0);
    setIdx((i) => (i > 0 ? i - 1 : 0));
  }, []);

  // Tarayıcı geri çıkışını ve yatay overscroll kaymasını engelle
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const eskiHtmlOverscroll = html.style.overscrollBehaviorX;
    const eskiBodyOverscroll = body.style.overscrollBehaviorX;

    html.style.overscrollBehaviorX = "none";
    body.style.overscrollBehaviorX = "none";

    poppedRef.current = false;
    window.history.pushState({ hikayeAcik: true }, "");

    const onPopState = () => {
      poppedRef.current = true;
      onKapatRef.current();
    };
    window.addEventListener("popstate", onPopState);

    return () => {
      html.style.overscrollBehaviorX = eskiHtmlOverscroll;
      body.style.overscrollBehaviorX = eskiBodyOverscroll;
      window.removeEventListener("popstate", onPopState);
      if (!poppedRef.current && window.history.state?.hikayeAcik) {
        window.history.back();
      }
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") kapatBaslat();
      else if (e.key === "ArrowRight") sonraki();
      else if (e.key === "ArrowLeft") onceki();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [kapatBaslat, sonraki, onceki]);

  useEffect(() => {
    try {
      const ham = localStorage.getItem(BEGENI_STORAGE_KEY);
      if (ham) {
        const parsed = JSON.parse(ham);
        if (parsed && typeof parsed === "object") {
          setBegenilenler(parsed as Record<string, boolean>);
        }
      }
    } catch {
      // yoksay
    }
    try {
      const hamGor = localStorage.getItem(GORUNTULEME_STORAGE_KEY);
      if (hamGor) {
        const parsed = JSON.parse(hamGor);
        if (Array.isArray(parsed)) {
          const map: Record<string, boolean> = {};
          for (const id of parsed) {
            if (typeof id === "string") map[id] = true;
          }
          goruntulendiRef.current = map;
        } else if (parsed && typeof parsed === "object") {
          goruntulendiRef.current = parsed as Record<string, boolean>;
        }
      }
    } catch {
      // yoksay
    }
  }, []);

  const aktifId = aktif?.id ?? null;

  useEffect(() => {
    if (!aktifId || kapaniyor || goruntulendiRef.current[aktifId]) return;

    const timer = window.setTimeout(async () => {
      if (goruntulendiRef.current[aktifId]) return;
      goruntulendiRef.current[aktifId] = true;
      try {
        localStorage.setItem(
          GORUNTULEME_STORAGE_KEY,
          JSON.stringify(Object.keys(goruntulendiRef.current))
        );
      } catch {
        // yoksay
      }
      try {
        const { data, error } = await createClient().rpc("increment_mahalle_hikaye_goruntuleme", {
          p_hikaye_id: aktifId,
        });
        if (!error && typeof data === "number") {
          setGoruntulemeSayilari((prev) => ({ ...prev, [aktifId]: data }));
          onSayacGuncelleRef.current?.(aktifId, "goruntuleme_sayisi", data);
        }
      } catch {
        // RPC henüz kurulmamışsa veya ağ hatası olursa sessizce geç
      }
    }, 1500);

    return () => window.clearTimeout(timer);
  }, [aktifId, kapaniyor]);

  // Hikaye değiştiğinde sayacı ve yakınlaştırmayı sıfırla
  useEffect(() => {
    gecenRef.current = 0;
    setIlerleme(0);
    zoomSifirla();
  }, [idx, zoomSifirla]);

  // Tarayıcının yerleşik pinch-zoom hareketini engelle
  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    const onNativeTouch = (e: TouchEvent) => {
      if (e.touches.length >= 2) e.preventDefault();
    };
    const onGesture = (e: Event) => e.preventDefault();
    el.addEventListener("touchstart", onNativeTouch, { passive: false });
    el.addEventListener("touchmove", onNativeTouch, { passive: false });
    el.addEventListener("gesturestart", onGesture, { passive: false });
    el.addEventListener("gesturechange", onGesture, { passive: false });
    return () => {
      el.removeEventListener("touchstart", onNativeTouch);
      el.removeEventListener("touchmove", onNativeTouch);
      el.removeEventListener("gesturestart", onGesture);
      el.removeEventListener("gesturechange", onGesture);
    };
  }, []);

  // Sekme/uygulama arka plana alınırsa duraklatma kilidini temizle
  useEffect(() => {
    const temizle = () => {
      touchStartXRef.current = null;
      touchStartYRef.current = null;
      eksenRef.current = null;
      pinchBasRef.current = null;
      panBasRef.current = null;
      setZoomAktif(false);
      setSurukleniyor(false);
      setSuruklemeX(0);
      setSuruklemeY(0);
      setDuraklatildi(false);
    };
    const onVisibility = () => {
      if (document.hidden) temizle();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", temizle);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", temizle);
    };
  }, []);

  // 5 saniyelik akıcı zamanlayıcı (duraklatılınca veya yakınlaştırılınca dondurulur)
  useEffect(() => {
    if (!aktif || duraklatildi || scale > 1 || kapaniyor) return;
    let frameId = 0;
    let sonTs = performance.now();

    const adim = (ts: number) => {
      const dt = ts - sonTs;
      sonTs = ts;
      gecenRef.current += dt;
      const oran = Math.min(1, gecenRef.current / HIKAYE_SURESI_MS);
      setIlerleme(oran);
      if (oran >= 1) {
        sonraki();
        return;
      }
      frameId = requestAnimationFrame(adim);
    };

    frameId = requestAnimationFrame(adim);
    return () => cancelAnimationFrame(frameId);
  }, [aktif, duraklatildi, scale, kapaniyor, sonraki]);

  if (!aktif || typeof document === "undefined") return null;

  const begendi = Boolean(begenilenler[aktif.id]);
  const begeniSayisi = begeniSayilari[aktif.id] ?? (aktif.begeni_sayisi ?? 0);
  const goruntulemeSayisi =
    goruntulemeSayilari[aktif.id] ?? (aktif.goruntuleme_sayisi ?? 0);

  const begeniDegistir = async (hikaye: MahalleHikayesi) => {
    if (islemdeRef.current[hikaye.id]) return;
    islemdeRef.current[hikaye.id] = true;

    const oncekiBegendi = Boolean(begenilenler[hikaye.id]);
    const delta = oncekiBegendi ? -1 : 1;
    const mevcutSayi = begeniSayilari[hikaye.id] ?? (hikaye.begeni_sayisi ?? 0);
    const yeniSayi = Math.max(0, mevcutSayi + delta);

    setBegenilenler((prev) => {
      const guncel = { ...prev, [hikaye.id]: !oncekiBegendi };
      if (!guncel[hikaye.id]) delete guncel[hikaye.id];
      try {
        localStorage.setItem(BEGENI_STORAGE_KEY, JSON.stringify(guncel));
      } catch {
        // yoksay
      }
      return guncel;
    });
    setBegeniSayilari((prev) => ({ ...prev, [hikaye.id]: yeniSayi }));
    onSayacGuncelleRef.current?.(hikaye.id, "begeni_sayisi", yeniSayi);

    try {
      const { data, error } = await createClient().rpc("mahalle_hikaye_begeni_guncelle", {
        p_hikaye_id: hikaye.id,
        p_delta: delta,
      });
      if (error) throw error;
      if (typeof data === "number") {
        setBegeniSayilari((prev) => ({ ...prev, [hikaye.id]: data }));
        onSayacGuncelleRef.current?.(hikaye.id, "begeni_sayisi", data);
      }
    } catch {
      setBegenilenler((prev) => {
        const geri = { ...prev, [hikaye.id]: oncekiBegendi };
        if (!oncekiBegendi) delete geri[hikaye.id];
        try {
          localStorage.setItem(BEGENI_STORAGE_KEY, JSON.stringify(geri));
        } catch {
          // yoksay
        }
        return geri;
      });
      setBegeniSayilari((prev) => ({ ...prev, [hikaye.id]: mevcutSayi }));
      onSayacGuncelleRef.current?.(hikaye.id, "begeni_sayisi", mevcutSayi);
    } finally {
      islemdeRef.current[hikaye.id] = false;
    }
  };

  const wa = waLink(aktif.whatsapp_no);
  const waMesaj = encodeURIComponent(
    `Merhaba, Bulgurlu Mahallesi hikayeniz ("${aktif.baslik}") üzerinden ulaşıyorum.`
  );
  const konumTemiz = aktif.konum?.trim() || "";
  const konumLinkMi = /^https?:\/\//i.test(konumTemiz);
  const konumHref = konumLinkMi
    ? konumTemiz
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(konumTemiz)}`;

  // Mobil dokunma (Pinch-to-zoom / Pan / Double-tap + Swipe Right / Left / Down + Tap)
  const onTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (cikisYon) return;
    if (e.touches.length >= 2) {
      if (tapTimerRef.current) {
        clearTimeout(tapTimerRef.current);
        tapTimerRef.current = null;
      }
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      pinchBasRef.current = { dist: Math.max(1, dist), startScale: scaleRef.current };
      panBasRef.current = null;
      touchStartXRef.current = null;
      touchStartYRef.current = null;
      eksenRef.current = null;
      setSurukleniyor(false);
      setSuruklemeX(0);
      setSuruklemeY(0);
      setZoomAktif(true);
      setDuraklatildi(true);
      return;
    }

    const t = e.touches[0];
    if (!t) return;
    basimZamaniRef.current = Date.now();
    setDuraklatildi(true);

    if (scaleRef.current > 1.01) {
      panBasRef.current = {
        x: t.clientX,
        y: t.clientY,
        startX: panRef.current.x,
        startY: panRef.current.y,
        moved: false,
      };
      touchStartXRef.current = null;
      touchStartYRef.current = null;
      setZoomAktif(true);
      return;
    }

    panBasRef.current = null;
    touchStartXRef.current = t.clientX;
    touchStartYRef.current = t.clientY;
    eksenRef.current = null;
  };

  const onTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (cikisYon) return;

    if (e.touches.length >= 2) {
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      if (!pinchBasRef.current) {
        pinchBasRef.current = { dist: Math.max(1, dist), startScale: scaleRef.current };
        panBasRef.current = null;
        touchStartXRef.current = null;
        touchStartYRef.current = null;
        eksenRef.current = null;
        setSurukleniyor(false);
        setSuruklemeX(0);
        setSuruklemeY(0);
        setZoomAktif(true);
        setDuraklatildi(true);
        return;
      }
      const yeniScale = Math.max(
        1,
        Math.min(3, Number((pinchBasRef.current.startScale * (dist / pinchBasRef.current.dist)).toFixed(3)))
      );
      scaleRef.current = yeniScale;
      setScale(yeniScale);
      const sinirli = sinirliPan(panRef.current.x, panRef.current.y, yeniScale);
      panRef.current = sinirli;
      setPan(sinirli);
      return;
    }

    const t = e.touches[0];
    if (!t) return;

    if (scaleRef.current > 1.01 && panBasRef.current) {
      const dx = t.clientX - panBasRef.current.x;
      const dy = t.clientY - panBasRef.current.y;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
        panBasRef.current.moved = true;
      }
      const sinirli = sinirliPan(panBasRef.current.startX + dx, panBasRef.current.startY + dy, scaleRef.current);
      panRef.current = sinirli;
      setPan(sinirli);
      return;
    }

    if (touchStartXRef.current == null || touchStartYRef.current == null) return;
    const dx = t.clientX - touchStartXRef.current;
    const dy = t.clientY - touchStartYRef.current;

    if (!eksenRef.current) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      eksenRef.current = Math.abs(dx) >= Math.abs(dy) ? "horizontal" : "vertical";
    }

    if (eksenRef.current === "horizontal") {
      setSurukleniyor(true);
      setSuruklemeX(dx);
      return;
    }

    if (eksenRef.current === "vertical") {
      if (dy > 0) {
        setSurukleniyor(true);
        setSuruklemeY(dy);
      } else {
        setSuruklemeY(0);
      }
    }
  };

  const onTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (cikisYon) {
      setDuraklatildi(false);
      setSurukleniyor(false);
      setZoomAktif(false);
      return;
    }

    if (e.touches.length >= 1) {
      if (pinchBasRef.current) {
        pinchBasRef.current = null;
        const kalan = e.touches[0];
        if (scaleRef.current > 1.01 && kalan) {
          panBasRef.current = {
            x: kalan.clientX,
            y: kalan.clientY,
            startX: panRef.current.x,
            startY: panRef.current.y,
            moved: true,
          };
        } else if (scaleRef.current < 1.05) {
          zoomSifirla();
        }
      }
      return;
    }

    setDuraklatildi(false);
    setSurukleniyor(false);
    setZoomAktif(false);

    if (pinchBasRef.current) {
      pinchBasRef.current = null;
      if (scaleRef.current < 1.05) {
        zoomSifirla();
      }
      return;
    }

    if (scaleRef.current > 1.01) {
      const panInfo = panBasRef.current;
      panBasRef.current = null;
      const t = e.changedTouches[0];
      const basiliSure = Date.now() - basimZamaniRef.current;
      if (t && panInfo && !panInfo.moved && basiliSure <= 250) {
        const simdi = Date.now();
        if (
          sonTapRef.current &&
          simdi - sonTapRef.current.time < 280 &&
          Math.hypot(t.clientX - sonTapRef.current.x, t.clientY - sonTapRef.current.y) < 40
        ) {
          sonTapRef.current = null;
          zoomSifirla();
        } else {
          sonTapRef.current = { time: simdi, x: t.clientX, y: t.clientY };
        }
      }
      return;
    }

    const startX = touchStartXRef.current;
    const endX = e.changedTouches[0]?.clientX ?? startX;
    const endY = e.changedTouches[0]?.clientY ?? 0;
    const eksen = eksenRef.current;
    touchStartXRef.current = null;
    touchStartYRef.current = null;
    eksenRef.current = null;

    if (eksen === "vertical") {
      if (suruklemeY >= SWIPE_DOWN_ESIK_PX) {
        setCikisYon("down");
        if (cikisTimerRef.current) clearTimeout(cikisTimerRef.current);
        cikisTimerRef.current = setTimeout(() => {
          cikisTimerRef.current = null;
          setCikisYon(null);
          setSuruklemeY(0);
          onKapatRef.current();
        }, 260);
        return;
      }
      setSuruklemeY(0);
      return;
    }

    if (startX == null || endX == null) {
      setSuruklemeX(0);
      return;
    }
    const dx = endX - startX;

    // Sağa kaydırma (Swipe Right > 60px)
    if (dx > SWIPE_ESIK_PX) {
      setCikisYon("right");
      if (cikisTimerRef.current) clearTimeout(cikisTimerRef.current);
      cikisTimerRef.current = setTimeout(() => {
        cikisTimerRef.current = null;
        setCikisYon(null);
        setSuruklemeX(0);
        if (idx > 0) onceki();
        else onKapatRef.current();
      }, 260);
      return;
    }

    // Sola kaydırma (Swipe Left > 60px)
    if (-dx > SWIPE_ESIK_PX) {
      setCikisYon("left");
      if (cikisTimerRef.current) clearTimeout(cikisTimerRef.current);
      cikisTimerRef.current = setTimeout(() => {
        cikisTimerRef.current = null;
        setCikisYon(null);
        setSuruklemeX(0);
        sonraki();
      }, 260);
      return;
    }

    setSuruklemeX(0);

    // Hızlı dokunuş (< 250ms ve belirgin kaydırma yoksa): Çift dokunma zoom veya tek dokunma ilerleme
    const basiliSure = Date.now() - basimZamaniRef.current;
    if (basiliSure <= 250 && Math.abs(dx) <= 15) {
      const simdi = Date.now();
      if (
        sonTapRef.current &&
        simdi - sonTapRef.current.time < 280 &&
        Math.hypot(endX - sonTapRef.current.x, endY - sonTapRef.current.y) < 40
      ) {
        if (tapTimerRef.current) {
          clearTimeout(tapTimerRef.current);
          tapTimerRef.current = null;
        }
        sonTapRef.current = null;
        ciftDokunZoom(endX, endY);
        return;
      }

      sonTapRef.current = { time: simdi, x: endX, y: endY };
      const rect = e.currentTarget.getBoundingClientRect();
      const xOrani = (endX - rect.left) / Math.max(1, rect.width);
      if (tapTimerRef.current) clearTimeout(tapTimerRef.current);
      tapTimerRef.current = setTimeout(() => {
        tapTimerRef.current = null;
        if (scaleRef.current > 1.01) return;
        if (xOrani <= 0.35) onceki();
        else sonraki();
      }, 230);
    }
  };

  const onTouchCancel = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    touchStartXRef.current = null;
    touchStartYRef.current = null;
    eksenRef.current = null;
    pinchBasRef.current = null;
    panBasRef.current = null;
    setZoomAktif(false);
    setSurukleniyor(false);
    setSuruklemeX(0);
    setSuruklemeY(0);
    setDuraklatildi(false);
  };

  // Masaüstü fare tıklama / basılı tutma / pan (dokunmatik cihazlarda touch olaylarıyla çakışmaz)
  const dokunmaBaslat = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch") return;
    e.stopPropagation();
    basimZamaniRef.current = Date.now();
    setDuraklatildi(true);
    if (scaleRef.current > 1.01) {
      panBasRef.current = {
        x: e.clientX,
        y: e.clientY,
        startX: panRef.current.x,
        startY: panRef.current.y,
        moved: false,
      };
      setZoomAktif(true);
    }
  };

  const dokunmaHareket = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch" || scaleRef.current <= 1.01 || !panBasRef.current) return;
    const dx = e.clientX - panBasRef.current.x;
    const dy = e.clientY - panBasRef.current.y;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) panBasRef.current.moved = true;
    const sinirli = sinirliPan(panBasRef.current.startX + dx, panBasRef.current.startY + dy, scaleRef.current);
    panRef.current = sinirli;
    setPan(sinirli);
  };

  const dokunmaBitir = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch") return;
    e.stopPropagation();
    setDuraklatildi(false);
    setZoomAktif(false);
    const panInfo = panBasRef.current;
    panBasRef.current = null;
    const basiliSure = Date.now() - basimZamaniRef.current;
    if (basiliSure > 250 || panInfo?.moved || scaleRef.current > 1.01) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const xOrani = (e.clientX - rect.left) / Math.max(1, rect.width);
    if (tapTimerRef.current) clearTimeout(tapTimerRef.current);
    tapTimerRef.current = setTimeout(() => {
      tapTimerRef.current = null;
      if (scaleRef.current > 1.01) return;
      if (xOrani <= 0.35) onceki();
      else sonraki();
    }, 230);
  };

  const olayDurdur = {
    onPointerDown: (e: React.PointerEvent) => e.stopPropagation(),
    onPointerUp: (e: React.PointerEvent) => e.stopPropagation(),
    onTouchStart: (e: React.TouchEvent) => e.stopPropagation(),
    onTouchMove: (e: React.TouchEvent) => e.stopPropagation(),
    onTouchEnd: (e: React.TouchEvent) => e.stopPropagation(),
  };

  return createPortal(
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Mahalle Hikayesi"
      data-closing={kapaniyor ? "true" : undefined}
      className="fixed inset-0 z-50 flex w-screen select-none items-center justify-center overflow-hidden overscroll-contain touch-none text-white sm:p-4"
      style={{ WebkitTouchCallout: "none", WebkitUserSelect: "none", userSelect: "none" }}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) e.stopPropagation();
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) e.stopPropagation();
      }}
      onTouchStart={(e) => {
        if (e.target === e.currentTarget) e.stopPropagation();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          e.stopPropagation();
          kapatBaslat();
        }
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-black/75 sm:bg-black/45 sm:backdrop-blur-md"
        style={{
          opacity:
            cikisYon === "down"
              ? 0
              : Math.max(0.25, 1 - suruklemeY / 420),
          transition: surukleniyor ? "none" : "opacity 260ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      />
      <div
        onClick={(e) => e.stopPropagation()}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onTouchCancel={onTouchCancel}
        onPointerDown={dokunmaBaslat}
        onPointerMove={dokunmaHareket}
        onPointerUp={dokunmaBitir}
        onPointerCancel={() => {
          setDuraklatildi(false);
          setZoomAktif(false);
          panBasRef.current = null;
        }}
        onDoubleClick={(e) => {
          e.stopPropagation();
          if (tapTimerRef.current) {
            clearTimeout(tapTimerRef.current);
            tapTimerRef.current = null;
          }
          ciftDokunZoom(e.clientX, e.clientY);
        }}
        className="relative z-10 aspect-[9/16] h-[88dvh] max-h-[820px] w-full max-w-[92vw] touch-none select-none overflow-hidden rounded-3xl bg-neutral-900 shadow-2xl sm:max-w-[440px]"
        style={{
          transform:
            cikisYon === "down"
              ? "translateY(100%) scale(0.92)"
              : suruklemeY > 0
                ? `translateY(${suruklemeY}px) scale(${Math.max(0.92, 1 - suruklemeY / 1800)})`
                : "translateY(0) scale(1)",
          transition: surukleniyor
            ? "none"
            : "transform 260ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        {/* Fotoğraf Katmanı (9:16 Kartta Tam Görünüm + Bulanık Arka Plan + Kaydırma & Çıkış Geçişi) */}
        <div
          ref={imgBoxRef}
          className="relative h-full w-full touch-none select-none overflow-hidden"
          style={{
            transform:
              cikisYon === "right"
                ? "translateX(100%)"
                : cikisYon === "left"
                  ? "translateX(-100%)"
                  : `translateX(${suruklemeX}px)`,
            opacity: cikisYon ? 0 : Math.max(0.55, 1 - Math.abs(suruklemeX) / 420),
            transition: surukleniyor
              ? "none"
              : "transform 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 260ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          {/* Bulanık arka plan katmanı */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={aktif.gorsel_url}
            alt=""
            aria-hidden="true"
            draggable={false}
            className="pointer-events-none absolute inset-0 h-full w-full scale-110 select-none object-cover opacity-60 blur-2xl"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={aktif.id}
            src={aktif.gorsel_url}
            alt={aktif.baslik}
            draggable={false}
            className="pointer-events-none relative z-[1] block h-full w-full select-none object-contain will-change-transform"
            style={{
              transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${scale})`,
              transition: zoomAktif ? "none" : "transform 200ms cubic-bezier(0.22, 1, 0.36, 1)",
              transformOrigin: "center center",
              WebkitTouchCallout: "none",
              WebkitUserSelect: "none",
              userSelect: "none",
              WebkitUserDrag: "none",
            } as React.CSSProperties}
          />
        </div>

        {/* Üst Segmentli İlerleme Çubukları */}
        <div className="absolute inset-x-3 top-[calc(8px+env(safe-area-inset-top))] z-20 flex gap-1">
          {hikayeler.map((h, i) => {
            const genislik = i < idx ? 100 : i === idx ? Math.round(ilerleme * 100) : 0;
            return (
              <div key={h.id} className="h-1 flex-1 overflow-hidden rounded-full bg-white/30">
                <div
                  className="h-full rounded-full bg-white transition-[width] duration-75"
                  style={{ width: `${genislik}%` }}
                />
              </div>
            );
          })}
        </div>

        {/* Üst Sol Grup: Avatar + Başlık + Kalan Süre + Konum */}
        <div className="absolute left-4 top-[calc(24px+env(safe-area-inset-top))] z-20 flex max-w-[calc(100%-80px)] flex-col items-start gap-2 sm:left-5 sm:top-6">
          <div className="inline-flex max-w-full items-center gap-2.5 rounded-full border border-white/35 bg-black/25 py-1.5 pl-2 pr-4 text-white shadow-sm backdrop-blur-md">
            <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full border-2 border-orange-500">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={aktif.gorsel_url}
                alt={aktif.baslik}
                draggable={false}
                className="pointer-events-none h-full w-full scale-105 select-none object-cover"
                style={{
                  WebkitTouchCallout: "none",
                  WebkitUserSelect: "none",
                  userSelect: "none",
                  WebkitUserDrag: "none",
                } as React.CSSProperties}
              />
            </div>
            <div className="min-w-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.55)]">
              <p className="truncate text-sm font-bold leading-tight text-white">{aktif.baslik}</p>
              <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-white/95">
                <Clock className="h-3.5 w-3.5 shrink-0 text-orange-400" />
                <span className="truncate">
                  {kalanSureMetni(aktif.yayin_bitis)}
                  {duraklatildi && <span className="ml-1 text-orange-300">· Duraklatıldı</span>}
                </span>
              </p>
            </div>
          </div>

          {konumTemiz && guvenliDisUrl(konumHref) && (
            <a
              href={guvenliDisUrl(konumHref)!}
              target="_blank"
              rel="noopener noreferrer"
              draggable={false}
              onContextMenu={(e) => e.preventDefault()}
              onClick={(e) => disBaglantiTikla(e, konumHref)}
              {...olayDurdur}
              className="pointer-events-auto inline-flex max-w-full select-none [-webkit-touch-callout:none] items-center gap-1.5 rounded-full border border-white/30 bg-black/25 px-3 py-1 text-xs font-medium text-white shadow-sm backdrop-blur-md drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)] transition hover:bg-black/35 active:scale-95"
            >
              <MapPin className="h-3.5 w-3.5 shrink-0 text-orange-400" />
              <span className={konumLinkMi ? "whitespace-nowrap" : "max-w-[220px] truncate"}>
                {konumLinkMi ? "Haritada Aç" : konumTemiz}
              </span>
            </a>
          )}
        </div>

        {/* Üst Sağ Kapatma Rozeti */}
        <button
          type="button"
          onClick={kapatBaslat}
          aria-label="Hikayeyi kapat"
          {...olayDurdur}
          className="pointer-events-auto absolute right-4 top-[calc(24px+env(safe-area-inset-top))] z-20 flex h-9 w-9 items-center justify-center rounded-full border border-white/30 bg-white/25 text-white shadow-sm backdrop-blur-md transition hover:bg-white/35 active:scale-95 sm:right-5 sm:top-6"
        >
          <X size={18} className="drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]" />
        </button>

        {/* Alt Cam Rozetler (Sol: Açıklama + Aksiyonlar, Sağ: Beğeni & Görüntüleme) */}
        <div className="absolute inset-x-4 bottom-[calc(16px+env(safe-area-inset-bottom))] z-20 flex items-end justify-between gap-2 sm:inset-x-5 sm:bottom-5">
          <div className="flex min-w-0 max-w-[78%] flex-col items-start gap-2">
            {aktif.aciklama && (
              <p className="max-h-28 max-w-full overflow-y-auto break-words [overflow-wrap:anywhere] whitespace-pre-line rounded-2xl border border-white/30 bg-black/25 px-3.5 py-1.5 text-left text-sm font-medium leading-snug text-white shadow-sm backdrop-blur-md drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]">
                {aktif.aciklama}
              </p>
            )}
            {(aktif.telefon || wa || aktif.link_url) && (
              <div className="flex flex-wrap gap-1.5" {...olayDurdur}>
                {aktif.telefon && guvenliDisUrl(`tel:${aktif.telefon}`) && (
                  <a
                    href={guvenliDisUrl(`tel:${aktif.telefon}`)!}
                    draggable={false}
                    onContextMenu={(e) => e.preventDefault()}
                    onClick={(e) => disBaglantiTikla(e, `tel:${aktif.telefon}`)}
                    className="inline-flex select-none [-webkit-touch-callout:none] items-center gap-1.5 rounded-full border border-white/30 bg-black/35 px-3 py-1.5 text-xs font-semibold text-white shadow-sm backdrop-blur-md transition hover:bg-black/50 active:scale-95"
                  >
                    <Phone size={13} className="text-orange-400" /> Hemen Ara
                  </a>
                )}
                {wa && guvenliDisUrl(`${wa}?text=${waMesaj}`) && (
                  <a
                    href={guvenliDisUrl(`${wa}?text=${waMesaj}`)!}
                    target="_blank"
                    rel="noopener noreferrer"
                    draggable={false}
                    onContextMenu={(e) => e.preventDefault()}
                    onClick={(e) => disBaglantiTikla(e, `${wa}?text=${waMesaj}`)}
                    className="inline-flex select-none [-webkit-touch-callout:none] items-center gap-1.5 rounded-full border border-white/30 bg-black/35 px-3 py-1.5 text-xs font-semibold text-white shadow-sm backdrop-blur-md transition hover:bg-black/50 active:scale-95"
                  >
                    <MessageCircle size={13} className="text-emerald-400" /> WhatsApp
                  </a>
                )}
                {aktif.link_url && (() => {
                  const linkHedef = guvenliDisUrl(utmEkle(aktif.link_url));
                  if (!linkHedef) return null;
                  const instagramMi = /instagram\.com|instagr\.am/i.test(linkHedef);
                  return (
                    <a
                      href={linkHedef}
                      target="_blank"
                      rel="noopener noreferrer"
                      draggable={false}
                      onContextMenu={(e) => e.preventDefault()}
                      onClick={(e) => disBaglantiTikla(e, linkHedef)}
                      className="inline-flex select-none [-webkit-touch-callout:none] items-center gap-1.5 rounded-full border border-white/30 bg-black/35 px-3 py-1.5 text-xs font-semibold text-white shadow-sm backdrop-blur-md transition hover:bg-black/50 active:scale-95"
                    >
                      {instagramMi ? (
                        <>
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="text-orange-400">
                            <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                            <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                            <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                          </svg>{" "}
                          Instagram
                        </>
                      ) : (
                        <>
                          <ExternalLink size={13} className="text-orange-400" /> Detaya Git
                        </>
                      )}
                    </a>
                  );
                })()}
              </div>
            )}
          </div>

          <div className="flex shrink-0 flex-col items-end gap-1.5" {...olayDurdur}>
            <button
              type="button"
              onClick={() => begeniDegistir(aktif)}
              aria-label={begendi ? "Beğeniyi kaldır" : "Hikayeyi beğen"}
              aria-pressed={begendi}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-white/30 bg-black/25 px-3 text-sm font-semibold tabular-nums text-white shadow-sm backdrop-blur-md drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)] transition hover:bg-black/35 active:scale-95"
            >
              <Heart
                size={15}
                className={
                  begendi
                    ? "scale-110 fill-[#EF4444] text-[#EF4444] transition-transform"
                    : "text-white transition-transform"
                }
              />
              <span>{begeniSayisi}</span>
            </button>
            <span
              aria-label={`${goruntulemeSayisi} görüntülenme`}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-white/30 bg-black/25 px-3 text-xs font-semibold tabular-nums text-white shadow-sm backdrop-blur-md drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]"
            >
              <Eye size={14} className="shrink-0 text-white" />
              <span>{goruntulemeSayisi}</span>
            </span>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
