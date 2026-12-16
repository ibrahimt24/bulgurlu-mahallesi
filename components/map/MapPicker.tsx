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
  iconSize: [20, 20],
  iconAnchor: [10, 10],
  html: '<div style="width:20px;height:20px;border-radius:50%;background:#EA580C;border:3px solid #fff;box-shadow:0 1px 5px rgba(0,0,0,.5)"></div>',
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
    <div className={`${yukseklik} overflow-hidden rounded-xl border border-slate-200`}>
      <MapContainer center={[BULGURLU_MERKEZ.lat, BULGURLU_MERKEZ.lng]} zoom={BULGURLU_MERKEZ.zoom} className="h-full w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Tikla onSec={onSec} />
        <Odakla enlem={enlem} boylam={boylam} />
        {enlem != null && boylam != null && <Marker position={[enlem, boylam]} icon={isaret} />}
      </MapContainer>
    </div>
  );
}
