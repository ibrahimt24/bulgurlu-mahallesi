# AGENTS.md — Bulgurlu Mahallesi Çalışma Kuralları ve Kesin Dokunulmazlıklar

Bu dosya, bu depoda çalışan tüm geliştirici ve yapay zeka ajanları için bağlayıcı kuralları tanımlar.

## 1. Kesin Dokunulmazlıklar
- **`components/map/HaritaCanvas.tsx`:** Açık kullanıcı onayı ve `mahalle_id` koordinat geçişi gerekmedikçe dokunma. Mevcut `GENEL_HARITA_IKONLARI`, `genelHaritaIkonSvgString` ve pin/ünlem dikey hizalamalarını bozma.
- **`lib/types.ts`:** Mevcut tip tanımlarını, `ESNAF_ETIKET` / `IHBAR_TURU_BILGI` / `GENEL_HARITA_IKONLARI` sabitlerini ve dışa aktarılan yardımcıları kırma.
- **PWA Manifestleri:** `public/manifest.webmanifest` ve `public/manifest-admin.json` dosyalarını açıkça istenmedikçe değiştirme.
- **Hikaye Sayaçları:** `components/HikayeViewerModal.tsx` ve `components/map/HaritaHikayeViewerModal.tsx` içindeki beğeni/görüntüleme RPC çağrılarını, `localStorage` tekrar-engelleme anahtarlarını, `duraklatildi` ve `pinch-zoom` mantığını koru.
- **Depolama (Storage) Akışı:** Çalışan `duyuru-gorselleri`, `hikaye-gorselleri` ve `ihbar-gorselleri` akışlarına dokunma; gereksiz yeni Storage bucket açma.

## 2. Teknik ve Mimari Kurallar
- **SSR / Harita Kuralı:** Harita/Leaflet veya MapLibre kullanan bileşenler her zaman `next/dynamic` ve `{ ssr: false }` ile yüklenmelidir (bkz. `components/map/HaritaBolumu.tsx` → `HaritaCanvas`).
- **Geriye Dönük Uyumluluk:** Çoklu mahalle geçişinde eklenecek tüm `mahalle_id` sütunlarında `DEFAULT 'bulgurlu'` kullanılmalıdır; mevcut Bulgurlu verileri ve canlı ekran akışı bozulmamalıdır.
- **Veri İzolasyonu ve Güvenlik:** Multi-tenant `mahalle_id` sorguları birbirine karışmamalıdır. `mahalle_id = 'ortak'` verileri yalnızca açıkça izin verilen alanlarda (ör. ilçe geneli duyurular / Üsküdar nöbetçi eczaneleri) çekilmelidir.
- **Veritabanı / SQL Disiplini:** Kullanıcı onayı olmadan canlı veritabanı şeması veya SQL değişikliği uygulanmamalıdır; şema değişiklikleri önce SQL dosyası/öneri olarak sunulmalıdır.

## 3. Zorunlu Doğrulama Adımları
Her kod değişikliği sonrasında aşağıdakiler çalıştırılmadan iş **tamamlanmış sayılmaz**:
1. `npx tsc --noEmit --incremental false` *(büyük geçişlerde ek olarak `npm run build`)*
2. `git status -sb`

## 4. Referans Dokümanlar
- Ürün ve çoklu mahalle mimari şartnamesi: `MASTER_SPEC.md`
- İlgili SQL dosyaları: `supabase/*.sql`
