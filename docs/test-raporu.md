# Test raporu

## 31.12.2026: toptan alıcı araçları

Eklenenler: sıralama, beğeniler, üründen WhatsApp'a soru, kategori sayfaları (`/k/<ad>/`), yazdırılabilir katalog (`/liste/`), dört dilli toptan alım rehberi (`/rehber.html`), ürün sayfalarında sayfa yolu.

| Kontrol | Sonuç |
|---|---|
| Lint | Hata yok |
| Birim testleri | 228 / 228 |
| Derleme | Başarılı |
| Uçtan uca akışlar | 39 / 39, 60,6 sn, dış istek 0 |
| Ekran görüntüsü (375 ve 1280 px, Arapça dahil) | 13 görünüm, yatay taşma 0, sayfa hatası 0 |
| Yazdırma | 54 model, A4, 6 sayfa |

Bu turda bulunan ve düzeltilen eski hata: katalogdan ana sayfaya dönüp kod aranınca hiçbir şey açılmıyordu. Katalog zaten kuruluyken form, kendi `submit` olayı sürerken yeniden gönderiliyordu ve tarayıcı bunu yok sayıyordu (`src/main.js`). `ai-begeni-acikken-arama` akışı bu yolu denetler.

`z-uc-dil-urun-adlari` ve `ah-begeniler` akışları yük altında bir kez düştü. Neden, pencere kapanınca çalışan `history.back` bitmeden adresin değiştirilmesiydi; akışlar artık bunu bekliyor.

Yayın öncesi kod denetiminde bulunup kapatılanlar: 320 px telefonda ürün penceresinin kapatma düğmesinin taşması (`an-dar-telefon-pencere`), hızlı filtrenin beğeni süzgecini kapatmaması, pencere açıkken liste yenilenince odağın kaybolması (`ai-begeni-acikken-arama`), kategori ve katalog sayfalarında fotoğrafların kırpılması.

## 29.12.2026: alıcı gözü düzeltmeleri

Tarih: 29.12.2026. Bu rapor "alıcı gözü düzeltmeleri" (dokuz madde) için yerel derleme, önizleme (http://127.0.0.1:5179) ve canlı site (https://ncd-collection.vercel.app) kontrollerini anlatır. Kontroller Windows'ta Node ve gerçek Chrome ile yapıldı. WhatsApp ve Telegram bağlantılarına tıklanmadı; yalnız `href` değerleri okundu.

## Sonuç

| Kontrol | Sonuç |
|---|---|
| Lint (`npm run lint`) | Hata yok |
| Birim testleri (`npm test`) | 209 / 209 |
| Derleme (`npm run build`) | Başarılı |
| Uçtan uca akışlar (`npm run test:e2e`) | 32 / 32, 79,9 sn, dış istek 0 |
| Dokuz maddenin kabul ölçütleri (önizleme) | 10 / 10 kontrol geçti (dokuz madde + ek adresler) |
| axe-core (`serious` / `critical`) | 19 çağrı, ihlal 0 |
| Ekran görüntüsü (320, 390, 768, 1440 px) | 102 PNG; yatay taşma 0, konsol hatası 0, dış istek 0 |
| Bozuk adres (gerçek 404) | `/kotu/adres/x` ve `/olmayan`: 404 kodu, stilli, `noindex`, betik 0, dış istek 0 |
| Canlı Vercel (`https://ncd-collection.vercel.app`) | 11 / 11 kontrol geçti: dokuz madde, gerçek 404, ek adresler, eski adresler ve denetim bulgusu düzeltmesi; konsol hatası 0, dış istek 0, yatay taşma 0 |

Önceki sürümle karşılaştırma: birim testleri 174'ten 209'a, uçtan uca akışlar 20'den 32'ye çıktı.

## Dokuz madde

| # | Madde | Ne yapıldı | Nasıl denendi |
|---|---|---|---|
| 4.1 | Seçilmeyen renk koliye girmesin | `src/arayuz/duvar.js`: renk seçilmeden "Koliye ekle" koliye dokunmuyor; "Önce renk ve seri seçin" uyarısı `role="status"` ile çıkıyor, odak ilk + düğmesine gidiyor; seçim yapılınca uyarı kalkıyor. Ürün kolideyken bütün renkler 0 yapılıp basılınca ürün koliden çıkıyor ve düğme dört dilde "Koliden çıkarıldı" yazıyor. | `v-bos-ekleme-uyarisi`: 330, 1001-1, 075 × 390 ve 1440 px; boş eklemede koli 0, uyarı çıkıyor, odak ilk +, Enter ile seçim, ekle ile doğru renk ve adet, 0 yapıp ekleyince koliden çıkarma. `af-koliden-cikarma-dort-dil`: dört dilde ekle → 0 → çıkar mesajı. Önizleme kabul 4.1 aynı akışı üç üründe doğruladı. |
| 4.2 | Sil geri alınabilsin | `src/siparis.js` `koliGeriKoy(koli, kalem, dizin)` + `#koli-geri-al` bildirimi; 8 saniye görünür; satır eski sırasına ve adedine döner; arka arkaya silmede son silinen geri gelir; son satır silinip geri alınınca fiş numarası ve alıcı bilgisi korunur. | `w-sil-geri-al`: alıcı bilgisi (firma, şehir, teslimat, not) doldurulup son satırlar silinip geri alındı; form ve WhatsApp mesajı korunuyor. Önizleme kabul 4.2: tek satırlı ve üç satırlı fişte orta satırın eski yerine dönmesi, arka arkaya silme, tamamen boşalıp geri alma, fiş no ve alıcı bilgisi; düğme yüksekliği ≥ 44 px; bildirim yaklaşık 8 sn sonra kapanıyor. |
| 4.3 | Kod bulunamayınca çıkış yolu | `src/kodArama.js` `koduSorMesaji` / `koduSorAdresi`: ana sayfa kod kutusu ve katalog öneri kutusunda "Bu kodu WhatsApp'tan sor" bağlantısı (`#duvar-bos-sor`, `.duvar-oneri-sor`). Aranan metin satır sonlarından arındırılıyor, 60 karakterde kesiliyor; `&`, `#`, `%` ve emoji bağlantıyı bozmuyor. Model var ama süzgeç gizliyorsa bağlantı çıkmıyor. | `x-bulunamayan-kod-whatsapp`: 9999, `zq&x=1#%`, 300+ karakterlik metin; href doğru numara ve doğru mesajla okundu; süzgeç gizlerken bağlantı yok. Önizleme kabul 4.3: ana sayfadan 9999, katalogdan `zq&x=1#%`, 330 + Tayt süzgecinde bağlantı yok. |
| 4.4 | Çok kelimeli arama | `src/arama.js` `urunSkoru`: önce tam metin aranıyor; sonuç yoksa metin kelimelere bölünüp her kelime kod, ad, kumaş, renk, kategori ya da özellikte aranıyor. Türkçe adlar ve etkin dildeki adlar birlikte bakılıyor. Katalog ve toptan masası aynı işlevi kullanıyor. | `y-kelimeli-arama`: `330 siyah`, `siyah 330`, `bordo body`, İngilizcede `black body`, `330 zzz`, `9999`, `1001 - 1`. Önizleme kabul 4.4: `330 siyah` ve `siyah 330` 330'u buldu; `bordo body` sonuçlarının her kartında kategori Body, renk matrisinde Bordo var; `?lang=en` ile `black body` sonuçlarında kategori Bodysuits, renk Black; `9999` ve `330 zzz` boş; `1001 - 1` 1001-1'i buldu. |
| 4.5 | Yabancı dil tamamlansın | `src/urunDil.js` ile 54 ürünün adı, açıklaması, renk, kategori, kumaş ve özellik adı EN/RU/AR'ye çevrildi; `src/i18n.js` sabit yazılar. Buzzy, Yumoş gibi ticari kumaş adları çevrilmiyor, yanında türü yazıyor. Çevirisi olmayan ürün Türkçe adıyla görünüyor. Dil değişince açık pencere de çevriliyor. WhatsApp mesajı, Excel ve `satici.html` Türkçe kalıyor. | `h-dort-dil`, `z-uc-dil-urun-adlari`, `af-koliden-cikarma-dort-dil`: dört dilde `html lang/dir`, ekranda Türkçe kalmaması, ürün/renk adları, satıcıya giden mesajın Türkçe kalması. Önizleme kabul 4.5: açık 330 penceresinde TR → EN → RU → AR geçişinde başlık ve düğme metinleri değişiyor, `dir="rtl"` doğru. Dil taraması: 39 tarama, yalnız bilinçli Türkçe (aşağıda). |
| 4.6 | Askıda önce gerçek fotoğraf | `src/arayuz/askiKatalog.js`: "Parçayı incele" gerçek fotoğrafla açılıyor (`#detail-mod-foto`); 3D düğmeyle seçiliyor (`#detail-mod-3d`); 3D açıkken "3D görünüm temsilidir" notu (`#detail-3d-not`) görünüyor. Katalogdan "Askıda gör" doğrudan 3D açıyor. Askı listesinde seçili ürünün gerçek fotoğrafı var (`#rail-hud-foto`). Esc ve "Askıya dön" listeye döndürüyor. WebGL kapalıyken yedek liste çalışıyor. | `aa-aski-gercek-foto`: liste fotoğrafı yüklendi, "Parçayı incele" fotoğrafı açtı, 3D düğmesi notu gösterdi, Esc ve "Askıya dön" listeye döndü. `q-webgl-kapali`: WebGL kapatılıp yedek listeden kataloğa ve ürün penceresine geçildi. Önizleme kabul 4.6: aynı iki açılış yolu (katalogdan doğrudan 3D ve not, askı listesinden önce fotoğraf) ve WebGL kapalı kip. |
| 4.7 | Gezinme sadeleşsin | Üst çubukta yalnız Katalog ve Sipariş (dil, Koli ve WhatsApp düğmeleri kalıyor). Yan menüde Askı, Toptan, Kombin "Diğer görünümler" başlığı altında. Ana sayfada Katalog ana kart, askı küçük ikincil bağlantı. | `ab-sade-gezinme`: üst çubuk hedefleri, ana sayfa kartları, açık çekmecede "Diğer görünümler" ve üç bağlantı, axe. Önizleme kabul 4.7: 1440'ta üst çubukta yalnız Katalog ve Sipariş, 4 dil düğmesi, koli ve WhatsApp; ana sayfa Katalog kartı askı bağlantısının 2 katından büyük; 390'da çekmece başlığı ve bağlantıları; kapatınca çekmece ekran dışına çıkıyor; `#aski`, `#toptan`, `#kombin`, `#katalog?urun=330`, `#siparis?fis=330:siyah:2` açılıyor. |
| 4.8 | Toptan masasında boş palet yer kaplamasın | `src/arayuz/toptanMasasi.js`: palet varsayılan kapalı, tablo tam genişlikte. Koli doluyken "Paleti 3D gör" düğmesi açıp kapatıyor; palet kapalıyken 3D dosyaları yüklenmiyor. Sayfadan çıkınca, koli boşalınca ve ekran daralınca kapanıyor; ekran yeniden genişleyince kendiliğinden açılmıyor. 1024 px ve üstü dik ekranda düğme bilerek çıkmıyor. Mobilde palet yok, seri ve parça sayısı şeridi kalıyor. | `ac-toptan-palet`: 1440'ta boş kolide düğme yok ve tablo tam genişlikte; hücre seçilince düğme beliriyor ve tablo kaymıyor (< 1 px); palet açılınca 3D yükleniyor; kapanınca boş sütun kalmıyor; 900 px'e daralınca kapanıyor, 1440'a dönünce kapalı kalıyor; koli boşalınca kapanıyor ve düğme kayboluyor; 390 px'te düğme ve 3D isteği yok, sayı şeridi var. Önizleme kabul 4.8: aynılar + 1024×1400 dikte düğme yok ve tablo tam genişlikte. |
| 4.9 | Bozuk linkte markalı sayfa | `404.html`: Türkçe "Sayfa bulunamadı" başlığı, altında kısa EN, RU, AR satırları, Kataloğa git / Ana sayfa / WhatsApp bağlantıları; `noindex`, betik yok, yollar kökten başlıyor; `vite.config.js` girişinde kayıtlı. | `ad-bulunamadi-sayfasi` (`/olmayan` ve `/kotu/adres/x`): 404 kodu, stil, `noindex`, axe, 6 genişlikte taşma yok, bağlantılar. `tests/dortYuzDort.test.js` statik denetimler. Önizleme kabul 4.9: gerçek 404 yanıtı iki yolda, başlık, stil yüklü, `noindex`, betik 0, `en`/`ru`/`ar`+`rtl` satırları, bağlantılar, 320/390/768/1440 taşma yok, düğmeler ≥ 44 px, "Kataloğa git" çalışıyor. |

Not: Vite önizleme sunucusu bilinmeyen yolu 200 ile `index.html`'e düşürüyor (SPA yedeği). Bu yüzden gerçek 404 yanıtı önizlemede `vercel.json` ve `dist/404.html` kurallarını uygulayan `e2e/sunucu.mjs` ile doğrulandı; canlı Vercel'de de denendi (aşağıda Canlı kontrol).

## Adım 2'de kapatılan kusurlar

- Kolideki ürünün bütün renkleri 0 yapılıp düğmeye basılınca düğme "Koliye eklendi" diyordu; artık dört dilde "Koliden çıkarıldı" yazıyor. Önce hatayı gösteren `af-koliden-cikarma-dort-dil` akışı yazıldı.
- İngilizce "1 runs, 8 pieces" → "1 run, 8 pieces"; Rusça çoğul biçimleri düzeltildi (`genel.seriParca`: "Серий: {seri}, шт.: {parca}"; `toptan.ozet`: "Моделей: {urun}, серий: {seri}, шт.: {parca}"). `tests/i18n.test.js` dört dil, EN tekil/çoğul, RU çoğul ve orta nokta yasağını denetliyor (10 test).
- Askı ayrıntısındaki renk kareleri masaüstünde 38 px idi; 44 px yapıldı (`src/stil/aski.css`, yalnız `.detail-panel .renk-dugme`). Önce kırmızıyı gösteren `tests/askiDokunma.test.js` yazıldı; `ae-aski-renk-kareleri` 1440 px'te 44×44 ve taşma yok diye denetliyor.
- Bilerek dokunulmayan iki eski davranış (kapsam dışı): `src/toptan.js` `seriYazi` ekranda "S×2 · M×2" yazıyor; askı ayrıntısı tarayıcı geçmişine kayıt eklemiyor.

## Testlerin ayrıntısı

- **Lint:** `npm run lint` — hata yok.
- **Birim testleri:** `npm test` — 209 / 209 (9 paket), yaklaşık 6,4 sn. Yeni dosyalar: `tests/arama.test.js`, `tests/urunDil.test.js`, `tests/dortYuzDort.test.js`, `tests/gezinme.test.js`, `tests/askiDokunma.test.js`; güncellenenler: `tests/i18n.test.js`, `tests/kodArama.test.js`, `tests/siparis.test.js`, `tests/toptan.test.js`. Güvenlik tarafında `tests/guvenlik.test.js` CSP'yi ve güvenlik başlıklarını, `tests/dortYuzDort.test.js` 404 sayfasının betiksiz ve kökten yollu olduğunu denetliyor; `src`, `index.html`, `404.html`, `satici.html` ve `gizlilik.html` içinde `innerHTML`, `insertAdjacentHTML`, `document.write` ya da `eval` yok; uçtan uca testler dış istek 0 gösterdi.
- **Derleme:** `npm run build` başarılı.
- **Uçtan uca akışlar:** `npm run test:e2e` — 32 / 32, 79,9 sn, dış istek 0. `dist` üzerinde kendi geçici sunucusuyla çalışır. İlgili akışlar: `v-bos-ekleme-uyarisi`, `w-sil-geri-al`, `x-bulunamayan-kod-whatsapp`, `y-kelimeli-arama`, `z-uc-dil-urun-adlari`, `aa-aski-gercek-foto`, `ab-sade-gezinme`, `ac-toptan-palet`, `ad-bulunamadi-sayfasi`, `ae-aski-renk-kareleri`, `af-koliden-cikarma-dort-dil`, `ag-toptan-birim-dil`, `q-webgl-kapali`.
- **axe-core (serious/critical):** 19 çağrı, ihlal 0. 7 sayfa (`ana-sayfa`, `katalog`, `siparis`, `iletisim`, `urun-330`, `satici`, `gizlilik`), 3 ürün × 2 genişlik boş ekleme uyarısı (6), geri al bildirimi (1), askı ayrıntısı (1), açık çekmece (1), toptan masası (1), iki bozuk adres (2).
- **Önizleme kabul ölçütleri:** http://127.0.0.1:5179 üzerinde gerçek Chrome ile 10 / 10 kontrol geçti: dokuz maddenin tamamı yukarıdaki tabloda anlatıldı; ek olarak `/u/330/`, `/satici.html`, `/gizlilik.html` 200 döndü, 320/390/768/1440 px'te taşma, konsol hatası ve dış istek yok.

## Ekran görüntüleri

- 102 PNG, dört genişlikte (320, 390, 768, 1440 px).
  - TR ve AR: ana sayfa, katalog, ürün penceresi, boş arama, fiş, askı listesi, askı ayrıntısı, toptan kapalı, toptan açık, kombin (10 ekran × 4 genişlik × 2 dil = 80).
  - EN ve RU: katalog, ürün penceresi, fiş (3 ekran × 4 genişlik × 2 dil = 24).
  - Bozuk adres: gerçek 404 yanıtından `404-320/390/768/1440.png` (4).
- Otomatik ölçüm: 102 görüntünün tamamında yatay taşma 0, konsol hatası 0, dış istek 0; `lang` ve `dir` değerleri doğru. 404 görüntülerinde durum 404, stil yüklü, `noindex`, betik 0; konsolda yalnız belgenin kendi 404 kaynak mesajı var.
- İlk üretilen 8 adet 404 görüntüsü SPA yedeği (200 ile ana sayfa) olduğu için silindi; yerine gerçek 404 yanıtından dört görüntü üretildi.
- Gözle bakılanlar: TR, AR, EN ve RU'den temsili bütün türler (ana sayfa, katalog, pencere, boş arama, fiş, askı listesi ve ayrıntısı, toptan kapalı/açık, kombin, 404, farklı genişlikler); kalanların ölçümleri otomatik olarak temiz.

## Çeviri taraması

- 39 tarama: 3 dil (EN, RU, AR) × 13 ekran (ana, üst çubuk, çekmece, katalog, filtre sekmeleri, pencere, askı liste, askı ayrıntısı, toptan, kombin, fiş, mobil alt çubuk, sayfa başlığı). Türkçe sayfada tarama yapılmadı.
- 6 ekranda Türkçe kaldı; hepsi bilinçli:
  - Çekmecedeki adres: "Beştelsiz Mah. 110. Sk. No: 12 B, Zeytinburnu / İstanbul" (EN, RU, AR).
  - Fişteki Türkçe WhatsApp önizleme metni (satıcıya giden mesaj Türkçe kalır), adres, "Zeytinburnu, İstanbul" ve yapıştırma kutusu örneği ("Example / Пример / مثال: 330 siyah 2, bordo 1; 1001-1 kirmizi 3"; ayrıştırıcı Türkçe renk adı beklediği için örnek Türkçe; `tests/i18n.test.js` bunu koruyor).
- Başka beklenmedik Türkçe bulunmadı.

## Bağımsız denetim

Kodu yazmamış ikinci bir modele (`opencode/big-pickle`, ayrı oturum) Commit A sipariş doğruluğu, erişilebilirlik, çeviri ve güvenlik başlıklarında denetletildi. İlk oturum "Free usage limit reached" hatasıyla yarıda kaldı; ikinci oturum tamamlandı.

- **Orta önemde bir gerçek bulgu:** Toptan masasındaki `toptan.seriBirim`, `toptan.parcaBirim` ve `toptan.modelBirim` etiketleri sayıdan bağımsız çoğuldu; tek seri ya da tek modelde EN'de "1 runs / 1 pieces / 1 styles", RU'da "1 серий / 1 моделей" yazıyordu. `src/i18n.js` içindeki `t()` artık üç biçimli `{n|серия|серии|серий}` kalıbını da destekliyor (1 ve 21 → ilk, 2-4 ve 22-24 → ikinci, 0, 5-20 ve 11-14 → üçüncü); EN `{n|run|runs}`, `{n|piece|pieces}`, `{n|style|styles}` oldu. `index.html` etiketlerine `data-toptan-birim` eklendi, `src/arayuz/toptanMasasi.js` sayıya ve dile göre etiketi güncelliyor. Önce kırmızıyı gösteren birim testi (`tests/i18n.test.js`) ve uçtan uca akış (`ag-toptan-birim-dil`: boş koli, 1 seri/1 model, 2 seri/1 model, 2 model, temizleme, dört dil) eklendi; bulgu düzeltildikten sonra 209 birim testi, 32 uçtan uca akış ve önizleme kabul 10 / 10 yeniden çalıştırıldı.
- **Diğer başlıklar:** Sipariş doğruluğu, erişilebilirlik ve güvenlik başlıklarında doğrulanmış başka bulgu yok.

## Canlı kontrol

Vercel yayını (kod sürümü `47d2211`) sonrası https://ncd-collection.vercel.app adresinde gerçek Chrome ile 11 / 11 kontrol geçti (konsol hatası 0, dış istek 0, yatay taşma 0):

- Dokuz maddenin kabul ölçütleri (4.1–4.9) canlı sitede aynı adımlarla geçti.
- `/kotu/adres/x` ve `/olmayan`: 404 kodu, markalı "Sayfa bulunamadı" sayfası, stil yüklü, `noindex`, betik 0, EN/RU/AR satırları (`ar` RTL), Kataloğa git / Ana sayfa / WhatsApp bağlantıları; 320/390/768/1440 px'te taşma yok, düğmeler ≥ 44 px. `/kotu/adres/x` sayfasındaki "Kataloğa git" canlıda `/#katalog` açtı.
- `#katalog?urun=330`, `#siparis?fis=330:siyah:2`, `#aski`, `#toptan`, `#kombin` açıldı; `/u/330/`, `/satici.html`, `/gizlilik.html` 200 döndü; 320/390/768/1440 px'te taşma, konsol hatası ve dış istek yok.
- Denetim bulgusu düzeltmesi canlıda: EN'de boş koli "runs / pieces / styles", 1 seri/1 model "run / style"; RU'da boş koli "серий / шт. / моделей", 1 seri/1 model "серия / модель", 2 seri "серии" (model "модель").

## Denenmeyenler

- **Gerçek telefonda WhatsApp'a geçiş:** Mesaj gönderilmedi, uygulama açılmadı; yalnız hazırlanan bağlantıların `href` değeri okundu. Cihaz gerekiyor.
- **Rusça ve Arapça metinlerin ana dili konuşanına okutulması:** Çeviriler otomatik tarama ve testlerle denetlendi; ana dili konuşan biri okumadı.
- **Ekran okuyucu ile elle deneme:** axe-core otomatik kusurları bulur; kullanılabilirliği kanıtlamaz.
- **Kapsam dışı bırakılanlar:** Kullanıcı kararıyla fiyat gösterimi ve satış şartları (minimum sipariş, kargo, ödeme, değişim) eklenmedi. Bu bilgiler NCD'den bekleniyor.
