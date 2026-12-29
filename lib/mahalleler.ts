export type MahalleId = "bulgurlu" | "unalan";
export type MahalleSecenekId = MahalleId | "ortak";

export const VARSAYILAN_MAHALLE: MahalleId = "bulgurlu";
export const ADMIN_MAHALLE_STORAGE_KEY = "bulgurlu_admin_aktif_mahalle";
export const KULLANICI_MAHALLE_STORAGE_KEY = "bulgurlu_secili_mahalle";

export interface MahalleBilgi {
  id: MahalleId;
  etiket: string;
  kisa: string;
  merkez: { lat: number; lng: number; zoom: number };
}

export const MAHALLELER: ReadonlyArray<MahalleBilgi> = [
  {
    id: "bulgurlu",
    etiket: "Bulgurlu Mahallesi",
    kisa: "Bulgurlu",
    merkez: { lat: 41.0155, lng: 29.0765, zoom: 15 },
  },
  {
    id: "unalan",
    etiket: "Ünalan Mahallesi",
    kisa: "Ünalan",
    merkez: { lat: 40.9995, lng: 29.0665, zoom: 15 },
  },
];

export const MAHALLE_SECENEKLERI_ORTAK: ReadonlyArray<{
  id: MahalleSecenekId;
  etiket: string;
  kisa: string;
}> = [
  ...MAHALLELER.map(({ id, etiket, kisa }) => ({ id, etiket, kisa })),
  { id: "ortak", etiket: "Ortak / İlçe Geneli", kisa: "Ortak" },
];

export function gecerliMahalleMi(deger: unknown): deger is MahalleId {
  return deger === "bulgurlu" || deger === "unalan";
}

export function oneSignalMahalleEtiketi(id: MahalleId): string {
  return id === "unalan" ? "mahalle_unalan" : "mahalle_bulgurlu";
}

export function oneSignalMahalleEtiketiGuncelle(id: MahalleId): void {
  if (typeof window === "undefined") return;
  const w = window as Window & {
    OneSignalDeferred?: Array<(os: { User?: { addTag?: (k: string, v: string) => void | Promise<void>; removeTag?: (k: string) => void | Promise<void> } }) => void | Promise<void>>;
  };
  w.OneSignalDeferred = w.OneSignalDeferred || [];
  w.OneSignalDeferred.push(async (OneSignal) => {
    try {
      const etkin = oneSignalMahalleEtiketi(id);
      const diger = id === "unalan" ? "mahalle_bulgurlu" : "mahalle_unalan";
      await OneSignal?.User?.addTag?.(etkin, "1");
      await OneSignal?.User?.removeTag?.(diger);
    } catch {
      // OneSignal henüz hazır değilse veya etiket güncellenemezse sessizce geç
    }
  });
}

export function mahalleMerkeziGetir(id: MahalleId): { lat: number; lng: number; zoom: number } {
  return MAHALLELER.find((m) => m.id === id)?.merkez ?? MAHALLELER[0].merkez;
}

/** Aktif mahalle merkezinden bu mesafeden uzak nöbetçi eczaneler ana ekran kartından ve haritadan elenir (ör. 6,6 km Küçüksu). */
export const NOBETCI_ECZANE_MAKS_MESAFE_KM = 5;

/** D-100 Karayolu'nun güneyini (Dumlupınar / Fikirtepe / Merdivenköy / Örnek) Ünalan dışında bırakır. */
export const UNALAN_GUNEY_SINIR_LAT = 40.9968;

export function unalanSinirIcindeMi(lat?: number | null): boolean {
  if (typeof lat !== "number" || !Number.isFinite(lat)) return true;
  return lat >= UNALAN_GUNEY_SINIR_LAT;
}

function koordinatCikar(url?: string | null): { lat: number; lng: number } | null {
  if (!url) return null;
  const m =
    url.match(/[?&](?:q|query|ll)=(-?\d+\.\d+),(-?\d+\.\d+)/) ??
    url.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (!m) return null;
  const lat = Number(m[1]);
  const lng = Number(m[2]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return { lat, lng };
}

export function mesafeKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function eczaneleriMesafeyeGoreSirala<
  T extends {
    mahalle?: string | null;
    harita_url?: string | null;
    enlem?: number | null;
    boylam?: number | null;
    lat?: number | null;
    lng?: number | null;
  }
>(liste: T[], aktifMahalle: MahalleId): T[] {
  const merkez = mahalleMerkeziGetir(aktifMahalle);
  const hedefAd =
    aktifMahalle === "unalan" ? "ünalan" : "bulgurlu";

  return liste
    .map((item, idx) => {
      const dogrudanLat = typeof item.enlem === "number" ? item.enlem : typeof item.lat === "number" ? item.lat : null;
      const dogrudanLng = typeof item.boylam === "number" ? item.boylam : typeof item.lng === "number" ? item.lng : null;
      const k =
        dogrudanLat !== null && dogrudanLng !== null && Number.isFinite(dogrudanLat) && Number.isFinite(dogrudanLng)
          ? { lat: dogrudanLat, lng: dogrudanLng }
          : koordinatCikar(item.harita_url);
      const mesafe = k ? mesafeKm(merkez.lat, merkez.lng, k.lat, k.lng) : null;
      const ad = (item.mahalle ?? "").toLocaleLowerCase("tr-TR");
      const ayniMahalle = ad.includes(hedefAd) || ad.includes(aktifMahalle);
      return { item, idx, mesafe, ayniMahalle };
    })
    .filter((x) => x.mesafe === null || x.mesafe <= NOBETCI_ECZANE_MAKS_MESAFE_KM)
    .sort((a, b) => {
      if (a.mesafe !== null && b.mesafe !== null) {
        return a.mesafe - b.mesafe;
      }
      if (a.mesafe !== null) return -1;
      if (b.mesafe !== null) return 1;
      if (a.ayniMahalle !== b.ayniMahalle) {
        return a.ayniMahalle ? -1 : 1;
      }
      return a.idx - b.idx;
    })
    .map((x) =>
      x.mesafe !== null
        ? { ...x.item, mesafe_km: Number(x.mesafe.toFixed(1)) }
        : x.item
    );
}
