import type React from "react";

export function guvenliDisUrl(rawUrl?: string | null): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  const lower = trimmed.toLowerCase();
  if (lower.startsWith("javascript:") || lower.startsWith("data:") || lower.startsWith("vbscript:")) {
    return null;
  }

  if (lower.startsWith("tel:") || lower.startsWith("mailto:")) {
    return trimmed;
  }

  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed.replace(/^\/+/, "")}`;

  try {
    const parsed = new URL(withProto);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function disBaglantiTikla(
  e: React.MouseEvent<HTMLAnchorElement>,
  rawUrl?: string | null
): void {
  e.stopPropagation();

  if (typeof navigator === "undefined" || !/Android/i.test(navigator.userAgent)) {
    return;
  }

  const cleanUrl = guvenliDisUrl(rawUrl);
  if (!cleanUrl || (!cleanUrl.startsWith("http://") && !cleanUrl.startsWith("https://"))) {
    return;
  }

  try {
    const parsed = new URL(cleanUrl);
    const host = parsed.hostname.toLowerCase();
    if (host === "instagram.com" || host === "www.instagram.com" || host.endsWith(".instagram.com")) {
      e.preventDefault();
      const target = `${parsed.host}${parsed.pathname}${parsed.search}`;
      window.location.href = `intent://${target}#Intent;scheme=https;package=com.instagram.android;S.browser_fallback_url=${encodeURIComponent(cleanUrl)};end`;
    }
  } catch {
    // Varsayılan tarayıcı davranışını koru
  }
}
