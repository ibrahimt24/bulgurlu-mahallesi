import {
  BookOpen,
  Camera,
  Car,
  Coffee,
  Croissant,
  Dumbbell,
  Flower2,
  GraduationCap,
  Home,
  PawPrint,
  Pill,
  Scissors,
  Shirt,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Stethoscope,
  Store,
  Utensils,
  Wrench,
  type LucideIcon,
} from "lucide-react";

export interface EsnafIkonSecenek {
  ad: string;
  etiket: string;
  Bilesen: LucideIcon;
}

export const ESNAF_IKON_HAVUZU: ReadonlyArray<EsnafIkonSecenek> = [
  { ad: "Store", etiket: "Mağaza", Bilesen: Store },
  { ad: "Utensils", etiket: "Yeme-İçme", Bilesen: Utensils },
  { ad: "Coffee", etiket: "Kafe", Bilesen: Coffee },
  { ad: "Croissant", etiket: "Fırın", Bilesen: Croissant },
  { ad: "ShoppingBag", etiket: "Market", Bilesen: ShoppingBag },
  { ad: "PawPrint", etiket: "Pet Shop", Bilesen: PawPrint },
  { ad: "Car", etiket: "Araç / Kurs", Bilesen: Car },
  { ad: "Camera", etiket: "Fotoğraf", Bilesen: Camera },
  { ad: "Scissors", etiket: "Kuaför", Bilesen: Scissors },
  { ad: "Sparkles", etiket: "Takı / Estetik", Bilesen: Sparkles },
  { ad: "Wrench", etiket: "Tamir / Tesisat", Bilesen: Wrench },
  { ad: "Stethoscope", etiket: "Sağlık", Bilesen: Stethoscope },
  { ad: "Pill", etiket: "Eczane", Bilesen: Pill },
  { ad: "GraduationCap", etiket: "Eğitim", Bilesen: GraduationCap },
  { ad: "BookOpen", etiket: "Kırtasiye", Bilesen: BookOpen },
  { ad: "Flower2", etiket: "Çiçekçi", Bilesen: Flower2 },
  { ad: "Shirt", etiket: "Giyim / Terzi", Bilesen: Shirt },
  { ad: "Smartphone", etiket: "Telefon / Teknoloji", Bilesen: Smartphone },
  { ad: "Dumbbell", etiket: "Spor", Bilesen: Dumbbell },
  { ad: "Home", etiket: "Ev / Emlak", Bilesen: Home },
];

const IKON_HARITA = new Map<string, LucideIcon>(
  ESNAF_IKON_HAVUZU.map((x) => [x.ad, x.Bilesen])
);

export const ESNAF_RENK_PALETI: ReadonlyArray<{ hex: string; ad: string }> = [
  { hex: "#0F766E", ad: "Petrol Yeşili" },
  { hex: "#1B4332", ad: "Koyu Yeşil" },
  { hex: "#EA580C", ad: "Turuncu" },
  { hex: "#6F4E37", ad: "Kahve" },
  { hex: "#6B4E9B", ad: "Mürdüm Mor" },
  { hex: "#0369A1", ad: "Koyu Mavi" },
  { hex: "#334155", ad: "Koyu Gri" },
  { hex: "#BE123C", ad: "Bordo" },
  { hex: "#B45309", ad: "Kehribar" },
  { hex: "#4338CA", ad: "İndigo" },
];

export function esnafIkonBileseni(ikonAdi?: string | null): LucideIcon {
  if (ikonAdi && IKON_HARITA.has(ikonAdi)) {
    return IKON_HARITA.get(ikonAdi)!;
  }
  return Store;
}

export function EsnafKategoriIkon({
  ikon,
  size = 16,
  className = "",
}: {
  ikon?: string | null;
  size?: number;
  className?: string;
}) {
  const Bilesen = esnafIkonBileseni(ikon);
  return <Bilesen size={size} className={className} />;
}

export function esnafKategoriSlugUret(ad: string): string {
  return ad
    .toLocaleLowerCase("tr-TR")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ı/g, "i")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
}
