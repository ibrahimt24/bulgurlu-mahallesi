"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { CheckCircle2, Loader2, Send, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { telefonMaskele } from "@/lib/formYardimci";
import { useSwipeToDismiss } from "@/lib/useSwipeToDismiss";
import DragHandle from "@/components/DragHandle";
import CalismaSaatleriSecici from "@/components/common/CalismaSaatleriSecici";
import type { MahalleId } from "@/lib/mahalleler";
import type { EsnafKategoriKayit } from "@/components/admin/esnaf-sistemi/tipler";

const GIRDI_SINIF =
  "w-full rounded-xl border border-[#EAE5DC] bg-white px-3 py-2 text-sm text-[#1B4332] outline-none transition focus:border-[#EA580C] dark:border-white/10 dark:bg-[#111C17] dark:text-[#FAF8F5]";

export default function EsnafTalepModal({
  acik,
  aktifMahalle,
  kategoriler,
  onKapat,
}: {
  acik: boolean;
  aktifMahalle: MahalleId;
  kategoriler: EsnafKategoriKayit[];
  onKapat: () => void;
}) {
  const swipe = useSwipeToDismiss(onKapat, acik);
  const [sekme, setSekme] = useState<"ekleme" | "guncelleme">("ekleme");
  const [gonderiliyor, setGonderiliyor] = useState(false);
  const [hata, setHata] = useState("");
  const [basari, setBasari] = useState(false);

  // Sekme 1 — Yeni İşletme Ekle
  const [isletmeTipi, setIsletmeTipi] = useState<"isletme" | "bireysel">("isletme");
  const [isletmeAdi, setIsletmeAdi] = useState("");
  const [kategoriId, setKategoriId] = useState("");
  const [digerKategoriAdi, setDigerKategoriAdi] = useState("");
  const [telefon, setTelefon] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [instagram, setInstagram] = useState("");
  const [adres, setAdres] = useState("");
  const [calismaSaatleri, setCalismaSaatleri] = useState("");
  const [aciklama, setAciklama] = useState("");

  // Sekme 2 — Bilgi Güncelleme
  const [guncelAd, setGuncelAd] = useState("");
  const [iletisim, setIletisim] = useState("");
  const [notMetni, setNotMetni] = useState("");

  useEffect(() => {
    if (!acik) {
      setBasari(false);
      setHata("");
    }
  }, [acik]);

  useEffect(() => {
    if (!basari || !acik) return;
    const t = window.setTimeout(() => {
      swipe.dismiss();
    }, 2500);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [basari, acik]);

  if (!acik || typeof document === "undefined") return null;

  const formuTemizle = () => {
    setIsletmeTipi("isletme");
    setIsletmeAdi("");
    setKategoriId("");
    setDigerKategoriAdi("");
    setTelefon("");
    setWhatsapp("");
    setInstagram("");
    setAdres("");
    setCalismaSaatleri("");
    setAciklama("");
    setGuncelAd("");
    setIletisim("");
    setNotMetni("");
  };

  const gonder = async (e: React.FormEvent) => {
    e.preventDefault();
    setHata("");
    setBasari(false);

    if (sekme === "ekleme") {
      if (!isletmeAdi.trim()) {
        setHata("Lütfen işletme veya hizmet adını girin.");
        return;
      }
      const digerMi = kategoriId === "__diger__";
      const seciliKat = digerMi ? undefined : kategoriler.find((k) => k.id === kategoriId);
      setGonderiliyor(true);
      try {
        const { error } = await createClient().from("esnaf_talepleri").insert({
          tur: "ekleme",
          mahalle: aktifMahalle,
          isletme_tipi: isletmeTipi,
          isletme_adi: isletmeAdi.trim(),
          kategori_id: digerMi ? null : (seciliKat?.id ?? null),
          kategori_adi: digerMi
            ? (digerKategoriAdi.trim() || "Diğer")
            : (seciliKat?.ad ?? null),
          telefon: telefon.trim() || null,
          whatsapp: whatsapp.trim() || null,
          instagram: instagram.trim() || null,
          adres: adres.trim() || null,
          calisma_saatleri: calismaSaatleri.trim() || null,
          aciklama: aciklama.trim() || null,
          durum: "bekliyor",
        });
        if (error) {
          setHata("Talep gönderilemedi. Lütfen tekrar deneyin.");
          return;
        }
        formuTemizle();
        setBasari(true);
      } catch {
        setHata("Bağlantı hatası oluştu. Lütfen tekrar deneyin.");
      } finally {
        setGonderiliyor(false);
      }
      return;
    }

    if (!guncelAd.trim() || !iletisim.trim() || !notMetni.trim()) {
      setHata("Lütfen tüm zorunlu alanları doldurun.");
      return;
    }

    setGonderiliyor(true);
    try {
      const { error } = await createClient().from("esnaf_talepleri").insert({
        tur: "guncelleme",
        mahalle: aktifMahalle,
        isletme_adi: guncelAd.trim(),
        iletisim: iletisim.trim(),
        aciklama: notMetni.trim(),
        durum: "bekliyor",
      });
      if (error) {
        setHata("Talep gönderilemedi. Lütfen tekrar deneyin.");
        return;
      }
      formuTemizle();
      setBasari(true);
    } catch {
      setHata("Bağlantı hatası oluştu. Lütfen tekrar deneyin.");
    } finally {
      setGonderiliyor(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[3400] flex items-end justify-center sm:items-center sm:p-3">
      <div
        aria-hidden="true"
        style={swipe.backdropStyle}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm"
        onClick={swipe.dismiss}
      />
      <div
        {...swipe.sheetProps}
        role="dialog"
        aria-modal="true"
        aria-label="İşletme ve Hizmet Talebi"
        className="relative z-10 flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-[#EAE5DC] bg-[#FAF8F5] shadow-2xl sm:rounded-3xl dark:border-white/10 dark:bg-[#16221C]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 px-5 pt-3 sm:pt-4">
          <DragHandle onClick={swipe.handleClick} className="sm:hidden" />
          <div className="flex items-start justify-between gap-2 pb-3">
            <div>
              <h3 className="text-base font-bold text-[#1B4332] dark:text-[#FAF8F5]">
                Talep Gönder
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-stone-400">
                Yeni işletme ekleme veya bilgi güncelleme talebinizi iletin.
              </p>
            </div>
            <button
              type="button"
              onClick={swipe.dismiss}
              aria-label="Kapat"
              className="shrink-0 rounded-full bg-white p-2 text-[#1B4332] shadow-sm backdrop-blur-sm transition hover:bg-stone-100 dark:border dark:border-white/15 dark:bg-black/55 dark:text-white dark:hover:bg-black/75"
            >
              <X size={16} />
            </button>
          </div>

          {!basari && (
          <div className="grid grid-cols-2 gap-1.5 pb-3">
            <button
              type="button"
              onClick={() => {
                setSekme("ekleme");
                setHata("");
                setBasari(false);
              }}
              className={`rounded-full px-3 py-2 text-xs font-semibold transition ${
                sekme === "ekleme"
                  ? "bg-[#1B4332] text-white shadow-sm"
                  : "border border-[#EAE5DC] bg-white text-[#1B4332] dark:border-white/10 dark:bg-white/5 dark:text-stone-200"
              }`}
            >
              Yeni İşletme Ekle
            </button>
            <button
              type="button"
              onClick={() => {
                setSekme("guncelleme");
                setHata("");
                setBasari(false);
              }}
              className={`rounded-full px-3 py-2 text-xs font-semibold transition ${
                sekme === "guncelleme"
                  ? "bg-[#1B4332] text-white shadow-sm"
                  : "border border-[#EAE5DC] bg-white text-[#1B4332] dark:border-white/10 dark:bg-white/5 dark:text-stone-200"
              }`}
            >
              Bilgi Güncelleme
            </button>
          </div>
          )}
        </div>

        {basari ? (
          <div className="flex flex-col items-center justify-center px-6 pb-8 pt-6 text-center">
            <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-full border-2 border-emerald-200 bg-emerald-50 text-emerald-600 shadow-sm dark:border-emerald-700/60 dark:bg-emerald-950/60 dark:text-emerald-300">
              <CheckCircle2 size={36} />
            </span>
            <h4 className="text-lg font-extrabold text-[#1B4332] dark:text-[#FAF8F5]">
              Talebiniz Alındı
            </h4>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-stone-300">
              İncelendikten sonra eklenecektir.
            </p>
            <button
              type="button"
              onClick={swipe.dismiss}
              className="mt-6 inline-flex min-w-[140px] items-center justify-center rounded-full bg-[#1B4332] px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#143326] active:scale-95"
            >
              Kapat
            </button>
          </div>
        ) : (
        <form
          onSubmit={gonder}
          className="min-h-0 flex-1 space-y-2.5 overflow-y-auto px-5 pb-[calc(20px+env(safe-area-inset-bottom))] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >

          {sekme === "ekleme" ? (
            <>
              <div className="grid grid-cols-2 gap-2">
                {([
                  ["isletme", "İşletme / Dükkân"],
                  ["bireysel", "Bireysel Hizmet"],
                ] as const).map(([deger, etiket]) => (
                  <button
                    key={deger}
                    type="button"
                    onClick={() => setIsletmeTipi(deger)}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      isletmeTipi === deger
                        ? "border-[#EA580C] bg-orange-50 text-[#1B4332] ring-1 ring-[#EA580C]/30 dark:bg-orange-950/40 dark:text-[#FAF8F5]"
                        : "border-[#EAE5DC] bg-white text-slate-600 dark:border-white/10 dark:bg-[#111C17] dark:text-stone-300"
                    }`}
                  >
                    {etiket}
                  </button>
                ))}
              </div>

              <input
                className={GIRDI_SINIF}
                placeholder="İşletme / Hizmet Adı *"
                required
                value={isletmeAdi}
                onChange={(e) => setIsletmeAdi(e.target.value)}
              />

              <div className="space-y-1.5">
                <p className="text-[11px] text-slate-500 dark:text-stone-400">
                  Aradığınız kategori listede yoksa &apos;Diğer&apos; seçeneğini seçebilirsiniz.
                </p>
                <select
                  className={GIRDI_SINIF}
                  value={kategoriId}
                  onChange={(e) => {
                    const val = e.target.value;
                    setKategoriId(val);
                    if (val !== "__diger__") setDigerKategoriAdi("");
                  }}
                  aria-label="Kategori seçin"
                >
                  <option value="">Kategori seçiniz (opsiyonel)</option>
                  {kategoriler.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.ad}
                    </option>
                  ))}
                  <option value="__diger__">Diğer</option>
                </select>
                {kategoriId === "__diger__" && (
                  <input
                    className={GIRDI_SINIF}
                    placeholder="Kategori adını yazın (opsiyonel)"
                    value={digerKategoriAdi}
                    onChange={(e) => setDigerKategoriAdi(e.target.value)}
                  />
                )}
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={14}
                  className={GIRDI_SINIF}
                  placeholder="Telefon (05XX XXX XX XX)"
                  value={telefon}
                  onChange={(e) => setTelefon(telefonMaskele(e.target.value))}
                />
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={14}
                  className={GIRDI_SINIF}
                  placeholder="WhatsApp (05XX XXX XX XX)"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(telefonMaskele(e.target.value))}
                />
              </div>

              <input
                className={GIRDI_SINIF}
                placeholder="Instagram (@kullaniciadi veya link, opsiyonel)"
                value={instagram}
                onChange={(e) => setInstagram(e.target.value)}
              />

              <div>
                <input
                  className={GIRDI_SINIF}
                  placeholder="Adres"
                  maxLength={200}
                  value={adres}
                  onChange={(e) => setAdres(e.target.value)}
                />
                <p className="mt-0.5 text-right text-[10.5px] tabular-nums text-slate-400 dark:text-stone-400">
                  {adres.length} / 200
                </p>
              </div>

              <div>
                <p className="mb-1 text-[11px] font-semibold text-slate-600 dark:text-stone-300">
                  Çalışma Saatleri
                </p>
                <CalismaSaatleriSecici
                  value={calismaSaatleri}
                  onChange={setCalismaSaatleri}
                />
              </div>

              <div>
                <textarea
                  rows={2}
                  maxLength={300}
                  className={GIRDI_SINIF}
                  placeholder="Kısa açıklama"
                  value={aciklama}
                  onChange={(e) => setAciklama(e.target.value)}
                />
                <p className="mt-0.5 text-right text-[10.5px] tabular-nums text-slate-400 dark:text-stone-400">
                  {aciklama.length} / 300
                </p>
              </div>
            </>
          ) : (
            <>
              <input
                className={GIRDI_SINIF}
                placeholder="İşletme / Hizmet Adı *"
                required
                value={guncelAd}
                onChange={(e) => setGuncelAd(e.target.value)}
              />
              <input
                className={GIRDI_SINIF}
                placeholder="İletişim Bilgisi (Telefon veya Instagram) *"
                required
                value={iletisim}
                onChange={(e) => setIletisim(e.target.value)}
              />
              <div>
                <textarea
                  rows={4}
                  maxLength={300}
                  className={GIRDI_SINIF}
                  placeholder="Değişmesini istediğiniz bilgi *"
                  required
                  value={notMetni}
                  onChange={(e) => setNotMetni(e.target.value)}
                />
                <p className="mt-0.5 text-right text-[10.5px] tabular-nums text-slate-400 dark:text-stone-400">
                  {notMetni.length} / 300
                </p>
              </div>
            </>
          )}

          {hata && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 dark:border-red-800/60 dark:bg-red-950/40 dark:text-red-300">
              {hata}
            </p>
          )}

          <button
            type="submit"
            disabled={gonderiliyor}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#EA580C] py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#DC4C06] active:scale-[0.99] disabled:opacity-60"
          >
            {gonderiliyor ? <Loader2 size={16} className="animate-spin" /> : <Send size={15} />}
            {gonderiliyor ? "Gönderiliyor…" : "Talebi Gönder"}
          </button>
        </form>
        )}
      </div>
    </div>,
    document.body
  );
}
