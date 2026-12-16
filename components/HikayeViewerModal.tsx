"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Clock, ExternalLink, MessageCircle, Phone, X } from "lucide-react";
import { kalanSureMetni, utmEkle, waLink, type MahalleHikayesi } from "@/lib/types";

const HIKAYE_SURESI_MS = 5000;

/**
 * Instagram Stories tarzı tam ekran geçişli hikaye oynatıcısı.
 * - Üstte segmentli ilerleme çubukları (her hikaye 5 sn)
 * - Sol %35 önceki, sağ %65 sonraki hikaye
 * - Basılı tutunca (onPointerDown / onTouchStart) duraklar, bırakınca devam eder
 * - Son hikaye bitince otomatik kapanır
 */
export default function HikayeViewerModal({
  hikayeler,
  baslangicIdx,
  onKapat,
}: {
  hikayeler: MahalleHikayesi[];
  baslangicIdx: number;
  onKapat: () => void;
}) {
  const [idx, setIdx] = useState(() =>
    Math.min(Math.max(0, baslangicIdx), Math.max(0, hikayeler.length - 1))
  );
  const [ilerleme, setIlerleme] = useState(0); // 0..1 arası
  const [duraklatildi, setDuraklatildi] = useState(false);

  const gecenRef = useRef(0);
  const basimZamaniRef = useRef(0);

  const aktif = hikayeler[idx];

  const sonraki = useCallback(() => {
    if (idx + 1 >= hikayeler.length) {
      onKapat();
    } else {
      gecenRef.current = 0;
      setIlerleme(0);
      setIdx((i) => i + 1);
    }
  }, [idx, hikayeler.length, onKapat]);

  const onceki = useCallback(() => {
    gecenRef.current = 0;
    setIlerleme(0);
    setIdx((i) => (i > 0 ? i - 1 : 0));
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onKapat();
      else if (e.key === "ArrowRight") sonraki();
      else if (e.key === "ArrowLeft") onceki();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onKapat, sonraki, onceki]);

  // Hikaye değiştiğinde sayacı sıfırla
  useEffect(() => {
    gecenRef.current = 0;
    setIlerleme(0);
  }, [idx]);

  // 5 saniyelik akıcı zamanlayıcı (duraklatılınca dondurulur)
  useEffect(() => {
    if (!aktif || duraklatildi) return;
    let frameId = 0;
    let sonTs = performance.now();

    const adim = (ts: number) => {
      const dt = ts - sonTs;
      sonTs = ts;
      gecenRef.current += dt;
      const oran = Math.min(1, gecenRef.current / HIKAYE_SURESI_MS);
      setIlerleme(oran);
      if (oran >= 1) {
        sonraki();
        return;
      }
      frameId = requestAnimationFrame(adim);
    };

    frameId = requestAnimationFrame(adim);
    return () => cancelAnimationFrame(frameId);
  }, [aktif, duraklatildi, sonraki]);

  if (!aktif) return null;

  const wa = waLink(aktif.whatsapp_no);
  const waMesaj = encodeURIComponent(
    `Merhaba, Bulgurlu Mahallesi hikayeniz ("${aktif.baslik}") üzerinden ulaşıyorum.`
  );

  const dokunmaBaslat = () => {
    basimZamaniRef.current = Date.now();
    setDuraklatildi(true);
  };

  const dokunmaBitir = (e: React.PointerEvent<HTMLDivElement>) => {
    setDuraklatildi(false);
    const basiliSure = Date.now() - basimZamaniRef.current;
    // 250ms'den uzun basılı tutulduysa sadece duraklatma amaçlıdır, geçiş yapma
    if (basiliSure > 250) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const xOrani = (e.clientX - rect.left) / Math.max(1, rect.width);
    if (xOrani <= 0.35) onceki();
    else sonraki();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex select-none flex-col bg-slate-950 text-white"
      onPointerDown={dokunmaBaslat}
      onPointerUp={dokunmaBitir}
      onPointerCancel={() => setDuraklatildi(false)}
    >
      {/* Üst Kısım: Segmentli İlerleme Çubukları + Başlık + Kapat */}
      <div
        className="relative z-20 mx-auto w-full max-w-lg px-3 pt-3"
        onPointerDown={(e) => e.stopPropagation()}
        onPointerUp={(e) => e.stopPropagation()}
      >
        <div className="flex gap-1">
          {hikayeler.map((h, i) => {
            const genislik = i < idx ? 100 : i === idx ? Math.round(ilerleme * 100) : 0;
            return (
              <div key={h.id} className="h-1 flex-1 overflow-hidden rounded-full bg-white/25">
                <div
                  className="h-full rounded-full bg-white transition-[width] duration-75"
                  style={{ width: `${genislik}%` }}
                />
              </div>
            );
          })}
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full border border-orange-500 bg-slate-800">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={aktif.gorsel_url} alt={aktif.baslik} className="h-full w-full object-cover" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold leading-tight text-white">{aktif.baslik}</p>
              <p className="flex items-center gap-1 text-[11px] text-slate-300">
                <Clock size={11} className="text-orange-400" />
                {kalanSureMetni(aktif.yayin_bitis)}
                {duraklatildi && <span className="ml-1 text-orange-300">· Duraklatıldı</span>}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onKapat}
            aria-label="Hikayeyi kapat"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur active:scale-95"
          >
            <X size={20} />
          </button>
        </div>
      </div>

      {/* Orta Kısım: Dikey Afiş / Fotoğraf */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden px-3 py-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={aktif.gorsel_url}
          alt={aktif.baslik}
          className="max-h-[76dvh] max-w-full rounded-xl object-contain"
        />
      </div>

      {/* Alt Aksiyon Çubuğu */}
      {(aktif.aciklama || aktif.telefon || wa || aktif.link_url) && (
        <div
          className="relative z-20 mx-auto w-full max-w-lg border-t border-white/10 bg-slate-950/90 px-4 pb-6 pt-3 backdrop-blur"
          onPointerDown={(e) => e.stopPropagation()}
          onPointerUp={(e) => e.stopPropagation()}
        >
          {aktif.aciklama && (
            <p className="mb-2.5 line-clamp-3 whitespace-pre-line text-xs leading-relaxed text-slate-200">
              {aktif.aciklama}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {aktif.telefon && (
              <a
                href={`tel:${aktif.telefon}`}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-orange-700 px-3 py-2.5 text-xs font-bold text-white active:scale-95"
              >
                <Phone size={14} /> Hemen Ara
              </a>
            )}
            {wa && (
              <a
                href={`${wa}?text=${waMesaj}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-xs font-bold text-white active:scale-95"
              >
                <MessageCircle size={14} /> WhatsApp
              </a>
            )}
            {aktif.link_url && (
              <a
                href={utmEkle(aktif.link_url)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white px-3 py-2.5 text-xs font-bold text-slate-900 active:scale-95"
              >
                <ExternalLink size={14} /> Detaya Git
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
