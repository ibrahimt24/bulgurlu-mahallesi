"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Clock, Edit3, Trash2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { gorselSikistir } from "@/lib/gorselSikistir";
import { storageGorselSil, storageGorselleriSil } from "@/lib/storageSil";
import { telefonMaskele } from "@/lib/formYardimci";
import { useListe } from "@/hooks/useAdminListe";
import KarakterSayaci from "@/components/KarakterSayaci";
import { kalanSureMetni, type MahalleHikayesi } from "@/lib/types";
import { VARSAYILAN_MAHALLE, type MahalleId } from "@/lib/mahalleler";
import { AdminListeKontrol, AdminSayfalamaButonu } from "./AdminListeAraclari";
import HaritaHikayeleriYonetimi from "./HaritaHikayeleriYonetimi";
import { ADMIN_BTN, ADMIN_GIRDI, ADMIN_KART } from "./types";

type HikayeFiltre = "tumu" | "aktif" | "bekleyen" | "dolan";
const HIKAYE_FILTRELER: { kod: HikayeFiltre; etiket: string }[] = [
  { kod: "tumu", etiket: "Tümü" },
  { kod: "aktif", etiket: "Aktif" },
  { kod: "bekleyen", etiket: "Onay Bekleyen" },
  { kod: "dolan", etiket: "Süresi Dolan" },
];

export default function HikayelerYonetimi({
  aktifMahalle = VARSAYILAN_MAHALLE,
}: {
  aktifMahalle?: MahalleId;
}) {
  const [liste, yenile] = useListe<MahalleHikayesi>("mahalle_hikayeleri", "created_at", false, {
    mahalleId: aktifMahalle,
  });
  const [f, setF] = useState({ baslik: "", aciklama: "", telefon: "", whatsapp_no: "", link_url: "", konum: "" });
  const [hemenYayinla, setHemenYayinla] = useState(true);
  const [dosya, setDosya] = useState<File | null>(null);
  const [mesaj, setMesaj] = useState("");
  const [mesgul, setMesgul] = useState(false);
  const backdropMouseDownRef = useRef(false);

  useEffect(() => {
    let iptal = false;
    const supabase = createClient();
    let timer: ReturnType<typeof setTimeout> | null = null;
    let kanal: ReturnType<typeof supabase.channel> | null = null;

    const tetikle = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        if (!iptal) yenile();
      }, 300);
    };

    const baglan = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (data.session?.access_token) {
          await supabase.realtime.setAuth(data.session.access_token);
        }
      } catch {
        // yoksay
      }
      if (iptal) return;

      kanal = supabase
        .channel("admin-mahalle-hikayeleri-realtime")
        .on("postgres_changes", { event: "*", schema: "public", table: "mahalle_hikayeleri" }, tetikle)
        .subscribe();
    };

    baglan();

    return () => {
      iptal = true;
      if (timer) clearTimeout(timer);
      if (kanal) supabase.removeChannel(kanal);
    };
  }, [yenile]);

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
        konum: f.konum.trim() || null,
        mahalle_id: aktifMahalle,
        onayli: hemenYayinla,
        yayin_bitis: hemenYayinla ? yirmiDortSaatSonra() : null,
      });
      if (error) throw error;

      setMesaj(hemenYayinla ? "Hikaye 24 saatliğine yayınlandı." : "Hikaye onaysız taslak olarak eklendi.");
      setF({ baslik: "", aciklama: "", telefon: "", whatsapp_no: "", link_url: "", konum: "" });
      setDosya(null);
      yenile();
    } catch (err: any) {
      setMesaj(err?.message ?? "Hikaye eklenemedi.");
    }
    setMesgul(false);
  };

  const [duzenlenen, setDuzenlenen] = useState<MahalleHikayesi | null>(null);
  const [duzenForm, setDuzenForm] = useState({ baslik: "", aciklama: "", telefon: "", whatsapp_no: "", link_url: "", konum: "" });
  const [duzenKaydediliyor, setDuzenKaydediliyor] = useState(false);
  const [arama, setArama] = useState("");
  const [filtre, setFiltre] = useState<HikayeFiltre>("tumu");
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
      const doldu = kalanSureMetni(h.yayin_bitis) === "Süresi doldu";
      if (filtre === "aktif" && (!h.onayli || doldu)) return false;
      if (filtre === "bekleyen" && h.onayli) return false;
      if (filtre === "dolan" && (!h.onayli || !doldu)) return false;
      if (!q) return true;
      const metin = [h.baslik, h.aciklama ?? "", h.konum ?? ""].join(" ").toLocaleLowerCase("tr-TR");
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
    if (!confirm(`Seçili ${adet} hikaye kalıcı olarak silinecek. Onaylıyor musunuz?`)) return;
    setTopluSiliniyor(true);
    try {
      const gorseller = liste
        .filter((h) => seciliIdler.includes(h.id))
        .map((h) => h.gorsel_url)
        .filter((u): u is string => Boolean(u));
      const { error } = await createClient().from("mahalle_hikayeleri").delete().in("id", seciliIdler);
      if (error) throw error;
      if (gorseller.length > 0) {
        await storageGorselleriSil("hikaye-gorselleri", gorseller);
      }
      setSeciliIdler([]);
      setMesaj(`${adet} hikaye silindi.`);
      yenile();
    } catch (err: any) {
      setMesaj(err?.message ?? "Toplu silme hatası.");
    } finally {
      setTopluSiliniyor(false);
    }
  };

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
      link_url: h.link_url ?? "",
      konum: h.konum ?? "",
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
      link_url: duzenForm.link_url.trim() || null,
      konum: duzenForm.konum.trim() || null,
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
    const kayit = liste.find((x) => x.id === id);
    await createClient().from("mahalle_hikayeleri").delete().eq("id", id);
    await storageGorselSil("hikaye-gorselleri", kayit?.gorsel_url);
    yenile();
  };

  const bekleyenler = gorunenListe.filter((h) => !h.onayli);
  const onaylilar = gorunenListe.filter((h) => h.onayli);

  return (
    <>
      <HaritaHikayeleriYonetimi aktifMahalle={aktifMahalle} />
      <form onSubmit={ekle} className={`${ADMIN_KART} space-y-2.5`}>
        <h2 className="font-bold text-lacivert">Yeni Mahalle Hikayesi Ekle</h2>
        <div>
          <input
            className={ADMIN_GIRDI}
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
            className={ADMIN_GIRDI}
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
            className={ADMIN_GIRDI}
            type="tel"
            inputMode="numeric"
            maxLength={14}
            placeholder="Telefon (05XX XXX XX XX)"
            value={f.telefon}
            onChange={(e) => setF({ ...f, telefon: telefonMaskele(e.target.value) })}
          />
          <input
            className={ADMIN_GIRDI}
            type="tel"
            inputMode="numeric"
            maxLength={14}
            placeholder="WhatsApp (05XX XXX XX XX)"
            value={f.whatsapp_no}
            onChange={(e) => setF({ ...f, whatsapp_no: telefonMaskele(e.target.value) })}
          />
        </div>
        <input
          className={ADMIN_GIRDI}
          placeholder="Instagram / Web Linki"
          value={f.link_url}
          onChange={(e) => setF({ ...f, link_url: e.target.value })}
        />
        <input
          className={ADMIN_GIRDI}
          placeholder="Konum / Adres veya Maps Linki (opsiyonel)"
          maxLength={150}
          value={f.konum}
          onChange={(e) => setF({ ...f, konum: e.target.value })}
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
        <button disabled={mesgul} className={ADMIN_BTN}>
          {mesgul ? "Yükleniyor…" : hemenYayinla ? "Yayınla (24 Saat)" : "Onaysız Ekle"}
        </button>
        {mesaj && <p className="text-sm text-lacivert">{mesaj}</p>}
      </form>

      <AdminListeKontrol
        arama={arama}
        onAramaDegistir={setArama}
        aramaPlaceholder="Hikaye başlığı, açıklama veya konum ara..."
        filtre={filtre}
        onFiltreDegistir={setFiltre}
        filtreler={HIKAYE_FILTRELER}
        gorunenAdet={gorunenListe.length}
        tumuSecili={tumuSecili}
        onTumunuSecDegistir={tumunuSecDegistir}
        seciliAdet={seciliIdler.length}
        onTopluSil={topluSil}
        topluSiliniyor={topluSiliniyor}
      />

      <div>
        <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-lacivert">
          Onay Bekleyen Hikayeler ({bekleyenler.length})
        </h3>
        <div className="space-y-2.5">
          {bekleyenler.length === 0 && <p className="text-sm text-slate-500">Onay bekleyen hikaye yok.</p>}
          {bekleyenler.map((h) => (
            <div key={h.id} className={`${ADMIN_KART} flex gap-3`}>
              <input
                type="checkbox"
                checked={seciliIdler.includes(h.id)}
                onChange={() => secimDegistir(h.id)}
                aria-label={`${h.baslik} hikayesini seç`}
                className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-vurgu"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={h.gorsel_url} alt={h.baslik} className="h-20 w-14 shrink-0 rounded-lg border border-slate-200 object-cover" />
              <div className="min-w-0 flex-1">
                <p className="min-w-0 w-full break-words [overflow-wrap:anywhere] text-sm font-bold text-lacivert">{h.baslik}</p>
                {h.aciklama && <p className="min-w-0 w-full whitespace-pre-line break-words [overflow-wrap:anywhere] text-xs text-slate-600">{h.aciklama}</p>}
                <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-slate-400">
                  {h.telefon && <span className="shrink-0 whitespace-nowrap">{h.telefon}</span>}
                  {h.whatsapp_no && <span className="shrink-0 whitespace-nowrap">{h.whatsapp_no}</span>}
                  {h.link_url && <span className="min-w-0 break-words [overflow-wrap:anywhere] text-sky-700">{h.link_url}</span>}
                  {h.konum && (
                    <span className="inline-flex min-w-0 max-w-full items-center truncate rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                      📍 {/^https?:\/\//i.test(h.konum.trim()) ? "Haritada Aç" : h.konum.trim()}
                    </span>
                  )}
                  {!h.telefon && !h.whatsapp_no && !h.link_url && !h.konum && <span>Ek iletişim yok</span>}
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
              <div key={h.id} className={`${ADMIN_KART} flex items-start gap-3 ${doldu ? "opacity-65" : ""}`}>
                <input
                  type="checkbox"
                  checked={seciliIdler.includes(h.id)}
                  onChange={() => secimDegistir(h.id)}
                  aria-label={`${h.baslik} hikayesini seç`}
                  className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-vurgu"
                />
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
                  {(h.link_url || h.konum) && (
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-slate-500">
                      {h.link_url && (
                        <span className="min-w-0 max-w-full truncate text-sky-700">{h.link_url}</span>
                      )}
                      {h.konum && (
                        <span className="inline-flex min-w-0 max-w-full items-center truncate rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                          📍 {/^https?:\/\//i.test(h.konum.trim()) ? "Haritada Aç" : h.konum.trim()}
                        </span>
                      )}
                    </p>
                  )}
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

      <AdminSayfalamaButonu
        toplamAdet={filtrelenmisListe.length}
        kalanAdet={kalanAdet}
        onDahaFazla={() => setGorunenAdet((n) => n + 10)}
        onDahaAz={() => setGorunenAdet(5)}
      />

      {duzenlenen && (
        <div
          className="fixed inset-0 z-[1200] flex items-end justify-center bg-black/50 p-3 sm:items-center"
          onMouseDown={(e) => {
            backdropMouseDownRef.current = e.target === e.currentTarget;
          }}
          onClick={(e) => {
            if (backdropMouseDownRef.current && e.target === e.currentTarget && !duzenKaydediliyor) {
              setDuzenlenen(null);
            }
            backdropMouseDownRef.current = false;
          }}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-4 pb-[calc(16px+env(safe-area-inset-bottom))] pr-3 shadow-2xl [scrollbar-gutter:stable]"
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
                  className={ADMIN_GIRDI}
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
                  className={ADMIN_GIRDI}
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
                    className={ADMIN_GIRDI}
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
                    className={ADMIN_GIRDI}
                    type="tel"
                    inputMode="numeric"
                    maxLength={14}
                    placeholder="WhatsApp (05XX XXX XX XX)"
                    value={duzenForm.whatsapp_no}
                    onChange={(e) => setDuzenForm({ ...duzenForm, whatsapp_no: telefonMaskele(e.target.value) })}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Instagram / Web Linki</label>
                <input
                  className={ADMIN_GIRDI}
                  placeholder="Instagram / Web Linki (opsiyonel)"
                  value={duzenForm.link_url}
                  onChange={(e) => setDuzenForm({ ...duzenForm, link_url: e.target.value })}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Konum / Adres veya Maps Linki</label>
                <input
                  className={ADMIN_GIRDI}
                  placeholder="Konum / Adres veya Maps Linki (opsiyonel)"
                  maxLength={150}
                  value={duzenForm.konum}
                  onChange={(e) => setDuzenForm({ ...duzenForm, konum: e.target.value })}
                />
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
