'use client';

import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Bell, BellOff, HelpCircle, X } from 'lucide-react';
import { useSwipeToDismiss } from '@/lib/useSwipeToDismiss';
import DragHandle from '@/components/DragHandle';

const ENABLED_KEY = 'bulgurlu_push_enabled';

export default function PushStatusBar() {
  const [destekli, setDestekli] = useState(false);
  const [izin, setIzin] = useState<NotificationPermission>('default');
  const [tercihAcik, setTercihAcik] = useState(true);
  const [islemSuruyor, setIslemSuruyor] = useState(false);
  const [rehberAcik, setRehberAcik] = useState(false);

  const swipe = useSwipeToDismiss(() => setRehberAcik(false), rehberAcik);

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
    try {
      setTercihAcik(localStorage.getItem(ENABLED_KEY) !== 'false');
    } catch {
      setTercihAcik(true);
    }
  }, []);

  useEffect(() => {
    guncelle();
    const onVisibility = () => {
      if (document.visibilityState === 'visible') guncelle();
    };
    window.addEventListener('bulgurlu:push-durum-degisti', guncelle);
    window.addEventListener('focus', guncelle);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('bulgurlu:push-durum-degisti', guncelle);
      window.removeEventListener('focus', guncelle);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [guncelle]);

  if (!destekli) return null;

  const acikMi = izin === 'granted' && tercihAcik;

  const oneSignalCagir = async (islem: 'optIn' | 'optOut') => {
    const localhostMu =
      typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
    if (localhostMu || !window.OneSignalDeferred) return;

    const p = new Promise<void>((resolve) => {
      window.OneSignalDeferred!.push(async (OneSignal) => {
        try {
          if (islem === 'optIn') await OneSignal.User.PushSubscription.optIn();
          else await OneSignal.User.PushSubscription.optOut();
        } catch {
          // Yoksay
        }
        resolve();
      });
    });
    await Promise.race([p, new Promise<void>((resolve) => setTimeout(resolve, 3000))]);
  };

  const anahtariDegistir = async () => {
    if (islemSuruyor) return;

    const guncelIzin: NotificationPermission =
      typeof Notification !== 'undefined' ? Notification.permission : 'default';
    setIzin(guncelIzin);

    if (guncelIzin === 'denied') {
      setRehberAcik(true);
      return;
    }

    setRehberAcik(false);

    if (guncelIzin === 'default') {
      setIslemSuruyor(true);
      try {
        const localhostMu =
          typeof window !== 'undefined' &&
          (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

        if (localhostMu || !window.OneSignalDeferred) {
          if (typeof Notification !== 'undefined' && typeof Notification.requestPermission === 'function') {
            await Promise.race([
              Notification.requestPermission(),
              new Promise<void>((resolve) => setTimeout(resolve, 3000)),
            ]);
          }
        } else {
          let tamamlandi = false;
          const oneSignalPromise = new Promise<void>((resolve) => {
            window.OneSignalDeferred!.push(async (OneSignal) => {
              try {
                await OneSignal.Notifications.requestPermission();
                await OneSignal.User.PushSubscription.optIn();
                tamamlandi = true;
              } catch (err) {
                console.warn('[PushStatusBar] OneSignal izin isteği hatası:', err);
              }
              resolve();
            });
          });
          await Promise.race([
            oneSignalPromise,
            new Promise<void>((resolve) => setTimeout(resolve, 3000)),
          ]);
          if (
            !tamamlandi &&
            typeof Notification !== 'undefined' &&
            Notification.permission === 'default' &&
            typeof Notification.requestPermission === 'function'
          ) {
            await Notification.requestPermission().catch((err) => {
              console.warn('[PushStatusBar] Tarayıcı izin isteği hatası:', err);
            });
          }
        }

        const yeniIzin: NotificationPermission =
          typeof Notification !== 'undefined' ? Notification.permission : 'default';
        setIzin(yeniIzin);
        if (yeniIzin === 'granted') {
          localStorage.setItem(ENABLED_KEY, 'true');
          setTercihAcik(true);
        }
        window.dispatchEvent(new CustomEvent('bulgurlu:push-durum-degisti'));
      } catch {
        // Yoksay
      } finally {
        setIslemSuruyor(false);
      }
      return;
    }

    // guncelIzin === 'granted': optIn / optOut ile sessizce Aç/Kapat
    setIslemSuruyor(true);
    try {
      if (tercihAcik) {
        localStorage.setItem(ENABLED_KEY, 'false');
        setTercihAcik(false);
        await oneSignalCagir('optOut');
      } else {
        localStorage.setItem(ENABLED_KEY, 'true');
        setTercihAcik(true);
        await oneSignalCagir('optIn');
      }
      window.dispatchEvent(new CustomEvent('bulgurlu:push-durum-degisti'));
    } catch {
      // Yoksay
    } finally {
      setIslemSuruyor(false);
    }
  };

  return (
    <>
      <div className="mb-3 flex items-center justify-between gap-3 rounded-2xl border border-[#EAE5DC] bg-white px-3.5 py-2.5 shadow-xs dark:border-white/10 dark:bg-[#16221C]">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
              acikMi
                ? 'bg-orange-50 text-[#EA580C] dark:bg-orange-500/15 dark:text-orange-400'
                : 'bg-stone-100 text-slate-500 dark:bg-white/10 dark:text-stone-300'
            }`}
          >
            {izin === 'denied' ? <BellOff size={15} /> : <Bell size={15} />}
          </span>
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#1B4332] dark:text-[#FAF8F5]">
              {acikMi ? 'Bildirimler Açık' : 'Bildirimler Kapalı'}
            </p>
            {izin === 'denied' && (
              <button
                type="button"
                onClick={() => setRehberAcik(true)}
                className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#EA580C] underline-offset-2 hover:underline"
              >
                <HelpCircle size={11} /> Nasıl açılır?
              </button>
            )}
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={acikMi}
          aria-label={acikMi ? 'Bildirimleri kapat' : 'Bildirimleri aç'}
          disabled={islemSuruyor}
          onClick={anahtariDegistir}
          className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 focus:outline-none disabled:opacity-60 ${
            acikMi ? 'bg-[#EA580C]' : 'bg-stone-300 dark:bg-white/20'
          }`}
        >
          <span
            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform duration-200 dark:bg-white ${
              acikMi ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      </div>

      {rehberAcik &&
        typeof Notification !== 'undefined' &&
        Notification.permission === 'denied' &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            style={swipe.backdropStyle}
            className="fixed inset-0 z-[9998] flex items-end justify-center bg-black/55 p-4 backdrop-blur-sm sm:items-center"
            onClick={swipe.dismiss}
          >
            <div
              {...swipe.sheetProps}
              role="dialog"
              aria-modal="true"
              aria-labelledby="bildirim-rehber-baslik"
              className="w-full max-w-md rounded-3xl border border-[#EAE5DC] bg-[#FAF8F5] p-5 text-[#1B4332] shadow-2xl dark:border-white/10 dark:bg-[#16221C] dark:text-[#FAF8F5]"
              onClick={(e) => e.stopPropagation()}
            >
              <DragHandle onClick={swipe.handleClick} className="sm:hidden" />

              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 id="bildirim-rehber-baslik" className="text-base font-semibold">
                    Bildirimler Nasıl Açılır?
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-stone-300">
                    Telefonunuzun türüne göre aşağıdaki adımı uygulayın:
                  </p>
                </div>
                <button
                  type="button"
                  onClick={swipe.dismiss}
                  aria-label="Kapat"
                  className="shrink-0 rounded-full bg-white p-1.5 text-slate-500 shadow-sm transition active:scale-95 dark:bg-white/10 dark:text-stone-300"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="mt-4 space-y-3 text-sm leading-relaxed">
                <div className="rounded-2xl border border-[#EAE5DC] bg-white p-3.5 dark:border-white/10 dark:bg-white/5">
                  <p className="text-xs font-extrabold uppercase tracking-wide text-[#1B4332] dark:text-emerald-300">
                    Android telefonlarda
                  </p>
                  <p className="mt-1 text-slate-700 dark:text-stone-200">
                    Uygulama simgesine parmağınızla basılı tutun → <strong>Uygulama bilgileri</strong> →{' '}
                    <strong>Bildirimler</strong> → <strong>İzin ver</strong>.
                  </p>
                </div>

                <div className="rounded-2xl border border-[#EAE5DC] bg-white p-3.5 dark:border-white/10 dark:bg-white/5">
                  <p className="text-xs font-extrabold uppercase tracking-wide text-[#1B4332] dark:text-emerald-300">
                    iPhone&apos;larda
                  </p>
                  <p className="mt-1 text-slate-700 dark:text-stone-200">
                    Telefonun <strong>Ayarlar</strong> menüsüne girin → <strong>Bulgurlu Mahallesi</strong> →{' '}
                    <strong>Bildirimler</strong> → <strong>İzin ver</strong>.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={swipe.dismiss}
                className="mt-4 flex h-12 w-full items-center justify-center rounded-full bg-[#1B4332] text-sm font-bold text-white shadow-sm transition active:scale-[0.98]"
              >
                Anladım
              </button>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
