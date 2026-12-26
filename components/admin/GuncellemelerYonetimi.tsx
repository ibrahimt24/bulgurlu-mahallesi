"use client";

import { useMemo, useState } from "react";
import { Check, CheckCircle2, Edit3, Plus, Sparkles, Trash2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useListe } from "@/hooks/useAdminListe";
import type { AppUpdate } from "@/lib/types";
import { VARSAYILAN_MAHALLE, type MahalleId } from "@/lib/mahalleler";
import { AdminListeKontrol, AdminSayfalamaButonu } from "./AdminListeAraclari";
import { ADMIN_BTN, ADMIN_GIRDI, ADMIN_KART } from "./types";

type GuncellemeFiltre = "tumu" | "aktif" | "pasif";

export default function GuncellemelerYonetimi({
  aktifMahalle = VARSAYILAN_MAHALLE,
}: {
  aktifMahalle?: MahalleId;
} = {}) {
  const [liste, yenile] = useListe<AppUpdate>("app_updates", "created_at", false, {
    mahalleId: aktifMahalle,
    ortakDahil: true,
  });
  const [duzenleId, setDuzenleId] = useState<string | null>(null);
  const [version, setVersion] = useState("");
  const [title, setTitle] = useState("");
  const [maddeler, setMaddeler] = useState<string[]>([""]);
  const [mesaj, setMesaj] = useState("");
  const [mesgul, setMesgul] = useState(false);
  const [arama, setArama] = useState("");
  const [filtre, setFiltre] = useState<GuncellemeFiltre>("tumu");
  const [gorunenSayi, setGorunenSayi] = useState(5);
  const [seciliIdler, setSeciliIdler] = useState<string[]>([]);
  const [topluSiliniyor, setTopluSiliniyor] = useState(false);

  const filtrelenmisListe = useMemo(() => {
    const q = arama.trim().toLocaleLowerCase("tr");
    return liste.filter((u) => {
      if (filtre === "aktif" && !u.is_active) return false;
      if (filtre === "pasif" && u.is_active) return false;
      if (!q) return true;
      const maddelerMetni = Array.isArray(u.features) ? u.features.join(" ") : "";
      const metin = [u.version, u.title, maddelerMetni].join(" ").toLocaleLowerCase("tr");
      return metin.includes(q);
    });
  }, [liste, arama, filtre]);

  const gorunenListe = filtrelenmisListe.slice(0, gorunenSayi);
  const kalanAdet = Math.max(0, filtrelenmisListe.length - gorunenListe.length);
  const gorunenIdler = useMemo(() => gorunenListe.map((x) => x.id), [gorunenListe]);
  const tumuSecili = gorunenIdler.length > 0 && gorunenIdler.every((id) => seciliIdler.includes(id));

  const topluSil = async () => {
    if (seciliIdler.length === 0) return;
    if (!confirm(`Seçili ${seciliIdler.length} sürüm kaydı kalıcı olarak silinsin mi?`)) return;
    setTopluSiliniyor(true);
    try {
      const db = createClient();
      const { error } = await db.from("app_updates").delete().in("id", seciliIdler);
      if (error) {
        setMesaj("Toplu silme sırasında hata oluştu: " + error.message);
      } else {
        setMesaj(`${seciliIdler.length} sürüm kaydı silindi.`);
        setSeciliIdler([]);
        yenile();
      }
    } finally {
      setTopluSiliniyor(false);
    }
  };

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
          mahalle_id: "ortak",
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
      <form onSubmit={yayinla} className={`${ADMIN_KART} space-y-3`}>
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
            className={ADMIN_GIRDI}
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
            className={ADMIN_GIRDI}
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
                  className={ADMIN_GIRDI}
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

        <button disabled={mesgul} className={`${ADMIN_BTN} w-full`}>
          {mesgul ? "Kaydediliyor…" : duzenleId ? "Değişiklikleri Kaydet" : "Güncellemeyi Yayınla"}
        </button>
        {mesaj && <p className="text-xs font-semibold text-lacivert">{mesaj}</p>}
      </form>

      <div>
        <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-lacivert">
          Geçmiş Yayınlanan Sürümler ({filtrelenmisListe.length})
        </h3>
        <div className="mb-2.5">
          <AdminListeKontrol
            arama={arama}
            onAramaDegistir={(v) => {
              setArama(v);
              setGorunenSayi(5);
              setSeciliIdler([]);
            }}
            aramaPlaceholder="Sürüm, başlık veya özellik ara..."
            filtre={filtre}
            onFiltreDegistir={(v) => {
              setFiltre(v);
              setGorunenSayi(5);
              setSeciliIdler([]);
            }}
            filtreler={[
              { kod: "tumu", etiket: "Tümü" },
              { kod: "aktif", etiket: "Aktif" },
              { kod: "pasif", etiket: "Pasif" },
            ]}
            gorunenAdet={gorunenListe.length}
            tumuSecili={tumuSecili}
            onTumunuSecDegistir={() => {
              if (tumuSecili) {
                setSeciliIdler((prev) => prev.filter((id) => !gorunenIdler.includes(id)));
              } else {
                setSeciliIdler((prev) => Array.from(new Set([...prev, ...gorunenIdler])));
              }
            }}
            seciliAdet={seciliIdler.length}
            onTopluSil={topluSil}
            topluSiliniyor={topluSiliniyor}
          />
        </div>
        <div className="space-y-2.5">
          {filtrelenmisListe.length === 0 && <p className="text-sm text-slate-500">Kayıt bulunamadı.</p>}
          {gorunenListe.map((u) => {
            const secili = seciliIdler.includes(u.id);
            return (
              <div key={u.id} className={`${ADMIN_KART} space-y-2`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={secili}
                        onChange={() =>
                          setSeciliIdler((prev) =>
                            prev.includes(u.id) ? prev.filter((x) => x !== u.id) : [...prev, u.id],
                          )
                        }
                        aria-label={`${u.version} seç`}
                        className="h-4 w-4 rounded border-slate-300 text-turuncu focus:ring-turuncu"
                      />
                      <span className="rounded-full bg-lacivert px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-white">
                      {u.version}
                    </span>
                    {u.is_active && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-emerald-800">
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
          );
          })}
          <AdminSayfalamaButonu
            toplamAdet={filtrelenmisListe.length}
            kalanAdet={kalanAdet}
            onDahaFazla={() => setGorunenSayi((s) => s + 10)}
            onDahaAz={() => setGorunenSayi(5)}
          />
        </div>
      </div>
    </>
  );
}
