"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, ImagePlus, Info, MapPin, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { tersGeocodeAdresGetir } from "@/lib/esnaf";
import { telefonMaskele } from "@/lib/formYardimci";
import { gorselSikistir } from "@/lib/gorselSikistir";
import { fiyatFormatla, gorselleriGetir, ilanFiyatAyir, ilanLinkiCikar, ilanUcretsizAyir, instagramKullaniciTemizle, whatsappNumaraTemizle } from "@/lib/ihbarYardimci";
import { storageGorselleriSil } from "@/lib/storageSil";
import { useScrollLock } from "@/lib/scrollLock";
import KarakterSayaci from "@/components/KarakterSayaci";
import {
  BULGURLU_MERKEZ,
  GENEL_HARITA_IKON_SVG,
  GENEL_HARITA_IKONLARI,
  IHBAR_TURU_BILGI,
  WHATSAPP_IZINLI_TURLER,
  type GenelHaritaIkonu,
  type Ihbar,
  type IhbarTuru,
} from "@/lib/types";
import { MiniKonumHaritasi } from "./HaritaHikayeleriYonetimi";

const girdi =
  "w-full rounded-lg border border-gumus-koyu bg-white px-3 py-2 text-sm text-lacivert outline-none focus:border-vurgu";

function whatsappMaskele(deger: string): string {
  const rakam = deger.replace(/\D/g, "");
  if (rakam.startsWith("905") && rakam.length >= 12) {
    return telefonMaskele(`0${rakam.slice(2, 12)}`);
  }
  return telefonMaskele(deger);
}

type DuzenGorselOgesi =
  | { id: string; tip: "mevcut"; url: string }
  | { id: string; tip: "yeni"; file: File; previewUrl: string };

export default function IhbarDuzenleModal({
  ihbar,
  onKapat,
  onKaydedildi,
}: {
  ihbar: Ihbar | null;
  onKapat: () => void;
  onKaydedildi: () => void;
}) {
  useScrollLock(Boolean(ihbar));
  const router = useRouter();

  const [form, setForm] = useState({
    tur: "genel" as IhbarTuru,
    harita_ikon: "varsayilan" as GenelHaritaIkonu,
    baslik: "",
    sokak_adi: "",
    aciklama: "",
    gonderen_ad: "",
    gonderen_iletisim: "",
    whatsapp_tel: "",
    instagram_kullanici: "",
    ilan_linki: "",
    ucretsiz: false,
    fiyat: "",
    telefon_paylas: false,
    is_admin: false,
  });
  const resmiAdMi = (ad: string) => ad.trim().toLocaleLowerCase("tr-TR") === "bulgurlu mahallesi";
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [hata, setHata] = useState("");
  const [duzenEnlem, setDuzenEnlem] = useState<number | null>(null);
  const [duzenBoylam, setDuzenBoylam] = useState<number | null>(null);
  const [haritaAcik, setHaritaAcik] = useState(false);
  const [duzenAdres, setDuzenAdres] = useState("");
  const [adresYukleniyor, setAdresYukleniyor] = useState(false);
  const [gorselOgeleri, setGorselOgeleri] = useState<DuzenGorselOgesi[]>([]);
  const backdropMouseDownRef = useRef(false);
  const dosyaInputRef = useRef<HTMLInputElement>(null);
  const olusturulanUrllerRef = useRef<string[]>([]);

  const previewUrlleriTemizle = () => {
    for (const u of olusturulanUrllerRef.current) {
      try {
        URL.revokeObjectURL(u);
      } catch {
        // yoksay
      }
    }
    olusturulanUrllerRef.current = [];
  };

  useEffect(() => {
    return () => {
      previewUrlleriTemizle();
    };
  }, []);

  useEffect(() => {
    if (!ihbar) return;
    setHata("");
    previewUrlleriTemizle();
    setGorselOgeleri(
      gorselleriGetir(ihbar).map((url, idx) => ({
        id: `mevcut-${idx}-${url}`,
        tip: "mevcut",
        url,
      }))
    );
    const hamAciklama = ihbar.aciklama ?? "";
    const { temizMetin: linkTemizHam, ilanUrl } = ilanLinkiCikar(hamAciklama);
    const { ucretsiz, temizMetin: ucretsizTemizHam } = ilanUcretsizAyir(linkTemizHam);
    const { fiyat, temizMetin: linkTemizAciklama } = ilanFiyatAyir(ucretsizTemizHam);
    const satirIdx = linkTemizAciklama.indexOf("\n");
    const ilkSatir = satirIdx !== -1 ? linkTemizAciklama.slice(0, satirIdx).trim() : "";
    const baslikVar = satirIdx !== -1 && ilkSatir.length > 0 && ilkSatir.length <= 70;
    setForm({
      tur: (ihbar.tur ?? "genel") as IhbarTuru,
      harita_ikon: (ihbar.harita_ikon || "varsayilan") as GenelHaritaIkonu,
      baslik: baslikVar ? ilkSatir : "",
      sokak_adi: ihbar.sokak_adi ?? "",
      aciklama: baslikVar ? linkTemizAciklama.slice(satirIdx + 1) : linkTemizAciklama,
      gonderen_ad: ihbar.gonderen_ad ?? "",
      gonderen_iletisim: ihbar.gonderen_iletisim ? telefonMaskele(ihbar.gonderen_iletisim) : "",
      whatsapp_tel: ihbar.whatsapp_tel ? whatsappMaskele(ihbar.whatsapp_tel) : "",
      instagram_kullanici: ihbar.instagram_kullanici ?? "",
      ilan_linki: ilanUrl ?? "",
      ucretsiz,
      fiyat: fiyat ? fiyatFormatla(fiyat) : "",
      telefon_paylas: Boolean(ihbar.telefon_paylas),
      is_admin: Boolean(ihbar.is_admin) || resmiAdMi(ihbar.gonderen_ad ?? ""),
    });
    setDuzenEnlem(ihbar.enlem ?? null);
    setDuzenBoylam(ihbar.boylam ?? null);
    setHaritaAcik(false);
  }, [ihbar]);

  useEffect(() => {
    if (!ihbar || duzenEnlem === null || duzenBoylam === null) {
      setDuzenAdres("");
      setAdresYukleniyor(false);
      return;
    }
    const controller = new AbortController();
    setAdresYukleniyor(true);
    tersGeocodeAdresGetir(duzenEnlem, duzenBoylam, controller.signal)
      .then((adres) => {
        if (!controller.signal.aborted) {
          setDuzenAdres(adres);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setDuzenAdres("");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setAdresYukleniyor(false);
        }
      });
    return () => controller.abort();
  }, [ihbar, duzenEnlem, duzenBoylam]);

  if (!ihbar) return null;

  const toplamGorsel = gorselOgeleri.length;

  const yeniDosyalarEkle = (secilenler: File[]) => {
    if (secilenler.length === 0) return;
    const kalanKontenjan = Math.max(0, 3 - gorselOgeleri.length);
    if (kalanKontenjan === 0) return;

    const gecerli: DuzenGorselOgesi[] = [];
    for (const f of secilenler) {
      const gorselMi =
        f.type.startsWith("image/") ||
        /\.(jpe?g|png|webp|gif|heic|heif|avif)$/i.test(f.name);
      if (!gorselMi) {
        setHata("Lütfen yalnızca geçerli fotoğraf dosyaları seçin.");
        continue;
      }
      if (f.size > 10 * 1024 * 1024) {
        setHata("Her fotoğraf boyutu en fazla 10 MB olabilir.");
        continue;
      }
      try {
        const previewUrl = URL.createObjectURL(f);
        olusturulanUrllerRef.current.push(previewUrl);
        gecerli.push({
          id: `yeni-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          tip: "yeni",
          file: f,
          previewUrl,
        });
      } catch (err) {
        console.error("Önizleme URL oluşturulamadı:", err);
      }
    }

    if (gecerli.length === 0) return;
    if (gecerli.length > kalanKontenjan) {
      setHata("En fazla 3 fotoğraf ekleyebilirsiniz; ilk sığanlar eklendi.");
    } else {
      setHata("");
    }
    setGorselOgeleri((prev) => [...prev, ...gecerli].slice(0, 3));
  };

  const gorselKaldir = (idx: number) => {
    setGorselOgeleri((prev) => prev.filter((_, i) => i !== idx));
  };

  const kapakYap = (idx: number) => {
    if (idx <= 0 || idx >= gorselOgeleri.length) return;
    setGorselOgeleri((prev) => [prev[idx], ...prev.filter((_, i) => i !== idx)]);
  };

  const duzenlemeKaydet = async (onayla: boolean) => {
    const whatsappIzinli = WHATSAPP_IZINLI_TURLER.includes(form.tur);
    let temizWhatsappTel: string | null = null;
    if (whatsappIzinli && form.whatsapp_tel.trim()) {
      temizWhatsappTel = whatsappNumaraTemizle(form.whatsapp_tel);
      if (!temizWhatsappTel) {
        setHata("Lütfen geçerli bir cep telefonu numarası girin (05XX...).");
        return;
      }
    }

    let temizIlanLinki: string | null = null;
    if (form.tur === "satilik_araniyor" && form.ilan_linki.trim()) {
      try {
        const parsed = new URL(form.ilan_linki.trim());
        if (parsed.protocol !== "https:") {
          setHata("İlan linki güvenlik için https:// ile başlamalıdır.");
          return;
        }
        temizIlanLinki = parsed.toString();
      } catch {
        setHata("Lütfen geçerli bir ilan linki girin (ör. https://www.sahibinden.com/...).");
        return;
      }
    }

    setKaydediliyor(true);
    setHata("");
    const supabase = createClient();
    const sonUrls: string[] = [];

    for (const oge of gorselOgeleri.slice(0, 3)) {
      if (oge.tip === "mevcut") {
        sonUrls.push(oge.url);
        continue;
      }
      const sikisik = await gorselSikistir(oge.file, 1080, 0.82);
      const uzanti = sikisik.name.split(".").pop() || "webp";
      const yol = `${crypto.randomUUID()}.${uzanti}`;
      const { error: yukleHata } = await supabase.storage
        .from("ihbar-gorselleri")
        .upload(yol, sikisik, { contentType: sikisik.type || "image/webp" });
      if (yukleHata) {
        setKaydediliyor(false);
        setHata("Fotoğraf yüklenemedi: " + yukleHata.message);
        return;
      }
      sonUrls.push(
        supabase.storage.from("ihbar-gorselleri").getPublicUrl(yol).data.publicUrl
      );
    }

    const kazaTrafikMi = form.tur === "kaza" || form.tur === "trafik";
    const { temizMetin: linkTemizGovde } = ilanLinkiCikar(form.aciklama.trim());
    const { temizMetin: ucretsizTemizGovde } = ilanUcretsizAyir(linkTemizGovde);
    const { temizMetin: aciklamaGovde } = ilanFiyatAyir(ucretsizTemizGovde);
    const ucretsizSatir = form.tur === "satilik_araniyor" && form.ucretsiz ? "\nÜcret: Ücretsiz" : "";
    const kiralikMi = /^\[Kiralık\]/i.test(form.baslik.trim());
    const fiyatSatir =
      form.tur === "satilik_araniyor" && !form.ucretsiz && form.fiyat.trim()
        ? `\nFiyat: ${form.fiyat.trim()} ₺${kiralikMi ? " / ay" : ""}`
        : "";
    const linkliGovde = `${aciklamaGovde}${ucretsizSatir}${fiyatSatir}${
      temizIlanLinki ? `\nİlan Linki: ${temizIlanLinki}` : ""
    }`;
    const tamAciklama = form.baslik.trim()
      ? `${form.baslik.trim()}\n${linkliGovde}`
      : linkliGovde;
    const guncelle: Record<string, unknown> = {
      tur: form.tur,
      sokak_adi: form.sokak_adi.trim(),
      aciklama: tamAciklama,
      gonderen_ad: form.gonderen_ad.trim() || null,
      gonderen_iletisim: form.gonderen_iletisim.trim() || null,
      whatsapp_tel: whatsappIzinli ? temizWhatsappTel : null,
      instagram_kullanici:
        form.tur === "sahiplendirme" ? instagramKullaniciTemizle(form.instagram_kullanici) : null,
      telefon_paylas: kazaTrafikMi ? false : form.telefon_paylas,
      is_admin: form.is_admin || resmiAdMi(form.gonderen_ad),
      gorsel_url: sonUrls[0] ?? null,
      gorsel_urls: sonUrls,
      enlem: duzenEnlem !== null ? Number(duzenEnlem.toFixed(6)) : null,
      boylam: duzenBoylam !== null ? Number(duzenBoylam.toFixed(6)) : null,
      harita_ikon: form.tur === "genel" && form.harita_ikon !== "varsayilan" ? form.harita_ikon : null,
    };
    if (onayla) {
      guncelle.durum = "onaylandi";
    }
    let { error } = await supabase.from("ihbarlar").update(guncelle).eq("id", ihbar.id);
    if (error && (error.code === "PGRST204" || error.message?.includes("gorsel_urls") || error.message?.includes("harita_ikon"))) {
      const { gorsel_urls: _atla, harita_ikon: _atlaIkon, ...yedekGuncelle } = guncelle;
      void _atla;
      void _atlaIkon;
      ({ error } = await supabase.from("ihbarlar").update(yedekGuncelle).eq("id", ihbar.id));
    }
    setKaydediliyor(false);
    if (error) {
      setHata(error.message);
      return;
    }

    const eskiUrls = gorselleriGetir(ihbar);
    const silinecekler = eskiUrls.filter((u) => !sonUrls.includes(u));
    await storageGorselleriSil("ihbar-gorselleri", silinecekler);

    onKapat();
    onKaydedildi();
    router.refresh();
  };

  return (
    <div
      className="fixed inset-0 z-[1200] flex items-end justify-center bg-black/50 p-3 sm:items-center"
      onMouseDown={(e) => {
        backdropMouseDownRef.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (backdropMouseDownRef.current && e.target === e.currentTarget && !kaydediliyor) {
          onKapat();
        }
        backdropMouseDownRef.current = false;
      }}
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-2xl bg-white p-4 pb-[calc(16px+env(safe-area-inset-bottom))] pr-3 shadow-2xl [scrollbar-gutter:stable]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="min-w-0 text-base font-bold text-lacivert">İhbarı Düzenle</h3>
          <button
            type="button"
            disabled={kaydediliyor}
            onClick={onKapat}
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
                <option key={k} value={k}>
                  {v.etiket}
                </option>
              ))}
            </select>
          </div>

          {form.tur === "genel" && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                Harita İkonu <span className="font-normal text-slate-400">(Yalnızca yönetici)</span>
              </label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {GENEL_HARITA_IKONLARI.map((opt) => {
                  const secili = form.harita_ikon === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setForm({ ...form, harita_ikon: opt.id })}
                      className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs font-semibold transition ${
                        secili
                          ? "border-vurgu bg-orange-50 text-lacivert ring-1 ring-vurgu"
                          : "border-gumus-koyu bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <span
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full leading-[0] text-white shadow-sm"
                        style={{ backgroundColor: opt.renk }}
                      >
                        {opt.id === "varsayilan" ? (
                          <Info size={13} />
                        ) : (
                          (() => {
                            const svgDef = GENEL_HARITA_IKON_SVG[opt.id];
                            return (
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                width={13}
                                height={13}
                                viewBox={svgDef.viewBox}
                                preserveAspectRatio="xMidYMid meet"
                                fill={svgDef.fill}
                                stroke={svgDef.stroke}
                                strokeWidth={svgDef.strokeWidth}
                                strokeLinecap={svgDef.stroke !== "none" ? "round" : undefined}
                                strokeLinejoin={svgDef.stroke !== "none" ? "round" : undefined}
                                className="block shrink-0"
                                style={
                                  opt.id === "sari_unlem" || opt.id === "kirmizi_unlem"
                                    ? { transform: "translateY(-1px)" }
                                    : undefined
                                }
                                aria-hidden="true"
                                dangerouslySetInnerHTML={{ __html: svgDef.inner }}
                              />
                            );
                          })()
                        )}
                      </span>
                      <span className="truncate">{opt.etiket}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Başlık</label>
            <input
              className={`${girdi} font-semibold text-[#1B4332] placeholder:font-normal`}
              maxLength={70}
              placeholder="İlan / bildirim başlığı"
              value={form.baslik}
              onChange={(e) => setForm({ ...form, baslik: e.target.value })}
            />
            <KarakterSayaci uzunluk={form.baslik.length} sinir={70} />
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

          {form.tur === "satilik_araniyor" && (
            <div className="space-y-2.5">
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs font-semibold text-emerald-800">
                <input
                  type="checkbox"
                  checked={form.ucretsiz}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      ucretsiz: e.target.checked,
                      fiyat: e.target.checked ? "" : form.fiyat,
                    })
                  }
                  className="h-4 w-4 shrink-0 accent-emerald-600"
                />
                <span>Ücretsiz İlan</span>
              </label>
              {!form.ucretsiz && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Fiyat <span className="font-normal text-slate-400">(Opsiyonel · ₺)</span>
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    className={girdi}
                    placeholder="Ör: 1.500"
                    value={form.fiyat}
                    onChange={(e) => setForm({ ...form, fiyat: fiyatFormatla(e.target.value) })}
                  />
                </div>
              )}
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  İlan Linki <span className="font-normal text-slate-400">(Opsiyonel · Sahibinden / Letgo)</span>
                </label>
                <input
                  type="url"
                  inputMode="url"
                  maxLength={300}
                  className={girdi}
                  placeholder="https://www.sahibinden.com/..."
                  value={form.ilan_linki}
                  onChange={(e) => setForm({ ...form, ilan_linki: e.target.value })}
                />
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Sokak / Konum adı</label>
            <input
              className={girdi}
              maxLength={70}
              required
              value={form.sokak_adi}
              onChange={(e) => setForm({ ...form, sokak_adi: e.target.value })}
            />
            <KarakterSayaci uzunluk={form.sokak_adi.length} sinir={70} />
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-semibold text-slate-600">Konum / Adres</span>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
              <span className="flex min-w-0 flex-1 items-center gap-1.5 text-slate-700">
                <MapPin size={14} className="shrink-0 text-amber-600" />
                <span className="truncate">
                  {duzenEnlem === null || duzenBoylam === null
                    ? "Konum seçilmemiş"
                    : adresYukleniyor
                      ? "Adres alınıyor..."
                      : duzenAdres || `${duzenEnlem.toFixed(5)}, ${duzenBoylam.toFixed(5)}`}
                </span>
              </span>
              <div className="flex shrink-0 items-center gap-1.5">
                {duzenEnlem !== null && duzenBoylam !== null && (
                  <a
                    href={`https://www.google.com/maps?q=${duzenEnlem},${duzenBoylam}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-lacivert transition hover:bg-slate-100"
                  >
                    <ExternalLink size={12} /> Haritada Gör
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setHaritaAcik((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-lacivert transition hover:bg-slate-100"
                >
                  <MapPin size={12} />
                  {haritaAcik ? "Konum Seçimini Kapat" : "Konumu Değiştir"}
                </button>
              </div>
            </div>
            {haritaAcik && (
              <div className="space-y-1">
                <MiniKonumHaritasi
                  key={ihbar.id}
                  baslangicEnlem={duzenEnlem ?? BULGURLU_MERKEZ.lat}
                  baslangicBoylam={duzenBoylam ?? BULGURLU_MERKEZ.lng}
                  onSec={(lat, lng) => {
                    setDuzenEnlem(lat);
                    setDuzenBoylam(lng);
                  }}
                />
                <p className="text-[11px] text-slate-500">
                  Haritayı kaydırarak pini yeni konuma getirin.
                </p>
              </div>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Adınız / Bildiren Kişi (opsiyonel)</label>
            <input
              className={girdi}
              maxLength={40}
              placeholder="Adınız (opsiyonel)"
              value={form.gonderen_ad}
              onChange={(e) => {
                const yeniAd = e.target.value;
                setForm((prev) => ({
                  ...prev,
                  gonderen_ad: yeniAd,
                  is_admin: resmiAdMi(yeniAd) ? true : prev.is_admin,
                }));
              }}
            />
            <KarakterSayaci uzunluk={form.gonderen_ad.length} sinir={40} />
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
            {(form.tur === "kaza" || form.tur === "trafik") && (
              <p className="mt-1 text-[11px] text-slate-500">
                Kaza ve trafik bildirimlerinde telefon numarası yayında gösterilmez.
              </p>
            )}
          </div>

          {WHATSAPP_IZINLI_TURLER.includes(form.tur) && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">WhatsApp Numarası (opsiyonel)</label>
              <input
                className={girdi}
                type="tel"
                inputMode="tel"
                maxLength={16}
                placeholder="05XX XXX XX XX"
                value={form.whatsapp_tel}
                onChange={(e) => setForm({ ...form, whatsapp_tel: whatsappMaskele(e.target.value) })}
              />
            </div>
          )}

          {form.tur === "sahiplendirme" && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Instagram (isteğe bağlı)
              </label>
              <input
                className={girdi}
                type="text"
                maxLength={80}
                placeholder="@kullaniciadi"
                value={form.instagram_kullanici}
                onChange={(e) => setForm({ ...form, instagram_kullanici: e.target.value })}
              />
            </div>
          )}

          {form.tur !== "kaza" && form.tur !== "trafik" && (
            <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-lacivert">
              <input
                type="checkbox"
                className="h-4 w-4 accent-vurgu"
                checked={form.telefon_paylas}
                onChange={(e) => setForm({ ...form, telefon_paylas: e.target.checked })}
              />
              İlanda telefon görünsün mü?
            </label>
          )}

          <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-lacivert">
            <input
              type="checkbox"
              className="h-4 w-4 accent-[#EA580C]"
              checked={form.is_admin}
              onChange={(e) => setForm({ ...form, is_admin: e.target.checked })}
            />
            Resmi / Yönetici İlanı (Onay rozeti göster)
          </label>

          {/* Fotoğraflar Bölümü (Maks. 3) */}
          <div className="rounded-xl border border-slate-200/80 bg-gumus/40 p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">Fotoğraflar</span>
              <span className="text-xs font-medium tabular-nums text-slate-500">{toplamGorsel} / 3</span>
            </div>

            {toplamGorsel > 0 && (
              <div className="mb-3 flex flex-wrap gap-3">
                {gorselOgeleri.map((oge, idx) => {
                  const src = oge.tip === "mevcut" ? oge.url : oge.previewUrl;
                  return (
                    <div key={oge.id} className="flex flex-col items-center gap-1.5">
                      <div
                        className={`relative h-20 w-20 overflow-hidden rounded-xl border border-slate-200 bg-white ${
                          idx === 0 ? "ring-2 ring-[#f97316]" : ""
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={src}
                          alt={`Fotoğraf ${idx + 1}`}
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          disabled={kaydediliyor}
                          onClick={(e) => {
                            e.stopPropagation();
                            gorselKaldir(idx);
                          }}
                          aria-label="Fotoğrafı kaldır"
                          className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-lacivert/85 text-white shadow transition hover:bg-lacivert"
                        >
                          <X size={12} />
                        </button>
                      </div>
                      {idx === 0 ? (
                        <span className="rounded-md bg-[#f97316]/15 px-2 py-0.5 text-[11px] font-semibold text-[#c2410c]">
                          Kapak
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={kaydediliyor}
                          onClick={() => kapakYap(idx)}
                          className="rounded-md border border-[#d5d0c8] bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 transition hover:bg-stone-50 active:scale-95 disabled:opacity-50"
                        >
                          Kapak Yap
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <input
              ref={dosyaInputRef}
              type="file"
              accept="image/*,.heic,.heif,.webp"
              multiple
              className="hidden"
              onChange={(e) => {
                const secilenler = Array.from(e.target.files ?? []);
                e.target.value = "";
                yeniDosyalarEkle(secilenler);
              }}
            />
            <button
              type="button"
              disabled={toplamGorsel >= 3 || kaydediliyor}
              onClick={() => dosyaInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-lacivert shadow-xs transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ImagePlus size={14} /> + Fotoğraf Ekle
            </button>
            <p className="mt-1.5 text-xs text-slate-500">En fazla 3 fotoğraf ekleyebilirsiniz.</p>
          </div>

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
  );
}
