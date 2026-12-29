import {
  Bike,
  BookOpen,
  Briefcase,
  Brush,
  CakeSlice,
  Camera,
  Car,
  Coffee,
  Croissant,
  Dumbbell,
  Flower2,
  Gem,
  GraduationCap,
  Hammer,
  Home,
  KeyRound,
  Laptop,
  Music,
  PawPrint,
  Pill,
  Pizza,
  Scissors,
  Shirt,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Soup,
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
  { ad: "Coffee", etiket: "Kafe / Kahve", Bilesen: Coffee },
  { ad: "ShoppingBag", etiket: "Market / Alışveriş", Bilesen: ShoppingBag },
  { ad: "ShoppingCart", etiket: "Sepet / Süpermarket", Bilesen: ShoppingCart },
  { ad: "Croissant", etiket: "Fırın / Kruvasan", Bilesen: Croissant },
  { ad: "CakeSlice", etiket: "Pastane / Tatlı", Bilesen: CakeSlice },
  { ad: "Pizza", etiket: "Pizza", Bilesen: Pizza },
  { ad: "Soup", etiket: "Çorba / Ev Yemeği", Bilesen: Soup },
  { ad: "PawPrint", etiket: "Pet Shop / Veteriner", Bilesen: PawPrint },
  { ad: "Gem", etiket: "Takı / Elmas", Bilesen: Gem },
  { ad: "Scissors", etiket: "Berber / Kuaför", Bilesen: Scissors },
  { ad: "Wrench", etiket: "Tamir / Tesisat", Bilesen: Wrench },
  { ad: "Hammer", etiket: "Nalbur / Hırdavat", Bilesen: Hammer },
  { ad: "Stethoscope", etiket: "Sağlık / Klinik", Bilesen: Stethoscope },
  { ad: "Pill", etiket: "Eczane", Bilesen: Pill },
  { ad: "GraduationCap", etiket: "Eğitim / Kurs", Bilesen: GraduationCap },
  { ad: "BookOpen", etiket: "Kırtasiye / Kitap", Bilesen: BookOpen },
  { ad: "Flower2", etiket: "Çiçekçi", Bilesen: Flower2 },
  { ad: "Shirt", etiket: "Giyim / Terzi", Bilesen: Shirt },
  { ad: "Smartphone", etiket: "Telefon / Mobil", Bilesen: Smartphone },
  { ad: "Laptop", etiket: "Bilgisayar / Teknik", Bilesen: Laptop },
  { ad: "Car", etiket: "Araç / Sürücü Kursu", Bilesen: Car },
  { ad: "Camera", etiket: "Fotoğrafçı", Bilesen: Camera },
  { ad: "Dumbbell", etiket: "Spor Salonu", Bilesen: Dumbbell },
  { ad: "Home", etiket: "Ev / Emlak", Bilesen: Home },
  { ad: "KeyRound", etiket: "Çilingir", Bilesen: KeyRound },
  { ad: "Sparkles", etiket: "Güzellik / Estetik", Bilesen: Sparkles },
  { ad: "Brush", etiket: "Boya / Sanat", Bilesen: Brush },
  { ad: "Music", etiket: "Müzik", Bilesen: Music },
  { ad: "Bike", etiket: "Bisiklet / Kurye", Bilesen: Bike },
  { ad: "Briefcase", etiket: "Ofis / Hizmet", Bilesen: Briefcase },
];

const IKON_HARITA = new Map<string, LucideIcon>(
  ESNAF_IKON_HAVUZU.map((x) => [x.ad, x.Bilesen])
);

/** Eski kısa pin ikon değerlerini (`kahve`, `taki`) yeni Lucide ikon adlarına eşler. */
export function esnafPinIkonuNormalize(deger?: string | null): string | null {
  const temiz = (deger ?? "").trim();
  if (!temiz || temiz === "varsayilan") return null;
  if (temiz === "kahve") return "Coffee";
  if (temiz === "taki") return "Gem";
  if (IKON_HARITA.has(temiz)) return temiz;
  return null;
}

export const ESNAF_PIN_RENKLERI: ReadonlyArray<{ hex: string; ad: string }> = [
  { hex: "#164E3B", ad: "Koyu Yeşil" },
  { hex: "#0F766E", ad: "Zümrüt / Teal" },
  { hex: "#059669", ad: "Açık Zümrüt" },
  { hex: "#9A3412", ad: "Kahverengi" },
  { hex: "#B45309", ad: "Hardal / Altın" },
  { hex: "#EA580C", ad: "Turuncu" },
  { hex: "#0284C7", ad: "Mavi / Petrol" },
  { hex: "#DB2777", ad: "Pembe / Fuşya" },
  { hex: "#DC2626", ad: "Kırmızı" },
];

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

const MENU_URUN_ANAHTARLARI = [
  "restoran",
  "kafe",
  "cafe",
  "pastane",
  "firin",
  "tatli",
  "lokanta",
  "yemek",
  "bufe",
  "market",
  "manav",
  "kasap",
  "kahve",
  "doner",
  "kebap",
  "pizza",
  "burger",
  "unlu",
];

/** Yeme-içme/market kategorilerinde "MENÜ / ÜRÜN GÖRSELLERİ", diğerlerinde "GALERİ" döndürür. */
export function esnafGaleriBasligi(
  kategoriSlug?: string | null,
  kategoriAd?: string | null
): string {
  const norm = (s: string) =>
    s
      .toLocaleLowerCase("tr-TR")
      .replace(/ğ/g, "g")
      .replace(/ü/g, "u")
      .replace(/ş/g, "s")
      .replace(/ı/g, "i")
      .replace(/ö/g, "o")
      .replace(/ç/g, "c");
  const metin = `${norm(kategoriSlug ?? "")} ${norm(kategoriAd ?? "")}`;
  return MENU_URUN_ANAHTARLARI.some((k) => metin.includes(k))
    ? "MENÜ / ÜRÜN GÖRSELLERİ"
    : "GALERİ";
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
