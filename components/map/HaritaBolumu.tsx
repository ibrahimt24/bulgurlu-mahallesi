"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Clock, Eye, MapPin, Navigation, Package, PawPrint, Phone, X } from "lucide-react";
import {
  HARITA_KATEGORI, IHBAR_TURU_BILGI, KAYIP_BULUNAN_TURLERI, yolTarifi,
  type HaritaKategori, type HaritaNoktasi, type OnayliIhbar,
} from "@/lib/types";

const HaritaCanvas = dynamic(() => import("./HaritaCanvas"), {
  ssr: false,
  loading: () => <div className="flex h-80 items-center justify-center rounded-2xl bg-gumus-koyu text-sm text-slate-500">Harita yükleniyor…</div>,
});

type HaritaFiltre = "tumu" | "kayip_bulunan" | HaritaKategori;

export default function HaritaBolumu({
  noktalar,
  ihbarlar = [],
  onIlanaGit,
  odakIlanId = null,
  onOdakTemizle,
  tamEkran = false,
}: {
  noktalar: HaritaNoktasi[];
  ihbarlar?: OnayliIhbar[];
  onIlanaGit?: (i: OnayliIhbar) => void;
  odakIlanId?: string | null;
  onOdakTemizle?: () => void;
  tamEkran?: boolean;
}) {
  const [filtre, setFiltre] = useState<HaritaFiltre>("tumu");
  const [secili, setSecili] = useState<HaritaNoktasi | null>(null);
  const [seciliIhbar, setSeciliIhbar] = useState<OnayliIhbar | null>(null);

  const odakIhbar = odakIlanId
    ? ihbarlar.find((i) => i.id === odakIlanId && i.enlem != null && i.boylam != null) ?? null
    : null;

  useEffect(() => {
    if (!odakIhbar) return;
    setFiltre((prev) => (prev !== "tumu" && prev !== "kayip_bulunan" ? "kayip_bulunan" : prev));
    setSecili(null);
    setSeciliIhbar(odakIhbar);
  }, [odakIhbar]);

  const kayipPinleri = ihbarlar.filter(
    (i) =>
      !i.cozuldu &&
      i.enlem != null &&
      i.boylam != null &&
      (KAYIP_BULUNAN_TURLERI as string[]).includes(i.tur ?? "")
  );

  const gorunenNoktalar =
    filtre === "kayip_bulunan"
      ? []
      : filtre === "tumu"
        ? noktalar
        : noktalar.filter((n) => n.kategori === filtre);

  const tabanIhbarlar =
    filtre === "tumu" || filtre === "kayip_bulunan" ? kayipPinleri : [];

  const gorunenIhbarlar =
    odakIhbar && !tabanIhbarlar.some((i) => i.id === odakIhbar.id)
      ? [odakIhbar, ...tabanIhbarlar]
      : tabanIhbarlar;

  const sekmeler: [HaritaFiltre, string][] = [
    ["tumu", "Tümü"],
    ["kayip_bulunan", "Kayıp & Bulunan"],
    ...(Object.entries(HARITA_KATEGORI) as [HaritaKategori, { etiket: string }][]).map(
      ([k, v]) => [k, v.etiket] as [HaritaFiltre, string]
    ),
  ];

  return (
    <div>
      <div className="mb-3 flex w-full items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {sekmeler.map(([k, ad]) => (
          <button
            key={k}
            onClick={() => setFiltre(k)}
            className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-95 ${
              filtre === k
                ? "border-[#EA580C] bg-[#EA580C] text-white shadow-sm"
                : "border-[#EAE5DC] bg-[#FAF8F5] text-[#1B4332] hover:bg-white dark:border-white/10 dark:bg-[#16221C] dark:text-[#FAF8F5] dark:hover:bg-[#1E2E26]"
            }`}
          >
            {ad}
          </button>
        ))}
      </div>

      <HaritaCanvas
        noktalar={gorunenNoktalar}
        onSec={(n) => {
          setSeciliIhbar(null);
          setSecili(n);
        }}
        ihbarPinleri={gorunenIhbarlar}
        onIhbarSec={(i) => {
          setSecili(null);
          setSeciliIhbar(i);
        }}
        hedefKoordinat={odakIhbar ? [odakIhbar.enlem!, odakIhbar.boylam!] : null}
        onMerkezeDon={onOdakTemizle}
        tamEkran={tamEkran}
      />
      {noktalar.length === 0 && kayipPinleri.length === 0 && (
        <p className="mt-2 text-xs text-slate-500">Henüz haritaya eklenmiş nokta yok.</p>
      )}

      {/* Sabit Mahalle Noktası Detay Modalı */}
      {secili && (() => {
        const k = HARITA_KATEGORI[secili.kategori];
        return (
          <div className="fixed inset-0 z-[2000] flex items-end justify-center bg-black/50 sm:items-center" onClick={() => setSecili(null)}>
            <div
              className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border-t border-[#EAE5DC] bg-[#FAF8F5] shadow-2xl sm:rounded-3xl"
              onClick={(e) => e.stopPropagation()}
            >
              {secili.gorsel_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={secili.gorsel_url} alt={secili.ad} className="h-44 w-full object-cover" />
              )}
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="inline-block rounded-full px-2.5 py-1 text-xs font-semibold text-white" style={{ background: k.renk }}>
                      {k.ikon} {k.etiket}
                    </span>
                    <h3 className="mt-2 text-xl font-bold text-lacivert">{secili.ad}</h3>
                  </div>
                  <button onClick={() => setSecili(null)} aria-label="Kapat" className="rounded-full bg-gumus p-2 text-lacivert"><X size={18} /></button>
                </div>

                <div className="mt-3 space-y-2 text-sm text-slate-700">
                  {secili.calisma_saatleri && <p className="flex gap-2"><Clock size={16} className="mt-0.5 shrink-0 text-vurgu" />{secili.calisma_saatleri}</p>}
                  {secili.adres && <p className="flex gap-2"><MapPin size={16} className="mt-0.5 shrink-0 text-vurgu" />{secili.adres}</p>}
                  {secili.aciklama && <p className="whitespace-pre-line text-slate-600">{secili.aciklama}</p>}
                </div>

                <div className="mt-5 flex gap-2">
                  {secili.telefon && (
                    <a href={`tel:${secili.telefon}`} className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#EA580C] py-3 text-sm font-semibold text-white transition-transform duration-200 active:scale-95">
                      <Phone size={16} /> Ara
                    </a>
                  )}
                  <a href={yolTarifi(secili.enlem, secili.boylam)} target="_blank" rel="noopener noreferrer" className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#1B4332] py-3 text-sm font-semibold text-white transition-transform duration-200 active:scale-95">
                    <Navigation size={16} /> Yol Tarifi Al
                  </a>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Kayıp & Bulunan İlan Pini Önizleme Kartı */}
      {seciliIhbar && (() => {
        const tur = seciliIhbar.tur ?? "genel";
        const bilgi = IHBAR_TURU_BILGI[tur] ?? IHBAR_TURU_BILGI.genel;
        const kayipMi = tur === "kayip_hayvan" || tur === "kayip_esya";
        const esyaMi = tur === "kayip_esya" || tur === "bulunan_esya";
        const KutuIkon = esyaMi ? Package : PawPrint;

        const ihbarKapat = () => {
          setSeciliIhbar(null);
          onOdakTemizle?.();
        };

        return (
          <div className="fixed inset-0 z-[2000] flex items-end justify-center bg-black/50 sm:items-center" onClick={ihbarKapat}>
            <div
              className="w-full max-w-lg rounded-t-3xl border-t border-[#EAE5DC] bg-[#FAF8F5] p-4 pb-6 shadow-2xl sm:rounded-3xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-slate-200 sm:hidden" />
              <div className="flex items-start gap-3">
                {seciliIhbar.gorsel_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={seciliIhbar.gorsel_url}
                    alt={seciliIhbar.sokak_adi}
                    className="h-16 w-16 shrink-0 rounded-xl border border-slate-200 object-cover"
                  />
                ) : (
                  <div
                    className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border ${
                      kayipMi ? "border-red-200 bg-red-50 text-acil" : "border-green-200 bg-green-50 text-green-700"
                    }`}
                  >
                    <KutuIkon size={24} />
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${bilgi.rozet}`}>
                      <KutuIkon size={11} /> {bilgi.kisa}
                    </span>
                    <button
                      type="button"
                      onClick={ihbarKapat}
                      aria-label="Kapat"
                      className="rounded-full bg-gumus p-1.5 text-lacivert"
                    >
                      <X size={16} />
                    </button>
                  </div>
                  <h3 className="mt-1 flex items-center gap-1 truncate text-sm font-bold text-lacivert">
                    <MapPin size={13} className="shrink-0 text-vurgu" /> {seciliIhbar.sokak_adi}
                  </h3>
                  {seciliIhbar.aciklama && (
                    <p className="mt-1 line-clamp-3 whitespace-pre-line text-xs leading-relaxed text-slate-600">
                      {seciliIhbar.aciklama}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {seciliIhbar.paylasilan_iletisim && (
                  <a
                    href={`tel:${seciliIhbar.paylasilan_iletisim}`}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#EA580C] py-2.5 text-xs font-bold text-white transition-transform duration-200 active:scale-95"
                  >
                    <Phone size={14} /> Ara
                  </a>
                )}
                {onIlanaGit && (
                  <button
                    type="button"
                    onClick={() => {
                      const hedef = seciliIhbar;
                      ihbarKapat();
                      onIlanaGit(hedef);
                    }}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#1B4332] py-2.5 text-xs font-bold text-white transition-transform duration-200 active:scale-95"
                  >
                    <Eye size={14} /> İlana Git / Haber Ver
                  </button>
                )}
                <a
                  href={yolTarifi(seciliIhbar.enlem!, seciliIhbar.boylam!)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-full border border-[#EAE5DC] bg-[#FAF8F5] py-2.5 text-xs font-bold text-[#1B4332] transition-transform duration-200 active:scale-95"
                >
                  <Navigation size={14} /> Yol Tarifi
                </a>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
