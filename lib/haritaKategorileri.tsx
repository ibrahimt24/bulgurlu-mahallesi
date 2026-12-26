import {
  Banknote,
  BookOpen,
  Bus,
  Car,
  FileText,
  Flame,
  GraduationCap,
  Hospital,
  Landmark,
  MapPin,
  Package,
  PawPrint,
  Recycle,
  Shield,
  Shirt,
  ShoppingCart,
  SquareParking,
  Store,
  TrainFront,
  Trees,
  Trophy,
} from "lucide-react";

export type HaritaKategori =
  | "muhtarlik"
  | "saglik_ocagi"
  | "metro_ulasim"
  | "otobus_duragi"
  | "taksi_duragi"
  | "otopark"
  | "market_pazar"
  | "park_yesil_alan"
  | "spor_hali_saha"
  | "okul_egitim"
  | "cami_ibadethane"
  | "kultur_kutuphane"
  | "ptt_kargo"
  | "banka_atm"
  | "polis_guvenlik"
  | "geri_donusum"
  | "giysi_tekstil_kumbarasi"
  | "veteriner"
  | "halk_ekmek"
  | "afet_toplanma_alani"
  | "noter"
  | "itfaiye"
  | "diger"
  | "park_spor"
  | "egitim_cami"
  | "ulasim";

export interface HaritaKategoriBilgi {
  kod: HaritaKategori;
  etiket: string;
  renk: string;
  rozetSinif: string;
  ikon: string;
  svg: string;
  eski?: boolean;
}

const svgWrap = (inner: string, strokeWidth = 2.1) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" style="display:block" aria-hidden="true">${inner}</svg>`;

export const HARITA_KATEGORI: Record<HaritaKategori, HaritaKategoriBilgi> = {
  muhtarlik: {
    kod: "muhtarlik",
    etiket: "Muhtarlık",
    renk: "#1B4332",
    rozetSinif: "bg-emerald-100 text-emerald-900 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-700/50",
    ikon: "🏛️",
    svg: svgWrap('<line x1="3" x2="21" y1="22" y2="22"/><line x1="6" x2="6" y1="18" y2="11"/><line x1="10" x2="10" y1="18" y2="11"/><line x1="14" x2="14" y1="18" y2="11"/><line x1="18" x2="18" y1="18" y2="11"/><polygon points="12 2 20 7 4 7"/>'),
  },
  saglik_ocagi: {
    kod: "saglik_ocagi",
    etiket: "Sağlık Ocağı",
    renk: "#DC2626",
    rozetSinif: "bg-red-100 text-red-800 border-red-200 dark:bg-red-950/60 dark:text-red-200 dark:border-red-700/50",
    ikon: "🏥",
    svg: svgWrap('<path d="M12 6v4"/><path d="M14 14h-4"/><path d="M14 18h-4"/><path d="M14 8h-4"/><path d="M18 12h2a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2h2"/><path d="M18 22V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v18"/>'),
  },
  metro_ulasim: {
    kod: "metro_ulasim",
    etiket: "Metro & Ulaşım",
    renk: "#2563EB",
    rozetSinif: "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950/60 dark:text-blue-200 dark:border-blue-700/50",
    ikon: "🚇",
    svg: svgWrap('<path d="M8 3.1V7a4 4 0 0 0 8 0V3.1"/><path d="m9 15-1-1"/><path d="m15 15 1-1"/><path d="M9 19c-2.8 0-5-2.2-5-5v-4a8 8 0 0 1 16 0v4c0 2.8-2.2 5-5 5Z"/><path d="m8 19-2 3"/><path d="m16 19 2 3"/>'),
  },
  otobus_duragi: {
    kod: "otobus_duragi",
    etiket: "Otobüs Durağı",
    renk: "#0284C7",
    rozetSinif: "bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-200 dark:border-sky-700/50",
    ikon: "🚌",
    svg: svgWrap('<path d="M8 6v6"/><path d="M15 6v6"/><path d="M2 12h19.6"/><path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3"/><circle cx="7" cy="18" r="2"/><path d="M9 18h5"/><circle cx="16" cy="18" r="2"/>'),
  },
  taksi_duragi: {
    kod: "taksi_duragi",
    etiket: "Taksi Durağı",
    renk: "#D97706",
    rozetSinif: "bg-amber-100 text-amber-900 border-amber-200 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-700/50",
    ikon: "🚕",
    svg: svgWrap('<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>'),
  },
  otopark: {
    kod: "otopark",
    etiket: "Otopark",
    renk: "#4F46E5",
    rozetSinif: "bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-200 dark:border-indigo-700/50",
    ikon: "🅿️",
    svg: svgWrap('<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 17V7h4a3 3 0 0 1 0 6H9"/>'),
  },
  market_pazar: {
    kod: "market_pazar",
    etiket: "Market & Pazar",
    renk: "#0D9488",
    rozetSinif: "bg-teal-100 text-teal-800 border-teal-200 dark:bg-teal-950/60 dark:text-teal-200 dark:border-teal-700/50",
    ikon: "🛒",
    svg: svgWrap('<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>'),
  },
  park_yesil_alan: {
    kod: "park_yesil_alan",
    etiket: "Park & Yeşil Alan",
    renk: "#16A34A",
    rozetSinif: "bg-green-100 text-green-800 border-green-200 dark:bg-green-950/60 dark:text-green-200 dark:border-green-700/50",
    ikon: "🌳",
    svg: svgWrap('<path d="M10 10v.2A3 3 0 0 1 8.9 16H5a3 3 0 0 1-1-5.8V10a3 3 0 0 1 6 0Z"/><path d="M7 16v6"/><path d="M13 19v3"/><path d="M12 19h8.3a1 1 0 0 0 .7-1.7L18 14h.3a1 1 0 0 0 .7-1.7L16 9h.2a1 1 0 0 0 .8-1.7L13 3l-1.4 1.5"/>'),
  },
  spor_hali_saha: {
    kod: "spor_hali_saha",
    etiket: "Spor & Halı Saha",
    renk: "#65A30D",
    rozetSinif: "bg-lime-100 text-lime-900 border-lime-200 dark:bg-lime-950/60 dark:text-lime-200 dark:border-lime-700/50",
    ikon: "🏆",
    svg: svgWrap('<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>'),
  },
  okul_egitim: {
    kod: "okul_egitim",
    etiket: "Okul & Eğitim",
    renk: "#7C3AED",
    rozetSinif: "bg-violet-100 text-violet-800 border-violet-200 dark:bg-violet-950/60 dark:text-violet-200 dark:border-violet-700/50",
    ikon: "🎓",
    svg: svgWrap('<path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/>'),
  },
  cami_ibadethane: {
    kod: "cami_ibadethane",
    etiket: "Cami & İbadethane",
    renk: "#047857",
    rozetSinif: "bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-700/50",
    ikon: "🕌",
    svg: svgWrap('<path d="M12 2v2"/><path d="M7 11c0-3 2.2-5.2 5-6 2.8.8 5 3 5 6"/><path d="M4 21v-7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v7"/><path d="M2 21h20"/><path d="M10 21v-4a2 2 0 0 1 4 0v4"/>'),
  },
  kultur_kutuphane: {
    kod: "kultur_kutuphane",
    etiket: "Kültür & Kütüphane",
    renk: "#9333EA",
    rozetSinif: "bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-950/60 dark:text-purple-200 dark:border-purple-700/50",
    ikon: "📚",
    svg: svgWrap('<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>'),
  },
  ptt_kargo: {
    kod: "ptt_kargo",
    etiket: "PTT & Kargo",
    renk: "#CA8A04",
    rozetSinif: "bg-yellow-100 text-yellow-900 border-yellow-200 dark:bg-yellow-950/60 dark:text-yellow-200 dark:border-yellow-700/50",
    ikon: "📦",
    svg: svgWrap('<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><path d="m3.3 7 7.703 4.734a2 2 0 0 0 1.994 0L20.7 7"/>'),
  },
  banka_atm: {
    kod: "banka_atm",
    etiket: "Banka & ATM",
    renk: "#0F766E",
    rozetSinif: "bg-teal-100 text-teal-900 border-teal-200 dark:bg-teal-950/60 dark:text-teal-200 dark:border-teal-700/50",
    ikon: "💳",
    svg: svgWrap('<rect width="20" height="12" x="2" y="6" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/>'),
  },
  polis_guvenlik: {
    kod: "polis_guvenlik",
    etiket: "Polis & Güvenlik",
    renk: "#1D4ED8",
    rozetSinif: "bg-blue-100 text-blue-900 border-blue-200 dark:bg-blue-950/60 dark:text-blue-200 dark:border-blue-700/50",
    ikon: "🛡️",
    svg: svgWrap('<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>'),
  },
  geri_donusum: {
    kod: "geri_donusum",
    etiket: "Geri Dönüşüm",
    renk: "#15803D",
    rozetSinif: "bg-green-100 text-green-900 border-green-200 dark:bg-green-950/60 dark:text-green-200 dark:border-green-700/50",
    ikon: "♻️",
    svg: svgWrap('<path d="M7 19H4.815a1.83 1.83 0 0 1-1.57-.881 1.785 1.785 0 0 1-.004-1.784L7.196 9.5"/><path d="M11 19h8.203a1.83 1.83 0 0 0 1.556-.89 1.784 1.784 0 0 0 0-1.775l-1.226-2.12"/><path d="m14 16-3 3 3 3"/><path d="M8.293 13.596 7.196 9.5 3.1 10.598"/><path d="m9.344 5.811 1.093-1.892A1.83 1.83 0 0 1 11.985 3a1.784 1.784 0 0 1 1.546.888l3.943 6.843"/><path d="m13.378 9.633 4.096 1.098 1.097-4.096"/>'),
  },
  giysi_tekstil_kumbarasi: {
    kod: "giysi_tekstil_kumbarasi",
    etiket: "Giysi Tekstil Kumbarası",
    renk: "#0891B2",
    rozetSinif: "bg-cyan-100 text-cyan-900 border-cyan-200 dark:bg-cyan-950/60 dark:text-cyan-200 dark:border-cyan-700/50",
    ikon: "👕",
    svg: svgWrap('<path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/>'),
  },
  veteriner: {
    kod: "veteriner",
    etiket: "Veteriner",
    renk: "#DB2777",
    rozetSinif: "bg-pink-100 text-pink-800 border-pink-200 dark:bg-pink-950/60 dark:text-pink-200 dark:border-pink-700/50",
    ikon: "🐾",
    svg: svgWrap('<circle cx="11" cy="4" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="20" cy="16" r="2"/><path d="M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.045Q6.52 17.48 4.46 16.84A3.5 3.5 0 0 1 5.5 10Z"/>'),
  },
  halk_ekmek: {
    kod: "halk_ekmek",
    etiket: "Halk Ekmek",
    renk: "#B45309",
    rozetSinif: "bg-amber-100 text-amber-900 border-amber-200 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-700/50",
    ikon: "🍞",
    svg: svgWrap('<path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"/><path d="M2 7h20"/><path d="M22 7v3a2 2 0 0 1-2 2a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 16 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 12 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 8 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 4 12a2 2 0 0 1-2-2V7"/>'),
  },
  afet_toplanma_alani: {
    kod: "afet_toplanma_alani",
    etiket: "Afet Toplanma Alanı",
    renk: "#10B981",
    rozetSinif: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-200 dark:border-emerald-700/50",
    ikon: "👥",
    svg: svgWrap('<circle cx="12" cy="7" r="2.5"/><path d="M8.5 20v-2.5a3.5 3.5 0 0 1 7 0V20"/><circle cx="5.5" cy="9.5" r="2"/><path d="M2.5 20v-2a3 3 0 0 1 4.5-2.6"/><circle cx="18.5" cy="9.5" r="2"/><path d="M21.5 20v-2a3 3 0 0 0-4.5-2.6"/>'),
  },
  noter: {
    kod: "noter",
    etiket: "Noter",
    renk: "#334155",
    rozetSinif: "bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-800/70 dark:text-slate-200 dark:border-slate-600/60",
    ikon: "📄",
    svg: svgWrap('<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>'),
  },
  itfaiye: {
    kod: "itfaiye",
    etiket: "İtfaiye",
    renk: "#E11D48",
    rozetSinif: "bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-700/50",
    ikon: "🚒",
    svg: svgWrap('<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>'),
  },
  diger: {
    kod: "diger",
    etiket: "Diğer",
    renk: "#64748B",
    rozetSinif: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800/70 dark:text-slate-200 dark:border-slate-600/60",
    ikon: "📍",
    svg: svgWrap('<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>'),
  },
  park_spor: {
    kod: "park_spor",
    etiket: "Park & Spor",
    renk: "#16A34A",
    rozetSinif: "bg-green-100 text-green-800 border-green-200 dark:bg-green-950/60 dark:text-green-200 dark:border-green-700/50",
    ikon: "🌳",
    svg: svgWrap('<path d="M10 10v.2A3 3 0 0 1 8.9 16H5a3 3 0 0 1-1-5.8V10a3 3 0 0 1 6 0Z"/><path d="M7 16v6"/><path d="M13 19v3"/><path d="M12 19h8.3a1 1 0 0 0 .7-1.7L18 14h.3a1 1 0 0 0 .7-1.7L16 9h.2a1 1 0 0 0 .8-1.7L13 3l-1.4 1.5"/>'),
    eski: true,
  },
  egitim_cami: {
    kod: "egitim_cami",
    etiket: "Eğitim & Cami",
    renk: "#7C3AED",
    rozetSinif: "bg-violet-100 text-violet-800 border-violet-200 dark:bg-violet-950/60 dark:text-violet-200 dark:border-violet-700/50",
    ikon: "🎓",
    svg: svgWrap('<path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/>'),
    eski: true,
  },
  ulasim: {
    kod: "ulasim",
    etiket: "Ulaşım / Metro",
    renk: "#1D4ED8",
    rozetSinif: "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950/60 dark:text-blue-200 dark:border-blue-700/50",
    ikon: "🚇",
    svg: svgWrap('<path d="M8 3.1V7a4 4 0 0 0 8 0V3.1"/><path d="m9 15-1-1"/><path d="m15 15 1-1"/><path d="M9 19c-2.8 0-5-2.2-5-5v-4a8 8 0 0 1 16 0v4c0 2.8-2.2 5-5 5Z"/><path d="m8 19-2 3"/><path d="m16 19 2 3"/>'),
  },
};

export const HARITA_KATEGORI_LISTESI: HaritaKategoriBilgi[] = Object.values(HARITA_KATEGORI)
  .filter((k) => !k.eski)
  .sort((a, b) => {
    if (a.kod === "diger") return 1;
    if (b.kod === "diger") return -1;
    return a.etiket.localeCompare(b.etiket, "tr");
  });

export function haritaKategoriBilgi(kategori?: string | null): HaritaKategoriBilgi {
  if (kategori && kategori in HARITA_KATEGORI) {
    return HARITA_KATEGORI[kategori as HaritaKategori];
  }
  return HARITA_KATEGORI.diger;
}

function CamiIkon({ size = 14, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 2v2" />
      <path d="M7 11c0-3 2.2-5.2 5-6 2.8.8 5 3 5 6" />
      <path d="M4 21v-7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v7" />
      <path d="M2 21h20" />
      <path d="M10 21v-4a2 2 0 0 1 4 0v4" />
    </svg>
  );
}

function ToplanmaAlaniIkon({ size = 14, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="7" r="2.5" />
      <path d="M8.5 20v-2.5a3.5 3.5 0 0 1 7 0V20" />
      <circle cx="5.5" cy="9.5" r="2" />
      <path d="M2.5 20v-2a3 3 0 0 1 4.5-2.6" />
      <circle cx="18.5" cy="9.5" r="2" />
      <path d="M21.5 20v-2a3 3 0 0 0-4.5-2.6" />
    </svg>
  );
}

export function HaritaKategoriIkon({
  kategori,
  size = 14,
  className = "",
}: {
  kategori?: string | null;
  size?: number;
  className?: string;
}) {
  switch (kategori) {
    case "muhtarlik":
      return <Landmark size={size} className={className} />;
    case "saglik_ocagi":
      return <Hospital size={size} className={className} />;
    case "metro_ulasim":
    case "ulasim":
      return <TrainFront size={size} className={className} />;
    case "otobus_duragi":
      return <Bus size={size} className={className} />;
    case "taksi_duragi":
      return <Car size={size} className={className} />;
    case "otopark":
      return <SquareParking size={size} className={className} />;
    case "market_pazar":
      return <ShoppingCart size={size} className={className} />;
    case "park_yesil_alan":
    case "park_spor":
      return <Trees size={size} className={className} />;
    case "spor_hali_saha":
      return <Trophy size={size} className={className} />;
    case "okul_egitim":
    case "egitim_cami":
      return <GraduationCap size={size} className={className} />;
    case "cami_ibadethane":
      return <CamiIkon size={size} className={className} />;
    case "kultur_kutuphane":
      return <BookOpen size={size} className={className} />;
    case "ptt_kargo":
      return <Package size={size} className={className} />;
    case "banka_atm":
      return <Banknote size={size} className={className} />;
    case "polis_guvenlik":
      return <Shield size={size} className={className} />;
    case "geri_donusum":
      return <Recycle size={size} className={className} />;
    case "giysi_tekstil_kumbarasi":
      return <Shirt size={size} className={className} />;
    case "veteriner":
      return <PawPrint size={size} className={className} />;
    case "halk_ekmek":
      return <Store size={size} className={className} />;
    case "afet_toplanma_alani":
      return <ToplanmaAlaniIkon size={size} className={className} />;
    case "noter":
      return <FileText size={size} className={className} />;
    case "itfaiye":
      return <Flame size={size} className={className} />;
    default:
      return <MapPin size={size} className={className} />;
  }
}
