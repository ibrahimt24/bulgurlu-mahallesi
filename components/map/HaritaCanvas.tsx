"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import * as maplibregl from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
import { Crosshair, LocateFixed } from "lucide-react";
import { BULGURLU_MERKEZ, HARITA_KATEGORI, type HaritaNoktasi, type IhbarTuru, type OnayliIhbar } from "@/lib/types";

const MERKEZ_LNGLAT: [number, number] = [BULGURLU_MERKEZ.lng, BULGURLU_MERKEZ.lat];
const HARITA_STIL = "https://tiles.openfreemap.org/styles/liberty";

const OSM_FALLBACK_STIL: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      maxzoom: 19,
      attribution: "&copy; OpenStreetMap",
    },
  },
  layers: [{ id: "osm-raster", type: "raster", source: "osm" }],
};

function rozetElemaniOlustur(renk: string, golge: string, ikon: string, onTikla: () => void): HTMLButtonElement {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.style.cssText = `width:34px;height:34px;border-radius:9999px;background:${renk};border:2.5px solid #FAF8F5;box-shadow:0 4px 12px ${golge};display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;transition:transform 0.15s ease;`;
  btn.innerHTML = `<span style="font-size:15px;line-height:1;color:#fff">${ikon}</span>`;
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    onTikla();
  });
  return btn;
}

function kullaniciNoktasiOlustur(): HTMLDivElement {
  const el = document.createElement("div");
  el.style.cssText =
    "width:18px;height:18px;border-radius:9999px;background:#3B82F6;border:3px solid #FAF8F5;box-shadow:0 0 0 6px rgba(59,130,246,0.22);pointer-events:none;";
  return el;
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
  const kapsayiciRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerlarRef = useRef<maplibregl.Marker[]>([]);
  const kullaniciMarkerRef = useRef<maplibregl.Marker | null>(null);
  const fallbackRef = useRef(false);

  const onSecRef = useRef(onSec);
  onSecRef.current = onSec;
  const onIhbarSecRef = useRef(onIhbarSec);
  onIhbarSecRef.current = onIhbarSec;

  const [kullaniciKonum, setKullaniciKonum] = useState<[number, number] | null>(null);
  const [konumAliniyor, setKonumAliniyor] = useState(false);
  const [konumUyari, setKonumUyari] = useState<string | null>(null);
  const [fallbackAktif, setFallbackAktif] = useState(false);

  // MapLibre GL JS vektör haritasını başlat (+ güvenli fallback & ResizeObserver)
  useEffect(() => {
    const el = kapsayiciRef.current;
    if (!el || mapRef.current) return;

    fallbackRef.current = false;

    const map = new maplibregl.Map({
      container: el,
      style: HARITA_STIL,
      center: MERKEZ_LNGLAT,
      zoom: BULGURLU_MERKEZ.zoom,
      maxZoom: 19,
      attributionControl: false,
    });

    map.addControl(new maplibregl.AttributionControl({ compact: true }), "bottom-right");

    map.on("load", () => {
      try {
        map.resize();
      } catch {
        // yoksay
      }
    });

    map.on("style.load", () => {
      try {
        map.resize();
      } catch {
        // yoksay
      }
      if (fallbackRef.current) return;
      const katmanlar = map.getStyle()?.layers ?? [];
      for (const layer of katmanlar) {
        const id = layer.id.toLowerCase();
        // Dükkan, ATM, durak, benzinlik vb. tüm POI ikonlarını gizle; yol/sokak/mahalle isimleri kalsın
        if (id.includes("poi")) {
          try {
            map.setLayoutProperty(layer.id, "visibility", "none");
          } catch {
            // yoksay
          }
        }
      }
    });

    // Stil veya ağ/CORS hatası olursa beyaz kalmayı önlemek için sade OSM raster fallback'e geç
    map.on("error", () => {
      if (fallbackRef.current) return;
      fallbackRef.current = true;
      setFallbackAktif(true);
      try {
        map.setStyle(OSM_FALLBACK_STIL);
      } catch {
        // yoksay
      }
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
      gozlemci.disconnect();
      try {
        markerlarRef.current.forEach((m) => m.remove());
      } catch {
        // yoksay
      }
      markerlarRef.current = [];
      try {
        kullaniciMarkerRef.current?.remove();
      } catch {
        // yoksay
      }
      kullaniciMarkerRef.current = null;
      if (mapRef.current) {
        try {
          mapRef.current.remove();
        } catch {
          // StrictMode unmount sırasında yarım kalan fetch/worker hatalarını bastır
        }
        mapRef.current = null;
      }
    };
  }, []);

  // Sabit mahalle noktaları ve Kayıp & Bulunan pinlerini güncelle
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    try {
      markerlarRef.current.forEach((m) => m.remove());
    } catch {
      // yoksay
    }
    markerlarRef.current = [];

    for (const n of noktalar) {
      const k = HARITA_KATEGORI[n.kategori];
      const el = rozetElemaniOlustur(k.renk, "rgba(27,67,50,0.32)", k.ikon, () => onSecRef.current(n));
      const m = new maplibregl.Marker({ element: el }).setLngLat([n.boylam, n.enlem]).addTo(map);
      markerlarRef.current.push(m);
    }

    for (const i of ihbarPinleri) {
      if (i.enlem == null || i.boylam == null) continue;
      const tur: IhbarTuru | undefined = i.tur;
      const kayipMi = tur === "kayip_hayvan" || tur === "kayip_esya" || tur === "genel";
      const esyaMi = tur === "kayip_esya" || tur === "bulunan_esya";
      const renk = kayipMi ? "#EA580C" : "#1B4332";
      const golge = kayipMi ? "rgba(234,88,12,0.38)" : "rgba(27,67,50,0.34)";
      const ikon = esyaMi ? "📦" : "🐾";
      const el = rozetElemaniOlustur(renk, golge, ikon, () => onIhbarSecRef.current?.(i));
      const m = new maplibregl.Marker({ element: el }).setLngLat([i.boylam, i.enlem]).addTo(map);
      markerlarRef.current.push(m);
    }
  }, [noktalar, ihbarPinleri]);

  // Kullanıcı mavi konum noktasını en üstte güncelle
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !kullaniciKonum) return;

    if (!kullaniciMarkerRef.current) {
      kullaniciMarkerRef.current = new maplibregl.Marker({
        element: kullaniciNoktasiOlustur(),
      })
        .setLngLat([kullaniciKonum[1], kullaniciKonum[0]])
        .addTo(map);
    } else {
      kullaniciMarkerRef.current.setLngLat([kullaniciKonum[1], kullaniciKonum[0]]);
    }
    const wrapper = kullaniciMarkerRef.current.getElement();
    if (wrapper) wrapper.style.zIndex = "1000";
  }, [kullaniciKonum]);

  // Seçilen ilana yumuşak odaklanma (zoom 17)
  useEffect(() => {
    const map = mapRef.current;
    if (map && hedefKoordinat) {
      map.flyTo({ center: [hedefKoordinat[1], hedefKoordinat[0]], zoom: 17, duration: 900 });
    }
  }, [hedefKoordinat]);

  useEffect(() => {
    if (!konumUyari) return;
    const t = setTimeout(() => setKonumUyari(null), 4500);
    return () => clearTimeout(t);
  }, [konumUyari]);

  const konumaGit = () => {
    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      setKonumUyari("Tarayıcınız konum özelliğini desteklemiyor.");
      return;
    }
    if (!window.isSecureContext) {
      setKonumUyari("Konum izni için HTTPS bağlantısı gerekiyor.");
      return;
    }
    setKonumUyari(null);
    setKonumAliniyor(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const k: [number, number] = [pos.coords.latitude, pos.coords.longitude];
        setKullaniciKonum(k);
        setKonumAliniyor(false);
        mapRef.current?.flyTo({ center: [k[1], k[0]], zoom: 16, duration: 800 });
      },
      (err) => {
        setKonumAliniyor(false);
        if (err.code === err.PERMISSION_DENIED) {
          setKonumUyari("Konum izni kapalı veya HTTPS bağlantısı gerekiyor.");
        } else if (err.code === err.TIMEOUT) {
          setKonumUyari("Konum alma zaman aşımına uğradı, tekrar deneyin.");
        } else {
          setKonumUyari("Konumunuz alınamadı; cihaz konum servisini kontrol edin.");
        }
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <div
      className={`relative isolate z-0 overflow-hidden rounded-2xl border border-[#EAE5DC] bg-[#FAF8F5] shadow-[0_4px_20px_rgba(27,67,50,0.06)] ${
        tamEkran ? "h-[calc(100dvh-235px)] min-h-[420px]" : "min-h-[420px] h-[420px]"
      } ${fallbackAktif ? "map-fallback" : ""}`}
    >
      <div ref={kapsayiciRef} className="h-full min-h-[420px] w-full" />

      <div className="absolute right-3 top-3 z-20 flex items-center gap-1.5">
        <button
          type="button"
          onClick={konumaGit}
          disabled={konumAliniyor}
          aria-label="Konumuma odaklan"
          title="Konumum"
          className="flex h-8 w-8 items-center justify-center rounded-full border border-[#EAE5DC] bg-[#FAF8F5]/95 text-[#1B4332] shadow-md backdrop-blur transition-transform duration-200 active:scale-95 disabled:opacity-70"
        >
          <LocateFixed size={15} className={konumAliniyor ? "animate-pulse text-[#EA580C]" : ""} />
        </button>
        <button
          type="button"
          onClick={() => {
            onMerkezeDon?.();
            mapRef.current?.flyTo({ center: MERKEZ_LNGLAT, zoom: BULGURLU_MERKEZ.zoom, duration: 700 });
          }}
          className="flex items-center gap-1.5 rounded-full bg-[#1B4332] px-3 py-2 text-xs font-semibold text-white shadow-md transition-transform duration-200 active:scale-95"
        >
          <Crosshair size={14} /> Mahalleye Odaklan
        </button>
      </div>

      {konumUyari && (
        <div
          role="status"
          onClick={() => setKonumUyari(null)}
          className="absolute bottom-3 left-3 right-3 z-20 cursor-pointer rounded-2xl border border-amber-200 bg-[#FAF8F5]/95 px-3 py-2 text-center text-xs font-semibold text-[#1B4332] shadow-lg backdrop-blur"
        >
          {konumUyari}
        </div>
      )}
    </div>
  );
}
