"use client";

import { useState } from "react";
import {
  Phone, MapPin, Camera, MessageCircle, Landmark, Navigation, Pill, ShoppingBasket,
  Zap, PawPrint, Construction, Megaphone, TriangleAlert, Plus, X, ChevronRight,
  type LucideIcon,
} from "lucide-react";
import {
  ESNAF_ETIKET, IHBAR_TURU_BILGI, KATEGORI_ETIKET, KAYIP_BULUNAN_TURLERI,
  haritaAra, waLink, yolTarifi,
  type Duyuru, type DuyuruKategori, type Esnaf, type EsnafKategori,
  type HaritaNoktasi, type IhbarTuru, type KayipBulunanTuru, type NobetciEczane,
  type OnayliIhbar, type Sponsor,
} from "@/lib/types";
import SponsorKarti from "@/components/SponsorKarti";
import HaritaBolumu from "@/components/map/HaritaBolumu";
import BottomNav, { type PortalSekme } from "@/components/BottomNav";
import IhbarForm from "@/components/IhbarForm";

const KART = "rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-sm";
const PILL = "inline-flex items-center justify-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-semibold active:scale-95";
const FILTRE_SATIR = "-mx-4 mb-3 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

const KAT_STIL: Record<DuyuruKategori, { Ikon: LucideIcon; renk: string; serit: string }> = {
  acil_kesinti: { Ikon: Zap, renk: "text-acil", serit: "border-l-acil" },
  kayip_ilan: { Ikon: PawPrint, renk: "text-acil", serit: "border-l-acil" },
  yol_ulasim: { Ikon: Construction, renk: "text-amber-600", serit: "border-l-amber-500" },
  belediye_muhtarlik: { Ikon: Landmark, renk: "text-lacivert", serit: "border-l-lacivert" },
};

function Baslik({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-2.5 mt-5 text-[12px] font-extrabold uppercase tracking-wider text-lacivert">{children}</h2>;
}

function zamanOnce(iso: string): string {
  const dk = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (dk < 60) return `${dk} dk önce`;
  const sa = Math.round(dk / 60);
  if (sa < 24) return `${sa} sa önce`;
  return `${Math.round(sa / 24)} gün önce`;
}

function kayipBulunanMi(tur?: IhbarTuru): tur is KayipBulunanTuru {
  return !!tur && (KAYIP_BULUNAN_TURLERI as string[]).includes(tur);
}

export default function PortalClient({
  duyurular,
  eczaneler,
  esnaf,
  sponsorlar,
  noktalar,
  ihbarlar,
}: {
  duyurular: Duyuru[];
  eczaneler: NobetciEczane[];
  esnaf: Esnaf[];
  sponsorlar: Sponsor[];
  noktalar: HaritaNoktasi[];
  ihbarlar: OnayliIhbar[];
}) {
  const [sekme, setSekme] = useState<PortalSekme>("ana");
  const [kayipFiltre, setKayipFiltre] = useState<"tumu" | "kayip" | "bulunan">("tumu");
  const [esnafFiltre, setEsnafFiltre] = useState<EsnafKategori | "tumu">("tumu");
  const [duyuruFiltre, setDuyuruFiltre] = useState<DuyuruKategori | "tumu">("tumu");
  const [eczaneIdx, setEczaneIdx] = useState(0);
  const [modalMod, setModalMod] = useState<null | "genel" | "kayip">(null);

  const acil = duyurular.find((d) => d.kategori === "acil_kesinti");
  const aktifEczane = eczaneler[eczaneIdx] ?? eczaneler[0];
  const muhtarlik = noktalar.find((n) => n.kategori === "muhtarlik");
  const pazar =
    noktalar.find((n) => n.kategori === "market_pazar" && /pazar/i.test(n.ad)) ??
    noktalar.find((n) => n.kategori === "market_pazar");

  // Mahalle Akışı: duyurular + tüm onaylı ihbarlar (Kayıp & Bulunan dahil)
  const akis = [
    ...duyurular.map((d) => ({
      key: `d-${d.id}`,
      kaynak: "duyuru" as const,
      duyuruKat: d.kategori,
      ihbarTur: undefined as IhbarTuru | undefined,
      baslik: d.baslik,
      aciklama: d.aciklama,
      gorsel: d.gorsel_url,
      zaman: d.created_at,
      link: d.instagram_url,
      yer: d.etkilenen_sokaklar,
    })),
    ...ihbarlar.map((i) => ({
      key: `i-${i.id}`,
      kaynak: "ihbar" as const,
      duyuruKat: undefined as DuyuruKategori | undefined,
      ihbarTur: (i.tur ?? "genel") as IhbarTuru,
      baslik: i.sokak_adi,
      aciklama: i.aciklama,
      gorsel: i.gorsel_url,
      zaman: i.created_at,
      link: null as string | null,
      yer: null as string | null,
    })),
  ].sort((a, b) => +new Date(b.zaman) - +new Date(a.zaman));

  // Kayıp & Bulunan sekmesi: onaylı kayıp/bulunan ihbarları + kayip_ilan duyuruları
  const kayipListesi = [
    ...ihbarlar
      .filter((i) => kayipBulunanMi(i.tur))
      .map((i) => ({
        key: `kb-${i.id}`,
        tur: i.tur as KayipBulunanTuru,
        konum: i.sokak_adi,
        aciklama: i.aciklama,
        gorsel: i.gorsel_url,
        zaman: i.created_at,
        link: null as string | null,
      })),
    ...duyurular
      .filter((d) => d.kategori === "kayip_ilan")
      .map((d) => ({
        key: `kd-${d.id}`,
        tur: "kayip_hayvan" as KayipBulunanTuru,
        konum: d.etkilenen_sokaklar || d.baslik,
        aciklama: `${d.baslik} — ${d.aciklama}`,
        gorsel: d.gorsel_url,
        zaman: d.created_at,
        link: d.instagram_url,
      })),
  ]
    .sort((a, b) => +new Date(b.zaman) - +new Date(a.zaman))
    .filter((item) => {
      if (kayipFiltre === "kayip") return item.tur === "kayip_hayvan" || item.tur === "kayip_esya";
      if (kayipFiltre === "bulunan") return item.tur === "bulunan_hayvan" || item.tur === "bulunan_esya";
      return true;
    });

  const gorunenEsnaf = esnafFiltre === "tumu" ? esnaf : esnaf.filter((x) => x.kategori === esnafFiltre);
  const gorunenDuyuru = duyuruFiltre === "tumu" ? duyurular : duyurular.filter((x) => x.kategori === duyuruFiltre);

  return (
    <>
      <main className="px-4 pb-28">
        {/* ==================== 1. ANA SAYFA ==================== */}
        {sekme === "ana" && (
          <>
            {acil && (
              <div className="mt-4 flex gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-3.5 shadow-sm animate-nefes">
                <span className="mt-1.5 h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-acil" />
                <div className="min-w-0">
                  <p className="flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider text-acil">
                    <TriangleAlert size={13} /> Acil Duyuru{acil.kurum_adi ? ` · ${acil.kurum_adi}` : ""}
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-lacivert">{acil.baslik}</p>
                  <p className="mt-0.5 line-clamp-2 text-xs text-slate-700">{acil.aciklama}</p>
                  {acil.etkilenen_sokaklar && (
                    <p className="mt-1 text-[11px] font-medium text-slate-600">{acil.etkilenen_sokaklar}</p>
                  )}
                </div>
              </div>
            )}

            {/* BUGÜN BULGURLU — 2 Eşit Sütun (grid-cols-2) */}
            <Baslik>Bugün Bulgurlu</Baslik>
            <div className="grid grid-cols-2 gap-2.5">
              {/* Sol Kart: NÖBETÇİ ECZANE */}
              <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm">
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <p className="flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wide text-acil">
                      <Pill size={12} /> Nöbetçi Eczane
                    </p>
                    {eczaneler.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setEczaneIdx((i) => (i + 1) % eczaneler.length)}
                        className="inline-flex items-center rounded-full bg-gumus px-1.5 py-0.5 text-[10px] font-bold text-lacivert"
                        title="Sonraki nöbetçi eczane"
                      >
                        {eczaneIdx + 1}/{eczaneler.length}
                        <ChevronRight size={10} />
                      </button>
                    )}
                  </div>
                  {aktifEczane ? (
                    <>
                      <p className="mt-1.5 line-clamp-1 text-[13px] font-bold text-lacivert">{aktifEczane.eczane_adi}</p>
                      <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-slate-600">{aktifEczane.adres}</p>
                    </>
                  ) : (
                    <p className="mt-2 text-[11px] text-slate-500">Bugün için kayıt yok.</p>
                  )}
                </div>
                {aktifEczane && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    <a href={`tel:${aktifEczane.telefon}`} className="inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-vurgu px-2 py-1 text-[11px] font-semibold text-white active:scale-95">
                      <Phone size={11} /> Ara
                    </a>
                    <a
                      href={aktifEczane.harita_url || haritaAra(`${aktifEczane.eczane_adi} ${aktifEczane.adres}`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-gumus px-2 py-1 text-[11px] font-semibold text-lacivert active:scale-95"
                    >
                      <Navigation size={11} /> Yol Tarifi
                    </a>
                  </div>
                )}
              </div>

              {/* Sağ Kart: SEMT PAZARI / MUHTARLIK */}
              <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm">
                <div>
                  <p className="flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wide text-vurgu">
                    <ShoppingBasket size={12} /> Pazar / Muhtarlık
                  </p>
                  <div className="mt-1.5 space-y-1.5">
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-400">Semt Pazarı</p>
                      {pazar ? (
                        <>
                          <p className="line-clamp-1 text-[12px] font-bold text-lacivert">{pazar.ad}</p>
                          {pazar.calisma_saatleri && <p className="line-clamp-1 text-[10px] text-slate-500">{pazar.calisma_saatleri}</p>}
                        </>
                      ) : (
                        <p className="text-[11px] text-slate-500">Haritadan eklenebilir</p>
                      )}
                    </div>
                    <div className="border-t border-slate-100 pt-1">
                      <p className="text-[10px] font-bold uppercase text-slate-400">Muhtarlık</p>
                      {muhtarlik ? (
                        <p className="line-clamp-1 text-[12px] font-bold text-lacivert">{muhtarlik.ad}</p>
                      ) : (
                        <p className="text-[11px] text-slate-500">Haritadan eklenebilir</p>
                      )}
                    </div>
                  </div>
                </div>
                {(muhtarlik || pazar) && (
                  <div className="mt-2 flex gap-1.5">
                    {muhtarlik?.telefon && (
                      <a href={`tel:${muhtarlik.telefon}`} className="inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-lacivert px-2 py-1 text-[11px] font-semibold text-white active:scale-95">
                        <Phone size={11} /> Ara
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => setSekme("harita")}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-gumus px-2 py-1 text-[11px] font-semibold text-lacivert active:scale-95"
                    >
                      <MapPin size={11} /> Harita
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* MAHALLE AKIŞI (duyurular + onaylı ihbarlar) */}
            <Baslik>Mahalle Akışı</Baslik>
            {akis.length === 0 && <p className="text-sm text-slate-500">Şu an aktif duyuru veya bildirim yok.</p>}
            <div className="space-y-3">
              {akis.map((o) => {
                if (o.kaynak === "duyuru" && o.duyuruKat) {
                  const st = KAT_STIL[o.duyuruKat];
                  return (
                    <article key={o.key} className={`flex gap-3 rounded-2xl border border-slate-200/80 border-l-4 bg-white p-3 shadow-sm ${st.serit}`}>
                      {o.gorsel && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={o.gorsel} alt="" loading="lazy" className="h-20 w-20 shrink-0 rounded-xl object-cover" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className={`flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wide ${st.renk}`}>
                            <st.Ikon size={13} /> {KATEGORI_ETIKET[o.duyuruKat]}
                          </span>
                          <span className="shrink-0 rounded-full bg-gumus px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                            {zamanOnce(o.zaman)}
                          </span>
                        </div>
                        <h3 className="mt-0.5 truncate text-sm font-bold text-lacivert">{o.baslik}</h3>
                        <p className="line-clamp-2 text-xs text-slate-600">{o.aciklama}</p>
                        {o.yer && <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-slate-500"><MapPin size={11} />{o.yer}</p>}
                        {o.link && (
                          <a href={o.link} target="_blank" rel="noopener noreferrer" className={`${PILL} mt-1.5 bg-lacivert text-white`}>
                            <Camera size={12} /> Detay
                          </a>
                        )}
                      </div>
                    </article>
                  );
                }

                const tur = o.ihbarTur ?? "genel";
                const bilgi = IHBAR_TURU_BILGI[tur];
                const kb = kayipBulunanMi(tur);
                return (
                  <article key={o.key} className={`flex gap-3 rounded-2xl border border-slate-200/80 border-l-4 bg-white p-3 shadow-sm ${bilgi.serit}`}>
                    {o.gorsel && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={o.gorsel} alt="" loading="lazy" className="h-20 w-20 shrink-0 rounded-xl object-cover" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${bilgi.rozet}`}>
                          {kb ? <PawPrint size={11} /> : <Megaphone size={11} />} {kb ? bilgi.kisa : bilgi.etiket}
                        </span>
                        <span className="shrink-0 rounded-full bg-gumus px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                          {zamanOnce(o.zaman)}
                        </span>
                      </div>
                      <h3 className="mt-1 flex items-center gap-1 truncate text-sm font-bold text-lacivert">
                        <MapPin size={12} className="shrink-0 text-vurgu" /> {o.baslik}
                      </h3>
                      <p className="line-clamp-2 text-xs text-slate-600">{o.aciklama}</p>
                    </div>
                  </article>
                );
              })}
            </div>

            {sponsorlar.length > 0 && (
              <>
                <Baslik>Mahallemizin Firmaları</Baslik>
                <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {sponsorlar.map((s) => <SponsorKarti key={s.id} s={s} />)}
                </div>
              </>
            )}
          </>
        )}

        {/* ==================== 2. HARİTA SEKMESİ ==================== */}
        {sekme === "harita" && (
          <div className="mt-4">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-[13px] font-extrabold uppercase tracking-wider text-lacivert">Mahalle Haritası</h2>
              <span className="text-[11px] font-medium text-slate-500">{noktalar.length} nokta</span>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm">
              <HaritaBolumu noktalar={noktalar} tamEkran />
            </div>
          </div>
        )}

        {/* ==================== 3. KAYIP & BULUNAN SEKMESİ ==================== */}
        {sekme === "kayip" && (
          <div className="mt-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-[13px] font-extrabold uppercase tracking-wider text-lacivert">Kayıp &amp; Bulunan</h2>
              <button
                type="button"
                onClick={() => setModalMod("kayip")}
                className="inline-flex items-center gap-1.5 rounded-full bg-vurgu px-3.5 py-2 text-xs font-bold text-white shadow-sm active:scale-95"
              >
                <Plus size={14} /> Kayıp / Bulunan İlanı Ekle
              </button>
            </div>

            <div className={FILTRE_SATIR}>
              {([
                ["tumu", "Tümü"],
                ["kayip", "Kayıp İlanları"],
                ["bulunan", "Bulunanlar"],
              ] as const).map(([k, ad]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKayipFiltre(k)}
                  className={`whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                    kayipFiltre === k ? "border-lacivert bg-lacivert text-white" : "border-slate-200 bg-white text-lacivert"
                  }`}
                >
                  {ad}
                </button>
              ))}
            </div>

            {kayipListesi.length === 0 ? (
              <div className={`${KART} text-center`}>
                <p className="text-sm font-semibold text-lacivert">Henüz onaylı ilan yok.</p>
                <p className="mt-1 text-xs text-slate-500">Kayıp veya bulduğunuz bir hayvan/eşya varsa yukarıdaki butondan ilan ekleyebilirsiniz.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {kayipListesi.map((item) => {
                  const bilgi = IHBAR_TURU_BILGI[item.tur];
                  return (
                    <article
                      key={item.key}
                      className={`overflow-hidden rounded-2xl border border-slate-200/80 border-l-4 bg-white shadow-sm ${bilgi.serit}`}
                    >
                      {item.gorsel && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={item.gorsel} alt={item.konum} loading="lazy" className="h-44 w-full object-cover" />
                      )}
                      <div className="p-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${bilgi.rozet}`}>
                            <PawPrint size={11} /> {bilgi.kisa}
                          </span>
                          <span className="text-[11px] font-medium text-slate-400">{zamanOnce(item.zaman)}</span>
                        </div>
                        <p className="mt-1.5 flex items-center gap-1 text-sm font-bold text-lacivert">
                          <MapPin size={13} className="shrink-0 text-vurgu" /> {item.konum}
                        </p>
                        <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-slate-700">{item.aciklama}</p>
                        {item.link && (
                          <a href={item.link} target="_blank" rel="noopener noreferrer" className={`${PILL} mt-2.5 bg-lacivert text-white`}>
                            <Camera size={12} /> Instagram’da Gör
                          </a>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ==================== 4. ESNAF REHBERİ SEKMESİ ==================== */}
        {sekme === "esnaf" && (
          <div className="mt-4">
            <h2 className="mb-2.5 text-[13px] font-extrabold uppercase tracking-wider text-lacivert">Esnaf &amp; Acil Hizmet Rehberi</h2>
            <div className={FILTRE_SATIR}>
              <button
                type="button"
                onClick={() => setEsnafFiltre("tumu")}
                className={`whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                  esnafFiltre === "tumu" ? "border-vurgu bg-vurgu text-white" : "border-slate-200 bg-white text-lacivert"
                }`}
              >
                Tümü
              </button>
              {(Object.entries(ESNAF_ETIKET) as [EsnafKategori, string][]).map(([k, ad]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setEsnafFiltre(k)}
                  className={`whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                    esnafFiltre === k ? "border-vurgu bg-vurgu text-white" : "border-slate-200 bg-white text-lacivert"
                  }`}
                >
                  {ad}
                </button>
              ))}
            </div>

            {gorunenEsnaf.length === 0 && <p className="text-sm text-slate-500">Bu kategoride kayıt yok.</p>}
            <div className="space-y-3">
              {gorunenEsnaf.map((x) => {
                const wa = waLink(x.whatsapp_no);
                return (
                  <div key={x.id} className={KART}>
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-bold text-lacivert">{x.isletme_adi}</p>
                      <span className="shrink-0 rounded-full bg-gumus px-2 py-0.5 text-[10px] font-bold uppercase text-slate-500">
                        {ESNAF_ETIKET[x.kategori]}
                      </span>
                    </div>
                    {x.aciklama && <p className="mt-1 text-xs text-slate-600">{x.aciklama}</p>}
                    {x.adres && <p className="mt-1 text-xs text-slate-500">{x.adres}</p>}
                    <div className="mt-3 flex gap-2">
                      <a href={`tel:${x.telefon}`} className={`${PILL} flex-1 bg-vurgu text-white`}><Phone size={13} /> Ara</a>
                      {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className={`${PILL} flex-1 bg-green-600 text-white`}><MessageCircle size={13} /> WhatsApp</a>}
                      {x.adres && <a href={haritaAra(`${x.isletme_adi} ${x.adres}`)} target="_blank" rel="noopener noreferrer" className={`${PILL} flex-1 bg-gumus text-lacivert`}><MapPin size={13} /> Harita</a>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ==================== 5. DUYURULAR SEKMESİ ==================== */}
        {sekme === "duyurular" && (
          <div className="mt-4">
            <h2 className="mb-2.5 text-[13px] font-extrabold uppercase tracking-wider text-lacivert">Mahalle Duyuruları</h2>
            <div className={FILTRE_SATIR}>
              <button
                type="button"
                onClick={() => setDuyuruFiltre("tumu")}
                className={`whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                  duyuruFiltre === "tumu" ? "border-vurgu bg-vurgu text-white" : "border-slate-200 bg-white text-lacivert"
                }`}
              >
                Tümü
              </button>
              {(Object.entries(KATEGORI_ETIKET) as [DuyuruKategori, string][]).map(([k, ad]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setDuyuruFiltre(k)}
                  className={`whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                    duyuruFiltre === k ? "border-vurgu bg-vurgu text-white" : "border-slate-200 bg-white text-lacivert"
                  }`}
                >
                  {ad}
                </button>
              ))}
            </div>

            {gorunenDuyuru.length === 0 && <p className="text-sm text-slate-500">Bu kategoride aktif duyuru yok.</p>}
            <div className="space-y-3">
              {gorunenDuyuru.map((d) => {
                const st = KAT_STIL[d.kategori];
                const acilMi = d.kategori === "acil_kesinti";
                return (
                  <article
                    key={d.id}
                    className={`rounded-2xl border border-slate-200/80 border-l-4 bg-white p-4 shadow-sm ${st.serit} ${acilMi ? "animate-nefes" : ""}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wide ${st.renk}`}>
                        <st.Ikon size={13} /> {KATEGORI_ETIKET[d.kategori]}
                        {d.kurum_adi && <span className="font-semibold text-slate-400">· {d.kurum_adi}</span>}
                      </span>
                      <span className="text-[10px] font-semibold text-slate-400">{zamanOnce(d.created_at)}</span>
                    </div>
                    <h3 className="mt-1 font-bold text-lacivert">{d.baslik}</h3>
                    <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-slate-700">{d.aciklama}</p>
                    {d.etkilenen_sokaklar && (
                      <p className="mt-2 flex gap-1 text-xs text-slate-600"><MapPin size={13} className="mt-0.5 shrink-0 text-vurgu" />{d.etkilenen_sokaklar}</p>
                    )}
                    {d.gorsel_url && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={d.gorsel_url} alt={d.baslik} loading="lazy" className="mt-3 w-full rounded-xl object-cover" />
                    )}
                    {d.instagram_url && (
                      <a href={d.instagram_url} target="_blank" rel="noopener noreferrer" className={`${PILL} mt-2.5 bg-lacivert text-white`}>
                        <Camera size={12} /> Instagram’da Gör
                      </a>
                    )}
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {/* Yüzen Aksiyon Butonu (FAB) — Harita ve Kayıp & Bulunan sekmesinde çakışmayı önlemek için gizli */}
      {sekme !== "harita" && sekme !== "kayip" && (
        <div className="pointer-events-none fixed inset-x-0 bottom-20 z-40 mx-auto flex max-w-lg justify-end px-4">
          <button
            type="button"
            onClick={() => setModalMod("genel")}
            className="pointer-events-auto flex items-center gap-2.5 rounded-full bg-lacivert py-2.5 pl-3 pr-5 text-left text-white shadow-xl shadow-slate-900/30 ring-1 ring-white/10 active:scale-95"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-vurgu"><Plus size={18} /></span>
            <span className="leading-tight">
              <span className="block text-sm font-bold">Mahallende Ne Var?</span>
              <span className="block text-[11px] text-white/70">(Sorun Bildir)</span>
            </span>
          </button>
        </div>
      )}

      {/* Alt Çekmece / Modal (Genel Bildirim veya Kayıp & Bulunan İlanı) */}
      {modalMod && (
        <div className="fixed inset-0 z-[3000] flex items-end justify-center bg-black/50" onClick={() => setModalMod(null)}>
          <div
            className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-gumus p-4 pb-8 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-slate-300" />
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-lacivert">
                  {modalMod === "kayip" ? "Kayıp / Bulunan İlanı Ekle" : "Mahallende Ne Var?"}
                </h2>
                <p className="text-xs text-slate-500">Yönetici onayından sonra otomatik yayınlanır.</p>
              </div>
              <button
                type="button"
                onClick={() => setModalMod(null)}
                aria-label="Kapat"
                className="rounded-full bg-white p-2 text-lacivert shadow-sm"
              >
                <X size={18} />
              </button>
            </div>
            <IhbarForm
              varsayilanTur={modalMod === "kayip" ? "kayip_hayvan" : "genel"}
              sadeceKayipBulunan={modalMod === "kayip"}
            />
          </div>
        </div>
      )}

      {/* 5 Sekmeli Sabit Alt Menü */}
      <BottomNav aktif={sekme} onDegistir={setSekme} />
    </>
  );
}
