"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Bell, Edit3, MapPin, Pin, Search, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { gorselSikistir } from "@/lib/gorselSikistir";
import { storageGorselSil, storageGorselleriSil } from "@/lib/storageSil";
import { gorselYukle, useListe } from "@/hooks/useAdminListe";
import KarakterSayaci from "@/components/KarakterSayaci";
import { KATEGORI_ETIKET, type Duyuru } from "@/lib/types";
import {
  MAHALLE_SECENEKLERI_ORTAK,
  VARSAYILAN_MAHALLE,
  type MahalleId,
  type MahalleSecenekId,
} from "@/lib/mahalleler";
import { ADMIN_BTN, ADMIN_GIRDI, ADMIN_KART } from "./types";
import OzelKartYonetimi from "./OzelKartYonetimi";

export default function DuyurularYonetimi({
  aktifMahalle = VARSAYILAN_MAHALLE,
}: {
  aktifMahalle?: MahalleId;
}) {
  const [liste, yenile] = useListe<Duyuru>("duyurular", "created_at", false, {
    mahalleId: aktifMahalle,
    ortakDahil: true,
  });
  const [f, setF] = useState({
    baslik: "",
    aciklama: "",
    kategori: "acil_kesinti",
    kurum_adi: "",
    etkilenen_sokaklar: "",
    instagram_url: "",
    bitis_zamani: "",
    mahalle_id: aktifMahalle as MahalleSecenekId,
  });

  useEffect(() => {
    setF((prev) => (duzenlenenId ? prev : { ...prev, mahalle_id: aktifMahalle }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aktifMahalle]);
  const [dosya, setDosya] = useState<File | null>(null);
  const [push, setPush] = useState(false);
  const [duzenlenenId, setDuzenlenenId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [mesaj, setMesaj] = useState("");
  const [mesgul, setMesgul] = useState(false);
  const [arama, setArama] = useState("");
  const [filtre, setFiltre] = useState<"tumu" | "yol_ulasim" | "acil_kesinti" | "gizli" | "sabit">("tumu");
  const [gorunenAdet, setGorunenAdet] = useState(5);
  const [seciliIdler, setSeciliIdler] = useState<string[]>([]);
  const [topluSiliniyor, setTopluSiliniyor] = useState(false);

  useEffect(() => {
    setGorunenAdet(5);
    setSeciliIdler([]);
  }, [filtre, arama]);

  const filtrelenmisListe = useMemo(() => {
    const q = arama.trim().toLocaleLowerCase("tr-TR");
    return liste.filter((d) => {
      if (filtre === "yol_ulasim" && d.kategori !== "yol_ulasim") return false;
      if (filtre === "acil_kesinti" && d.kategori !== "acil_kesinti") return false;
      if (filtre === "gizli" && d.aktif_mi) return false;
      if (filtre === "sabit" && !d.is_pinned) return false;
      if (!q) return true;
      const metin = [d.baslik, d.aciklama, d.kurum_adi ?? "", d.etkilenen_sokaklar ?? ""]
        .join(" ")
        .toLocaleLowerCase("tr-TR");
      return metin.includes(q);
    });
  }, [liste, filtre, arama]);

  const gorunenListe = filtrelenmisListe.slice(0, gorunenAdet);
  const kalanAdet = filtrelenmisListe.length - gorunenListe.length;
  const gorunenIdler = gorunenListe.map((d) => d.id);
  const tumuSecili =
    gorunenIdler.length > 0 && gorunenIdler.every((id) => seciliIdler.includes(id));

  const secimDegistir = (id: string) => {
    setSeciliIdler((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const tumunuSecDegistir = () => {
    if (tumuSecili) {
      setSeciliIdler((prev) => prev.filter((id) => !gorunenIdler.includes(id)));
    } else {
      setSeciliIdler((prev) => Array.from(new Set([...prev, ...gorunenIdler])));
    }
  };

  const topluSil = async () => {
    if (seciliIdler.length === 0 || topluSiliniyor) return;
    const adet = seciliIdler.length;
    if (!confirm(`Seçili ${adet} duyuru kalıcı olarak silinecek. Onaylıyor musunuz?`)) {
      return;
    }
    setTopluSiliniyor(true);
    setMesaj("");
    try {
      const silinecekGorseller = liste
        .filter((d) => seciliIdler.includes(d.id))
        .map((d) => d.gorsel_url)
        .filter((u): u is string => Boolean(u));
      const { error } = await createClient().from("duyurular").delete().in("id", seciliIdler);
      if (error) throw error;
      if (silinecekGorseller.length > 0) {
        await storageGorselleriSil("duyuru-gorselleri", silinecekGorseller);
      }
      setSeciliIdler([]);
      setMesaj(`${adet} duyuru silindi.`);
      await yenile();
    } catch (err: any) {
      setMesaj(err?.message ?? "Toplu silme sırasında hata oluştu.");
    } finally {
      setTopluSiliniyor(false);
    }
  };

  const formuSifirla = () => {
    setDuzenlenenId(null);
    setF({
      baslik: "",
      aciklama: "",
      kategori: "acil_kesinti",
      kurum_adi: "",
      etkilenen_sokaklar: "",
      instagram_url: "",
      bitis_zamani: "",
      mahalle_id: aktifMahalle,
    });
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
      mahalle_id: ((d as Duyuru & { mahalle_id?: MahalleSecenekId }).mahalle_id ?? aktifMahalle) as MahalleSecenekId,
    });
    setDosya(null);
    setPush(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const pushHataMesaji = async (r: Response): Promise<string> => {
    const j = await r.json().catch(() => null);
    if (j?.error) return String(j.error);
    return `HTTP ${r.status}`;
  };

  const ekle = async (e: React.FormEvent) => {
    e.preventDefault();
    setMesgul(true); setMesaj("");
    try {
      const pushGonderilecek = push;
      if (duzenlenenId) {
        const yeniGorsel = dosya ? await gorselYukle("duyuru-gorselleri", await gorselSikistir(dosya, 1080, 0.82)) : undefined;
        const guncel: Record<string, unknown> = {
          baslik: f.baslik,
          aciklama: f.aciklama,
          kategori: f.kategori,
          kurum_adi: f.kurum_adi || null,
          etkilenen_sokaklar: f.etkilenen_sokaklar || null,
          instagram_url: f.instagram_url || null,
          bitis_zamani: f.bitis_zamani ? new Date(f.bitis_zamani).toISOString() : null,
          mahalle_id: f.mahalle_id,
        };
        if (yeniGorsel) guncel.gorsel_url = yeniGorsel;
        const oncekiKayit = liste.find((x) => x.id === duzenlenenId);
        const { error } = await createClient().from("duyurular").update(guncel).eq("id", duzenlenenId);
        if (error) throw error;
        if (yeniGorsel && oncekiKayit?.gorsel_url && oncekiKayit.gorsel_url !== yeniGorsel) {
          await storageGorselSil("duyuru-gorselleri", oncekiKayit.gorsel_url);
        }
        const hedefId = duzenlenenId;
        formuSifirla();
        if (pushGonderilecek) {
          const r = await fetch("/api/onesignal", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ duyuru_id: hedefId }) });
          setMesaj(r.ok ? "Duyuru güncellendi ve bildirim gönderildi." : `Duyuru güncellendi, bildirim gönderilemedi: ${await pushHataMesaji(r)}`);
        } else setMesaj("Duyuru güncellendi.");
        yenile();
      } else {
        const gorsel_url = dosya ? await gorselYukle("duyuru-gorselleri", await gorselSikistir(dosya, 1080, 0.82)) : null;
        const { data, error } = await createClient().from("duyurular").insert({
          baslik: f.baslik, aciklama: f.aciklama, kategori: f.kategori,
          kurum_adi: f.kurum_adi || null, etkilenen_sokaklar: f.etkilenen_sokaklar || null,
          instagram_url: f.instagram_url || null, gorsel_url,
          bitis_zamani: f.bitis_zamani ? new Date(f.bitis_zamani).toISOString() : null,
          mahalle_id: f.mahalle_id,
        }).select("id").single();
        if (error) throw error;
        formuSifirla();
        if (pushGonderilecek && data) {
          const r = await fetch("/api/onesignal", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ duyuru_id: data.id }) });
          setMesaj(r.ok ? "Duyuru yayınlandı ve bildirim gönderildi." : `Duyuru yayınlandı, bildirim gönderilemedi: ${await pushHataMesaji(r)}`);
        } else setMesaj("Duyuru yayınlandı.");
        yenile();
      }
    } catch (err: any) { setMesaj(err.message ?? "Hata"); }
    setMesgul(false);
  };

  const pushGonder = async (id: string) => {
    const r = await fetch("/api/onesignal", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ duyuru_id: id }) });
    setMesaj(r.ok ? "Bildirim gönderildi." : `Bildirim gönderilemedi: ${await pushHataMesaji(r)}`);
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
  const sil = async (id: string) => {
    if (confirm("Silinsin mi?")) {
      const kayit = liste.find((x) => x.id === id);
      await createClient().from("duyurular").delete().eq("id", id);
      await storageGorselSil("duyuru-gorselleri", kayit?.gorsel_url);
      yenile();
    }
  };

  return (
    <>
      <OzelKartYonetimi aktifMahalle={aktifMahalle} />
      <form ref={formRef} onSubmit={ekle} className={`${ADMIN_KART} scroll-mt-16 space-y-2.5`}>
        <h2 className="font-bold text-lacivert">{duzenlenenId ? "Duyuruyu Düzenle" : "Yeni Duyuru Ekle"}</h2>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Yayınlanacağı Mahalle</label>
          <select
            className={ADMIN_GIRDI}
            value={f.mahalle_id}
            onChange={(e) => setF({ ...f, mahalle_id: e.target.value as MahalleSecenekId })}
          >
            {MAHALLE_SECENEKLERI_ORTAK.map((m) => (
              <option key={m.id} value={m.id}>
                {m.etiket}
              </option>
            ))}
          </select>
        </div>
        <div>
          <span className="mb-1 block text-xs font-semibold text-slate-600">Kategori Seçimi</span>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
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
          <input className={ADMIN_GIRDI} placeholder="Başlık *" maxLength={70} required value={f.baslik} onChange={(e) => setF({ ...f, baslik: e.target.value })} />
          <KarakterSayaci uzunluk={f.baslik.length} sinir={70} />
        </div>
        <div>
          <textarea className={ADMIN_GIRDI} placeholder="Açıklama *" maxLength={400} required rows={3} value={f.aciklama} onChange={(e) => setF({ ...f, aciklama: e.target.value })} />
          <KarakterSayaci uzunluk={f.aciklama.length} sinir={400} />
        </div>
        <input className={ADMIN_GIRDI} placeholder="Kurum (AYEDAŞ, İSKİ, İGDAŞ, Muhtarlık…)" value={f.kurum_adi} onChange={(e) => setF({ ...f, kurum_adi: e.target.value })} />
        <input className={ADMIN_GIRDI} placeholder="Etkilenen sokaklar" value={f.etkilenen_sokaklar} onChange={(e) => setF({ ...f, etkilenen_sokaklar: e.target.value })} />
        <input className={ADMIN_GIRDI} placeholder="Instagram URL" value={f.instagram_url} onChange={(e) => setF({ ...f, instagram_url: e.target.value })} />
        <label className="block text-xs text-slate-500">Bitiş zamanı (boşsa süresiz)
          <input type="datetime-local" className={ADMIN_GIRDI} value={f.bitis_zamani} onChange={(e) => setF({ ...f, bitis_zamani: e.target.value })} />
        </label>
        <input ref={fileInputRef} type="file" accept="image/*" className="text-sm" onChange={(e) => setDosya(e.target.files?.[0] ?? null)} />
        <label className="flex cursor-pointer items-center gap-2 text-sm text-lacivert">
          <input type="checkbox" checked={push} onChange={(e) => setPush(e.target.checked)} />
          Aynı zamanda anlık Push bildirimi de gönder
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <button disabled={mesgul} className={ADMIN_BTN}>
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

      {/* Filtreleme, Arama ve Toplu Seçim Çubuğu */}
      <div className={`${ADMIN_KART} space-y-2.5`}>
        <div className="relative">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            className={`${ADMIN_GIRDI} pl-8`}
            placeholder="Duyuru ara..."
            value={arama}
            onChange={(e) => setArama(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {([
            ["tumu", "Tümü"],
            ["yol_ulasim", "Genel"],
            ["acil_kesinti", "Önemli"],
            ["gizli", "Gizlenen"],
            ["sabit", "Sabitlenen"],
          ] as const).map(([kod, ad]) => (
            <button
              key={kod}
              type="button"
              onClick={() => setFiltre(kod)}
              className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
                filtre === kod
                  ? "border-vurgu bg-vurgu text-white"
                  : "border-slate-200 bg-white text-lacivert hover:bg-slate-50"
              }`}
            >
              {ad}
            </button>
          ))}
        </div>
        {gorunenListe.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2">
            <button
              type="button"
              onClick={tumunuSecDegistir}
              className="rounded-full border border-slate-200 bg-gumus px-3 py-1 text-[11px] font-semibold text-lacivert transition hover:bg-slate-100"
            >
              {tumuSecili ? "Seçimi Kaldır" : "Tümünü Seç"}
            </button>
            {seciliIdler.length > 0 && (
              <button
                type="button"
                disabled={topluSiliniyor}
                onClick={topluSil}
                className="inline-flex items-center gap-1 rounded-full bg-acil px-3 py-1 text-[11px] font-bold text-white transition active:scale-95 disabled:opacity-50"
              >
                <Trash2 size={12} />
                {topluSiliniyor ? "Siliniyor…" : `Seçilenleri Sil (${seciliIdler.length})`}
              </button>
            )}
          </div>
        )}
      </div>

      {filtrelenmisListe.length === 0 && (
        <p className="text-sm text-slate-500">Bu filtreye uygun duyuru bulunamadı.</p>
      )}

      {gorunenListe.map((d) => (
        <div key={d.id} className={ADMIN_KART}>
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <input
              type="checkbox"
              checked={seciliIdler.includes(d.id)}
              onChange={() => secimDegistir(d.id)}
              aria-label={`${d.baslik} duyurusunu seç`}
              className="h-4 w-4 shrink-0 cursor-pointer accent-vurgu"
            />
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
              <span className="inline-flex items-center gap-1 rounded-full border border-[#1B4332]/25 bg-[#1B4332]/10 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-[#1B4332]">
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

      {(kalanAdet > 0 || (filtrelenmisListe.length > 5 && kalanAdet === 0)) && (
        <div className="flex justify-center pt-1">
          {kalanAdet > 0 ? (
            <button
              type="button"
              onClick={() => setGorunenAdet((n) => n + 10)}
              className="rounded-full border border-slate-200 bg-white px-5 py-2 text-xs font-bold text-lacivert shadow-sm transition hover:bg-slate-50 active:scale-[0.98]"
            >
              Daha Fazla Göster ({kalanAdet} kaldı)
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setGorunenAdet(5)}
              className="rounded-full border border-slate-200 bg-white px-5 py-2 text-xs font-bold text-lacivert shadow-sm transition hover:bg-slate-50 active:scale-[0.98]"
            >
              Daha Az Göster
            </button>
          )}
        </div>
      )}
    </>
  );
}
