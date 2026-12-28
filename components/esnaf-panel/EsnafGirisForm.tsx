"use client";

import { useMemo, useState } from "react";
import { KeyRound, Loader2, Lock, ShieldAlert, Store } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type {
  EsnafBolge,
  EsnafIsletme,
  EsnafKategoriKayit,
} from "@/components/admin/esnaf-sistemi/tipler";

interface PinGirisYanit {
  ok?: boolean;
  durum?: string;
  mesaj?: string;
  kalan_hak?: number;
  kilit_bitis_zamani?: string;
}

const GIRDI_SINIF =
  "w-full rounded-xl border border-[#EAE5DC] bg-white px-3 py-2.5 text-sm text-[#1B4332] outline-none transition focus:border-[#EA580C] disabled:opacity-50 dark:border-white/10 dark:bg-[#111C17] dark:text-[#FAF8F5]";

export default function EsnafGirisForm({
  bolgeler,
  kategoriler,
  isletmeler,
  onGirisBasarili,
}: {
  bolgeler: EsnafBolge[];
  kategoriler: EsnafKategoriKayit[];
  isletmeler: EsnafIsletme[];
  onGirisBasarili: (bolge: EsnafBolge, isletme: EsnafIsletme, pin: string) => void;
}) {
  const iller = useMemo(
    () => Array.from(new Set(bolgeler.map((b) => b.il))).sort((a, b) => a.localeCompare(b, "tr")),
    [bolgeler]
  );

  const [seciliIl, setSeciliIl] = useState("");
  const [seciliIlce, setSeciliIlce] = useState("");
  const [seciliBolgeId, setSeciliBolgeId] = useState("");
  const [seciliKategoriId, setSeciliKategoriId] = useState("");
  const [seciliIsletmeId, setSeciliIsletmeId] = useState("");
  const [pin, setPin] = useState("");
  const [yukleniyor, setYukleniyor] = useState(false);
  const [hata, setHata] = useState("");
  const [kilitliMi, setKilitliMi] = useState(false);

  const ilceler = useMemo(() => {
    if (!seciliIl) return [];
    return Array.from(new Set(bolgeler.filter((b) => b.il === seciliIl).map((b) => b.ilce))).sort(
      (a, b) => a.localeCompare(b, "tr")
    );
  }, [bolgeler, seciliIl]);

  const mahalleler = useMemo(() => {
    if (!seciliIl || !seciliIlce) return [];
    return bolgeler
      .filter((b) => b.il === seciliIl && b.ilce === seciliIlce)
      .sort((a, b) => a.mahalle.localeCompare(b.mahalle, "tr"));
  }, [bolgeler, seciliIl, seciliIlce]);

  const filtrelenmisIsletmeler = useMemo(() => {
    if (!seciliBolgeId || !seciliKategoriId) return [];
    return isletmeler
      .filter((e) => e.bolge_id === seciliBolgeId && e.kategori_id === seciliKategoriId && e.aktif)
      .sort((a, b) => a.ad.localeCompare(b.ad, "tr"));
  }, [isletmeler, seciliBolgeId, seciliKategoriId]);

  const girisYap = async (e: React.FormEvent) => {
    e.preventDefault();
    setHata("");
    setKilitliMi(false);

    const temizPin = pin.trim();
    const bolge = bolgeler.find((b) => b.id === seciliBolgeId);
    const isletme = isletmeler.find((x) => x.id === seciliIsletmeId);

    if (!bolge || !isletme) {
      setHata("Lütfen bölge, kategori ve işletmenizi seçin.");
      return;
    }
    if (temizPin.length < 6 || temizPin.length > 8) {
      setHata("Lütfen 6–8 haneli PIN kodunuzu girin.");
      return;
    }

    setYukleniyor(true);
    try {
      const { data, error } = await createClient().rpc("esnaf_pin_giris", {
        p_isletme_id: isletme.id,
        p_pin: temizPin,
      });

      if (error) {
        setHata("Giriş doğrulanamadı. Lütfen daha sonra tekrar deneyin.");
        return;
      }

      const sonuc = (data ?? {}) as PinGirisYanit;
      if (!sonuc.ok) {
        if (sonuc.durum === "kilitli" || sonuc.durum === "kilitlendi") {
          setKilitliMi(true);
          const bitisNot = sonuc.kilit_bitis_zamani
            ? ` (Açılış: ${new Date(sonuc.kilit_bitis_zamani).toLocaleTimeString("tr-TR", {
                hour: "2-digit",
                minute: "2-digit",
              })})`
            : "";
          setHata(
            `${sonuc.mesaj ?? "Çok fazla hatalı deneme nedeniyle hesap 15 dakika kilitlendi."}${bitisNot}`
          );
        } else if (typeof sonuc.kalan_hak === "number") {
          setHata(`${sonuc.mesaj ?? "PIN hatalı."} Kalan deneme hakkı: ${sonuc.kalan_hak}`);
        } else {
          setHata(sonuc.mesaj ?? "PIN doğrulanamadı.");
        }
        return;
      }

      onGirisBasarili(bolge, isletme, temizPin);
    } catch {
      setHata("Bağlantı hatası oluştu. Lütfen tekrar deneyin.");
    } finally {
      setYukleniyor(false);
    }
  };

  return (
    <form
      onSubmit={girisYap}
      className="space-y-3 rounded-3xl border border-[#EAE5DC] bg-white p-5 shadow-[0_4px_20px_rgba(27,67,50,0.06)] dark:border-white/10 dark:bg-[#16221C]"
    >
      <div className="mb-1 flex items-center gap-2 text-[#1B4332] dark:text-[#FAF8F5]">
        <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#EA580C]/15 text-[#EA580C]">
          <Store size={18} />
        </span>
        <div>
          <h2 className="text-base font-bold leading-snug">İşletme Girişi</h2>
          <p className="text-[11px] text-slate-500 dark:text-stone-400">
            Bölgenizi, işletmenizi ve PIN kodunuzu girin.
          </p>
        </div>
      </div>

      {/* 1. İl -> İlçe -> Mahalle */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-stone-300">
            1. İl
          </label>
          <select
            className={GIRDI_SINIF}
            value={seciliIl}
            onChange={(e) => {
              setSeciliIl(e.target.value);
              setSeciliIlce("");
              setSeciliBolgeId("");
              setSeciliKategoriId("");
              setSeciliIsletmeId("");
              setHata("");
            }}
            required
          >
            <option value="">Seçiniz</option>
            {iller.map((il) => (
              <option key={il} value={il}>
                {il}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-stone-300">
            İlçe
          </label>
          <select
            className={GIRDI_SINIF}
            value={seciliIlce}
            disabled={!seciliIl}
            onChange={(e) => {
              setSeciliIlce(e.target.value);
              setSeciliBolgeId("");
              setSeciliKategoriId("");
              setSeciliIsletmeId("");
              setHata("");
            }}
            required
          >
            <option value="">Seçiniz</option>
            {ilceler.map((ilce) => (
              <option key={ilce} value={ilce}>
                {ilce}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-stone-300">
            Mahalle
          </label>
          <select
            className={GIRDI_SINIF}
            value={seciliBolgeId}
            disabled={!seciliIlce}
            onChange={(e) => {
              setSeciliBolgeId(e.target.value);
              setSeciliKategoriId("");
              setSeciliIsletmeId("");
              setHata("");
            }}
            required
          >
            <option value="">Seçiniz</option>
            {mahalleler.map((m) => (
              <option key={m.id} value={m.id}>
                {m.mahalle}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 2. Kategori */}
      <div>
        <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-stone-300">
          2. Kategori
        </label>
        <select
          className={GIRDI_SINIF}
          value={seciliKategoriId}
          disabled={!seciliBolgeId}
          onChange={(e) => {
            setSeciliKategoriId(e.target.value);
            setSeciliIsletmeId("");
            setHata("");
          }}
          required
        >
          <option value="">Kategori seçiniz</option>
          {kategoriler.map((k) => (
            <option key={k.id} value={k.id}>
              {k.ad}
            </option>
          ))}
        </select>
      </div>

      {/* 3. İşletme Adı */}
      <div>
        <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-stone-300">
          3. İşletme Adı
        </label>
        <select
          className={GIRDI_SINIF}
          value={seciliIsletmeId}
          disabled={!seciliKategoriId}
          onChange={(e) => {
            setSeciliIsletmeId(e.target.value);
            setHata("");
          }}
          required
        >
          <option value="">
            {seciliKategoriId && filtrelenmisIsletmeler.length === 0
              ? "Bu kategoride aktif işletme bulunamadı"
              : "İşletme seçiniz"}
          </option>
          {filtrelenmisIsletmeler.map((e) => (
            <option key={e.id} value={e.id}>
              {e.ad}
            </option>
          ))}
        </select>
      </div>

      {/* 4. 6-8 Haneli PIN */}
      <div>
        <label className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-slate-600 dark:text-stone-300">
          <KeyRound size={12} className="text-[#EA580C]" />
          4. İşletme PIN (6–8 hane)
        </label>
        <input
          type="password"
          inputMode="numeric"
          autoComplete="off"
          minLength={6}
          maxLength={8}
          disabled={!seciliIsletmeId}
          placeholder="••••••"
          value={pin}
          onChange={(e) => {
            setPin(e.target.value.replace(/\D/g, "").slice(0, 8));
            setHata("");
          }}
          className={`${GIRDI_SINIF} tracking-[0.25em]`}
          required
        />
      </div>

      {hata && (
        <div
          role="alert"
          className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${
            kilitliMi
              ? "border-red-300 bg-red-50 text-red-800 dark:border-red-800/60 dark:bg-red-950/40 dark:text-red-200"
              : "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200"
          }`}
        >
          <ShieldAlert size={15} className="mt-0.5 shrink-0" />
          <span>{hata}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={yukleniyor || !seciliIsletmeId || pin.length < 6}
        className="btn-bevel-solid flex w-full items-center justify-center gap-2 rounded-full bg-[#1B4332] py-2.5 text-sm font-semibold text-white transition hover:bg-[#143326] active:scale-[0.99] disabled:opacity-60"
      >
        {yukleniyor ? <Loader2 size={16} className="animate-spin" /> : <Lock size={15} />}
        {yukleniyor ? "Doğrulanıyor…" : "Giriş Yap"}
      </button>
    </form>
  );
}
