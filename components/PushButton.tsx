"use client";

import { useEffect, useState } from "react";
import { Bell, BellOff, BellRing } from "lucide-react";

declare global {
  interface Window {
    OneSignalDeferred?: Array<(os: any) => void | Promise<void>>;
    __osInit?: boolean;
  }
}

/** Üst barda kompakt bildirim zili (OneSignal). Abone ise yeşil nokta gösterir. */
export default function PushButton() {
  const [durum, setDurum] = useState<"yukleniyor" | "kapali" | "acik" | "engelli">("yukleniyor");

  useEffect(() => {
    const appId = process.env.NEXT_PUBLIC_ONESIGNAL_APP_ID;
    if (
      !appId ||
      typeof window === "undefined" ||
      !window.isSecureContext ||
      typeof Notification === "undefined" ||
      !("serviceWorker" in navigator)
    ) {
      setDurum("kapali");
      return;
    }
    // React StrictMode (dev) efekti iki kez çalıştırır; OneSignal'ı bir kez başlat.
    if (window.__osInit) return;
    window.__osInit = true;

    window.OneSignalDeferred = window.OneSignalDeferred || [];
    window.OneSignalDeferred.push(async (OneSignal) => {
      try {
        await OneSignal.init({
          appId,
          serviceWorkerPath: "/sw.js",
          serviceWorkerParam: { scope: "/" },
          allowLocalhostAsSecureOrigin: true,
          notifyButton: { enable: false },
        });
        const guncelle = () => {
          if (Notification.permission === "denied") setDurum("engelli");
          else setDurum(OneSignal.User.PushSubscription.optedIn ? "acik" : "kapali");
        };
        guncelle();
        OneSignal.User.PushSubscription.addEventListener("change", guncelle);
      } catch {
        setDurum("kapali");
      }
    });

    const s = document.createElement("script");
    s.src = "https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js";
    s.defer = true;
    document.head.appendChild(s);
  }, []);

  const ac = () => {
    if (
      durum === "acik" ||
      durum === "engelli" ||
      typeof window === "undefined" ||
      !window.isSecureContext ||
      typeof Notification === "undefined"
    ) {
      return;
    }
    try {
      window.OneSignalDeferred?.push(async (OneSignal) => {
        try {
          await OneSignal.Notifications.requestPermission();
          await OneSignal.User.PushSubscription.optIn();
        } catch {
          // Yerel ağ veya izin hatasında sessizce geç
        }
      });
    } catch {
      // Yoksay
    }
  };

  const baslik =
    durum === "acik" ? "Bildirimler açık" : durum === "engelli" ? "Bildirimler tarayıcıdan engellenmiş" : "Bildirimleri aç";

  return (
    <button
      onClick={ac}
      aria-label={baslik}
      title={baslik}
      className="relative flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white transition-transform active:scale-95 hover:bg-white/20"
    >
      {durum === "acik" ? <BellRing size={17} /> : durum === "engelli" ? <BellOff size={17} /> : <Bell size={17} />}
      {durum === "acik" && <span className="absolute right-0.5 top-0.5 h-2 w-2 rounded-full border border-lacivert bg-green-400" />}
      {durum === "kapali" && <span className="absolute right-0.5 top-0.5 h-2 w-2 animate-pulse rounded-full border border-lacivert bg-vurgu" />}
    </button>
  );
}
