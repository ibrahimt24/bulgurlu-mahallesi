"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect } from "react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { BULGURLU_MERKEZ } from "@/lib/types";

function Tikla({ onSec }: { onSec: (lat: number, lng: number) => void }) {
  useMapEvents({ click: (e) => onSec(e.latlng.lat, e.latlng.lng) });
  return null;
}

function Odakla({ enlem, boylam }: { enlem: number | null; boylam: number | null }) {
  const map = useMap();
  useEffect(() => {
    if (enlem != null && boylam != null) {
      map.panTo([enlem, boylam], { animate: true });
    }
  }, [enlem, boylam, map]);
  return null;
}

const isaret = L.divIcon({
  className: "",
  iconSize: [22, 22],
  iconAnchor: [11, 11],
  html: '<div style="width:22px;height:22px;border-radius:9999px;background:#EA580C;border:3px solid #FAF8F5;box-shadow:0 3px 10px rgba(234,88,12,0.45)"></div>',
});

export default function MapPicker({
  enlem,
  boylam,
  onSec,
  yukseklik = "h-64",
}: {
  enlem: number | null;
  boylam: number | null;
  onSec: (lat: number, lng: number) => void;
  yukseklik?: string;
}) {
  return (
    <div className={`${yukseklik} overflow-hidden rounded-2xl border border-[#EAE5DC] bg-[#FAF8F5]`}>
      <MapContainer center={[BULGURLU_MERKEZ.lat, BULGURLU_MERKEZ.lng]} zoom={BULGURLU_MERKEZ.zoom} className="h-full w-full">
        <TileLayer
          key="osm-standard"
          attribution="&copy; OpenStreetMap"
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxNativeZoom={19}
          maxZoom={18}
          detectRetina
        />
        <Tikla onSec={onSec} />
        <Odakla enlem={enlem} boylam={boylam} />
        {enlem != null && boylam != null && <Marker position={[enlem, boylam]} icon={isaret} />}
      </MapContainer>
    </div>
  );
}
