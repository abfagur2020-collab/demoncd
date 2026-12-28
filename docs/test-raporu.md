# Test raporu

Tarih: 29.12.2026. Sürüm 29.12.2026'da https://ncd-collection.vercel.app adresinde yayına alındı. Aşağıdaki tablo yerel derlemenin, "Canlı kontrol" bölümü yayındaki sitenin sonucudur.

## Sonuç

Otomatik kontrollerin tamamı geçti. Canlı site de kontrol edildi. Gerçek telefonda WhatsApp denemesi **yapılmadı**; cihaz gerekiyor.

| Kontrol | Sonuç |
|---|---|
| Birim testleri (`npm test`) | 174 / 174 (başlangıç: 51 / 51) |
| Uçtan uca akışlar (`npm run test:e2e`) | 20 / 20, dış istek 0 |
| Lint | Hata yok |
| axe, 9 adres | İhlal yok |
| 50 ekran görüntüsü: 5 genişlik × 10 sayfa | Yatay taşma, konsol hatası, dış istek yok |
| Lighthouse mobil | Performans 99, erişilebilirlik 100, en iyi uygulamalar 100, SEO 100 |

## Canlı kontrol (29.12.2026)

- Instagram linkinden giriş → `330` araması → 2 seri siyah → yenileme → WhatsApp metni: doğru ürün, 16 parça, sipariş numarası ve "Kaynak: Instagram". Mesaj gönderilmedi.
- Fiş linki temiz bir tarayıcıda aynı toplamı ve numarayı açtı.
- Katalog, toptan, askı, kombin, satıcı aracı, gizlilik ve ürün sayfası: konsol hatası, dış istek, yatay taşma yok.
- Güvenlik başlıkları geliyor; `satici.html` `noindex`; belgeler ve ayar dosyası sitede açılmıyor (404).
- Lighthouse mobil, tek ölçüm: performans, erişilebilirlik, en iyi uygulamalar ve SEO 100; LCP 0,9 sn, TBT 10 ms, 248 KB.

## Sipariş doğruluğu: önce ve sonra

| Durum | Önce | Sonra |
|---|---|---|
| Çok modelli fişte mesajdan düşen model | 6 modelde 1, 10'da 4, 20'de 14 | 54 modelin 54'ü mesajda (3.819 karakter) |
| Sayfa yenilenince | Koli siliniyordu | Koli ve fiş numarası duruyor |
| Fiş linkinde katalogdan kalkmış ürün | Sessizce düşüyordu | Eklenmeyen satır ekrana yazılıyor |
| Günlük dille yazılmış mesaj | Elle okunuyordu | 33 zor örnek ve 300 gidiş-dönüş denemesinde hata yok; belirsiz satır sorulur |

## Hız

İlk taban ölçümü (28.12.2026) 72 puan ve 1.600 ms engelleme süresi (TBT) göstermişti. **Bu değer tekrarlanamadı:** aynı eski sürüm 29.12.2026'da boş makinede 100 puan ve 50 ms aldı. İlk ölçümde makine büyük olasılıkla başka işlerle yüklüydü. Bu yüzden "72'den 99'a çıktı" denmemeli.

Geçerli karşılaştırma, iki sürümün art arda ve dönüşümlü ölçümüdür:

| Koşul | Ölçü | Önce | Sonra |
|---|---|---|---|
| Her koşulda | İlk yüklenen veri | 828 KB | 240 KB |
| İşlemci 12 kat yavaş (ikişer ölçüm) | Performans | 82, 83 | 90, 90 |
| | TBT | 670, 650 ms | 410, 410 ms |
| | CLS | 0,014 | 0,023 |
| Lighthouse varsayılanı (4 kat, birer ölçüm) | Performans | 100 | 99 |
| | TBT | 50 ms | 110 ms |
| | LCP | 0,9 sn | 0,9 sn |

Okuma: hızlı cihazda fark yok, ölçüm oynaklığı içinde. Yavaş cihazda engelleme yaklaşık %38 kısaldı. En net kazanç mobil veri. CLS biraz arttı ama iyi sınırı olan 0,1'in çok altında. Bunlar laboratuvar değerleri, gerçek kullanıcı verisi değil.

## Güvenlik

- İçerik güvenliği politikası dışarıya istek ve gömülü betik izni vermez. `vercel.json` başlıkları canlıda doğrulandı.
- Link, yapıştırılan metin ve ürün paketi doğrulanır; ekrana metin olarak basılır, `innerHTML` yok.
- Ürün ekleme komutu görselin imzasını denetler ve klasör dışına yazmaz.
- Açık kalan: `xlsx` paketinde 1 yüksek önemli kayıt (GHSA-4r6h-8v6p-xvw6, GHSA-5pgg-2g8v-p4x9), npm'de düzeltmesi yok. İkisi de dosya okumayla ilgili; site yalnız Excel yazıyor.
- `satici.html` şifresiz. Adresi bilen açabilir, ama müşteri verisi veya yayın yetkisi içermez.

## SEO

54 ürün sayfası, 55 adresli `sitemap.xml`, `robots.txt`, ürün başına paylaşım görseli. Satıcı aracı arama motoruna kapalı. Fiyat olmadığı için yapılandırılmış veride teklif (`offers`) yok.

## Yapılmayanlar

- Gerçek iPhone ve Android'de WhatsApp gönderimi. Hazırlanan adres okundu, mesaj gönderilmedi.
- WhatsApp ve Telegram uygulamasında link önizlemesinin görünüşü. Etiketler ve 1200×630 görsel canlıda doğrulandı, uygulamada bakılmadı.
- Ekran okuyucu ile elle deneme. axe otomatik kusurları bulur, kullanılabilirliği kanıtlamaz.
- İngilizce, Rusça ve Arapça metinleri ana dili konuşan biri okumadı.
- Antigravity'nin son denetimi (kota doluydu). Yerine Claude denetledi.

## Kanıtlar

Önce: [test/once](test/once). Sonra: [test/sonra](test/sonra), ham ölçümler `lighthouse-mobil.json` içinde.
