"use client";

import { useCallback, useEffect, useState, type RefObject } from "react";
import { Bell, Camera, MapPin, Pin, X } from "lucide-react";
import { zamanOnce } from "@/lib/tarihYardimci";
import { disBaglantiTikla, guvenliDisUrl } from "@/lib/disBaglanti";
import { instagramUygulamasindaAc } from "@/lib/instagram";
import { formatTurkishTitle } from "@/lib/formatText";
import { KATEGORI_ETIKET, type Duyuru, type DuyuruKategori } from "@/lib/types";
import PushStatusBar from "@/components/PushStatusBar";
import GeriBildirimKart from "@/components/GeriBildirimKart";
import LightboxModal from "@/components/LightboxModal";
import UzunMetin from "@/components/portal/UzunMetin";
import { PORTAL_FILTRE_SATIR, PORTAL_KAT_STIL, PORTAL_PILL } from "./portalStiller";
import { VARSAYILAN_MAHALLE, type MahalleId } from "@/lib/mahalleler";

export interface DuyurularSekmesiProps {
  duyurularBolumRef: RefObject<HTMLDivElement | null>;
  duyuruFiltre: DuyuruKategori | "tumu";
  onDuyuruFiltreDegistir: (f: DuyuruKategori | "tumu") => void;
  gorunenDuyuru: Duyuru[];
  okunanDuyurular: string[];
  onDuyuruOkunduIsaretle: (id: string) => void;
  guncelMs: number;
  kirikGorseller: Record<string, boolean>;
  onGorselHata: (key: string) => void;
  odakDuyuruId?: string | null;
  aktifMahalle?: MahalleId;
}

const STRIP_DISMISS_KEY = "bulgurlu_push_strip_dismissed_at";
const STRIP_DISMISS_MS = 3 * 24 * 60 * 60 * 1000;

export default function DuyurularSekmesi({
  duyurularBolumRef,
  duyuruFiltre,
  onDuyuruFiltreDegistir,
  gorunenDuyuru,
  okunanDuyurular,
  onDuyuruOkunduIsaretle,
  guncelMs,
  kirikGorseller,
  onGorselHata,
  odakDuyuruId = null,
  aktifMahalle = VARSAYILAN_MAHALLE,
}: DuyurularSekmesiProps) {
  const [buyukGorsel, setBuyukGorsel] = useState<{ url: string; alt: string } | null>(null);
  const [gorunenDuyuruAdet, setGorunenDuyuruAdet] = useState(5);
  const [seritGorunur, setSeritGorunur] = useState(false);

  useEffect(() => {
    setGorunenDuyuruAdet(5);
  }, [duyuruFiltre]);

  const gosterilenDuyuru = gorunenDuyuru.slice(0, gorunenDuyuruAdet);
  const kalanDuyuru = gorunenDuyuru.length - gosterilenDuyuru.length;
  const [seritIpucu, setSeritIpucu] = useState(false);
  const [seritIslem, setSeritIslem] = useState(false);

  const seritKontrolEt = useCallback(() => {
    if (typeof window === "undefined" || typeof Notification === "undefined") {
      setSeritGorunur(false);
      return;
    }
    let standalone = false;
    try {
      standalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        (navigator as Navigator & { standalone?: boolean }).standalone === true;
    } catch {
      standalone = false;
    }
    if (!standalone || Notification.permission === "granted") {
      setSeritGorunur(false);
      setSeritIpucu(false);
      return;
    }
    try {
      const son = Number(window.localStorage.getItem(STRIP_DISMISS_KEY) || 0);
      if (son > 0 && Date.now() - son < STRIP_DISMISS_MS) {
        setSeritGorunur(false);
        return;
      }
    } catch {
      // yoksay
    }
    setSeritGorunur(true);
  }, []);

  useEffect(() => {
    seritKontrolEt();
    const onVis = () => {
      if (document.visibilityState === "visible") seritKontrolEt();
    };
    window.addEventListener("bulgurlu:push-durum-degisti", seritKontrolEt);
    window.addEventListener("focus", seritKontrolEt);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("bulgurlu:push-durum-degisti", seritKontrolEt);
      window.removeEventListener("focus", seritKontrolEt);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [seritKontrolEt]);

  const seritKapat = () => {
    try {
      window.localStorage.setItem(STRIP_DISMISS_KEY, String(Date.now()));
    } catch {
      // yoksay
    }
    setSeritGorunur(false);
    setSeritIpucu(false);
  };

  const seritAcTikla = async () => {
    if (seritIslem || typeof Notification === "undefined") return;
    if (Notification.permission === "denied") {
      setSeritIpucu(true);
      return;
    }
    if (Notification.permission !== "default") {
      setSeritGorunur(false);
      return;
    }

    setSeritIslem(true);
    try {
      const localhostMu =
        window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
      if (localhostMu) {
        if (typeof Notification.requestPermission === "function") {
          await Promise.race([
            Notification.requestPermission(),
            new Promise<void>((resolve) => setTimeout(resolve, 10000)),
          ]);
        }
      } else {
        window.OneSignalDeferred = window.OneSignalDeferred || [];
        const p = new Promise<void>((resolve) => {
          window.OneSignalDeferred!.push(async (OneSignal) => {
            try {
              await OneSignal.Notifications.requestPermission();
              await OneSignal.User.PushSubscription.optIn();
            } catch {
              // yoksay
            }
            resolve();
          });
        });
        await Promise.race([p, new Promise<void>((resolve) => setTimeout(resolve, 10000))]);
      }
      const yeniIzin = Notification.permission as NotificationPermission;
      if (yeniIzin === "granted") {
        try {
          window.localStorage.setItem("bulgurlu_push_enabled", "true");
        } catch {
          // yoksay
        }
        setSeritGorunur(false);
        setSeritIpucu(false);
      } else if (yeniIzin === "denied") {
        setSeritIpucu(true);
      }
      window.dispatchEvent(new CustomEvent("bulgurlu:push-durum-degisti"));
    } finally {
      setSeritIslem(false);
    }
  };

  return (
    <div ref={duyurularBolumRef} className="mt-4 scroll-mt-20 pb-24">
      <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-[0.08em] text-[#1e3d32] sm:text-[13px] dark:text-emerald-300">Mahalle Duyuruları</h2>
      {seritGorunur && (
        <div className="mb-2.5 px-1">
          <div className="animate-push-strip-breathe motion-reduce:animate-none mx-auto w-full max-w-md rounded-xl border border-amber-200/80 bg-amber-50/70 px-3 py-2 text-[#1B4332] dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-[#FAF8F5]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <Bell size={14} className="shrink-0 text-[#EA580C]" />
                <span className="truncate text-[11px] font-semibold">
                  Acil duyurular için bildirimler kapalı
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  disabled={seritIslem}
                  onClick={seritAcTikla}
                  className="rounded-lg border border-red-200 bg-red-100 px-2.5 py-1 text-[11px] font-semibold text-red-700 transition hover:bg-red-200 active:scale-95 disabled:opacity-60 dark:border-red-800/60 dark:bg-red-950/50 dark:text-red-300"
                >
                  {seritIslem ? "…" : "Aç"}
                </button>
                <button
                  type="button"
                  onClick={seritKapat}
                  aria-label="Kapat"
                  className="rounded-lg p-1 text-slate-500 transition hover:bg-black/5 hover:text-[#1B4332] dark:text-stone-300 dark:hover:bg-white/10"
                >
                  <X size={14} />
                </button>
              </div>
            </div>
            {seritIpucu && (
              <p className="mt-1.5 text-[11px] leading-snug text-amber-900 dark:text-amber-200">
                Bildirimler cihaz ayarlarından engellenmiş. Uygulama ayarlarından izin verebilirsiniz.
              </p>
            )}
          </div>
        </div>
      )}
      <PushStatusBar />
      <div className={PORTAL_FILTRE_SATIR}>
        <button
          type="button"
          onClick={() => onDuyuruFiltreDegistir("tumu")}
          className={`whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-95 ${
            duyuruFiltre === "tumu"
              ? "border-[#EA580C] bg-[#EA580C] text-white shadow-sm"
              : "border-[#EAE5DC] bg-[#FAF8F5] text-[#1B4332] hover:bg-white dark:border-white/10 dark:bg-[#16221C] dark:text-[#FAF8F5] dark:hover:bg-[#1E2E26]"
          }`}
        >
          Tümü
        </button>
        {(Object.entries(KATEGORI_ETIKET) as [DuyuruKategori, string][])
          .filter(([k]) => k !== "kayip_ilan" && k !== "belediye_muhtarlik")
          .sort(([a], [b]) => (a === "acil_kesinti" ? 1 : b === "acil_kesinti" ? -1 : 0))
          .map(([k, ad]) => {
            const aktif = duyuruFiltre === k;
            const stil =
              k === "acil_kesinti"
                ? aktif
                  ? "border-red-600 bg-red-600 text-white"
                  : "border-red-200 bg-red-50/80 text-red-700 dark:border-red-800/60 dark:bg-red-950/50 dark:text-red-300"
                : aktif
                  ? "border-emerald-600 bg-emerald-600 text-white"
                  : "border-emerald-200 bg-emerald-50/80 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300";
            return (
              <button
                key={k}
                type="button"
                onClick={() => onDuyuruFiltreDegistir(k)}
                className={`whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-95 ${stil}`}
              >
                {ad}
              </button>
            );
          })}
      </div>

      {gorunenDuyuru.length === 0 && <p className="text-sm text-slate-500">Bu kategoride aktif duyuru yok.</p>}
      <div className="space-y-3">
        {gosterilenDuyuru.map((d) => {
          const st = PORTAL_KAT_STIL[d.kategori];
          const acilMi = d.kategori === "acil_kesinti";
          const isRead = okunanDuyurular.includes(d.id);
          const sabitMi = Boolean(d.is_pinned);
          return (
            <article
              key={d.id}
              id={`duyuru-${d.id}`}
              onClick={() => onDuyuruOkunduIsaretle(d.id)}
              className={`rounded-3xl border p-4 shadow-[0_4px_20px_rgba(27,67,50,0.06)] transition-all active:scale-[0.99] ${
                sabitMi
                  ? "border-[#1B4332]/35 bg-[#FAF8F5]/85 dark:border-emerald-500/40 dark:bg-[#1B4332]/25"
                  : "border-[#EAE5DC] bg-white/95 dark:border-white/10 dark:bg-[#16221C]/90"
              } ${odakDuyuruId === d.id ? "ring-2 ring-amber-400" : ""} ${acilMi && !isRead ? "cursor-pointer animate-nefes" : ""}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                {!sabitMi && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${st.rozet}`}>
                      <st.Ikon size={12} /> {KATEGORI_ETIKET[d.kategori]}
                    </span>
                    {d.kurum_adi && <span className="text-[11px] font-semibold text-slate-400">· {d.kurum_adi}</span>}
                  </div>
                )}
                <div className={`flex items-center gap-1.5 ${sabitMi ? "w-full" : "shrink-0"}`}>
                  {sabitMi && (
                    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-[#1B4332]/25 bg-[#1B4332]/10 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-[#1B4332] dark:border-emerald-500/30 dark:bg-emerald-500/20 dark:text-emerald-300">
                      <Pin size={10} /> Sabitlendi
                    </span>
                  )}
                  <span className="shrink-0 text-[10px] font-semibold text-slate-400">{zamanOnce(d.created_at, guncelMs)}</span>
                  {sabitMi && (
                    <span
                      aria-label="Sabitlenmiş bildirim"
                      className="ml-auto flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-orange-200/80 bg-orange-100 text-orange-700 dark:border-orange-800/60 dark:bg-orange-950/50 dark:text-orange-300"
                    >
                      <Pin className="h-3.5 w-3.5 rotate-45" />
                    </span>
                  )}
                </div>
              </div>
              <h3 className="mt-1 font-bold text-[#1B4332] dark:text-[#FAF8F5]">{formatTurkishTitle(d.baslik)}</h3>
              {sabitMi ? (
                <UzunMetin
                  metin={d.aciklama}
                  satirSiniri={2}
                  sinif="mt-1 text-slate-700 dark:text-stone-300"
                />
              ) : (
                <UzunMetin
                  metin={d.aciklama}
                  satirSiniri={3}
                  sinif="mt-1 text-slate-700 dark:text-stone-300"
                />
              )}
              {d.etkilenen_sokaklar && (
                <p className="mt-2 flex gap-1 text-xs text-slate-600"><MapPin size={13} className="mt-0.5 shrink-0 text-[#EA580C]" />{d.etkilenen_sokaklar}</p>
              )}
              {d.gorsel_url && !kirikGorseller[`duy-${d.id}`] && (
                <button
                  type="button"
                  aria-label="Fotoğrafı büyüt"
                  onClick={(e) => {
                    e.stopPropagation();
                    setBuyukGorsel({ url: d.gorsel_url!, alt: d.baslik });
                  }}
                  className="mt-3 block w-full cursor-pointer overflow-hidden rounded-2xl text-left transition active:scale-[0.99]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={d.gorsel_url}
                    alt={d.baslik}
                    loading="lazy"
                    onError={() => onGorselHata(`duy-${d.id}`)}
                    className="w-full rounded-2xl object-cover"
                  />
                </button>
              )}
              {d.instagram_url && guvenliDisUrl(d.instagram_url) && (
                <a
                  href={guvenliDisUrl(d.instagram_url)!}
                  target="_blank"
                  rel="noopener noreferrer"
                  draggable={false}
                  onContextMenu={(e) => e.preventDefault()}
                  onClick={(e) => {
                    instagramUygulamasindaAc(e, guvenliDisUrl(d.instagram_url)!, d.instagram_url);
                    if (!e.defaultPrevented) disBaglantiTikla(e, d.instagram_url);
                  }}
                  className={`${PORTAL_PILL} mt-2.5 select-none [-webkit-touch-callout:none] bg-[#1B4332] text-white`}
                >
                  <Camera size={12} /> Instagram’da Gör
                </a>
              )}
            </article>
          );
        })}
      </div>
      {(kalanDuyuru > 0 || (gorunenDuyuruAdet > 5 && gorunenDuyuru.length > 5)) && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {kalanDuyuru > 0 && (
            <button
              type="button"
              onClick={() => setGorunenDuyuruAdet((n) => n + 5)}
              className="rounded-full border border-slate-200 bg-white px-5 py-2 text-sm font-medium text-emerald-900 shadow-sm transition hover:bg-slate-50 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              Daha Fazla Göster ({kalanDuyuru})
            </button>
          )}
          {gorunenDuyuruAdet > 5 && gorunenDuyuru.length > 5 && (
            <button
              type="button"
              onClick={() => {
                setGorunenDuyuruAdet(5);
                duyurularBolumRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
              className="rounded-full border border-slate-200 bg-white px-5 py-2 text-sm font-medium text-emerald-900 shadow-sm transition hover:bg-slate-50 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              Daha Az Göster
            </button>
          )}
        </div>
      )}

      <GeriBildirimKart aktifMahalle={aktifMahalle} />

      <LightboxModal
        url={buyukGorsel?.url ?? null}
        alt={buyukGorsel?.alt}
        onKapat={() => setBuyukGorsel(null)}
      />
    </div>
  );
}
