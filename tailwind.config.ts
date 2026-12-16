import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        orman: "#1B4332",
        krem: { DEFAULT: "#FAF8F5", koyu: "#EAE5DC" },
        lacivert: "#1B4332", // mevcut sınıfların tümünü Koyu Orman Yeşiline çeviren uyumlu takma ad
        gumus: { DEFAULT: "#FAF8F5", koyu: "#EAE5DC" },
        vurgu: "#EA580C",
        acil: "#DC2626",
      },
      keyframes: {
        nefes: {
          "0%, 100%": { boxShadow: "0 0 0 0 rgba(220,38,38,0.35)" },
          "50%": { boxShadow: "0 0 0 8px rgba(220,38,38,0)" },
        },
      },
      animation: { nefes: "nefes 2.4s ease-in-out infinite" },
    },
  },
  plugins: [],
};
export default config;
