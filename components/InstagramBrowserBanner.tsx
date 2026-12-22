"use client";

import { useEffect, useState } from "react";
import { Check, Copy, X } from "lucide-react";

/** Instagram içi tarayıcı (WebView) algılandığında üstte harici tarayıcıda açma uyarısı gösterir. */
export default function InstagramBrowserBanner() {
  const [instagramMi, setInstagramMi] = useState(false);
  const [kapali, setKapali] = useState(false);
  const [kopyalandi, setKopyalandi] = useState(false);

  useEffect(() => {
    try {
      const ua = navigator.userAgent || "";
      if (/Instagram/i.test(ua)) {
        setInstagramMi(true);
      }
    } catch {
      // Sessizce yoksay
    }
  }, []);

  if (!instagramMi || kapali) return null;

  const adresiKopyala = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setKopyalandi(true);
      setTimeout(() => setKopyalandi(false), 2500);
    } catch {
      // Desteklenmeyen cihazlarda sessizce devam et
    }
  };

  return (
    <div
      role="region"
      aria-label="Harici tarayıcıda açma uyarısı"
      className="fixed inset-x-0 top-0 z-[1500] border-b border-white/10 bg-[#212B36] px-4 py-3 text-white shadow-lg pt-[calc(12px+env(safe-area-inset-top))]"
    >
      <div className="mx-auto flex max-w-lg items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold leading-snug text-[#E66E2E]">
            Uygulamayı kurmak için tarayıcıda açın
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-[#F4F6F8]/90">
            Sağ üstteki ⋮ / ⋯ menüsüne dokunup &apos;Harici tarayıcıda aç&apos; seçeneğini seçin.
          </p>
          <button
            type="button"
            onClick={adresiKopyala}
            className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-[#1F6E6C] px-3.5 py-1.5 text-[11px] font-semibold text-white transition active:scale-95"
          >
            {kopyalandi ? (
              <>
                <Check size={13} className="shrink-0" />
                Adresi kopyalandı
              </>
            ) : (
              <>
                <Copy size={13} className="shrink-0" />
                Adresi kopyala
              </>
            )}
          </button>
        </div>
        <button
          type="button"
          aria-label="Kapat"
          onClick={() => setKapali(true)}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white/70 transition hover:bg-white/10 hover:text-white active:scale-95"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
