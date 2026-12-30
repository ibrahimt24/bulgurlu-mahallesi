# Bulgurlu Mahallesi — Üyelik & Mahalle Destekçisi Planı

Bu doküman, deneme aşamasındaki esnaf ve bireysel hizmet rehberini bozmadan kademeli olarak **Standart (Ücretsiz)** ve **Mahalle Destekçisi (Aylık 200 TL)** üyelik yapısına geçiş için uygulama planıdır.

---

## 1. Genel İlkeler (Sistemi Bozmama ve Stil Uyumu)

- Uygulamanın mevcut koyu yeşil / turuncu / beyaz ve sade kart dili korunur; gereksiz ERP benzeri karmaşık menüler eklenmez.
- Mevcut deneme aşamasındaki kayıtlar, ücretli sisteme geçildiğinde veri kaybı veya kırılma olmadan otomatik olarak desteklenir (`varsayılan: mahalle_destekcisi` veya **Kurucu Üye**).
- Tüm değişiklikler mevcut `isletme_tipi` (`'isletme' | 'bireysel'`) ve `esnaf_pin_giris` kilitlenme (`5` deneme / `15 dk`) güvenliğiyle tam uyumlu çalışır.

---

## 2. Paket Yapısı

| Özellik | Standart (Ücretsiz) | Mahalle Destekçisi (Aylık 200 TL) |
| --- | --- | --- |
| Harita ve rehberde görünüm | Var (isim, kategori, adres/bölge, iletişim, `Bireysel` / `Hayvan Dostu` rozetleri) | Var + öne çıkan **`Mahalle Destekçisi`** rozeti |
| Vitrin / kapak fotoğrafı | **Yok** (kategoriye özel sade varsayılan kapak kullanılır; tasarım bozulmaz) | Özel vitrin / kapak fotoğrafı eklenebilir |
| Galeri fotoğrafı | **En fazla 1 adet** | **En fazla 10 adet** |
| Bilgi & saat güncelleme | Sabit (talep üzerine admin tarafından güncellenir) | **PIN'li esnaf panelinden** serbestçe güncelleme (`aciklama`, `ek_aciklama`, `Randevu ile / Esnek saatler` dahil çalışma saatleri, sosyal medya ve iletişim) |
| Süre hatırlatması | Gerekmez | Süre bitimi yaklaşınca sade hatırlatma notu (panelde ve admin ekranında) |

---

## 3. Sosyal Fayda (%50 Sokak Hayvanları Desteği)

- **Konumlandırma:** Ödeme doğrudan "bağış" olarak değil, **dijital görünürlük hizmeti bedeli (Aylık 200 TL)** olarak sunulur.
- **İfade standardı:** *"Gelirin %50'si (100 TL) sosyal sorumluluk kapsamında mahallemizdeki sokak hayvanlarının mama ve tedavi giderlerine ayrılır."*
- **Şeffaf Aylık Özet Alanı:** Uygulama içinde (Esnaf/Hizmet sekmesi veya hayvan dostu alanında) sade bir özet kartı yer alır:
  - O ayki `Mahalle Destekçisi` işletme / hizmet veren sayısı
  - Ayrılan toplam tutar (`destekçi sayısı × 100 TL`)
  - İsteğe bağlı kısa harcama notu / mama veya veteriner fişi görseli

---

## 4. Kullanıcı Grupları İçin Deneyim

### İşletme ve Bireysel Hizmet Verenler
- Hem dükkân sahipleri (`isletme`) hem de evden/bireysel hizmet verenler (`bireysel`, ör. kedi bakıcısı, özel ders) aynı paket yapısına dahildir.
- Esnaf sekmesi altındaki *"İşletme veya hizmet sahibi misiniz?"* kartından paket karşılaştırmasına ulaşılabilir.
- Başlangıçta sanal POS yerine **Havale/FAST + mesaj/iletişim** ile başvuru ve hızlı aktivasyon kullanılır.
- Standart paketli bir üye panelden giriş yapmaya çalışırsa şu net ve kibar bilgi mesajını görür:
  > *"Bu panel Mahalle Destekçisi paketinde açıktır."*

### Admin (Tek Tıkla Kolay Yönetim)
- Mevcut admin panelindeki işletme/hizmet düzenleme ekranına yalnızca 3 basit alan eklenir:
  - **Paket:** `Standart` / `Mahalle Destekçisi` seçici
  - **Bitiş Tarihi:** opsiyonel tarih seçici (boşsa süresiz / Kurucu Üye)
  - **Kurucu Üye:** tek onay kutusu (deneme aşamasındaki ilk üyeler için)
- Tek tıkla kısayol butonları: **`+1 Ay Uzat`**, **`+3 Ay Uzat`**, **`Standart'a Çek`**.
- Aylık sokak hayvanları desteği özetini güncellemek için tek satırlık sade bir yönetim alanı (ay etiketi, özet not, opsiyonel fiş/fotoğraf).

---

## 5. Planlanan Veritabanı Değişiklikleri (Günü Geldiğinde Uygulanacak)

### `public.esnaf_isletmeler` (yeni sütunlar)
- `paket TEXT NOT NULL DEFAULT 'mahalle_destekcisi' CHECK (paket IN ('standart', 'mahalle_destekcisi'))`
- `paket_bitis_tarihi DATE NULL`
- `kurucu_uye BOOLEAN NOT NULL DEFAULT FALSE`

### `public.hayvan_destegi_ozet` (şeffaf aylık özet tablosu)
- `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`
- `ay_etiket TEXT NOT NULL` *(ör. `Aralık 2026`)*
- `destekci_sayisi INTEGER NOT NULL DEFAULT 0`
- `ayrilan_tutar NUMERIC(10, 2) NOT NULL DEFAULT 0`
- `aciklama TEXT`
- `kanit_gorsel_url TEXT`
- `yayinda BOOLEAN NOT NULL DEFAULT TRUE`
- `created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`

### RPC / Güvenlik Kontrolü
- Fotoğraf ekleme/güncelleme ve panel giriş RPC'leri **yalnızca arayüzde değil sunucu (DB) tarafında da** aşağıdaki aktiflik koşulunu doğrular:
  - `paket = 'mahalle_destekcisi'` ve (`paket_bitis_tarihi IS NULL OR paket_bitis_tarihi >= CURRENT_DATE`)
- Süresi dolan kayıtlar **silinmez**; otomatik olarak `Standart` görünüm sınırına düşer.

---

## 6. Aşamalı Uygulama Yol Haritası

1. **Faz 1 — Veritabanı & RPC**
   - Yeni migration dosyası ile `esnaf_isletmeler` sütunlarının eklenmesi.
   - `hayvan_destegi_ozet` tablosu ve salt okuma (`SELECT`) RLS politikasının tanımlanması.
   - Panel giriş ve bilgi/fotoğraf güncelleme RPC'lerinde sunucu tarafı paket ve fotoğraf sayısı (`1` / `10`) kontrolü.
2. **Faz 2 — Admin Yönetimi**
   - Düzenleme formuna `Paket`, `Bitiş Tarihi`, `Kurucu Üye` alanlarının eklenmesi.
   - `+1 Ay Uzat`, `+3 Ay Uzat` ve `Standart'a Çek` hızlı butonları.
   - Süresi yaklaşan üyeler için sade uyarı rozeti.
3. **Faz 3 — Arayüz & Kart Kuralları**
   - `EsnafIsletmeDetayModal.tsx` ve `EsnafSekmesi.tsx` üzerinde **`Mahalle Destekçisi`** rozeti.
   - `Standart` paket için kategoriye özel varsayılan vitrin kapağı ve `1` fotoğraf sınırı.
   - `Mahalle Destekçisi` paket için özel vitrin ve `10` fotoğraf desteği.
4. **Faz 4 — Bilgilendirme & Şeffaf Özet**
   - *"İşletme veya hizmet sahibi misiniz?"* kartından erişilen sade paket karşılaştırma ekranı.
   - Aylık sokak hayvanları desteği şeffaf özet kartı (destekçi sayısı, ayrılan tutar, not ve opsiyonel fiş görseli).
