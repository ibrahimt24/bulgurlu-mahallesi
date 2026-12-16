"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

const TEMA_ANAHTARI = "bulgurlu_tema";

export default function ThemeToggle() {
  const [koyu, setKoyu] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || typeof document === "undefined") return;
    try {
      const kayitli = window.localStorage.getItem(TEMA_ANAHTARI);
      const aktif = kayitli === "dark" || document.documentElement.classList.contains("dark");
      if (aktif) {
        document.documentElement.classList.add("dark");
        setKoyu(true);
      }
    } catch {
      // yoksay
    }
  }, []);

  const degistir = () => {
    if (typeof document === "undefined") return;
    const yeniKoyu = document.documentElement.classList.toggle("dark");
    setKoyu(yeniKoyu);
    try {
      window.localStorage.setItem(TEMA_ANAHTARI, yeniKoyu ? "dark" : "light");
    } catch {
      // yoksay
    }
  };

  return (
    <button
      type="button"
      onClick={degistir}
      aria-label={koyu ? "Açık temaya geç" : "Koyu temaya geç"}
      title={koyu ? "Açık temaya geç" : "Koyu temaya geç"}
      className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-[#FAF8F5] transition-transform active:scale-95 hover:bg-white/20"
    >
      {koyu ? <Sun size={16} className="text-amber-300" /> : <Moon size={16} />}
    </button>
  );
}
