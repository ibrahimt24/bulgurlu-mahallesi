"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import * as maplibregl from "maplibre-gl";
import { useEffect, useRef } from "react";
import { BULGURLU_MERKEZ } from "@/lib/types";

const MERKEZ_LNGLAT: [number, number] = [BULGURLU_MERKEZ.lng, BULGURLU_MERKEZ.lat];
const HARITA_STIL = "https://tiles.openfreemap.org/styles/liberty";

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
  const kapsayiciRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);
  const onSecRef = useRef(onSec);
  onSecRef.current = onSec;

  useEffect(() => {
    const el = kapsayiciRef.current;
    if (!el || mapRef.current) return;

    const map = new maplibregl.Map({
      container: el,
      style: HARITA_STIL,
      center: MERKEZ_LNGLAT,
      zoom: BULGURLU_MERKEZ.zoom,
      maxZoom: 19,
      attributionControl: false,
    });

    map.on("style.load", () => {
      for (const layer of map.getStyle()?.layers ?? []) {
        if (layer.id.toLowerCase().includes("poi")) {
          try {
            map.setLayoutProperty(layer.id, "visibility", "none");
          } catch {
            // yoksay
          }
        }
      }
    });

    map.on("click", (e: maplibregl.MapMouseEvent) => {
      onSecRef.current(e.lngLat.lat, e.lngLat.lng);
    });

    mapRef.current = map;

    return () => {
      markerRef.current?.remove();
      markerRef.current = null;
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (enlem == null || boylam == null) {
      markerRef.current?.remove();
      markerRef.current = null;
      return;
    }

    if (!markerRef.current) {
      const el = document.createElement("div");
      el.style.cssText =
        "width:22px;height:22px;border-radius:9999px;background:#EA580C;border:3px solid #FAF8F5;box-shadow:0 3px 10px rgba(234,88,12,0.45);";
      markerRef.current = new maplibregl.Marker({ element: el }).setLngLat([boylam, enlem]).addTo(map);
    } else {
      markerRef.current.setLngLat([boylam, enlem]);
    }
    map.panTo([boylam, enlem], { duration: 400 });
  }, [enlem, boylam]);

  return (
    <div className={`${yukseklik} overflow-hidden rounded-2xl border border-[#EAE5DC] bg-[#FAF8F5]`}>
      <div ref={kapsayiciRef} className="h-full w-full" />
    </div>
  );
}
