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
  tiklanma_sayisi INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- MAKSİMUM 5 AKTİF SPONSOR KONTROLÜ (Veritabanı Seviyesi Koruma)
CREATE OR REPLACE FUNCTION check_max_active_sponsors()
RETURNS TRIGGER AS $$ DECLARE active_count INT; BEGIN IF NEW.aktif_mi = TRUE AND NEW.bitis_tarihi >= (NOW() AT TIME ZONE 'Europe/Istanbul')::date THEN SELECT COUNT(*) INTO active_count FROM public.sponsor_tanitimlar WHERE aktif_mi = TRUE AND bitis_tarihi >= (NOW() AT TIME ZONE 'Europe/Istanbul')::date AND id IS DISTINCT FROM NEW.id;      IF active_count >= 5 THEN RAISE EXCEPTION 'Aynı anda en fazla 5 adet aktif firma tanıtım kartı yayında olabilir.'; END IF; END IF; RETURN NEW; END; $$ LANGUAGE plpgsql;

CREATE TRIGGER trg_max_active_sponsors
BEFORE INSERT OR UPDATE ON public.sponsor_tanitimlar
FOR EACH ROW EXECUTE FUNCTION check_max_active_sponsors();

-- SPONSOR TIKLANMA SAYACI ARTIRMA RPC FONKSİYONU (Ziyaretçiler için güvenli sayaç)
CREATE OR REPLACE FUNCTION increment_sponsor_click(sponsor_id UUID)
RETURNS VOID AS $$ BEGIN UPDATE public.sponsor_tanitimlar SET tiklanma_sayisi = tiklanma_sayisi + 1 WHERE id = sponsor_id; END; $$ LANGUAGE plpgsql SECURITY DEFINER;

-- ROW LEVEL SECURITY (RLS) POLİTİKALARI
ALTER TABLE public.duyurular ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nobetci_eczaneler ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ihbarlar ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.esnaf_rehberi ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sponsor_tanitimlar ENABLE ROW LEVEL SECURITY;

-- Herkese Açık Okuma Kuralları
CREATE POLICY "Herkes aktif duyurulari okuyabilir" ON public.duyurular FOR SELECT USING (aktif_mi = TRUE);
CREATE POLICY "Herkes nobetci eczaneleri okuyabilir" ON public.nobetci_eczaneler FOR SELECT USING (TRUE);
CREATE POLICY "Herkes aktif esnafi okuyabilir" ON public.esnaf_rehberi FOR SELECT USING (aktif_mi = TRUE);
CREATE POLICY "Herkes aktif sponsorlari okuyabilir" ON public.sponsor_tanitimlar FOR SELECT USING (aktif_mi = TRUE AND bitis_tarihi >= (NOW() AT TIME ZONE 'Europe/Istanbul')::date);

-- Ziyaretçi İhbar Gönderme Kuralı (Giriş gerekmez, sadece INSERT)
CREATE POLICY "Ziyaretciler ihbar gonderebilir" ON public.ihbarlar FOR INSERT WITH CHECK (durum = 'bekliyor');

-- Yönetici (Authenticated) Tam Yetki Kuralları
CREATE POLICY "Admin duyurular tam yetki" ON public.duyurular FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Admin eczaneler tam yetki" ON public.nobetci_eczaneler FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Admin ihbarlar tam yetki" ON public.ihbarlar FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Admin esnaf tam yetki" ON public.esnaf_rehberi FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Admin sponsorlar tam yetki" ON public.sponsor_tanitimlar FOR ALL USING (auth.role() = 'authenticated');

-- STORAGE POLİTİKALARI
CREATE POLICY "Herkes gorselleri gorebilir" ON storage.objects
FOR SELECT USING (bucket_id IN ('duyuru-gorselleri', 'ihbar-gorselleri', 'sponsor-gorselleri'));

CREATE POLICY "Ziyaretciler ihbar fotografi yukleyebilir" ON storage.objects
FOR INSERT WITH CHECK (bucket_id = 'ihbar-gorselleri');

CREATE POLICY "Admin tum kovalara yukleme ve silme yapabilir" ON storage.objects
FOR ALL USING (
  auth.role() = 'authenticated'
  AND bucket_id IN ('duyuru-gorselleri', 'ihbar-gorselleri', 'sponsor-gorselleri')


## 3. Kesin Dokunulmazlıklar ve Korunan Sistemler (ASLA DEĞİŞTİRME)

- **Mimari & Kimlik Doğrulama:** Kullanıcı ekranı (`/`) kesinlikle kayıt/giriş (login) gerektirmeden doğrudan açılmalıdır. Yönetici paneli (`/admin`) yalnızca Supabase Auth ile korunur.
- **Veritabanı & RLS:** Mevcut 5 tablo (`duyurular`, `nobetci_eczaneler`, `ihbarlar`, `esnaf_rehberi`, `sponsor_tanitimlar`), `check_max_active_sponsors` tetikleyicisi (maksimum 5 sponsor limiti), `increment_sponsor_click` RPC fonksiyonu ve RLS politikaları değiştirilemez.
- **Çalışan Özellikler:**
  - Mahalle Hikayeleri (ekleme, 24 saatlik görünüm, hikaye izleyicisi)
  - "Mahallende Ne Var?" anonim ihbar formu (`cihaz_id` spam koruması ve fotoğraf yükleme)
  - Nöbetçi Eczane günlük otomatik veri akışı, "Ara" ve "Yol Tarifi" aksiyonları
  - Harita görünümü ve konum pinleri
  - Sponsor vitrini WhatsApp/Instagram yönlendirmeleri ve tıklanma sayacı
  - OneSignal Web Push bildirim entegrasyonu ve PWA manifest/ikon (`public/app-icon.png`) yapısı
- **Görsel Güncelleme Sınırı:** UI ve tema değişiklikleri yalnızca Tailwind CSS sınıfları, renk değişkenleri ve geçiş animasyonları üzerinde yapılır; veri çekme (fetch/Supabase sorguları) ve state mantığına dokunulmaz.


);


---

## 3. Kesin Dokunulmazlıklar ve Korunan Sistemler
- **Erişim Modeli:** Kullanıcı ekranı (`/`) kayıt/giriş gerektirmeden doğrudan açılır; yönetici paneli (`/admin`) yalnızca Supabase Auth (E-posta + Şifre) ile korunur.
- **Veritabanı ve Güvenlik Bütünlüğü:** Supabase tabloları, maksimum 5 aktif sponsor tetikleyicisi (`trg_max_active_sponsors` / `check_max_active_sponsors`), `increment_sponsor_click` (ve `artir_esnaf_tiklanma`) RPC fonksiyonları, KVKK uyumlu anonim görünümler (`onayli_ihbarlar`) ve RLS politikaları değiştirilemez.
- **Korunan Özellikler ve UI Sınırı:** Mahalle Hikayeleri ekleme/izleme akışı, "Mahallende Ne Var?" ihbar formu, Nöbetçi Eczane akışı, Harita pinleri ve odaklama, Sponsor WhatsApp/Instagram bağlantıları, OneSignal Push bildirim entegrasyonu ve `public/app-icon.png` logosu korunur; UI/tasarım güncellemelerinde veri sorgularına, form gönderimlerine ve iş/state mantığına dokunulmaz.
