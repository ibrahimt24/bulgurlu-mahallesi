import {
  Ambulance,
  Baby,
  Banknote,
  BatteryCharging,
  BookOpen,
  Building,
  Building2,
  Bus,
  BusFront,
  Camera,
  Car,
  Coffee,
  Croissant,
  Droplets,
  FileText,
  Flame,
  Flower2,
  Gem,
  GraduationCap,
  Hammer,
  Home,
  Hospital,
  KeyRound,
  Landmark,
  MapPin,
  Package,
  Paintbrush,
  PawPrint,
  Plug,
  Printer,
  Recycle,
  Scissors,
  Shield,
  Shirt,
  ShoppingCart,
  Smartphone,
  Smile,
  Sofa,
  Sparkles,
  SquareParking,
  Stethoscope,
  Store,
  TrainFront,
  Trees,
  Trophy,
  Utensils,
  Wifi,
  Wrench,
  Zap,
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
  | "egitim_merkezi"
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
  | "zabita_belediye"
  | "kamu_kurumu"
  | "hastane_acil"
  | "dis_klinigi"
  | "sosyal_tesis"
  | "taziye_mahalle_evi"
  | "tarihi_cesme"
  | "minibus_duragi"
  | "sarj_istasyonu"
  | "kres_anaokulu"
  | "cocuk_oyun_alani"
  | "diger"
  | "park_spor"
  | "egitim_cami"
  | "ulasim"
  | "berber_kuafor"
  | "guzellik_estetik"
  | "yeme_icme_kafe"
  | "firin_pastane"
  | "cilingir"
  | "tesisat_kombi"
  | "elektrikci"
  | "oto_servis_yikama"
  | "kuru_temizleme_terzi"
  | "nalbur_hirdavat"
  | "kirtasiye_fotokopi"
  | "telefon_bilgisayar_tamir"
  | "beyaz_esya_tamir"
  | "boyaci_tadilat_camci"
  | "mobilya_doseme"
  | "cicekci"
  | "su_tup_bayii"
  | "internet_elektronik"
  | "esnaf_kahve"
  | "esnaf_taki"
  | "esnaf_surucu_kursu"
  | "esnaf_fotografci"
  | "esnaf_diger";

export interface HaritaKategoriBilgi {
  kod: HaritaKategori;
  etiket: string;
  renk: string;
  rozetSinif: string;
  ikon: string;
  svg: string;
  eski?: boolean;
  sadeceEsnaf?: boolean;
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
  egitim_merkezi: {
    kod: "egitim_merkezi",
    etiket: "Eğitim Merkezi",
    renk: "#4338CA",
    rozetSinif: "bg-indigo-100 text-indigo-900 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-200 dark:border-indigo-700/50",
    ikon: "📖",
    svg: svgWrap('<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>'),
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
  zabita_belediye: {
    kod: "zabita_belediye",
    etiket: "Zabıta / Belediye Birimi",
    renk: "#1E40AF",
    rozetSinif: "bg-blue-100 text-blue-900 border-blue-200 dark:bg-blue-950/60 dark:text-blue-200 dark:border-blue-700/50",
    ikon: "🏢",
    svg: svgWrap('<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/>'),
  },
  kamu_kurumu: {
    kod: "kamu_kurumu",
    etiket: "Vergi / Nüfus / Tapu",
    renk: "#475569",
    rozetSinif: "bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-800/70 dark:text-slate-200 dark:border-slate-600/60",
    ikon: "🏛️",
    svg: svgWrap('<rect width="16" height="20" x="4" y="2" rx="2" ry="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M12 6h.01"/><path d="M12 10h.01"/><path d="M12 14h.01"/><path d="M16 10h.01"/><path d="M16 14h.01"/><path d="M8 10h.01"/><path d="M8 14h.01"/>'),
  },
  hastane_acil: {
    kod: "hastane_acil",
    etiket: "Hastane / Acil",
    renk: "#B91C1C",
    rozetSinif: "bg-red-100 text-red-900 border-red-300 dark:bg-red-950/60 dark:text-red-200 dark:border-red-700/50",
    ikon: "🚑",
    svg: svgWrap('<path d="M10 10H6"/><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.28a1 1 0 0 0-.684-.948l-1.923-.641a1 1 0 0 1-.578-.502l-1.539-3.076A1 1 0 0 0 16.382 8H14"/><path d="M8 8v4"/><path d="M9 18h6"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>'),
  },
  dis_klinigi: {
    kod: "dis_klinigi",
    etiket: "Diş Kliniği",
    renk: "#0E7490",
    rozetSinif: "bg-cyan-100 text-cyan-900 border-cyan-200 dark:bg-cyan-950/60 dark:text-cyan-200 dark:border-cyan-700/50",
    ikon: "🩺",
    svg: svgWrap('<path d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6 6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.2.2 0 1 0 .3.3"/><path d="M8 15v1a6 6 0 0 0 6 6 6 6 0 0 0 6-6v-4"/><circle cx="20" cy="10" r="2"/>'),
  },
  sosyal_tesis: {
    kod: "sosyal_tesis",
    etiket: "Sosyal Tesis / Kıraathane",
    renk: "#9A3412",
    rozetSinif: "bg-orange-100 text-orange-900 border-orange-200 dark:bg-orange-950/60 dark:text-orange-200 dark:border-orange-700/50",
    ikon: "☕",
    svg: svgWrap('<path d="M10 2v2"/><path d="M14 2v2"/><path d="M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1"/><path d="M6 2v2"/>'),
  },
  taziye_mahalle_evi: {
    kod: "taziye_mahalle_evi",
    etiket: "Taziye Evi / Mahalle Evi",
    renk: "#57534E",
    rozetSinif: "bg-stone-100 text-stone-800 border-stone-300 dark:bg-stone-800/70 dark:text-stone-200 dark:border-stone-600/60",
    ikon: "🏠",
    svg: svgWrap('<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'),
  },
  tarihi_cesme: {
    kod: "tarihi_cesme",
    etiket: "Tarihi Çeşme / Su İstasyonu",
    renk: "#0369A1",
    rozetSinif: "bg-sky-100 text-sky-900 border-sky-200 dark:bg-sky-950/60 dark:text-sky-200 dark:border-sky-700/50",
    ikon: "💧",
    svg: svgWrap('<path d="M7 16.3c2.2 0 4-1.83 4-4.05 0-1.16-.57-2.26-1.71-3.19S7.29 6.75 7 5.3c-.29 1.45-1.14 2.84-2.29 3.76S3 11.1 3 12.25c0 2.22 1.8 4.05 4 4.05z"/><path d="M12.56 6.6A10.97 10.97 0 0 0 14 3.02c.5 2.5 2 4.9 4 6.5s3 3.5 3 5.5a6.98 6.98 0 0 1-11.91 4.97"/>'),
  },
  minibus_duragi: {
    kod: "minibus_duragi",
    etiket: "Minibüs / Dolmuş Durağı",
    renk: "#3B82F6",
    rozetSinif: "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950/60 dark:text-blue-200 dark:border-blue-700/50",
    ikon: "🚐",
    svg: svgWrap('<path d="M4 6 2 7"/><path d="M10 6h4"/><path d="m22 7-2-1"/><rect width="16" height="16" x="4" y="3" rx="2"/><path d="M4 11h16"/><path d="M8 15h.01"/><path d="M16 15h.01"/><path d="M6 19v2"/><path d="M18 21v-2"/>'),
  },
  sarj_istasyonu: {
    kod: "sarj_istasyonu",
    etiket: "Elektrikli Araç Şarj İstasyonu",
    renk: "#059669",
    rozetSinif: "bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-700/50",
    ikon: "⚡",
    svg: svgWrap('<path d="M15 7h1a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-2"/><path d="M6 7H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h1"/><path d="m11 7-3 5h4l-3 5"/><line x1="22" x2="22" y1="11" y2="13"/>'),
  },
  kres_anaokulu: {
    kod: "kres_anaokulu",
    etiket: "Kreş / Anaokulu",
    renk: "#EC4899",
    rozetSinif: "bg-pink-100 text-pink-800 border-pink-200 dark:bg-pink-950/60 dark:text-pink-200 dark:border-pink-700/50",
    ikon: "👶",
    svg: svgWrap('<path d="M9 12h.01"/><path d="M15 12h.01"/><path d="M10 16c.5.3 1.2.5 2 .5s1.5-.2 2-.5"/><path d="M19 6.3a9 9 0 0 1 1.8 3.9 2 2 0 0 1 0 3.6 9 9 0 0 1-17.6 0 2 2 0 0 1 0-3.6A9 9 0 0 1 12 3c2 0 3.5 1.1 3.5 2.5s-.9 2.5-2 2.5c-.8 0-1.5-.4-1.5-1"/>'),
  },
  cocuk_oyun_alani: {
    kod: "cocuk_oyun_alani",
    etiket: "Çocuk Oyun Alanı",
    renk: "#F59E0B",
    rozetSinif: "bg-amber-100 text-amber-900 border-amber-200 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-700/50",
    ikon: "😊",
    svg: svgWrap('<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" x2="9.01" y1="9" y2="9"/><line x1="15" x2="15.01" y1="9" y2="9"/>'),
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
    eski: true,
  },
  berber_kuafor: {
    kod: "berber_kuafor",
    etiket: "Berber / Kuaför",
    renk: "#EC4899",
    rozetSinif: "bg-pink-100 text-pink-800 border-pink-200 dark:bg-pink-950/60 dark:text-pink-200 dark:border-pink-700/50",
    ikon: "✂️",
    svg: svgWrap('<circle cx="6" cy="6" r="3"/><path d="M8.12 8.12 12 12"/><path d="M20 4 8.12 15.88"/><circle cx="6" cy="18" r="3"/><path d="M14.8 14.8 20 20"/>'),
    sadeceEsnaf: true,
  },
  guzellik_estetik: {
    kod: "guzellik_estetik",
    etiket: "Güzellik / Estetik",
    renk: "#D946EF",
    rozetSinif: "bg-fuchsia-100 text-fuchsia-800 border-fuchsia-200 dark:bg-fuchsia-950/60 dark:text-fuchsia-200 dark:border-fuchsia-700/50",
    ikon: "✨",
    svg: svgWrap('<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/><path d="M20 3v4"/><path d="M22 5h-4"/><path d="M4 17v2"/><path d="M5 18H3"/>'),
    sadeceEsnaf: true,
  },
  yeme_icme_kafe: {
    kod: "yeme_icme_kafe",
    etiket: "Restoran / Kafe",
    renk: "#EA580C",
    rozetSinif: "bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-950/60 dark:text-orange-200 dark:border-orange-700/50",
    ikon: "🍽️",
    svg: svgWrap('<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>'),
    sadeceEsnaf: true,
  },
  firin_pastane: {
    kod: "firin_pastane",
    etiket: "Fırın / Pastane",
    renk: "#B45309",
    rozetSinif: "bg-amber-100 text-amber-900 border-amber-200 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-700/50",
    ikon: "🥐",
    svg: svgWrap('<path d="m4.6 13.11 5.79-3.21c1.89-1.05 4.79 1.78 3.71 3.71l-3.22 5.81C8.8 23.16.79 15.23 4.6 13.11Z"/><path d="m10.5 9.5-1-2.29C9.2 6.48 8.8 6 8 6H4.5C2.79 6 2 6.5 2 8.5a7.71 7.71 0 0 0 2 4.83"/><path d="M8 6c0-1.55.24-4-2-4-2 0-2.5 2.17-2.5 4"/><path d="m14.5 13.5 2.29 1c.73.3 1.21.7 1.21 1.5v3.5c0 1.71-.5 2.5-2.5 2.5a7.71 7.71 0 0 1-4.83-2"/><path d="M18 16c1.55 0 4-.24 4 2 0 2-2.17 2.5-4 2.5"/>'),
    sadeceEsnaf: true,
  },
  cilingir: {
    kod: "cilingir",
    etiket: "Çilingir",
    renk: "#CA8A04",
    rozetSinif: "bg-yellow-100 text-yellow-900 border-yellow-200 dark:bg-yellow-950/60 dark:text-yellow-200 dark:border-yellow-700/50",
    ikon: "🔑",
    svg: svgWrap('<path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z"/><circle cx="16.5" cy="7.5" r=".5" fill="#FFFFFF"/>'),
    sadeceEsnaf: true,
  },
  tesisat_kombi: {
    kod: "tesisat_kombi",
    etiket: "Tesisat / Kombi",
    renk: "#0369A1",
    rozetSinif: "bg-sky-100 text-sky-900 border-sky-200 dark:bg-sky-950/60 dark:text-sky-200 dark:border-sky-700/50",
    ikon: "🔧",
    svg: svgWrap('<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>'),
    sadeceEsnaf: true,
  },
  elektrikci: {
    kod: "elektrikci",
    etiket: "Elektrikçi",
    renk: "#EAB308",
    rozetSinif: "bg-yellow-100 text-yellow-900 border-yellow-200 dark:bg-yellow-950/60 dark:text-yellow-200 dark:border-yellow-700/50",
    ikon: "⚡",
    svg: svgWrap('<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>'),
    sadeceEsnaf: true,
  },
  oto_servis_yikama: {
    kod: "oto_servis_yikama",
    etiket: "Oto Servis / Yıkama",
    renk: "#475569",
    rozetSinif: "bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-800/70 dark:text-slate-200 dark:border-slate-600/60",
    ikon: "🚗",
    svg: svgWrap('<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>'),
    sadeceEsnaf: true,
  },
  kuru_temizleme_terzi: {
    kod: "kuru_temizleme_terzi",
    etiket: "Kuru Temizleme / Terzi",
    renk: "#0891B2",
    rozetSinif: "bg-cyan-100 text-cyan-900 border-cyan-200 dark:bg-cyan-950/60 dark:text-cyan-200 dark:border-cyan-700/50",
    ikon: "👔",
    svg: svgWrap('<path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/>'),
    sadeceEsnaf: true,
  },
  nalbur_hirdavat: {
    kod: "nalbur_hirdavat",
    etiket: "Nalbur / Hırdavat",
    renk: "#78350F",
    rozetSinif: "bg-amber-100 text-amber-950 border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-700/50",
    ikon: "🔨",
    svg: svgWrap('<path d="m15 12-8.373 8.373a1 1 0 1 1-3-3L12 9"/><path d="m18 15 4-4"/><path d="m21.5 11.5-1.914-1.914A2 2 0 0 1 19 8.172V7l-2.26-2.26a6 6 0 0 0-4.202-1.756L9 2.96l.92.82A6.18 6.18 0 0 1 12 8.4V10l2 2h1.172a2 2 0 0 1 1.414.586L18.5 14.5"/>'),
    sadeceEsnaf: true,
  },
  kirtasiye_fotokopi: {
    kod: "kirtasiye_fotokopi",
    etiket: "Kırtasiye / Fotokopi",
    renk: "#6366F1",
    rozetSinif: "bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-200 dark:border-indigo-700/50",
    ikon: "🖨️",
    svg: svgWrap('<path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6"/><rect x="6" y="14" width="12" height="8" rx="1"/>'),
    sadeceEsnaf: true,
  },
  telefon_bilgisayar_tamir: {
    kod: "telefon_bilgisayar_tamir",
    etiket: "Telefon / Bilgisayar Tamir",
    renk: "#2563EB",
    rozetSinif: "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950/60 dark:text-blue-200 dark:border-blue-700/50",
    ikon: "📱",
    svg: svgWrap('<rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><path d="M12 18h.01"/>'),
    sadeceEsnaf: true,
  },
  beyaz_esya_tamir: {
    kod: "beyaz_esya_tamir",
    etiket: "Beyaz Eşya / Elektronik Tamir",
    renk: "#0F766E",
    rozetSinif: "bg-teal-100 text-teal-900 border-teal-200 dark:bg-teal-950/60 dark:text-teal-200 dark:border-teal-700/50",
    ikon: "🔌",
    svg: svgWrap('<path d="M12 22v-5"/><path d="M9 8V2"/><path d="M15 8V2"/><path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z"/>'),
    sadeceEsnaf: true,
  },
  boyaci_tadilat_camci: {
    kod: "boyaci_tadilat_camci",
    etiket: "Boyacı / Tadilat / Camcı",
    renk: "#C2410C",
    rozetSinif: "bg-orange-100 text-orange-900 border-orange-200 dark:bg-orange-950/60 dark:text-orange-200 dark:border-orange-700/50",
    ikon: "🖌️",
    svg: svgWrap('<path d="m14.622 17.897-10.68-2.913"/><path d="M18.376 2.622a1 1 0 1 1 3.002 3.002L17.36 9.643a.5.5 0 0 0 0 .707l.944.944a2.41 2.41 0 0 1 0 3.408l-.944.944a.5.5 0 0 1-.707 0L8.354 7.348a.5.5 0 0 1 0-.707l.944-.944a2.41 2.41 0 0 1 3.408 0l.944.944a.5.5 0 0 0 .707 0z"/><path d="M9 8c-1.804 2.71-3.97 3.46-6.583 3.948a.507.507 0 0 0-.302.819l7.32 8.883a1 1 0 0 0 1.185.204C12.735 20.405 16 16.792 16 15"/>'),
    sadeceEsnaf: true,
  },
  mobilya_doseme: {
    kod: "mobilya_doseme",
    etiket: "Mobilya / Döşeme",
    renk: "#92400E",
    rozetSinif: "bg-amber-100 text-amber-900 border-amber-200 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-700/50",
    ikon: "🛋️",
    svg: svgWrap('<path d="M20 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v3"/><path d="M2 16a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5a2 2 0 0 0-4 0v1.5a.5.5 0 0 1-.5.5h-11a.5.5 0 0 1-.5-.5V11a2 2 0 0 0-4 0z"/><path d="M4 18v2"/><path d="M20 18v2"/><path d="M12 4v9"/>'),
    sadeceEsnaf: true,
  },
  cicekci: {
    kod: "cicekci",
    etiket: "Çiçekçi",
    renk: "#E11D48",
    rozetSinif: "bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-700/50",
    ikon: "🌸",
    svg: svgWrap('<path d="M12 5a3 3 0 1 1 3 3m-3-3a3 3 0 1 0-3 3m3-3v1M9 8a3 3 0 1 0 3 3M9 8h1m5 0a3 3 0 1 1-3 3m3-3h-1m-2 3v-1"/><circle cx="12" cy="8" r="2"/><path d="M12 10v12"/><path d="M12 22c4.2 0 7-1.667 7-5-4.2 0-7 1.667-7 5Z"/><path d="M12 22c-4.2 0-7-1.667-7-5 4.2 0 7 1.667 7 5Z"/>'),
    sadeceEsnaf: true,
  },
  su_tup_bayii: {
    kod: "su_tup_bayii",
    etiket: "Su / Tüp Bayii",
    renk: "#0284C7",
    rozetSinif: "bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-200 dark:border-sky-700/50",
    ikon: "💧",
    svg: svgWrap('<path d="M7 16.3c2.2 0 4-1.83 4-4.05 0-1.16-.57-2.26-1.71-3.19S7.29 6.75 7 5.3c-.29 1.45-1.14 2.84-2.29 3.76S3 11.1 3 12.25c0 2.22 1.8 4.05 4 4.05z"/><path d="M12.56 6.6A10.97 10.97 0 0 0 14 3.02c.5 2.5 2 4.9 4 6.5s3 3.5 3 5.5a6.98 6.98 0 0 1-11.91 4.97"/>'),
    sadeceEsnaf: true,
  },
  internet_elektronik: {
    kod: "internet_elektronik",
    etiket: "İnternet / Elektrik-Elektronik",
    renk: "#4F46E5",
    rozetSinif: "bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-200 dark:border-indigo-700/50",
    ikon: "📶",
    svg: svgWrap('<path d="M12 20h.01"/><path d="M2 8.82a15 15 0 0 1 20 0"/><path d="M5 12.859a10 10 0 0 1 14 0"/><path d="M8.5 16.429a5 5 0 0 1 7 0"/>'),
    sadeceEsnaf: true,
  },
  esnaf_kahve: {
    kod: "esnaf_kahve",
    etiket: "Kafe / Kahve",
    renk: "#6F4E37",
    rozetSinif: "bg-amber-100 text-amber-950 border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-700/50",
    ikon: "☕",
    svg: svgWrap('<path d="M10 2v2"/><path d="M14 2v2"/><path d="M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1"/><path d="M6 2v2"/>'),
    sadeceEsnaf: true,
  },
  esnaf_taki: {
    kod: "esnaf_taki",
    etiket: "Takı / Bijuteri",
    renk: "#6B4E9B",
    rozetSinif: "bg-purple-100 text-purple-900 border-purple-200 dark:bg-purple-950/60 dark:text-purple-200 dark:border-purple-700/50",
    ikon: "💎",
    svg: svgWrap('<path d="M6 3h12l4 6-10 13L2 9Z"/><path d="M11 3 8 9l4 13 4-13-3-6"/><path d="M2 9h20"/>'),
    sadeceEsnaf: true,
  },
  esnaf_surucu_kursu: {
    kod: "esnaf_surucu_kursu",
    etiket: "Sürücü Kursu",
    renk: "#0369A1",
    rozetSinif: "bg-sky-100 text-sky-900 border-sky-200 dark:bg-sky-950/60 dark:text-sky-200 dark:border-sky-700/50",
    ikon: "🚗",
    svg: svgWrap('<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>'),
    sadeceEsnaf: true,
  },
  esnaf_fotografci: {
    kod: "esnaf_fotografci",
    etiket: "Fotoğrafçı",
    renk: "#334155",
    rozetSinif: "bg-slate-100 text-slate-900 border-slate-200 dark:bg-slate-900/60 dark:text-slate-200 dark:border-slate-700/50",
    ikon: "📷",
    svg: svgWrap('<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>'),
    sadeceEsnaf: true,
  },
  esnaf_diger: {
    kod: "esnaf_diger",
    etiket: "Esnaf / İşletme",
    renk: "#1B4332",
    rozetSinif: "bg-emerald-100 text-emerald-900 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-700/50",
    ikon: "🏪",
    svg: svgWrap('<path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"/><path d="M2 7h20"/><path d="M22 7v3a2 2 0 0 1-2 2a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 16 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 12 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 8 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 4 12a2 2 0 0 1-2-2V7"/>'),
    sadeceEsnaf: true,
  },
};

export const HARITA_KATEGORI_LISTESI: HaritaKategoriBilgi[] = Object.values(HARITA_KATEGORI)
  .filter((k) => !k.eski && !k.sadeceEsnaf)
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
    case "egitim_merkezi":
      return <BookOpen size={size} className={className} />;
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
    case "zabita_belediye":
      return <Building2 size={size} className={className} />;
    case "kamu_kurumu":
      return <Building size={size} className={className} />;
    case "hastane_acil":
      return <Ambulance size={size} className={className} />;
    case "dis_klinigi":
      return <Stethoscope size={size} className={className} />;
    case "sosyal_tesis":
      return <Coffee size={size} className={className} />;
    case "taziye_mahalle_evi":
      return <Home size={size} className={className} />;
    case "tarihi_cesme":
      return <Droplets size={size} className={className} />;
    case "minibus_duragi":
      return <BusFront size={size} className={className} />;
    case "sarj_istasyonu":
      return <BatteryCharging size={size} className={className} />;
    case "kres_anaokulu":
      return <Baby size={size} className={className} />;
    case "cocuk_oyun_alani":
      return <Smile size={size} className={className} />;
    case "berber_kuafor":
      return <Scissors size={size} className={className} />;
    case "guzellik_estetik":
      return <Sparkles size={size} className={className} />;
    case "yeme_icme_kafe":
      return <Utensils size={size} className={className} />;
    case "firin_pastane":
      return <Croissant size={size} className={className} />;
    case "cilingir":
      return <KeyRound size={size} className={className} />;
    case "tesisat_kombi":
      return <Wrench size={size} className={className} />;
    case "elektrikci":
      return <Zap size={size} className={className} />;
    case "oto_servis_yikama":
      return <Car size={size} className={className} />;
    case "kuru_temizleme_terzi":
      return <Shirt size={size} className={className} />;
    case "nalbur_hirdavat":
      return <Hammer size={size} className={className} />;
    case "kirtasiye_fotokopi":
      return <Printer size={size} className={className} />;
    case "telefon_bilgisayar_tamir":
      return <Smartphone size={size} className={className} />;
    case "beyaz_esya_tamir":
      return <Plug size={size} className={className} />;
    case "boyaci_tadilat_camci":
      return <Paintbrush size={size} className={className} />;
    case "mobilya_doseme":
      return <Sofa size={size} className={className} />;
    case "cicekci":
      return <Flower2 size={size} className={className} />;
    case "su_tup_bayii":
      return <Droplets size={size} className={className} />;
    case "internet_elektronik":
      return <Wifi size={size} className={className} />;
    case "esnaf_kahve":
      return <Coffee size={size} className={className} />;
    case "esnaf_taki":
      return <Gem size={size} className={className} />;
    case "esnaf_surucu_kursu":
      return <Car size={size} className={className} />;
    case "esnaf_fotografci":
      return <Camera size={size} className={className} />;
    case "esnaf_diger":
      return <Store size={size} className={className} />;
    default:
      return <MapPin size={size} className={className} />;
  }
}
