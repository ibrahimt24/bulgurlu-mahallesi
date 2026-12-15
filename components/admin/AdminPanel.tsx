"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { LogOut, Trash2, Check, X, Bell } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import AdminOzet, { IhbarKarti } from "./AdminOzet";
import {
  bugunIstanbul, ESNAF_ETIKET, KATEGORI_ETIKET, MAHALLELER,
  HARITA_KATEGORI, BULGURLU_MERKEZ,
  type Duyuru, type Esnaf, type HaritaNoktasi, type Ihbar, type NobetciEczane, type Sponsor,
} from "@/lib/types";

const MapPicker = dynamic(() => import("@/components/map/MapPicker"), {
  ssr: false,
  loading: () => <div className="flex h-64 items-center justify-center rounded-xl bg-gumus-koyu text-sm text-slate-500">Harita yükleniyor…</div>,
});

type Sekme = "ozet" | "duyurular" | "ihbarlar" | "eczaneler" | "esnaf" | "sponsorlar" | "harita";
const SEKMELER: [Sekme, string][] = [
  ["ozet", "Özet"], ["duyurular", "Duyurular"], ["ihbarlar", "İhbarlar"], ["eczaneler", "Eczaneler"],
  ["esnaf", "Esnaf"], ["sponsorlar", "Sponsorlar"], ["harita", "Harita Noktaları"],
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
          <button key={k} onClick={() => setSekme(k)} className={`whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-semibold ${sekme === k ? "bg-vurgu text-white" : "bg-white text-lacivert"}`}>{ad}</button>
        ))}
      </nav>
      <div className="space-y-4 p-4">
        {sekme === "ozet" && <AdminOzet git={setSekme} />}
        {sekme === "duyurular" && <Duyurular />}
        {sekme === "ihbarlar" && <Ihbarlar />}
        {sekme === "eczaneler" && <Eczaneler />}
        {sekme === "esnaf" && <EsnafBolum />}
        {sekme === "sponsorlar" && <Sponsorlar />}
        {sekme === "harita" && <HaritaNoktalari />}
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
  const [push, setPush] = useState(true);
  const [mesaj, setMesaj] = useState("");
  const [mesgul, setMesgul] = useState(false);

  const ekle = async (e: React.FormEvent) => {
    e.preventDefault();
    setMesgul(true); setMesaj("");
    try {
      const gorsel_url = dosya ? await gorselYukle("duyuru-gorselleri", dosya) : null;
      const { data, error } = await createClient().from("duyurular").insert({
        baslik: f.baslik, aciklama: f.aciklama, kategori: f.kategori,
        kurum_adi: f.kurum_adi || null, etkilenen_sokaklar: f.etkilenen_sokaklar || null,
        instagram_url: f.instagram_url || null, gorsel_url,
        bitis_zamani: f.bitis_zamani ? new Date(f.bitis_zamani).toISOString() : null,
      }).select("id").single();
      if (error) throw error;
      if (push && data) {
        const r = await fetch("/api/onesignal", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ duyuru_id: data.id }) });
        setMesaj(r.ok ? "Duyuru yayınlandı ve bildirim gönderildi." : "Duyuru yayınlandı, bildirim gönderilemedi.");
      } else setMesaj("Duyuru yayınlandı.");
      setF({ baslik: "", aciklama: "", kategori: "acil_kesinti", kurum_adi: "", etkilenen_sokaklar: "", instagram_url: "", bitis_zamani: "" });
      setDosya(null);
      yenile();
    } catch (err: any) { setMesaj(err.message ?? "Hata"); }
    setMesgul(false);
  };

  const pushGonder = async (id: string) => {
    const r = await fetch("/api/onesignal", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ duyuru_id: id }) });
    setMesaj(r.ok ? "Bildirim gönderildi." : "Bildirim gönderilemedi.");
    yenile();
  };
  const degistir = async (id: string, aktif_mi: boolean) => { await createClient().from("duyurular").update({ aktif_mi }).eq("id", id); yenile(); };
  const sil = async (id: string) => { if (confirm("Silinsin mi?")) { await createClient().from("duyurular").delete().eq("id", id); yenile(); } };

  return (
    <>
      <form onSubmit={ekle} className={`${kart} space-y-2`}>
        <h2 className="font-bold text-lacivert">Yeni Duyuru</h2>
        <input className={girdi} placeholder="Başlık *" required value={f.baslik} onChange={(e) => setF({ ...f, baslik: e.target.value })} />
        <textarea className={girdi} placeholder="Açıklama *" required rows={3} value={f.aciklama} onChange={(e) => setF({ ...f, aciklama: e.target.value })} />
        <select className={girdi} value={f.kategori} onChange={(e) => setF({ ...f, kategori: e.target.value })}>
          {Object.entries(KATEGORI_ETIKET).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <input className={girdi} placeholder="Kurum (AYEDAŞ, İSKİ, İGDAŞ, Muhtarlık…)" value={f.kurum_adi} onChange={(e) => setF({ ...f, kurum_adi: e.target.value })} />
        <input className={girdi} placeholder="Etkilenen sokaklar" value={f.etkilenen_sokaklar} onChange={(e) => setF({ ...f, etkilenen_sokaklar: e.target.value })} />
        <input className={girdi} placeholder="Instagram URL" value={f.instagram_url} onChange={(e) => setF({ ...f, instagram_url: e.target.value })} />
        <label className="block text-xs text-slate-500">Bitiş zamanı (boşsa süresiz)
          <input type="datetime-local" className={girdi} value={f.bitis_zamani} onChange={(e) => setF({ ...f, bitis_zamani: e.target.value })} />
        </label>
        <input type="file" accept="image/*" className="text-sm" onChange={(e) => setDosya(e.target.files?.[0] ?? null)} />
        <label className="flex items-center gap-2 text-sm text-lacivert"><input type="checkbox" checked={push} onChange={(e) => setPush(e.target.checked)} /> Push bildirim gönder</label>
        <button disabled={mesgul} className={btn}>{mesgul ? "Kaydediliyor…" : "Yayınla"}</button>
        {mesaj && <p className="text-sm text-lacivert">{mesaj}</p>}
      </form>
      {liste.map((d) => (
        <div key={d.id} className={`${kart} border-l-4 ${d.kategori === "acil_kesinti" ? "border-acil" : "border-gumus-koyu"}`}>
          <p className="text-xs text-slate-500">{KATEGORI_ETIKET[d.kategori]} · {new Date(d.created_at).toLocaleString("tr-TR")}</p>
          <p className="font-semibold text-lacivert">{d.baslik}</p>
          <div className="mt-2 flex flex-wrap gap-2 text-xs">
            <button onClick={() => degistir(d.id, !d.aktif_mi)} className="rounded bg-gumus px-2 py-1">{d.aktif_mi ? "Gizle" : "Yayınla"}</button>
            <button onClick={() => pushGonder(d.id)} className="flex items-center gap-1 rounded bg-vurgu px-2 py-1 text-white"><Bell size={12} /> {d.push_gonderildi ? "Tekrar bildir" : "Bildir"}</button>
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
  const durum = async (id: string, d: Ihbar["durum"]) => { await createClient().from("ihbarlar").update({ durum: d }).eq("id", id); yenile(); };
  const sil = async (id: string) => { if (confirm("Silinsin mi?")) { await createClient().from("ihbarlar").delete().eq("id", id); yenile(); } };
  return (
    <>
      {liste.length === 0 && <p className="text-sm text-slate-500">İhbar yok.</p>}
      {liste.map((i) => <IhbarKarti key={i.id} i={i} onDurum={durum} onSil={sil} />)}
    </>
  );
}

/* ---------------- ECZANELER ---------------- */
function Eczaneler() {
  const [liste, yenile] = useListe<NobetciEczane>("nobetci_eczaneler", "nobet_tarihi");
  const [f, setF] = useState({ eczane_adi: "", mahalle: MAHALLELER[0], adres: "", telefon: "", harita_url: "", nobet_tarihi: bugunIstanbul() });
  const [mesaj, setMesaj] = useState("");
  const ekle = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await createClient().from("nobetci_eczaneler").insert({ ...f, harita_url: f.harita_url || null });
    setMesaj(error ? error.message : "Eklendi.");
    if (!error) { setF({ ...f, eczane_adi: "", adres: "", telefon: "", harita_url: "" }); yenile(); }
  };
  const sil = async (id: string) => { await createClient().from("nobetci_eczaneler").delete().eq("id", id); yenile(); };
  const otomatik = async () => {
    setMesaj("Güncelleniyor…");
    const r = await fetch("/api/nobetci-eczane", { method: "POST" });
    const j = await r.json().catch(() => ({}));
    setMesaj(r.ok ? `${j.eklenen ?? 0} eczane güncellendi.` : j.error ?? "Hata");
    yenile();
  };
  return (
    <>
      <form onSubmit={ekle} className={`${kart} space-y-2`}>
        <h2 className="font-bold text-lacivert">Nöbetçi Eczane Ekle</h2>
        <input className={girdi} placeholder="Eczane adı *" required value={f.eczane_adi} onChange={(e) => setF({ ...f, eczane_adi: e.target.value })} />
        <select className={girdi} value={f.mahalle} onChange={(e) => setF({ ...f, mahalle: e.target.value })}>{MAHALLELER.map((m) => <option key={m}>{m}</option>)}</select>
        <input className={girdi} placeholder="Adres *" required value={f.adres} onChange={(e) => setF({ ...f, adres: e.target.value })} />
        <input className={girdi} placeholder="Telefon *" required value={f.telefon} onChange={(e) => setF({ ...f, telefon: e.target.value })} />
        <input className={girdi} placeholder="Harita URL" value={f.harita_url} onChange={(e) => setF({ ...f, harita_url: e.target.value })} />
        <input type="date" className={girdi} value={f.nobet_tarihi} onChange={(e) => setF({ ...f, nobet_tarihi: e.target.value })} />
        <div className="flex gap-2"><button className={btn}>Ekle</button><button type="button" onClick={otomatik} className="rounded-lg bg-lacivert px-4 py-2 text-sm font-semibold text-white">Otomatik Çek</button></div>
        {mesaj && <p className="text-sm text-lacivert">{mesaj}</p>}
      </form>
      {liste.map((z) => (
        <div key={z.id} className={`${kart} flex items-center justify-between`}>
          <div><p className="font-semibold text-lacivert">{z.eczane_adi}</p><p className="text-xs text-slate-500">{z.mahalle} · {z.nobet_tarihi} · {z.telefon}</p></div>
          <button onClick={() => sil(z.id)} className="text-acil"><Trash2 size={16} /></button>
        </div>
      ))}
    </>
  );
}

/* ---------------- ESNAF ---------------- */
function EsnafBolum() {
  const [liste, yenile] = useListe<Esnaf>("esnaf_rehberi", "sira_no", true);
  const [f, setF] = useState({ isletme_adi: "", kategori: "cilingir", telefon: "", whatsapp_no: "", adres: "", aciklama: "", sira_no: 99 });
  const [mesaj, setMesaj] = useState("");
  const ekle = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await createClient().from("esnaf_rehberi").insert({ ...f, whatsapp_no: f.whatsapp_no || null, adres: f.adres || null, aciklama: f.aciklama || null });
    setMesaj(error ? error.message : "Eklendi.");
    if (!error) { setF({ ...f, isletme_adi: "", telefon: "", whatsapp_no: "", adres: "", aciklama: "" }); yenile(); }
  };
  const degistir = async (id: string, aktif_mi: boolean) => { await createClient().from("esnaf_rehberi").update({ aktif_mi }).eq("id", id); yenile(); };
  const sil = async (id: string) => { if (confirm("Silinsin mi?")) { await createClient().from("esnaf_rehberi").delete().eq("id", id); yenile(); } };
  return (
    <>
      <form onSubmit={ekle} className={`${kart} space-y-2`}>
        <h2 className="font-bold text-lacivert">Esnaf / Hizmet Ekle</h2>
        <input className={girdi} placeholder="İşletme adı *" required value={f.isletme_adi} onChange={(e) => setF({ ...f, isletme_adi: e.target.value })} />
        <select className={girdi} value={f.kategori} onChange={(e) => setF({ ...f, kategori: e.target.value })}>{Object.entries(ESNAF_ETIKET).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <input className={girdi} placeholder="Telefon *" required value={f.telefon} onChange={(e) => setF({ ...f, telefon: e.target.value })} />
        <input className={girdi} placeholder="WhatsApp (905XXXXXXXXX)" value={f.whatsapp_no} onChange={(e) => setF({ ...f, whatsapp_no: e.target.value })} />
        <input className={girdi} placeholder="Adres" value={f.adres} onChange={(e) => setF({ ...f, adres: e.target.value })} />
        <input className={girdi} placeholder="Açıklama" value={f.aciklama} onChange={(e) => setF({ ...f, aciklama: e.target.value })} />
        <input type="number" className={girdi} placeholder="Sıra no" value={f.sira_no} onChange={(e) => setF({ ...f, sira_no: Number(e.target.value) })} />
        <button className={btn}>Ekle</button>
        {mesaj && <p className="text-sm text-lacivert">{mesaj}</p>}
      </form>
      {liste.map((x) => (
        <div key={x.id} className={`${kart} flex items-center justify-between`}>
          <div><p className="font-semibold text-lacivert">{x.isletme_adi}</p><p className="text-xs text-slate-500">{ESNAF_ETIKET[x.kategori]} · {x.telefon} · #{x.sira_no}</p></div>
          <div className="flex items-center gap-3 text-xs">
            <button onClick={() => degistir(x.id, !x.aktif_mi)} className="rounded bg-gumus px-2 py-1">{x.aktif_mi ? "Gizle" : "Aç"}</button>
            <button onClick={() => sil(x.id)} className="text-acil"><Trash2 size={16} /></button>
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
        <input className={girdi} placeholder="Mekan adı *" required value={f.ad} onChange={(e) => setF({ ...f, ad: e.target.value })} />
        <select className={girdi} value={f.kategori} onChange={(e) => setF({ ...f, kategori: e.target.value })}>
          {Object.entries(HARITA_KATEGORI).map(([k, v]) => <option key={k} value={k}>{v.etiket}</option>)}
        </select>
        <input className={girdi} placeholder="Telefon" value={f.telefon} onChange={(e) => setF({ ...f, telefon: e.target.value })} />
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
