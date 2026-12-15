import {
  Phone, MapPin, Camera, MessageCircle, Landmark, Navigation, Pill, ShoppingBasket,
  Zap, PawPrint, Construction, Megaphone, TriangleAlert, Cloud, Sun, CloudRain, Snowflake,
  type LucideIcon,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import {
  bugunIstanbul, ESNAF_ETIKET, KATEGORI_ETIKET, haritaAra, waLink, yolTarifi,
  type Duyuru, type DuyuruKategori, type Esnaf, type HaritaNoktasi, type NobetciEczane, type Sponsor,
} from "@/lib/types";
import PushButton from "@/components/PushButton";
import SponsorKarti from "@/components/SponsorKarti";
import HaritaBolumu from "@/components/map/HaritaBolumu";
import BottomNav from "@/components/BottomNav";
import IhbarFab from "@/components/IhbarFab";

export const dynamic = "force-dynamic";

const KART = "rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm";
const PILL = "inline-flex items-center justify-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold active:scale-95";

interface OnayliIhbar { id: string; sokak_adi: string; aciklama: string; gorsel_url: string | null; created_at: string }

const KAT_STIL: Record<DuyuruKategori | "ihbar", { Ikon: LucideIcon; renk: string; serit: string }> = {
  acil_kesinti: { Ikon: Zap, renk: "text-acil", serit: "border-l-acil" },
  kayip_ilan: { Ikon: PawPrint, renk: "text-vurgu", serit: "border-l-vurgu" },
  yol_ulasim: { Ikon: Construction, renk: "text-amber-600", serit: "border-l-amber-500" },
  belediye_muhtarlik: { Ikon: Landmark, renk: "text-lacivert", serit: "border-l-lacivert" },
  ihbar: { Ikon: Megaphone, renk: "text-green-700", serit: "border-l-green-600" },
};

function Baslik({ children, id }: { children: React.ReactNode; id?: string }) {
  return <h2 id={id} className="mb-2.5 mt-6 scroll-mt-16 text-[13px] font-extrabold uppercase tracking-wider text-lacivert">{children}</h2>;
}

function zamanOnce(iso: string): string {
  const dk = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (dk < 60) return `${dk} dk önce`;
  const sa = Math.round(dk / 60);
  if (sa < 24) return `${sa} sa önce`;
  return `${Math.round(sa / 24)} gün önce`;
}

/** Sorguyu çalıştırır; hata (dönen veya fırlatılan) terminale net yazılır, sayfa boş liste ile devam eder. */
async function guvenli<T>(ad: string, sorgu: PromiseLike<{ data: T[] | null; error: { message: string; code?: string; hint?: string | null } | null }>): Promise<T[]> {
  try {
    const { data, error } = await sorgu;
    if (error) {
      // Tablo/görünüm henüz oluşturulmamışsa uyarı seviyesinde yaz (console.error dev ekranında "Issue" üretir).
      const tabloYok = error.code === "PGRST205" || error.code === "42P01";
      (tabloYok ? console.warn : console.error)(`[page] "${ad}" sorgusu hata döndürdü: ${error.message} (code: ${error.code ?? "-"}${error.hint ? `, ipucu: ${error.hint}` : ""})`);
      return [];
    }
    return data ?? [];
  } catch (err) {
    console.error(`[page] "${ad}" sorgusu çalıştırılamadı (ağ/URL/anahtar hatası olabilir):`, err);
    return [];
  }
}

/** Open-Meteo (anahtarsız). Başarısız olursa null; sayfa çökmez. */
async function havaDurumu(): Promise<{ sicaklik: number; kod: number } | null> {
  try {
    const r = await fetch(
      "https://api.open-meteo.com/v1/forecast?latitude=41.0155&longitude=29.0765&current=temperature_2m,weather_code&timezone=Europe%2FIstanbul",
      { next: { revalidate: 1800 }, signal: AbortSignal.timeout(2500) }
    );
    if (!r.ok) return null;
    const j = await r.json();
    return { sicaklik: Math.round(j.current.temperature_2m), kod: j.current.weather_code };
  } catch {
    return null;
  }
}

function HavaIkon({ kod }: { kod: number }) {
  if (kod === 0 || kod === 1) return <Sun size={14} className="text-amber-300" />;
  if ((kod >= 51 && kod <= 67) || (kod >= 80 && kod <= 82) || kod >= 95) return <CloudRain size={14} className="text-sky-300" />;
  if (kod >= 71 && kod <= 77) return <Snowflake size={14} className="text-sky-200" />;
  return <Cloud size={14} className="text-slate-300" />;
}

export default async function Home() {
  let supabase: Awaited<ReturnType<typeof createClient>> | null = null;
  try {
    supabase = await createClient();
  } catch (err) {
    console.error("[page] Supabase istemcisi oluşturulamadı:", err);
  }
  const bugun = bugunIstanbul();
  const simdi = new Date().toISOString();

  const [hava, [duyurular, eczaneler, esnaf, sponsorlar, noktalar, ihbarlar]] = await Promise.all([
    havaDurumu(),
    supabase
      ? Promise.all([
          guvenli<Duyuru>("duyurular", supabase.from("duyurular").select("*")
            .eq("aktif_mi", true)
            .or(`bitis_zamani.is.null,bitis_zamani.gt.${simdi}`)
            .order("created_at", { ascending: false })),
          guvenli<NobetciEczane>("nobetci_eczaneler", supabase.from("nobetci_eczaneler").select("*").eq("nobet_tarihi", bugun).order("mahalle")),
          guvenli<Esnaf>("esnaf_rehberi", supabase.from("esnaf_rehberi").select("*").eq("aktif_mi", true).order("sira_no")),
          guvenli<Sponsor>("sponsor_tanitimlar", supabase.from("sponsor_tanitimlar").select("*")
            .eq("aktif_mi", true).gte("bitis_tarihi", bugun)
            .order("sira_no").limit(5)), // maksimum 5 aktif sponsor
          guvenli<HaritaNoktasi>("harita_noktalari", supabase.from("harita_noktalari").select("*").eq("aktif_mi", true).order("ad")),
          guvenli<OnayliIhbar>("onayli_ihbarlar", supabase.from("onayli_ihbarlar").select("*").order("created_at", { ascending: false }).limit(20)),
        ])
      : Promise.resolve([[], [], [], [], [], []] as [Duyuru[], NobetciEczane[], Esnaf[], Sponsor[], HaritaNoktasi[], OnayliIhbar[]]),
  ]);

  const acil = duyurular.find((d) => d.kategori === "acil_kesinti");
  const muhtarlik = noktalar.find((n) => n.kategori === "muhtarlik");
  const pazar = noktalar.find((n) => n.kategori === "market_pazar" && /pazar/i.test(n.ad)) ?? noktalar.find((n) => n.kategori === "market_pazar");
  const tarih = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short", timeZone: "Europe/Istanbul" }).format(new Date());

  type AkisOgesi = {
    key: string; tur: DuyuruKategori | "ihbar"; baslik: string; aciklama: string;
    gorsel: string | null; zaman: string; link?: string | null; yer?: string | null;
  };
  const akis: AkisOgesi[] = [
    ...duyurular.map((d) => ({
      key: `d-${d.id}`, tur: d.kategori, baslik: d.baslik, aciklama: d.aciklama,
      gorsel: d.gorsel_url, zaman: d.created_at, link: d.instagram_url, yer: d.etkilenen_sokaklar,
    })),
    ...ihbarlar.map((i) => ({
      key: `i-${i.id}`, tur: "ihbar" as const, baslik: i.sokak_adi, aciklama: i.aciklama,
      gorsel: i.gorsel_url, zaman: i.created_at, link: null, yer: null,
    })),
  ].sort((a, b) => +new Date(b.zaman) - +new Date(a.zaman));

  return (
    <div className="mx-auto min-h-screen w-full max-w-lg bg-gumus pb-40">
      {/* Kompakt üst bar */}
      <header id="ana" className="sticky top-0 z-30 flex items-center gap-3 bg-lacivert px-4 py-3 text-white shadow-md">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-lacivert">
          <Landmark size={22} />
        </div>
        <div className="min-w-0 flex-1 leading-tight">
          <h1 className="truncate text-[15px] font-bold">Bulgurlu Mahallesi</h1>
          <p className="text-[11px] text-white/60">Üsküdar, İstanbul</p>
        </div>
        <PushButton />
        <div className="flex flex-col items-end rounded-xl bg-white/10 px-2.5 py-1 text-[11px] leading-tight">
          <span className="flex items-center gap-1 font-semibold">
            {hava ? <><HavaIkon kod={hava.kod} />{hava.sicaklik}°C</> : "—"}
          </span>
          <span className="text-white/60">{tarih}</span>
        </div>
      </header>

      <main className="px-4">
        {/* Acil duyuru */}
        {acil && (
          <div className="mt-4 flex gap-3 rounded-2xl border border-red-200 bg-red-50 p-3.5 shadow-sm animate-nefes">
            <span className="mt-1.5 h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-acil" />
            <div className="min-w-0">
              <p className="flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider text-acil">
                <TriangleAlert size={13} /> Acil Duyuru{acil.kurum_adi ? ` · ${acil.kurum_adi}` : ""}
              </p>
              <p className="mt-0.5 text-sm font-semibold text-lacivert">{acil.baslik}</p>
              <p className="mt-0.5 line-clamp-2 text-xs text-slate-700">{acil.aciklama}</p>
              {acil.etkilenen_sokaklar && <p className="mt-1 text-xs font-medium text-slate-600">{acil.etkilenen_sokaklar}</p>}
            </div>
          </div>
        )}

        {/* BUGÜN BULGURLU */}
        <Baslik>Bugün Bulgurlu</Baslik>
        <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {eczaneler.length === 0 && (
            <div className={`${KART} w-[78%] shrink-0 snap-start`}>
              <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-acil"><Pill size={14} /> Nöbetçi Eczane</p>
              <p className="mt-2 text-sm text-slate-500">Bugün için kayıt bulunamadı.</p>
            </div>
          )}
          {eczaneler.map((z) => (
            <div key={z.id} className={`${KART} flex w-[78%] shrink-0 snap-start flex-col`}>
              <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-acil"><Pill size={14} /> Nöbetçi Eczane</p>
              <p className="mt-1.5 font-bold text-lacivert">{z.eczane_adi}</p>
              <p className="line-clamp-2 flex-1 text-xs text-slate-600">{z.adres}</p>
              <div className="mt-3 flex gap-2">
                <a href={`tel:${z.telefon}`} className={`${PILL} bg-vurgu text-white`}><Phone size={13} /> Ara</a>
                <a href={z.harita_url || haritaAra(`${z.eczane_adi} ${z.adres}`)} target="_blank" rel="noopener noreferrer" className={`${PILL} bg-gumus text-lacivert`}><Navigation size={13} /> Yol Tarifi</a>
              </div>
            </div>
          ))}

          <div className={`${KART} flex w-[78%] shrink-0 snap-start flex-col gap-3`}>
            <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-vurgu"><ShoppingBasket size={14} /> Semt Pazarı / Muhtarlık</p>
            {[["Semt Pazarı", pazar], ["Muhtarlık", muhtarlik]].map(([etiket, n]) => {
              const nokta = n as HaritaNoktasi | undefined;
              return (
                <div key={etiket as string}>
                  <p className="text-[11px] font-semibold uppercase text-slate-400">{etiket as string}</p>
                  {nokta ? (
                    <>
                      <p className="text-sm font-bold text-lacivert">{nokta.ad}</p>
                      {nokta.calisma_saatleri && <p className="text-xs text-slate-600">({nokta.calisma_saatleri})</p>}
                      <div className="mt-1.5 flex gap-2">
                        {nokta.telefon && <a href={`tel:${nokta.telefon}`} className={`${PILL} bg-vurgu text-white`}><Phone size={13} /> Ara</a>}
                        <a href={yolTarifi(nokta.enlem, nokta.boylam)} target="_blank" rel="noopener noreferrer" className={`${PILL} bg-gumus text-lacivert`}><Navigation size={13} /> Yol Tarifi</a>
                      </div>
                    </>
                  ) : (
                    <p className="text-xs text-slate-500">Henüz haritaya eklenmedi.</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Harita */}
        <Baslik id="harita">Mahalle Haritası</Baslik>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm">
          <HaritaBolumu noktalar={noktalar} />
        </div>

        {sponsorlar.length > 0 && (
          <>
            <Baslik>Mahallemizin Firmaları</Baslik>
            <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {sponsorlar.map((s) => <SponsorKarti key={s.id} s={s} />)}
            </div>
          </>
        )}

        {/* Mahalle akışı */}
        <Baslik id="akis">Mahalle Akışı</Baslik>
        {akis.length === 0 && <p className="text-sm text-slate-500">Şu an aktif duyuru yok.</p>}
        <div className="space-y-3">
          {akis.map((o) => {
            const st = KAT_STIL[o.tur];
            const etiket = o.tur === "ihbar" ? "Mahalleli Bildirimi" : KATEGORI_ETIKET[o.tur];
            return (
              <article key={o.key} className={`flex gap-3 rounded-2xl border border-slate-200/80 border-l-4 bg-white p-3 shadow-sm ${st.serit}`}>
                {o.gorsel && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={o.gorsel} alt="" loading="lazy" className="h-20 w-20 shrink-0 rounded-xl object-cover" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wide ${st.renk}`}>
                      <st.Ikon size={13} /> {etiket}
                    </span>
                    <span className="shrink-0 rounded-full bg-gumus px-2 py-0.5 text-[10px] font-semibold text-slate-500">{zamanOnce(o.zaman)}</span>
                  </div>
                  <h3 className="mt-0.5 truncate text-sm font-bold text-lacivert">{o.baslik}</h3>
                  <p className="line-clamp-2 text-xs text-slate-600">{o.aciklama}</p>
                  {o.yer && <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-slate-500"><MapPin size={11} />{o.yer}</p>}
                  {o.link && (
                    <a href={o.link} target="_blank" rel="noopener noreferrer" className={`${PILL} mt-1.5 bg-lacivert text-white`}><Camera size={12} /> Detay</a>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        {/* Esnaf rehberi */}
        <Baslik id="esnaf">Esnaf &amp; Acil Hizmet Rehberi</Baslik>
        {esnaf.length === 0 && <p className="text-sm text-slate-500">Henüz kayıt yok.</p>}
        <div className="space-y-3">
          {esnaf.map((x) => {
            const wa = waLink(x.whatsapp_no);
            return (
              <div key={x.id} className={KART}>
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold text-lacivert">{x.isletme_adi}</p>
                  <span className="shrink-0 rounded-full bg-gumus px-2 py-0.5 text-[10px] font-bold uppercase text-slate-500">{ESNAF_ETIKET[x.kategori]}</span>
                </div>
                {x.aciklama && <p className="mt-1 text-xs text-slate-600">{x.aciklama}</p>}
                {x.adres && <p className="mt-1 text-xs text-slate-500">{x.adres}</p>}
                <div className="mt-3 flex gap-2">
                  <a href={`tel:${x.telefon}`} className={`${PILL} bg-vurgu text-white`}><Phone size={13} /> Ara</a>
                  {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className={`${PILL} bg-green-600 text-white`}><MessageCircle size={13} /> WhatsApp</a>}
                  {x.adres && <a href={haritaAra(`${x.isletme_adi} ${x.adres}`)} target="_blank" rel="noopener noreferrer" className={`${PILL} bg-gumus text-lacivert`}><MapPin size={13} /> Harita</a>}
                </div>
              </div>
            );
          })}
        </div>
      </main>

      <IhbarFab />
      <BottomNav />
    </div>
  );
}
