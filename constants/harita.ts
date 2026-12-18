import { BULGURLU_MERKEZ, type ImportantPlace } from "@/lib/types";

export const HARITA_MERKEZ_LNGLAT: [number, number] = [
  BULGURLU_MERKEZ.lng,
  BULGURLU_MERKEZ.lat,
];

export const NOBETCI_ECZANE_MERKEZ = {
  lat: 41.0225,
  lng: 29.0885,
} as const;

export const SABIT_BULGURLU_MUHTARLIK: ImportantPlace = {
  id: "sabit-bulgurlu-muhtarlik",
  name: "Bulgurlu Mahalle Muhtarlığı",
  category: "MUHTARLIK",
  address: "Bulgurlu Mah., Bulgurlu Cd. No:118/1, Üsküdar / İstanbul",
  phone: "0216 344 99 60",
  lat: 41.0167,
  lng: 29.0768,
  is_active: true,
  created_at: "2025-01-01T00:00:00.000Z",
};

export const SABIT_KUCUK_CAMLICA_MUHTARLIK: ImportantPlace = {
  id: "sabit-kucuk-camlica-muhtarlik",
  name: "Küçük Çamlıca Mahalle Muhtarlığı",
  category: "MUHTARLIK",
  address: "Küçük Çamlıca Mah., Bodrumi Cami Sk. No:1, Üsküdar / İstanbul",
  phone: "0216 340 28 68",
  lat: 41.010126,
  lng: 29.064428,
  is_active: true,
  created_at: "2025-01-01T00:00:00.000Z",
};
