"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, CheckCircle2, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { storageGorselSil, storageGorselleriSil } from "@/lib/storageSil";
import { useListe } from "@/hooks/useAdminListe";
import LightboxModal from "@/components/LightboxModal";
import type { GeriBildirim } from "@/lib/types";
import { VARSAYILAN_MAHALLE, type MahalleId } from "@/lib/mahalleler";
import { AdminListeKontrol, AdminSayfalamaButonu } from "./AdminListeAraclari";
import { ADMIN_KART } from "./types";

type GeriBildirimFiltre = "tumu" | "bekleyen" | "cozulen" | "sikayet" | "oneri";
const GERI_BILDIRIM_FILTRELER: { kod: GeriBildirimFiltre; etiket: string }[] = [
  { kod: "tumu", etiket: "Tümü" },
  { kod: "bekleyen", etiket: "Bekleyen" },
  { kod: "cozulen", etiket: "Çözülen" },
  { kod: "sikayet", etiket: "Şikayet" },
  { kod: "oneri", etiket: "Öneri" },
];

export default function GeriBildirimlerYonetimi({
  aktifMahalle = VARSAYILAN_MAHALLE,
  onDegisim,
}: {
  aktifMahalle?: MahalleId;
  onDegisim?: () => void;
}) {
  const [liste, yenile] = useListe<GeriBildirim>("geri_bildirimler", "created_at", false, {
    mahalleId: aktifMahalle,
  });
  const [buyukGorsel, setBuyukGorsel] = useState<string | null>(null);
  const [arama, setArama] = useState("");
  const [filtre, setFiltre] = useState<GeriBildirimFiltre>("tumu");
  const [gorunenAdet, setGorunenAdet] = useState(5);
  const [seciliIdler, setSeciliIdler] = useState<string[]>([]);
  const [topluSiliniyor, setTopluSiliniyor] = useState(false);

  useEffect(() => {
    let iptal = false;
    const supabase = createClient();
    let timer: ReturnType<typeof setTimeout> | null = null;
    let kanal: ReturnType<typeof supabase.channel> | null = null;

    const tetikle = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        if (!iptal) {
          yenile();
          onDegisim?.();
        }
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
        .channel("admin-geri-bildirimler-realtime")
        .on("postgres_changes", { event: "*", schema: "public", table: "geri_bildirimler" }, tetikle)
        .subscribe();
    };

    baglan();

    return () => {
      iptal = true;
      if (timer) clearTimeout(timer);
      if (kanal) supabase.removeChannel(kanal);
    };
  }, [yenile, onDegisim]);

  useEffect(() => {
    setGorunenAdet(5);
    setSeciliIdler([]);
  }, [filtre, arama]);

  const filtrelenmisListe = useMemo(() => {
    const q = arama.trim().toLocaleLowerCase("tr-TR");
    return liste.filter((g) => {
      const cozulduMu = g.durum === "cozuldu" || Boolean(g.okundu);
      if (filtre === "bekleyen" && cozulduMu) return false;
      if (filtre === "cozulen" && !cozulduMu) return false;
      if (filtre === "sikayet" && g.tur !== "sikayet") return false;
      if (filtre === "oneri" && g.tur !== "oneri") return false;
      if (!q) return true;
      return g.mesaj.toLocaleLowerCase("tr-TR").includes(q);
    });
  }, [liste, filtre, arama]);

  const gorunenListe = filtrelenmisListe.slice(0, gorunenAdet);
  const kalanAdet = filtrelenmisListe.length - gorunenListe.length;
  const gorunenIdler = gorunenListe.map((g) => g.id);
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
    if (!confirm(`Seçili ${adet} geri bildirim kalıcı olarak silinecek. Onaylıyor musunuz?`)) return;
    setTopluSiliniyor(true);
    try {
      const gorseller = liste
        .filter((g) => seciliIdler.includes(g.id))
        .map((g) => g.gorsel_url)
        .filter((u): u is string => Boolean(u));
      const { error } = await createClient().from("geri_bildirimler").delete().in("id", seciliIdler);
      if (error) throw error;
      if (gorseller.length > 0) {
        await storageGorselleriSil("ihbar-gorselleri", gorseller);
      }
      setSeciliIdler([]);
      await yenile();
      onDegisim?.();
    } finally {
      setTopluSiliniyor(false);
    }
  };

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
    const kayit = liste.find((x) => x.id === id);
    await createClient().from("geri_bildirimler").delete().eq("id", id);
    await storageGorselSil("ihbar-gorselleri", kayit?.gorsel_url);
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
            <span className="inline-flex items-center rounded-full bg-red-600 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-white">
              {bekleyenSayisi} yeni
            </span>
          )}
        </div>
        <span className="text-xs text-slate-500">Toplam {liste.length}</span>
      </div>

      <AdminListeKontrol
        arama={arama}
        onAramaDegistir={setArama}
        aramaPlaceholder="Mesaj içinde ara..."
        filtre={filtre}
        onFiltreDegistir={setFiltre}
        filtreler={GERI_BILDIRIM_FILTRELER}
        gorunenAdet={gorunenListe.length}
        tumuSecili={tumuSecili}
        onTumunuSecDegistir={tumunuSecDegistir}
        seciliAdet={seciliIdler.length}
        onTopluSil={topluSil}
        topluSiliniyor={topluSiliniyor}
      />

      {filtrelenmisListe.length === 0 && (
        <p className="text-sm text-slate-500">Bu filtreye uygun şikayet veya öneri yok.</p>
      )}

      {gorunenListe.map((g) => {
        const sikayetMi = g.tur === "sikayet";
        const cozulduMu = g.durum === "cozuldu" || Boolean(g.okundu);
        return (
          <div
            key={g.id}
            className={`${ADMIN_KART} space-y-2.5 ${cozulduMu ? "opacity-75" : ""}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={seciliIdler.includes(g.id)}
                  onChange={() => secimDegistir(g.id)}
                  aria-label="Geri bildirimi seç"
                  className="mr-0.5 h-4 w-4 shrink-0 cursor-pointer accent-vurgu"
                />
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
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-emerald-700">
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

      <AdminSayfalamaButonu
        toplamAdet={filtrelenmisListe.length}
        kalanAdet={kalanAdet}
        onDahaFazla={() => setGorunenAdet((n) => n + 10)}
        onDahaAz={() => setGorunenAdet(5)}
      />

      <LightboxModal url={buyukGorsel} alt="Büyük görsel" onKapat={() => setBuyukGorsel(null)} />
    </div>
  );
}
