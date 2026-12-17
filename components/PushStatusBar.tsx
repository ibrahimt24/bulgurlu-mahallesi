'use client';

import { useCallback, useEffect, useState } from 'react';
import { BellOff, BellRing, CheckCircle2 } from 'lucide-react';

export default function PushStatusBar() {
  const [destekli, setDestekli] = useState(false);
  const [izin, setIzin] = useState<NotificationPermission>('default');
  const [istekSuruyor, setIstekSuruyor] = useState(false);

  const guncelle = useCallback(() => {
    if (
      typeof window === 'undefined' ||
      !window.isSecureContext ||
      typeof Notification === 'undefined' ||
      !('serviceWorker' in navigator) ||
      !process.env.NEXT_PUBLIC_ONESIGNAL_APP_ID
    ) {
      setDestekli(false);
      return;
    }
    setDestekli(true);
    setIzin(Notification.permission);
  }, []);

  useEffect(() => {
    guncelle();
    window.addEventListener('bulgurlu:push-durum-degisti', guncelle);
    window.addEventListener('focus', guncelle);
    return () => {
      window.removeEventListener('bulgurlu:push-durum-degisti', guncelle);
      window.removeEventListener('focus', guncelle);
    };
  }, [guncelle]);

  if (!destekli) return null;

  const bildirimleriAc = async () => {
    if (istekSuruyor) return;
    setIstekSuruyor(true);
    try {
      if (window.OneSignalDeferred) {
        await new Promise<void>((resolve) => {
          window.OneSignalDeferred!.push(async (OneSignal) => {
            try {
              await OneSignal.Notifications.requestPermission();
              await OneSignal.User.PushSubscription.optIn();
            } catch {
              // Yoksay
            }
            resolve();
          });
        });
      } else if (typeof Notification !== 'undefined' && typeof Notification.requestPermission === 'function') {
        await Notification.requestPermission();
      }
    } catch {
      // Yoksay
    } finally {
      setIstekSuruyor(false);
      guncelle();
      window.dispatchEvent(new CustomEvent('bulgurlu:push-durum-degisti'));
    }
  };

  if (izin === 'granted') {
    return (
      <div className="mb-3 flex items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/90 px-3.5 py-2 text-xs font-semibold text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300">
        <span className="flex items-center gap-1.5">
          <CheckCircle2 size={14} className="shrink-0" /> Bildirimler Açık
        </span>
      </div>
    );
  }

  if (izin === 'denied') {
    return (
      <div className="mb-3 flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50/90 px-3.5 py-2 text-xs font-medium text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300">
        <BellOff size={14} className="shrink-0" />
        <span>Bildirimler kapalı — Tarayıcı ayarlarından izin verin.</span>
      </div>
    );
  }

  return (
    <div className="mb-3 flex items-center justify-between gap-2 rounded-2xl border border-[#EAE5DC] bg-white px-3.5 py-2.5 shadow-xs dark:border-white/10 dark:bg-[#16221C]">
      <span className="min-w-0 text-xs font-medium text-slate-600 dark:text-stone-300">
        Acil kesinti ve duyurulardan anında haberdar olun.
      </span>
      <button
        type="button"
        disabled={istekSuruyor}
        onClick={bildirimleriAc}
        className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#EA580C] px-3 py-1.5 text-xs font-bold text-white shadow-xs transition active:scale-95 disabled:opacity-60"
      >
        <BellRing size={13} />
        {istekSuruyor ? 'Açılıyor…' : 'Bildirimleri Aç'}
      </button>
    </div>
  );
}
