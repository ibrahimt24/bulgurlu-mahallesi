'use client';

import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, ImagePlus, Lightbulb, Send, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { gorselSikistir } from '@/lib/gorselSikistir';
import {
  ACIKLAMA_TELEFON_UYARI,
  metindeTelefonVarMi,
} from '@/lib/formYardimci';
import KvkkToplulukEtiket from '@/components/KvkkToplulukEtiket';
import FormOnayModal from '@/components/FormOnayModal';
import KarakterSayaci from '@/components/KarakterSayaci';
import type { GeriBildirimTuru } from '@/lib/types';
import { VARSAYILAN_MAHALLE, type MahalleId } from '@/lib/mahalleler';

function getCihazId(): string {
  if (typeof window === 'undefined') return '';
  let id = localStorage.getItem('cihaz_id');
  if (!id) {
    id =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `cihaz-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem('cihaz_id', id);
  }
  return id;
}

export default function GeriBildirimKart({
  aktifMahalle = VARSAYILAN_MAHALLE,
  varsayilanTur = 'sikayet',
  varsayilanMesaj = '',
  onTamamKapat,
  modalIcinde = false,
}: {
  aktifMahalle?: MahalleId;
  varsayilanTur?: GeriBildirimTuru;
  varsayilanMesaj?: string;
  onTamamKapat?: () => void;
  modalIcinde?: boolean;
} = {}) {
  const [tur, setTur] = useState<GeriBildirimTuru>(varsayilanTur);
  const [mesaj, setMesaj] = useState(varsayilanMesaj);
  const [dosya, setDosya] = useState<File | null>(null);
  const [onizleme, setOnizleme] = useState<string | null>(null);
  const [durum, setDurum] = useState<'bos' | 'gonderiliyor' | 'tamam' | 'hata'>('bos');
  const [bilgi, setBilgi] = useState('');
  const [toplulukKabul, setToplulukKabul] = useState(false);

  useEffect(() => {
    return () => {
      if (onizleme) URL.revokeObjectURL(onizleme);
    };
  }, [onizleme]);

  useEffect(() => {
    if (!modalIcinde || !onTamamKapat || durum !== 'tamam') return;
    const t = setTimeout(() => {
      onTamamKapat();
    }, 1300);
    return () => clearTimeout(t);
  }, [modalIcinde, onTamamKapat, durum]);

  const sikayetMi = tur === 'sikayet';

  const dosyaSec = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const secilen = e.target.files?.[0];
    if (!secilen) return;
    const sikistirilmis = await gorselSikistir(secilen);
    if (onizleme) URL.revokeObjectURL(onizleme);
    setDosya(sikistirilmis);
    setOnizleme(URL.createObjectURL(sikistirilmis));
    e.target.value = '';
  };

  const dosyaKaldir = () => {
    if (onizleme) URL.revokeObjectURL(onizleme);
    setDosya(null);
    setOnizleme(null);
  };

  const gonder = async (e: React.FormEvent) => {
    e.preventDefault();
    const temizMesaj = mesaj.trim();
    if (temizMesaj.length < 3) {
      setDurum('hata');
      setBilgi('Lütfen en az 3 karakter yazın.');
      return;
    }
    if (metindeTelefonVarMi(temizMesaj)) {
      setDurum('hata');
      setBilgi(ACIKLAMA_TELEFON_UYARI);
      return;
    }
    if (!toplulukKabul) {
      setDurum('hata');
      setBilgi('Lütfen gönderim öncesi onay kutusunu işaretleyin.');
      return;
    }

    setDurum('gonderiliyor');
    setBilgi('');

    try {
      const supabase = createClient();
      let gorsel_url: string | null = null;

      if (dosya) {
        const uzanti = dosya.name.split('.').pop() || 'jpg';
        const yol = `geri-bildirimler/${crypto.randomUUID()}.${uzanti}`;
        const { error: uploadErr } = await supabase.storage.from('ihbar-gorselleri').upload(yol, dosya);
        if (uploadErr) {
          setDurum('hata');
          setBilgi('Görsel yüklenemedi, lütfen tekrar deneyin.');
          return;
        }
        gorsel_url = supabase.storage.from('ihbar-gorselleri').getPublicUrl(yol).data.publicUrl;
      }

      const { error } = await supabase.from('geri_bildirimler').insert({
        mahalle_id: aktifMahalle,
        tur,
        mesaj: temizMesaj,
        gorsel_url,
        cihaz_id: getCihazId() || null,
      });

      if (error) {
        setDurum('hata');
        setBilgi('Gönderilemedi: ' + error.message);
        return;
      }

      setDurum('tamam');
      setBilgi(
        modalIcinde
          ? 'Teşekkürler, öneriniz iletildi.'
          : 'Geri bildiriminiz iletildi, teşekkür ederiz!'
      );
      if (!modalIcinde) {
        setMesaj('');
        setToplulukKabul(false);
        dosyaKaldir();
      }
    } catch {
      setDurum('hata');
      setBilgi('Beklenmeyen bir hata oluştu.');
    }
  };

  if (modalIcinde && durum === 'tamam') {
    return (
      <section className="rounded-3xl border border-emerald-200 bg-emerald-50/90 p-6 text-center shadow-[0_4px_20px_rgba(27,67,50,0.06)] dark:border-emerald-700/50 dark:bg-emerald-950/40">
        <div className="mx-auto mb-2.5 flex h-11 w-11 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300">
          <CheckCircle2 size={24} />
        </div>
        <p className="text-sm font-bold text-[#1B4332] dark:text-emerald-100">
          Teşekkürler, öneriniz iletildi.
        </p>
        <p className="mt-1 text-xs text-emerald-800/80 dark:text-emerald-200/80">
          Pencere otomatik olarak kapanıyor…
        </p>
      </section>
    );
  }

  return (
    <section
      className={`relative ${modalIcinde ? 'mt-0' : 'mt-6'} rounded-3xl border p-4 shadow-[0_4px_20px_rgba(27,67,50,0.06)] transition-colors ${
        sikayetMi
          ? 'border-rose-200 bg-rose-50/90 dark:border-rose-500/30 dark:bg-rose-950/30'
          : 'border-sky-200 bg-sky-50/90 dark:border-sky-500/30 dark:bg-sky-950/30'
      }`}
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-[5px] rounded-[19px] border ${
          sikayetMi
            ? 'border-rose-200/70 dark:border-rose-500/25'
            : 'border-sky-200/70 dark:border-sky-500/25'
        }`}
      />
      <div className="mb-3">
        <h3 className="text-sm font-semibold text-[#1B4332] dark:text-[#FAF8F5]">
          Şikayet &amp; Öneri Bildir
        </h3>
        <p className="text-[11px] text-slate-600 dark:text-stone-300">
          Görüşleriniz doğrudan mahalle yönetimine iletilir.
        </p>
      </div>

      <div className="mb-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => {
            setTur('sikayet');
            if (durum !== 'gonderiliyor') {
              setDurum('bos');
              setBilgi('');
            }
          }}
          className={`flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 text-xs font-semibold transition ${
            sikayetMi
              ? 'bg-rose-600 text-white shadow-sm'
              : 'border border-rose-200 bg-white/80 text-rose-700 dark:border-white/10 dark:bg-white/10 dark:text-rose-200'
          }`}
        >
          <AlertCircle size={14} /> Şikayet Bildir
        </button>
        <button
          type="button"
          onClick={() => {
            setTur('oneri');
            if (durum !== 'gonderiliyor') {
              setDurum('bos');
              setBilgi('');
            }
          }}
          className={`flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 text-xs font-semibold transition ${
            !sikayetMi
              ? 'bg-sky-600 text-white shadow-sm'
              : 'border border-sky-200 bg-white/80 text-sky-700 dark:border-white/10 dark:bg-white/10 dark:text-sky-200'
          }`}
        >
          <Lightbulb size={14} /> Öneri Paylaş
        </button>
      </div>

      <form onSubmit={gonder} className="space-y-2.5">
        <div>
          <textarea
            rows={3}
            maxLength={400}
            required
            value={mesaj}
            onChange={(e) => setMesaj(e.target.value)}
            placeholder={
              sikayetMi
                ? 'Karşılaştığınız hatayı veya sorunu kısaca açıklayın...'
                : 'Uygulama için fikrinizi veya önerinizi yazın...'
            }
            className={`w-full rounded-2xl border bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:ring-2 dark:bg-[#16221C] dark:text-[#FAF8F5] dark:placeholder:text-stone-400 ${
              sikayetMi
                ? 'border-rose-200 focus:border-rose-400 focus:ring-rose-300 dark:border-rose-500/30'
                : 'border-sky-200 focus:border-sky-400 focus:ring-sky-300 dark:border-sky-500/30'
            }`}
          />
          <KarakterSayaci uzunluk={mesaj.length} sinir={400} />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border bg-white/90 px-3 py-1.5 text-xs font-semibold transition active:scale-95 dark:bg-white/10 ${
              sikayetMi
                ? 'border-rose-200 text-rose-700 dark:border-rose-500/30 dark:text-rose-200'
                : 'border-sky-200 text-sky-700 dark:border-sky-500/30 dark:text-sky-200'
            }`}
          >
            <ImagePlus size={14} /> Görsel Ekle (Opsiyonel)
            <input type="file" accept="image/*" className="hidden" onChange={dosyaSec} />
          </label>

          {onizleme && (
            <div className="relative inline-block">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={onizleme}
                alt="Seçilen görsel"
                className="h-14 w-14 rounded-xl border border-black/10 object-cover"
              />
              <button
                type="button"
                onClick={dosyaKaldir}
                aria-label="Görseli kaldır"
                className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-slate-900 text-white shadow-sm"
              >
                <X size={12} />
              </button>
            </div>
          )}
        </div>

        {bilgi && durum === 'hata' && (
          <div className="flex items-center gap-1.5 rounded-xl bg-rose-100 px-3 py-2 text-xs font-semibold text-rose-800 dark:bg-rose-500/20 dark:text-rose-200">
            <AlertCircle size={14} />
            <span>{bilgi}</span>
          </div>
        )}

        <label className="flex cursor-pointer items-start gap-2 rounded-xl border border-stone-200/90 bg-white/80 px-3 py-2 text-[11px] leading-snug text-slate-700 dark:border-white/15 dark:bg-[#16221C]/70 dark:text-stone-200">
          <input
            type="checkbox"
            required
            checked={toplulukKabul}
            onChange={(e) => setToplulukKabul(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 accent-[#1B4332]"
          />
          <KvkkToplulukEtiket />
        </label>

        <button
          type="submit"
          disabled={durum === 'gonderiliyor' || mesaj.trim().length < 3 || !toplulukKabul}
          className={`flex h-10 w-full items-center justify-center gap-1.5 rounded-full text-xs font-bold text-white shadow-sm transition active:scale-[0.99] disabled:opacity-50 ${
            sikayetMi ? 'bg-rose-600 hover:bg-rose-700' : 'bg-sky-600 hover:bg-sky-700'
          }`}
        >
          <Send size={14} />
          {durum === 'gonderiliyor' ? 'Gönderiliyor…' : 'Gönder'}
        </button>
      </form>
      <FormOnayModal
        acik={durum === 'tamam'}
        baslik="Görüşünüz İletildi"
        aciklama={bilgi || 'Görüşünüz doğrudan mahalle yönetimine iletildi. Teşekkürler!'}
        onKapat={() => {
          setDurum('bos');
          setBilgi('');
          onTamamKapat?.();
        }}
      />
    </section>
  );
}
