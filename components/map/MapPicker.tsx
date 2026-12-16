"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import * as maplibregl from "maplibre-gl";
import { useEffect, useRef } from "react";
import { BULGURLU_MERKEZ } from "@/lib/types";
import { OPENFREEMAP_POSITRON, OSM_YEDEK_STIL, uberStilUygula } from "./uberStilUygula";

const MERKEZ_LNGLAT: [number, number] = [BULGURLU_MERKEZ.lng, BULGURLU_MERKEZ.lat];

if (typeof window !== "undefined") {
  maplibregl.setWorkerUrl("/maplibre-gl-worker.js");
}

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
      style: OPENFREEMAP_POSITRON,
      center: MERKEZ_LNGLAT,
      zoom: BULGURLU_MERKEZ.zoom,
      minZoom: 10,
      maxZoom: 18,
      pixelRatio: typeof window !== "undefined" ? Math.max(window.devicePixelRatio || 1, 2) : 2,
      dragPan: true,
      touchZoomRotate: true,
      touchPitch: false,
      dragRotate: false,
      pitchWithRotate: false,
      attributionControl: false,
    });

    let yedekKullanildi = false;
    let boyutTimer: ReturnType<typeof setTimeout> | null = null;

    const boyutYenile = () => {
      try {
        map.resize();
      } catch {
        // yoksay
      }
      if (boyutTimer) clearTimeout(boyutTimer);
      boyutTimer = setTimeout(() => {
        try {
          map.resize();
        } catch {
          // yoksay
        }
      }, 300);
    };

    map.on("load", boyutYenile);

    map.on("style.load", () => {
      boyutYenile();
      if (!yedekKullanildi) {
        uberStilUygula(map);
      }
    });

    map.on("error", () => {
      if (yedekKullanildi) return;
      try {
        if (!map.isStyleLoaded()) {
          yedekKullanildi = true;
          map.setStyle(OSM_YEDEK_STIL);
        }
      } catch {
        // yoksay
      }
    });

    // MapLibre click olayı yalnızca sürükleme olmadan parmak/fare dokunup bırakıldığında tetiklenir
    map.on("click", (e: maplibregl.MapMouseEvent) => {
      onSecRef.current(e.lngLat.lat, e.lngLat.lng);
    });

    const gozlemci = new ResizeObserver(() => {
      try {
        mapRef.current?.resize();
      } catch {
        // yoksay
      }
    });
    gozlemci.observe(el);

    mapRef.current = map;

    return () => {
      if (boyutTimer) clearTimeout(boyutTimer);
      gozlemci.disconnect();
      try {
        markerRef.current?.remove();
      } catch {
        // yoksay
      }
      markerRef.current = null;
      if (mapRef.current) {
        try {
          mapRef.current.remove();
        } catch {
          // StrictMode unmount güvenliği
        }
        mapRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (enlem == null || boylam == null) {
      try {
        markerRef.current?.remove();
      } catch {
        // yoksay
      }
      markerRef.current = null;
      return;
    }

    if (!markerRef.current) {
      const dis = document.createElement("div");
      dis.style.cssText = "width:22px;height:22px;";
      const ic = document.createElement("div");
      ic.style.cssText =
        "width:100%;height:100%;border-radius:9999px;background:#EA580C;border:3px solid #FAF8F5;box-shadow:0 3px 10px rgba(234,88,12,0.45);";
      dis.appendChild(ic);
      markerRef.current = new maplibregl.Marker({ element: dis, anchor: "center" }).setLngLat([boylam, enlem]).addTo(map);
    } else {
      markerRef.current.setLngLat([boylam, enlem]);
    }
    map.panTo([boylam, enlem], { duration: 400 });
  }, [enlem, boylam]);

  return (
    <div className={`${yukseklik} min-h-[192px] overflow-hidden rounded-2xl border border-[#EAE5DC] bg-[#EAF0EC]`}>
      <div ref={kapsayiciRef} className="h-full min-h-[192px] w-full" />
    </div>
  );
}
