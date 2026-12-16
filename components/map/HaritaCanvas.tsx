"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useState } from "react";
import { MapContainer, Marker, TileLayer } from "react-leaflet";
import { Crosshair, LocateFixed } from "lucide-react";
import { BULGURLU_MERKEZ, HARITA_KATEGORI, type HaritaNoktasi, type IhbarTuru, type OnayliIhbar } from "@/lib/types";

const merkez: [number, number] = [BULGURLU_MERKEZ.lat, BULGURLU_MERKEZ.lng];

/** Yuvarlak, gölgeli, tema uyumlu özel pin rozeti (Sabit mahalle noktaları) */
function pinIkonu(kategori: HaritaNoktasi["kategori"]) {
  const k = HARITA_KATEGORI[kategori];
  return L.divIcon({
    className: "",
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    html: `<div style="width:34px;height:34px;border-radius:9999px;background:${k.renk};border:2.5px solid #FAF8F5;box-shadow:0 4px 12px rgba(27,67,50,0.32);display:flex;align-items:center;justify-content:center">
      <span style="font-size:15px;line-height:1;color:#fff">${k.ikon}</span></div>`,
  });
}

/** Kayıp/Acil ilanlar için sıcak turuncu (#EA580C), Bulunan ilanlar için koyu orman yeşili (#1B4332) yuvarlak rozet */
function ihbarPinIkonu(tur?: IhbarTuru) {
  const kayipMi = tur === "kayip_hayvan" || tur === "kayip_esya" || tur === "genel";
  const esyaMi = tur === "kayip_esya" || tur === "bulunan_esya";
  const renk = kayipMi ? "#EA580C" : "#1B4332";
  const golge = kayipMi ? "rgba(234,88,12,0.38)" : "rgba(27,67,50,0.34)";
  const ikon = esyaMi ? "📦" : "🐾";
  return L.divIcon({
    className: "",
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    html: `<div style="width:34px;height:34px;border-radius:9999px;background:${renk};border:2.5px solid #FAF8F5;box-shadow:0 4px 12px ${golge};display:flex;align-items:center;justify-content:center">
      <span style="font-size:15px;line-height:1;color:#fff">${ikon}</span></div>`,
  });
}

/** Kullanıcı konumu için yumuşak mavi nokta */
const kullaniciIkonu = L.divIcon({
  className: "",
  iconSize: [18, 18],
  iconAnchor: [9, 9],
  html: '<div style="width:18px;height:18px;border-radius:9999px;background:#3B82F6;border:3px solid #FAF8F5;box-shadow:0 0 0 6px rgba(59,130,246,0.22)"></div>',
});

export default function HaritaCanvas({
  noktalar,
  onSec,
  ihbarPinleri = [],
  onIhbarSec,
  hedefKoordinat = null,
  onMerkezeDon,
  tamEkran = false,
}: {
  noktalar: HaritaNoktasi[];
  onSec: (n: HaritaNoktasi) => void;
  ihbarPinleri?: OnayliIhbar[];
  onIhbarSec?: (i: OnayliIhbar) => void;
  hedefKoordinat?: [number, number] | null;
  onMerkezeDon?: () => void;
  tamEkran?: boolean;
}) {
  const [harita, setHarita] = useState<L.Map | null>(null);
  const [kullaniciKonum, setKullaniciKonum] = useState<[number, number] | null>(null);

  useEffect(() => {
    if (harita && hedefKoordinat) {
      harita.flyTo(hedefKoordinat, 17, { duration: 0.9 });
    }
  }, [harita, hedefKoordinat]);

  const konumaGit = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const k: [number, number] = [pos.coords.latitude, pos.coords.longitude];
        setKullaniciKonum(k);
        harita?.flyTo(k, 16, { duration: 0.8 });
      },
      () => {},
      { enableHighAccuracy: true, timeout: 7000 }
    );
  };

  return (
    <div className={`relative isolate z-0 overflow-hidden rounded-2xl border border-[#EAE5DC] bg-[#FAF8F5] shadow-[0_4px_20px_rgba(27,67,50,0.06)] ${tamEkran ? "h-[calc(100dvh-235px)] min-h-[400px]" : "h-72"}`}>
      <MapContainer
        center={merkez}
        zoom={BULGURLU_MERKEZ.zoom}
        scrollWheelZoom={false}
        className="h-full w-full"
        ref={setHarita}
      >
        <TileLayer
          key="esri-light-gray-base"
          attribution="&copy; Esri"
          url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}"
          maxNativeZoom={16}
          maxZoom={18}
        />
        <TileLayer
          key="esri-light-gray-ref"
          url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}"
          maxNativeZoom={16}
          maxZoom={18}
        />
        {noktalar.map((n) => (
          <Marker
            key={n.id}
            position={[n.enlem, n.boylam]}
            icon={pinIkonu(n.kategori)}
            eventHandlers={{ click: () => onSec(n) }}
          />
        ))}
        {ihbarPinleri.map((i) => (
          <Marker
            key={`ihbar-${i.id}`}
            position={[i.enlem!, i.boylam!]}
            icon={ihbarPinIkonu(i.tur)}
            eventHandlers={{ click: () => onIhbarSec?.(i) }}
          />
        ))}
        {kullaniciKonum && <Marker position={kullaniciKonum} icon={kullaniciIkonu} />}
      </MapContainer>

      <div className="absolute right-3 top-3 z-[1000] flex items-center gap-1.5">
        <button
          type="button"
          onClick={konumaGit}
          aria-label="Konumuma odaklan"
          title="Konumum"
          className="flex h-8 w-8 items-center justify-center rounded-full border border-[#EAE5DC] bg-[#FAF8F5]/95 text-[#1B4332] shadow-md backdrop-blur transition-transform duration-200 active:scale-95"
        >
          <LocateFixed size={15} />
        </button>
        <button
          type="button"
          onClick={() => {
            onMerkezeDon?.();
            harita?.setView(merkez, BULGURLU_MERKEZ.zoom);
          }}
          className="flex items-center gap-1.5 rounded-full bg-[#1B4332] px-3 py-2 text-xs font-semibold text-white shadow-md transition-transform duration-200 active:scale-95"
        >
          <Crosshair size={14} /> Mahalleye Odaklan
        </button>
      </div>
    </div>
  );
}
