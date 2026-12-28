import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "KVKK Aydınlatma Metni ve Topluluk Kuralları | Bulgurlu Mahallesi",
  description:
    "Bulgurlu Mahallesi yerel bilgilendirme portalı KVKK Aydınlatma Metni, veri işleme esasları ve topluluk kuralları.",
};

const BOLUMLER = [
  {
    baslik: "1. Veri Sorumlusu ve İletişim",
    icerik: [
      "Bulgurlu Mahallesi (bulgurlumahallesi.com), mahalle sakinlerinin yerel duyuru, acil durum bilgisi, kayıp/bulunan ilanları ve esnaf rehberine hızlıca ulaşabilmesi amacıyla yürütülen bağımsız bir yerel bilgilendirme ve mahalle portalıdır.",
      "Kişisel verilerinizle ilgili her türlü soru, düzeltme veya içerik kaldırma talebinizi uygulama içerisindeki Duyurular sekmesinin alt kısmında yer alan Şikayet & Öneri Bildir formu üzerinden yönetime iletebilirsiniz.",
    ],
  },
  {
    baslik: "2. Toplanan Veriler",
    icerik: [
      "Portal, ziyaretçilerden zorunlu üyelik istemez. Yalnızca kendi rızanızla paylaştığınız aşağıdaki veriler işlenir:",
    ],
    maddeler: [
      "Bildirim ve ilan formlarına girdiğiniz başlık, açıklama, sokak/cadde bilgisi ve isteğe bağlı gönderen adı.",
      "Paylaşmayı tercih ettiğiniz fotoğraflar (tarayıcıda sıkıştırılarak yüklenir).",
      "İsteğe bağlı telefon, WhatsApp veya sosyal medya/ilan bağlantıları (KVKK açık rıza kutusu işaretlenmedikçe telefon numaranız herkese açık ilanda gösterilmez).",
      "Harita üzerinden kendi seçiminizle işaretlediğiniz konum koordinatları.",
      "Bildirim izni vermeniz halinde tarayıcı/cihaz bildirim aboneliği bilgileri (OneSignal) ve spam önleme amacıyla yerel tarayıcıda tutulan teknik cihaz kimliği.",
    ],
  },
  {
    baslik: "3. İşleme Amaçları",
    icerik: [
      "Paylaştığınız bilgiler yalnızca şu amaçlarla işlenir:",
    ],
    maddeler: [
      "Mahalle duyuruları, acil kesinti ve trafik/kaza bilgilendirmelerinin yayınlanması.",
      "Kayıp/bulunan hayvan ve eşya ilanları, sahiplendirme ve mahalle içi satılık/kiralık/aranıyor paylaşımlarının yönetilmesi.",
      "Harita hikayeleri, esnaf rehberi ve önemli nokta bilgilerinin güncel tutulması.",
      "Topluluk geri bildirimlerinin incelenmesi, moderasyon ve kötüye kullanımın önlenmesi.",
    ],
  },
  {
    baslik: "4. Altyapı ve Üçüncü Taraf Hizmetler",
    icerik: [
      "Uygulamanın çalışması ve sürekliliği için aşağıdaki güvenilir altyapı sağlayıcılarından faydalanılmaktadır:",
    ],
    maddeler: [
      "Vercel: Uygulamanın barındırılması ve sunulması.",
      "Supabase: Veritabanı yönetimi, yönetici kimlik doğrulaması ve yüklenen görsellerin depolanması.",
      "OneSignal: Yalnızca izin veren kullanıcılara mahalle duyurusu ve acil bildirim gönderimi.",
    ],
  },
  {
    baslik: "5. Topluluk Kuralları ve Kişisel Veri Gizliliği",
    icerik: [
      "Mahalle portalında herkesin güvenle bilgi paylaşabilmesi için aşağıdaki kurallara uyulması zorunludur:",
    ],
    maddeler: [
      "Serbest metin ve açıklama alanlarına telefon numarası, kimlik numarası, açık ev/daire adresi veya üçüncü şahıslara ait kişisel veriler yazılmamalıdır.",
      "Başka kişilere ait fotoğraf veya içerikler ilgili kişinin açık izni olmadan paylaşılmamalıdır.",
      "Ticari işletme ve hizmet şikayetleri bu portal üzerinden değil, Tüketici Hakem Heyeti veya CİMER gibi resmi merciler üzerinden iletilmelidir.",
      "Hakaret, yanıltıcı bilgi, spam veya topluluk düzenini bozan paylaşımlar yönetici tarafından yayından kaldırılır.",
    ],
  },
  {
    baslik: "6. Veri Silme ve Başvuru Hakkı",
    icerik: [
      "6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) kapsamında; verilerinizin işlenip işlenmediğini öğrenme, düzeltilmesini talep etme veya paylaştığınız bir ilan/fotoğrafın yayından kaldırılmasını isteme hakkına sahipsiniz.",
      "Başvurularınız için uygulama içindeki Şikayet & Öneri Bildir formunu kullanabilir, ilgili ilanın başlığını ve talebinizi kısaca belirtebilirsiniz. Talepleriniz en kısa sürede değerlendirilerek gereği yerine getirilir.",
    ],
  },
];

export default function KvkkPage() {
  return (
    <main className="min-h-screen bg-[#FAF8F5] px-4 py-6 text-stone-900 dark:bg-[#0F1A15] dark:text-[#FAF8F5]">
      <div className="mx-auto max-w-2xl">
        <div className="mb-5">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#EAE5DC] bg-white px-3.5 py-2 text-xs font-semibold text-[#1B4332] shadow-sm transition hover:bg-stone-50 active:scale-95 dark:border-white/10 dark:bg-[#16221C] dark:text-[#FAF8F5] dark:hover:bg-white/10"
          >
            <ArrowLeft size={14} /> Geri Dön
          </Link>
        </div>

        <article className="rounded-3xl border border-[#EAE5DC] bg-white p-5 shadow-[0_4px_20px_rgba(27,67,50,0.06)] sm:p-7 dark:border-white/10 dark:bg-[#16221C]">
          <header className="mb-6 border-b border-[#EAE5DC] pb-4 dark:border-white/10">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-[#1B4332] dark:bg-emerald-950/60 dark:text-emerald-300">
              <ShieldCheck size={13} /> Aydınlatma Metni
            </span>
            <h1 className="mt-2.5 text-xl font-bold leading-snug text-[#1B4332] sm:text-2xl dark:text-[#FAF8F5]">
              KVKK Aydınlatma Metni ve Topluluk Kuralları
            </h1>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-stone-400">
              Son güncelleme: Aralık 2026 · bulgurlumahallesi.com
            </p>
          </header>

          <div className="space-y-6">
            {BOLUMLER.map((bolum) => (
              <section key={bolum.baslik} className="space-y-2">
                <h2 className="text-base font-bold text-[#1B4332] dark:text-emerald-200">
                  {bolum.baslik}
                </h2>
                {bolum.icerik.map((paragraf, idx) => (
                  <p
                    key={idx}
                    className="text-sm leading-relaxed text-slate-700 dark:text-stone-300"
                  >
                    {paragraf}
                  </p>
                ))}
                {bolum.maddeler && (
                  <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-700 dark:text-stone-300">
                    {bolum.maddeler.map((madde, idx) => (
                      <li key={idx}>{madde}</li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>
        </article>
      </div>
    </main>
  );
}
