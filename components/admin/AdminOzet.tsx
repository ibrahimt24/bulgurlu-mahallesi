"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronRight, PlusCircle, Store, Pill, Map, Megaphone, Package, PawPrint, CheckCircle2, Sparkles, Edit3, X, ExternalLink, type LucideIcon } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { IHBAR_TURU_BILGI, KATEGORI_ETIKET, type Duyuru, type Ihbar } from "@/lib/types";
import IhbarDuzenleModal from "./IhbarDuzenleModal";

/** Kompakt ihbar kartı: solda foto önizleme, sağda yeşil ONAYLA / kırmızı REDDET ve çözüldü butonu. */
export function IhbarKarti({
  i, onDurum, onSil, onCozuldu, onDuzenle, yedekGorselUrl,
}: {
  i: Ihbar;
  onDurum: (id: string, d: Ihbar["durum"]) => void;
  onSil?: (id: string) => void;
  onCozuldu?: (id: string, cozuldu: boolean) => void;
  onDuzenle?: (i: Ihbar) => void;
  yedekGorselUrl?: string | null;
}) {
  const rozet =
    i.durum === "onaylandi" ? "bg-green-100 text-green-700" : i.durum === "reddedildi" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700";
  const tur = i.tur ?? "genel";
  const turBilgi = IHBAR_TURU_BILGI[tur] ?? IHBAR_TURU_BILGI.genel;
  const cozuldu = Boolean(i.cozuldu);
  const [selectedImageUrl, setSelectedImageUrl] = useState<string | null>(null);
  const [gorselHata, setGorselHata] = useState(false);
  const gorselUrl = i.gorsel_url || yedekGorselUrl || null;

  useEffect(() => {
    setGorselHata(false);
  }, [gorselUrl]);

  const esyaMi = tur === "kayip_esya" || tur === "bulunan_esya";
  const hayvanMi = tur === "kayip_hayvan" || tur === "bulunan_hayvan";
  const kayipMi = tur === "kayip_hayvan" || tur === "kayip_esya";
  const bulunanMi = tur === "bulunan_hayvan" || tur === "bulunan_esya";
  const YedekIkon = esyaMi ? Package : hayvanMi ? PawPrint : Megaphone;
  const yedekStil = kayipMi
    ? "border border-red-200 bg-red-50 text-acil"
    : bulunanMi
      ? "border border-sky-200 bg-sky-50 text-sky-700"
      : "border border-stone-200 bg-stone-100 text-slate-600";

  useEffect(() => {
    if (!selectedImageUrl) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedImageUrl(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedImageUrl]);

  return (
    <>
    <div className={`flex gap-3 rounded-2xl border border-slate-200/80 p-3 shadow-sm ${cozuldu ? "bg-slate-50 opacity-80" : "bg-white"}`}>
      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-gumus">
        {gorselUrl && !gorselHata ? (
          <button
            type="button"
            onClick={() => setSelectedImageUrl(gorselUrl)}
            aria-label="Fotoğrafı büyüt"
            className="group block h-full w-full cursor-pointer overflow-hidden rounded-xl focus:outline-none"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={gorselUrl}
              alt=""
              onError={() => setGorselHata(true)}
              className="h-full w-full object-cover transition duration-150 group-hover:scale-[1.03] group-hover:opacity-90"
            />
          </button>
        ) : (
          <div className={`flex h-full w-full items-center justify-center rounded-xl ${yedekStil}`}>
            <YedekIkon size={22} />
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1">
              <span className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${turBilgi.rozet}`}>
                {turBilgi.etiket}
              </span>
              {cozuldu && (
                <span className="inline-flex items-center gap-0.5 rounded-full border border-green-300 bg-green-100 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-green-800">
                  <CheckCircle2 size={10} /> {bulunanMi ? "SAHİBİ BULUNMUŞTUR" : kayipMi ? "BULUNDU" : "ÇÖZÜLDÜ"}
                </span>
              )}
            </div>
            <p className="mt-0.5 min-w-0 w-full break-words [overflow-wrap:anywhere] text-sm font-bold text-lacivert">{i.sokak_adi}</p>
          </div>
          <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${rozet}`}>{i.durum}</span>
        </div>
        <p className="mt-0.5 min-w-0 w-full whitespace-pre-line break-words [overflow-wrap:anywhere] text-xs text-slate-600">{i.aciklama}</p>
        <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-slate-500">
          <span>Gönderen:</span>
          {i.gonderen_ad && <span className="min-w-0 break-words [overflow-wrap:anywhere]">{i.gonderen_ad}</span>}
          {i.gonderen_iletisim && <span className="shrink-0 whitespace-nowrap font-medium text-slate-700">{i.gonderen_iletisim}</span>}
          {!i.gonderen_ad && !i.gonderen_iletisim && <span>Anonim</span>}
          {i.telefon_paylas && <span className="shrink-0 whitespace-nowrap">(İlanda açık)</span>}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {i.durum !== "onaylandi" && (
            <button onClick={() => onDurum(i.id, "onaylandi")} className="rounded-md bg-green-600 px-3 py-1 text-[11px] font-extrabold tracking-wide text-white active:scale-95">ONAYLA</button>
          )}
          {i.durum !== "reddedildi" && (
            <button onClick={() => onDurum(i.id, "reddedildi")} className="rounded-md bg-acil px-3 py-1 text-[11px] font-extrabold tracking-wide text-white active:scale-95">REDDET</button>
          )}
          {i.durum === "onaylandi" && onCozuldu && (
            cozuldu ? (
              <button
                onClick={() => onCozuldu(i.id, false)}
                className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 active:scale-95"
              >
                Çözüldü Geri Al
              </button>
            ) : (
              <button
                onClick={() => onCozuldu(i.id, true)}
                className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-extrabold tracking-wide text-white active:scale-95"
              >
                <CheckCircle2 size={12} /> Bulundu / Çözüldü İşaretle
              </button>
            )
          )}
          {onDuzenle && (
            <button
              type="button"
              onClick={() => onDuzenle(i)}
              className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-lacivert active:scale-95"
            >
              <Edit3 size={12} /> Düzenle
            </button>
          )}
          {onSil && <button onClick={() => onSil(i.id)} className="ml-auto text-[11px] font-semibold text-slate-400 underline">Sil</button>}
        </div>
      </div>
    </div>

    {selectedImageUrl &&
      typeof document !== "undefined" &&
      createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Fotoğraf önizleme"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
          onClick={() => setSelectedImageUrl(null)}
        >
          <button
            type="button"
            onClick={() => setSelectedImageUrl(null)}
            aria-label="Kapat"
            className="absolute right-4 top-4 rounded-full bg-white/15 p-2 text-white transition hover:bg-white/25"
          >
            <X size={22} />
          </button>
          <div className="flex max-w-full flex-col items-center" onClick={(e) => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={selectedImageUrl}
              alt="İhbar fotoğrafı"
              className="max-h-[90vh] max-w-full rounded-lg object-contain shadow-2xl"
            />
            <a
              href={selectedImageUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-white/25"
            >
              <ExternalLink size={13} /> Yeni sekmede aç
            </a>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}

function Istatistik({ deger, etiket, vurgu }: { deger: number | string; etiket: string; vurgu?: boolean }) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white px-2 py-3 text-center shadow-sm">
      <p className="text-[11px] font-medium text-slate-500">{etiket}</p>
      <p className={`text-2xl font-extrabold ${vurgu ? "text-vurgu" : "text-lacivert"}`}>{deger}</p>
    </div>
  );
}

type Hedef = "duyurular" | "ihbarlar" | "eczaneler" | "esnaf" | "sponsorlar" | "harita" | "hikayeler";

/** Yönetici özet ekranı: 3'lü istatistik, hızlı aksiyonlar, onay bekleyen ihbarlar, aktif duyurular. */
export default function AdminOzet({ git }: { git: (s: Hedef) => void }) {
  const [say, setSay] = useState({ duyuru: 0, ihbar: 0, nokta: 0, esnaf: 0 });
  const [bekleyen, setBekleyen] = useState<Ihbar[]>([]);
  const [aktifler, setAktifler] = useState<Duyuru[]>([]);
  const [anlikAktif, setAnlikAktif] = useState(0);
  const [duzenlenen, setDuzenlenen] = useState<Ihbar | null>(null);
  const [yedekGorseller, setYedekGorseller] = useState<Record<string, string>>({});

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase.channel("bulgurlu-online");

    const guncelle = () => {
      const state = channel.presenceState();
      setAnlikAktif(Object.keys(state).length);
    };

    channel
      .on("presence", { event: "sync" }, guncelle)
      .on("presence", { event: "join" }, guncelle)
      .on("presence", { event: "leave" }, guncelle)
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const yukle = useCallback(async () => {
    const db = createClient();
    const sayim = (t: string, kosul?: [string, string | boolean]) => {
      let q = db.from(t).select("*", { count: "exact", head: true });
      if (kosul) q = q.eq(kosul[0], kosul[1]);
      return q;
    };
    const [d, ih, n, e, bl, ad, gr] = await Promise.all([
      sayim("duyurular", ["aktif_mi", true]),
      sayim("ihbarlar", ["durum", "bekliyor"]),
      sayim("harita_noktalari"),
      sayim("esnaf_rehberi", ["aktif_mi", true]),
      db.from("ihbarlar").select("*").eq("durum", "bekliyor").order("created_at", { ascending: false }),
      db.from("duyurular").select("*").eq("aktif_mi", true).order("created_at", { ascending: false }).limit(5),
      db.from("ihbarlar").select("id, sokak_adi, aciklama, gorsel_url").not("gorsel_url", "is", null).order("created_at", { ascending: false }).limit(60),
    ]);
    const gMap: Record<string, string> = {};
    for (const row of (gr.data ?? []) as Pick<Ihbar, "id" | "sokak_adi" | "aciklama" | "gorsel_url">[]) {
      if (!row.gorsel_url || (row.aciklama?.trim() ?? "").startsWith("[GÖRÜLDÜ / BİLGİ]")) continue;
      const key = row.sokak_adi.trim().toLowerCase();
      if (!gMap[key]) gMap[key] = row.gorsel_url;
    }
    setYedekGorseller(gMap);
    setSay({ duyuru: d.count ?? 0, ihbar: ih.count ?? 0, nokta: n.count ?? 0, esnaf: e.count ?? 0 });
    setBekleyen((bl.data ?? []) as Ihbar[]);
    setAktifler((ad.data ?? []) as Duyuru[]);
  }, []);
  useEffect(() => { yukle(); }, [yukle]);

  const durum = async (id: string, d: Ihbar["durum"]) => {
    await createClient().from("ihbarlar").update({ durum: d }).eq("id", id);
    yukle();
  };

  const aksiyonlar: { ad: string; Ikon: LucideIcon; renk: string; hedef: Hedef }[] = [
    { ad: "Yeni Duyuru Ekle", Ikon: PlusCircle, renk: "text-vurgu", hedef: "duyurular" },
    { ad: "Esnaf / İlan Yönetimi", Ikon: Store, renk: "text-lacivert", hedef: "esnaf" },
    { ad: "Nöbetçi Eczaneler", Ikon: Pill, renk: "text-acil", hedef: "eczaneler" },
    { ad: "Harita Noktaları", Ikon: Map, renk: "text-green-700", hedef: "harita" },
    { ad: "Mahalle Hikayeleri (24 Sa)", Ikon: Sparkles, renk: "text-orange-700", hedef: "hikayeler" },
    { ad: "Sponsor Kartları", Ikon: Megaphone, renk: "text-vurgu", hedef: "sponsorlar" },
  ];

  return (
    <>
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 shadow-xs">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-600" />
          </span>
          Anlık Aktif: {anlikAktif} cihaz
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        <Istatistik deger={say.duyuru} etiket="Aktif Duyuru" />
        <Istatistik deger={say.ihbar} etiket="Bekleyen İhbar" vurgu={say.ihbar > 0} />
        <Istatistik deger={`${say.nokta}/${say.esnaf}`} etiket="Nokta / Esnaf" />
      </div>

      <div className="space-y-2">
        {aksiyonlar.map(({ ad, Ikon, renk, hedef }) => (
          <button key={ad} onClick={() => git(hedef)} className="flex w-full items-center gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 text-left shadow-sm active:scale-[.99]">
            <Ikon size={20} className={renk} />
            <span className="flex-1 text-sm font-semibold text-lacivert">{ad}</span>
            <ChevronRight size={18} className="text-slate-400" />
          </button>
        ))}
      </div>

      <div>
        <h2 className="mb-2 text-[13px] font-extrabold uppercase tracking-wider text-lacivert">Onay Bekleyen İhbarlar ({bekleyen.length})</h2>
        <div className="space-y-2.5">
          {bekleyen.length === 0 && <p className="text-sm text-slate-500">Bekleyen ihbar yok.</p>}
          {bekleyen.map((i) => {
            const gordumMu = (i.aciklama?.trim() ?? "").startsWith("[GÖRÜLDÜ / BİLGİ]");
            const yedekGorselUrl = gordumMu && !i.gorsel_url ? yedekGorseller[i.sokak_adi.trim().toLowerCase()] ?? null : null;
            return <IhbarKarti key={i.id} i={i} onDurum={durum} onDuzenle={setDuzenlenen} yedekGorselUrl={yedekGorselUrl} />;
          })}
        </div>
      </div>

      <IhbarDuzenleModal
        ihbar={duzenlenen}
        onKapat={() => setDuzenlenen(null)}
        onKaydedildi={yukle}
      />

      <div>
        <h2 className="mb-2 text-[13px] font-extrabold uppercase tracking-wider text-lacivert">Aktif Duyurular</h2>
        <div className="space-y-2">
          {aktifler.length === 0 && <p className="text-sm text-slate-500">Aktif duyuru yok.</p>}
          {aktifler.map((d) => (
            <button
              key={d.id}
              onClick={() => git("duyurular")}
              className={`flex w-full items-center gap-2 rounded-2xl border border-slate-200/80 border-l-4 bg-white px-4 py-3 text-left shadow-sm ${d.kategori === "acil_kesinti" ? "border-l-acil" : "border-l-lacivert"}`}
            >
              <div className="min-w-0 flex-1">
                <p className="min-w-0 w-full break-words [overflow-wrap:anywhere] text-sm font-bold text-lacivert">{d.baslik}</p>
                <p className="text-[11px] text-slate-500">{KATEGORI_ETIKET[d.kategori]} · {d.push_gonderildi ? "Bildirim gönderildi" : "Bildirim gönderilmedi"}</p>
              </div>
              <ChevronRight size={18} className="shrink-0 text-slate-400" />
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
