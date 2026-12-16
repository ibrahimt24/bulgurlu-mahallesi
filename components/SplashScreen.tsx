"use client";

import { useEffect, useState } from "react";

export default function SplashScreen() {
  const [durum, setDurum] = useState<"gorunur" | "kapaniyor" | "gizli">("gorunur");

  useEffect(() => {
    if (typeof window === "undefined" || typeof document === "undefined") return;

    let kapatTimer: ReturnType<typeof setTimeout> | null = null;
    let kaldirTimer: ReturnType<typeof setTimeout> | null = null;
    let kapandi = false;

    const kapat = () => {
      if (kapandi) return;
      kapandi = true;
      kapatTimer = setTimeout(() => {
        setDurum("kapaniyor");
        try {
          window.dispatchEvent(new Event("resize"));
        } catch {
          // yoksay
        }
        kaldirTimer = setTimeout(() => {
          setDurum("gizli");
          try {
            window.dispatchEvent(new CustomEvent("bulgurlu:splash-closed"));
          } catch {
            // yoksay
          }
        }, 450);
      }, 350);
    };

    if (document.readyState === "complete") {
      kapat();
    } else {
      window.addEventListener("load", kapat, { once: true });
    }

    // Harici bir kaynak takılırsa kullanıcıyı bekletmemek için güvenlik zamanlayıcısı
    const guvenlikTimer = setTimeout(kapat, 2400);

    return () => {
      window.removeEventListener("load", kapat);
      clearTimeout(guvenlikTimer);
      if (kapatTimer) clearTimeout(kapatTimer);
      if (kaldirTimer) clearTimeout(kaldirTimer);
    };
  }, []);

  if (durum === "gizli") return null;

  return (
    <div
      aria-hidden={durum === "kapaniyor"}
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#1B4332] px-6 text-white transition-opacity duration-500 ease-out ${
        durum === "kapaniyor" ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      <div className="h-24 w-24 overflow-hidden rounded-3xl shadow-[0_12px_36px_rgba(0,0,0,0.3)] ring-2 ring-white/15">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/app-icon.png"
          alt="Bulgurlu Mahallesi"
          className="h-full w-full scale-125 object-cover"
        />
      </div>

      <h1 className="mt-5 text-xl font-extrabold tracking-tight text-white">
        Bulgurlu Mahallesi
      </h1>
      <p className="mt-1 text-xs font-medium tracking-wide text-white/70">
        Üsküdar, İstanbul
      </p>

      <div className="mt-7 h-1.5 w-44 overflow-hidden rounded-full bg-white/15">
        <div className="h-full w-2/3 rounded-full bg-[#EA580C] animate-splash-bar" />
      </div>
    </div>
  );
}
