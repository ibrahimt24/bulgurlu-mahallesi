# MASTER_SPEC.md — Bulgurlu Mahallesi PWA (@bulgurlu.mahallesi)

## 1. Proje Özeti ve Mimari Kararlar
- **Proje Adı:** Bulgurlu Mahallesi İletişim & Dayanışma PWA
- **Hedef Kitle:** Üsküdar / Bulgurlu Mahallesi sakinleri ve @bulgurlu.mahallesi Instagram topluluğu.
- **Mimari Yapı:** Tek kod tabanlı, iki panelli Progressive Web App (PWA):
  1. **Kullanıcı Ekranı (`/`):** Ziyaretçiler için kayıt/giriş gerektirmeyen, doğrudan açılan mahalle portalı.
  2. **Yönetici Paneli (`/admin`):** Tek yönetici için Supabase Auth (E-posta + Şifre) ile korunan mobil uyumlu kontrol paneli.
- **Teknoloji Yığını:**
  - **Frontend:** Next.js (App Router), TypeScript, Tailwind CSS, Lucide Icons
  - **Backend & DB:** Supabase (PostgreSQL, Row Level Security, Storage, Auth)
  - **Push Bildirim:** OneSignal Web Push SDK & REST API (Ücretsiz Plan)
  - **Hosting & Cron:** Vercel (Otomatik Nöbetçi Eczane Cron Job desteği)
- **Tasarım ve Renk Paleti:**
  - Sıcak, samimi, kurumsal ve yüksek okunabilirlikli mobil öncelikli arayüz.
  - **Ana Renkler:** Koyu Orman Yeşili (`#1B4332`) üst başlık barı ve koyu aksiyon butonları, Fildişi Krem (`#FAF8F5` / `#EAE5DC`) genel sayfa arka planı ve yumuşak kenarlıklar, Beyaz kart yüzeyleri (`#FFFFFF`).
  - **Vurgu & Uyarı Renkleri:** Sıcak Turuncu (`#EA580C`) aksiyon/çağrı butonları ("Ara", "Mahallende Ne Var?" artı ikonu), aktif sekme göstergeleri ve hikaye çerçevesi; Acil Kesinti kartları için Kırmızı (`#DC2626`) ince sol şerit ve hafif nefes alma (pulse/breathing) animasyonu.
  - **Yumuşak Hatlar & Hareket:** Alt köşeleri yuvarlatılmış (`rounded-b-3xl`) başlık, yumuşak kenarlı (`rounded-3xl`) ve hafif derinlik gölgeli (`shadow-[0_4px_20px_rgba(27,67,50,0.06)]`) kartlar, hap (`rounded-full`) butonlar (`active:scale-95 transition-transform duration-200`), yumuşak hatlı alt navigasyon (`rounded-t-3xl`) ve sekmeler arası `fadeSlideUp` geçiş animasyonu.

---

## 2. Veritabanı Şeması (Supabase PostgreSQL)

Aşağıdaki SQL bloğu Supabase SQL Editor üzerinden çalıştırılarak tüm tablolar, indeksler, tetikleyiciler ve RLS güvenlik kuralları oluşturulmalıdır:

```sql
-- 1. DUYURULAR TABLOSU (Kesintiler, Kayıp İlanları, Belediye/Muhtarlık Haberleri)
CREATE TABLE public.duyurular (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  baslik TEXT NOT NULL,
  aciklama TEXT NOT NULL,
  kategori TEXT NOT NULL CHECK (kategori IN ('acil_kesinti', 'kayip_ilan', 'yol_ulasim', 'belediye_muhtarlik')),
  kurum_adi TEXT, -- Örn: AYEDAŞ, İSKİ, İGDAŞ, Muhtarlık
  etkilenen_sokaklar TEXT,
  gorsel_url TEXT,
  instagram_url TEXT,
  bitis_zamani TIMESTAMPTZ, -- Süresi dolduğunda ana ekrandan otomatik gizlenir
  push_gonderildi BOOLEAN DEFAULT FALSE,
  aktif_mi BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. NÖBETÇİ ECZANELER TABLOSU
CREATE TABLE public.nobetci_eczaneler (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  eczane_adi TEXT NOT NULL,
  mahalle TEXT NOT NULL, -- Bulgurlu, Cumhuriyet, Küçükçamlıca, Ünalan
  adres TEXT NOT NULL,
  telefon TEXT NOT NULL,
  harita_url TEXT,
  nobet_tarihi DATE NOT NULL DEFAULT (NOW() AT TIME ZONE 'Europe/Istanbul')::date,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. MAHALLELİ İHBARLARI TABLOSU ("Mahallende Ne Var?")
CREATE TABLE public.ihbarlar (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gonderen_ad TEXT,
  gonderen_iletisim TEXT,
  sokak_adi TEXT NOT NULL,
  aciklama TEXT NOT NULL,
  gorsel_url TEXT,
  cihaz_id TEXT NOT NULL, -- Spam / Rate-limit kontrolü için anonim UUID
  durum TEXT NOT NULL DEFAULT 'bekliyor' CHECK (durum IN ('bekliyor', 'onaylandi', 'reddedildi')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. ESNAF & ACİL HİZMET REHBERİ TABLOSU
CREATE TABLE public.esnaf_rehberi (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  isletme_adi TEXT NOT NULL,
  kategori TEXT NOT NULL CHECK (kategori IN ('cilingir', 'tesisat_kombi', 'veteriner', 'taksi', 'nobetci_market_firin', 'diger')),
  telefon TEXT NOT NULL,
  whatsapp_no TEXT,
  adres TEXT,
  aciklama TEXT,
  sira_no INT DEFAULT 99,
  aktif_mi BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. SPONSOR & FİRMA TANITIM KARTLARI (Maksimum 5 Aktif Vitrin Limiti)
CREATE TABLE public.sponsor_tanitimlar (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  firma_adi TEXT NOT NULL,
  kisa_etiket TEXT, -- Örn: "Açılışa Özel %20 İndirim"
  gorsel_url TEXT NOT NULL, -- JPEG veya PNG afiş
  whatsapp_no TEXT NOT NULL, -- 905XXXXXXXXX formatında
  instagram_url TEXT NOT NULL,
  bitis_tarihi DATE NOT NULL,
  sira_no INT NOT NULL DEFAULT 1,
  aktif_mi BOOLEAN DEFAULT TRUE,
  tiklanma_sayisi INT
);
```

---

## 3. DOKUNULMAZLIKLAR & KİLİTLİ UI KURALLARI

Aşağıdaki UI, davranış ve veri kuralları kullanıcı kararıyla **kilitlenmiştir**; açık bir talep olmadıkça değiştirilemez:

- **Harita Bilgi Satırı:** Harita üstündeki `"Bildirim yapmak için haritada bir noktaya dokunun."` bilgi satırı (`<p>`, turuncu yumuşak ton, tıklanamaz) korunur.
- **Harita Üstü Kontroller:** Şeffaf + `backdrop-blur-sm` stilindeki **Nöbetçi Eczane** ve **Mahalleye Odaklan** butonları ile sağ alttaki yarı saydam beyaz arka planlı, tam opak turuncu (`#EA580C`) ikonlu konum/hizalama butonu (`z-[1100]`) korunur.
- **Harita Alt Bildirim Kartı (`seciliIhbar`):** Mevcut **"İlana Git"** ve **"Yol Tarifi"** butonları, konumları ve stilleri korunarak açıklama metninin hemen altında `Gönderen: {ad}` satırı gösterilir (boşsa gizlenir; `telefon_paylas` açık değilse telefon gösterilmez).
- **Bildirim Formu Placeholder ve Kuralları:** Kategori bazlı başlık ve açıklama placeholder metinleri (sonunda `*` olmadan; *Bulgurlu Metro*, *Mimoza Parkı*, *Libadiye Cad. yönü*, *Dostluk Parkı*) ile mevcut zorunlu alan ve süre/spam kuralları korunur.
- **Ana Ekran Hero Haberler Slider:** Üst sekme swipe geçişiyle çakışmayı önleyen `data-no-swipe="true"` ve `e.stopPropagation()` touch davranışı korunur.
- **Ana Ekran Bildirim Kartları Fotoğraf Hizalaması:** Tüm bildirim ve duyuru kartlarında "Devamını Oku / Daralt" açılıp kapandığında küçük fotoğrafın yukarı-aşağı oynamasını önleyen `items-start` ve `self-start shrink-0` hizalaması korunur.
- **Veritabanı, Storage ve Bildirim Altyapısı:** Supabase şeması, RLS politikaları, Storage silme mantığı (`lib/storageSil.ts`) ve OneSignal bildirim akışına izinsiz dokunulmaz.
- **Admin Onay Rozeti (`BadgeCheck`):** Yönetici onay rozeti girilen gönderen adına göre değil, yalnızca veritabanındaki `is_admin` (`boolean`) alanına göre gönderen adının hemen yanında ek yazı etiketi olmadan turuncu `BadgeCheck` ikonu olarak gösterilir.

---

## 4. Kesin Dokunulmazlıklar ve Regresyon Kuralları

Bu bölümdeki kilitli davranışlar **açıkça istenmedikçe** değiştirilemez, yeniden formatlanamaz veya sadeleştirilemez. Yıkıcı veya şema değiştiren herhangi bir veritabanı işleminde (`ALTER TABLE`, `DROP CONSTRAINT`, `DELETE` vb.) doğrudan çalıştırmadan **önce SQL komutunu kullanıcıya sun**.

- **`EsnafSekmesi` (`components/portal/EsnafSekmesi.tsx` & `lib/types.ts`):**
  - `ESNAF_ETIKET` içinde mevcut `yeme_icme_kafe` anahtarının görünen etiketi `"Restoran / Kafe"` olarak korunur (yeni/mükerrer kategori anahtarı açılmaz).
  - Filtre butonlarında **"Tümü"** her zaman en başta, **"Diğer"** (`diger`) her zaman en sonda yer alır; aradaki tüm kategoriler Türkçe alfabeye göre A–Z (`localeCompare(b, "tr")`) sıralanır.
- **`HikayeViewerModal` (`components/HikayeViewerModal.tsx`):**
  - Eksen kilitli (`eksenRef`) yatay hikaye geçişi (`260ms cubic-bezier(0.22, 1, 0.36, 1)` tam ekran çıkış animasyonu) ve aşağı sürükleyerek kapatma (`swipe-down`, `SWIPE_DOWN_ESIK_PX = 100`) akışı korunur.
  - Uzun basmada tarayıcı bağlam menüsünü engelleyen `onContextMenu` / `pointer-events-none` görsel koruması ve alt aksiyon/link çubuğunun taşarak kesilmesini önleyen `min-h-0` (orta katman) + `shrink-0` + `safe-area` alt boşluğu korunur.
- **`HaritaBolumu` (`components/map/HaritaBolumu.tsx`):**
  - Sabit nokta detay kartında (`secili`) en fazla **3 fotoğraf** (`haritaNoktaFotograflari`), üst banner yerine `flex items-start gap-3` düzeninde solda `72x72px` kare önizleme, `+{fotolar.length - 1}` rozeti (`bg-slate-900/75 text-white border border-white/40`) ve `LightboxModal` çoklu galeri bağlantısı korunur.
  - `Tümü` filtresinde yalnızca nöbetçi eczaneler, Bulgurlu / Küçük Çamlıca muhtarlıkları ve yakın sağlık ocakları gösterilir (`Sağlık` ve `Yerler` sekmeleri tüm kayıtları gösterir).
- **`HaritaCanvas` (`components/map/HaritaCanvas.tsx` & `app/globals.css`):**
  - Sağ alt odaklanma/konum butonu stili (`text-slate-800`, `bg-white border border-slate-300/90 shadow-lg`) ile `.maplibregl-marker { transition: none !important; }` zoom/pan kararlılığı korunur.
- **`HaritaNoktalariYonetimi` (`components/admin/HaritaNoktalariYonetimi.tsx`):**
  - En fazla **3 fotoğraf** sınırı, `gorselSikistir` + `gorselYukle("duyuru-gorselleri", ...)` + `storageGorselleriSil` akışı, `Kapak Yap` özelliği, `aktif_mi: true` varsayılanı ve `Gizle / Göster` + `Düzenle` kart aksiyonları korunur.
- **`PwaInstallBar` & `IosInstallBanner` (`components/PwaInstallBar.tsx`, `components/IosInstallBanner.tsx`):**
  - iOS Safari (`!standalone`) ile Android/masaüstü ayrımı ve tekil kurulum uyarısı kuralı korunur: iOS Safari'de `PwaInstallBar` gizlenir, yalnızca `IosInstallBanner` gösterilir; Android/masaüstünde yalnızca `PwaInstallBar` gösterilir.
  - `IosInstallBanner` kapatıldığında `localStorage` (`bulgurlu_ios_install_dismissed = "1"`) kalıcılığı korunur.
- **`PortalClient` & `IhbarFab` (`components/PortalClient.tsx`, `components/IhbarFab.tsx`):**
  - Alt çekmece modallarında (`Bildirim Yap` / `Mahallende Ne Var?`) arka plan karartma katmanı (`backdropStyle`) ile beyaz kart (`sheetProps`, `relative z-10`, `opacity: 1`) birbirinden bağımsız kardeş katmanlarda tutulur; kart hiçbir zaman yarı saydamlaşmaz.

---

## 5. UI / Modal Standartları

Bundan sonra eklenecek veya güncellenecek tüm alt çekmece (bottom sheet) ve bilgi/form modalları aşağıdaki ortak standarda uymalıdır:

- **Ortak Kanca & Zamanlama (`lib/useSwipeToDismiss.ts`):**
  - Açılış / kapanış: Kart **`950ms cubic-bezier(0.45, 0, 0.55, 1) both`**, arka plan perdesi **`950ms ease-in-out both`** (kart hiçbir zaman yarı saydamlaşmaz).
- **Katman ve Çerçeve Yapısı:**
  - Arka plan perdesi (`<div aria-hidden="true" style={swipe.backdropStyle} className="fixed inset-0 bg-black/50" onClick={swipe.dismiss} />`) ile kart (`{...swipe.sheetProps}`, `relative z-10`) **bağımsız kardeş katmanlar** olarak yerleştirilir.
  - Kart stili: `rounded-t-3xl sm:rounded-3xl border border-[#EAE5DC] bg-[#FAF8F5] shadow-2xl` (koyu tema: `dark:border-white/10 dark:bg-[#16221C] dark:text-[#FAF8F5]`), mobilde üstte `<DragHandle onClick={swipe.handleClick} className="sm:hidden" />`.
- **Metin Taşma Kuralı (`...` Kesilmesi Yok):**
  - Modal içi özet/açıklama alanlarında kısa veya orta metinleri kesen `line-clamp-*` kullanılmaz; `max-h-24 overflow-y-auto whitespace-pre-line break-words [overflow-wrap:anywhere]` kullanılır.
  - Liste/akış kartlarında ise sabit karakter tahmini yerine gerçek DOM taşmasını (`ResizeObserver`) ölçen `components/portal/UzunMetin.tsx` kullanılır.
- **Ortak Aksiyon Butonları (Bevel + Basma Efekti):**
  - Ana ve ikincil aksiyon butonlarında mevcut renk düzeni korunarak `app/globals.css` içindeki `.btn-bevel-light` (açık/pastel butonlar) ve `.btn-bevel-solid` (dolu koyu/turuncu/yeşil butonlar) yardımcı sınıflarıyla üst kenar parlak bevel, yumuşak alt gölge ve `150ms ease-out` fiziksel basma (`translateY(1.5px) scale(0.96)`) efekti uygulanır.
- **İstisnalar (Bilerek Ayrı Tutulanlar):**
  - Tam ekran medya görüntüleyiciler (`LightboxModal.tsx`, `HikayeViewerModal.tsx`, `HaritaHikayeViewerModal.tsx`), küçük onay/admin dialogları (`FormOnayModal.tsx`, `IhbarDuzenleModal.tsx`) ve harita konum şeridi (`HaritaBolumu` `renderNokta`) kendi amacına uygun hızlı geçişleri korur.

---

## 6. Çoklu Mahalle (Multi-Tenant) Mimarisi: Bulgurlu + Ünalan

### 6.1 Hedef
Mevcut `bulgurlumahallesi.com` canlı yapısını, verilerini ve kullanıcı deneyimini bozmadan **Ünalan Mahallesi**'ni aynı kod tabanına eklemek ve ileride komşu Üsküdar mahallelerine kolayca ölçeklenebilecek çoklu mahalle (`mahalle_id`) temelini kurmak.

### 6.2 Mevcut Proje Yapısı Özeti
- **Uygulama Çatısı:** Next.js App Router (`app/page.tsx`, `app/layout.tsx`, `app/admin/layout.tsx`, `app/admin/page.tsx`)
- **Ana Portal & Akış:** `components/PortalClient.tsx`, `components/portal/AnaSayfaSekmesi.tsx`, `components/portal/BildirimIlanKarti.tsx`, `components/portal/DuyurularSekmesi.tsx`, `components/portal/EsnafSekmesi.tsx`, `components/portal/AkisSkeleton.tsx`
- **Harita:** `components/map/HaritaBolumu.tsx` → `dynamic(() => import("./HaritaCanvas"), { ssr: false })` (`components/map/HaritaCanvas.tsx`)
- **Yönetici Paneli (`/admin`):** `components/admin/AdminPanel.tsx`, `components/admin/AdminPwaInstallBar.tsx`, `components/admin/DuyurularYonetimi.tsx`, `components/admin/OzelKartYonetimi.tsx`, `components/admin/IhbarDuzenleModal.tsx`, `components/admin/types.ts`
- **PWA Manifestleri:** `public/manifest.webmanifest` (kullanıcı uygulaması), `public/manifest-admin.json` (yönetici kısayolu)
- **Yardımcılar & Bildirim:** `lib/types.ts`, `lib/nobetciEczane.ts`, `lib/formatText.ts`, `lib/scrollLock.ts`, `lib/storageSil.ts`, `components/PushButton.tsx`, `app/api/onesignal/route.ts`
- **Mevcut Supabase SQL / Tablo ve Görünümleri (`supabase/*.sql`):**
  - `duyurular`, `nobetci_eczaneler`, `ihbarlar`, `onayli_ihbarlar` (view), `esnaf_rehberi`, `sponsorlu_esnaf`, `harita_noktalari`, `important_places`, `mahalle_hikayeleri`, `harita_hikayeleri`, `neighborhood_news`, `geri_bildirimler`, `ilan_mesajlari`, `app_updates`, `ozel_kart`
- **Storage Bucket'ları:** `duyuru-gorselleri`, `hikaye-gorselleri`, `ihbar-gorselleri` *(yeni bucket açılmayacak)*

### 6.3 `mahalle_id` Veri Stratejisi
- **Değerler:**
  - `'bulgurlu'` — Varsayılan değer (`DEFAULT 'bulgurlu'`). Tüm mevcut kayıtlar geriye dönük uyumlu biçimde Bulgurlu'ya ait kalır.
  - `'unalan'` — Ünalan Mahallesi'ne özgü içerikler (ihbarlar, hikayeler, esnaf, harita noktaları, özel kart).
  - `'ortak'` — Yalnızca açıkça izin verilen ilçe geneli duyurular / ortak bilgilendirmeler için.
- **İzolasyon Kuralı:** İstemci ve sunucu sorgularında aktif `mahalle_id` filtresi zorunludur (`eq("mahalle_id", aktifMahalle)` veya izin verilen duyuru/haberlerde `in("mahalle_id", [aktifMahalle, "ortak"])`). `onayli_ihbarlar` görünümü de `mahalle_id` sütununu yansıtacak şekilde güncellenmelidir.

### 6.4 Harita ve Nöbetçi Eczane Yönetimi
- **Dinamik Harita Merkezi:** Her mahalle için merkezi koordinat sabitleri (`lat`, `lng`, `zoom`) tanımlanacak; kullanıcı mahalle değiştirdiğinde `HaritaBolumu.tsx` / `HaritaCanvas.tsx` haritayı `flyTo` / `setView` ile ilgili mahalle merkezine taşıyacaktır.
- **Nöbetçi Eczaneler (`lib/nobetciEczane.ts`):** Üsküdar nöbetçi eczane listesi seçili mahalle merkez koordinatına göre mesafeye göre sıralanarak gösterilecektir.

### 6.5 Bildirimler (OneSignal Tag Yapısı)
- Her kullanıcı cihazına seçtiği mahalleye göre OneSignal etiketi atanacak:
  - `mahalle_bulgurlu`: `"1"`
  - `mahalle_unalan`: `"1"`
- `app/api/onesignal/route.ts` bildirim gönderimlerinde hedef mahalle etiketine göre filtreleme yapılacaktır.

### 6.6 Kullanıcı Tercihi ve Yönlendirme
- Seçili mahalle `localStorage` üzerinde saklanacaktır.
- Paylaşım linkleri ve doğrudan girişler için opsiyonel URL parametresi desteklenecektir (örn. `/?mahalle=unalan`). Parametre yoksa `localStorage`, o da yoksa `'bulgurlu'` varsayılanı kullanılacaktır.

### 6.7 Uygulama Fazları
- **Faz 1 — Veritabanı Şema Kontrolü ve SQL Migration Taslağı:**
  - `supabase/` altında mevcut tablolara (`duyurular`, `ihbarlar`, `esnaf_rehberi`, `harita_noktalari`, `mahalle_hikayeleri`, `harita_hikayeleri`, `neighborhood_news`, `ozel_kart`, `geri_bildirimler`) `mahalle_id TEXT NOT NULL DEFAULT 'bulgurlu'` ekleyen ve `onayli_ihbarlar` görünümünü güncelleyen migration SQL taslağı hazırlanır (kullanıcı onayıyla canlıda çalıştırılır).
- **Faz 2 — `/admin` Paneli "Aktif Mahalle" Seçici:**
  - `components/admin/AdminPanel.tsx` üst kısmına "Aktif Mahalle" seçici (`Bulgurlu` / `Ünalan` / duyurularda `Ortak`) eklenir; tüm yönetim sekmeleri seçili `mahalle_id` ile filtrelenerek kayıt oluşturur ve düzenler.
- **Faz 3 — Ana Sayfa Üst Bar Mahalle Seçici & Harita Koordinat Geçişi:**
  - `app/page.tsx` / `components/PortalClient.tsx` üst barına kompakt mahalle seçici eklenir; `?mahalle=` ve `localStorage` senkronizasyonu kurulur.
  - `components/map/HaritaBolumu.tsx` dinamik merkez koordinatına (`flyTo`/`setView`) ve mesafe bazlı nöbetçi eczane sıralamasına bağlanır.
- **Faz 4 — OneSignal Etiketleme ve Canlı Test:**
  - `components/PushButton.tsx` ve `app/api/onesignal/route.ts` üzerinde `mahalle_bulgurlu` / `mahalle_unalan` etiketleme devreye alınır; iki mahalle arasında tam izolasyon ve push testi yapılır.
