"use client";

// DOKUNULMAZ (MASTER_SPEC): Eksen kilitli yatay hikaye geçişi (eksenRef, 260ms çıkış), aşağı sürükleyerek kapatma (swipe-down), min-h-0 / shrink-0 alt aksiyon-link çubuğu ve safe-area boşluğu korunur.
// Açıkça istenmedikçe değiştirme, yeniden formatlama veya sadeleştirme yapma.

import { useCallback, useEffect, useRef, useState } from "react";
import { Clock, ExternalLink, MapPin, MessageCircle, Phone, X } from "lucide-react";
import { kalanSureMetni, utmEkle, waLink, type MahalleHikayesi } from "@/lib/types";
import { disBaglantiTikla, guvenliDisUrl } from "@/lib/disBaglanti";
import { useScrollLock } from "@/lib/scrollLock";

const HIKAYE_SURESI_MS = 5000;
const SWIPE_ESIK_PX = 60;
const SWIPE_DOWN_ESIK_PX = 100;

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
}: {
  hikayeler: MahalleHikayesi[];
  baslangicIdx: number;
  onKapat: () => void;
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

  const gecenRef = useRef(0);
  const basimZamaniRef = useRef(0);
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const eksenRef = useRef<"horizontal" | "vertical" | null>(null);
  const cikisTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const poppedRef = useRef(false);
  const onKapatRef = useRef(onKapat);
  onKapatRef.current = onKapat;

  useEffect(() => {
    return () => {
      if (cikisTimerRef.current) clearTimeout(cikisTimerRef.current);
    };
  }, []);

  const aktif = hikayeler[idx];

  const sonraki = useCallback(() => {
    if (idx + 1 >= hikayeler.length) {
      onKapatRef.current();
    } else {
      gecenRef.current = 0;
      setIlerleme(0);
      setIdx((i) => i + 1);
    }
  }, [idx, hikayeler.length]);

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
      if (e.key === "Escape") onKapatRef.current();
      else if (e.key === "ArrowRight") sonraki();
      else if (e.key === "ArrowLeft") onceki();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sonraki, onceki]);

  // Hikaye değiştiğinde sayacı sıfırla
  useEffect(() => {
    gecenRef.current = 0;
    setIlerleme(0);
  }, [idx]);

  // 5 saniyelik akıcı zamanlayıcı (duraklatılınca dondurulur)
  useEffect(() => {
    if (!aktif || duraklatildi) return;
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
  }, [aktif, duraklatildi, sonraki]);

  if (!aktif) return null;

  const wa = waLink(aktif.whatsapp_no);
  const waMesaj = encodeURIComponent(
    `Merhaba, Bulgurlu Mahallesi hikayeniz ("${aktif.baslik}") üzerinden ulaşıyorum.`
  );
  const konumTemiz = aktif.konum?.trim() || "";
  const konumLinkMi = /^https?:\/\//i.test(konumTemiz);
  const konumHref = konumLinkMi
    ? konumTemiz
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(konumTemiz)}`;

  // Mobil dokunma (Swipe Right / Swipe Left / Swipe Down + Tap + Basılı Tutma)
  const onTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (cikisYon) return;
    const t = e.touches[0];
    if (!t) return;
    touchStartXRef.current = t.clientX;
    touchStartYRef.current = t.clientY;
    eksenRef.current = null;
    basimZamaniRef.current = Date.now();
    setDuraklatildi(true);
  };

  const onTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (cikisYon) return;
    const t = e.touches[0];
    if (!t || touchStartXRef.current == null || touchStartYRef.current == null) return;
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
    setDuraklatildi(false);
    setSurukleniyor(false);
    if (cikisYon) return;
    const startX = touchStartXRef.current;
    const endX = e.changedTouches[0]?.clientX ?? startX;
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

    // Hızlı dokunuş (< 250ms ve belirgin kaydırma yoksa)
    const basiliSure = Date.now() - basimZamaniRef.current;
    if (basiliSure <= 250 && Math.abs(dx) <= 15) {
      const rect = e.currentTarget.getBoundingClientRect();
      const xOrani = (endX - rect.left) / Math.max(1, rect.width);
      if (xOrani <= 0.35) onceki();
      else sonraki();
    }
  };

  const onTouchCancel = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    touchStartXRef.current = null;
    touchStartYRef.current = null;
    eksenRef.current = null;
    setSurukleniyor(false);
    setSuruklemeX(0);
    setSuruklemeY(0);
    setDuraklatildi(false);
  };

  // Masaüstü fare tıklama / basılı tutma (dokunmatik cihazlarda touch olaylarıyla çakışmaz)
  const dokunmaBaslat = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch") return;
    e.stopPropagation();
    basimZamaniRef.current = Date.now();
    setDuraklatildi(true);
  };

  const dokunmaBitir = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch") return;
    e.stopPropagation();
    setDuraklatildi(false);
    const basiliSure = Date.now() - basimZamaniRef.current;
    if (basiliSure > 250) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const xOrani = (e.clientX - rect.left) / Math.max(1, rect.width);
    if (xOrani <= 0.35) onceki();
    else sonraki();
  };

  const olayDurdur = {
    onPointerDown: (e: React.PointerEvent) => e.stopPropagation(),
    onPointerUp: (e: React.PointerEvent) => e.stopPropagation(),
    onTouchStart: (e: React.TouchEvent) => e.stopPropagation(),
    onTouchMove: (e: React.TouchEvent) => e.stopPropagation(),
    onTouchEnd: (e: React.TouchEvent) => e.stopPropagation(),
  };

  return (
    <div
      className="fixed inset-0 z-50 flex w-screen select-none items-center justify-center overflow-hidden overscroll-contain touch-none text-white sm:p-4"
      style={{ WebkitTouchCallout: "none", WebkitUserSelect: "none", userSelect: "none" }}
      onContextMenu={(e) => e.preventDefault()}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onTouchCancel={onTouchCancel}
      onPointerDown={dokunmaBaslat}
      onPointerUp={dokunmaBitir}
      onPointerCancel={() => setDuraklatildi(false)}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-black/45 backdrop-blur-md"
        style={{
          opacity:
            cikisYon === "down"
              ? 0
              : Math.max(0.25, 1 - suruklemeY / 420),
          transition: surukleniyor ? "none" : "opacity 260ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      />
      <div
        className="relative z-10 flex aspect-[9/16] h-[88dvh] max-h-[820px] w-full max-w-[92vw] flex-col overflow-hidden rounded-3xl bg-neutral-900 shadow-2xl"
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
      {/* Üst Kısım: Segmentli İlerleme Çubukları + Başlık + Kapat (Görsel Üzerinde Sabit Overlay) */}
      <div className="pointer-events-none absolute left-0 right-0 top-0 z-20 px-4 pb-4 pt-3">
        <div className="flex gap-1">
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

        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="inline-flex min-w-0 max-w-[calc(100%-48px)] items-center gap-2.5 rounded-full border border-white/35 bg-black/25 py-1.5 pl-2 pr-4 text-white shadow-sm backdrop-blur-md">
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
                {kalanSureMetni(aktif.yayin_bitis)}
                {duraklatildi && <span className="ml-1 text-orange-300">· Duraklatıldı</span>}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onKapat}
            aria-label="Hikayeyi kapat"
            {...olayDurdur}
            className="pointer-events-auto flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/30 bg-white/25 text-white shadow-sm backdrop-blur-md transition hover:bg-white/35 active:scale-95"
          >
            <X size={18} className="drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]" />
          </button>
        </div>

        {konumTemiz && guvenliDisUrl(konumHref) && (
          <div className="mt-2.5 flex">
            <a
              href={guvenliDisUrl(konumHref)!}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => disBaglantiTikla(e, konumHref)}
              {...olayDurdur}
              className="pointer-events-auto inline-flex max-w-full items-center gap-1.5 rounded-full border border-white/30 bg-black/25 px-3 py-1.5 text-xs font-medium text-white shadow-sm backdrop-blur-md drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)] transition hover:bg-black/35 active:scale-95"
            >
              <MapPin className="h-3.5 w-3.5 shrink-0 text-orange-400" />
              <span className={konumLinkMi ? "whitespace-nowrap" : "max-w-[220px] truncate"}>
                {konumLinkMi ? "Haritada Aç" : konumTemiz}
              </span>
            </a>
          </div>
        )}
      </div>

      {/* Orta Kısım: Dikey Afiş / Fotoğraf (9:16 Kartta Tam Boy Kaydırma & Çıkış Geçişi) */}
      <div
        className="relative flex h-full min-h-0 w-full flex-1 items-center justify-center overflow-hidden p-0"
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
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={aktif.id}
          src={aktif.gorsel_url}
          alt={aktif.baslik}
          draggable={false}
          className="animate-fade-slide-up pointer-events-none block h-full w-full select-none object-cover object-center"
          style={{
            WebkitTouchCallout: "none",
            WebkitUserSelect: "none",
            userSelect: "none",
            WebkitUserDrag: "none",
          } as React.CSSProperties}
        />
      </div>

      {/* Alt Aksiyon Çubuğu */}
      {(aktif.aciklama || aktif.telefon || wa || aktif.link_url) && (
        <div
          className="relative z-20 w-full shrink-0 border-t border-white/15 bg-black/55 px-4 pb-[calc(16px+env(safe-area-inset-bottom))] pt-3 backdrop-blur-md sm:pb-4"
          {...olayDurdur}
        >
          {aktif.aciklama && (
            <div className="mb-2.5 max-h-28 w-full max-w-full min-w-0 overflow-y-auto pr-1">
              <p className="w-full break-words [overflow-wrap:anywhere] whitespace-pre-line text-left text-xs leading-snug text-slate-200">
                {aktif.aciklama}
              </p>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            {aktif.telefon && guvenliDisUrl(`tel:${aktif.telefon}`) && (
              <a
                href={guvenliDisUrl(`tel:${aktif.telefon}`)!}
                onClick={(e) => disBaglantiTikla(e, `tel:${aktif.telefon}`)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#EA580C] px-3 py-2.5 text-xs font-bold text-white transition-transform duration-200 active:scale-95"
              >
                <Phone size={14} /> Hemen Ara
              </a>
            )}
            {wa && guvenliDisUrl(`${wa}?text=${waMesaj}`) && (
              <a
                href={guvenliDisUrl(`${wa}?text=${waMesaj}`)!}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => disBaglantiTikla(e, `${wa}?text=${waMesaj}`)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-full border border-white/20 bg-[#1B4332] px-3 py-2.5 text-xs font-bold text-white transition-transform duration-200 active:scale-95"
              >
                <MessageCircle size={14} /> WhatsApp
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
                  onClick={(e) => disBaglantiTikla(e, linkHedef)}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-white px-3 py-2.5 text-xs font-bold text-[#1B4332] transition-transform duration-200 active:scale-95"
                >
                  {instagramMi ? (
                    <>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                        <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                      </svg>{" "}
                      Instagram
                    </>
                  ) : (
                    <>
                      <ExternalLink size={14} /> Detaya Git
                    </>
                  )}
                </a>
              );
            })()}
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
