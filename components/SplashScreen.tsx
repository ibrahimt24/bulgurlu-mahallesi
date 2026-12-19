"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const SPLASH_GORSELLER = [
  "/splash/01_yagmurlu_cadde.webp",
  "/splash/02_gunbatimi_yol.webp",
  "/splash/03_ahsap_konak.webp",
  "/splash/04_camlica_kulesi.webp",
  "/splash/05_kavsak_cadde.webp",
  "/splash/06_gunesli_cadde.webp",
  "/splash/07_iyiki_uskudar_var.webp",
  "/splash/08_yagmurlu_kaldirim.webp",
] as const;

const INDEX_KEY = "bulgurlu_splash_index";
const NEXT_INDEX_KEY = "bulgurlu_next_splash_index";
const SESSION_KEY = "bulgurlu_splash_seen";
const GOSTERIM_SURESI_MS = 2200;
const EMNIYET_SURESI_MS = 4000;
const FADE_SURESI_MS = 300;

export default function SplashScreen() {
  const [durum, setDurum] = useState<"gorunur" | "kapaniyor" | "gizli">("gorunur");
  const [gorselSrc, setGorselSrc] = useState<string | null>(null);
  const [gorselYuklendi, setGorselYuklendi] = useState(false);
  const kapandiRef = useRef(false);
  const otoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const emniyetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const kaldirTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const kapat = useCallback(() => {
    if (kapandiRef.current) return;
    kapandiRef.current = true;
    if (emniyetTimerRef.current) clearTimeout(emniyetTimerRef.current);
    if (otoTimerRef.current) clearTimeout(otoTimerRef.current);
    setDurum("kapaniyor");
    try {
      window.dispatchEvent(new Event("resize"));
    } catch {
      // yoksay
    }
    kaldirTimerRef.current = setTimeout(() => {
      setDurum("gizli");
      try {
        window.dispatchEvent(new CustomEvent("bulgurlu:splash-closed"));
      } catch {
        // yoksay
      }
    }, FADE_SURESI_MS);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      if (sessionStorage.getItem(SESSION_KEY) === "1") {
        kapandiRef.current = true;
        setDurum("gizli");
        window.dispatchEvent(new CustomEvent("bulgurlu:splash-closed"));
        return;
      }
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      // sessionStorage kullanılamıyorsa splash'i normal göster
    }

    let seciliIdx = 0;
    try {
      const kayitliSonraki = localStorage.getItem(NEXT_INDEX_KEY);
      const parsedSonraki = kayitliSonraki !== null ? Number.parseInt(kayitliSonraki, 10) : NaN;
      if (
        Number.isFinite(parsedSonraki) &&
        parsedSonraki >= 0 &&
        parsedSonraki < SPLASH_GORSELLER.length
      ) {
        seciliIdx = parsedSonraki;
      } else {
        const ham = localStorage.getItem(INDEX_KEY);
        const onceki = ham !== null ? Number.parseInt(ham, 10) : -1;
        const adaylar = SPLASH_GORSELLER.map((_, i) => i).filter(
          (i) => !Number.isFinite(onceki) || onceki < 0 || i !== onceki || SPLASH_GORSELLER.length <= 1
        );
        seciliIdx = adaylar[Math.floor(Math.random() * adaylar.length)] ?? 0;
      }
      localStorage.setItem(INDEX_KEY, String(seciliIdx));
    } catch {
      seciliIdx = Math.floor(Math.random() * SPLASH_GORSELLER.length);
    }

    setGorselSrc(SPLASH_GORSELLER[seciliIdx]);

    const preloadTimer = setTimeout(() => {
      try {
        const adaylar = SPLASH_GORSELLER.map((_, i) => i).filter(
          (i) => i !== seciliIdx || SPLASH_GORSELLER.length <= 1
        );
        const sonrakiIdx = adaylar[Math.floor(Math.random() * adaylar.length)] ?? 0;
        localStorage.setItem(NEXT_INDEX_KEY, String(sonrakiIdx));
        const img = new Image();
        img.src = SPLASH_GORSELLER[sonrakiIdx];
      } catch {
        // yoksay
      }
    }, 400);

    emniyetTimerRef.current = setTimeout(kapat, EMNIYET_SURESI_MS);
    return () => {
      clearTimeout(preloadTimer);
      if (emniyetTimerRef.current) clearTimeout(emniyetTimerRef.current);
      if (otoTimerRef.current) clearTimeout(otoTimerRef.current);
      if (kaldirTimerRef.current) clearTimeout(kaldirTimerRef.current);
    };
  }, [kapat]);

  useEffect(() => {
    if (!gorselYuklendi || kapandiRef.current) return;
    if (emniyetTimerRef.current) {
      clearTimeout(emniyetTimerRef.current);
      emniyetTimerRef.current = null;
    }
    if (otoTimerRef.current) clearTimeout(otoTimerRef.current);
    otoTimerRef.current = setTimeout(kapat, GOSTERIM_SURESI_MS);
    return () => {
      if (otoTimerRef.current) clearTimeout(otoTimerRef.current);
    };
  }, [gorselYuklendi, kapat]);

  if (durum === "gizli") return null;

  return (
    <div
      role="presentation"
      aria-hidden={durum === "kapaniyor"}
      onClick={kapat}
      className={`fixed inset-0 z-[9999] flex cursor-pointer flex-col items-center justify-center overflow-hidden bg-[#0F2A1F] px-6 text-white transition-opacity duration-300 ease-out ${
        durum === "kapaniyor" ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      {gorselSrc && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={gorselSrc}
          alt=""
          loading="eager"
          decoding="sync"
          fetchPriority="high"
          onLoad={() => setGorselYuklendi(true)}
          onError={() => {
            console.warn("[SplashScreen] Görsel yüklenemedi:", gorselSrc);
            setGorselYuklendi(false);
            kapat();
          }}
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
      )}

      {/* Okunabilirlik için yumuşak koyu degrade katman */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0F2A1F]/70 via-[#0F2A1F]/45 to-[#0F2A1F]/80"
      />

      <div className="relative z-10 flex flex-col items-center text-center">
        <div className="h-24 w-24 overflow-hidden rounded-3xl shadow-[0_12px_36px_rgba(0,0,0,0.35)] ring-2 ring-white/25">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/icons/icon-192.png"
            alt="Bulgurlu Mahallesi"
            loading="eager"
            decoding="sync"
            fetchPriority="high"
            className="h-full w-full scale-125 object-cover"
          />
        </div>

        <h1 className="mt-5 text-xl font-extrabold tracking-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]">
          Bulgurlu Mahallesi
        </h1>
        <p className="mt-1 text-xs font-medium tracking-wide text-white/85 drop-shadow-[0_1px_6px_rgba(0,0,0,0.45)]">
          Üsküdar, İstanbul
        </p>

        <div className="mt-7 h-1.5 w-44 overflow-hidden rounded-full bg-white/20 backdrop-blur-[2px]">
          <div
            className="h-full rounded-full bg-[#EA580C] transition-[width] ease-linear"
            style={{
              width: gorselYuklendi ? "100%" : "0%",
              transitionDuration: gorselYuklendi ? `${GOSTERIM_SURESI_MS}ms` : "0ms",
            }}
          />
        </div>
      </div>
    </div>
  );
}
