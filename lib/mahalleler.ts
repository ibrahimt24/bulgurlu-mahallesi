export type MahalleId = "bulgurlu" | "unalan";
export type MahalleSecenekId = MahalleId | "ortak";

export const VARSAYILAN_MAHALLE: MahalleId = "bulgurlu";
export const ADMIN_MAHALLE_STORAGE_KEY = "bulgurlu_admin_aktif_mahalle";

export const MAHALLELER: ReadonlyArray<{
  id: MahalleId;
  etiket: string;
  kisa: string;
}> = [
  { id: "bulgurlu", etiket: "Bulgurlu Mahallesi", kisa: "Bulgurlu" },
  { id: "unalan", etiket: "Ünalan Mahallesi", kisa: "Ünalan" },
];

export const MAHALLE_SECENEKLERI_ORTAK: ReadonlyArray<{
  id: MahalleSecenekId;
  etiket: string;
  kisa: string;
}> = [
  ...MAHALLELER,
  { id: "ortak", etiket: "Ortak / İlçe Geneli", kisa: "Ortak" },
];

export function gecerliMahalleMi(deger: unknown): deger is MahalleId {
  return deger === "bulgurlu" || deger === "unalan";
}
