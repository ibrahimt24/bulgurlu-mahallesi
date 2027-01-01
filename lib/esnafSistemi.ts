import { createClient } from "@/lib/supabase/client";
import type { MahalleId } from "@/lib/mahalleler";
import type { HaritaKategori } from "@/lib/haritaKategorileri";
import type {
  EsnafBolge,
  EsnafHareketTuru,
  EsnafIsletme,
  EsnafKategoriKayit,
} from "@/components/admin/esnaf-sistemi/tipler";

export const GUVENLI_ISLETME_SUTUNLARI =
  "id,bolge_id,kategori_id,ad,adres,lat,lng,telefon,whatsapp,instagram,web_sitesi,katalog_url,pin_ikonu,pin_rengi,calisma_saatleri,aciklama,ek_aciklama,isletme_tipi,paket,paket_bitis_tarihi,kurucu_uye,sponsorlu,sponsor_bitis,siparis_url,kampanya_metni,hero_goster,hero_bitis_tarihi,esnafta_goster,gel_al_aktif,paket_aktif,min_paket_tutari,kapida_nakit,kapida_kart,yemek_karti,nakit,kredi_karti,banka_karti,randevu_aktif,menu_gorselleri,vitrin_gorseli_url,vitrin_odak,hayvan_dostu,gecici_paket_servis_kapali_bitis,gecici_sadece_nakit_bitis,menu_guncelleme_tarihi,aktif,olusturma_tarihi,guncelleme_tarihi";

export function geciciDurumAktifMi(bitis?: string | null): boolean {
  if (!bitis) return false;
  const ms = new Date(bitis).getTime();
  return Number.isFinite(ms) && ms > Date.now();
}

export function mahalleDestekcisiAktifMi(
  isletme?: { paket?: string | null; paket_bitis_tarihi?: string | null } | null
): boolean {
  if (!isletme || isletme.paket !== "mahalle_destekcisi") return false;
  if (!isletme.paket_bitis_tarihi) return true;
  const bugun = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(
    new Date()
  );
  return isletme.paket_bitis_tarihi.slice(0, 10) >= bugun;
}

export function esnafIsletmeSponsorAktifMi(
  isletme?: { sponsorlu?: boolean | null; sponsor_bitis?: string | null } | null,
  bugun?: string
): boolean {
  if (!isletme || isletme.sponsorlu !== true) return false;
  if (!isletme.sponsor_bitis) return true;
  const referansGun =
    bugun ??
    new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(new Date());
  return isletme.sponsor_bitis.slice(0, 10) >= referansGun;
}

export function esnafIsletmeHeroAktifMi(
  isletme?: { hero_goster?: boolean | null; hero_bitis_tarihi?: string | null } | null,
  bugun?: string
): boolean {
  if (!isletme || isletme.hero_goster !== true) return false;
  if (!isletme.hero_bitis_tarihi) return true;
  const referansGun =
    bugun ??
    new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(new Date());
  return isletme.hero_bitis_tarihi.slice(0, 10) >= referansGun;
}

export function geciciDurumSaatMetni(bitis?: string | null): string {
  if (!bitis) return "";
  const d = new Date(bitis);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("tr-TR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export interface EsnafSistemiVeri {
  bolgeler: EsnafBolge[];
  kategoriler: EsnafKategoriKayit[];
  isletmeler: EsnafIsletme[];
}

export type VitrinOdakMod = "cover" | "contain";

export interface VitrinOdak {
  x: number;
  y: number;
  zoom: number;
  mod: VitrinOdakMod;
}

export function vitrinOdakParse(deger?: string | null): VitrinOdak {
  const m = (deger ?? "")
    .trim()
    .match(/^(\d{1,3})%\s+(\d{1,3})%(?:\s+(\d{2,3})%)?(?:\s+(cover|contain))?$/i);
  if (!m) return { x: 50, y: 50, zoom: 100, mod: "cover" };
  const x = Math.max(0, Math.min(100, Number(m[1])));
  const y = Math.max(0, Math.min(100, Number(m[2])));
  const hamZoom = m[3] ? Number(m[3]) : 100;
  const zoom = Number.isFinite(hamZoom) ? Math.max(50, Math.min(250, Math.round(hamZoom))) : 100;
  const mod: VitrinOdakMod = m[4]?.toLowerCase() === "contain" ? "contain" : "cover";
  if (!Number.isFinite(x) || !Number.isFinite(y)) return { x: 50, y: 50, zoom: 100, mod: "cover" };
  return { x, y, zoom, mod };
}

export function vitrinOdakFormatla(
  x: number,
  y: number,
  zoom = 100,
  mod: VitrinOdakMod = "cover"
): string {
  const cx = Math.max(0, Math.min(100, Math.round(x)));
  const cy = Math.max(0, Math.min(100, Math.round(y)));
  const cz = Math.max(50, Math.min(250, Math.round(zoom)));
  const temizMod: VitrinOdakMod = mod === "contain" ? "contain" : "cover";
  if (cz === 100 && temizMod === "cover") return `${cx}% ${cy}%`;
  if (temizMod === "contain") return `${cx}% ${cy}% ${cz}% contain`;
  return `${cx}% ${cy}% ${cz}%`;
}

export function esnafInstagramLinki(deger?: string | null): string | null {
  const temiz = (deger ?? "").trim();
  if (!temiz) return null;
  if (/^https?:\/\//i.test(temiz)) {
    try {
      const u = new URL(temiz);
      if (!/(^|\.)instagram\.com$/i.test(u.hostname)) return null;
      const kullanici = u.pathname.replace(/^\/+|\/+$/g, "").split("/")[0];
      if (!kullanici || !/^[a-zA-Z0-9._]{1,60}$/.test(kullanici)) return null;
      return `https://instagram.com/${kullanici}`;
    } catch {
      return null;
    }
  }
  const kullanici = temiz.replace(/^@+/, "").replace(/^\/+|\/+$/g, "").split("/")[0];
  if (!kullanici || !/^[a-zA-Z0-9._]{1,60}$/.test(kullanici)) return null;
  return `https://instagram.com/${kullanici}`;
}

export function esnafInstagramEtiketi(deger?: string | null): string | null {
  const link = esnafInstagramLinki(deger);
  if (!link) return null;
  const parca = link.split("/").pop();
  return parca ? `@${parca}` : null;
}

export function esnafKategoriYardimci(kategori?: {
  ad?: string | null;
  slug?: string | null;
  gel_al_destegi?: boolean;
  paket_servis_destegi?: boolean;
  nakit_destegi?: boolean;
  kredi_karti_destegi?: boolean;
  banka_karti_destegi?: boolean;
  yemek_karti_destegi?: boolean;
} | null): {
  marketMi: boolean;
  petShopMu: boolean;
  paketServisEtiketi: string;
  gelAlGoster: boolean;
  paketServisGoster: boolean;
  nakitGoster: boolean;
  krediKartiGoster: boolean;
  bankaKartiGoster: boolean;
  yemekKartiGoster: boolean;
} {
  const norm = (s: string) =>
    s
      .toLocaleLowerCase("tr-TR")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/ı/g, "i")
      .replace(/[_\s-]+/g, "")
      .trim();
  const adN = norm(kategori?.ad ?? "");
  const slugN = norm(kategori?.slug ?? "");
  const marketMi = adN.includes("market") || slugN.includes("market");
  const petShopMu = adN.includes("petshop") || slugN.includes("petshop");
  const takiMi = slugN.includes("takibijuteri") || adN.includes("takibijuteri") || adN.includes("bijuteri");
  const varsayilanYemekKarti =
    !petShopMu &&
    !takiMi &&
    !slugN.includes("surucukursu") &&
    !slugN.includes("fotografci");
  return {
    marketMi,
    petShopMu,
    paketServisEtiketi: marketMi || petShopMu ? "Adrese Teslim" : "Paket Servis",
    gelAlGoster: kategori?.gel_al_destegi ?? true,
    paketServisGoster: kategori?.paket_servis_destegi ?? true,
    nakitGoster: kategori?.nakit_destegi ?? true,
    krediKartiGoster: kategori?.kredi_karti_destegi ?? true,
    bankaKartiGoster: kategori?.banka_karti_destegi ?? true,
    yemekKartiGoster: kategori?.yemek_karti_destegi ?? varsayilanYemekKarti,
  };
}

export function esnafWebSitesiLinki(deger?: string | null): string | null {
  const temiz = (deger ?? "").trim();
  if (!temiz) return null;
  const aday = /^https?:\/\//i.test(temiz)
    ? temiz
    : /^[a-z][a-z0-9+.-]*:/i.test(temiz)
      ? ""
      : `https://${temiz}`;
  if (!aday) return null;
  try {
    const u = new URL(aday);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    if (!u.hostname || !u.hostname.includes(".")) return null;
    return u.toString();
  } catch {
    return null;
  }
}

export function esnafSistemiHaritaKategori(
  slug?: string | null,
  pinIkonu?: string | null
): HaritaKategori {
  switch (pinIkonu) {
    case "kahve":
    case "Coffee":
      return "esnaf_kahve";
    case "taki":
    case "Gem":
      return "esnaf_taki";
    case "Utensils":
    case "Pizza":
    case "Soup":
      return "yeme_icme_kafe";
    case "Croissant":
    case "CakeSlice":
      return "firin_pastane";
    case "ShoppingBag":
    case "ShoppingCart":
      return "market_pazar";
    case "PawPrint":
      return "veteriner";
    case "Scissors":
      return "berber_kuafor";
    case "Sparkles":
      return "guzellik_estetik";
    case "Wrench":
      return "tesisat_kombi";
    case "Hammer":
      return "nalbur_hirdavat";
    case "KeyRound":
      return "cilingir";
    case "Stethoscope":
    case "Pill":
      return "saglik_ocagi";
    case "GraduationCap":
      return "okul_egitim";
    case "BookOpen":
      return "kirtasiye_fotokopi";
    case "Flower2":
      return "cicekci";
    case "Shirt":
      return "kuru_temizleme_terzi";
    case "Smartphone":
    case "Laptop":
      return "telefon_bilgisayar_tamir";
    case "Car":
      return "esnaf_surucu_kursu";
    case "Camera":
      return "esnaf_fotografci";
    case "Dumbbell":
      return "spor_hali_saha";
    case "Brush":
      return "boyaci_tadilat_camci";
    case "Store":
    case "Home":
    case "Music":
    case "Bike":
    case "Briefcase":
      return "esnaf_diger";
  }
  switch (slug) {
    case "restoran":
    case "kafe":
      return "yeme_icme_kafe";
    case "market":
      return "market_pazar";
    case "pet_shop":
      return "veteriner";
    case "taki-bijuteri":
      return "esnaf_taki";
    case "surucu-kursu":
    case "surucu_kursu":
      return "esnaf_surucu_kursu";
    case "fotografci":
      return "esnaf_fotografci";
    default:
      return "esnaf_diger";
  }
}

export function bolgeMahalleEslesiyorMu(bolge: EsnafBolge | undefined, mahalleId: MahalleId): boolean {
  if (!bolge) return false;
  const norm = (s: string) =>
    s
      .toLocaleLowerCase("tr-TR")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/ı/g, "i")
      .trim();
  const slug = norm(bolge.slug);
  const mahalle = norm(bolge.mahalle);
  return slug.endsWith(`-${mahalleId}`) || slug === mahalleId || mahalle === mahalleId;
}

export async function aktifEsnafSistemiGetir(mahalleId?: MahalleId): Promise<EsnafSistemiVeri> {
  try {
    const db = createClient();
    const [bolgeRes, katRes, islRes] = await Promise.all([
      db
        .from("esnaf_bolgeler")
        .select("id,il,ilce,mahalle,slug,aktif,olusturma_tarihi")
        .eq("aktif", true)
        .order("mahalle"),
      db
        .from("esnaf_kategorileri")
        .select("*")
        .eq("aktif", true)
        .order("sira"),
      db
        .from("esnaf_isletmeler")
        .select(GUVENLI_ISLETME_SUTUNLARI)
        .eq("aktif", true)
        .order("ad"),
    ]);

    if (bolgeRes.error || katRes.error || islRes.error) {
      return { bolgeler: [], kategoriler: [], isletmeler: [] };
    }

    const bolgeler = (bolgeRes.data ?? []) as EsnafBolge[];
    const kategoriler = (katRes.data ?? []) as EsnafKategoriKayit[];
    const tumIsletmeler = (islRes.data ?? []) as EsnafIsletme[];

    const isletmeler = mahalleId
      ? tumIsletmeler.filter((e) => {
          const bolge = bolgeler.find((b) => b.id === e.bolge_id);
          return bolgeMahalleEslesiyorMu(bolge, mahalleId);
        })
      : tumIsletmeler;

    return { bolgeler, kategoriler, isletmeler };
  } catch {
    return { bolgeler: [], kategoriler: [], isletmeler: [] };
  }
}

/**
 * Etkileşim kaydını arka planda düşer; hata olursa kullanıcı akışını asla kesmez.
 */
export function esnafHareketKaydet(isletmeId: string, tur: EsnafHareketTuru): void {
  if (!isletmeId) return;
  void createClient()
    .from("esnaf_hareketler")
    .insert({ isletme_id: isletmeId, tur })
    .then(
      () => undefined,
      () => undefined
    );
}
