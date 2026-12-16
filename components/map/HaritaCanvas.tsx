"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useState } from "react";
import { MapContainer, Marker, TileLayer } from "react-leaflet";
import { Crosshair } from "lucide-react";
import { BULGURLU_MERKEZ, HARITA_KATEGORI, type HaritaNoktasi, type IhbarTuru, type OnayliIhbar } from "@/lib/types";

const merkez: [number, number] = [BULGURLU_MERKEZ.lat, BULGURLU_MERKEZ.lng];

function pinIkonu(kategori: HaritaNoktasi["kategori"]) {
  const k = HARITA_KATEGORI[kategori];
  return L.divIcon({
    className: "",
    iconSize: [36, 44],
    iconAnchor: [18, 44],
    html: `<div style="width:36px;height:36px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:${k.renk};border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;margin-top:4px">
      <span style="transform:rotate(45deg);font-size:16px;line-height:1;color:#fff">${k.ikon}</span></div>`,
  });
}

function ihbarPinIkonu(tur?: IhbarTuru) {
  const kayipMi = tur === "kayip_hayvan" || tur === "kayip_esya";
  const esyaMi = tur === "kayip_esya" || tur === "bulunan_esya";
  const renk = kayipMi ? "#DC2626" : "#16A34A";
  const ikon = esyaMi ? "📦" : "🐾";
  return L.divIcon({
    className: "",
    iconSize: [36, 44],
    iconAnchor: [18, 44],
    html: `<div style="width:36px;height:36px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:${renk};border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;margin-top:4px">
      <span style="transform:rotate(45deg);font-size:16px;line-height:1;color:#fff">${ikon}</span></div>`,
  });
}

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

  useEffect(() => {
    if (harita && hedefKoordinat) {
      harita.flyTo(hedefKoordinat, 17, { duration: 0.9 });
    }
  }, [harita, hedefKoordinat]);

  return (
    <div className={`relative isolate z-0 overflow-hidden rounded-2xl border border-slate-200/80 shadow-sm ${tamEkran ? "h-[calc(100dvh-235px)] min-h-[400px]" : "h-72"}`}>
      <MapContainer
        center={merkez}
        zoom={BULGURLU_MERKEZ.zoom}
        scrollWheelZoom={false}
        className="h-full w-full"
        ref={setHarita}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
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
      </MapContainer>
      <button
        onClick={() => {
          onMerkezeDon?.();
          harita?.setView(merkez, BULGURLU_MERKEZ.zoom);
        }}
        className="absolute right-3 top-3 z-[1000] flex items-center gap-1.5 rounded-full bg-lacivert px-3 py-2 text-xs font-semibold text-white shadow-lg active:scale-95"
      >
        <Crosshair size={14} /> Mahalleye Odaklan
      </button>
    </div>
  );
}
