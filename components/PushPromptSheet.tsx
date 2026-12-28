'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePathname } from 'next/navigation';
import { BellRing, X } from 'lucide-react';
import { useSwipeToDismiss } from '@/lib/useSwipeToDismiss';
import DragHandle from '@/components/DragHandle';

const DISMISS_KEY = 'bulgurlu_push_prompt_dismissed';
const ENABLED_KEY = 'bulgurlu_push_enabled';

type PushPromptWindow = Window & { __bulgurluPushPromptOpen?: boolean };

function bildirimModalDurumuYay(open: boolean) {
  if (typeof window === 'undefined') return;
  (window as PushPromptWindow).__bulgurluPushPromptOpen = open;
  window.dispatchEvent(new CustomEvent('notification-prompt-status', { detail: { open } }));
}

export default function PushPromptSheet() {
  const pathname = usePathname();
  const adminSayfasi = pathname?.startsWith('/admin') ?? false;
  const [acik, setAcik] = useState(false);
  const [istekSuruyor, setIstekSuruyor] = useState(false);

  const kapatVeKaydet = () => {
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // Yoksay
    }
    setAcik(false);
  };

  const swipe = useSwipeToDismiss(kapatVeKaydet, acik);

  useEffect(() => {
    if (typeof window === 'undefined' || adminSayfasi) return;

    const onManuelAc = () => {
      setAcik(true);
    };
    window.addEventListener('bulgurlu:push-prompt-ac', onManuelAc);

    if (!window.isSecureContext || typeof Notification === 'undefined' || !('serviceWorker' in navigator)) {
      return () => window.removeEventListener('bulgurlu:push-prompt-ac', onManuelAc);
    }
    if (!process.env.NEXT_PUBLIC_ONESIGNAL_APP_ID) {
      return () => window.removeEventListener('bulgurlu:push-prompt-ac', onManuelAc);
    }

    const standaloneMi = () => {
      try {
        return (
          window.matchMedia('(display-mode: standalone)').matches ||
          (navigator as Navigator & { standalone?: boolean }).standalone === true
        );
      } catch {
        return false;
      }
    };

    const uygunMu = () => {
      try {
        if (!standaloneMi()) return false;
        if (Notification.permission !== 'default') return false;
        if (localStorage.getItem(DISMISS_KEY)) return false;
        return true;
      } catch {
        return false;
      }
    };

    let timer: ReturnType<typeof setTimeout> | null = null;
    let fallbackTimer: ReturnType<typeof setTimeout> | null = null;
    const planla = () => {
      if (fallbackTimer) {
        clearTimeout(fallbackTimer);
        fallbackTimer = null;
      }
      if (timer || !uygunMu()) return;
      timer = setTimeout(() => {
        if (uygunMu()) setAcik(true);
      }, 350);
    };

    const onSplashKapandi = () => {
      planla();
    };

    window.addEventListener('bulgurlu:splash-closed', onSplashKapandi);

    if (uygunMu()) {
      bildirimModalDurumuYay(true);
      fallbackTimer = setTimeout(() => {
        fallbackTimer = null;
        if (!timer && uygunMu()) setAcik(true);
      }, 2500);
    } else {
      bildirimModalDurumuYay(false);
    }

    return () => {
      if (timer) clearTimeout(timer);
      if (fallbackTimer) clearTimeout(fallbackTimer);
      window.removeEventListener('bulgurlu:splash-closed', onSplashKapandi);
      window.removeEventListener('bulgurlu:push-prompt-ac', onManuelAc);
    };
  }, [adminSayfasi]);

  useEffect(() => {
    if (typeof window === 'undefined' || adminSayfasi) return;
    if (acik) {
      bildirimModalDurumuYay(true);
      return;
    }
    if ((window as PushPromptWindow).__bulgurluPushPromptOpen && !uygunMuCheck()) {
      bildirimModalDurumuYay(false);
    }
  }, [acik, adminSayfasi]);

  function uygunMuCheck() {
    try {
      const standalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        (navigator as Navigator & { standalone?: boolean }).standalone === true;
      if (!standalone) return false;
      if (typeof Notification === 'undefined' || Notification.permission !== 'default') return false;
      if (localStorage.getItem(DISMISS_KEY)) return false;
      return true;
    } catch {
      return false;
    }
  }

  if (adminSayfasi || !acik || typeof document === 'undefined') return null;

  const bildirimleriAc = async () => {
    if (istekSuruyor) return;
    setIstekSuruyor(true);
    try {
      const localhostMu =
        typeof window !== 'undefined' &&
        (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

      if (localhostMu) {
        if (typeof Notification !== 'undefined' && typeof Notification.requestPermission === 'function') {
          await Promise.race([
            Notification.requestPermission(),
            new Promise<void>((resolve) => setTimeout(resolve, 10000)),
          ]);
        }
      } else {
        window.OneSignalDeferred = window.OneSignalDeferred || [];
        const oneSignalPromise = new Promise<void>((resolve) => {
          window.OneSignalDeferred!.push(async (OneSignal) => {
            try {
              await OneSignal.Notifications.requestPermission();
              await OneSignal.User.PushSubscription.optIn();
            } catch (err) {
              console.warn('[PushPromptSheet] OneSignal izin isteği hatası:', err);
            }
            resolve();
          });
        });
        await Promise.race([
          oneSignalPromise,
          new Promise<void>((resolve) => setTimeout(resolve, 10000)),
        ]);
      }

      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try {
          localStorage.setItem(ENABLED_KEY, 'true');
        } catch {
          // Yoksay
        }
      }
      window.dispatchEvent(new CustomEvent('bulgurlu:push-durum-degisti'));
    } catch {
      // Yoksay
    } finally {
      setIstekSuruyor(false);
      swipe.dismiss();
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[9998] flex items-end justify-center sm:items-center sm:p-4">
      <div
        aria-hidden="true"
        style={swipe.backdropStyle}
        className="fixed inset-0 bg-black/50 backdrop-blur-sm"
        onClick={swipe.dismiss}
      />
      <div
        {...swipe.sheetProps}
        role="dialog"
        aria-modal="true"
        aria-labelledby="push-prompt-title"
        className="relative z-10 w-full max-w-md rounded-t-3xl border border-[#EAE5DC] bg-[#FAF8F5] p-5 pb-6 text-[#1B4332] shadow-2xl sm:rounded-3xl dark:border-white/10 dark:bg-[#16221C] dark:text-[#FAF8F5]"
        onClick={(e) => e.stopPropagation()}
      >
        <DragHandle onClick={swipe.handleClick} className="sm:hidden" />

        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#1B4332]/10 text-[#1B4332] dark:bg-emerald-500/20 dark:text-emerald-300">
              <BellRing size={21} />
            </span>
            <h2 id="push-prompt-title" className="min-w-0 text-[17px] font-semibold leading-tight">
              Bulgurlu&apos;dan Haberdar Olun
            </h2>
          </div>

          <button
            type="button"
            onClick={swipe.dismiss}
            aria-label="Kapat"
            className="shrink-0 rounded-full bg-white p-1.5 text-slate-500 shadow-sm backdrop-blur-sm transition-transform active:scale-95 dark:border dark:border-white/15 dark:bg-black/55 dark:text-white dark:hover:bg-black/75"
          >
            <X size={16} />
          </button>
        </div>

        <p className="mt-3.5 w-full text-sm leading-relaxed text-slate-600 dark:text-stone-300">
          Kayıp bildirimleri, acil duyurular ve mahallemizdeki diğer önemli gelişmelerden anında haberdar olun.
        </p>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            disabled={istekSuruyor}
            onClick={bildirimleriAc}
            className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-[#1B4332] px-5 py-3.5 text-[15px] font-semibold text-white shadow-md shadow-[#1B4332]/20 transition hover:bg-[#0F2A1F] active:scale-[0.98] active:bg-[#0F2A1F] disabled:opacity-60 dark:bg-emerald-600 dark:hover:bg-emerald-700"
          >
            <BellRing size={17} />
            {istekSuruyor ? 'İzin İsteniyor…' : 'İzin Ver'}
          </button>
          <button
            type="button"
            disabled={istekSuruyor}
            onClick={swipe.dismiss}
            className="flex min-h-[48px] w-full items-center justify-center rounded-2xl border border-[#1B4332]/15 bg-white px-5 py-3 text-[15px] font-semibold text-[#1B4332]/80 transition hover:bg-stone-50 active:scale-[0.98] disabled:opacity-60 dark:border-white/10 dark:bg-white/10 dark:text-stone-300"
          >
            Daha Sonra
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
