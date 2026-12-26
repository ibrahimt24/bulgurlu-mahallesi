"use client";

import { useCallback, useEffect, useState } from "react";
import { Bell, BellOff, BellRing } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  oneSignalMahalleEtiketi,
  oneSignalMahalleEtiketiGuncelle,
  VARSAYILAN_MAHALLE,
  type MahalleId,
} from "@/lib/mahalleler";

declare global {
  interface Window {
    OneSignalDeferred?: Array<(os: any) => void | Promise<void>>;
    __osInit?: boolean;
  }
}

const SON_GORULEN_ZAMAN_KEY = "bulgurlu_last_seen_notification_at";

/** Üst barda kompakt bildirim zili (OneSignal + zaman damgalı okunmamış duyuru göstergesi). */
export default function PushButton({
  sonDuyuruTarihi = null,
  aktifMahalle = VARSAYILAN_MAHALLE,
}: {
  sonDuyuruTarihi?: string | null;
  aktifMahalle?: MahalleId;
}) {
  const [durum, setDurum] = useState<"yukleniyor" | "kapali" | "acik" | "engelli">("yukleniyor");
  const [enYeniTarih, setEnYeniTarih] = useState<string | null>(sonDuyuruTarihi);
  const [hasUnreadNotifications, setHasUnreadNotifications] = useState(false);

  const sonGorulenZamanKey = `bulgurlu_last_seen_notification_at_${aktifMahalle}`;

  const okunmamisHesapla = useCallback((tarih: string | null) => {
    if (typeof window === "undefined" || !tarih) {
      setHasUnreadNotifications(false);
      return;
    }
    try {
      const sonGorulen = localStorage.getItem(sonGorulenZamanKey);
      if (!sonGorulen) {
        setHasUnreadNotifications(true);
        return;
      }
      const yeniMs = new Date(tarih).getTime();
      const gorulenMs = new Date(sonGorulen).getTime();
      setHasUnreadNotifications(Number.isFinite(yeniMs) && (!Number.isFinite(gorulenMs) || yeniMs > gorulenMs));
    } catch {
      setHasUnreadNotifications(false);
    }
  }, [sonGorulenZamanKey]);

  const sonDuyuruyuKontrolEt = useCallback(async () => {
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("duyurular")
        .select("created_at")
        .eq("aktif_mi", true)
        .in("mahalle_id", [aktifMahalle, "ortak"])
        .order("created_at", { ascending: false })
        .limit(1);

      if (error) return;
      const yeni = (data?.[0] as { created_at?: string } | undefined)?.created_at ?? null;
      setEnYeniTarih(yeni);
      okunmamisHesapla(yeni);
    } catch {
      // Ağ hatasında mevcut değer korunur
    }
  }, [aktifMahalle, okunmamisHesapla]);

  useEffect(() => {
    setEnYeniTarih(sonDuyuruTarihi);
    okunmamisHesapla(sonDuyuruTarihi);
  }, [sonDuyuruTarihi, okunmamisHesapla]);

  useEffect(() => {
    okunmamisHesapla(enYeniTarih);
  }, [enYeniTarih, okunmamisHesapla]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    sonDuyuruyuKontrolEt();

    const onFocus = () => {
      sonDuyuruyuKontrolEt();
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        sonDuyuruyuKontrolEt();
      }
    };
    const onGoruldu = () => {
      try {
        localStorage.setItem(sonGorulenZamanKey, new Date().toISOString());
      } catch {
        // Yoksay
      }
      setHasUnreadNotifications(false);
    };

    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("bulgurlu:duyurular-goruldu", onGoruldu);

    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("bulgurlu:duyurular-goruldu", onGoruldu);
    };
  }, [sonDuyuruyuKontrolEt, sonGorulenZamanKey]);

  useEffect(() => {
    try {
      const supabase = createClient();
      const channel = supabase
        .channel("duyuru-bildirim-nokta")
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "duyurular" },
          () => {
            sonDuyuruyuKontrolEt();
          }
        )
        .on(
          "postgres_changes",
          { event: "UPDATE", schema: "public", table: "duyurular" },
          () => {
            sonDuyuruyuKontrolEt();
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    } catch {
      return undefined;
    }
  }, [sonDuyuruyuKontrolEt]);

  useEffect(() => {
    oneSignalMahalleEtiketiGuncelle(aktifMahalle);
  }, [aktifMahalle]);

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
          safari_web_id: "web.onesignal.auto.2cd5950f-b486-4c84-8005-0f30059d0b0c",
          serviceWorkerPath: "/sw.js",
          serviceWorkerParam: { scope: "/" },
          allowLocalhostAsSecureOrigin: true,
          autoResubscribe: false,
          notifyButton: { enable: false },
          welcomeNotification: { disable: true },
          promptOptions: {
            slidedown: {
              prompts: [
                {
                  type: "push",
                  autoPrompt: false,
                },
              ],
            },
          },
        });
        const guncelle = () => {
          if (Notification.permission === "denied") setDurum("engelli");
          else setDurum(OneSignal.User.PushSubscription.optedIn ? "acik" : "kapali");
        };
        let kullaniciKapatti = false;
        try {
          kullaniciKapatti = localStorage.getItem("bulgurlu_push_enabled") === "false";
        } catch {
          kullaniciKapatti = false;
        }
        if (
          Notification.permission === "granted" &&
          !OneSignal.User.PushSubscription.optedIn &&
          !kullaniciKapatti
        ) {
          try {
            await OneSignal.User.PushSubscription.optIn();
          } catch {
            // Sessizce geç; izin penceresi açılmaz
          }
        }
        try {
          const etkin = oneSignalMahalleEtiketi(aktifMahalle);
          const diger = aktifMahalle === "unalan" ? "mahalle_bulgurlu" : "mahalle_unalan";
          await OneSignal.User.addTag?.(etkin, "1");
          await OneSignal.User.removeTag?.(diger);
        } catch {
          // Sessizce geç
        }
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
    try {
      localStorage.setItem(sonGorulenZamanKey, new Date().toISOString());
    } catch {
      // Yoksay
    }
    setHasUnreadNotifications(false);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("bulgurlu:duyurulara-git"));
    }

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

  const baslik = hasUnreadNotifications
    ? "Yeni mahalle duyurusu var — Duyurulara git"
    : durum === "acik"
      ? "Bildirimler açık · Duyurulara git"
      : durum === "engelli"
        ? "Duyurulara git (Bildirimler şu an kapalı)"
        : "Duyurulara git ve bildirimleri aç";

  return (
    <button
      type="button"
      onClick={ac}
      aria-label={baslik}
      title={baslik}
      className="relative flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white transition-transform active:scale-95 hover:bg-white/20"
    >
      {durum === "acik" ? <BellRing size={17} /> : durum === "engelli" ? <BellOff size={17} /> : <Bell size={17} />}
      {hasUnreadNotifications && (
        <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 animate-pulse rounded-full bg-red-500 ring-2 ring-[#1e3d32]" />
      )}
    </button>
  );
}
