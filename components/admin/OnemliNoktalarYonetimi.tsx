"use client";

import { useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Download, MapPin, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { telefonMaskele } from "@/lib/formYardimci";
import { useListe } from "@/hooks/useAdminListe";
import KarakterSayaci from "@/components/KarakterSayaci";
import { IMPORTANT_PLACE_BILGI, type ImportantPlace, type ImportantPlaceCategory } from "@/lib/types";
import { VARSAYILAN_MAHALLE, type MahalleId } from "@/lib/mahalleler";
import { AdminListeKontrol, AdminSayfalamaButonu } from "./AdminListeAraclari";
import { ADMIN_BTN, ADMIN_GIRDI, ADMIN_KART } from "./types";

type NoktaFiltre = "tumu" | "aktif" | "pasif" | ImportantPlaceCategory;

const MapPicker = dynamic(() => import("@/components/map/MapPicker"), {
  ssr: false,
  loading: () => <div className="flex h-64 items-center justify-center rounded-xl bg-gumus-koyu text-sm text-slate-500">Harita yükleniyor…</div>,
});

export default function OnemliNoktalarYonetimi({
  aktifMahalle = VARSAYILAN_MAHALLE,
}: {
  aktifMahalle?: MahalleId;
} = {}) {
  const [liste, yenile] = useListe<ImportantPlace>("important_places", "name", true, {
    mahalleId: aktifMahalle,
    ortakDahil: true,
  });
  const bos = {
    name: "",
    category: "ECZANE" as ImportantPlaceCategory,
    address: "",
    phone: "",
    aciklama: "",
    lat: "",
    lng: "",
  };
  const [duzenleId, setDuzenleId] = useState<string | null>(null);
  const [f, setF] = useState(bos);
  const [mesaj, setMesaj] = useState("");
  const [otoYukleniyor, setOtoYukleniyor] = useState(false);
  const [arama, setArama] = useState("");
  const [filtre, setFiltre] = useState<NoktaFiltre>("tumu");
  const [gorunenSayi, setGorunenSayi] = useState(5);
  const [seciliIdler, setSeciliIdler] = useState<string[]>([]);
  const [topluSiliniyor, setTopluSiliniyor] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const filtrelenmisListe = useMemo(() => {
    const q = arama.trim().toLocaleLowerCase("tr");
    return liste.filter((p) => {
      if (filtre === "aktif" && !p.is_active) return false;
      if (filtre === "pasif" && p.is_active) return false;
      if (
        (filtre === "ECZANE" || filtre === "SAGLIK_OCAGI" || filtre === "BENZINLIK" || filtre === "MUHTARLIK") &&
        p.category !== filtre
      ) {
        return false;
      }
      if (!q) return true;
      const etiket = IMPORTANT_PLACE_BILGI[p.category]?.etiket ?? p.category;
      const metin = [p.name, p.address ?? "", p.phone ?? "", p.aciklama ?? "", etiket].join(" ").toLocaleLowerCase("tr");
      return metin.includes(q);
    });
  }, [liste, arama, filtre]);

  const gorunenListe = filtrelenmisListe.slice(0, gorunenSayi);
  const kalanAdet = Math.max(0, filtrelenmisListe.length - gorunenListe.length);
  const gorunenIdler = useMemo(() => gorunenListe.map((x) => x.id), [gorunenListe]);
  const tumuSecili = gorunenIdler.length > 0 && gorunenIdler.every((id) => seciliIdler.includes(id));

  const topluSil = async () => {
    if (seciliIdler.length === 0) return;
    if (!confirm(`Seçili ${seciliIdler.length} sabit nokta kalıcı olarak silinsin mi?`)) return;
    setTopluSiliniyor(true);
    try {
      const db = createClient();
      const { error } = await db.from("important_places").delete().in("id", seciliIdler);
      if (error) {
        setMesaj("Toplu silme sırasında hata oluştu: " + error.message);
      } else {
        setMesaj(`${seciliIdler.length} sabit nokta silindi.`);
        setSeciliIdler([]);
        yenile();
      }
    } finally {
      setTopluSiliniyor(false);
    }
  };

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
      aciklama: f.aciklama.trim() || null,
      lat: enlem,
      lng: boylam,
    };

    const db = createClient();
    const { error } = duzenleId
      ? await db.from("important_places").update(payload).eq("id", duzenleId)
      : await db.from("important_places").insert({ ...payload, mahalle_id: aktifMahalle, is_active: true });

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
      aciklama: p.aciklama ?? "",
      lat: String(p.lat),
      lng: String(p.lng),
    });
    setMesaj("");
    requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  return (
    <>
      <div className={`${ADMIN_KART} space-y-2`}>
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

      <form ref={formRef} onSubmit={kaydet} className={`${ADMIN_KART} scroll-mt-4 space-y-2`}>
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
            className={ADMIN_GIRDI}
            placeholder="Yer adı * (örn. Bulgurlu Aile Sağlığı Merkezi)"
            required
            maxLength={70}
            value={f.name}
            onChange={(e) => setF({ ...f, name: e.target.value })}
          />
          <KarakterSayaci uzunluk={f.name.length} sinir={70} />
        </div>
        <select
          className={ADMIN_GIRDI}
          value={f.category}
          onChange={(e) => setF({ ...f, category: e.target.value as ImportantPlaceCategory })}
        >
          <option value="ECZANE">Eczane</option>
          <option value="SAGLIK_OCAGI">Sağlık Ocağı</option>
          <option value="BENZINLIK">Benzinlik</option>
          <option value="MUHTARLIK">Muhtarlık / Kamu</option>
        </select>
        <input
          className={ADMIN_GIRDI}
          placeholder="Açık adres (opsiyonel)"
          value={f.address}
          onChange={(e) => setF({ ...f, address: e.target.value })}
        />
        <input
          className={ADMIN_GIRDI}
          type="tel"
          inputMode="numeric"
          maxLength={14}
          placeholder="Telefon (05XX XXX XX XX)"
          value={f.phone}
          onChange={(e) => setF({ ...f, phone: telefonMaskele(e.target.value) })}
        />
        <textarea
          className={ADMIN_GIRDI}
          rows={2}
          maxLength={300}
          placeholder="Kısa not / açıklama (opsiyonel · ör. çalışma saati, aktarma bilgisi)"
          value={f.aciklama}
          onChange={(e) => setF({ ...f, aciklama: e.target.value })}
        />

        <MapPicker
          enlem={enlem != null && !Number.isNaN(enlem) ? enlem : null}
          boylam={boylam != null && !Number.isNaN(boylam) ? boylam : null}
          onSec={(lat, lng) => setF((prev) => ({ ...prev, lat: lat.toFixed(6), lng: lng.toFixed(6) }))}
          yukseklik="h-52"
        />

        <div className="grid grid-cols-2 gap-2">
          <input
            className={ADMIN_GIRDI}
            placeholder="Enlem *"
            required
            value={f.lat}
            onChange={(e) => setF({ ...f, lat: e.target.value })}
          />
          <input
            className={ADMIN_GIRDI}
            placeholder="Boylam *"
            required
            value={f.lng}
            onChange={(e) => setF({ ...f, lng: e.target.value })}
          />
        </div>

        <button className={`${ADMIN_BTN} w-full`}>
          {duzenleId ? "Değişiklikleri Kaydet" : "Noktayı Ekle"}
        </button>
      </form>

      <div className="space-y-2">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-lacivert">
          Kayıtlı Sabit Noktalar ({filtrelenmisListe.length})
        </h3>
        <AdminListeKontrol
          arama={arama}
          onAramaDegistir={(v) => {
            setArama(v);
            setGorunenSayi(5);
            setSeciliIdler([]);
          }}
          aramaPlaceholder="Nokta adı, adres veya telefon ara..."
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
            { kod: "ECZANE", etiket: "Eczane" },
            { kod: "SAGLIK_OCAGI", etiket: "Sağlık Ocağı" },
            { kod: "BENZINLIK", etiket: "Benzinlik" },
            { kod: "MUHTARLIK", etiket: "Muhtarlık" },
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
        {filtrelenmisListe.length === 0 && <p className="text-sm text-slate-500">Kayıt bulunamadı.</p>}
        {gorunenListe.map((p) => {
          const b = IMPORTANT_PLACE_BILGI[p.category] ?? IMPORTANT_PLACE_BILGI.MUHTARLIK;
          const secili = seciliIdler.includes(p.id);
          return (
            <div key={p.id} className={`${ADMIN_KART} flex items-start justify-between gap-2`}>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={secili}
                    onChange={() =>
                      setSeciliIdler((prev) =>
                        prev.includes(p.id) ? prev.filter((x) => x !== p.id) : [...prev, p.id],
                      )
                    }
                    aria-label={`${p.name} seç`}
                    className="h-4 w-4 rounded border-slate-300 text-turuncu focus:ring-turuncu"
                  />
                  <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-wide ${b.rozet}`}>
                    {b.etiket}
                  </span>
                  {!p.is_active && (
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-slate-500">
                      Pasif
                    </span>
                  )}
                </div>
                <p className="mt-1 min-w-0 w-full break-words [overflow-wrap:anywhere] text-sm font-bold text-lacivert">{p.name}</p>
                {p.address && <p className="min-w-0 w-full break-words [overflow-wrap:anywhere] text-xs text-slate-500">{p.address}</p>}
                {p.aciklama && <p className="mt-0.5 min-w-0 w-full break-words [overflow-wrap:anywhere] text-xs text-slate-600">{p.aciklama}</p>}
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
        <AdminSayfalamaButonu
          toplamAdet={filtrelenmisListe.length}
          kalanAdet={kalanAdet}
          onDahaFazla={() => setGorunenSayi((s) => s + 10)}
          onDahaAz={() => setGorunenSayi(5)}
        />
      </div>
    </>
  );
}
