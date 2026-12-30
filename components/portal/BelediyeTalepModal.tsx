"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Copy, ExternalLink, Landmark, X } from "lucide-react";
import { useSwipeToDismiss } from "@/lib/useSwipeToDismiss";
import DragHandle from "@/components/DragHandle";

const BELEDIYE_FORM_URL =
  "https://www.uskudar.bel.tr/tr/main/pages/talep-oneri/576";

const KONULAR = [
  "Yol / Kaldırım / Çukur",
  "Çöp / Temizlik",
  "Aydınlatma",
  "Park / Yeşil Alan",
  "Su / Kanalizasyon",
  "Başıboş / Yaralı Hayvan",
  "Diğer",
] as const;

const HIZLI_ETIKETLER = [
  "Belediye çalışması sonrası açık bırakıldı",
  "Birkaç gündür bekliyor",
  "Yayalar ve araçlar için tehlikeli",
  "Tekrarlayan sorun",
  "Acil müdahale gerekiyor",
] as const;

const GIRDI_SINIF =
  "w-full rounded-xl border border-[#EAE5DC] bg-white px-3 py-2 text-sm text-[#1B4332] outline-none transition focus:border-[#EA580C] dark:border-white/10 dark:bg-[#111C17] dark:text-[#FAF8F5]";

function konumEkiniDuzenle(hamYer: string): string {
  const temiz = hamYer.trim().replace(/[.,;:]+$/g, "").trim();
  if (!temiz) return "";

  const kucuk = temiz.toLocaleLowerCase("tr-TR");
  const sonEkler: [RegExp, string][] = [
    [/önü$/, "önünde"],
    [/civarı$/, "civarında"],
    [/karşısı$/, "karşısında"],
    [/yanı$/, "yanında"],
    [/köşesi$/, "köşesinde"],
    [/içi$/, "içinde"],
    [/arkası$/, "arkasında"],
    [/girişi$/, "girişinde"],
    [/çıkışı$/, "çıkışında"],
    [/üstü$/, "üstünde"],
    [/altı$/, "altında"],
  ];

  for (const [desen, yeniSon] of sonEkler) {
    if (desen.test(kucuk)) {
      return temiz.slice(0, -desen.source.replace(/\$$/, "").length) + yeniSon;
    }
  }

  return temiz;
}

function cumleSonu(metin: string): string {
  const temiz = metin.trim();
  if (!temiz) return "";
  return /[.!?]$/.test(temiz) ? temiz : `${temiz}.`;
}

function talepMetniOlustur({
  mahalleAdi,
  konu,
  yer,
  seciliEtiketler,
  aciklama,
}: {
  mahalleAdi: string;
  konu: string;
  yer: string;
  seciliEtiketler: string[];
  aciklama: string;
}): string {
  const parcalar: string[] = [];
  const konum = konumEkiniDuzenle(yer);
  const konuMetni =
    konu === "Diğer"
      ? "bir sorun bulunmaktadır."
      : `${konu.toLocaleLowerCase("tr-TR")} sorunu bulunmaktadır.`;

  if (konum) {
    parcalar.push(`${mahalleAdi}, ${konum} ${konuMetni}`);
  } else {
    parcalar.push(`${mahalleAdi}'nde ${konuMetni}`);
  }

  for (const etiket of seciliEtiketler) {
    parcalar.push(cumleSonu(etiket));
  }

  const temizAciklama = aciklama.trim().replace(/\s+/g, " ");
  if (temizAciklama) {
    parcalar.push(cumleSonu(temizAciklama));
  }

  parcalar.push("Gerekli inceleme ve çalışmanın yapılmasını rica ederim.");
  return parcalar.join(" ");
}

async function panoyaKopyala(metin: string): Promise<boolean> {
  if (
    typeof navigator !== "undefined" &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === "function"
  ) {
    try {
      await navigator.clipboard.writeText(metin);
      return true;
    } catch {
      // Fallback textarea ile dene
    }
  }

  if (typeof document === "undefined") return false;
  try {
    const textarea = document.createElement("textarea");
    textarea.value = metin;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.left = "-9999px";
    textarea.style.top = "-9999px";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export default function BelediyeTalepModal({
  isOpen,
  onClose,
  aktifMahalle,
}: {
  isOpen: boolean;
  onClose: () => void;
  aktifMahalle: "bulgurlu" | "unalan";
}) {
  const swipe = useSwipeToDismiss(onClose, isOpen);
  const [konu, setKonu] = useState<string>(KONULAR[0]);
  const [yer, setYer] = useState("");
  const [seciliEtiketler, setSeciliEtiketler] = useState<string[]>([]);
  const [aciklama, setAciklama] = useState("");
  const [kopyalandi, setKopyalandi] = useState(false);
  const kopyaTimerRef = useRef<number | null>(null);

  const mahalleAdi =
    aktifMahalle === "unalan" ? "Ünalan Mahallesi" : "Bulgurlu Mahallesi";

  useEffect(() => {
    if (!isOpen) {
      setKopyalandi(false);
      if (kopyaTimerRef.current !== null) {
        window.clearTimeout(kopyaTimerRef.current);
        kopyaTimerRef.current = null;
      }
      return;
    }

    const escDinleyici = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        swipe.dismiss();
      }
    };
    document.addEventListener("keydown", escDinleyici);
    return () => {
      document.removeEventListener("keydown", escDinleyici);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (kopyaTimerRef.current !== null) {
        window.clearTimeout(kopyaTimerRef.current);
      }
    };
  }, []);

  const hazirMetin = useMemo(
    () =>
      talepMetniOlustur({
        mahalleAdi,
        konu,
        yer,
        seciliEtiketler,
        aciklama,
      }),
    [mahalleAdi, konu, yer, seciliEtiketler, aciklama]
  );

  if (!isOpen || typeof document === "undefined") return null;

  const etiketToggle = (etiket: string) => {
    setSeciliEtiketler((prev) =>
      prev.includes(etiket)
        ? prev.filter((item) => item !== etiket)
        : [...prev, etiket]
    );
  };

  const kopyalaTiklandi = async () => {
    const basarili = await panoyaKopyala(hazirMetin);
    if (!basarili) return;
    setKopyalandi(true);
    if (kopyaTimerRef.current !== null) {
      window.clearTimeout(kopyaTimerRef.current);
    }
    kopyaTimerRef.current = window.setTimeout(() => {
      setKopyalandi(false);
      kopyaTimerRef.current = null;
    }, 2000);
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
        aria-label="Üsküdar Belediyesi Talep Metni Hazırlayıcı"
        className="relative z-10 flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-[#EAE5DC] bg-[#FAF8F5] shadow-2xl sm:rounded-3xl dark:border-white/10 dark:bg-[#16221C]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 px-5 pt-3 sm:pt-4">
          <DragHandle onClick={swipe.handleClick} className="sm:hidden" />
          <div className="flex items-start justify-between gap-2 pb-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-bold text-[#1B4332] dark:text-[#FAF8F5]">
                  Belediyeye Bildir
                </h3>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#1B4332] dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-200">
                  <Landmark size={11} className="shrink-0" />
                  {mahalleAdi}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-stone-400">
                Üsküdar Belediyesi için hızlı talep/şikayet metni hazırlayın.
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
        </div>

        <div
          data-sheet-body="true"
          className="min-h-0 flex-1 space-y-3.5 overflow-y-auto px-5 pb-[calc(20px+env(safe-area-inset-bottom))] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {/* Konu / Kategori */}
          <div>
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-500 dark:text-stone-400">
              Konu / Kategori
            </p>
            <div className="flex flex-wrap gap-1.5">
              {KONULAR.map((item) => {
                const secili = konu === item;
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setKonu(item)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition active:scale-95 ${
                      secili
                        ? "border-[#1B4332] bg-[#1B4332] text-white shadow-sm dark:border-emerald-600 dark:bg-emerald-700"
                        : "border-[#EAE5DC] bg-white text-[#1B4332] hover:bg-stone-50 dark:border-white/10 dark:bg-[#111C17] dark:text-stone-200 dark:hover:bg-white/10"
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sokak / Yer */}
          <div>
            <label
              htmlFor="belediye-talep-yer"
              className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-500 dark:text-stone-400"
            >
              Sokak / Yer (Opsiyonel)
            </label>
            <input
              id="belediye-talep-yer"
              type="text"
              maxLength={150}
              className={GIRDI_SINIF}
              placeholder="Ör: Örnek Sokak No: 14 önü"
              value={yer}
              onChange={(e) => setYer(e.target.value)}
            />
          </div>

          {/* Hızlı Etiketler */}
          <div>
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-500 dark:text-stone-400">
              Hızlı Etiketler (Opsiyonel)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {HIZLI_ETIKETLER.map((etiket) => {
                const secili = seciliEtiketler.includes(etiket);
                return (
                  <button
                    key={etiket}
                    type="button"
                    onClick={() => etiketToggle(etiket)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition active:scale-95 ${
                      secili
                        ? "border-[#EA580C] bg-orange-50 text-[#C2410C] ring-1 ring-[#EA580C]/25 dark:border-orange-500/70 dark:bg-orange-950/50 dark:text-orange-200"
                        : "border-[#EAE5DC] bg-white text-slate-600 hover:bg-stone-50 dark:border-white/10 dark:bg-[#111C17] dark:text-stone-300 dark:hover:bg-white/10"
                    }`}
                  >
                    {etiket}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Ek Açıklama */}
          <div>
            <label
              htmlFor="belediye-talep-aciklama"
              className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-500 dark:text-stone-400"
            >
              Ek Açıklama (Opsiyonel)
            </label>
            <textarea
              id="belediye-talep-aciklama"
              rows={3}
              maxLength={300}
              className={`${GIRDI_SINIF} resize-none`}
              placeholder="Ör: 3 gündür bekliyor, akşam karanlıkta görünmüyor."
              value={aciklama}
              onChange={(e) => setAciklama(e.target.value)}
            />
            <div className="mt-1 text-right text-[11px] text-slate-400 dark:text-stone-400">
              {aciklama.length} / 300
            </div>
          </div>

          {/* Canlı Resmi Metin Önizlemesi */}
          <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/70 p-3.5 dark:border-emerald-800/50 dark:bg-emerald-950/35">
            <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.06em] text-[#1B4332] dark:text-emerald-300">
              Hazırlanan Metin
            </p>
            <p className="select-text text-[13px] leading-relaxed text-[#1B4332] dark:text-emerald-50">
              {hazirMetin}
            </p>
          </div>

          {/* Aksiyon Butonları */}
          <div className="space-y-2 pt-0.5">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={kopyalaTiklandi}
                className={`inline-flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold shadow-sm transition active:scale-[0.98] ${
                  kopyalandi
                    ? "bg-emerald-600 text-white hover:bg-emerald-700"
                    : "bg-[#1B4332] text-white hover:bg-[#143326] dark:bg-emerald-700 dark:hover:bg-emerald-600"
                }`}
              >
                {kopyalandi ? (
                  <>
                    <Check size={16} className="shrink-0" />
                    <span>Kopyalandı</span>
                  </>
                ) : (
                  <>
                    <Copy size={16} className="shrink-0" />
                    <span>Metni Kopyala</span>
                  </>
                )}
              </button>
              <a
                href={BELEDIYE_FORM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#EA580C] px-4 py-2.5 text-center text-sm font-bold text-white shadow-sm transition hover:bg-[#C2410C] active:scale-[0.98]"
              >
                <span>Üsküdar Belediyesi Formunu Aç</span>
                <ExternalLink size={15} className="shrink-0" />
              </a>
            </div>
            <p className="text-center text-[11px] leading-relaxed text-slate-500 dark:text-stone-400">
              Metni kopyalayıp açılan belediye formundaki açıklama kutusuna
              yapıştırarak gönderebilirsiniz.
            </p>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
