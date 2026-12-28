export type Sekme =
  | "ozet"
  | "duyurular"
  | "haberler"
  | "ihbarlar"
  | "hikayeler"
  | "eczaneler"
  | "esnaf"
  | "esnaf_sistemi"
  | "sponsorlar"
  | "harita"
  | "onemli_noktalar"
  | "guncellemeler"
  | "geri_bildirimler";

export const SEKMELER: [Sekme, string][] = [
  ["ozet", "Özet"],
  ["hikayeler", "Hikayeler"],
  ["ihbarlar", "İhbarlar"],
  ["duyurular", "Duyurular"],
  ["haberler", "Haberler"],
  ["eczaneler", "Eczaneler"],
  ["esnaf", "Esnaf"],
  ["harita", "Harita Noktaları"],
  ["onemli_noktalar", "Önemli Noktalar"],
  ["guncellemeler", "Uygulama Güncellemeleri"],
  ["geri_bildirimler", "Şikayet & Öneriler"],
  ["esnaf_sistemi", "Esnaf Sistemi"],
];

export const ADMIN_GIRDI =
  "w-full rounded-lg border border-gumus-koyu bg-white px-3 py-2 text-base text-lacivert outline-none focus:border-vurgu sm:text-sm";
export const ADMIN_BTN =
  "rounded-lg bg-vurgu px-4 py-2 text-sm font-semibold text-white disabled:opacity-60";
export const ADMIN_KART =
  "rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm";
