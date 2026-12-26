"use client";

import { useEffect, useRef, useState } from "react";
import { Eye, EyeOff, ImagePlus, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { gorselSikistir } from "@/lib/gorselSikistir";
import { storageGorselSil } from "@/lib/storageSil";
import { gorselYukle } from "@/hooks/useAdminListe";
import { MAHALLELER, VARSAYILAN_MAHALLE, type MahalleId } from "@/lib/mahalleler";
import { ADMIN_BTN, ADMIN_GIRDI, ADMIN_KART } from "./types";

export interface OzelKart {
  id: number;
  mahalle_id?: MahalleId;
  aktif: boolean;
  baslik: string | null;
  gorsel_url: string | null;
  updated_at?: string | null;
}

export default function OzelKartYonetimi({
  aktifMahalle = VARSAYILAN_MAHALLE,
}: {
  aktifMahalle?: MahalleId;
}) {
  const [aktif, setAktif] = useState(false);
  const [baslik, setBaslik] = useState("");
  const [gorselUrl, setGorselUrl] = useState<string | null>(null);
  const [dosya, setDosya] = useState<File | null>(null);
  const [onizleme, setOnizleme] = useState<string | null>(null);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [mesaj, setMesaj] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let iptal = false;
    setYukleniyor(true);
    setMesaj("");
    setDosya(null);
    if (inputRef.current) inputRef.current.value = "";
    createClient()
      .from("ozel_kart")
      .select("id, mahalle_id, aktif, baslik, gorsel_url, updated_at")
      .eq("mahalle_id", aktifMahalle)
      .maybeSingle()
      .then(({ data, error }) => {
        if (iptal) return;
        if (error) {
          setMesaj("Özel kart tablosu henüz oluşturulmadıysa supabase/ozel_kart.sql ve coklu_mahalle_faz1.sql dosyalarını çalıştırın.");
        } else if (data) {
          setAktif(Boolean(data.aktif));
          setBaslik(data.baslik ?? "");
          setGorselUrl(data.gorsel_url ?? null);
        } else {
          setAktif(false);
          setBaslik("");
          setGorselUrl(null);
        }
        setYukleniyor(false);
      });
    return () => {
      iptal = true;
    };
  }, [aktifMahalle]);

  useEffect(() => {
    if (!dosya) {
      setOnizleme(null);
      return;
    }
    const url = URL.createObjectURL(dosya);
    setOnizleme(url);
    return () => URL.revokeObjectURL(url);
  }, [dosya]);

  const gosterilenGorsel = onizleme ?? gorselUrl;

  const kaydet = async (e: React.FormEvent) => {
    e.preventDefault();
    setKaydediliyor(true);
    setMesaj("");
    try {
      const eskiUrl = gorselUrl;
      let yeniUrl = gorselUrl;

      if (dosya) {
        const sikisik = await gorselSikistir(dosya, 1080, 0.82);
        yeniUrl = await gorselYukle("duyuru-gorselleri", sikisik);
      }

      const rowId = aktifMahalle === "unalan" ? 2 : 1;
      const { error } = await createClient()
        .from("ozel_kart")
        .upsert(
          {
            id: rowId,
            mahalle_id: aktifMahalle,
            aktif,
            baslik: baslik.trim() || null,
            gorsel_url: yeniUrl,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "mahalle_id" }
        );

      if (error) throw error;

      if (dosya && eskiUrl && eskiUrl !== yeniUrl) {
        await storageGorselSil("duyuru-gorselleri", eskiUrl);
      }

      setGorselUrl(yeniUrl);
      setDosya(null);
      if (inputRef.current) inputRef.current.value = "";
      setMesaj(aktif ? "Özel kart kaydedildi ve ana sayfada yayında." : "Özel kart kaydedildi (gizli).");
    } catch (err) {
      setMesaj(err instanceof Error ? err.message : "Özel kart kaydedilemedi.");
    } finally {
      setKaydediliyor(false);
    }
  };

  const gorselKaldir = async () => {
    if (!gorselUrl && !dosya) return;
    if (dosya) {
      setDosya(null);
      if (inputRef.current) inputRef.current.value = "";
      return;
    }
    setKaydediliyor(true);
    setMesaj("");
    try {
      const silinecek = gorselUrl;
      const rowId = aktifMahalle === "unalan" ? 2 : 1;
      const { error } = await createClient()
        .from("ozel_kart")
        .upsert(
          {
            id: rowId,
            mahalle_id: aktifMahalle,
            aktif: false,
            baslik: baslik.trim() || null,
            gorsel_url: null,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "mahalle_id" }
        );
      if (error) throw error;
      if (silinecek) {
        await storageGorselSil("duyuru-gorselleri", silinecek);
      }
      setGorselUrl(null);
      setAktif(false);
      setMesaj("Görsel kaldırıldı ve kart gizlendi.");
    } catch (err) {
      setMesaj(err instanceof Error ? err.message : "Görsel kaldırılamadı.");
    } finally {
      setKaydediliyor(false);
    }
  };

  return (
    <form onSubmit={kaydet} className={`${ADMIN_KART} mb-4 space-y-2.5`}>
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="font-bold text-lacivert">Özel Kart / Duyuru Görseli</h2>
          <p className="text-[11px] text-slate-500">
            {MAHALLELER.find((m) => m.id === aktifMahalle)?.etiket ?? "Bulgurlu Mahallesi"} ana sayfasında en üstte opsiyonel haber vitrini boyutunda (h-48) görsel kartı gösterir.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAktif((v) => !v)}
          disabled={yukleniyor || kaydediliyor}
          aria-pressed={aktif}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition active:scale-95 ${
            aktif
              ? "border-emerald-300 bg-emerald-100 text-emerald-800"
              : "border-slate-200 bg-slate-100 text-slate-600"
          }`}
        >
          {aktif ? <Eye size={14} /> : <EyeOff size={14} />}
          {aktif ? "Gösteriliyor" : "Gizli"}
        </button>
      </div>

      <input
        type="text"
        className={ADMIN_GIRDI}
        placeholder="Başlık (isteğe bağlı)"
        maxLength={90}
        value={baslik}
        onChange={(e) => setBaslik(e.target.value)}
      />

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          setDosya(e.target.files?.[0] ?? null);
          setMesaj("");
        }}
      />

      {gosterilenGorsel ? (
        <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
          <div className="h-48 w-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={gosterilenGorsel}
              alt={baslik || "Özel kart önizleme"}
              className="h-full w-full object-cover object-center"
            />
          </div>
          <div className="absolute right-2 top-2 flex gap-1.5">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={kaydediliyor}
              className="rounded-lg bg-black/65 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm"
            >
              Değiştir
            </button>
            <button
              type="button"
              onClick={gorselKaldir}
              disabled={kaydediliyor}
              aria-label="Görseli kaldır"
              className="rounded-lg bg-red-600/85 p-1.5 text-white backdrop-blur-sm"
            >
              <Trash2 size={13} />
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={kaydediliyor}
          className="flex h-48 w-full flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 text-xs font-semibold text-slate-600 transition hover:border-vurgu hover:text-vurgu"
        >
          <ImagePlus size={22} />
          <span>Görsel Seç / Yükle (Hero Vitrini Boyutu)</span>
        </button>
      )}

      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] text-slate-500">
          Ana Sayfada Göster / Gizle anahtarını değiştirdikten sonra kaydedin.
        </span>
        <button
          type="submit"
          disabled={yukleniyor || kaydediliyor}
          className={`${ADMIN_BTN} shrink-0`}
        >
          {kaydediliyor ? "Kaydediliyor…" : "Kaydet"}
        </button>
      </div>

      {mesaj && (
        <p className="text-xs font-medium text-emerald-700">{mesaj}</p>
      )}
    </form>
  );
}
