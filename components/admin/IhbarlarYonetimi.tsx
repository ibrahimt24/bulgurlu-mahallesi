"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Search, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { anaIlanGorseliBul, duzeltmeTalebiMi, gordumBilgisiMi, gorselleriGetir, kayipBulunanMi } from "@/lib/ihbarYardimci";
import { storageGorselleriSil } from "@/lib/storageSil";
import { useListe } from "@/hooks/useAdminListe";
import { useMesajSilGeriAl } from "@/hooks/useMesajSilGeriAl";
import type { Ihbar, IlanMesaji } from "@/lib/types";
import { VARSAYILAN_MAHALLE, type MahalleId } from "@/lib/mahalleler";
import { AdminSayfalamaButonu } from "./AdminListeAraclari";
import { IhbarKarti } from "./AdminOzet";
import IhbarDuzenleModal from "./IhbarDuzenleModal";
import MesajSilGeriAlBar from "./MesajSilGeriAlBar";
import { ADMIN_GIRDI, ADMIN_KART } from "./types";

type IhbarFiltre =
  | "tumu"
  | "bekleyen"
  | "onayli"
  | "reddedilen"
  | "cozulen"
  | "kayip_bulunan"
  | "kaza_trafik"
  | "etkinlik"
  | "sahiplendirme"
  | "satilik_araniyor"
  | "genel";

const DURUM_FILTRELER: { kod: IhbarFiltre; etiket: string }[] = [
  { kod: "tumu", etiket: "Tümü" },
  { kod: "bekleyen", etiket: "Bekleyen" },
  { kod: "onayli", etiket: "Onaylı" },
  { kod: "reddedilen", etiket: "Reddedilen" },
  { kod: "cozulen", etiket: "Çözülen" },
];

const KATEGORI_FILTRELER: { kod: IhbarFiltre; etiket: string }[] = [
  { kod: "kayip_bulunan", etiket: "Kayıp / Bulunan" },
  { kod: "kaza_trafik", etiket: "Kaza / Trafik" },
  { kod: "etkinlik", etiket: "Etkinlik" },
  { kod: "sahiplendirme", etiket: "Sahiplendirme" },
  { kod: "satilik_araniyor", etiket: "Satılık / Kiralık / Aranıyor" },
  { kod: "genel", etiket: "Genel" },
];

export default function IhbarlarYonetimi({
  aktifMahalle = VARSAYILAN_MAHALLE,
  onSayacDegisti,
}: {
  aktifMahalle?: MahalleId;
  onSayacDegisti?: () => void;
}) {
  const [liste, yenile] = useListe<Ihbar>("ihbarlar", "created_at", false, {
    mahalleId: aktifMahalle,
  });
  const [duzenlenen, setDuzenlenen] = useState<Ihbar | null>(null);
  const [arama, setArama] = useState("");
  const [filtre, setFiltre] = useState<IhbarFiltre>("tumu");
  const [gorunenAdet, setGorunenAdet] = useState(5);
  const [seciliIdler, setSeciliIdler] = useState<string[]>([]);
  const [topluSiliniyor, setTopluSiliniyor] = useState(false);
  const [mesaj, setMesaj] = useState("");
  const [ilanMesajlari, setIlanMesajlari] = useState<IlanMesaji[]>([]);

  const mesajlariYukle = useCallback(async () => {
    const { data, error } = await createClient()
      .from("ilan_mesajlari")
      .select("*")
      .eq("mahalle_id", aktifMahalle)
      .order("created_at", { ascending: false });
    if (!error && Array.isArray(data)) {
      setIlanMesajlari(data as IlanMesaji[]);
    }
  }, [aktifMahalle]);

  useEffect(() => {
    mesajlariYukle();
  }, [mesajlariYukle]);

  useEffect(() => {
    setGorunenAdet(5);
    setSeciliIdler([]);
  }, [filtre, arama]);

  useEffect(() => {
    let iptal = false;
    const supabase = createClient();
    let ihbarChannel: ReturnType<typeof supabase.channel> | null = null;
    let mesajChannel: ReturnType<typeof supabase.channel> | null = null;

    const baglan = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (data.session?.access_token) {
          supabase.realtime.setAuth(data.session.access_token);
        }
      } catch {
        // yoksay
      }
      if (iptal) return;

      ihbarChannel = supabase
        .channel("admin-ihbarlar-changes")
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "ihbarlar" },
          () => {
            yenile();
          }
        )
        .subscribe();

      mesajChannel = supabase
        .channel("admin-ilan-mesajlari-realtime")
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "ilan_mesajlari" },
          () => {
            mesajlariYukle();
            onSayacDegisti?.();
          }
        )
        .subscribe();
    };

    baglan();

    return () => {
      iptal = true;
      if (ihbarChannel) supabase.removeChannel(ihbarChannel);
      if (mesajChannel) supabase.removeChannel(mesajChannel);
    };
  }, [yenile, mesajlariYukle]);

  const mesajHaritasi = useMemo(() => {
    const map: Record<string, IlanMesaji[]> = {};
    for (const m of ilanMesajlari) {
      if (!map[m.ana_ihbar_id]) map[m.ana_ihbar_id] = [];
      map[m.ana_ihbar_id].push(m);
    }
    return map;
  }, [ilanMesajlari]);

  const mesajOkunduDegistir = async (mesajId: string, okundu: boolean) => {
    const { error } = await createClient()
      .from("ilan_mesajlari")
      .update({ okundu_mu: okundu })
      .eq("id", mesajId);
    if (!error) {
      setIlanMesajlari((prev) =>
        prev.map((m) => (m.id === mesajId ? { ...m, okundu_mu: okundu } : m))
      );
      onSayacDegisti?.();
    }
  };

  const { bekleyenId, mesajSil, geriAl } = useMesajSilGeriAl(
    ilanMesajlari,
    setIlanMesajlari,
    onSayacDegisti
  );

  const filtrelenmisListe = useMemo(() => {
    const q = arama.trim().toLocaleLowerCase("tr-TR");
    return liste.filter((i) => {
      if (gordumBilgisiMi(i.aciklama) || duzeltmeTalebiMi(i.aciklama)) return false;
      const tur = i.tur ?? "genel";
      if (filtre === "bekleyen" && i.durum !== "bekliyor" && i.gorsel_durumu !== "bekliyor") return false;
      if (filtre === "onayli" && i.durum !== "onaylandi") return false;
      if (filtre === "reddedilen" && i.durum !== "reddedildi") return false;
      if (filtre === "cozulen" && !i.cozuldu) return false;
      if (filtre === "kayip_bulunan" && !kayipBulunanMi(tur)) return false;
      if (filtre === "kaza_trafik" && tur !== "kaza" && tur !== "trafik") return false;
      if (filtre === "etkinlik" && tur !== "etkinlik") return false;
      if (filtre === "sahiplendirme" && tur !== "sahiplendirme") return false;
      if (filtre === "satilik_araniyor" && tur !== "satilik_araniyor") return false;
      if (filtre === "genel" && tur !== "genel") return false;
      if (!q) return true;
      const metin = [i.sokak_adi, i.aciklama, i.gonderen_ad ?? "", i.gonderen_iletisim ?? ""]
        .join(" ")
        .toLocaleLowerCase("tr-TR");
      return metin.includes(q);
    });
  }, [liste, filtre, arama]);

  const gorunenListe = filtrelenmisListe.slice(0, gorunenAdet);
  const kalanAdet = filtrelenmisListe.length - gorunenListe.length;
  const gorunenIdler = gorunenListe.map((i) => i.id);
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

  const durum = async (id: string, d: Ihbar["durum"]) => { await createClient().from("ihbarlar").update({ durum: d }).eq("id", id); yenile(); onSayacDegisti?.(); };
  const cozulduDegistir = async (id: string, cozuldu: boolean) => {
    const bitis_zamani = cozuldu ? new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() : null;
    await createClient().from("ihbarlar").update({ cozuldu, bitis_zamani }).eq("id", id);
    yenile();
    onSayacDegisti?.();
  };
  const gorselOnayla = async (id: string) => {
    await createClient().from("ihbarlar").update({ gorsel_durumu: "onaylandi" }).eq("id", id);
    yenile();
    onSayacDegisti?.();
  };
  const gorselReddet = async (kayit: Ihbar) => {
    const db = createClient();
    const { error } = await db
      .from("ihbarlar")
      .update({ gorsel_durumu: "reddedildi", gorsel_url: null, gorsel_urls: null })
      .eq("id", kayit.id);
    if (error && (error.code === "PGRST204" || error.message?.includes("gorsel_urls"))) {
      await db.from("ihbarlar").update({ gorsel_durumu: "reddedildi", gorsel_url: null }).eq("id", kayit.id);
    }
    await storageGorselleriSil("ihbar-gorselleri", gorselleriGetir(kayit));
    yenile();
    onSayacDegisti?.();
  };
  const sil = async (id: string) => {
    if (confirm("Silinsin mi?")) {
      const kayit = liste.find((x) => x.id === id);
      await createClient().from("ihbarlar").delete().eq("id", id);
      if (kayit) {
        await storageGorselleriSil("ihbar-gorselleri", gorselleriGetir(kayit));
      }
      yenile();
      onSayacDegisti?.();
    }
  };

  const topluSil = async () => {
    if (seciliIdler.length === 0 || topluSiliniyor) return;
    const adet = seciliIdler.length;
    if (!confirm(`Seçili ${adet} ihbar kalıcı olarak silinecek. Onaylıyor musunuz?`)) return;
    setTopluSiliniyor(true);
    setMesaj("");
    try {
      const gorseller = liste
        .filter((x) => seciliIdler.includes(x.id))
        .flatMap((x) => gorselleriGetir(x));
      const { error } = await createClient().from("ihbarlar").delete().in("id", seciliIdler);
      if (error) throw error;
      if (gorseller.length > 0) {
        await storageGorselleriSil("ihbar-gorselleri", gorseller);
      }
      setSeciliIdler([]);
      setMesaj(`${adet} ihbar silindi.`);
      await yenile();
    } catch (err: any) {
      setMesaj(err?.message ?? "Toplu silme sırasında hata oluştu.");
    } finally {
      setTopluSiliniyor(false);
    }
  };

  return (
    <>
      <div className={`${ADMIN_KART} space-y-2.5 p-3.5`}>
        <div className="flex items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <Search
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              className={`${ADMIN_GIRDI} pl-8`}
              placeholder="Sokak, açıklama veya gönderen ara..."
              value={arama}
              onChange={(e) => setArama(e.target.value)}
            />
          </div>
          {gorunenListe.length > 0 && (
            <button
              type="button"
              onClick={tumunuSecDegistir}
              className="shrink-0 whitespace-nowrap rounded-xl border border-slate-200 bg-gumus px-3 py-2 text-xs font-semibold text-lacivert transition hover:bg-slate-100 active:scale-95"
            >
              {tumuSecili ? "Seçimi Kaldır" : "Tümünü Seç"}
              {seciliIdler.length > 0 ? ` (${seciliIdler.length})` : ""}
            </button>
          )}
        </div>

        <div className="space-y-1">
          <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Durum
          </span>
          <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100/90 p-1">
            {DURUM_FILTRELER.map((opt) => (
              <button
                key={opt.kod}
                type="button"
                onClick={() => setFiltre(opt.kod)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                  filtre === opt.kod
                    ? "bg-vurgu text-white shadow-sm"
                    : "text-slate-600 hover:bg-white/70 hover:text-lacivert"
                }`}
              >
                {opt.etiket}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1">
          <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Kategori
          </span>
          <div className="flex flex-wrap gap-1.5">
            {KATEGORI_FILTRELER.map((opt) => (
              <button
                key={opt.kod}
                type="button"
                onClick={() => setFiltre(opt.kod)}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                  filtre === opt.kod
                    ? "border-lacivert/40 bg-lacivert/10 text-lacivert"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {opt.etiket}
              </button>
            ))}
          </div>
        </div>

        {seciliIdler.length > 0 && (
          <div className="flex justify-end pt-0.5">
            <button
              type="button"
              disabled={topluSiliniyor}
              onClick={topluSil}
              className="inline-flex items-center gap-1 rounded-full bg-acil px-3 py-1 text-[11px] font-bold text-white transition active:scale-95 disabled:opacity-50"
            >
              <Trash2 size={12} />
              {topluSiliniyor ? "Siliniyor…" : `Seçilenleri Sil (${seciliIdler.length})`}
            </button>
          </div>
        )}
      </div>
      {mesaj && <p className="text-xs font-semibold text-lacivert">{mesaj}</p>}
      {filtrelenmisListe.length === 0 && <p className="text-sm text-slate-500">Bu filtreye uygun ihbar yok.</p>}
      {gorunenListe.map((i) => {
        const asilKayit = i.ana_ihbar_id ? liste.find((x) => x.id === i.ana_ihbar_id) : undefined;
        return (
          <IhbarKarti
            key={i.id}
            i={i}
            secili={seciliIdler.includes(i.id)}
            onSecimDegistir={() => secimDegistir(i.id)}
            onDurum={durum}
            onCozuldu={cozulduDegistir}
            onGorselOnayla={gorselOnayla}
            onGorselReddet={gorselReddet}
            onDuzenle={setDuzenlenen}
            onAsilDuzenle={asilKayit ? () => setDuzenlenen(asilKayit) : undefined}
            onAsilSil={asilKayit ? () => sil(asilKayit.id) : undefined}
            onSil={sil}
            yedekGorselUrl={anaIlanGorseliBul(i, liste)}
            mesajlar={mesajHaritasi[i.id]}
            onMesajOkundu={mesajOkunduDegistir}
            onMesajSil={mesajSil}
          />
        );
      })}
      <AdminSayfalamaButonu
        toplamAdet={filtrelenmisListe.length}
        kalanAdet={kalanAdet}
        onDahaFazla={() => setGorunenAdet((n) => n + 10)}
        onDahaAz={() => setGorunenAdet(5)}
      />

      <IhbarDuzenleModal
        ihbar={duzenlenen}
        onKapat={() => setDuzenlenen(null)}
        onKaydedildi={yenile}
      />

      <MesajSilGeriAlBar bekleyenId={bekleyenId} onGeriAl={geriAl} />
    </>
  );
}
