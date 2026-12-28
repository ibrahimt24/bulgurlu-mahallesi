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
  merkezPinModu = false,
  merkez = BULGURLU_MERKEZ,
}: {
  enlem: number | null;
  boylam: number | null;
  onSec: (lat: number, lng: number) => void;
  yukseklik?: string;
  merkezPinModu?: boolean;
  merkez?: { lat: number; lng: number; zoom: number };
}) {
  const kapsayiciRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);
  const onSecRef = useRef(onSec);
  onSecRef.current = onSec;
  const merkezPinRef = useRef(merkezPinModu);
  merkezPinRef.current = merkezPinModu;
  const sonMerkezRef = useRef<{ lat: number; lng: number } | null>(null);
  const baslangicMerkezRef = useRef(merkez);
  const sonAktifMerkezRef = useRef(merkez);

  useEffect(() => {
    const el = kapsayiciRef.current;
    if (!el || mapRef.current) return;

    const ilkMerkez = baslangicMerkezRef.current ?? BULGURLU_MERKEZ;
    const map = new maplibregl.Map({
      container: el,
      style: OPENFREEMAP_POSITRON,
      center: [ilkMerkez.lng, ilkMerkez.lat],
      zoom: ilkMerkez.zoom,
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
      if (merkezPinRef.current) {
        map.panTo([e.lngLat.lng, e.lngLat.lat], { duration: 250 });
        return;
      }
      onSecRef.current(e.lngLat.lat, e.lngLat.lng);
    });

    map.on("moveend", () => {
      if (!merkezPinRef.current) return;
      const merkez = map.getCenter();
      if (
        sonMerkezRef.current &&
        Math.abs(sonMerkezRef.current.lat - merkez.lat) < 1e-6 &&
        Math.abs(sonMerkezRef.current.lng - merkez.lng) < 1e-6
      ) {
        return;
      }
      sonMerkezRef.current = { lat: merkez.lat, lng: merkez.lng };
      onSecRef.current(merkez.lat, merkez.lng);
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
    const onceki = sonAktifMerkezRef.current;
    const degisti =
      onceki.lat !== merkez.lat ||
      onceki.lng !== merkez.lng ||
      onceki.zoom !== merkez.zoom;
    sonAktifMerkezRef.current = merkez;
    if (!degisti) return;
    if (enlem != null && boylam != null) return;
    try {
      map.flyTo({ center: [merkez.lng, merkez.lat], zoom: merkez.zoom, duration: 350 });
    } catch {
      // yoksay
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [merkez.lat, merkez.lng, merkez.zoom, enlem, boylam]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (merkezPinModu) {
      try {
        markerRef.current?.remove();
      } catch {
        // yoksay
      }
      markerRef.current = null;
      if (enlem == null || boylam == null) return;
      if (
        sonMerkezRef.current &&
        Math.abs(sonMerkezRef.current.lat - enlem) < 1e-5 &&
        Math.abs(sonMerkezRef.current.lng - boylam) < 1e-5
      ) {
        return;
      }
      sonMerkezRef.current = { lat: enlem, lng: boylam };
      map.panTo([boylam, enlem], { duration: 400 });
      return;
    }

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
  }, [enlem, boylam, merkezPinModu]);

  return (
    <div className={`relative ${yukseklik} min-h-[192px] overflow-hidden rounded-2xl border border-[#EAE5DC] bg-[#EAF0EC]`}>
      <div ref={kapsayiciRef} className="h-full min-h-[192px] w-full" />
      {merkezPinModu && (
        <div
          className="pointer-events-none absolute left-1/2 top-1/2 z-10 text-[#1B4332]"
          style={{ transform: "translate(-50%, calc(-100% + 3px))" }}
        >
          <svg
            width="34"
            height="48"
            viewBox="0 0 34 48"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="drop-shadow-[0_3px_6px_rgba(0,0,0,0.3)]"
            aria-hidden="true"
          >
            <ellipse cx="17" cy="45" rx="4.5" ry="2" fill="rgba(0,0,0,0.32)" />
            <circle cx="17" cy="45" r="1.8" fill="#EF4444" />
            <line
              x1="17"
              y1="20"
              x2="17"
              y2="44"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <circle cx="17" cy="11" r="9.5" fill="#EF4444" stroke="#FFFFFF" strokeWidth="2" />
            <circle cx="14.2" cy="8.2" r="2.2" fill="rgba(255,255,255,0.45)" />
          </svg>
        </div>
      )}
    </div>
  );
}
