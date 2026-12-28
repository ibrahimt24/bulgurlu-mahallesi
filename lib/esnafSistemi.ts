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
  "id,bolge_id,kategori_id,ad,adres,lat,lng,telefon,whatsapp,calisma_saatleri,aciklama,gel_al_aktif,paket_aktif,min_paket_tutari,kapida_nakit,kapida_kart,yemek_karti,randevu_aktif,menu_gorselleri,vitrin_gorseli_url,hayvan_dostu,menu_guncelleme_tarihi,aktif,olusturma_tarihi,guncelleme_tarihi";

export interface EsnafSistemiVeri {
  bolgeler: EsnafBolge[];
  kategoriler: EsnafKategoriKayit[];
  isletmeler: EsnafIsletme[];
}

export function esnafSistemiHaritaKategori(slug?: string | null): HaritaKategori {
  switch (slug) {
    case "restoran":
    case "kafe":
      return "yeme_icme_kafe";
    case "market":
      return "market_pazar";
    case "pet_shop":
      return "veteriner";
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
        .select("id,slug,ad,sira,aktif")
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
