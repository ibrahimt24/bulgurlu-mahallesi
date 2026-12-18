"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { ExternalLink, X } from "lucide-react";
import { useScrollLock } from "@/lib/scrollLock";

export default function LightboxModal({
  url,
  alt = "Görsel önizleme",
  onKapat,
  yeniSekmedeAc = false,
}: {
  url: string | null;
  alt?: string;
  onKapat: () => void;
  yeniSekmedeAc?: boolean;
}) {
  useScrollLock(Boolean(url));

  useEffect(() => {
    if (!url) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onKapat();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [url, onKapat]);

  if (!url || typeof document === "undefined") return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Fotoğraf önizleme"
      className="fixed inset-0 z-[3500] flex flex-col items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
      onClick={onKapat}
    >
      <button
        type="button"
        onClick={onKapat}
        aria-label="Fotoğrafı kapat"
        className="absolute right-4 top-4 z-10 rounded-full bg-white/15 p-2.5 text-white backdrop-blur transition hover:bg-white/25 active:scale-95"
      >
        <X size={22} />
      </button>

      <div className="flex max-w-full flex-col items-center" onClick={(e) => e.stopPropagation()}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={url}
          alt={alt}
          className="max-h-[85vh] max-w-[92vw] rounded-2xl object-contain shadow-2xl"
        />
        {yeniSekmedeAc && (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-white/25"
          >
            <ExternalLink size={13} /> Yeni sekmede aç
          </a>
        )}
      </div>
    </div>,
    document.body
  );
}
