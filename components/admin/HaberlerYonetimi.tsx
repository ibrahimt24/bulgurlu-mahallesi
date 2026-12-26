"use client";

import { useEffect, useMemo, useState } from "react";
import { Edit3, Newspaper, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { gorselSikistir } from "@/lib/gorselSikistir";
import { storageGorselSil, storageGorselleriSil } from "@/lib/storageSil";
import { gorselYukle, useListe } from "@/hooks/useAdminListe";
import KarakterSayaci from "@/components/KarakterSayaci";
import type { HaberKategorisi, NeighborhoodNews } from "@/lib/types";
import { VARSAYILAN_MAHALLE, type MahalleId } from "@/lib/mahalleler";
import { AdminListeKontrol, AdminSayfalamaButonu } from "./AdminListeAraclari";
import { ADMIN_BTN, ADMIN_GIRDI, ADMIN_KART } from "./types";

type HaberFiltre = "tumu" | "aktif" | "pasif" | "GÜNDEM" | "ÖNEMLİ" | "ETKİNLİK" | "BELEDİYE";
const HABER_FILTRELER: { kod: HaberFiltre; etiket: string }[] = [
  { kod: "tumu", etiket: "Tümü" },
  { kod: "aktif", etiket: "Aktif" },
  { kod: "pasif", etiket: "Pasif" },
  { kod: "GÜNDEM", etiket: "GÜNDEM" },
  { kod: "ÖNEMLİ", etiket: "ÖNEMLİ" },
  { kod: "ETKİNLİK", etiket: "ETKİNLİK" },
  { kod: "BELEDİYE", etiket: "BELEDİYE" },
];

export default function HaberlerYonetimi({
  aktifMahalle = VARSAYILAN_MAHALLE,
}: {
  aktifMahalle?: MahalleId;
} = {}) {
  const [liste, yenile] = useListe<NeighborhoodNews>("neighborhood_news", "created_at", false, {
    mahalleId: aktifMahalle,
    ortakDahil: true,
  });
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
  const [arama, setArama] = useState("");
  const [filtre, setFiltre] = useState<HaberFiltre>("tumu");
  const [gorunenAdet, setGorunenAdet] = useState(5);
  const [seciliIdler, setSeciliIdler] = useState<string[]>([]);
  const [topluSiliniyor, setTopluSiliniyor] = useState(false);

  useEffect(() => {
    setGorunenAdet(5);
    setSeciliIdler([]);
  }, [filtre, arama]);

  const filtrelenmisListe = useMemo(() => {
    const q = arama.trim().toLocaleLowerCase("tr-TR");
    return liste.filter((h) => {
      if (filtre === "aktif" && !h.is_active) return false;
      if (filtre === "pasif" && h.is_active) return false;
      if (
        (filtre === "GÜNDEM" || filtre === "ÖNEMLİ" || filtre === "ETKİNLİK" || filtre === "BELEDİYE") &&
        h.category !== filtre
      ) {
        return false;
      }
      if (!q) return true;
      const metin = [h.title, h.summary ?? "", h.content ?? "", h.category]
        .join(" ")
        .toLocaleLowerCase("tr-TR");
      return metin.includes(q);
    });
  }, [liste, filtre, arama]);

  const gorunenListe = filtrelenmisListe.slice(0, gorunenAdet);
  const kalanAdet = filtrelenmisListe.length - gorunenListe.length;
  const gorunenIdler = gorunenListe.map((h) => h.id);
  const tumuSecili = gorunenIdler.length > 0 && gorunenIdler.every((id) => seciliIdler.includes(id));

  const secimDegistir = (id: string) => {
    setSeciliIdler((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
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
    if (!confirm(`Seçili ${adet} haber kalıcı olarak silinecek. Onaylıyor musunuz?`)) return;
    setTopluSiliniyor(true);
    setMesaj("");
    try {
      const gorseller = liste
        .filter((h) => seciliIdler.includes(h.id))
        .map((h) => h.image_url)
        .filter((u): u is string => Boolean(u));
      const { error } = await createClient().from("neighborhood_news").delete().in("id", seciliIdler);
      if (error) throw error;
      if (gorseller.length > 0) {
        await storageGorselleriSil("duyuru-gorselleri", gorseller);
      }
      setSeciliIdler([]);
      setMesaj(`${adet} haber silindi.`);
      await yenile();
    } catch (err: any) {
      setMesaj(err?.message ?? "Toplu silme sırasında hata oluştu.");
    } finally {
      setTopluSiliniyor(false);
    }
  };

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
        const oncekiKayit = liste.find((x) => x.id === duzenleId);
        const { error } = await db.from("neighborhood_news").update(payload).eq("id", duzenleId);
        if (error) throw error;
        if (oncekiKayit?.image_url && oncekiKayit.image_url !== gorselUrl) {
          await storageGorselSil("duyuru-gorselleri", oncekiKayit.image_url);
        }
        setMesaj("Haber güncellendi.");
      } else {
        const { error } = await db
          .from("neighborhood_news")
          .insert({ ...payload, mahalle_id: aktifMahalle, is_active: true });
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
    const kayit = liste.find((x) => x.id === id);
    await createClient().from("neighborhood_news").delete().eq("id", id);
    await storageGorselSil("duyuru-gorselleri", kayit?.image_url);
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

      <form onSubmit={kaydet} className={`${ADMIN_KART} space-y-2.5`}>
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
            className={ADMIN_GIRDI}
            placeholder="Haber başlığı *"
            required
            maxLength={70}
            value={f.title}
            onChange={(e) => setF({ ...f, title: e.target.value })}
          />
          <KarakterSayaci uzunluk={f.title.length} sinir={70} />
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <select
            className={ADMIN_GIRDI}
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
            className={ADMIN_GIRDI}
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
            className={ADMIN_GIRDI}
            placeholder="veya Görsel URL yapıştır (opsiyonel)"
            value={f.image_url}
            onChange={(e) => setF({ ...f, image_url: e.target.value })}
          />
        </div>

        <div>
          <textarea
            className={ADMIN_GIRDI}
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
            className={ADMIN_GIRDI}
            rows={4}
            maxLength={400}
            placeholder="Haber detayı / tam metin (tıklandığında modalda açılır)"
            value={f.content}
            onChange={(e) => setF({ ...f, content: e.target.value })}
          />
          <KarakterSayaci uzunluk={f.content.length} sinir={400} />
        </div>

        <input
          className={ADMIN_GIRDI}
          placeholder="Dış bağlantı linki (opsiyonel, https://...)"
          value={f.external_link}
          onChange={(e) => setF({ ...f, external_link: e.target.value })}
        />

        <button disabled={mesgul} className={`${ADMIN_BTN} w-full`}>
          {mesgul ? "Yükleniyor…" : duzenleId ? "Değişiklikleri Kaydet" : "Haberi Yayınla"}
        </button>
        {mesaj && <p className="text-xs font-semibold text-lacivert">{mesaj}</p>}
      </form>

      <AdminListeKontrol
        arama={arama}
        onAramaDegistir={setArama}
        aramaPlaceholder="Haber başlığı veya özet ara..."
        filtre={filtre}
        onFiltreDegistir={setFiltre}
        filtreler={HABER_FILTRELER}
        gorunenAdet={gorunenListe.length}
        tumuSecili={tumuSecili}
        onTumunuSecDegistir={tumunuSecDegistir}
        seciliAdet={seciliIdler.length}
        onTopluSil={topluSil}
        topluSiliniyor={topluSiliniyor}
      />

      <div className="space-y-2.5">
        {filtrelenmisListe.length === 0 && <p className="text-sm text-slate-500">Bu filtreye uygun haber yok.</p>}
        {gorunenListe.map((h) => (
          <div key={h.id} className={`${ADMIN_KART} flex items-start gap-3`}>
            <input
              type="checkbox"
              checked={seciliIdler.includes(h.id)}
              onChange={() => secimDegistir(h.id)}
              aria-label={`${h.title} haberini seç`}
              className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-vurgu"
            />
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
                <span className="rounded-full bg-vurgu/10 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-vurgu">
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
      <AdminSayfalamaButonu
        toplamAdet={filtrelenmisListe.length}
        kalanAdet={kalanAdet}
        onDahaFazla={() => setGorunenAdet((n) => n + 10)}
        onDahaAz={() => setGorunenAdet(5)}
      />
    </>
  );
}
