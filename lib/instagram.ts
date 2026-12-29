import type { MouseEvent } from "react";

const PROFIL_DISI_YOLLAR = new Set([
  "p",
  "reel",
  "reels",
  "stories",
  "tv",
  "explore",
  "accounts",
  "direct",
  "about",
  "developer",
  "legal",
  "help",
  "directory",
]);

/**
 * `@kullanici`, `instagram.com/kullanici`, `https://www.instagram.com/kullanici/`
 * gibi değerlerden Instagram kullanıcı adını çıkarır.
 * `/p/`, `/reel/`, `/stories/` gibi profil dışı bağlantılarda `null` döner.
 */
export function instagramKullaniciAdiCikar(deger?: string | null): string | null {
  const temiz = (deger ?? "").trim();
  if (!temiz) return null;

  const urlGibi =
    /^https?:\/\//i.test(temiz) ||
    /(^|\.)instagram\.com\//i.test(temiz);

  if (urlGibi) {
    try {
      const u = new URL(/^https?:\/\//i.test(temiz) ? temiz : `https://${temiz}`);
      if (!/(^|\.)instagram\.com$/i.test(u.hostname)) return null;
      const parcalar = u.pathname.replace(/^\/+|\/+$/g, "").split("/").filter(Boolean);
      if (parcalar.length === 0) return null;
      const ilk = parcalar[0].toLowerCase();
      if (PROFIL_DISI_YOLLAR.has(ilk)) return null;
      const aday = parcalar[0];
      return /^[a-zA-Z0-9._]{1,60}$/.test(aday) ? aday : null;
    } catch {
      return null;
    }
  }

  const kullanici = temiz.replace(/^@+/, "").replace(/^\/+|\/+$/g, "").split("/")[0];
  if (!kullanici || PROFIL_DISI_YOLLAR.has(kullanici.toLowerCase())) return null;
  return /^[a-zA-Z0-9._]{1,60}$/.test(kullanici) ? kullanici : null;
}

/**
 * Mobilde (Android/iOS, özellikle PWA içinde) Instagram uygulaması yüklüyse
 * doğrudan uygulamada açar; değilse veya masaüstündeyse `webUrl`'ye düşer.
 */
export function instagramUygulamasindaAc(
  e: MouseEvent<HTMLAnchorElement>,
  webUrl: string,
  hamDeger?: string | null
): void {
  if (typeof window === "undefined" || typeof navigator === "undefined") return;

  const kullanici = instagramKullaniciAdiCikar(hamDeger ?? webUrl);
  if (!kullanici) return;

  const ua = navigator.userAgent || "";
  const androidMi = /Android/i.test(ua);
  const iosMi = /iPhone|iPad|iPod/i.test(ua);

  if (!androidMi && !iosMi) return;

  e.preventDefault();
  e.stopPropagation();

  if (androidMi) {
    const intentUrl = `intent://instagram.com/_u/${encodeURIComponent(
      kullanici
    )}/#Intent;package=com.instagram.android;scheme=https;S.browser_fallback_url=${encodeURIComponent(
      webUrl
    )};end`;
    window.location.href = intentUrl;
    return;
  }

  // iOS: Önce instagram:// şemasını dene; sayfa arka plana geçmezse ~1200ms sonra webUrl aç
  let uygulamaAcildi = false;
  let timerId = 0;

  const temizle = () => {
    window.clearTimeout(timerId);
    document.removeEventListener("visibilitychange", gorunurlukDegisti);
    window.removeEventListener("pagehide", sayfaGizlendi);
  };

  const gorunurlukDegisti = () => {
    if (document.hidden) {
      uygulamaAcildi = true;
      temizle();
    }
  };

  const sayfaGizlendi = () => {
    uygulamaAcildi = true;
    temizle();
  };

  document.addEventListener("visibilitychange", gorunurlukDegisti);
  window.addEventListener("pagehide", sayfaGizlendi);

  timerId = window.setTimeout(() => {
    temizle();
    if (!uygulamaAcildi) {
      window.open(webUrl, "_blank", "noopener,noreferrer");
    }
  }, 1200);

  window.location.href = `instagram://user?username=${encodeURIComponent(kullanici)}`;
}
