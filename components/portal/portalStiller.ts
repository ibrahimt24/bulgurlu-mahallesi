import { Landmark, Megaphone, PawPrint, Zap, type LucideIcon } from "lucide-react";
import type { DuyuruKategori } from "@/lib/types";

export const PORTAL_KART =
  "rounded-3xl border border-[#EAE5DC] bg-white/95 p-3.5 shadow-[0_4px_20px_rgba(27,67,50,0.06)] dark:border-white/10 dark:bg-[#16221C]/90";
export const PORTAL_PILL =
  "inline-flex items-center justify-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold transition-transform duration-200 active:scale-95";
export const PORTAL_FILTRE_SATIR =
  "sticky top-0 z-30 -mx-4 mb-3 flex gap-2 overflow-x-auto bg-[#FAF8F5]/85 px-4 py-2 backdrop-blur-md [scrollbar-width:none] [&::-webkit-scrollbar]:hidden dark:bg-[#0f1a15]/85";

export const PORTAL_KAT_STIL: Record<
  DuyuruKategori,
  { Ikon: LucideIcon; renk: string; serit: string; rozet: string }
> = {
  acil_kesinti: {
    Ikon: Zap,
    renk: "text-red-700",
    serit: "border-l-acil",
    rozet: "border border-red-200 bg-red-100 text-red-700",
  },
  kayip_ilan: {
    Ikon: PawPrint,
    renk: "text-red-700",
    serit: "border-l-acil",
    rozet: "border border-red-200 bg-red-100 text-red-700",
  },
  yol_ulasim: {
    Ikon: Megaphone,
    renk: "text-emerald-700",
    serit: "border-l-emerald-500",
    rozet: "border border-emerald-200 bg-emerald-100 text-emerald-700",
  },
  belediye_muhtarlik: {
    Ikon: Landmark,
    renk: "text-emerald-700",
    serit: "border-l-emerald-500",
    rozet: "border border-emerald-200 bg-emerald-100 text-emerald-700",
  },
};
