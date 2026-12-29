"use client";

// DOKUNULMAZ (MASTER_SPEC): Sağ alt odaklanma/konum butonu stili (text-slate-800, bg-white border border-slate-300/90 shadow-lg) ve zoom/pan marker kararlılığı korunur.
// Açıkça istenmedikçe değiştirme, yeniden formatlama veya sadeleştirme yapma.

import "maplibre-gl/dist/maplibre-gl.css";
import * as maplibregl from "maplibre-gl";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Camera, Crosshair, LocateFixed, MapPin, Minus, Plus, X } from "lucide-react";
import { useSwipeToDismiss } from "@/lib/useSwipeToDismiss";
import DragHandle from "@/components/DragHandle";
import {
  BULGURLU_MERKEZ, GENEL_HARITA_IKONLARI, genelHaritaIkonSvgString, haritaKategoriBilgi, IMPORTANT_PLACE_BILGI,
  type HaritaHikayesi, type HaritaNoktasi, type IhbarTuru, type ImportantPlace, type OnayliIhbar,
} from "@/lib/types";
import { OPENFREEMAP_POSITRON, OSM_YEDEK_STIL, uberStilUygula } from "./uberStilUygula";

import { HARITA_MERKEZ_LNGLAT, NOBETCI_ECZANE_MERKEZ } from "@/constants/harita";

if (typeof window !== "undefined") {
  maplibregl.setWorkerUrl("/maplibre-gl-worker.js");
}

const YER_SVG_IKON: Record<string, string> = {
  muhtarlik:
    '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" style="display:block" aria-hidden="true"><line x1="3" x2="21" y1="22" y2="22"/><line x1="6" x2="6" y1="18" y2="11"/><line x1="10" x2="10" y1="18" y2="11"/><line x1="14" x2="14" y1="18" y2="11"/><line x1="18" x2="18" y1="18" y2="11"/><polygon points="12 2 20 7 4 7"/></svg>',
  MUHTARLIK:
    '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" style="display:block" aria-hidden="true"><line x1="3" x2="21" y1="22" y2="22"/><line x1="6" x2="6" y1="18" y2="11"/><line x1="10" x2="10" y1="18" y2="11"/><line x1="14" x2="14" y1="18" y2="11"/><line x1="18" x2="18" y1="18" y2="11"/><polygon points="12 2 20 7 4 7"/></svg>',
  saglik_ocagi:
    '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" style="display:block" aria-hidden="true"><path d="M11 2a2 2 0 0 0-2 2v5H4a2 2 0 0 0-2 2v2c0 1.1.9 2 2 2h5v5c0 1.1.9 2 2 2h2a2 2 0 0 0 2-2v-5h5a2 2 0 0 0 2-2v-2a2 2 0 0 0-2-2h-5V4a2 2 0 0 0-2-2h-2z"/></svg>',
  SAGLIK_OCAGI:
    '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" style="display:block" aria-hidden="true"><path d="M11 2a2 2 0 0 0-2 2v5H4a2 2 0 0 0-2 2v2c0 1.1.9 2 2 2h5v5c0 1.1.9 2 2 2h2a2 2 0 0 0 2-2v-5h5a2 2 0 0 0 2-2v-2a2 2 0 0 0-2-2h-5V4a2 2 0 0 0-2-2h-2z"/></svg>',
  BENZINLIK:
    '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" style="display:block" aria-hidden="true"><line x1="3" x2="15" y1="22" y2="22"/><line x1="4" x2="14" y1="9" y2="9"/><path d="M14 22V4a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v18"/><path d="M14 13h2a2 2 0 0 1 2 2v2a2 2 0 0 0 2 2a2 2 0 0 0 2-2V9.83a2 2 0 0 0-.59-1.42L18 5"/></svg>',
  market_pazar:
    '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" style="display:block" aria-hidden="true"><circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/></svg>',
  park_spor:
    '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" style="display:block" aria-hidden="true"><path d="M10 10v.2A3 3 0 0 1 8.9 16H5a3 3 0 0 1-1-5.8V10a3 3 0 0 1 6 0Z"/><path d="M7 16v6"/><path d="M13 19v3"/><path d="M12 19h8.3a1 1 0 0 0 .7-1.7L18 14h.3a1 1 0 0 0 .7-1.7L16 9h.2a1 1 0 0 0 .8-1.7L13 3l-1.4 1.5"/></svg>',
  egitim_cami:
    '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" style="display:block" aria-hidden="true"><path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/></svg>',
  ulasim:
    '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" style="display:block" aria-hidden="true"><path d="M8 3.1V7a4 4 0 0 0 8 0V3.1"/><path d="m9 15-1-1"/><path d="m15 15 1-1"/><path d="M9 19c-2.8 0-5-2.2-5-5v-4a8 8 0 0 1 16 0v4c0 2.8-2.2 5-5 5Z"/><path d="m8 19-2 3"/><path d="m16 19 2 3"/></svg>',
  varsayilan:
    '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" style="display:block" aria-hidden="true"><path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/></svg>',
};

function rozetElemaniOlustur(
  renk: string,
  golge: string,
  ikon: string,
  onTikla: () => void,
  boyutPx = 34,
  nabiz = false
): HTMLDivElement {
  // Dış kapsayıcıya ASLA transition / transform / scale / animate verme (MapLibre koordinat motoru yönetir)
  const dis = document.createElement("div");
  dis.style.cssText = `width:${boyutPx}px;height:${boyutPx}px;box-sizing:border-box;cursor:pointer;`;

  const sarmal = document.createElement("div");
  sarmal.style.cssText = "position:relative;width:100%;height:100%;box-sizing:border-box;";

  if (nabiz) {
    const halka = document.createElement("span");
    halka.className = "kaza-pin-pulse";
    sarmal.appendChild(halka);
  }

  const ic = document.createElement("button");
  ic.type = "button";
  const fontPx = boyutPx <= 28 ? 12 : 15;
  const kenarPx = boyutPx <= 28 ? 2 : 2.5;
  ic.style.cssText = `position:relative;width:100%;height:100%;box-sizing:border-box;border-radius:9999px;background:${renk};border:${kenarPx}px solid #FAF8F5;box-shadow:0 3px 10px ${golge};display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;`;
  ic.innerHTML = `<span style="font-size:${fontPx}px;font-weight:700;line-height:0;color:#fff;display:flex;align-items:center;justify-content:center">${ikon}</span>`;
  ic.addEventListener("click", (e) => {
    e.stopPropagation();
    onTikla();
  });

  sarmal.appendChild(ic);
  dis.appendChild(sarmal);
  return dis;
}

function nobetciPinElemaniOlustur(onTikla: () => void): HTMLDivElement {
  // Dış kapsayıcıya ASLA position:relative / transition / transform / scale / animate verme
  const dis = document.createElement("div");
  dis.style.cssText = "width:34px;height:34px;box-sizing:border-box;cursor:pointer;";

  const sarmal = document.createElement("div");
  sarmal.style.cssText = "position:relative;width:100%;height:100%;box-sizing:border-box;";

  const halka = document.createElement("span");
  halka.className = "animate-ping";
  halka.style.cssText =
    "position:absolute;inset:-4px;border-radius:9999px;background:rgba(220,38,38,0.4);pointer-events:none;";

  const etiket = document.createElement("span");
  etiket.textContent = "NÖBETÇİ";
  etiket.style.cssText =
    "position:absolute;top:-14px;left:50%;transform:translateX(-50%);background:#DC2626;color:#fff;font-size:8px;font-weight:800;letter-spacing:0.03em;padding:1px 5px;border-radius:9999px;white-space:nowrap;border:1px solid #FAF8F5;box-shadow:0 1px 4px rgba(0,0,0,0.25);pointer-events:none;";

  const ic = document.createElement("button");
  ic.type = "button";
  ic.style.cssText =
    "position:relative;width:100%;height:100%;box-sizing:border-box;border-radius:9999px;background:#DC2626;border:2px solid #FAF8F5;box-shadow:0 4px 14px rgba(220,38,38,0.5);display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;";
  ic.innerHTML = `<span style="font-size:14px;font-weight:800;line-height:1;color:#fff">E</span>`;
  ic.addEventListener("click", (e) => {
    e.stopPropagation();
    onTikla();
  });

  sarmal.appendChild(halka);
  sarmal.appendChild(etiket);
  sarmal.appendChild(ic);
  dis.appendChild(sarmal);
  return dis;
}

function kullaniciNoktasiOlustur(): HTMLDivElement {
  const dis = document.createElement("div");
  dis.style.cssText = "width:18px;height:18px;pointer-events:none;";
  const ic = document.createElement("div");
  ic.style.cssText =
    "width:100%;height:100%;border-radius:9999px;background:#3B82F6;border:3px solid #FAF8F5;box-shadow:0 0 0 6px rgba(59,130,246,0.22);";
  dis.appendChild(ic);
  return dis;
}

function secimPinElemaniOlustur(): HTMLDivElement {
  const dis = document.createElement("div");
  dis.style.cssText = "width:34px;height:44px;pointer-events:none;";
  const ic = document.createElement("div");
  ic.style.cssText =
    "width:100%;height:100%;display:flex;align-items:flex-end;justify-content:center;filter:drop-shadow(0 4px 8px rgba(0,0,0,0.28));";
  ic.innerHTML = `<svg width="34" height="44" viewBox="0 0 34 44" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><ellipse cx="17" cy="41.5" rx="6" ry="2.2" fill="rgba(234,88,12,0.3)"/><path d="M17 3C9.268 3 3 9.268 3 17C3 26.2 12.6 35.6 16.05 40.35C16.52 41 17.48 41 17.95 40.35C21.4 35.6 31 26.2 31 17C31 9.268 24.732 3 17 3Z" fill="#EA580C" stroke="#FAF8F5" stroke-width="2.5" stroke-linejoin="round"/><circle cx="17" cy="17" r="4.5" fill="#FAF8F5"/></svg>`;
  dis.appendChild(ic);
  return dis;
}

export default function HaritaCanvas({
  noktalar,
  onSec,
  onemliNoktalar = [],
  onOnemliSec,
  ihbarPinleri = [],
  onIhbarSec,
  hedefKoordinat = null,
  merkez,
  onMerkezeDon,
  yenileAnahtari = 0,
  tamEkran = false,
  nobetciButonGoster = true,
  seciliKonumPin = null,
  onBosTikla,
  haritaHikayeleri = [],
  onHaritaHikayeSec,
  hikayelerGoster = true,
  onHikayelerToggle,
  hikayeKonumModu = false,
  onHikayeKonumSec,
  onHikayeKonumIptal,
}: {
  noktalar: HaritaNoktasi[];
  onSec: (n: HaritaNoktasi) => void;
  onemliNoktalar?: ImportantPlace[];
  onOnemliSec?: (p: ImportantPlace) => void;
  ihbarPinleri?: OnayliIhbar[];
  onIhbarSec?: (i: OnayliIhbar) => void;
  hedefKoordinat?: [number, number] | null;
  merkez?: { lat: number; lng: number; zoom: number };
  onMerkezeDon?: () => void;
  yenileAnahtari?: number;
  tamEkran?: boolean;
  nobetciButonGoster?: boolean;
  seciliKonumPin?: [number, number] | null;
  onBosTikla?: (enlem: number, boylam: number) => void;
  haritaHikayeleri?: HaritaHikayesi[];
  onHaritaHikayeSec?: (grup: HaritaHikayesi[]) => void;
  hikayelerGoster?: boolean;
  onHikayelerToggle?: () => void;
  hikayeKonumModu?: boolean;
  onHikayeKonumSec?: (enlem: number, boylam: number) => void;
  onHikayeKonumIptal?: () => void;
}) {
  const kapsayiciRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerlarRef = useRef<maplibregl.Marker[]>([]);
  const hikayeMarkerlarRef = useRef<maplibregl.Marker[]>([]);
  const kullaniciMarkerRef = useRef<maplibregl.Marker | null>(null);
  const secimMarkerRef = useRef<maplibregl.Marker | null>(null);

  const onSecRef = useRef(onSec);
  onSecRef.current = onSec;
  const onOnemliSecRef = useRef(onOnemliSec);
  onOnemliSecRef.current = onOnemliSec;
  const onIhbarSecRef = useRef(onIhbarSec);
  onIhbarSecRef.current = onIhbarSec;
  const onBosTiklaRef = useRef(onBosTikla);
  onBosTiklaRef.current = onBosTikla;
  const onHaritaHikayeSecRef = useRef(onHaritaHikayeSec);
  onHaritaHikayeSecRef.current = onHaritaHikayeSec;

  const [kullaniciKonum, setKullaniciKonum] = useState<[number, number] | null>(null);
  const [konumAliniyor, setKonumAliniyor] = useState(false);
  const [konumUyari, setKonumUyari] = useState<string | null>(null);
  const [konumIzinRehberiAcik, setKonumIzinRehberiAcik] = useState(false);
  const izinSwipe = useSwipeToDismiss(() => setKonumIzinRehberiAcik(false), konumIzinRehberiAcik);

  useEffect(() => {
    const el = kapsayiciRef.current;
    if (!el || mapRef.current) return;

    const map = new maplibregl.Map({
      container: el,
      style: OPENFREEMAP_POSITRON,
      center: merkez ? [merkez.lng, merkez.lat] : HARITA_MERKEZ_LNGLAT,
      zoom: merkez?.zoom ?? 14,
      minZoom: 10,
      maxZoom: 18,
      pixelRatio: typeof window !== "undefined" ? Math.max(window.devicePixelRatio || 1, 2) : 2,
      dragPan: true,
      doubleClickZoom: false,
      touchZoomRotate: true,
      touchPitch: false,
      dragRotate: false,
      pitchWithRotate: false,
      attributionControl: false,
    });

    map.addControl(new maplibregl.AttributionControl({ compact: true }), "bottom-right");

    let kullaniciAtifActi = false;
    const atifKapat = () => {
      if (kullaniciAtifActi) return;
      const attrib = el.querySelector(".maplibregl-ctrl-attrib");
      if (attrib) {
        attrib.classList.add("maplibregl-compact");
        attrib.classList.remove("maplibregl-compact-show");
        attrib.removeAttribute("open");
      }
    };
    const atifDugme = el.querySelector(".maplibregl-ctrl-attrib-button");
    const onAtifTikla = () => {
      kullaniciAtifActi = true;
    };
    atifDugme?.addEventListener("click", onAtifTikla);
    atifKapat();
    map.on("resize", atifKapat);

    let yedekKullanildi = false;
    let boyutTimer: ReturnType<typeof setTimeout> | null = null;

    const boyutYenile = () => {
      try {
        map.resize();
      } catch {
        // yoksay
      }
      atifKapat();
      if (boyutTimer) clearTimeout(boyutTimer);
      boyutTimer = setTimeout(() => {
        try {
          map.resize();
        } catch {
          // yoksay
        }
        atifKapat();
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

    let tekParmakZoomTimer: ReturnType<typeof setTimeout> | null = null;
    let tekParmakZoomHazir = false;
    let tekParmakZoomAktif = false;
    let tekParmakZoomTetiklendi = false;
    let tekParmakZoomSifirlaTimer: ReturnType<typeof setTimeout> | null = null;
    let zoomRafId: number | null = null;
    let zoomDokunBaslangic: { x: number; y: number } | null = null;
    let zoomBaslangicY = 0;
    let zoomBaslangicDegeri = map.getZoom();

    const tekParmakZoomIptal = () => {
      if (tekParmakZoomTimer) {
        clearTimeout(tekParmakZoomTimer);
        tekParmakZoomTimer = null;
      }
      if (zoomRafId !== null) {
        cancelAnimationFrame(zoomRafId);
        zoomRafId = null;
      }
      zoomDokunBaslangic = null;
      if (tekParmakZoomHazir || tekParmakZoomAktif) {
        try {
          map.dragPan.enable();
        } catch {
          // yoksay
        }
      }
      tekParmakZoomHazir = false;
      tekParmakZoomAktif = false;
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length >= 2) {
        tekParmakZoomIptal();
        return;
      }
      const t = e.touches[0];
      if (!t) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest?.(".maplibregl-marker, .maplibregl-ctrl")) return;

      tekParmakZoomTetiklendi = false;
      if (tekParmakZoomSifirlaTimer) {
        clearTimeout(tekParmakZoomSifirlaTimer);
        tekParmakZoomSifirlaTimer = null;
      }
      tekParmakZoomIptal();
      zoomDokunBaslangic = { x: t.clientX, y: t.clientY };
      zoomBaslangicY = t.clientY;
      tekParmakZoomTimer = setTimeout(() => {
        tekParmakZoomTimer = null;
        if (!zoomDokunBaslangic) return;
        tekParmakZoomHazir = true;
        zoomBaslangicDegeri = map.getZoom();
        try {
          map.dragPan.disable();
        } catch {
          // yoksay
        }
      }, 270);
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length >= 2) {
        tekParmakZoomIptal();
        return;
      }
      const t = e.touches[0];
      if (!t) return;
      if (!tekParmakZoomHazir) {
        if (
          zoomDokunBaslangic &&
          Math.hypot(t.clientX - zoomDokunBaslangic.x, t.clientY - zoomDokunBaslangic.y) > 9
        ) {
          tekParmakZoomIptal();
        }
        return;
      }

      if (e.cancelable) e.preventDefault();
      const dy = zoomBaslangicY - t.clientY;
      if (!tekParmakZoomAktif && Math.abs(dy) > 6) {
        tekParmakZoomAktif = true;
      }
      if (tekParmakZoomAktif) {
        const minZ = map.getMinZoom();
        const maxZ = map.getMaxZoom();
        const hedefZoom = Math.max(minZ, Math.min(maxZ, zoomBaslangicDegeri + dy * 0.012));
        if (zoomRafId !== null) cancelAnimationFrame(zoomRafId);
        zoomRafId = requestAnimationFrame(() => {
          zoomRafId = null;
          try {
            map.setZoom(hedefZoom);
          } catch {
            // yoksay
          }
        });
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length > 0) return;
      if (tekParmakZoomAktif) {
        tekParmakZoomTetiklendi = true;
        if (tekParmakZoomSifirlaTimer) clearTimeout(tekParmakZoomSifirlaTimer);
        tekParmakZoomSifirlaTimer = setTimeout(() => {
          tekParmakZoomTetiklendi = false;
          tekParmakZoomSifirlaTimer = null;
        }, 350);
      }
      tekParmakZoomIptal();
    };

    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    el.addEventListener("touchend", onTouchEnd, { passive: true });
    el.addEventListener("touchcancel", onTouchEnd, { passive: true });

    map.on("click", (e) => {
      if (tekParmakZoomTetiklendi) {
        tekParmakZoomTetiklendi = false;
        return;
      }
      const target = e.originalEvent?.target as HTMLElement | null;
      if (target?.closest?.(".maplibregl-marker, .maplibregl-ctrl")) return;
      onBosTiklaRef.current?.(e.lngLat.lat, e.lngLat.lng);
    });

    const gozlemci = new ResizeObserver(() => {
      try {
        mapRef.current?.resize();
      } catch {
        // yoksay
      }
      atifKapat();
    });
    gozlemci.observe(el);

    mapRef.current = map;

    return () => {
      tekParmakZoomIptal();
      if (tekParmakZoomSifirlaTimer) clearTimeout(tekParmakZoomSifirlaTimer);
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", onTouchEnd);
      el.removeEventListener("touchcancel", onTouchEnd);
      atifDugme?.removeEventListener("click", onAtifTikla);
      if (boyutTimer) clearTimeout(boyutTimer);
      gozlemci.disconnect();
      try {
        markerlarRef.current.forEach((m) => m.remove());
      } catch {
        // yoksay
      }
      markerlarRef.current = [];
      try {
        hikayeMarkerlarRef.current.forEach((m) => m.remove());
      } catch {
        // yoksay
      }
      hikayeMarkerlarRef.current = [];
      try {
        kullaniciMarkerRef.current?.remove();
      } catch {
        // yoksay
      }
      kullaniciMarkerRef.current = null;
      try {
        secimMarkerRef.current?.remove();
      } catch {
        // yoksay
      }
      secimMarkerRef.current = null;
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

  // Sabit mahalle noktaları ve Kayıp & Bulunan pinlerini ekle/güncelle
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
      const k = haritaKategoriBilgi(n.kategori);
      const el = rozetElemaniOlustur(
        (n as HaritaNoktasi & { pin_rengi?: string | null }).pin_rengi || k.renk,
        "rgba(27,67,50,0.22)",
        k.svg,
        () => onSecRef.current(n),
        28
      );
      const m = new maplibregl.Marker({ element: el, anchor: "center" }).setLngLat([n.boylam, n.enlem]).addTo(map);
      const w = m.getElement();
      if (w) w.style.zIndex = "200";
      markerlarRef.current.push(m);
    }

    for (const p of onemliNoktalar) {
      const nobetci = p.category === "ECZANE" && Boolean(p.is_on_duty);
      if (nobetci) {
        const el = nobetciPinElemaniOlustur(() => onOnemliSecRef.current?.(p));
        const m = new maplibregl.Marker({ element: el, anchor: "center" }).setLngLat([p.lng, p.lat]).addTo(map);
        const w = m.getElement();
        if (w) w.style.zIndex = "450";
        markerlarRef.current.push(m);
        continue;
      }
      const b = IMPORTANT_PLACE_BILGI[p.category] ?? IMPORTANT_PLACE_BILGI.MUHTARLIK;
      const ikon = p.category === "ECZANE" ? b.harf : (YER_SVG_IKON[p.category] ?? YER_SVG_IKON.varsayilan);
      const el = rozetElemaniOlustur(
        b.renk,
        "rgba(15,23,42,0.20)",
        ikon,
        () => onOnemliSecRef.current?.(p),
        28
      );
      const m = new maplibregl.Marker({ element: el, anchor: "center" }).setLngLat([p.lng, p.lat]).addTo(map);
      const w = m.getElement();
      if (w) w.style.zIndex = "200";
      markerlarRef.current.push(m);
    }

    for (const i of ihbarPinleri) {
      if (
        typeof i.enlem !== "number" ||
        typeof i.boylam !== "number" ||
        !Number.isFinite(i.enlem) ||
        !Number.isFinite(i.boylam)
      ) {
        continue;
      }
      const tur: IhbarTuru | undefined = i.tur;
      const esyaMi = tur === "kayip_esya" || tur === "bulunan_esya";
      const ozelGenelIkon = tur === "genel" ? i.harita_ikon : null;
      const ozelGenelBilgi = ozelGenelIkon
        ? GENEL_HARITA_IKONLARI.find((x) => x.id === ozelGenelIkon)
        : undefined;
      const genelRenk = ozelGenelBilgi?.renk ?? "#475569";
      const genelGolge = ozelGenelBilgi?.golge ?? "rgba(71,85,105,0.42)";
      const renk =
        tur === "kayip_hayvan"
          ? "#DC2626"
          : tur === "kayip_esya"
            ? "#7C3AED"
            : tur === "bulunan_esya"
              ? "#2563EB"
              : tur === "kaza"
                ? "#E11D48"
                : tur === "trafik"
                  ? "#D97706"
                  : tur === "etkinlik"
                    ? "#0D9488"
                    : tur === "sahiplendirme"
                      ? "#DB2777"
                      : tur === "satilik_araniyor"
                        ? "#92400E"
                        : tur === "genel"
                          ? genelRenk
                          : "#10b981";
      const golge =
        tur === "kayip_hayvan"
          ? "rgba(220,38,38,0.42)"
          : tur === "kayip_esya"
            ? "rgba(124,58,237,0.42)"
            : tur === "bulunan_esya"
              ? "rgba(37,99,235,0.42)"
              : tur === "kaza"
                ? "rgba(225,29,72,0.42)"
                : tur === "trafik"
                  ? "rgba(217,119,6,0.42)"
                  : tur === "etkinlik"
                    ? "rgba(13,148,136,0.42)"
                    : tur === "sahiplendirme"
                      ? "rgba(219,39,119,0.42)"
                      : tur === "satilik_araniyor"
                        ? "rgba(146,64,14,0.42)"
                        : tur === "genel"
                          ? genelGolge
                          : "rgba(16,185,129,0.42)";
      const beyazPatiSvg =
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="16" height="16" fill="#ffffff" aria-hidden="true"><circle cx="11" cy="4" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="4" cy="8" r="2"/><circle cx="20" cy="14" r="2"/><path d="M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.045Q6.52 17.48 4.46 16.84A3.5 3.5 0 0 1 5.5 10Z"/></svg>';
      const beyazInfoSvg =
        '<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" style="display:block" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="#FFFFFF"/><circle cx="12" cy="7.8" r="1.4" fill="#475569"/><rect x="10.7" y="10.8" width="2.6" height="6.4" rx="1.3" fill="#475569"/></svg>';
      const beyazKalpSvg =
        '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="#FFFFFF" stroke="none" style="display:block" aria-hidden="true"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>';
      const beyazArabaSvg =
        '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" style="display:block" aria-hidden="true"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg>';
      const beyazEtiketSvg =
        '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" style="display:block" aria-hidden="true"><path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="#FFFFFF"/></svg>';
      const genelIkonSvg =
        ozelGenelIkon && ozelGenelIkon !== "varsayilan"
          ? genelHaritaIkonSvgString(ozelGenelIkon, 18)
          : beyazInfoSvg;
      const ikon =
        tur === "kaza"
          ? beyazArabaSvg
          : tur === "trafik"
            ? "🚧"
            : tur === "etkinlik"
              ? "📅"
              : tur === "sahiplendirme"
                ? beyazKalpSvg
                : tur === "satilik_araniyor"
                  ? beyazEtiketSvg
                  : tur === "genel"
                    ? genelIkonSvg
                    : esyaMi
                      ? "📦"
                      : beyazPatiSvg;
      const el = rozetElemaniOlustur(renk, golge, ikon, () => onIhbarSecRef.current?.(i), 36, tur === "kaza");
      const m = new maplibregl.Marker({ element: el, anchor: "center" }).setLngLat([i.boylam, i.enlem]).addTo(map);
      const w = m.getElement();
      if (w) w.style.zIndex = "650";
      markerlarRef.current.push(m);
    }
  }, [noktalar, onemliNoktalar, ihbarPinleri]);

  // Boş noktaya tek tık ile seçilen geçici pini güncelle
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!seciliKonumPin) {
      if (secimMarkerRef.current) {
        try {
          secimMarkerRef.current.remove();
        } catch {
          // yoksay
        }
        secimMarkerRef.current = null;
      }
      return;
    }

    if (!secimMarkerRef.current) {
      secimMarkerRef.current = new maplibregl.Marker({
        element: secimPinElemaniOlustur(),
        anchor: "bottom",
      })
        .setLngLat([seciliKonumPin[1], seciliKonumPin[0]])
        .addTo(map);
    } else {
      secimMarkerRef.current.setLngLat([seciliKonumPin[1], seciliKonumPin[0]]);
    }
    const wrapper = secimMarkerRef.current.getElement();
    if (wrapper) wrapper.style.zIndex = "700";
  }, [seciliKonumPin]);

  // Kullanıcı mavi konum noktasını en üstte güncelle
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !kullaniciKonum) return;

    if (!kullaniciMarkerRef.current) {
      kullaniciMarkerRef.current = new maplibregl.Marker({
        element: kullaniciNoktasiOlustur(),
        anchor: "center",
      })
        .setLngLat([kullaniciKonum[1], kullaniciKonum[0]])
        .addTo(map);
    } else {
      kullaniciMarkerRef.current.setLngLat([kullaniciKonum[1], kullaniciKonum[0]]);
    }
    const wrapper = kullaniciMarkerRef.current.getElement();
    if (wrapper) wrapper.style.zIndex = "1000";
  }, [kullaniciKonum]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    hikayeMarkerlarRef.current.forEach((m) => m.remove());
    hikayeMarkerlarRef.current = [];

    if (!hikayelerGoster || haritaHikayeleri.length === 0) return;

    const gruplar = new Map<string, HaritaHikayesi[]>();
    for (const h of haritaHikayeleri) {
      if (!Number.isFinite(h.enlem) || !Number.isFinite(h.boylam)) continue;
      const key = `${h.enlem.toFixed(4)},${h.boylam.toFixed(4)}`;
      const mevcut = gruplar.get(key);
      if (mevcut) mevcut.push(h);
      else gruplar.set(key, [h]);
    }

    gruplar.forEach((grup) => {
      const ilk = grup[0];
      if (!ilk) return;

      const wrap = document.createElement("div");
      wrap.className = "cursor-pointer select-none";
      wrap.style.width = "34px";
      wrap.style.height = "44px";

      const ic = document.createElement("div");
      ic.style.position = "relative";
      ic.style.width = "34px";
      ic.style.height = "44px";
      ic.style.filter = "drop-shadow(0 2px 6px rgba(0,0,0,0.34))";

      const damlaSvg = document.createElement("div");
      damlaSvg.style.position = "absolute";
      damlaSvg.style.inset = "0";
      damlaSvg.style.pointerEvents = "none";
      damlaSvg.innerHTML =
        '<svg xmlns="http://www.w3.org/2000/svg" width="34" height="44" viewBox="0 0 34 44" fill="none" style="display:block" aria-hidden="true"><path d="M17 2C8.716 2 2 8.716 2 17C2 26.4 12.6 35.8 16.05 40.65C16.52 41.3 17.48 41.3 17.95 40.65C21.4 35.8 32 26.4 32 17C32 8.716 25.284 2 17 2Z" fill="#EA580C" stroke="#FAF8F5" stroke-width="2" stroke-linejoin="round"/></svg>';
      ic.appendChild(damlaSvg);

      const daire = document.createElement("div");
      daire.style.width = "26px";
      daire.style.height = "26px";
      daire.style.borderRadius = "9999px";
      daire.style.border = "2px solid #EA580C";
      daire.style.boxSizing = "border-box";
      daire.style.overflow = "hidden";
      daire.style.position = "absolute";
      daire.style.top = "4px";
      daire.style.left = "4px";
      daire.style.backgroundColor = "#1B4332";

      const img = document.createElement("img");
      img.decoding = "async";
      img.src = ilk.fotograf_url;
      img.alt = ilk.kisa_not || "Anlık mahalle fotoğrafı";
      img.style.width = "100%";
      img.style.height = "100%";
      img.style.objectFit = "cover";
      img.style.display = "block";
      img.addEventListener("error", () => {
        img.style.display = "none";
        if (!daire.querySelector("[data-fallback]")) {
          const yedek = document.createElement("div");
          yedek.setAttribute("data-fallback", "true");
          yedek.style.width = "100%";
          yedek.style.height = "100%";
          yedek.style.display = "flex";
          yedek.style.alignItems = "center";
          yedek.style.justifyContent = "center";
          yedek.innerHTML =
            '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>';
          daire.appendChild(yedek);
        }
      });
      daire.appendChild(img);
      ic.appendChild(daire);

      if (grup.length > 1) {
        const rozet = document.createElement("span");
        rozet.textContent = `+${grup.length - 1}`;
        rozet.style.position = "absolute";
        rozet.style.top = "-2px";
        rozet.style.right = "-4px";
        rozet.style.background = "#EA580C";
        rozet.style.color = "#FFFFFF";
        rozet.style.fontSize = "9px";
        rozet.style.fontWeight = "800";
        rozet.style.lineHeight = "1";
        rozet.style.padding = "2px 4px";
        rozet.style.borderRadius = "9999px";
        rozet.style.border = "1.5px solid #FFFFFF";
        rozet.style.boxShadow = "0 1px 3px rgba(0,0,0,0.25)";
        ic.appendChild(rozet);
      }

      wrap.appendChild(ic);

      wrap.addEventListener("click", (ev) => {
        ev.stopPropagation();
        onHaritaHikayeSecRef.current?.(grup);
      });

      const marker = new maplibregl.Marker({ element: wrap, anchor: "bottom" })
        .setLngLat([ilk.boylam, ilk.enlem])
        .addTo(map);
      const markerEl = marker.getElement();
      if (markerEl) markerEl.style.zIndex = "650";
      hikayeMarkerlarRef.current.push(marker);
    });
  }, [haritaHikayeleri, hikayelerGoster]);

  // Seçilen ilana yumuşak odaklanma (zoom 17, alt kartın üstünde kalacak şekilde yukarı kaydırılmış)
  useEffect(() => {
    const map = mapRef.current;
    if (map && hedefKoordinat) {
      map.flyTo({
        center: [hedefKoordinat[1], hedefKoordinat[0]],
        zoom: 17,
        offset: [0, -110],
        duration: 900,
      });
    }
  }, [hedefKoordinat]);

  // Seçili mahalle merkezi değiştiğinde haritayı o mahalleye odakla
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !merkez) return;
    map.flyTo({
      center: [merkez.lng, merkez.lat],
      zoom: merkez.zoom,
      duration: 700,
    });
  }, [merkez?.lat, merkez?.lng, merkez?.zoom]);

  // Yenileme butonuna basıldığında harita boyutunu/katmanını tazele
  useEffect(() => {
    if (!yenileAnahtari) return;
    try {
      mapRef.current?.resize();
    } catch {
      // yoksay
    }
  }, [yenileAnahtari]);

  useEffect(() => {
    if (!konumUyari) return;
    const t = setTimeout(() => setKonumUyari(null), 4500);
    return () => clearTimeout(t);
  }, [konumUyari]);

  const konumaGit = async () => {
    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      setKonumUyari("Tarayıcınız konum özelliğini desteklemiyor.");
      return;
    }
    if (!window.isSecureContext) {
      setKonumUyari("Konum izni için HTTPS bağlantısı gerekiyor.");
      return;
    }
    try {
      if ("permissions" in navigator && typeof navigator.permissions.query === "function") {
        await navigator.permissions.query({ name: "geolocation" as PermissionName });
      }
    } catch {
      // permissions API desteklenmiyorsa yoksay
    }
    setKonumUyari(null);
    setKonumAliniyor(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const k: [number, number] = [pos.coords.latitude, pos.coords.longitude];
        setKullaniciKonum(k);
        setKonumAliniyor(false);
        setKonumIzinRehberiAcik(false);
        mapRef.current?.flyTo({ center: [k[1], k[0]], zoom: 16, duration: 800 });
      },
      (err) => {
        setKonumAliniyor(false);
        if (err.code === 1 || err.code === err.PERMISSION_DENIED) {
          setKonumIzinRehberiAcik(true);
        } else {
          setKonumUyari("Konum alınamadı, telefonunuzun GPS ayarını kontrol edin.");
        }
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const [pharmacyCycleIndex, setPharmacyCycleIndex] = useState(-1);

  const nobetciEczaneler = useMemo(() => {
    const merkezLat = NOBETCI_ECZANE_MERKEZ.lat;
    const merkezLng = NOBETCI_ECZANE_MERKEZ.lng;
    return onemliNoktalar
      .filter((p) => p.category === "ECZANE" && p.is_on_duty)
      .slice()
      .sort((a, b) => {
        const dA = (a.lat - merkezLat) ** 2 + (a.lng - merkezLng) ** 2;
        const dB = (b.lat - merkezLat) ** 2 + (b.lng - merkezLng) ** 2;
        return dA - dB;
      });
  }, [onemliNoktalar]);

  useEffect(() => {
    setPharmacyCycleIndex(-1);
  }, [nobetciEczaneler.length]);

  const nobetciyeOdaklan = () => {
    if (nobetciEczaneler.length === 0) return;
    const nextIndex = (pharmacyCycleIndex + 1) % nobetciEczaneler.length;
    setPharmacyCycleIndex(nextIndex);
    const hedef = nobetciEczaneler[nextIndex];
    if (!hedef || !mapRef.current) return;
    mapRef.current.resize();
    mapRef.current.flyTo({
      center: [hedef.lng, hedef.lat],
      zoom: 15,
      duration: 850,
      padding: { top: 0, bottom: 0, left: 0, right: 0 },
      offset: [0, 0],
    });
  };

  return (
    <div
      className={`relative isolate z-0 overflow-hidden rounded-2xl border border-[#EAE5DC] bg-[#EAF0EC] shadow-[0_4px_20px_rgba(27,67,50,0.06)] ${
        tamEkran ? "min-h-0 w-full flex-1" : "h-[420px] min-h-[420px]"
      }`}
    >
      <div ref={kapsayiciRef} className={tamEkran ? "relative z-0 h-full w-full touch-none" : "relative z-0 h-full min-h-[420px] w-full touch-none"} />

      {nobetciButonGoster && nobetciEczaneler.length > 0 && (
        <button
          type="button"
          onClick={nobetciyeOdaklan}
          className="btn-bevel-solid absolute left-3 top-3 z-[1100] flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/30 bg-red-600/80 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm hover:bg-red-600/90"
        >
          <span className="h-2 w-2 animate-pulse rounded-full bg-red-100" />
          <span>Nöbetçi Eczane</span>
          {nobetciEczaneler.length > 1 && pharmacyCycleIndex >= 0 && (
            <span className="pointer-events-none absolute -right-1.5 -top-1.5 rounded-full bg-white px-1.5 py-0.5 text-[10px] font-bold leading-none tabular-nums text-red-600 shadow-sm">
              {pharmacyCycleIndex + 1}/{nobetciEczaneler.length}
            </span>
          )}
        </button>
      )}
      <button
        type="button"
        onClick={() => {
          onMerkezeDon?.();
          const hedef = merkez ?? { lat: BULGURLU_MERKEZ.lat, lng: BULGURLU_MERKEZ.lng, zoom: 14 };
          mapRef.current?.flyTo({ center: [hedef.lng, hedef.lat], zoom: hedef.zoom, duration: 700 });
        }}
        className="btn-bevel-solid absolute right-3 top-3 z-[1100] flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-white/25 bg-[#1B4332]/80 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm hover:bg-[#1B4332]/90"
      >
        <Crosshair size={13} /> Mahalleye Odaklan
      </button>
      <div
        onPointerDown={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        onDoubleClick={(e) => e.stopPropagation()}
        className="absolute right-3 top-14 z-[1100] flex flex-col overflow-hidden rounded-xl border border-white/45 bg-white/50 text-[#1B4332] shadow-[0_4px_14px_rgba(0,0,0,0.1),inset_0_1px_0_rgba(255,255,255,0.75)] backdrop-blur-md dark:border-white/15 dark:bg-slate-900/45 dark:text-[#FAF8F5]"
      >
        <button
          type="button"
          aria-label="Yakınlaştır"
          title="Yakınlaştır"
          onClick={(e) => {
            e.stopPropagation();
            mapRef.current?.zoomIn({ duration: 220 });
          }}
          className="flex h-9 w-9 items-center justify-center transition-colors hover:bg-white/75 active:bg-white/85 dark:hover:bg-white/15 dark:active:bg-white/25"
        >
          <Plus size={16} strokeWidth={2.2} />
        </button>
        <div className="h-px w-full bg-[#1B4332]/15 dark:bg-white/15" aria-hidden="true" />
        <button
          type="button"
          aria-label="Uzaklaştır"
          title="Uzaklaştır"
          onClick={(e) => {
            e.stopPropagation();
            mapRef.current?.zoomOut({ duration: 220 });
          }}
          className="flex h-9 w-9 items-center justify-center transition-colors hover:bg-white/75 active:bg-white/85 dark:hover:bg-white/15 dark:active:bg-white/25"
        >
          <Minus size={16} strokeWidth={2.2} />
        </button>
      </div>
      {onHikayelerToggle && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onHikayelerToggle();
          }}
          onPointerDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          aria-pressed={hikayeKonumModu}
          title={hikayeKonumModu ? "Konum seçimini iptal et" : "Haritada anlık fotoğraf paylaş"}
          className={`absolute bottom-2.5 left-2.5 z-[1100] flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1.5 text-[11px] font-semibold backdrop-blur-md transition-all duration-150 ease-out active:translate-y-[1.5px] active:scale-[0.96] active:shadow-[0_2px_6px_rgba(0,0,0,0.14),inset_0_2px_4px_rgba(0,0,0,0.12)] ${
            hikayeKonumModu
              ? "border-white/30 bg-[#EA580C]/85 text-white shadow-[0_6px_18px_rgba(234,88,12,0.38),inset_0_1px_0_rgba(255,255,255,0.45),inset_0_-1px_0_rgba(0,0,0,0.12)] hover:bg-[#EA580C]/95"
              : "border-white/80 bg-white/60 text-[#1B4332] shadow-[0_6px_18px_rgba(0,0,0,0.14),inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-1px_0_rgba(0,0,0,0.06)] hover:bg-white/75 dark:border-white/15 dark:bg-zinc-900/60 dark:text-[#FAF8F5]"
          }`}
        >
          <Camera size={13} className={hikayeKonumModu ? "text-white" : "text-[#EA580C]"} />
          <span>Mahalleden</span>
          {haritaHikayeleri.length > 0 && (
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none tabular-nums ${
                hikayeKonumModu ? "bg-white text-[#EA580C]" : "bg-[#EA580C] text-white"
              }`}
            >
              {haritaHikayeleri.length}
            </span>
          )}
        </button>
      )}
      {hikayeKonumModu && (
        <>
          <div
            className="pointer-events-none absolute left-1/2 top-1/2 z-[1150]"
            style={{ transform: "translate(-50%, calc(-100% + 3px))" }}
          >
            <button
              type="button"
              aria-label="Bu konuma hikaye ekle"
              title="Bu konumu seç"
              onPointerDown={(e) => e.stopPropagation()}
              onTouchStart={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                const merkez = mapRef.current?.getCenter();
                if (merkez) onHikayeKonumSec?.(merkez.lat, merkez.lng);
              }}
              className="pointer-events-auto block cursor-pointer text-[#1B4332] transition-transform duration-150 hover:scale-105 active:scale-95 dark:text-[#FAF8F5]"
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
            </button>
          </div>
          <div
            onPointerDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            className="pointer-events-auto absolute bottom-24 left-1/2 z-[1150] flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full border border-white/20 bg-[#1B4332]/70 py-1.5 pl-3.5 pr-1.5 text-[13px] font-semibold text-white shadow-md backdrop-blur-sm"
          >
            <MapPin size={14} className="shrink-0 text-[#EA580C]" />
            <span>Haritayı kaydırıp pine dokun</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onHikayeKonumIptal?.();
              }}
              className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-bold text-white transition hover:bg-white/25 active:scale-95"
            >
              İptal
            </button>
          </div>
        </>
      )}
      <button
        type="button"
        onClick={konumaGit}
        disabled={konumAliniyor}
        aria-label="Konumuma odaklan"
        title="Konumum"
        className="absolute bottom-11 right-3 z-[1100] flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/45 bg-white/50 text-[#1B4332] shadow-[0_4px_14px_rgba(0,0,0,0.1),inset_0_1px_0_rgba(255,255,255,0.75)] backdrop-blur-md transition-all duration-200 hover:bg-white/75 active:scale-95 active:bg-white/85 dark:border-white/15 dark:bg-slate-900/45 dark:text-[#ff6b2b] dark:hover:bg-white/15 dark:active:bg-white/25"
      >
        <LocateFixed size={20} className={konumAliniyor ? "animate-pulse" : ""} />
      </button>

      {konumUyari && (
        <div
          role="status"
          onClick={() => setKonumUyari(null)}
          className="absolute bottom-3 left-3 right-3 z-20 cursor-pointer rounded-2xl border border-amber-200 bg-[#FAF8F5]/95 px-3 py-2 text-center text-xs font-semibold text-[#1B4332] shadow-lg backdrop-blur"
        >
          {konumUyari}
        </div>
      )}

      {konumIzinRehberiAcik &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            data-no-swipe="true"
            className="fixed inset-0 z-[100000] flex items-end justify-center sm:items-center sm:p-3"
          >
            <div
              aria-hidden="true"
              style={izinSwipe.backdropStyle}
              className="fixed inset-0 bg-black/50"
            />
            <div
              {...izinSwipe.sheetProps}
              role="dialog"
              aria-modal="true"
              aria-label="Konum İzni Kapalı"
              onClick={(e) => e.stopPropagation()}
              className="relative z-10 w-full max-w-md rounded-t-3xl border border-[#EAE5DC] bg-[#FAF8F5] p-4 pb-[calc(16px+env(safe-area-inset-bottom))] text-stone-900 shadow-2xl sm:rounded-2xl sm:pb-4 dark:border-white/10 dark:bg-[#16221C] dark:text-[#FAF8F5]"
            >
              <DragHandle onClick={izinSwipe.handleClick} className="sm:hidden" />
              <div className="mb-2.5 flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-[#1B4332] dark:text-[#FAF8F5]">
                    Konum İzni Kapalı
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-stone-300">
                    Konumunuza odaklanmak için{" "}
                    <span className="font-semibold text-[#1B4332] dark:text-[#FAF8F5]">
                      bulgurlumahallesi.com
                    </span>{" "}
                    konum iznini açmanız gerekiyor.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={izinSwipe.dismiss}
                  aria-label="Kapat"
                  className="rounded-full bg-white p-2 text-[#1B4332] shadow-sm transition active:scale-95 dark:bg-white/10 dark:text-[#FAF8F5]"
                >
                  <X size={17} />
                </button>
              </div>

              <div className="space-y-2 rounded-2xl border border-[#EAE5DC] bg-white p-3 text-xs leading-relaxed text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-stone-300">
                <p>
                  <span className="font-bold text-[#1B4332] dark:text-[#FAF8F5]">
                    Android (Chrome / Uygulama):
                  </span>{" "}
                  Adres çubuğundaki kilit/ayar simgesi → <span className="font-semibold">İzinler</span> →{" "}
                  <span className="font-semibold">Konum → İzin ver</span> (veya uygulama simgesine basılı tutup{" "}
                  <span className="font-semibold">Uygulama bilgileri → İzinler → Konum</span>).
                </p>
                <p className="border-t border-[#EAE5DC] pt-2 dark:border-white/10">
                  <span className="font-bold text-[#1B4332] dark:text-[#FAF8F5]">
                    iPhone (Safari / Uygulama):
                  </span>{" "}
                  <span className="font-semibold">
                    Ayarlar → Gizlilik ve Güvenlik → Konum Servisleri → Safari Web Siteleri → Uygulamayı Kullanırken
                  </span>.
                </p>
              </div>

              <p className="mt-2.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-center text-xs font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-200">
                İzni açtıktan sonra bu ekrana dönüp Tekrar Dene butonuna basın.
              </p>

              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={izinSwipe.dismiss}
                  className="btn-bevel-light rounded-full border border-[#d5d0c8] bg-white py-2.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-50 active:scale-95 dark:border-white/12 dark:bg-white/8 dark:text-stone-200 dark:hover:bg-white/12"
                >
                  Kapat
                </button>
                <button
                  type="button"
                  onClick={konumaGit}
                  disabled={konumAliniyor}
                  className="btn-bevel-solid rounded-full bg-[#EA580C] py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#d44d08] active:scale-95 disabled:opacity-60"
                >
                  {konumAliniyor ? "Kontrol Ediliyor…" : "Tekrar Dene"}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
