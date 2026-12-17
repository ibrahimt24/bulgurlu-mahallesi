"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { LogOut, Trash2, Check, X, Bell, Clock, Plus, Sparkles, Edit3, CheckCircle2, Newspaper, MapPin, Download, Pin } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { gorselSikistir } from "@/lib/gorselSikistir";
import { telefonMaskele } from "@/lib/formYardimci";
import KarakterSayaci from "@/components/KarakterSayaci";
import AdminOzet, { IhbarKarti } from "./AdminOzet";
import {
  bugunIstanbul, ESNAF_ETIKET, IHBAR_TURU_BILGI, KATEGORI_ETIKET, MAHALLELER,
  HARITA_KATEGORI, BULGURLU_MERKEZ, IMPORTANT_PLACE_BILGI, kalanSureMetni,
  type AppUpdate, type Duyuru, type Esnaf, type GeriBildirim, type HaberKategorisi, type HaritaNoktasi, type Ihbar, type IhbarTuru, type ImportantPlace, type ImportantPlaceCategory, type MahalleHikayesi, type NeighborhoodNews, type NobetciEczane, type Sponsor,
} from "@/lib/types";

const MapPicker = dynamic(() => import("@/components/map/MapPicker"), {
  ssr: false,
  loading: () => <div className="flex h-64 items-center justify-center rounded-xl bg-gumus-koyu text-sm text-slate-500">Harita yükleniyor…</div>,
});

type Sekme = "ozet" | "duyurular" | "haberler" | "ihbarlar" | "hikayeler" | "eczaneler" | "esnaf" | "sponsorlar" | "harita" | "onemli_noktalar" | "guncellemeler" | "geri_bildirimler";
const SEKMELER: [Sekme, string][] = [
  ["ozet", "Özet"], ["duyurular", "Duyurular"], ["haberler", "Haberler"], ["ihbarlar", "İhbarlar"], ["hikayeler", "Hikayeler"], ["eczaneler", "Eczaneler"],
  ["esnaf", "Esnaf"], ["sponsorlar", "Sponsorlar"], ["harita", "Harita Noktaları"], ["onemli_noktalar", "Önemli Noktalar"], ["guncellemeler", "Uygulama Güncellemeleri"], ["geri_bildirimler", "Şikayet & Öneriler"],
];

const girdi = "w-full rounded-lg border border-gumus-koyu bg-white px-3 py-2 text-sm text-lacivert outline-none focus:border-vurgu";
const btn = "rounded-lg bg-vurgu px-4 py-2 text-sm font-semibold text-white disabled:opacity-60";
const kart = "rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm";

async function gorselYukle(bucket: string, dosya: File): Promise<string> {
  const supabase = createClient();
  const yol = `${crypto.randomUUID()}.${dosya.name.split(".").pop() || "jpg"}`;
  const { error } = await supabase.storage.from(bucket).upload(yol, dosya);
  if (error) throw error;
  return supabase.storage.from(bucket).getPublicUrl(yol).data.publicUrl;
}

export default function AdminPanel({ email }: { email: string }) {
  const [sekme, setSekme] = useState<Sekme>("ozet");
  const [bekleyenBildirim, setBekleyenBildirim] = useState(0);

  const bildirimSayisiYenile = useCallback(async () => {
    const { data } = await createClient().from("geri_bildirimler").select("id, okundu, durum");
    if (!data) return;
    const bekleyen = data.filter((g: { okundu?: boolean; durum?: string | null }) => g.durum !== "cozuldu" && !g.okundu).length;
    setBekleyenBildirim(bekleyen);
  }, []);

  useEffect(() => {
    bildirimSayisiYenile();
  }, [bildirimSayisiYenile]);

  const cikis = async () => {
    await createClient().auth.signOut();
    window.location.href = "/admin/login";
  };

  return (
    <main className="mx-auto min-h-screen max-w-lg bg-gumus pb-16">
      <header className="flex items-center justify-between bg-lacivert px-4 py-3 text-white">
        <div className="min-w-0">
          <h1 className="text-base font-extrabold uppercase tracking-wide">Yönetici Paneli</h1>
          <p className="truncate text-[11px] text-white/60">Bulgurlu Mahallesi · {email}</p>
        </div>
        <button onClick={cikis} className="flex items-center gap-1 rounded-lg bg-white/10 px-3 py-1.5 text-sm"><LogOut size={14} /> Çıkış</button>
      </header>
      <nav className="sticky top-0 z-[1100] flex gap-1.5 overflow-x-auto bg-gumus px-3 py-2 shadow-sm [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {SEKMELER.map(([k, ad]) => (
          <button key={k} onClick={() => setSekme(k)} className={`inline-flex items-center whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-semibold ${sekme === k ? "bg-vurgu text-white" : "bg-white text-lacivert"}`}>
            <span>{ad}</span>
            {k === "geri_bildirimler" && bekleyenBildirim > 0 && (
              <span className={`ml-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold ${sekme === k ? "bg-white text-vurgu" : "bg-red-600 text-white"}`}>
                {bekleyenBildirim}
              </span>
            )}
          </button>
        ))}
      </nav>
      <div className="space-y-4 p-4">
        {sekme === "ozet" && <AdminOzet git={setSekme} />}
        {sekme === "duyurular" && <Duyurular />}
        {sekme === "haberler" && <HaberlerBolum />}
        {sekme === "ihbarlar" && <Ihbarlar />}
        {sekme === "hikayeler" && <HikayelerBolum />}
        {sekme === "eczaneler" && <Eczaneler />}
        {sekme === "esnaf" && <EsnafBolum />}
        {sekme === "sponsorlar" && <Sponsorlar />}
        {sekme === "harita" && <HaritaNoktalari />}
        {sekme === "onemli_noktalar" && <OnemliNoktalarBolum />}
        {sekme === "guncellemeler" && <UygulamaGuncellemeleri />}
        {sekme === "geri_bildirimler" && <GeriBildirimlerBolum onDegisim={bildirimSayisiYenile} />}
      </div>
    </main>
  );
}

function useListe<T>(tablo: string, siralama: string, asc = false) {
  const [liste, setListe] = useState<T[]>([]);
  const yenile = useCallback(async () => {
    const { data } = await createClient().from(tablo).select("*").order(siralama, { ascending: asc });
    setListe((data ?? []) as T[]);
  }, [tablo, siralama, asc]);
  useEffect(() => { yenile(); }, [yenile]);
  return [liste, yenile] as const;
}

/* ---------------- DUYURULAR ---------------- */
function Duyurular() {
  const [liste, yenile] = useListe<Duyuru>("duyurular", "created_at");
  const [f, setF] = useState({ baslik: "", aciklama: "", kategori: "acil_kesinti", kurum_adi: "", etkilenen_sokaklar: "", instagram_url: "", bitis_zamani: "" });
  const [dosya, setDosya] = useState<File | null>(null);
  const [push, setPush] = useState(false);
  const [duzenlenenId, setDuzenlenenId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [mesaj, setMesaj] = useState("");
  const [mesgul, setMesgul] = useState(false);

  const formuSifirla = () => {
    setDuzenlenenId(null);
    setF({ baslik: "", aciklama: "", kategori: "acil_kesinti", kurum_adi: "", etkilenen_sokaklar: "", instagram_url: "", bitis_zamani: "" });
    setDosya(null);
    setPush(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const duzenleAc = (d: Duyuru) => {
    setMesaj("");
    setDuzenlenenId(d.id);
    let bitisYerel = "";
    if (d.bitis_zamani) {
      const dt = new Date(d.bitis_zamani);
      if (!Number.isNaN(dt.getTime())) {
        const pad = (n: number) => String(n).padStart(2, "0");
        bitisYerel = `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
      }
    }
    setF({
      baslik: d.baslik,
      aciklama: d.aciklama,
      kategori: d.kategori === "yol_ulasim" ? "yol_ulasim" : "acil_kesinti",
      kurum_adi: d.kurum_adi ?? "",
      etkilenen_sokaklar: d.etkilenen_sokaklar ?? "",
      instagram_url: d.instagram_url ?? "",
      bitis_zamani: bitisYerel,
    });
    setDosya(null);
    setPush(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const ekle = async (e: React.FormEvent) => {
    e.preventDefault();
    setMesgul(true); setMesaj("");
    try {
      const pushGonderilecek = push;
      if (duzenlenenId) {
        const yeniGorsel = dosya ? await gorselYukle("duyuru-gorselleri", dosya) : undefined;
        const guncel: Record<string, unknown> = {
          baslik: f.baslik,
          aciklama: f.aciklama,
          kategori: f.kategori,
          kurum_adi: f.kurum_adi || null,
          etkilenen_sokaklar: f.etkilenen_sokaklar || null,
          instagram_url: f.instagram_url || null,
          bitis_zamani: f.bitis_zamani ? new Date(f.bitis_zamani).toISOString() : null,
        };
        if (yeniGorsel) guncel.gorsel_url = yeniGorsel;
        const { error } = await createClient().from("duyurular").update(guncel).eq("id", duzenlenenId);
        if (error) throw error;
        const hedefId = duzenlenenId;
        formuSifirla();
        if (pushGonderilecek) {
          const r = await fetch("/api/onesignal", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ duyuru_id: hedefId }) });
          setMesaj(r.ok ? "Duyuru güncellendi ve bildirim gönderildi." : "Duyuru güncellendi, bildirim gönderilemedi.");
        } else setMesaj("Duyuru güncellendi.");
        yenile();
      } else {
        const gorsel_url = dosya ? await gorselYukle("duyuru-gorselleri", dosya) : null;
        const { data, error } = await createClient().from("duyurular").insert({
          baslik: f.baslik, aciklama: f.aciklama, kategori: f.kategori,
          kurum_adi: f.kurum_adi || null, etkilenen_sokaklar: f.etkilenen_sokaklar || null,
          instagram_url: f.instagram_url || null, gorsel_url,
          bitis_zamani: f.bitis_zamani ? new Date(f.bitis_zamani).toISOString() : null,
        }).select("id").single();
        if (error) throw error;
        formuSifirla();
        if (pushGonderilecek && data) {
          const r = await fetch("/api/onesignal", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ duyuru_id: data.id }) });
          setMesaj(r.ok ? "Duyuru yayınlandı ve bildirim gönderildi." : "Duyuru yayınlandı, bildirim gönderilemedi.");
        } else setMesaj("Duyuru yayınlandı.");
        yenile();
      }
    } catch (err: any) { setMesaj(err.message ?? "Hata"); }
    setMesgul(false);
  };

  const pushGonder = async (id: string) => {
    const r = await fetch("/api/onesignal", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ duyuru_id: id }) });
    setMesaj(r.ok ? "Bildirim gönderildi." : "Bildirim gönderilemedi.");
    yenile();
  };
  const degistir = async (id: string, aktif_mi: boolean) => { await createClient().from("duyurular").update({ aktif_mi }).eq("id", id); yenile(); };
  const sabitleDegistir = async (d: Duyuru) => {
    const mevcutSabit = Boolean(d.is_pinned);
    if (!mevcutSabit && liste.filter((x) => Boolean(x.is_pinned)).length >= 2) {
      setMesaj("En fazla 2 bildirim sabitlenebilir. Önce sabitlenmiş bir bildirimi kaldırın.");
      return;
    }
    const { error } = await createClient().from("duyurular").update({ is_pinned: !mevcutSabit }).eq("id", d.id);
    if (error) {
      setMesaj(`Sabitleme güncellenemedi: ${error.message}`);
      return;
    }
    setMesaj(!mevcutSabit ? "Duyuru en üste sabitlendi." : "Sabitleme kaldırıldı.");
    yenile();
  };
  const sil = async (id: string) => { if (confirm("Silinsin mi?")) { await createClient().from("duyurular").delete().eq("id", id); yenile(); } };

  return (
    <>
      <form ref={formRef} onSubmit={ekle} className={`${kart} scroll-mt-16 space-y-2.5`}>
        <h2 className="font-bold text-lacivert">{duzenlenenId ? "Duyuruyu Düzenle" : "Yeni Duyuru Ekle"}</h2>
        <div>
          <span className="mb-1 block text-xs font-semibold text-slate-600">Kategori Seçimi</span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setF({ ...f, kategori: "acil_kesinti" })}
              className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                f.kategori === "acil_kesinti"
                  ? "border-red-300 bg-red-100 text-red-700 ring-1 ring-red-300"
                  : "border-slate-200 bg-white text-slate-600"
              }`}
            >
              Önemli Bildirimler
            </button>
            <button
              type="button"
              onClick={() => setF({ ...f, kategori: "yol_ulasim" })}
              className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                f.kategori === "yol_ulasim"
                  ? "border-emerald-300 bg-emerald-100 text-emerald-700 ring-1 ring-emerald-300"
                  : "border-slate-200 bg-white text-slate-600"
              }`}
            >
              Genel Bildirimler
            </button>
          </div>
        </div>
        <div>
          <input className={girdi} placeholder="Başlık *" maxLength={70} required value={f.baslik} onChange={(e) => setF({ ...f, baslik: e.target.value })} />
          <KarakterSayaci uzunluk={f.baslik.length} sinir={70} />
        </div>
        <div>
          <textarea className={girdi} placeholder="Açıklama *" maxLength={400} required rows={3} value={f.aciklama} onChange={(e) => setF({ ...f, aciklama: e.target.value })} />
          <KarakterSayaci uzunluk={f.aciklama.length} sinir={400} />
        </div>
        <input className={girdi} placeholder="Kurum (AYEDAŞ, İSKİ, İGDAŞ, Muhtarlık…)" value={f.kurum_adi} onChange={(e) => setF({ ...f, kurum_adi: e.target.value })} />
        <input className={girdi} placeholder="Etkilenen sokaklar" value={f.etkilenen_sokaklar} onChange={(e) => setF({ ...f, etkilenen_sokaklar: e.target.value })} />
        <input className={girdi} placeholder="Instagram URL" value={f.instagram_url} onChange={(e) => setF({ ...f, instagram_url: e.target.value })} />
        <label className="block text-xs text-slate-500">Bitiş zamanı (boşsa süresiz)
          <input type="datetime-local" className={girdi} value={f.bitis_zamani} onChange={(e) => setF({ ...f, bitis_zamani: e.target.value })} />
        </label>
        <input ref={fileInputRef} type="file" accept="image/*" className="text-sm" onChange={(e) => setDosya(e.target.files?.[0] ?? null)} />
        <label className="flex cursor-pointer items-center gap-2 text-sm text-lacivert">
          <input type="checkbox" checked={push} onChange={(e) => setPush(e.target.checked)} />
          Aynı zamanda anlık Push bildirimi de gönder
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <button disabled={mesgul} className={btn}>
            {mesgul ? "Kaydediliyor…" : duzenlenenId ? "Güncelle" : "Yayınla"}
          </button>
          {duzenlenenId && (
            <button
              type="button"
              onClick={formuSifirla}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-600"
            >
              Vazgeç
            </button>
          )}
        </div>
        {mesaj && <p className="text-sm text-lacivert">{mesaj}</p>}
      </form>
      {liste.map((d) => (
        <div key={d.id} className={kart}>
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
                d.kategori === "acil_kesinti"
                  ? "border-red-200 bg-red-100 text-red-700"
                  : "border-emerald-200 bg-emerald-100 text-emerald-700"
              }`}
            >
              {KATEGORI_ETIKET[d.kategori]}
            </span>
            {d.is_pinned && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#1B4332]/25 bg-[#1B4332]/10 px-2 py-0.5 text-[10px] font-bold text-[#1B4332]">
                <Pin size={10} /> Sabitlendi
              </span>
            )}
            <span className="text-xs text-slate-500">{new Date(d.created_at).toLocaleString("tr-TR")}</span>
          </div>
          <p className="min-w-0 w-full break-words [overflow-wrap:anywhere] font-semibold text-lacivert">{d.baslik}</p>
          <p className="mt-1 min-w-0 w-full whitespace-pre-line break-words [overflow-wrap:anywhere] text-xs text-stone-600 dark:text-stone-300 line-clamp-3">
            {d.aciklama}
          </p>
          {(d.kurum_adi || d.etkilenen_sokaklar) && (
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
              {d.kurum_adi && (
                <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-600">
                  {d.kurum_adi}
                </span>
              )}
              {d.etkilenen_sokaklar && (
                <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 font-medium text-amber-800">
                  <MapPin size={10} /> {d.etkilenen_sokaklar}
                </span>
              )}
            </div>
          )}
          <div className="mt-2 flex flex-wrap gap-2 text-xs">
            <button onClick={() => degistir(d.id, !d.aktif_mi)} className="rounded bg-gumus px-2 py-1">{d.aktif_mi ? "Gizle" : "Yayınla"}</button>
            <button onClick={() => pushGonder(d.id)} className="flex items-center gap-1 rounded bg-vurgu px-2 py-1 text-white"><Bell size={12} /> {d.push_gonderildi ? "Tekrar bildir" : "Bildir"}</button>
            <button
              type="button"
              onClick={() => sabitleDegistir(d)}
              className={`flex items-center gap-1 rounded px-2 py-1 font-semibold ${
                d.is_pinned
                  ? "bg-[#1B4332] text-white"
                  : "bg-emerald-50 text-[#1B4332]"
              }`}
            >
              <Pin size={12} /> {d.is_pinned ? "Sabitlemeyi Kaldır" : "Sabitle"}
            </button>
            <button
              type="button"
              onClick={() => duzenleAc(d)}
              className="flex items-center gap-1 rounded bg-slate-100 px-2 py-1 font-semibold text-lacivert"
            >
              <Edit3 size={12} /> Düzenle
            </button>
            <button onClick={() => sil(d.id)} className="ml-auto text-acil"><Trash2 size={16} /></button>
          </div>
        </div>
      ))}
    </>
  );
}

/* ---------------- İHBARLAR ---------------- */
function Ihbarlar() {
  const [liste, yenile] = useListe<Ihbar>("ihbarlar", "created_at");
  const [duzenlenen, setDuzenlenen] = useState<Ihbar | null>(null);
  const [form, setForm] = useState({
    tur: "genel" as IhbarTuru,
    sokak_adi: "",
    aciklama: "",
    gonderen_iletisim: "",
    telefon_paylas: false,
  });
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [hata, setHata] = useState("");

  const durum = async (id: string, d: Ihbar["durum"]) => { await createClient().from("ihbarlar").update({ durum: d }).eq("id", id); yenile(); };
  const cozulduDegistir = async (id: string, cozuldu: boolean) => { await createClient().from("ihbarlar").update({ cozuldu }).eq("id", id); yenile(); };
  const sil = async (id: string) => { if (confirm("Silinsin mi?")) { await createClient().from("ihbarlar").delete().eq("id", id); yenile(); } };

  const duzenleAc = (i: Ihbar) => {
    setHata("");
    setDuzenlenen(i);
    setForm({
      tur: (i.tur ?? "genel") as IhbarTuru,
      sokak_adi: i.sokak_adi ?? "",
      aciklama: i.aciklama ?? "",
      gonderen_iletisim: i.gonderen_iletisim ? telefonMaskele(i.gonderen_iletisim) : "",
      telefon_paylas: Boolean(i.telefon_paylas),
    });
  };

  const duzenlemeKaydet = async (onayla: boolean) => {
    if (!duzenlenen) return;
    setKaydediliyor(true);
    setHata("");
    const guncelle: Record<string, unknown> = {
      tur: form.tur,
      sokak_adi: form.sokak_adi.trim(),
      aciklama: form.aciklama.trim(),
      gonderen_iletisim: form.gonderen_iletisim.trim() || null,
      telefon_paylas: form.telefon_paylas,
    };
    if (onayla) {
      guncelle.durum = "onaylandi";
    }
    const { error } = await createClient().from("ihbarlar").update(guncelle).eq("id", duzenlenen.id);
    setKaydediliyor(false);
    if (error) {
      setHata(error.message);
      return;
    }
    setDuzenlenen(null);
    yenile();
  };

  return (
    <>
      {liste.length === 0 && <p className="text-sm text-slate-500">İhbar yok.</p>}
      {liste.map((i) => <IhbarKarti key={i.id} i={i} onDurum={durum} onCozuldu={cozulduDegistir} onDuzenle={duzenleAc} onSil={sil} />)}

      {duzenlenen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-3 sm:items-center"
          onClick={() => !kaydediliyor && setDuzenlenen(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="min-w-0 text-base font-bold text-lacivert">İhbarı Düzenle</h3>
              <button
                type="button"
                disabled={kaydediliyor}
                onClick={() => setDuzenlenen(null)}
                className="shrink-0 rounded-full bg-gumus p-1.5 text-lacivert"
                aria-label="Kapat"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Kategori / Tür</label>
                <select
                  className={girdi}
                  value={form.tur}
                  onChange={(e) => setForm({ ...form, tur: e.target.value as IhbarTuru })}
                >
                  {Object.entries(IHBAR_TURU_BILGI).map(([k, v]) => (
                    <option key={k} value={k}>{v.etiket}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Başlık / Sokak</label>
                <input
                  className={girdi}
                  maxLength={70}
                  required
                  value={form.sokak_adi}
                  onChange={(e) => setForm({ ...form, sokak_adi: e.target.value })}
                />
                <KarakterSayaci uzunluk={form.sokak_adi.length} sinir={70} />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Açıklama</label>
                <textarea
                  className={girdi}
                  rows={4}
                  maxLength={400}
                  required
                  value={form.aciklama}
                  onChange={(e) => setForm({ ...form, aciklama: e.target.value })}
                />
                <KarakterSayaci uzunluk={form.aciklama.length} sinir={400} />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">İletişim Telefonu</label>
                <input
                  className={girdi}
                  type="tel"
                  inputMode="numeric"
                  maxLength={14}
                  placeholder="Telefon (05XX XXX XX XX)"
                  value={form.gonderen_iletisim}
                  onChange={(e) => setForm({ ...form, gonderen_iletisim: telefonMaskele(e.target.value) })}
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-lacivert">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-vurgu"
                  checked={form.telefon_paylas}
                  onChange={(e) => setForm({ ...form, telefon_paylas: e.target.checked })}
                />
                İlanda telefon görünsün mü?
              </label>

              {hata && <p className="text-xs font-semibold text-acil">{hata}</p>}

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  disabled={kaydediliyor || !form.sokak_adi.trim() || !form.aciklama.trim()}
                  onClick={() => duzenlemeKaydet(false)}
                  className="min-w-0 flex-1 whitespace-nowrap rounded-lg bg-lacivert px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
                >
                  {kaydediliyor ? "Kaydediliyor…" : "Değişiklikleri Kaydet"}
                </button>
                <button
                  type="button"
                  disabled={kaydediliyor || !form.sokak_adi.trim() || !form.aciklama.trim()}
                  onClick={() => duzenlemeKaydet(true)}
                  className="min-w-0 flex-1 whitespace-nowrap rounded-lg bg-green-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
                >
                  {kaydediliyor ? "Kaydediliyor…" : "Kaydet ve Onayla"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/* ---------------- ECZANELER ---------------- */
function Eczaneler() {
  const router = useRouter();
  const [liste, yenile] = useListe<NobetciEczane>("nobetci_eczaneler", "nobet_tarihi");
  const [f, setF] = useState({ eczane_adi: "", mahalle: MAHALLELER[0], adres: "", telefon: "", harita_url: "", nobet_tarihi: bugunIstanbul() });
  const [mesaj, setMesaj] = useState("");
  const ekle = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await createClient().from("nobetci_eczaneler").insert({ ...f, harita_url: f.harita_url || null });
    setMesaj(error ? error.message : "Eklendi.");
    if (!error) {
      setF({ ...f, eczane_adi: "", adres: "", telefon: "", harita_url: "" });
      await yenile();
      router.refresh();
    }
  };
  const sil = async (id: string) => {
    const { error } = await createClient().from("nobetci_eczaneler").delete().eq("id", id);
    if (error) {
      setMesaj(`Silinemedi: ${error.message}`);
      return;
    }
    setMesaj("Eczane kaydı silindi.");
    await yenile();
    router.refresh();
  };
  const otomatik = async () => {
    setMesaj("Güncelleniyor…");
    const r = await fetch("/api/nobetci-eczane", { method: "POST" });
    const j = await r.json().catch(() => ({}));
    setMesaj(r.ok ? `${j.eklenen ?? 0} eczane güncellendi.` : j.error ?? "Hata");
    await yenile();
    router.refresh();
  };
  return (
    <>
      <form onSubmit={ekle} className={`${kart} space-y-2`}>
        <h2 className="font-bold text-lacivert">Nöbetçi Eczane Ekle</h2>
        <input className={girdi} placeholder="Eczane adı *" required value={f.eczane_adi} onChange={(e) => setF({ ...f, eczane_adi: e.target.value })} />
        <select className={girdi} value={f.mahalle} onChange={(e) => setF({ ...f, mahalle: e.target.value })}>{MAHALLELER.map((m) => <option key={m}>{m}</option>)}</select>
        <input className={girdi} placeholder="Adres *" required value={f.adres} onChange={(e) => setF({ ...f, adres: e.target.value })} />
        <input
          type="tel"
          inputMode="numeric"
          maxLength={14}
          className={girdi}
          placeholder="Telefon (05XX XXX XX XX) *"
          required
          value={f.telefon}
          onChange={(e) => setF({ ...f, telefon: telefonMaskele(e.target.value) })}
        />
        <input className={girdi} placeholder="Harita URL" value={f.harita_url} onChange={(e) => setF({ ...f, harita_url: e.target.value })} />
        <input type="date" className={girdi} value={f.nobet_tarihi} onChange={(e) => setF({ ...f, nobet_tarihi: e.target.value })} />
        <div className="flex gap-2"><button className={btn}>Ekle</button><button type="button" onClick={otomatik} className="rounded-lg bg-lacivert px-4 py-2 text-sm font-semibold text-white">Otomatik Çek</button></div>
        {mesaj && <p className="text-sm text-lacivert">{mesaj}</p>}
      </form>
      {liste.map((z) => (
        <div key={z.id} className={`${kart} flex items-center justify-between`}>
          <div className="min-w-0 flex-1">
            <p className="min-w-0 w-full break-words [overflow-wrap:anywhere] font-semibold text-lacivert">{z.eczane_adi}</p>
            <p className="flex flex-wrap items-center gap-x-1.5 text-xs text-slate-500">
              <span>{z.mahalle} · {z.nobet_tarihi}</span>
              {z.telefon && <span className="shrink-0 whitespace-nowrap font-medium text-slate-700">{z.telefon}</span>}
            </p>
          </div>
          <button onClick={() => sil(z.id)} className="text-acil"><Trash2 size={16} /></button>
        </div>
      ))}
    </>
  );
}

/* ---------------- ESNAF ---------------- */
function EsnafBolum() {
  const [liste, yenile] = useListe<Esnaf>("esnaf_rehberi", "sira_no", true);
  const bosForm = {
    isletme_adi: "", kategori: "cilingir", telefon: "", whatsapp_no: "", adres: "", aciklama: "", sira_no: 99,
    sponsorlu: false, sponsor_bitis: "", siparis_url: "", kampanya_metni: "", gorsel_url: "",
  };
  const [f, setF] = useState(bosForm);
  const [duzenleId, setDuzenleId] = useState<string | null>(null);
  const [dosya, setDosya] = useState<File | null>(null);
  const [mesaj, setMesaj] = useState("");
  const [mesgul, setMesgul] = useState(false);

  const kaydet = async (e: React.FormEvent) => {
    e.preventDefault();
    setMesgul(true);
    setMesaj("");
    try {
      const yuklenenUrl = dosya ? await gorselYukle("sponsor-gorselleri", dosya) : (f.gorsel_url.trim() || null);
      const veri = {
        isletme_adi: f.isletme_adi,
        kategori: f.kategori,
        telefon: f.telefon,
        whatsapp_no: f.whatsapp_no.trim() || null,
        adres: f.adres.trim() || null,
        aciklama: f.aciklama.trim() || null,
        sira_no: Number(f.sira_no) || 99,
        sponsorlu: f.sponsorlu,
        sponsor_bitis: f.sponsor_bitis || null,
        siparis_url: f.siparis_url.trim() || null,
        kampanya_metni: f.kampanya_metni.trim() || null,
        gorsel_url: yuklenenUrl,
      };
      const { error } = duzenleId
        ? await createClient().from("esnaf_rehberi").update(veri).eq("id", duzenleId)
        : await createClient().from("esnaf_rehberi").insert(veri);
      if (error) throw error;
      setMesaj(duzenleId ? "Güncellendi." : "Eklendi.");
      setF(bosForm);
      setDuzenleId(null);
      setDosya(null);
      yenile();
    } catch (err: any) {
      setMesaj(err?.message ?? "Hata oluştu.");
    }
    setMesgul(false);
  };

  const duzenle = (x: Esnaf) => {
    setDuzenleId(x.id);
    setF({
      isletme_adi: x.isletme_adi,
      kategori: x.kategori,
      telefon: x.telefon,
      whatsapp_no: x.whatsapp_no ?? "",
      adres: x.adres ?? "",
      aciklama: x.aciklama ?? "",
      sira_no: x.sira_no,
      sponsorlu: Boolean(x.sponsorlu),
      sponsor_bitis: x.sponsor_bitis ?? "",
      siparis_url: x.siparis_url ?? "",
      kampanya_metni: x.kampanya_metni ?? "",
      gorsel_url: x.gorsel_url ?? "",
    });
    setDosya(null);
    setMesaj("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const degistir = async (id: string, aktif_mi: boolean) => { await createClient().from("esnaf_rehberi").update({ aktif_mi }).eq("id", id); yenile(); };
  const sil = async (id: string) => { if (confirm("Silinsin mi?")) { await createClient().from("esnaf_rehberi").delete().eq("id", id); yenile(); } };

  return (
    <>
      <form onSubmit={kaydet} className={`${kart} space-y-2.5`}>
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-lacivert">{duzenleId ? "İşletme Düzenle" : "Esnaf / Hizmet Ekle"}</h2>
          {duzenleId && (
            <button type="button" onClick={() => { setDuzenleId(null); setF(bosForm); setDosya(null); }} className="text-xs font-semibold text-slate-500 underline">
              Vazgeç
            </button>
          )}
        </div>
        <input className={girdi} placeholder="İşletme adı *" required value={f.isletme_adi} onChange={(e) => setF({ ...f, isletme_adi: e.target.value })} />
        <select className={girdi} value={f.kategori} onChange={(e) => setF({ ...f, kategori: e.target.value })}>{Object.entries(ESNAF_ETIKET).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <input
          type="tel"
          inputMode="numeric"
          maxLength={14}
          className={girdi}
          placeholder="Telefon (05XX XXX XX XX) *"
          required
          value={f.telefon}
          onChange={(e) => setF({ ...f, telefon: telefonMaskele(e.target.value) })}
        />
        <input className={girdi} placeholder="WhatsApp (905XXXXXXXXX)" value={f.whatsapp_no} onChange={(e) => setF({ ...f, whatsapp_no: e.target.value })} />
        <input className={girdi} placeholder="Adres" value={f.adres} onChange={(e) => setF({ ...f, adres: e.target.value })} />
        <input className={girdi} placeholder="Açıklama" value={f.aciklama} onChange={(e) => setF({ ...f, aciklama: e.target.value })} />
        <input type="number" className={girdi} placeholder="Sıra no" value={f.sira_no} onChange={(e) => setF({ ...f, sira_no: Number(e.target.value) })} />

        {/* Sponsorlu Vitrin Ayarları */}
        <div className="space-y-2 rounded-xl border border-orange-200 bg-orange-50/50 p-3">
          <p className="text-xs font-extrabold uppercase tracking-wide text-vurgu">Sponsorlu Vitrin Ayarları</p>
          <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-lacivert">
            <input type="checkbox" className="h-4 w-4 accent-vurgu" checked={f.sponsorlu} onChange={(e) => setF({ ...f, sponsorlu: e.target.checked })} />
            Sponsorlu Olarak Öne Çıkar
          </label>
          <label className="block text-xs text-slate-600">
            Sponsorluk Bitiş Tarihi (boşsa süresiz)
            <input type="date" className={`${girdi} mt-1`} value={f.sponsor_bitis} onChange={(e) => setF({ ...f, sponsor_bitis: e.target.value })} />
          </label>
          <input className={girdi} placeholder="Online Sipariş / Web Linki (https://...)" value={f.siparis_url} onChange={(e) => setF({ ...f, siparis_url: e.target.value })} />
          <input className={girdi} placeholder="Kampanya Metni (örn: Mahalle sakinlerine %15 indirim)" value={f.kampanya_metni} onChange={(e) => setF({ ...f, kampanya_metni: e.target.value })} />
          <input className={girdi} placeholder="Vitrin Görseli URL (veya aşağıdan dosya seç)" value={f.gorsel_url} onChange={(e) => setF({ ...f, gorsel_url: e.target.value })} />
          <input type="file" accept="image/*" className="text-xs" onChange={(e) => setDosya(e.target.files?.[0] ?? null)} />
        </div>

        <button disabled={mesgul} className={btn}>{mesgul ? "Kaydediliyor…" : duzenleId ? "Değişiklikleri Kaydet" : "Ekle"}</button>
        {mesaj && <p className="text-sm text-lacivert">{mesaj}</p>}
      </form>
      {liste.map((x) => (
        <div key={x.id} className={`${kart} space-y-2`}>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <p className="font-semibold text-lacivert">{x.isletme_adi}</p>
                {x.sponsorlu && (
                  <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-extrabold uppercase text-vurgu">
                    SPONSORLU{x.sponsor_bitis ? ` · ${x.sponsor_bitis}` : ""}
                  </span>
                )}
              </div>
              <p className="flex flex-wrap items-center gap-x-1.5 text-xs text-slate-500">
                <span>{ESNAF_ETIKET[x.kategori]}</span>
                {x.telefon && <span className="shrink-0 whitespace-nowrap font-medium text-slate-700">· {x.telefon}</span>}
                <span>· #{x.sira_no}</span>
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-lacivert">
              Yönlendirme: {x.tiklanma_sayaci ?? 0} tıklanma
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <button onClick={() => duzenle(x)} className="rounded bg-lacivert px-2.5 py-1 font-semibold text-white">Düzenle</button>
            <button onClick={() => degistir(x.id, !x.aktif_mi)} className="rounded bg-gumus px-2.5 py-1 font-semibold text-lacivert">{x.aktif_mi ? "Gizle" : "Aç"}</button>
            <button onClick={() => sil(x.id)} className="ml-auto text-acil"><Trash2 size={16} /></button>
          </div>
        </div>
      ))}
    </>
  );
}

/* ---------------- SPONSORLAR (max 5 aktif) ---------------- */
function Sponsorlar() {
  const [liste, yenile] = useListe<Sponsor>("sponsor_tanitimlar", "sira_no", true);
  const bugun = bugunIstanbul();
  const aktifSayi = liste.filter((s) => s.aktif_mi && s.bitis_tarihi >= bugun).length;
  const [f, setF] = useState({ firma_adi: "", kisa_etiket: "", whatsapp_no: "", instagram_url: "", bitis_tarihi: "", sira_no: 1 });
  const [dosya, setDosya] = useState<File | null>(null);
  const [mesaj, setMesaj] = useState("");

  const ekle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dosya) return setMesaj("Afiş görseli zorunlu.");
    if (aktifSayi >= 5 && f.bitis_tarihi >= bugun) return setMesaj("Aynı anda en fazla 5 adet aktif firma tanıtım kartı yayında olabilir.");
    try {
      const gorsel_url = await gorselYukle("sponsor-gorselleri", dosya);
      const { error } = await createClient().from("sponsor_tanitimlar").insert({ ...f, kisa_etiket: f.kisa_etiket || null, gorsel_url });
      if (error) throw error;
      setMesaj("Eklendi.");
      setF({ firma_adi: "", kisa_etiket: "", whatsapp_no: "", instagram_url: "", bitis_tarihi: "", sira_no: 1 });
      setDosya(null);
      yenile();
    } catch (err: any) { setMesaj(err.message ?? "Hata"); }
  };
  const degistir = async (id: string, aktif_mi: boolean) => {
    const { error } = await createClient().from("sponsor_tanitimlar").update({ aktif_mi }).eq("id", id);
    setMesaj(error ? error.message : "");
    yenile();
  };
  const sil = async (id: string) => { if (confirm("Silinsin mi?")) { await createClient().from("sponsor_tanitimlar").delete().eq("id", id); yenile(); } };

  return (
    <>
      <p className="text-sm font-semibold text-lacivert">Aktif sponsor: <span className={aktifSayi >= 5 ? "text-acil" : "text-vurgu"}>{aktifSayi} / 5</span></p>
      <form onSubmit={ekle} className={`${kart} space-y-2`}>
        <h2 className="font-bold text-lacivert">Sponsor Kartı Ekle</h2>
        <input className={girdi} placeholder="Firma adı *" required value={f.firma_adi} onChange={(e) => setF({ ...f, firma_adi: e.target.value })} />
        <input className={girdi} placeholder="Kısa etiket (Açılışa Özel %20 İndirim)" value={f.kisa_etiket} onChange={(e) => setF({ ...f, kisa_etiket: e.target.value })} />
        <input className={girdi} placeholder="WhatsApp * (905XXXXXXXXX)" required value={f.whatsapp_no} onChange={(e) => setF({ ...f, whatsapp_no: e.target.value })} />
        <input className={girdi} placeholder="Instagram URL *" required value={f.instagram_url} onChange={(e) => setF({ ...f, instagram_url: e.target.value })} />
        <label className="block text-xs text-slate-500">Bitiş tarihi *<input type="date" required className={girdi} value={f.bitis_tarihi} onChange={(e) => setF({ ...f, bitis_tarihi: e.target.value })} /></label>
        <input type="number" className={girdi} placeholder="Sıra no" value={f.sira_no} onChange={(e) => setF({ ...f, sira_no: Number(e.target.value) })} />
        <input type="file" accept="image/jpeg,image/png" className="text-sm" onChange={(e) => setDosya(e.target.files?.[0] ?? null)} />
        <button className={btn}>Ekle</button>
        {mesaj && <p className="text-sm text-acil">{mesaj}</p>}
      </form>
      {liste.map((s) => (
        <div key={s.id} className={`${kart} flex items-center justify-between`}>
          <div>
            <p className="font-semibold text-lacivert">{s.firma_adi}</p>
            <p className="text-xs text-slate-500">Bitiş: {s.bitis_tarihi} · Tık: {s.tiklanma_sayisi} · {s.aktif_mi ? "Aktif" : "Pasif"}</p>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <button onClick={() => degistir(s.id, !s.aktif_mi)} className="rounded bg-gumus px-2 py-1">{s.aktif_mi ? "Pasifleştir" : "Aktifleştir"}</button>
            <button onClick={() => sil(s.id)} className="text-acil"><Trash2 size={16} /></button>
          </div>
        </div>
      ))}
    </>
  );
}

/* ---------------- HARİTA NOKTALARI ---------------- */
function HaritaNoktalari() {
  const [liste, yenile] = useListe<HaritaNoktasi>("harita_noktalari", "created_at");
  const bos = { ad: "", kategori: "muhtarlik", telefon: "", calisma_saatleri: "", adres: "", aciklama: "", enlem: "", boylam: "" };
  const [f, setF] = useState(bos);
  const [mesaj, setMesaj] = useState("");

  const enlem = f.enlem === "" ? null : Number(f.enlem);
  const boylam = f.boylam === "" ? null : Number(f.boylam);

  const ekle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (enlem == null || boylam == null || Number.isNaN(enlem) || Number.isNaN(boylam)) {
      return setMesaj("Haritaya tıklayarak veya elle geçerli enlem/boylam girin.");
    }
    const { error } = await createClient().from("harita_noktalari").insert({
      ad: f.ad, kategori: f.kategori,
      telefon: f.telefon || null, calisma_saatleri: f.calisma_saatleri || null,
      adres: f.adres || null, aciklama: f.aciklama || null,
      enlem, boylam,
    });
    setMesaj(error ? error.message : "Pin eklendi.");
    if (!error) { setF(bos); yenile(); }
  };
  const sil = async (id: string) => { if (confirm("Pin silinsin mi?")) { await createClient().from("harita_noktalari").delete().eq("id", id); yenile(); } };

  return (
    <>
      <form onSubmit={ekle} className={`${kart} space-y-2`}>
        <h2 className="font-bold text-lacivert">Yeni Harita Noktası</h2>
        <p className="text-xs text-slate-500">Haritaya dokunarak konumu seçin (varsayılan merkez: {BULGURLU_MERKEZ.lat}, {BULGURLU_MERKEZ.lng}).</p>
        <MapPicker enlem={enlem} boylam={boylam} onSec={(la, lo) => setF((p) => ({ ...p, enlem: la.toFixed(6), boylam: lo.toFixed(6) }))} />
        <div className="grid grid-cols-2 gap-2">
          <input className={girdi} placeholder="Enlem *" inputMode="decimal" value={f.enlem} onChange={(e) => setF({ ...f, enlem: e.target.value })} />
          <input className={girdi} placeholder="Boylam *" inputMode="decimal" value={f.boylam} onChange={(e) => setF({ ...f, boylam: e.target.value })} />
        </div>
        <input className={girdi} placeholder="Mekan adı *" required maxLength={70} value={f.ad} onChange={(e) => setF({ ...f, ad: e.target.value })} />
        <select className={girdi} value={f.kategori} onChange={(e) => setF({ ...f, kategori: e.target.value })}>
          {Object.entries(HARITA_KATEGORI).map(([k, v]) => <option key={k} value={k}>{v.etiket}</option>)}
        </select>
        <input className={girdi} type="tel" inputMode="numeric" maxLength={14} placeholder="Telefon (05XX XXX XX XX)" value={f.telefon} onChange={(e) => setF({ ...f, telefon: telefonMaskele(e.target.value) })} />
        <input className={girdi} placeholder="Çalışma saatleri (Hafta içi 08:00-17:00)" value={f.calisma_saatleri} onChange={(e) => setF({ ...f, calisma_saatleri: e.target.value })} />
        <input className={girdi} placeholder="Açık adres" value={f.adres} onChange={(e) => setF({ ...f, adres: e.target.value })} />
        <textarea className={girdi} placeholder="Açıklama" rows={2} value={f.aciklama} onChange={(e) => setF({ ...f, aciklama: e.target.value })} />
        <button className={btn}>Pin Ekle</button>
        {mesaj && <p className="text-sm text-lacivert">{mesaj}</p>}
      </form>
      {liste.map((n) => (
        <div key={n.id} className={`${kart} flex items-center justify-between`}>
          <div>
            <p className="font-semibold text-lacivert">{HARITA_KATEGORI[n.kategori]?.ikon} {n.ad}</p>
            <p className="text-xs text-slate-500">{HARITA_KATEGORI[n.kategori]?.etiket} · {n.enlem.toFixed(4)}, {n.boylam.toFixed(4)}</p>
          </div>
          <button onClick={() => sil(n.id)} className="text-acil"><Trash2 size={16} /></button>
        </div>
      ))}
    </>
  );
}

/* ---------------- MAHALLE HİKAYELERİ (24 SAAT) ---------------- */
function HikayelerBolum() {
  const [liste, yenile] = useListe<MahalleHikayesi>("mahalle_hikayeleri", "created_at");
  const [f, setF] = useState({ baslik: "", aciklama: "", telefon: "", whatsapp_no: "", link_url: "" });
  const [hemenYayinla, setHemenYayinla] = useState(true);
  const [dosya, setDosya] = useState<File | null>(null);
  const [mesaj, setMesaj] = useState("");
  const [mesgul, setMesgul] = useState(false);

  const yirmiDortSaatSonra = () => new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  const ekle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dosya) {
      setMesaj("Görsel seçmek zorunludur.");
      return;
    }
    setMesgul(true);
    setMesaj("");
    try {
      const sikisik = await gorselSikistir(dosya, 1080, 0.82);
      const uzanti = sikisik.name.split(".").pop() || "webp";
      const yol = `${crypto.randomUUID()}.${uzanti}`;
      const supabase = createClient();
      const { error: yukleHata } = await supabase.storage
        .from("hikaye-gorselleri")
        .upload(yol, sikisik, { contentType: sikisik.type || "image/webp" });
      if (yukleHata) throw yukleHata;

      const gorsel_url = supabase.storage
        .from("hikaye-gorselleri")
        .getPublicUrl(yol).data.publicUrl;

      const { error } = await supabase.from("mahalle_hikayeleri").insert({
        baslik: f.baslik.trim(),
        aciklama: f.aciklama.trim() || null,
        gorsel_url,
        telefon: f.telefon.trim() || null,
        whatsapp_no: f.whatsapp_no.trim() || null,
        link_url: f.link_url.trim() || null,
        onayli: hemenYayinla,
        yayin_bitis: hemenYayinla ? yirmiDortSaatSonra() : null,
      });
      if (error) throw error;

      setMesaj(hemenYayinla ? "Hikaye 24 saatliğine yayınlandı." : "Hikaye onaysız taslak olarak eklendi.");
      setF({ baslik: "", aciklama: "", telefon: "", whatsapp_no: "", link_url: "" });
      setDosya(null);
      yenile();
    } catch (err: any) {
      setMesaj(err?.message ?? "Hikaye eklenemedi.");
    }
    setMesgul(false);
  };

  const [duzenlenen, setDuzenlenen] = useState<MahalleHikayesi | null>(null);
  const [duzenForm, setDuzenForm] = useState({ baslik: "", aciklama: "", telefon: "", whatsapp_no: "" });
  const [duzenKaydediliyor, setDuzenKaydediliyor] = useState(false);

  const onayla = async (id: string) => {
    const { error } = await createClient()
      .from("mahalle_hikayeleri")
      .update({ onayli: true, yayin_bitis: yirmiDortSaatSonra() })
      .eq("id", id);
    if (error) setMesaj(error.message);
    yenile();
  };

  const duzenleAc = (h: MahalleHikayesi) => {
    setMesaj("");
    setDuzenlenen(h);
    setDuzenForm({
      baslik: h.baslik ?? "",
      aciklama: h.aciklama ?? "",
      telefon: h.telefon ? telefonMaskele(h.telefon) : "",
      whatsapp_no: h.whatsapp_no ? telefonMaskele(h.whatsapp_no) : "",
    });
  };

  const duzenlemeKaydet = async (onaylaDahil: boolean) => {
    if (!duzenlenen) return;
    setDuzenKaydediliyor(true);
    const guncelle: Record<string, unknown> = {
      baslik: duzenForm.baslik.trim(),
      aciklama: duzenForm.aciklama.trim() || null,
      telefon: duzenForm.telefon.trim() || null,
      whatsapp_no: duzenForm.whatsapp_no.trim() || null,
    };
    if (onaylaDahil) {
      guncelle.onayli = true;
      guncelle.yayin_bitis = yirmiDortSaatSonra();
    }
    const { error } = await createClient()
      .from("mahalle_hikayeleri")
      .update(guncelle)
      .eq("id", duzenlenen.id);
    setDuzenKaydediliyor(false);
    if (error) {
      setMesaj(error.message);
      return;
    }
    setDuzenlenen(null);
    yenile();
  };

  const sil = async (id: string) => {
    if (!confirm("Hikaye silinsin mi?")) return;
    await createClient().from("mahalle_hikayeleri").delete().eq("id", id);
    yenile();
  };

  const bekleyenler = liste.filter((h) => !h.onayli);
  const onaylilar = liste.filter((h) => h.onayli);

  return (
    <>
      <form onSubmit={ekle} className={`${kart} space-y-2.5`}>
        <h2 className="font-bold text-lacivert">Yeni Mahalle Hikayesi Ekle</h2>
        <div>
          <input
            className={girdi}
            placeholder="Başlık / İşletme adı *"
            required
            maxLength={70}
            value={f.baslik}
            onChange={(e) => setF({ ...f, baslik: e.target.value })}
          />
          <KarakterSayaci uzunluk={f.baslik.length} sinir={70} />
        </div>
        <div>
          <textarea
            className={girdi}
            placeholder="Kısa açıklama (opsiyonel)"
            rows={2}
            maxLength={400}
            value={f.aciklama}
            onChange={(e) => setF({ ...f, aciklama: e.target.value })}
          />
          <KarakterSayaci uzunluk={f.aciklama.length} sinir={400} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input
            className={girdi}
            type="tel"
            inputMode="numeric"
            maxLength={14}
            placeholder="Telefon (05XX XXX XX XX)"
            value={f.telefon}
            onChange={(e) => setF({ ...f, telefon: telefonMaskele(e.target.value) })}
          />
          <input
            className={girdi}
            type="tel"
            inputMode="numeric"
            maxLength={14}
            placeholder="WhatsApp (05XX XXX XX XX)"
            value={f.whatsapp_no}
            onChange={(e) => setF({ ...f, whatsapp_no: telefonMaskele(e.target.value) })}
          />
        </div>
        <input
          className={girdi}
          placeholder="Instagram / Web Linki"
          value={f.link_url}
          onChange={(e) => setF({ ...f, link_url: e.target.value })}
        />
        <input
          type="file"
          accept="image/*"
          className="text-xs"
          onChange={(e) => setDosya(e.target.files?.[0] ?? null)}
        />
        <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-lacivert">
          <input
            type="checkbox"
            className="h-4 w-4 accent-vurgu"
            checked={hemenYayinla}
            onChange={(e) => setHemenYayinla(e.target.checked)}
          />
          Doğrudan 24 Saat Yayınla (işaretlenmezse onaysız olarak kaydedilir)
        </label>
        <button disabled={mesgul} className={btn}>
          {mesgul ? "Yükleniyor…" : hemenYayinla ? "Yayınla (24 Saat)" : "Onaysız Ekle"}
        </button>
        {mesaj && <p className="text-sm text-lacivert">{mesaj}</p>}
      </form>

      <div>
        <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-lacivert">
          Onay Bekleyen Hikayeler ({bekleyenler.length})
        </h3>
        <div className="space-y-2.5">
          {bekleyenler.length === 0 && <p className="text-sm text-slate-500">Onay bekleyen hikaye yok.</p>}
          {bekleyenler.map((h) => (
            <div key={h.id} className={`${kart} flex gap-3`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={h.gorsel_url} alt={h.baslik} className="h-20 w-14 shrink-0 rounded-lg border border-slate-200 object-cover" />
              <div className="min-w-0 flex-1">
                <p className="min-w-0 w-full break-words [overflow-wrap:anywhere] text-sm font-bold text-lacivert">{h.baslik}</p>
                {h.aciklama && <p className="min-w-0 w-full whitespace-pre-line break-words [overflow-wrap:anywhere] text-xs text-slate-600">{h.aciklama}</p>}
                <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[11px] text-slate-400">
                  {h.telefon && <span className="shrink-0 whitespace-nowrap">{h.telefon}</span>}
                  {h.whatsapp_no && <span className="shrink-0 whitespace-nowrap">{h.whatsapp_no}</span>}
                  {h.link_url && <span className="min-w-0 break-words [overflow-wrap:anywhere]">{h.link_url}</span>}
                  {!h.telefon && !h.whatsapp_no && !h.link_url && <span>Ek iletişim yok</span>}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    onClick={() => onayla(h.id)}
                    className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1 text-[11px] font-bold text-white active:scale-95"
                  >
                    <Check size={12} /> Onayla (24 Saat Yayınla)
                  </button>
                  <button
                    type="button"
                    onClick={() => duzenleAc(h)}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-lacivert active:scale-95"
                  >
                    <Edit3 size={12} /> Düzenle
                  </button>
                  <button
                    onClick={() => sil(h.id)}
                    className="inline-flex items-center gap-1 rounded-md bg-acil px-2.5 py-1 text-[11px] font-bold text-white active:scale-95"
                  >
                    <X size={12} /> Reddet / Sil
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-lacivert">
          Onaylı / Yayınlanan Hikayeler ({onaylilar.length})
        </h3>
        <div className="space-y-2.5">
          {onaylilar.length === 0 && <p className="text-sm text-slate-500">Onaylı hikaye yok.</p>}
          {onaylilar.map((h) => {
            const sure = kalanSureMetni(h.yayin_bitis);
            const doldu = sure === "Süresi doldu";
            return (
              <div key={h.id} className={`${kart} flex items-start gap-3 ${doldu ? "opacity-65" : ""}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={h.gorsel_url} alt={h.baslik} className="h-16 w-12 shrink-0 rounded-lg border border-slate-200 object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="min-w-0 w-full break-words [overflow-wrap:anywhere] text-sm font-bold text-lacivert">{h.baslik}</p>
                  {h.aciklama && (
                    <p className="mt-0.5 min-w-0 w-full whitespace-pre-line break-words [overflow-wrap:anywhere] text-xs text-slate-600">
                      {h.aciklama}
                    </p>
                  )}
                  <p className={`mt-0.5 flex items-center gap-1 text-[11px] font-semibold ${doldu ? "text-acil" : "text-orange-700"}`}>
                    <Clock size={11} /> {sure}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => onayla(h.id)}
                      className="shrink-0 rounded-lg bg-gumus px-2.5 py-1 text-[11px] font-semibold text-lacivert"
                    >
                      +24 Sa Uzat
                    </button>
                    <button
                      type="button"
                      onClick={() => duzenleAc(h)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-lacivert"
                    >
                      <Edit3 size={12} /> Düzenle
                    </button>
                    <button onClick={() => sil(h.id)} className="ml-auto shrink-0 text-acil"><Trash2 size={16} /></button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {duzenlenen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-3 sm:items-center"
          onClick={() => !duzenKaydediliyor && setDuzenlenen(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="min-w-0 text-base font-bold text-lacivert">Hikayeyi Düzenle</h3>
              <button
                type="button"
                disabled={duzenKaydediliyor}
                onClick={() => setDuzenlenen(null)}
                className="shrink-0 rounded-full bg-gumus p-1.5 text-lacivert"
                aria-label="Kapat"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Başlık</label>
                <input
                  className={girdi}
                  maxLength={70}
                  required
                  value={duzenForm.baslik}
                  onChange={(e) => setDuzenForm({ ...duzenForm, baslik: e.target.value })}
                />
                <KarakterSayaci uzunluk={duzenForm.baslik.length} sinir={70} />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Kısa Açıklama</label>
                <textarea
                  className={girdi}
                  rows={3}
                  maxLength={400}
                  value={duzenForm.aciklama}
                  onChange={(e) => setDuzenForm({ ...duzenForm, aciklama: e.target.value })}
                />
                <KarakterSayaci uzunluk={duzenForm.aciklama.length} sinir={400} />
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Telefon</label>
                  <input
                    className={girdi}
                    type="tel"
                    inputMode="numeric"
                    maxLength={14}
                    placeholder="Telefon (05XX XXX XX XX)"
                    value={duzenForm.telefon}
                    onChange={(e) => setDuzenForm({ ...duzenForm, telefon: telefonMaskele(e.target.value) })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">WhatsApp No</label>
                  <input
                    className={girdi}
                    type="tel"
                    inputMode="numeric"
                    maxLength={14}
                    placeholder="WhatsApp (05XX XXX XX XX)"
                    value={duzenForm.whatsapp_no}
                    onChange={(e) => setDuzenForm({ ...duzenForm, whatsapp_no: telefonMaskele(e.target.value) })}
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  disabled={duzenKaydediliyor || !duzenForm.baslik.trim()}
                  onClick={() => duzenlemeKaydet(false)}
                  className="min-w-0 flex-1 whitespace-nowrap rounded-lg bg-lacivert px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
                >
                  {duzenKaydediliyor ? "Kaydediliyor…" : "Kaydet"}
                </button>
                <button
                  type="button"
                  disabled={duzenKaydediliyor || !duzenForm.baslik.trim()}
                  onClick={() => duzenlemeKaydet(true)}
                  className="min-w-0 flex-1 whitespace-nowrap rounded-lg bg-green-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
                >
                  {duzenKaydediliyor ? "Kaydediliyor…" : "Kaydet ve Onayla"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/* ---------------- HABERLER ---------------- */
function HaberlerBolum() {
  const [liste, yenile] = useListe<NeighborhoodNews>("neighborhood_news", "created_at");
  const bos = {
    title: "",
    category: "GÜNDEM" as HaberKategorisi,
    summary: "",
    content: "",
    image_url: "",
    external_link: "",
    sort_order: 1,
  };
  const [duzenleId, setDuzenleId] = useState<string | null>(null);
  const [f, setF] = useState(bos);
  const [dosya, setDosya] = useState<File | null>(null);
  const [mesaj, setMesaj] = useState("");
  const [mesgul, setMesgul] = useState(false);

  const aktifSayi = liste.filter((h) => h.is_active).length;

  const sifirla = () => {
    setDuzenleId(null);
    setF(bos);
    setDosya(null);
  };

  const kaydet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.title.trim()) {
      setMesaj("Başlık zorunludur.");
      return;
    }
    setMesgul(true);
    setMesaj("");
    try {
      let gorselUrl = f.image_url.trim() || null;
      if (dosya) {
        const sikisik = await gorselSikistir(dosya, 1280, 0.85);
        gorselUrl = await gorselYukle("duyuru-gorselleri", sikisik);
      }

      const payload = {
        title: f.title.trim(),
        category: f.category,
        summary: f.summary.trim() || null,
        content: f.content.trim() || null,
        image_url: gorselUrl,
        external_link: f.external_link.trim() || null,
        sort_order: Number(f.sort_order) || 1,
      };

      const db = createClient();
      if (duzenleId) {
        const { error } = await db.from("neighborhood_news").update(payload).eq("id", duzenleId);
        if (error) throw error;
        setMesaj("Haber güncellendi.");
      } else {
        const { error } = await db.from("neighborhood_news").insert({ ...payload, is_active: true });
        if (error) throw error;
        setMesaj("Haber yayınlandı.");
      }
      sifirla();
      yenile();
    } catch (err: any) {
      setMesaj(err?.message ?? "Haber kaydedilemedi.");
    } finally {
      setMesgul(false);
    }
  };

  const durumDegistir = async (id: string, is_active: boolean) => {
    await createClient().from("neighborhood_news").update({ is_active }).eq("id", id);
    yenile();
  };

  const sil = async (id: string) => {
    if (!confirm("Bu haber silinsin mi?")) return;
    await createClient().from("neighborhood_news").delete().eq("id", id);
    if (duzenleId === id) sifirla();
    yenile();
  };

  const duzenle = (h: NeighborhoodNews) => {
    setDuzenleId(h.id);
    setF({
      title: h.title,
      category: h.category,
      summary: h.summary ?? "",
      content: h.content ?? "",
      image_url: h.image_url ?? "",
      external_link: h.external_link ?? "",
      sort_order: h.sort_order ?? 1,
    });
    setDosya(null);
    setMesaj("");
  };

  return (
    <>
      <div className="space-y-1.5 rounded-xl border border-slate-200/80 bg-white px-3 py-2.5 text-xs text-slate-600">
        <p>
          Ana sayfa vitrininde önce sizin eklediğiniz aktif haberler, kalan slotlar (toplam en fazla <strong className="text-lacivert">5 adet</strong>) ise{" "}
          <strong className="text-emerald-700">Üsküdar Belediyesi (uskudar.bel.tr)</strong> güncel haberlerinden otomatik doldurulur.
        </p>
        <p className="text-[11px] text-slate-500">
          Şu an manuel aktif haber: <strong className="text-vurgu">{aktifSayi}</strong> · Otomatik belediye slotu:{" "}
          <strong className="text-emerald-700">{Math.max(0, 5 - aktifSayi)}</strong>
        </p>
      </div>

      <form onSubmit={kaydet} className={`${kart} space-y-2.5`}>
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-1.5 font-bold text-lacivert">
            <Newspaper size={16} className="text-vurgu" />
            {duzenleId ? "Haberi Düzenle" : "Yeni Mahalle Haberi"}
          </h2>
          {duzenleId && (
            <button type="button" onClick={sifirla} className="text-xs font-semibold text-slate-500 underline">
              İptal
            </button>
          )}
        </div>

        <div>
          <input
            className={girdi}
            placeholder="Haber başlığı *"
            required
            maxLength={70}
            value={f.title}
            onChange={(e) => setF({ ...f, title: e.target.value })}
          />
          <KarakterSayaci uzunluk={f.title.length} sinir={70} />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <select
            className={girdi}
            value={f.category}
            onChange={(e) => setF({ ...f, category: e.target.value as HaberKategorisi })}
          >
            <option value="GÜNDEM">GÜNDEM</option>
            <option value="ÖNEMLİ">ÖNEMLİ</option>
            <option value="ETKİNLİK">ETKİNLİK</option>
            <option value="BELEDİYE">BELEDİYE</option>
          </select>
          <input
            type="number"
            min={1}
            className={girdi}
            placeholder="Sıra no"
            value={f.sort_order}
            onChange={(e) => setF({ ...f, sort_order: Number(e.target.value) })}
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-slate-600">Kapak Görseli Yükle (opsiyonel)</label>
          <input
            type="file"
            accept="image/*"
            className="block w-full text-xs text-slate-600"
            onChange={(e) => setDosya(e.target.files?.[0] ?? null)}
          />
          <input
            className={girdi}
            placeholder="veya Görsel URL yapıştır (opsiyonel)"
            value={f.image_url}
            onChange={(e) => setF({ ...f, image_url: e.target.value })}
          />
        </div>

        <div>
          <textarea
            className={girdi}
            rows={2}
            maxLength={400}
            placeholder="Kısa özet (Hero kartında görünecek 1-2 cümle)"
            value={f.summary}
            onChange={(e) => setF({ ...f, summary: e.target.value })}
          />
          <KarakterSayaci uzunluk={f.summary.length} sinir={400} />
        </div>

        <div>
          <textarea
            className={girdi}
            rows={4}
            maxLength={400}
            placeholder="Haber detayı / tam metin (tıklandığında modalda açılır)"
            value={f.content}
            onChange={(e) => setF({ ...f, content: e.target.value })}
          />
          <KarakterSayaci uzunluk={f.content.length} sinir={400} />
        </div>

        <input
          className={girdi}
          placeholder="Dış bağlantı linki (opsiyonel, https://...)"
          value={f.external_link}
          onChange={(e) => setF({ ...f, external_link: e.target.value })}
        />

        <button disabled={mesgul} className={`${btn} w-full`}>
          {mesgul ? "Yükleniyor…" : duzenleId ? "Değişiklikleri Kaydet" : "Haberi Yayınla"}
        </button>
        {mesaj && <p className="text-xs font-semibold text-lacivert">{mesaj}</p>}
      </form>

      <div className="space-y-2.5">
        {liste.length === 0 && <p className="text-sm text-slate-500">Henüz haber eklenmemiş.</p>}
        {liste.map((h) => (
          <div key={h.id} className={`${kart} flex items-start gap-3`}>
            {h.image_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={h.image_url} alt={h.title} className="h-16 w-16 shrink-0 rounded-xl border border-slate-200 object-cover" />
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-lacivert text-white">
                <Newspaper size={20} />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded-full bg-vurgu/10 px-2 py-0.5 text-[10px] font-bold text-vurgu">
                  {h.category}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    h.is_active ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {h.is_active ? "Aktif" : "Pasif"}
                </span>
              </div>
              <p className="mt-1 min-w-0 w-full break-words [overflow-wrap:anywhere] text-sm font-bold text-lacivert">{h.title}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => duzenle(h)}
                  className="inline-flex items-center gap-1 rounded-lg bg-gumus px-2.5 py-1 font-semibold text-lacivert"
                >
                  <Edit3 size={12} /> Düzenle
                </button>
                <button
                  type="button"
                  onClick={() => durumDegistir(h.id, !h.is_active)}
                  className="rounded-lg bg-slate-100 px-2.5 py-1 font-semibold text-slate-700"
                >
                  {h.is_active ? "Pasifleştir" : "Aktifleştir"}
                </button>
                <button
                  type="button"
                  onClick={() => sil(h.id)}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold text-acil hover:bg-red-50"
                >
                  <Trash2 size={13} /> Sil
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

/* ---------------- UYGULAMA GÜNCELLEMELERİ ---------------- */
function UygulamaGuncellemeleri() {
  const [liste, yenile] = useListe<AppUpdate>("app_updates", "created_at");
  const [duzenleId, setDuzenleId] = useState<string | null>(null);
  const [version, setVersion] = useState("");
  const [title, setTitle] = useState("");
  const [maddeler, setMaddeler] = useState<string[]>([""]);
  const [mesaj, setMesaj] = useState("");
  const [mesgul, setMesgul] = useState(false);

  const aktifSurum = liste.find((u) => u.is_active);

  const formuSifirla = () => {
    setDuzenleId(null);
    setVersion("");
    setTitle("");
    setMaddeler([""]);
  };

  const maddeDegistir = (idx: number, val: string) => {
    setMaddeler((prev) => prev.map((m, i) => (i === idx ? val : m)));
  };

  const maddeSil = (idx: number) => {
    setMaddeler((prev) => (prev.length <= 1 ? [""] : prev.filter((_, i) => i !== idx)));
  };

  const yayinla = async (e: React.FormEvent) => {
    e.preventDefault();
    const temizSurum = version.trim();
    const temizBaslik = title.trim();
    const temizMaddeler = maddeler.map((m) => m.trim()).filter(Boolean);
    if (!temizSurum || !temizBaslik) {
      setMesaj("Sürüm numarası ve başlık zorunludur.");
      return;
    }
    if (!temizMaddeler.length) {
      setMesaj("En az bir yenilik maddesi ekleyin.");
      return;
    }

    setMesgul(true);
    setMesaj("");
    try {
      const db = createClient();
      if (duzenleId) {
        const { error } = await db
          .from("app_updates")
          .update({ version: temizSurum, title: temizBaslik, features: temizMaddeler })
          .eq("id", duzenleId);
        if (error) throw error;
        setMesaj("Güncelleme kaydı güncellendi.");
      } else {
        const { error: pasifHata } = await db
          .from("app_updates")
          .update({ is_active: false })
          .eq("is_active", true);
        if (pasifHata) throw pasifHata;

        const { error } = await db.from("app_updates").insert({
          version: temizSurum,
          title: temizBaslik,
          features: temizMaddeler,
          is_active: true,
        });
        if (error) throw error;
        setMesaj(`"${temizSurum}" sürümü yayınlandı ve aktif edildi.`);
      }
      formuSifirla();
      yenile();
    } catch (err: any) {
      setMesaj(err?.message ?? "İşlem başarısız.");
    } finally {
      setMesgul(false);
    }
  };

  const aktifEt = async (id: string) => {
    setMesaj("");
    try {
      const db = createClient();
      const { error: pasifHata } = await db
        .from("app_updates")
        .update({ is_active: false })
        .eq("is_active", true);
      if (pasifHata) throw pasifHata;
      const { error } = await db.from("app_updates").update({ is_active: true }).eq("id", id);
      if (error) throw error;
      setMesaj("Seçili sürüm aktif edildi.");
      yenile();
    } catch (err: any) {
      setMesaj(err?.message ?? "Aktifleştirilemedi.");
    }
  };

  const sil = async (id: string) => {
    if (!confirm("Bu sürüm kaydı silinsin mi?")) return;
    await createClient().from("app_updates").delete().eq("id", id);
    if (duzenleId === id) formuSifirla();
    yenile();
  };

  const duzenlemeyeAl = (u: AppUpdate) => {
    setDuzenleId(u.id);
    setVersion(u.version);
    setTitle(u.title);
    setMaddeler(Array.isArray(u.features) && u.features.length ? u.features : [""]);
    setMesaj("");
  };

  return (
    <>
      <form onSubmit={yayinla} className={`${kart} space-y-3`}>
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-1.5 font-bold text-lacivert">
            <Sparkles size={16} className="text-vurgu" />
            {duzenleId ? "Güncellemeyi Düzenle" : "Yeni Uygulama Güncellemesi Yayınla"}
          </h2>
          {duzenleId && (
            <button type="button" onClick={formuSifirla} className="text-xs font-semibold text-slate-500 underline">
              İptal
            </button>
          )}
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Sürüm Numarası *</label>
          <input
            className={girdi}
            placeholder="örn. 1.3.0, 1.4.5 veya v2.0"
            required
            value={version}
            onChange={(e) => setVersion(e.target.value)}
          />
          <p className="mt-1 text-[11px] text-slate-500">
            Mevcut aktif sürüm:{" "}
            <strong className="text-lacivert">{aktifSurum ? aktifSurum.version : "Henüz aktif sürüm yok"}</strong>
          </p>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Güncelleme Başlığı *</label>
          <input
            className={girdi}
            placeholder="örn. Yeni Özellikler Yayında!"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-xs font-semibold text-slate-600">Yenilik Maddeleri *</label>
            <button
              type="button"
              onClick={() => setMaddeler((prev) => [...prev, ""])}
              className="inline-flex items-center gap-1 rounded-full bg-gumus px-2.5 py-1 text-[11px] font-bold text-lacivert hover:bg-gumus-koyu"
            >
              <Plus size={12} /> Madde Ekle
            </button>
          </div>
          <div className="space-y-2">
            {maddeler.map((m, idx) => (
              <div key={idx} className="flex items-center gap-1.5">
                <input
                  className={girdi}
                  placeholder={`${idx + 1}. yenilik maddesi...`}
                  value={m}
                  onChange={(e) => maddeDegistir(idx, e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => maddeSil(idx)}
                  aria-label="Maddeyi kaldır"
                  className="shrink-0 rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-acil"
                >
                  <X size={15} />
                </button>
              </div>
            ))}
          </div>
        </div>

        <button disabled={mesgul} className={`${btn} w-full`}>
          {mesgul ? "Kaydediliyor…" : duzenleId ? "Değişiklikleri Kaydet" : "Güncellemeyi Yayınla"}
        </button>
        {mesaj && <p className="text-xs font-semibold text-lacivert">{mesaj}</p>}
      </form>

      <div>
        <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-lacivert">
          Geçmiş Yayınlanan Sürümler ({liste.length})
        </h3>
        <div className="space-y-2.5">
          {liste.length === 0 && <p className="text-sm text-slate-500">Henüz yayınlanan güncelleme yok.</p>}
          {liste.map((u) => (
            <div key={u.id} className={`${kart} space-y-2`}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-lacivert px-2.5 py-0.5 text-[11px] font-bold text-white">
                      {u.version}
                    </span>
                    {u.is_active && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800">
                        <CheckCircle2 size={10} /> AKTİF
                      </span>
                    )}
                    <span className="text-[11px] text-slate-400">
                      {new Intl.DateTimeFormat("tr-TR", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      }).format(new Date(u.created_at))}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-bold text-lacivert">{u.title}</p>
                  {Array.isArray(u.features) && u.features.length > 0 && (
                    <ul className="mt-1 space-y-0.5 text-xs text-slate-600">
                      {u.features.map((f, i) => (
                        <li key={i} className="truncate">• {f}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-2 text-xs">
                <button
                  type="button"
                  onClick={() => duzenlemeyeAl(u)}
                  className="inline-flex items-center gap-1 rounded-lg bg-gumus px-2.5 py-1 font-semibold text-lacivert"
                >
                  <Edit3 size={12} /> Düzenle
                </button>
                {!u.is_active && (
                  <button
                    type="button"
                    onClick={() => aktifEt(u.id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 font-semibold text-white"
                  >
                    <Check size={12} /> Tekrar Aktif Et
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => sil(u.id)}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold text-acil hover:bg-red-50"
                >
                  <Trash2 size={13} /> Sil
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

/* ---------------- ÖNEMLİ NOKTALAR (OVERPASS + MANUEL) ---------------- */
function OnemliNoktalarBolum() {
  const [liste, yenile] = useListe<ImportantPlace>("important_places", "name", true);
  const bos = {
    name: "",
    category: "ECZANE" as ImportantPlaceCategory,
    address: "",
    phone: "",
    lat: "",
    lng: "",
  };
  const [duzenleId, setDuzenleId] = useState<string | null>(null);
  const [f, setF] = useState(bos);
  const [mesaj, setMesaj] = useState("");
  const [otoYukleniyor, setOtoYukleniyor] = useState(false);

  const enlem = f.lat === "" ? null : Number(f.lat);
  const boylam = f.lng === "" ? null : Number(f.lng);

  const sifirla = () => {
    setDuzenleId(null);
    setF(bos);
  };

  const otomatikCek = async () => {
    setOtoYukleniyor(true);
    setMesaj("");
    try {
      const r = await fetch("/api/import-mahalle-places", { method: "POST" });
      const j = await r.json();
      if (!r.ok) {
        setMesaj(j.error ?? "Otomatik çekim başarısız.");
      } else {
        setMesaj(`Tamamlandı: ${j.eklenen} yeni nokta eklendi (toplam ${j.taranan} OSM kaydı tarandı).`);
        yenile();
      }
    } catch {
      setMesaj("Ağ hatası nedeniyle noktalar çekilemedi.");
    } finally {
      setOtoYukleniyor(false);
    }
  };

  const kaydet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.name.trim() || enlem == null || boylam == null || Number.isNaN(enlem) || Number.isNaN(boylam)) {
      setMesaj("Ad ve geçerli enlem/boylam zorunludur.");
      return;
    }

    const payload = {
      name: f.name.trim(),
      category: f.category,
      address: f.address.trim() || null,
      phone: f.phone.trim() || null,
      lat: enlem,
      lng: boylam,
    };

    const db = createClient();
    const { error } = duzenleId
      ? await db.from("important_places").update(payload).eq("id", duzenleId)
      : await db.from("important_places").insert({ ...payload, is_active: true });

    if (error) {
      setMesaj(error.message);
      return;
    }

    setMesaj(duzenleId ? "Nokta güncellendi." : "Yeni nokta eklendi.");
    sifirla();
    yenile();
  };

  const aktifDegistir = async (id: string, is_active: boolean) => {
    await createClient().from("important_places").update({ is_active }).eq("id", id);
    yenile();
  };

  const nobetciYap = async (id: string, mevcutNobetci: boolean) => {
    setMesaj("");
    const db = createClient();
    await db.from("important_places").update({ is_on_duty: false }).eq("category", "ECZANE");
    if (!mevcutNobetci) {
      const { error } = await db
        .from("important_places")
        .update({ is_on_duty: true, is_active: true })
        .eq("id", id);
      if (error) {
        setMesaj(error.message);
        return;
      }
      setMesaj("Seçili eczane bugünün nöbetçi eczanesi olarak işaretlendi.");
    } else {
      setMesaj("Nöbetçi işareti kaldırıldı.");
    }
    yenile();
  };

  const sil = async (id: string) => {
    if (!confirm("Bu nokta silinsin mi?")) return;
    await createClient().from("important_places").delete().eq("id", id);
    if (duzenleId === id) sifirla();
    yenile();
  };

  const duzenle = (p: ImportantPlace) => {
    setDuzenleId(p.id);
    setF({
      name: p.name,
      category: p.category,
      address: p.address ?? "",
      phone: p.phone ?? "",
      lat: String(p.lat),
      lng: String(p.lng),
    });
    setMesaj("");
  };

  return (
    <>
      <div className={`${kart} space-y-2`}>
        <button
          type="button"
          onClick={otomatikCek}
          disabled={otoYukleniyor}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-lacivert px-4 py-2.5 text-xs font-bold text-white transition active:scale-95 disabled:opacity-60"
        >
          <Download size={15} />
          {otoYukleniyor
            ? "OpenStreetMap'ten Çekiliyor…"
            : "Bulgurlu Noktalarını Otomatik Çek (Eczane, Sağlık Ocağı, Benzinlik)"}
        </button>
        <p className="text-[11px] text-slate-500">
          Bulgurlu merkezli 2 km yarıçaptaki noktalar Overpass API üzerinden çekilir; mükerrer kayıtlar otomatik elenir.
        </p>
        {mesaj && <p className="text-xs font-semibold text-lacivert">{mesaj}</p>}
      </div>

      <form onSubmit={kaydet} className={`${kart} space-y-2`}>
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-1.5 font-bold text-lacivert">
            <MapPin size={15} className="text-vurgu" />
            {duzenleId ? "Noktayı Düzenle" : "Manuel Önemli Nokta Ekle"}
          </h2>
          {duzenleId && (
            <button type="button" onClick={sifirla} className="text-xs font-semibold text-slate-500 underline">
              İptal
            </button>
          )}
        </div>

        <div>
          <input
            className={girdi}
            placeholder="Yer adı * (örn. Bulgurlu Aile Sağlığı Merkezi)"
            required
            maxLength={70}
            value={f.name}
            onChange={(e) => setF({ ...f, name: e.target.value })}
          />
          <KarakterSayaci uzunluk={f.name.length} sinir={70} />
        </div>
        <select
          className={girdi}
          value={f.category}
          onChange={(e) => setF({ ...f, category: e.target.value as ImportantPlaceCategory })}
        >
          <option value="ECZANE">Eczane</option>
          <option value="SAGLIK_OCAGI">Sağlık Ocağı</option>
          <option value="BENZINLIK">Benzinlik</option>
          <option value="MUHTARLIK">Muhtarlık / Kamu</option>
        </select>
        <input
          className={girdi}
          placeholder="Açık adres (opsiyonel)"
          value={f.address}
          onChange={(e) => setF({ ...f, address: e.target.value })}
        />
        <input
          className={girdi}
          type="tel"
          inputMode="numeric"
          maxLength={14}
          placeholder="Telefon (05XX XXX XX XX)"
          value={f.phone}
          onChange={(e) => setF({ ...f, phone: telefonMaskele(e.target.value) })}
        />

        <MapPicker
          enlem={enlem != null && !Number.isNaN(enlem) ? enlem : null}
          boylam={boylam != null && !Number.isNaN(boylam) ? boylam : null}
          onSec={(lat, lng) => setF((prev) => ({ ...prev, lat: lat.toFixed(6), lng: lng.toFixed(6) }))}
          yukseklik="h-52"
        />

        <div className="grid grid-cols-2 gap-2">
          <input
            className={girdi}
            placeholder="Enlem *"
            required
            value={f.lat}
            onChange={(e) => setF({ ...f, lat: e.target.value })}
          />
          <input
            className={girdi}
            placeholder="Boylam *"
            required
            value={f.lng}
            onChange={(e) => setF({ ...f, lng: e.target.value })}
          />
        </div>

        <button className={`${btn} w-full`}>
          {duzenleId ? "Değişiklikleri Kaydet" : "Noktayı Ekle"}
        </button>
      </form>

      <div className="space-y-2">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-lacivert">
          Kayıtlı Sabit Noktalar ({liste.length})
        </h3>
        {liste.length === 0 && <p className="text-sm text-slate-500">Henüz kayıtlı nokta yok.</p>}
        {liste.map((p) => {
          const b = IMPORTANT_PLACE_BILGI[p.category] ?? IMPORTANT_PLACE_BILGI.MUHTARLIK;
          return (
            <div key={p.id} className={`${kart} flex items-start justify-between gap-2`}>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${b.rozet}`}>
                    {b.etiket}
                  </span>
                  {!p.is_active && (
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500">
                      Pasif
                    </span>
                  )}
                </div>
                <p className="mt-1 min-w-0 w-full break-words [overflow-wrap:anywhere] text-sm font-bold text-lacivert">{p.name}</p>
                {p.address && <p className="min-w-0 w-full break-words [overflow-wrap:anywhere] text-xs text-slate-500">{p.address}</p>}
                {p.phone && <p className="mt-0.5 shrink-0 whitespace-nowrap text-xs font-medium text-slate-600">{p.phone}</p>}
              </div>
              <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5 text-xs">
                {p.category === "ECZANE" && (
                  <button
                    type="button"
                    onClick={() => nobetciYap(p.id, Boolean(p.is_on_duty))}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                      p.is_on_duty
                        ? "bg-red-600 text-white"
                        : "border border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                    }`}
                  >
                    {p.is_on_duty ? "Nöbetçi ✓" : "Nöbetçi Yap"}
                  </button>
                )}
                <button
                  type="button"
                  role="switch"
                  aria-checked={p.is_active}
                  onClick={() => aktifDegistir(p.id, !p.is_active)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                    p.is_active
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-200 text-slate-600"
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      p.is_active ? "bg-white" : "bg-slate-500"
                    }`}
                  />
                  {p.is_active ? "Aktif" : "Pasif"}
                </button>
                <button
                  type="button"
                  onClick={() => duzenle(p)}
                  className="rounded-lg bg-gumus px-2 py-1 font-semibold text-lacivert"
                >
                  Düzenle
                </button>
                <button type="button" onClick={() => sil(p.id)} className="text-acil">
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

/* ---------------- ŞİKAYET & ÖNERİLER ---------------- */
function GeriBildirimlerBolum({ onDegisim }: { onDegisim?: () => void }) {
  const [liste, yenile] = useListe<GeriBildirim>("geri_bildirimler", "created_at");
  const [buyukGorsel, setBuyukGorsel] = useState<string | null>(null);

  const bekleyenSayisi = liste.filter((g) => g.durum !== "cozuldu" && !g.okundu).length;

  const durumDegistir = async (id: string, cozuldu: boolean) => {
    const db = createClient();
    const { error } = await db
      .from("geri_bildirimler")
      .update({ okundu: cozuldu, durum: cozuldu ? "cozuldu" : "bekliyor" })
      .eq("id", id);
    if (error) {
      await db.from("geri_bildirimler").update({ okundu: cozuldu }).eq("id", id);
    }
    await yenile();
    onDegisim?.();
  };

  const sil = async (id: string) => {
    if (!confirm("Bu geri bildirim silinsin mi?")) return;
    await createClient().from("geri_bildirimler").delete().eq("id", id);
    await yenile();
    onDegisim?.();
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-lacivert">
            Şikayet &amp; Öneriler
          </h2>
          {bekleyenSayisi > 0 && (
            <span className="inline-flex items-center rounded-full bg-red-600 px-2 py-0.5 text-[11px] font-bold text-white">
              {bekleyenSayisi} yeni
            </span>
          )}
        </div>
        <span className="text-xs text-slate-500">Toplam {liste.length}</span>
      </div>

      {liste.length === 0 && (
        <p className="text-sm text-slate-500">Henüz şikayet veya öneri gönderilmedi.</p>
      )}

      {liste.map((g) => {
        const sikayetMi = g.tur === "sikayet";
        const cozulduMu = g.durum === "cozuldu" || Boolean(g.okundu);
        return (
          <div
            key={g.id}
            className={`${kart} space-y-2.5 ${cozulduMu ? "opacity-75" : ""}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                    sikayetMi
                      ? "border-red-200 bg-red-100 text-red-700"
                      : "border-sky-200 bg-sky-100 text-sky-700"
                  }`}
                >
                  {sikayetMi ? "Şikayet" : "Öneri"}
                </span>
                {cozulduMu && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                    <CheckCircle2 size={11} /> İncelendi / Çözüldü
                  </span>
                )}
              </div>
              <span className="text-[11px] text-slate-400">
                {new Date(g.created_at).toLocaleString("tr-TR", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            </div>

            <p className="min-w-0 w-full whitespace-pre-line break-words [overflow-wrap:anywhere] text-sm text-slate-800">
              {g.mesaj}
            </p>

            {g.gorsel_url && (
              <button
                type="button"
                onClick={() => setBuyukGorsel(g.gorsel_url)}
                className="inline-block overflow-hidden rounded-xl border border-slate-200"
                title="Fotoğrafı büyüt"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={g.gorsel_url}
                  alt="Geri bildirim görseli"
                  className="h-24 w-24 object-cover transition hover:opacity-90"
                />
              </button>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => durumDegistir(g.id, !cozulduMu)}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                  cozulduMu
                    ? "border border-slate-200 bg-white text-slate-600"
                    : "bg-emerald-600 text-white"
                }`}
              >
                <Check size={13} />
                {cozulduMu ? "Bekliyor Yap" : "İncelendi / Çözüldü"}
              </button>
              <button
                type="button"
                onClick={() => sil(g.id)}
                className="ml-auto inline-flex items-center gap-1 rounded-lg bg-acil/10 px-2.5 py-1.5 text-xs font-semibold text-acil"
              >
                <Trash2 size={13} /> Sil
              </button>
            </div>
          </div>
        );
      })}

      {buyukGorsel && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setBuyukGorsel(null)}
        >
          <div className="relative max-h-[90vh] max-w-lg" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setBuyukGorsel(null)}
              aria-label="Kapat"
              className="absolute -right-2 -top-2 rounded-full bg-white p-1.5 text-lacivert shadow-lg"
            >
              <X size={16} />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={buyukGorsel}
              alt="Büyük görsel"
              className="max-h-[85vh] w-auto rounded-2xl object-contain shadow-2xl"
            />
          </div>
        </div>
      )}
    </div>
  );
}
