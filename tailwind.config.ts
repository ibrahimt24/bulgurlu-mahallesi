import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        lacivert: "#0F172A",
        gumus: { DEFAULT: "#F1F5F9", koyu: "#E2E8F0" },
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
