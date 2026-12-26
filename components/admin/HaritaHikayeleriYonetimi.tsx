"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import * as maplibregl from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Clock, Edit3, ExternalLink, MapPin, Minus, Plus, Trash2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { tersGeocodeAdresGetir } from "@/lib/esnaf";
import { storageGorselSil } from "@/lib/storageSil";
import { useListe } from "@/hooks/useAdminListe";
import KarakterSayaci from "@/components/KarakterSayaci";
import LightboxModal from "@/components/LightboxModal";
import { OPENFREEMAP_POSITRON, OSM_YEDEK_STIL, uberStilUygula } from "@/components/map/uberStilUygula";
import type { HaritaHikayeSureSaat, HaritaHikayesi } from "@/lib/types";
import { VARSAYILAN_MAHALLE, type MahalleId } from "@/lib/mahalleler";
import { ADMIN_GIRDI, ADMIN_KART } from "./types";

const SURELER: HaritaHikayeSureSaat[] = [1, 3, 6, 12];

if (typeof window !== "undefined") {
  maplibregl.setWorkerUrl("/maplibre-gl-worker.js");
}

export function MiniKonumHaritasi({
  baslangicEnlem,
  baslangicBoylam,
  onSec,
}: {
  baslangicEnlem: number;
  baslangicBoylam: number;
  onSec: (lat: number, lng: number) => void;
}) {
  const kapsayiciRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const onSecRef = useRef(onSec);
  onSecRef.current = onSec;

  useEffect(() => {
    const el = kapsayiciRef.current;
    if (!el || mapRef.current) return;

    const map = new maplibregl.Map({
      container: el,
      style: OPENFREEMAP_POSITRON,
      center: [baslangicBoylam, baslangicEnlem],
      zoom: 16,
      minZoom: 10,
      maxZoom: 18,
      pixelRatio: typeof window !== "undefined" ? Math.max(window.devicePixelRatio || 1, 2) : 2,
      dragPan: true,
      scrollZoom: true,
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
      }, 250);
    };

    map.on("load", boyutYenile);
    map.on("style.load", () => {
      boyutYenile();
      if (!yedekKullanildi) uberStilUygula(map);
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

    map.on("click", (e) => {
      map.panTo([e.lngLat.lng, e.lngLat.lat], { duration: 250 });
    });

    map.on("moveend", () => {
      const merkez = map.getCenter();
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
        map.remove();
      } catch {
        // yoksay
      }
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      className="relative h-[220px] w-full touch-none overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
    >
      <div ref={kapsayiciRef} className="h-full w-full" />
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
      <div
        onPointerDown={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        className="absolute right-2 top-2 z-10 flex flex-col overflow-hidden rounded-lg border border-white/50 bg-white/75 text-lacivert shadow backdrop-blur-md"
      >
        <button
          type="button"
          aria-label="Yakınlaştır"
          onClick={(e) => {
            e.stopPropagation();
            mapRef.current?.zoomIn({ duration: 200 });
          }}
          className="flex h-7 w-7 items-center justify-center hover:bg-white/90 active:bg-slate-200/70"
        >
          <Plus size={14} strokeWidth={2.2} />
        </button>
        <div className="h-px w-full bg-slate-300/70" aria-hidden="true" />
        <button
          type="button"
          aria-label="Uzaklaştır"
          onClick={(e) => {
            e.stopPropagation();
            mapRef.current?.zoomOut({ duration: 200 });
          }}
          className="flex h-7 w-7 items-center justify-center hover:bg-white/90 active:bg-slate-200/70"
        >
          <Minus size={14} strokeWidth={2.2} />
        </button>
      </div>
    </div>
  );
}

export default function HaritaHikayeleriYonetimi({
  aktifMahalle = VARSAYILAN_MAHALLE,
}: {
  aktifMahalle?: MahalleId;
}) {
  const [liste, yenile] = useListe<HaritaHikayesi>("harita_hikayeleri", "created_at", false, {
    mahalleId: aktifMahalle,
  });
  const [mesaj, setMesaj] = useState("");
  const [islemId, setIslemId] = useState<string | null>(null);
  const [dolanlarAcik, setDolanlarAcik] = useState(false);
  const [duzenlenen, setDuzenlenen] = useState<HaritaHikayesi | null>(null);
  const [duzenGonderenAdi, setDuzenGonderenAdi] = useState("");
  const [duzenNot, setDuzenNot] = useState("");
  const [duzenSure, setDuzenSure] = useState<HaritaHikayeSureSaat>(1);
  const [duzenEnlem, setDuzenEnlem] = useState<number>(0);
  const [duzenBoylam, setDuzenBoylam] = useState<number>(0);
  const [haritaAcik, setHaritaAcik] = useState(false);
  const [duzenAdres, setDuzenAdres] = useState("");
  const [adresYukleniyor, setAdresYukleniyor] = useState(false);
  const [duzenHata, setDuzenHata] = useState("");
  const [duzenKaydediliyor, setDuzenKaydediliyor] = useState(false);
  const [buyukGorsel, setBuyukGorsel] = useState<string | null>(null);

  useEffect(() => {
    let iptal = false;
    const supabase = createClient();
    let timer: ReturnType<typeof setTimeout> | null = null;
    let kanal: ReturnType<typeof supabase.channel> | null = null;

    const tetikle = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        if (!iptal) yenile();
      }, 300);
    };

    const baglan = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (data.session?.access_token) {
          await supabase.realtime.setAuth(data.session.access_token);
        }
      } catch {
        // yoksay
      }
      if (iptal) return;

      kanal = supabase
        .channel("admin-harita-hikayeleri-realtime")
        .on("postgres_changes", { event: "*", schema: "public", table: "harita_hikayeleri" }, tetikle)
        .subscribe();
    };

    baglan();

    return () => {
      iptal = true;
      if (timer) clearTimeout(timer);
      if (kanal) supabase.removeChannel(kanal);
    };
  }, [yenile]);

  useEffect(() => {
    if (!duzenlenen) {
      setDuzenAdres("");
      setAdresYukleniyor(false);
      return;
    }
    const controller = new AbortController();
    setAdresYukleniyor(true);
    tersGeocodeAdresGetir(duzenEnlem, duzenBoylam, controller.signal)
      .then((adres) => {
        if (!controller.signal.aborted) {
          setDuzenAdres(adres);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setDuzenAdres("");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setAdresYukleniyor(false);
        }
      });
    return () => controller.abort();
  }, [duzenlenen, duzenEnlem, duzenBoylam]);

  const simdiMs = Date.now();
  const bekleyenler = liste.filter((h) => h.durum === "beklemede");
  const aktifler = liste.filter(
    (h) => h.durum === "onaylandi" && h.expires_at && new Date(h.expires_at).getTime() > simdiMs
  );
  const suresiDolanlar = liste.filter(
    (h) => h.durum === "onaylandi" && (!h.expires_at || new Date(h.expires_at).getTime() <= simdiMs)
  );

  const onayla = async (h: HaritaHikayesi) => {
    setIslemId(h.id);
    setMesaj("");
    const simdi = new Date();
    const bitis = new Date(simdi.getTime() + h.sure_saat * 3600_000);
    const { error } = await createClient()
      .from("harita_hikayeleri")
      .update({
        durum: "onaylandi",
        onay_tarihi: simdi.toISOString(),
        expires_at: bitis.toISOString(),
      })
      .eq("id", h.id);
    setIslemId(null);
    if (error) {
      setMesaj(error.message);
      return;
    }
    yenile();
  };

  const reddet = async (h: HaritaHikayesi) => {
    setIslemId(h.id);
    setMesaj("");
    const { error } = await createClient()
      .from("harita_hikayeleri")
      .update({ durum: "reddedildi" })
      .eq("id", h.id);
    setIslemId(null);
    if (error) {
      setMesaj(error.message);
      return;
    }
    yenile();
  };

  const sil = async (h: HaritaHikayesi) => {
    if (!confirm("Harita hikayesi silinsin mi?")) return;
    setIslemId(h.id);
    await createClient().from("harita_hikayeleri").delete().eq("id", h.id);
    await storageGorselSil("hikaye-gorselleri", h.fotograf_url);
    setIslemId(null);
    yenile();
  };

  const duzenleAc = (h: HaritaHikayesi) => {
    setMesaj("");
    setDuzenHata("");
    setDuzenlenen(h);
    setDuzenGonderenAdi(h.gonderen_adi ?? "");
    setDuzenNot(h.kisa_not ?? "");
    setDuzenSure(h.sure_saat);
    setDuzenEnlem(h.enlem);
    setDuzenBoylam(h.boylam);
    setHaritaAcik(false);
  };

  const duzenlemeKaydet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!duzenlenen || duzenKaydediliyor) return;

    setDuzenHata("");
    setDuzenKaydediliyor(true);
    setMesaj("");

    const guncelle: Record<string, unknown> = {
      gonderen_adi: duzenGonderenAdi.trim() || null,
      kisa_not: duzenNot.trim() || null,
      sure_saat: duzenSure,
      enlem: Number(duzenEnlem.toFixed(6)),
      boylam: Number(duzenBoylam.toFixed(6)),
    };

    if (duzenlenen.durum === "onaylandi" && duzenSure !== duzenlenen.sure_saat) {
      const baz = duzenlenen.onay_tarihi ? new Date(duzenlenen.onay_tarihi) : new Date();
      if (!duzenlenen.onay_tarihi) {
        guncelle.onay_tarihi = baz.toISOString();
      }
      guncelle.expires_at = new Date(baz.getTime() + duzenSure * 3600_000).toISOString();
    }

    const { error } = await createClient()
      .from("harita_hikayeleri")
      .update(guncelle)
      .eq("id", duzenlenen.id);
    setDuzenKaydediliyor(false);
    if (error) {
      setDuzenHata(error.message);
      return;
    }
    setDuzenlenen(null);
    yenile();
  };

  return (
    <div className="space-y-3">
      <h2 className="font-bold text-lacivert">
        Bekleyen Harita Hikayeleri ({bekleyenler.length})
      </h2>
      {mesaj && <p className="text-xs font-semibold text-acil">{mesaj}</p>}
      {bekleyenler.length === 0 ? (
        <p className="rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-500">
          Onay bekleyen anlık harita hikayesi yok.
        </p>
      ) : (
        bekleyenler.map((h) => (
          <div key={h.id} className={`${ADMIN_KART} flex items-start gap-3`}>
            <button
              type="button"
              onClick={() => setBuyukGorsel(h.fotograf_url)}
              aria-label="Fotoğrafı büyüt"
              className="shrink-0 cursor-zoom-in overflow-hidden rounded-xl border border-slate-200 transition hover:opacity-90 active:scale-95"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={h.fotograf_url}
                alt={h.kisa_not || "Harita hikayesi"}
                className="h-20 w-16 object-cover"
              />
            </button>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-amber-800">
                  <Clock size={11} /> {h.sure_saat} saat
                </span>
                <span className="inline-flex items-center gap-1 text-slate-500">
                  <MapPin size={11} /> {h.enlem.toFixed(4)}, {h.boylam.toFixed(4)}
                </span>
              </div>
              <p className="break-words text-xs font-medium text-lacivert">
                {h.kisa_not?.trim() || "Not eklenmemiş"}
              </p>
              {h.gonderen_adi?.trim() && (
                <p className="text-[11px] text-slate-500">
                  Gönderen: <span className="font-semibold text-slate-700">{h.gonderen_adi.trim()}</span>
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                <button
                  type="button"
                  disabled={islemId === h.id}
                  onClick={() => onayla(h)}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                >
                  <Check size={13} /> Onayla
                </button>
                <button
                  type="button"
                  disabled={islemId === h.id}
                  onClick={() => reddet(h)}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-red-100 px-2.5 py-1 font-semibold text-red-700 transition hover:bg-red-200 disabled:opacity-50"
                >
                  <X size={13} /> Reddet
                </button>
                <button
                  type="button"
                  disabled={islemId === h.id}
                  onClick={() => duzenleAc(h)}
                  className="ml-auto inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-semibold text-lacivert transition hover:bg-slate-200 disabled:opacity-50"
                  aria-label="Düzenle"
                >
                  <Edit3 size={12} /> Düzenle
                </button>
                <button
                  type="button"
                  disabled={islemId === h.id}
                  onClick={() => sil(h)}
                  className="p-1.5 text-acil disabled:opacity-50"
                  aria-label="Sil"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          </div>
        ))
      )}

      {aktifler.length > 0 && (
        <div className="space-y-2 pt-1">
          <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
            Yayındaki Harita Hikayeleri ({aktifler.length})
          </h3>
          {aktifler.map((h) => (
            <div key={h.id} className={`${ADMIN_KART} flex items-center gap-3`}>
              <button
                type="button"
                onClick={() => setBuyukGorsel(h.fotograf_url)}
                aria-label="Fotoğrafı büyüt"
                className="shrink-0 cursor-zoom-in overflow-hidden rounded-lg transition hover:opacity-90 active:scale-95"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={h.fotograf_url}
                  alt={h.kisa_not || "Harita hikayesi"}
                  className="h-12 w-12 object-cover"
                />
              </button>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-lacivert">
                  {h.kisa_not?.trim() || "Anlık Fotoğraf"}
                </p>
                <p className="text-[11px] text-slate-500">
                  {h.sure_saat} sa
                  {h.gonderen_adi?.trim() ? ` · ${h.gonderen_adi.trim()}` : ""}
                </p>
              </div>
              <button
                type="button"
                disabled={islemId === h.id}
                onClick={() => duzenleAc(h)}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-lacivert transition hover:bg-slate-200 disabled:opacity-50"
                aria-label="Düzenle"
              >
                <Edit3 size={12} /> Düzenle
              </button>
              <button
                type="button"
                disabled={islemId === h.id}
                onClick={() => sil(h)}
                className="p-1.5 text-acil disabled:opacity-50"
                aria-label="Sil"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      )}
      {suresiDolanlar.length > 0 && (
        <div className="space-y-2 pt-1">
          <button
            type="button"
            onClick={() => setDolanlarAcik((v) => !v)}
            className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500 transition hover:text-lacivert"
          >
            <ChevronDown
              size={14}
              className={`transition-transform duration-200 ${dolanlarAcik ? "rotate-180" : ""}`}
            />
            <span>Süresi Dolanlar ({suresiDolanlar.length})</span>
          </button>
          {dolanlarAcik &&
            suresiDolanlar.map((h) => (
              <div key={h.id} className={`${ADMIN_KART} flex items-center gap-3 opacity-75`}>
                <button
                  type="button"
                  onClick={() => setBuyukGorsel(h.fotograf_url)}
                  aria-label="Fotoğrafı büyüt"
                  className="shrink-0 cursor-zoom-in overflow-hidden rounded-lg transition hover:opacity-90 active:scale-95"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={h.fotograf_url}
                    alt={h.kisa_not || "Harita hikayesi"}
                    className="h-12 w-12 object-cover"
                  />
                </button>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-lacivert">
                    {h.kisa_not?.trim() || "Anlık Fotoğraf"}
                  </p>
                  <p className="text-[11px] text-slate-500">{h.sure_saat} sa · Süresi doldu</p>
                </div>
                <button
                  type="button"
                  disabled={islemId === h.id}
                  onClick={() => duzenleAc(h)}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-lacivert transition hover:bg-slate-200 disabled:opacity-50"
                  aria-label="Düzenle"
                >
                  <Edit3 size={12} /> Düzenle
                </button>
                <button
                  type="button"
                  disabled={islemId === h.id}
                  onClick={() => sil(h)}
                  className="p-1.5 text-acil disabled:opacity-50"
                  aria-label="Sil"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
        </div>
      )}

      {duzenlenen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Harita Hikayesini Düzenle"
          className="fixed inset-0 z-[1200] flex items-end justify-center bg-black/50 p-3 backdrop-blur-sm sm:items-center"
          onClick={() => !duzenKaydediliyor && setDuzenlenen(null)}
        >
          <form
            onSubmit={duzenlemeKaydet}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] w-full max-w-md space-y-3 overflow-y-auto overscroll-contain rounded-2xl bg-white p-4 pb-[calc(16px+env(safe-area-inset-bottom))] pr-3 shadow-2xl [scrollbar-gutter:stable]"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-bold text-lacivert">Harita Hikayesini Düzenle</h3>
              <button
                type="button"
                disabled={duzenKaydediliyor}
                onClick={() => setDuzenlenen(null)}
                className="shrink-0 rounded-full bg-gumus p-1.5 text-lacivert"
                aria-label="Kapat"
              >
                <X size={16} />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setBuyukGorsel(duzenlenen.fotograf_url)}
              aria-label="Fotoğrafı tam ekran önizle"
              className="group relative block w-full cursor-zoom-in overflow-hidden rounded-xl border border-slate-200 bg-slate-900"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={duzenlenen.fotograf_url}
                alt={duzenlenen.kisa_not || "Harita hikayesi"}
                className="h-36 w-full object-cover transition group-hover:opacity-90"
              />
              <span className="absolute bottom-2 right-2 rounded-full bg-black/65 px-2.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
                Büyüt
              </span>
            </button>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Gönderen Adı
              </label>
              <input
                type="text"
                className={ADMIN_GIRDI}
                maxLength={40}
                placeholder="Gönderen adı (isteğe bağlı)"
                value={duzenGonderenAdi}
                onChange={(e) => setDuzenGonderenAdi(e.target.value)}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Kısa Not</label>
              <textarea
                className={ADMIN_GIRDI}
                rows={3}
                maxLength={90}
                placeholder="Kısa not (isteğe bağlı, maks. 90 karakter)"
                value={duzenNot}
                onChange={(e) => setDuzenNot(e.target.value)}
              />
              <KarakterSayaci uzunluk={duzenNot.length} sinir={90} />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Haritada Kalış Süresi
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {SURELER.map((s) => {
                  const secili = duzenSure === s;
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setDuzenSure(s)}
                      className={`min-h-[36px] rounded-lg border py-1.5 text-xs font-bold transition ${
                        secili
                          ? "border-lacivert bg-lacivert text-white"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {s} sa
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-semibold text-slate-600">Konum / Adres</span>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                <span className="flex min-w-0 flex-1 items-center gap-1.5 text-slate-700">
                  <MapPin size={14} className="shrink-0 text-amber-600" />
                  <span className="truncate">
                    {adresYukleniyor
                      ? "Adres alınıyor..."
                      : duzenAdres || `${duzenEnlem.toFixed(5)}, ${duzenBoylam.toFixed(5)}`}
                  </span>
                </span>
                <div className="flex shrink-0 items-center gap-1.5">
                  <a
                    href={`https://www.google.com/maps?q=${duzenEnlem},${duzenBoylam}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-lacivert transition hover:bg-slate-100"
                  >
                    <ExternalLink size={12} /> Haritada Gör
                  </a>
                  <button
                    type="button"
                    onClick={() => setHaritaAcik((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-lacivert transition hover:bg-slate-100"
                  >
                    <MapPin size={12} />
                    {haritaAcik ? "Konum Seçimini Kapat" : "Konumu Değiştir"}
                  </button>
                </div>
              </div>
              {haritaAcik && (
                <div className="space-y-1">
                  <MiniKonumHaritasi
                    key={duzenlenen.id}
                    baslangicEnlem={duzenEnlem}
                    baslangicBoylam={duzenBoylam}
                    onSec={(lat, lng) => {
                      setDuzenEnlem(lat);
                      setDuzenBoylam(lng);
                    }}
                  />
                  <p className="text-[11px] text-slate-500">
                    Haritayı kaydırarak pini yeni konuma getirin.
                  </p>
                </div>
              )}
            </div>

            {duzenHata && <p className="text-xs font-semibold text-acil">{duzenHata}</p>}

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="submit"
                disabled={duzenKaydediliyor}
                className="min-w-0 flex-1 whitespace-nowrap rounded-lg bg-lacivert px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                {duzenKaydediliyor ? "Kaydediliyor…" : "Kaydet"}
              </button>
              <button
                type="button"
                disabled={duzenKaydediliyor}
                onClick={() => setDuzenlenen(null)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-600 disabled:opacity-50"
              >
                İptal
              </button>
            </div>
          </form>
        </div>
      )}

      <LightboxModal
        url={buyukGorsel}
        alt="Harita hikayesi önizleme"
        onKapat={() => setBuyukGorsel(null)}
      />
    </div>
  );
}
