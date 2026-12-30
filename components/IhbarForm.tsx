"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Camera, ChevronDown, ChevronRight, ChevronUp, Clock, Image as ImageIcon, Landmark, LocateFixed, MapPin, Send, Trash2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { IHBAR_TURU_BILGI, WHATSAPP_IZINLI_TURLER, type GorselDurumu, type IhbarTuru } from "@/lib/types";
import { mahalleMerkeziGetir, VARSAYILAN_MAHALLE, type MahalleId } from "@/lib/mahalleler";
import {
  ACIKLAMA_TELEFON_UYARI,
  metindeTelefonVarMi,
  telefonMaskele,
} from "@/lib/formYardimci";
import KvkkToplulukEtiket from "@/components/KvkkToplulukEtiket";
import { fiyatFormatla, instagramKullaniciTemizle, whatsappNumaraTemizle } from "@/lib/ihbarYardimci";
import { gorselSikistir } from "@/lib/gorselSikistir";
import FormOnayModal from "@/components/FormOnayModal";
import KarakterSayaci from "@/components/KarakterSayaci";

const MapPicker = dynamic(() => import("@/components/map/MapPicker"), {
  ssr: false,
  loading: () => (
    <div className="flex h-48 items-center justify-center rounded-xl bg-gumus text-xs text-slate-500">
      Harita yükleniyor…
    </div>
  ),
});

const BASLIK_PLACEHOLDER: Record<IhbarTuru, string> = {
  genel: "Örn: Sokak lambası arızası, su patlağı, yol çukuru...",
  kayip_hayvan: "Örn: Bulgurlu Cad. civarında kayıp tekir kedi",
  bulunan_hayvan: "Örn: Bulgurlu Metro çıkışı bulunan köpek",
  kayip_esya: "Örn: Karlıdere Cad. civarında kayıp anahtarlık",
  bulunan_esya: "Örn: Mimoza Parkı bankta bulunan cüzdan",
  kaza: "Örn: Bulgurlu Cad. kavşağında maddi hasarlı kaza",
  trafik: "Örn: Libadiye Cad. yönü yol çalışması / yoğunluk",
  etkinlik: "Örn: Dostluk Parkı'nda hafta sonu kermesi",
  sahiplendirme: "Örn: 3 aylık tekir kedi, aşıları tam, ücretsiz yuva arıyoruz...",
  satilik_araniyor: "Örn: Temiz kullanılmış bebek arabası / bisiklet aranıyor...",
};

const ACIKLAMA_PLACEHOLDER: Record<IhbarTuru, string> = {
  genel: "Konum, sorun veya paylaşmak istediğiniz diğer detayları yazın...",
  kayip_hayvan: "Türü, rengi, tasması, son görüldüğü yer ve iletişim notu...",
  bulunan_hayvan: "Bulunduğu nokta, genel durumu, güvende mi ve iletişim notu...",
  kayip_esya: "Eşyanın özellikleri, nerede düşmüş olabileceği ve iletişim notu...",
  bulunan_esya: "Eşyanın genel tanımı (detay vermeden), teslim/iletişim notu...",
  kaza: "Hangi yön kapalı, yaralanma/ambulans durumu, sürücülere uyarı...",
  trafik: "Çalışmanın kapsamı, kapalı şerit veya alternatif güzergah notu...",
  etkinlik: "Tarih, saat, katılım şartları ve kısa etkinlik bilgisi...",
  sahiplendirme: "Yaşı, cinsiyeti, sağlık/aşı durumu, uyumu ve iletişim notu...",
  satilik_araniyor: "Durumu, fiyatı (satılıksa), teslim şekli ve iletişim notu...",
};

const CANLI_SPAM_SURESI_MS = 5 * 60_000;

function yerelTarihSaatFormatla(d: Date): string {
  const yil = d.getFullYear();
  const ay = String(d.getMonth() + 1).padStart(2, "0");
  const gun = String(d.getDate()).padStart(2, "0");
  const saat = String(d.getHours()).padStart(2, "0");
  const dk = String(d.getMinutes()).padStart(2, "0");
  return `${yil}-${ay}-${gun}T${saat}:${dk}`;
}

function cihazId(): string {
  let id = localStorage.getItem("cihaz_id");
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem("cihaz_id", id);
  }
  return id;
}

export default function IhbarForm({
  varsayilanTur = null,
  sadeceKayipBulunan = false,
  varsayilanSokak,
  varsayilanEnlem = null,
  varsayilanBoylam = null,
  aktifMahalle = VARSAYILAN_MAHALLE,
  onBasariliKapat,
  onKayitBasarili,
  onBelediyeAc,
}: {
  varsayilanTur?: IhbarTuru | null;
  sadeceKayipBulunan?: boolean;
  varsayilanSokak?: string;
  varsayilanEnlem?: number | null;
  varsayilanBoylam?: number | null;
  aktifMahalle?: MahalleId;
  onBasariliKapat?: () => void;
  onKayitBasarili?: () => void;
  onBelediyeAc?: () => void;
}) {
  const [tur, setTur] = useState<IhbarTuru | null>(varsayilanTur);
  const [satilikAltTur, setSatilikAltTur] = useState<"satilik" | "kiralik" | "araniyor">("satilik");
  const [satilikUcretsiz, setSatilikUcretsiz] = useState(false);
  const [satilikFiyat, setSatilikFiyat] = useState("");
  const [ad, setAd] = useState("");
  const [iletisim, setIletisim] = useState("");
  const [whatsappTel, setWhatsappTel] = useState("");
  const [whatsappAyniNumara, setWhatsappAyniNumara] = useState(false);
  const [farkliWhatsappAcik, setFarkliWhatsappAcik] = useState(false);
  const [instagramKullanici, setInstagramKullanici] = useState("");
  const [ilanLinki, setIlanLinki] = useState("");
  const [telefonPaylas, setTelefonPaylas] = useState(false);
  const [toplulukKabul, setToplulukKabul] = useState(false);
  const [sokak, setSokak] = useState((varsayilanSokak ?? "").slice(0, 70));
  const [baslik, setBaslik] = useState("");
  const [aciklama, setAciklama] = useState("");
  const [kazaSureDk, setKazaSureDk] = useState<30 | 60>(30);
  const [trafikSureDk, setTrafikSureDk] = useState<60 | 120 | 240 | 720 | 1440>(60);
  const [genelSureSaat, setGenelSureSaat] = useState<1 | 3 | 6 | 24 | 72 | 168 | null>(1);
  const [etkinlikBitis, setEtkinlikBitis] = useState<string>(() =>
    yerelTarihSaatFormatla(new Date(Date.now() + 24 * 60 * 60_000))
  );
  const [sonGonderimBilgi, setSonGonderimBilgi] = useState<{
    dogrudanYayin: boolean;
    gorselBekliyor: boolean;
  }>({ dogrudanYayin: false, gorselBekliyor: false });
  const [dosyalar, setDosyalar] = useState<File[]>([]);
  const [onizlemeler, setOnizlemeler] = useState<string[]>([]);
  const [gorselUyari, setGorselUyari] = useState("");
  const [haritaAcik, setHaritaAcik] = useState(false);
  const [enlem, setEnlem] = useState<number | null>(varsayilanEnlem ?? null);
  const [boylam, setBoylam] = useState<number | null>(varsayilanBoylam ?? null);
  const [konumAliniyor, setKonumAliniyor] = useState(false);
  const [konumHata, setKonumHata] = useState("");
  const [durum, setDurum] = useState<"bos" | "gonderiliyor" | "tamam" | "hata">("bos");
  const [mesaj, setMesaj] = useState("");

  const kameraRef = useRef<HTMLInputElement>(null);
  const galeriRef = useRef<HTMLInputElement>(null);
  const gonderiliyorRef = useRef(false);
  const adresIstekRef = useRef(0);

  const adresiGetirVeYaz = (lat: number, lng: number) => {
    const istekNo = adresIstekRef.current + 1;
    adresIstekRef.current = istekNo;
    fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=tr`
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (adresIstekRef.current !== istekNo) return;
        const addr = data?.address;
        if (!addr) return;
        const sokakParca = addr.road || addr.pedestrian || addr.street || addr.neighbourhood || "";
        const mahalleParca = addr.suburb || addr.quarter || addr.neighbourhood || "";
        const ilceParca = addr.town || addr.city_district || addr.district || addr.county || addr.city || "";
        const parcalar: string[] = [];
        for (const p of [sokakParca, mahalleParca, ilceParca]) {
          const temiz = typeof p === "string" ? p.trim() : "";
          if (
            temiz &&
            !parcalar.some((x) => x.toLocaleLowerCase("tr-TR") === temiz.toLocaleLowerCase("tr-TR"))
          ) {
            parcalar.push(temiz);
          }
        }
        const adres = parcalar.join(", ").slice(0, 70).replace(/,\s*$/, "").trim();
        if (adres) {
          setSokak(adres);
        }
      })
      .catch(() => {
        // Adres alınamazsa kullanıcı elle yazabilir
      });
  };

  useEffect(() => {
    setTur(varsayilanTur);
  }, [varsayilanTur]);

  useEffect(() => {
    if (varsayilanSokak !== undefined) {
      setSokak(varsayilanSokak.slice(0, 70));
    }
  }, [varsayilanSokak]);

  useEffect(() => {
    setEnlem(varsayilanEnlem ?? null);
    setBoylam(varsayilanBoylam ?? null);
  }, [varsayilanEnlem, varsayilanBoylam]);

  useEffect(() => {
    if (dosyalar.length === 0) {
      setOnizlemeler([]);
      return;
    }
    const urller: string[] = [];
    for (const f of dosyalar) {
      try {
        urller.push(URL.createObjectURL(f));
      } catch (err) {
        console.error("Önizleme URL oluşturulamadı:", err);
        setGorselUyari("Seçilen fotoğraflardan biri önizlenemedi.");
      }
    }
    setOnizlemeler(urller);
    return () => {
      urller.forEach((u) => {
        try {
          URL.revokeObjectURL(u);
        } catch {
          // yoksay
        }
      });
    };
  }, [dosyalar]);

  const dosyalarSec = (secilenler: File[]) => {
    if (secilenler.length === 0) return;

    const gecerli: File[] = [];
    let uyari = "";
    for (const f of secilenler) {
      const gorselMi =
        f.type.startsWith("image/") ||
        /\.(jpe?g|png|webp|gif|heic|heif|avif)$/i.test(f.name);
      if (!gorselMi) {
        uyari = "Lütfen yalnızca geçerli fotoğraf dosyaları seçin (JPG, PNG, WEBP, HEIC).";
        continue;
      }
      if (f.size > 10 * 1024 * 1024) {
        uyari = "Her fotoğraf boyutu en fazla 10 MB olabilir.";
        continue;
      }
      gecerli.push(f);
    }

    if (gecerli.length === 0) {
      if (uyari) {
        setGorselUyari(uyari);
        setDurum("hata");
        setMesaj(uyari);
      }
      return;
    }

    if (durum === "hata") {
      setDurum("bos");
      setMesaj("");
    }

    setDosyalar((prev) => {
      const toplam = prev.length + gecerli.length;
      if (toplam > 3) {
        setGorselUyari("En fazla 3 fotoğraf ekleyebilirsiniz; ilk 3 fotoğraf seçildi.");
      } else {
        setGorselUyari(uyari);
      }
      return [...prev, ...gecerli].slice(0, 3);
    });
  };

  const dosyaKaldir = (idx: number) => {
    setGorselUyari("");
    setDosyalar((prev) => prev.filter((_, i) => i !== idx));
  };

  const konumumuAl = () => {
    if (!navigator.geolocation) {
      setKonumHata("Tarayıcınız konum özelliğini desteklemiyor.");
      return;
    }
    setKonumAliniyor(true);
    setKonumHata("");
    setHaritaAcik(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setEnlem(lat);
        setBoylam(lng);
        setKonumAliniyor(false);
        adresiGetirVeYaz(lat, lng);
      },
      () => {
        setKonumAliniyor(false);
        setKonumHata("Konum izni alınamadı; haritadan sokak üzerine dokunarak seçebilirsiniz.");
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const gonder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (gonderiliyorRef.current) return;

    if (!tur) {
      setDurum("hata");
      setMesaj("Lütfen bir bildirim türü (kategori) seçin.");
      return;
    }

    if (metindeTelefonVarMi(baslik) || metindeTelefonVarMi(aciklama)) {
      setDurum("hata");
      setMesaj(ACIKLAMA_TELEFON_UYARI);
      return;
    }

    if (!toplulukKabul) {
      setDurum("hata");
      setMesaj("Lütfen gönderim öncesi onay kutusunu işaretleyin.");
      return;
    }

    const dogrudanYayin = tur === "kaza" || tur === "trafik";
    const simdi = Date.now();
    const whatsappIzinli = WHATSAPP_IZINLI_TURLER.includes(tur);
    let temizWhatsappTel: string | null = null;

    const hamWhatsapp = farkliWhatsappAcik
      ? whatsappTel.trim()
      : whatsappAyniNumara
        ? iletisim.trim()
        : "";
    if (whatsappIzinli && hamWhatsapp) {
      temizWhatsappTel = whatsappNumaraTemizle(hamWhatsapp);
      if (!temizWhatsappTel) {
        setDurum("hata");
        setMesaj("Lütfen geçerli bir cep telefonu numarası girin (05XX...).");
        return;
      }
    }

    if (dogrudanYayin) {
      const canliAnahtar = tur === "kaza" ? "son_canli_bildirim_kaza" : "son_canli_bildirim_trafik";
      const sonCanli = Number(localStorage.getItem(canliAnahtar) || 0);
      if (simdi - sonCanli < CANLI_SPAM_SURESI_MS) {
        const kalanDk = Math.max(1, Math.ceil((CANLI_SPAM_SURESI_MS - (simdi - sonCanli)) / 60_000));
        setDurum("hata");
        setMesaj(
          tur === "kaza"
            ? `Kaza bildirimleri 5 dakikada en fazla 1 kez gönderilebilir. Lütfen ${kalanDk} dk sonra tekrar deneyin.`
            : `Trafik bildirimleri 5 dakikada en fazla 1 kez gönderilebilir. Lütfen ${kalanDk} dk sonra tekrar deneyin.`
        );
        return;
      }
    } else {
      const son = Number(localStorage.getItem("son_ihbar") || 0);
      if (simdi - son < 60_000) {
        setDurum("hata");
        setMesaj("Lütfen bir dakika sonra tekrar deneyin.");
        return;
      }
    }

    let bitis_zamani: string | null = null;
    if (tur === "kaza") {
      bitis_zamani = new Date(simdi + kazaSureDk * 60_000).toISOString();
    } else if (tur === "trafik") {
      bitis_zamani = new Date(simdi + trafikSureDk * 60_000).toISOString();
    } else if (tur === "etkinlik") {
      const secilenMs = new Date(etkinlikBitis).getTime();
      const maksMs = simdi + 2 * 24 * 60 * 60_000 + 60_000;
      if (!etkinlikBitis || !Number.isFinite(secilenMs) || secilenMs <= simdi) {
        setDurum("hata");
        setMesaj("Lütfen etkinlik için gelecekte geçerli bir bitiş tarih ve saati seçin.");
        return;
      }
      if (secilenMs > maksMs) {
        setDurum("hata");
        setMesaj("Etkinlik bitiş zamanı en fazla 2 gün sonrası olabilir.");
        return;
      }
      bitis_zamani = new Date(secilenMs).toISOString();
    } else if (tur === "genel") {
      bitis_zamani =
        genelSureSaat === null
          ? null
          : new Date(simdi + genelSureSaat * 60 * 60_000).toISOString();
    }

    gonderiliyorRef.current = true;
    setDurum("gonderiliyor");
    setMesaj("");
    try {
      const supabase = createClient();
      const yuklenenUrller: string[] = [];

      for (const f of dosyalar.slice(0, 3)) {
        const sikisik = await gorselSikistir(f, 1080, 0.82);
        const uzanti = sikisik.name.split(".").pop() || "webp";
        const yol = `${crypto.randomUUID()}.${uzanti}`;
        const { error } = await supabase.storage
          .from("ihbar-gorselleri")
          .upload(yol, sikisik, { contentType: sikisik.type || "image/webp" });
        if (error) {
          console.error("Fotoğraf yükleme hatası:", error);
          setDurum("hata");
          setMesaj("Fotoğraf yüklenemedi.");
          return;
        }
        yuklenenUrller.push(
          supabase.storage.from("ihbar-gorselleri").getPublicUrl(yol).data.publicUrl
        );
      }

      const gorsel_url = yuklenenUrller[0] ?? null;
      const gorsel_durumu: GorselDurumu = !gorsel_url
        ? "yok"
        : dogrudanYayin
          ? "bekliyor"
          : "onaylandi";

      const altEtiket =
        tur === "satilik_araniyor"
          ? satilikAltTur === "satilik"
            ? "[Satılık] "
            : satilikAltTur === "kiralik"
              ? "[Kiralık] "
              : "[Aranıyor] "
          : "";
      let temizIlanLinki: string | null = null;
      if (tur === "satilik_araniyor" && ilanLinki.trim()) {
        try {
          const parsed = new URL(ilanLinki.trim());
          if (parsed.protocol !== "https:") {
            setDurum("hata");
            setMesaj("İlan linki güvenlik için https:// ile başlamalıdır.");
            return;
          }
          temizIlanLinki = parsed.toString();
        } catch {
          setDurum("hata");
          setMesaj("Lütfen geçerli bir ilan linki girin (ör. https://www.sahibinden.com/...).");
          return;
        }
      }
      const ucretsizSatir =
        tur === "satilik_araniyor" && satilikAltTur === "satilik" && satilikUcretsiz
          ? "\nÜcret: Ücretsiz"
          : "";
      const fiyatSatir =
        tur === "satilik_araniyor" &&
        (satilikAltTur === "satilik" || satilikAltTur === "kiralik") &&
        !satilikUcretsiz &&
        satilikFiyat.trim()
          ? `\nFiyat: ${satilikFiyat.trim()} ₺${satilikAltTur === "kiralik" ? " / ay" : ""}`
          : "";
      const govdeAciklama = `${aciklama.trim()}${ucretsizSatir}${fiyatSatir}${
        temizIlanLinki ? `\nİlan Linki: ${temizIlanLinki}` : ""
      }`;
      const tamAciklama = baslik.trim()
        ? `${altEtiket}${baslik.trim()}\n${govdeAciklama}`
        : `${altEtiket}${govdeAciklama}`;

      const temelKayit: Record<string, unknown> = {
        tur,
        mahalle_id: aktifMahalle,
        gonderen_ad: ad || null,
        gonderen_iletisim: dogrudanYayin ? null : iletisim.trim() || null,
        telefon_paylas: dogrudanYayin ? false : telefonPaylas && Boolean(iletisim.trim()),
        whatsapp_tel: whatsappIzinli ? temizWhatsappTel : null,
        instagram_kullanici:
          tur === "sahiplendirme" ? instagramKullaniciTemizle(instagramKullanici) : null,
        sokak_adi: sokak,
        aciklama: tamAciklama,
        gorsel_url,
        gorsel_durumu,
        bitis_zamani,
        enlem,
        boylam,
        cihaz_id: cihazId(),
        durum: dogrudanYayin ? "onaylandi" : "bekliyor",
      };

      const gorselUrlsDeger = yuklenenUrller.length > 0 ? yuklenenUrller : null;
      let { error } = await supabase
        .from("ihbarlar")
        .insert({ ...temelKayit, gorsel_urls: gorselUrlsDeger });

      if (error && (error.code === "PGRST204" || error.message?.includes("gorsel_urls"))) {
        ({ error } = await supabase.from("ihbarlar").insert(temelKayit));
      }

      if (error) {
        console.error("İhbar gönderim hatası:", error);
        setDurum("hata");
        setMesaj("Gönderilemedi, tekrar deneyin.");
        return;
      }
      if (dogrudanYayin) {
        const canliAnahtar = tur === "kaza" ? "son_canli_bildirim_kaza" : "son_canli_bildirim_trafik";
        localStorage.setItem(canliAnahtar, String(Date.now()));
      } else {
        localStorage.setItem("son_ihbar", String(Date.now()));
      }
      setSonGonderimBilgi({
        dogrudanYayin,
        gorselBekliyor: gorsel_durumu === "bekliyor",
      });
      onKayitBasarili?.();
      setDurum("tamam");
      setAd("");
      setIletisim("");
      setWhatsappTel("");
      setWhatsappAyniNumara(false);
      setFarkliWhatsappAcik(false);
      setInstagramKullanici("");
      setIlanLinki("");
      setSatilikUcretsiz(false);
      setSatilikFiyat("");
      setTelefonPaylas(false);
      setToplulukKabul(false);
      setSokak("");
      setBaslik("");
      setAciklama("");
      setEnlem(null);
      setBoylam(null);
      setHaritaAcik(false);
      setKonumHata("");
      setDosyalar([]);
      setGorselUyari("");
    } finally {
      gonderiliyorRef.current = false;
    }
  };

  const secenekler: IhbarTuru[] = [
    "kayip_hayvan",
    "bulunan_hayvan",
    "kayip_esya",
    "bulunan_esya",
    "sahiplendirme",
    "etkinlik",
    "trafik",
    "kaza",
    "satilik_araniyor",
    "genel",
  ];

  const girdi = "w-full rounded-2xl border border-[#EAE5DC] bg-white px-3.5 py-2 text-sm text-[#1B4332] outline-none focus:border-[#EA580C]";

  const onayKapat = () => {
    setDurum("bos");
    onBasariliKapat?.();
  };

  return (
    <>
    <form onSubmit={gonder} className="space-y-3 rounded-3xl border border-[#EAE5DC] bg-white p-4 shadow-[0_4px_20px_rgba(27,67,50,0.06)]">
      {onBelediyeAc && (
        <button
          type="button"
          onClick={onBelediyeAc}
          className="mb-3 flex w-full items-center gap-3 rounded-2xl border border-[#EAE5DC] bg-[#FAF8F5] px-3.5 py-2.5 text-left shadow-sm transition hover:bg-white active:scale-[0.99] dark:border-white/10 dark:bg-[#16221C] dark:hover:bg-[#1E2E26]"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100/80 text-[#1B4332] dark:bg-emerald-950/70 dark:text-emerald-300">
            <Landmark className="h-4 w-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold text-[#1B4332] dark:text-[#FAF8F5]">
              Belediyeye Bildir
            </span>
            <span className="block truncate text-[11px] text-slate-500 dark:text-stone-400">
              Üsküdar Belediyesi için hızlı talep metni hazırla
            </span>
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 dark:text-stone-400" />
        </button>
      )}
      <div>
        <p className="mb-1.5 text-xs font-bold text-slate-600">Bildirim Türü</p>
        <div className="grid w-full grid-cols-2 gap-2">
          {secenekler.map((t) => {
            const bilgi = IHBAR_TURU_BILGI[t];
            const secili = tur === t;
            const aktifStil =
              t === "kayip_hayvan"
                ? "border-[#DC2626] bg-[#DC2626] text-white shadow-sm"
                : t === "bulunan_hayvan"
                  ? "border-[#10B981] bg-[#10B981] text-white shadow-sm"
                  : t === "kayip_esya"
                    ? "border-[#7C3AED] bg-[#7C3AED] text-white shadow-sm"
                    : t === "bulunan_esya"
                      ? "border-[#2563EB] bg-[#2563EB] text-white shadow-sm"
                      : t === "kaza"
                        ? "border-[#E11D48] bg-[#E11D48] text-white shadow-sm"
                        : t === "trafik"
                          ? "border-[#D97706] bg-[#D97706] text-white shadow-sm"
                          : t === "etkinlik"
                            ? "border-[#0D9488] bg-[#0D9488] text-white shadow-sm"
                            : t === "sahiplendirme"
                              ? "border-[#DB2777] bg-[#DB2777] text-white shadow-sm"
                              : t === "satilik_araniyor"
                                ? "border-[#92400E] bg-[#92400E] text-white shadow-sm"
                                : "border-[#475569] bg-[#475569] text-white shadow-sm";
            return (
              <button
                key={t}
                type="button"
                onClick={() => setTur(t)}
                className={`flex h-9 w-full items-center justify-center whitespace-nowrap rounded-full border font-semibold tracking-wide transition-all active:scale-95 ${
                  t === "satilik_araniyor"
                    ? "px-1.5 text-[9.5px] sm:px-2 sm:text-[10.5px]"
                    : "px-3 text-[11px]"
                } ${
                  secili ? aktifStil : "border-[#EAE5DC] bg-[#FAF8F5] text-[#1B4332]"
                }`}
              >
                {bilgi.etiket}
              </button>
            );
          })}
        </div>
        {tur === "sahiplendirme" && (
          <p className="mt-1.5 text-xs font-medium text-[#DB2777]">
            Yalnızca ücretsiz sahiplendirme ilanları kabul edilir.
          </p>
        )}
        {tur === "satilik_araniyor" && (
          <div className="mt-2 space-y-2">
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: "satilik", etiket: "Satılık" },
                  { id: "kiralik", etiket: "Kiralık" },
                  { id: "araniyor", etiket: "Aranıyor" },
                ] as const
              ).map((alt) => {
                const altSecili = satilikAltTur === alt.id;
                return (
                  <button
                    key={alt.id}
                    type="button"
                    onClick={() => {
                      setSatilikAltTur(alt.id);
                      if (alt.id !== "satilik") setSatilikUcretsiz(false);
                      if (alt.id === "araniyor") setSatilikFiyat("");
                    }}
                    className={`flex h-8 w-full items-center justify-center rounded-full border text-xs font-semibold transition active:scale-95 ${
                      altSecili
                        ? "border-[#92400E] bg-[#92400E]/10 text-[#92400E] ring-1 ring-[#92400E]/30"
                        : "border-[#EAE5DC] bg-white text-slate-600 hover:bg-[#FAF8F5]"
                    }`}
                  >
                    {alt.etiket}
                  </button>
                );
              })}
            </div>
            {satilikAltTur === "satilik" && (
              <label
                className={`flex cursor-pointer items-center gap-2 rounded-xl border-2 px-3 py-2 text-xs font-semibold transition-all ${
                  satilikUcretsiz
                    ? "border-emerald-500 bg-emerald-100 text-emerald-950 shadow-sm ring-2 ring-emerald-200/70 dark:border-emerald-500/80 dark:bg-emerald-950/60 dark:text-emerald-100 dark:ring-emerald-700/40"
                    : "border-emerald-300 bg-emerald-50/90 text-emerald-900 hover:border-emerald-400 hover:bg-emerald-50 dark:border-emerald-700/60 dark:bg-emerald-950/40 dark:text-emerald-200 dark:hover:border-emerald-600/70 dark:hover:bg-emerald-950/55"
                }`}
              >
                <input
                  type="checkbox"
                  checked={satilikUcretsiz}
                  onChange={(e) => {
                    setSatilikUcretsiz(e.target.checked);
                    if (e.target.checked) setSatilikFiyat("");
                  }}
                  className="h-4 w-4 shrink-0 accent-emerald-600 dark:border-emerald-600/60 dark:bg-white/5 dark:accent-emerald-500"
                />
                <span>Ücretsiz İlan</span>
              </label>
            )}
            {(satilikAltTur === "satilik" || satilikAltTur === "kiralik") && !satilikUcretsiz && (
              <div className="relative">
                <input
                  type="text"
                  inputMode="numeric"
                  className={`${girdi} pr-10`}
                  placeholder={
                    satilikAltTur === "kiralik"
                      ? "Aylık Fiyat (opsiyonel · ₺)"
                      : "Fiyat (opsiyonel · ₺)"
                  }
                  value={satilikFiyat}
                  onChange={(e) => setSatilikFiyat(fiyatFormatla(e.target.value))}
                />
                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">
                  {satilikAltTur === "kiralik" ? "₺/ay" : "₺"}
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Süreli Bildirim Seçenekleri: Kaza / Trafik / Etkinlik */}
      {tur === "kaza" && (
        <div className="rounded-2xl border border-[#E11D48]/25 bg-[#E11D48]/5 p-3">
          <div className="mb-2 flex items-start justify-between gap-2">
            <span className="inline-flex min-w-0 items-start gap-1.5 text-xs font-bold text-[#E11D48] dark:text-slate-300">
              <Clock size={13} className="mt-0.5 shrink-0" />
              <span className="min-w-0 leading-snug">
                Haritada Kalış Süresi
                <span className="block text-xs font-normal opacity-80">(Maks. 1 Saat)</span>
              </span>
            </span>
            <span className="shrink-0 whitespace-nowrap rounded-full bg-[#E11D48]/15 px-2 py-0.5 text-center text-[10px] font-semibold tracking-wide text-[#E11D48]">
              Anında Yayınlanır
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {([
              [30, "30 dk"],
              [60, "1 saat"],
            ] as const).map(([dk, etiket]) => (
              <button
                key={dk}
                type="button"
                onClick={() => setKazaSureDk(dk)}
                className={`h-8 rounded-full border text-xs font-semibold transition active:scale-95 ${
                  kazaSureDk === dk
                    ? "border-[#E11D48] bg-[#E11D48] text-white shadow-sm"
                    : "border-[#EAE5DC] bg-white text-[#1B4332]"
                }`}
              >
                {etiket}
              </button>
            ))}
          </div>
        </div>
      )}

      {tur === "trafik" && (
        <div className="rounded-2xl border border-[#D97706]/25 bg-[#D97706]/5 p-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#D97706] dark:text-slate-300">
              <Clock size={13} /> Haritada Kalış Süresi
            </span>
            <span className="rounded-full bg-[#D97706]/15 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-[#D97706]">
              Anında Yayınlanır
            </span>
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {([
              [60, "1s"],
              [120, "2s"],
              [240, "4s"],
              [720, "12s"],
              [1440, "24s"],
            ] as const).map(([dk, etiket]) => (
              <button
                key={dk}
                type="button"
                onClick={() => setTrafikSureDk(dk)}
                className={`h-8 rounded-full border text-xs font-semibold transition active:scale-95 ${
                  trafikSureDk === dk
                    ? "border-[#D97706] bg-[#D97706] text-white shadow-sm"
                    : "border-[#EAE5DC] bg-white text-[#1B4332]"
                }`}
              >
                {etiket}
              </button>
            ))}
          </div>
        </div>
      )}

      {tur === "etkinlik" && (
        <div className="rounded-2xl border border-[#0D9488]/25 bg-[#0D9488]/5 p-3">
          <div className="mb-1.5 flex items-start justify-between gap-2">
            <label className="inline-flex min-w-0 items-start gap-1.5 text-xs font-bold text-[#0D9488]">
              <Clock size={13} className="mt-0.5 shrink-0" />
              <span className="min-w-0 leading-snug">
                Etkinlik Bitiş Tarihi &amp; Saati
                <span className="block text-xs font-normal opacity-80">(En fazla 2 gün)</span>
              </span>
            </label>
            <span className="shrink-0 whitespace-nowrap rounded-full bg-[#0D9488]/15 px-2 py-0.5 text-center text-[10px] font-semibold tracking-wide text-[#0D9488]">
              Yönetici Onaylı
            </span>
          </div>
          <input
            type="datetime-local"
            required
            min={yerelTarihSaatFormatla(new Date(Date.now() + 10 * 60_000))}
            max={yerelTarihSaatFormatla(new Date(Date.now() + 2 * 24 * 60 * 60_000))}
            value={etkinlikBitis}
            onChange={(e) => setEtkinlikBitis(e.target.value)}
            className={girdi}
          />
        </div>
      )}

      {tur === "genel" && (
        <div className="rounded-2xl border border-[#475569]/25 bg-[#475569]/5 p-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#475569] dark:text-slate-300">
              <Clock size={13} /> Haritada Kalış Süresi
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {([
              [1, "1s"],
              [3, "3s"],
              [6, "6s"],
              [24, "24s"],
              [72, "3g"],
              [168, "7g"],
              [null, "Süresiz"],
            ] as const).map(([saat, etiket]) => (
              <button
                key={etiket}
                type="button"
                onClick={() => setGenelSureSaat(saat)}
                className={`shrink-0 whitespace-nowrap rounded-full border px-3 py-2 text-[13px] font-semibold leading-none transition active:scale-95 sm:px-3.5 ${
                  genelSureSaat === saat
                    ? "border-[#475569] bg-[#475569] text-white shadow-sm"
                    : "border-[#EAE5DC] bg-white text-[#1B4332]"
                }`}
              >
                {etiket}
              </button>
            ))}
          </div>
        </div>
      )}

      <div>
        <input
          className={`${girdi} font-semibold placeholder:font-normal`}
          placeholder={BASLIK_PLACEHOLDER[tur ?? "genel"]}
          maxLength={70}
          required
          value={baslik}
          onChange={(e) => setBaslik(e.target.value)}
        />
        <KarakterSayaci uzunluk={baslik.length} sinir={70} />
      </div>
      <div>
        <textarea
          className={girdi}
          placeholder={ACIKLAMA_PLACEHOLDER[tur ?? "genel"]}
          maxLength={400}
          required
          rows={3}
          value={aciklama}
          onChange={(e) => setAciklama(e.target.value)}
        />
        <KarakterSayaci uzunluk={aciklama.length} sinir={400} />
      </div>
      <div>
        <input
          className={girdi}
          placeholder={
            tur === "satilik_araniyor"
              ? "Sokak / Cadde Adı (haritadan seçince otomatik dolar)"
              : "Adres (haritadan seçince otomatik dolar)"
          }
          maxLength={70}
          required
          value={sokak}
          onChange={(e) => setSokak(e.target.value)}
        />
        <KarakterSayaci uzunluk={sokak.length} sinir={70} />
      </div>

      {/* İsteğe Bağlı Harita Pin Seçici */}
      <div className="rounded-xl border border-slate-200/80 bg-gumus/60 p-2.5 dark:border-slate-700/70 dark:bg-slate-800/70">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setHaritaAcik((v) => !v)}
            className="flex min-w-0 flex-1 items-center gap-1.5 text-left text-xs font-bold text-lacivert dark:text-slate-100"
          >
            <MapPin size={14} className="shrink-0 text-vurgu" />
            <span className="whitespace-normal text-left text-xs leading-tight sm:text-sm">Haritada Nokta İşaretle (İsteğe Bağlı)</span>
            {enlem != null && boylam != null && (
              <span className="h-2 w-2 shrink-0 rounded-full bg-green-600" title="Konum seçildi" />
            )}
            {haritaAcik ? <ChevronUp size={14} className="shrink-0 text-slate-400 dark:text-slate-100" /> : <ChevronDown size={14} className="shrink-0 text-slate-400 dark:text-slate-100" />}
          </button>
          <button
            type="button"
            onClick={konumumuAl}
            disabled={konumAliniyor}
            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600 transition-colors hover:bg-red-100 active:scale-95 disabled:opacity-60 dark:border-orange-500/40 dark:bg-orange-500/20 dark:text-orange-200 dark:hover:bg-orange-500/30"
          >
            <LocateFixed size={12} /> {konumAliniyor ? "Alınıyor…" : "Konumumu Al"}
          </button>
        </div>

        {haritaAcik && (
          <div className="mt-2.5 space-y-2">
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] leading-snug text-amber-900">
              Güvenliğiniz için ev/daire numarası yerine ilanın ilgili olduğu sokak veya cadde noktasını işaretleyiniz.
            </p>
            <MapPicker
              enlem={enlem}
              boylam={boylam}
              merkez={mahalleMerkeziGetir(aktifMahalle)}
              yukseklik="h-48"
              onSec={(la, lo) => {
                const lat = Number(la.toFixed(6));
                const lng = Number(lo.toFixed(6));
                setEnlem(lat);
                setBoylam(lng);
                setKonumHata("");
                adresiGetirVeYaz(lat, lng);
              }}
            />
            {enlem != null && boylam != null && (
              <div className="flex items-center justify-between text-[11px] text-slate-600">
                <span>Seçilen konum: {enlem.toFixed(5)}, {boylam.toFixed(5)}</span>
                <button
                  type="button"
                  onClick={() => { setEnlem(null); setBoylam(null); }}
                  className="inline-flex items-center gap-1 font-semibold text-acil"
                >
                  <Trash2 size={12} /> Konumu Kaldır
                </button>
              </div>
            )}
            {konumHata && <p className="text-[11px] font-medium text-acil">{konumHata}</p>}
          </div>
        )}
      </div>

      <div className={`grid grid-cols-1 gap-2 ${tur !== "kaza" && tur !== "trafik" ? "sm:grid-cols-2" : ""}`}>
        <div>
          <input
            className={girdi}
            placeholder="Adınız (opsiyonel)"
            maxLength={40}
            value={ad}
            onChange={(e) => setAd(e.target.value)}
          />
          <KarakterSayaci uzunluk={ad.length} sinir={40} />
        </div>
        {tur !== "kaza" && tur !== "trafik" && (
          <input
            type="tel"
            inputMode="numeric"
            maxLength={14}
            className={girdi}
            placeholder="Telefon (05XX XXX XX XX)"
            value={iletisim}
            onChange={(e) => setIletisim(telefonMaskele(e.target.value))}
          />
        )}
      </div>

      {tur !== null && WHATSAPP_IZINLI_TURLER.includes(tur) && (() => {
        const waAktif = whatsappAyniNumara || farkliWhatsappAcik || Boolean(whatsappTel.trim());
        return (
          <div
            className={`space-y-1.5 rounded-xl border px-3 py-2.5 transition-colors ${
              waAktif
                ? "border-emerald-300 bg-emerald-50/50 dark:border-emerald-700/60 dark:bg-emerald-950/25"
                : "border-stone-200 bg-stone-50/70 dark:border-slate-700/70 dark:bg-slate-800/50"
            }`}
          >
            <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-100">
              <input
                type="checkbox"
                checked={whatsappAyniNumara && !farkliWhatsappAcik}
                onChange={(e) => {
                  setWhatsappAyniNumara(e.target.checked);
                  if (e.target.checked) setFarkliWhatsappAcik(false);
                }}
                className="h-4 w-4 shrink-0 accent-emerald-600"
              />
              <span>Bu numarada WhatsApp kullanıyorum</span>
            </label>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Kartta sadece &apos;WhatsApp&apos;tan Yaz&apos; butonu görünür.
            </p>
            <button
              type="button"
              onClick={() => {
                setFarkliWhatsappAcik((v) => {
                  const yeni = !v;
                  if (yeni) setWhatsappAyniNumara(false);
                  return yeni;
                });
              }}
              className="inline-flex items-center rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 transition-colors hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300 dark:hover:bg-red-900/50"
            >
              {farkliWhatsappAcik ? "Gizle" : "Farklı numara kullanmak istiyorum"}
            </button>
            {farkliWhatsappAcik && (
              <input
                type="tel"
                inputMode="tel"
                maxLength={16}
                className={girdi}
                placeholder="WhatsApp (opsiyonel)"
                value={whatsappTel}
                onChange={(e) => setWhatsappTel(telefonMaskele(e.target.value))}
              />
            )}
          </div>
        );
      })()}

      {tur === "sahiplendirme" && (
        <div>
          <input
            type="text"
            maxLength={80}
            className={girdi}
            placeholder="Instagram (isteğe bağlı · @kullaniciadi)"
            value={instagramKullanici}
            onChange={(e) => setInstagramKullanici(e.target.value)}
          />
        </div>
      )}

      {tur === "satilik_araniyor" && (
        <div>
          <input
            type="url"
            inputMode="url"
            maxLength={300}
            className={girdi}
            placeholder="İlan Linki (Sahibinden / Letgo)"
            value={ilanLinki}
            onChange={(e) => setIlanLinki(e.target.value)}
          />
          <p className="mt-1 px-1 text-[11px] text-slate-500">
            Varsa Sahibinden veya Letgo ilan bağlantısını ekleyebilirsiniz; boş bırakılabilir.
          </p>
        </div>
      )}

      {/* KVKK Açık Rıza — İletişim Paylaşımı */}
      {tur !== "kaza" && tur !== "trafik" && (
        <label className="flex cursor-pointer items-start gap-2 rounded-xl border border-red-200 bg-red-50/70 px-3 py-2 text-xs text-red-900 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200">
          <input
            type="checkbox"
            checked={telefonPaylas}
            onChange={(e) => setTelefonPaylas(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 accent-red-600"
          />
          <span>
            <strong className="font-semibold text-red-950 dark:text-red-100">İletişim Numaram İlanda Görünsün (KVKK Açık Rıza)</strong>
            <span className="block text-[11px] text-red-800/80 dark:text-red-200/80">
              İşaretlenmezse numaranız ilanda gizli kalır, yalnızca yönetici görebilir.
            </span>
          </span>
        </label>
      )}

      {/* Fotoğraf Ekleme: Kamera + Galeri */}
      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <p className="text-xs font-bold text-slate-600">Fotoğraf Ekle (Opsiyonel)</p>
          {(tur === "kaza" || tur === "trafik") && (
            <span
              className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                tur === "kaza"
                  ? "bg-rose-100 text-rose-700"
                  : "bg-amber-100 text-amber-800"
              }`}
            >
              Yönetici Onaylı
            </span>
          )}
        </div>
        <input
          ref={kameraRef}
          type="file"
          accept="image/*"
          capture="environment"
          multiple
          className="hidden"
          onChange={(e) => {
            const secilenler = Array.from(e.target.files ?? []);
            e.target.value = "";
            dosyalarSec(secilenler);
          }}
        />
        <input
          ref={galeriRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            const secilenler = Array.from(e.target.files ?? []);
            e.target.value = "";
            dosyalarSec(secilenler);
          }}
        />
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={dosyalar.length >= 3}
            onClick={() => kameraRef.current?.click()}
            className="btn-bevel-light flex items-center justify-center gap-1.5 rounded-full border border-[#EAE5DC] bg-[#FAF8F5] py-2.5 text-xs font-semibold text-[#1B4332] disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/12 dark:bg-white/8 dark:text-stone-200 dark:hover:bg-white/12"
          >
            <Camera size={15} className="text-[#EA580C]" /> Kamera ile Çek
          </button>
          <button
            type="button"
            disabled={dosyalar.length >= 3}
            onClick={() => galeriRef.current?.click()}
            className="btn-bevel-light flex items-center justify-center gap-1.5 rounded-full border border-[#EAE5DC] bg-[#FAF8F5] py-2.5 text-xs font-semibold text-[#1B4332] disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/12 dark:bg-white/8 dark:text-stone-200 dark:hover:bg-white/12"
          >
            <ImageIcon size={15} className="text-[#1B4332]" /> Galeriden Seç
          </button>
        </div>
        <div className="mt-1.5 flex items-center justify-between text-xs text-slate-500 dark:text-stone-400">
          <span>En fazla 3 fotoğraf ekleyebilirsiniz.</span>
          <span className="tabular-nums font-medium">{dosyalar.length} / 3</span>
        </div>
        {gorselUyari && (
          <p className="mt-1 text-xs font-medium text-amber-700 dark:text-amber-400">{gorselUyari}</p>
        )}

        {onizlemeler.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-2">
            {onizlemeler.map((url, idx) => (
              <div key={url} className="relative h-20 w-20 overflow-hidden rounded-xl border border-slate-200 bg-gumus">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt={`Seçilen fotoğraf ${idx + 1}`} className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => dosyaKaldir(idx)}
                  aria-label="Fotoğrafı kaldır"
                  className="absolute right-1 top-1 rounded-full bg-lacivert/85 p-1 text-white shadow"
                >
                  <X size={12} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <p className="rounded-xl border border-stone-200/80 bg-stone-50/70 px-3 py-2 text-[11px] leading-snug text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-stone-300">
        Not: Ticari işletme ve hizmet şikayetleriniz için Tüketici Hakem Heyeti veya CİMER&apos;i kullanabilirsiniz.
      </p>

      <label className="flex cursor-pointer items-start gap-2 rounded-xl border border-[#EAE5DC] bg-[#FAF8F5] px-3 py-2 text-[11px] leading-snug text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-stone-200">
        <input
          type="checkbox"
          required
          checked={toplulukKabul}
          onChange={(e) => setToplulukKabul(e.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 accent-[#EA580C]"
        />
        <KvkkToplulukEtiket />
      </label>

      <button
        disabled={durum === "gonderiliyor" || !toplulukKabul}
        className="btn-bevel-solid flex w-full items-center justify-center gap-2 rounded-full bg-[#EA580C] py-2.5 text-sm font-semibold text-white disabled:opacity-60"
      >
        <Send size={15} />{" "}
        {durum === "gonderiliyor"
          ? "Gönderiliyor…"
          : tur === "kaza" || tur === "trafik"
            ? "Hemen Yayınla"
            : "Onaya Gönder"}
      </button>
      {durum === "hata" && <p className="text-xs font-medium text-acil">{mesaj}</p>}
    </form>

    <FormOnayModal
      acik={durum === "tamam"}
      baslik={sonGonderimBilgi.dogrudanYayin ? "Bildiriminiz Yayınlandı" : "Bildiriminiz Onaya Gönderildi"}
      aciklama={
        sonGonderimBilgi.dogrudanYayin
          ? sonGonderimBilgi.gorselBekliyor
            ? "Bildiriminiz hemen yayına alındı. Eklediğiniz fotoğraf yönetici onayından sonra görünecektir."
            : "Bildiriminiz haritada ve bildirim listesinde hemen yayına alındı."
          : "İncelemenin ardından mahalle akışında yayınlanacaktır."
      }
      onKapat={onayKapat}
    />
    </>
  );
}
