'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePathname } from 'next/navigation';
import { BellRing, X } from 'lucide-react';
import { useSwipeToDismiss } from '@/lib/useSwipeToDismiss';
import DragHandle from '@/components/DragHandle';

const DISMISS_KEY = 'bulgurlu_push_prompt_dismissed';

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
    if (!window.isSecureContext || typeof Notification === 'undefined' || !('serviceWorker' in navigator)) {
      return;
    }
    if (!process.env.NEXT_PUBLIC_ONESIGNAL_APP_ID) return;

    const uygunMu = () => {
      try {
        if (Notification.permission !== 'default') return false;
        if (localStorage.getItem(DISMISS_KEY)) return false;
        return true;
      } catch {
        return false;
      }
    };

    if (!uygunMu()) return;

    const timer = setTimeout(() => {
      if (uygunMu()) setAcik(true);
    }, 1500);

    const onAppInstalled = () => {
      if (Notification.permission === 'default') {
        try {
          localStorage.removeItem(DISMISS_KEY);
        } catch {
          // Yoksay
        }
        setAcik(true);
      }
    };

    window.addEventListener('appinstalled', onAppInstalled);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, [adminSayfasi]);

  if (adminSayfasi || !acik || typeof document === 'undefined') return null;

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
              // Tarayıcı izin hatası sessizce geçilir
            }
            resolve();
          });
        });
      } else if (typeof Notification !== 'undefined' && typeof Notification.requestPermission === 'function') {
        await Notification.requestPermission();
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
    <div
      style={swipe.backdropStyle}
      className="fixed inset-0 z-[9998] flex items-end justify-center bg-black/55 p-4 backdrop-blur-sm sm:items-center"
      onClick={swipe.dismiss}
    >
      <div
        {...swipe.sheetProps}
        role="dialog"
        aria-modal="true"
        aria-labelledby="push-prompt-title"
        className="w-full max-w-md rounded-3xl border border-[#EAE5DC] bg-[#FAF8F5] p-5 text-[#1B4332] shadow-2xl dark:border-white/10 dark:bg-[#16221C] dark:text-[#FAF8F5]"
        onClick={(e) => e.stopPropagation()}
      >
        <DragHandle onClick={swipe.handleClick} className="sm:hidden" />

        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#EA580C]/15 text-[#EA580C]">
              <BellRing size={20} />
            </span>
            <div>
              <h2 id="push-prompt-title" className="text-base font-extrabold leading-tight">
                Mahalle Bildirimlerini Aç
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-stone-300">
                Su/elektrik kesintisi, yol çalışması ve acil duyurulardan anında haberdar olun.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={swipe.dismiss}
            aria-label="Kapat"
            className="shrink-0 rounded-full bg-white p-1.5 text-slate-500 shadow-sm transition-transform active:scale-95 dark:bg-white/10 dark:text-stone-300"
          >
            <X size={16} />
          </button>
        </div>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            disabled={istekSuruyor}
            onClick={bildirimleriAc}
            className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#EA580C] px-4 text-xs font-bold text-white shadow-sm transition hover:bg-[#DC4E07] active:scale-[0.98] disabled:opacity-60"
          >
            <BellRing size={15} />
            {istekSuruyor ? 'İzin İsteniyor…' : 'Bildirimleri Aç'}
          </button>
          <button
            type="button"
            disabled={istekSuruyor}
            onClick={swipe.dismiss}
            className="flex h-11 items-center justify-center rounded-full border border-[#EAE5DC] bg-white px-4 text-xs font-semibold text-slate-600 transition hover:bg-stone-50 active:scale-[0.98] dark:border-white/10 dark:bg-white/10 dark:text-stone-300"
          >
            Daha Sonra
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
