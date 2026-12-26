# Arayüz ve Mantık Son Denetim Raporu

Kapsam: `docs/superpowers/specs/2026-12-26-toptan-masasi.md`, `docs/gorevler/5-mantik-palet.md` ve `docs/gorevler/6-arayuz.md` belgelerine karşı `index.html`, `vite.config.js`, `src/toptan.js`, `src/siparis.js`, `src/depo.js`, `src/ayar.js`, `src/urunler.js`, `src/main.js`, `src/arayuz/**`, `src/stil/**`, `tests/**`.

Doğrulanıp temiz çıkan alanlar: `src/toptan.js` ve `src/siparis.js` seri/parça/beden hesabı ve URL 1800 karakter kesimi, `koliOku` bozuk `localStorage` / prototip koruması / 400 kayıt sınırı, XSS (`innerHTML` yok, dış bağlantılar sabit ve `rel="noopener noreferrer"`), CSP yönergeleri (satır içi script ve dış kaynak isteği yok).

---

## Bulgular

### 1. [Yüksek] `#duvar-dialog` içindeki "3D'de gör" düğmesi `#studyo` bölümüne kaydırmıyor (yarış durumu)
- **Konum:** `src/arayuz/duvar.js:523-549`, `src/arayuz/duvar.js:634-648`, `src/arayuz/kaydirma.js:358-370`
- **Tetikleyen durum:** Normal hareket modunda (`prefers-reduced-motion` kapalı, Lenis etkin) `#duvar` bölümünde 3D modeli olan herhangi bir ürünün (ör. `1001-1`, `330`, `075`) büyük görünümü açılıp "3D'de gör" düğmesine tıklandığında. `dialogAc` içinde `kaydirma.durdur()` Lenis'i durdurur (`lenis.isStopped = true`). "3D'de gör" tıklandığında `dialogKapat(false)` yalnızca `dialogEl.close()` çağırıp döner; `<dialog>` `close` olayı asenkron kuyruklanır. `kaydirma.surdur()` çalışmadan hemen sonraki satırda `studyoyaGit()` -> `lenis.scrollTo()` çağrılır ve Lenis (`this.isStopped && !force`) bu çağrıyı sessizce yoksayar. Dialog kapanır ancak sayfa `#duvar`da kalır.
- **Kesin düzeltme:** `dialogKapat` içinde `dialogEl.close()` çağrısından önce senkron olarak `kaydirma?.surdur()` ve `document.body.classList.remove('dialog-acik')` çalıştırın (`close` olay dinleyicisindeki temizlik native Escape kapanışı için idempotent olarak kalabilir).

### 2. [Yüksek] 320-360px mobilde `#toptan` alt toplam çubuğu yatay taşıp "Fişe geç" düğmesini ekran dışına itiyor
- **Konum:** `src/stil/toptan.css:725-752`
- **Tetikleyen durum:** 320-360px ekran genişliğinde `#toptan` bölümünde birkaç seri eklendiğinde veya "Temizle" düğmesine ilk kez tıklanıp metin `"Emin misin?"` olduğunda. `.toptan-masa` iç genişliği 320px'te `288px`'tir. `.toptan-toplam-satir` kuralında `flex-wrap: nowrap` vardır; `.toptan-alt-eylemler` (`flex-shrink: 0`) normalde ~`144px`, `"Emin misin?"` durumunda ~`172px` tutar. Üç sayaçlı `.toptan-sayilar` (~`158-189px`) ile toplam satır genişliği `336-367px`'e ulaşır ve `body { overflow-x: clip }` nedeniyle "Fişe geç" düğmesi sağdan kesilir.
- **Kesin düzeltme:** `@media (max-width: 800px)` içinde `.toptan-toplam-satir` kuralında `flex-wrap: nowrap` yerine `flex-wrap: wrap` kullanın (veya sayılar ile eylemleri iki satırlı düzenle ayırın) ve eylem düğmelerinin `min-height: 44px` olmasını sağlayın.

### 3. [Yüksek] 320-389px mobilde "Dükkânımı doldur" askı sırası yatay taşıyor
- **Konum:** `src/arayuz/toptanMasasi.js:11`, `src/arayuz/toptanMasasi.js:475-486`, `src/stil/toptan.css:445-462`, `src/stil/toptan.css:701-704`
- **Tetikleyen durum:** 320-389px ekran genişliğinde `#toptan` içinde "Dükkânımı doldur" sekmesi açıldığında. `ASKI_CIZGI_SAYISI = 120` öğe `.doldur-aski-sira` içinde `min-width: 1px` ve `gap: 2px` ile dizilir; minimum genişlik `120 × 1 + 119 × 2 = 358px` olur. 320px'te kullanılabilir genişlik `288px` (375px'te `343px`) olduğundan ve mobilde `.doldur-govde { overflow: visible }` olduğundan şerit sağa `15-70px` taşar.
- **Kesin düzeltme:** `.doldur-aski-sira` için `gap: 1px` ve `min-width: 0` tanımlayın (ya da 120 dikey çizgiyi `width: 100%` ölçeklenen bir `<svg viewBox="0 0 240 22" preserveAspectRatio="none">` ile çizin).

### 4. [Yüksek] `#duvar` kartlarında `<button>` içine blok/başlık öğeleri gömülmesi ekran okuyucuda renk ve seri bilgisini erişilmez kılıyor
- **Konum:** `src/arayuz/duvar.js:158-228`
- **Tetikleyen durum:** Ekran okuyucu (NVDA/VoiceOver) ile `#duvar` ürün kartları arasında gezinirken. `<button class="duvar-kart-ac">` öğesi `aria-label="${urun.kod} ${urun.ad} detayını aç"` özniteliğini taşır ve `<div>`, `<h3>`, `<div aria-label="N renk">`, `<p>` (seri dağılımı) öğelerini içinde barındırır. `<button>` içinde blok/başlık öğeleri HTML5 içerik modeline aykırıdır; ARIA 1.2'de `button` rolü alt öğeleri sunumsal yaptığı ve `aria-label` düğme adını ezdiği için karttaki `<h3>` başlıkları, `3D` etiketi, renk sayısı ve seri/parça bilgisi ekran okuyucudan tamamen gizlenir.
- **Kesin düzeltme:** Görsel, `<h3>`, renk kareleri ve seri bilgisini doğrudan `<article class="duvar-kart">` içine taşıyın; detay açma düğmesini (`button.duvar-kart-ac`) başlık içinde `::after { position: absolute; inset: 0 }` kaplamalı kurun ve `.duvar-hizli-ekle` düğmesine `z-index: 2` verin.

### 5. [Orta] Mobil menü odak tuzağı (focus trap) DOM sırasıyla ters olduğundan klavyeyle kaçıyor
- **Konum:** `src/arayuz/gezinme.js:128-139`, `index.html:55-106`
- **Tetikleyen durum:** `<= 800px` ekranda "Menü" düğmesiyle mobil menü açıldığında odak ilk bağlantıya (`#duvar`) gider. `index.html` DOM sırası `a.ust-logo -> #ana-gezinme (5 bağlantı) -> #menu-dugme -> <main>` şeklindedir, ancak `odaklanabilir` dizisi `[menuDugme, ...links]` olarak kurulmuştur. İlk bağlantıda `Shift+Tab` basıldığında odak `.ust-logo`'ya, `menuDugme` üzerinde `Tab` basıldığında ise `<main>` içine kaçar.
- **Kesin düzeltme:** `src/arayuz/gezinme.js:129` satırında `odaklanabilir` dizisini DOM sırasına uygun olarak `[...anaGezinme.querySelectorAll('a'), menuDugme]` biçiminde oluşturun.

### 6. [Orta] Kategori, dükkân tipi ve "Kalan N modeli göster" düğmelerinde yeniden çizim klavye odağını sıfırlıyor
- **Konum:** `src/arayuz/duvar.js:106-143`, `src/arayuz/duvar.js:661-664`, `src/arayuz/toptanMasasi.js:173-196`, `src/arayuz/toptanMasasi.js:489-509`
- **Tetikleyen durum:** Klavyeyle `#duvar-kategoriler`, `#toptan-kategoriler` veya `#doldur-tipler` içindeki bir düğmeye basıldığında ilgili `...Ciz()` işlevi kapsayıcıdaki tüm düğmeleri silip yeniden ekler ve odağı geri vermez; odak `document.body`'ye düşer. `#duvar-devam` ("Kalan N modeli göster") düğmesine basıldığında da düğme gizlenir, ızgara baştan çizilir ve odak `document.body`'ye düşer.
- **Kesin düzeltme:** Kategori ve tip düğmelerini silmeden mevcut düğmelerin `aria-pressed` özniteliğini güncelleyin (veya yeniden çizim sonrası seçilen düğmeye `.focus({ preventScroll: true })` ile odağı geri verin). `#duvar-devam` tıklandığında yalnızca kalan kartları sona ekleyip odağı yeni açılan ilk kartın açma düğmesine taşıyın.

### 7. [Orta] `#koli` fişinde son kalem silinince odak kayboluyor; `−`/`+` sınırda devre dışı kalınca odak listenin başına sıçrıyor
- **Konum:** `src/arayuz/koliPaneli.js:183-216`
- **Tetikleyen durum:** (a) Fişteki son kalemin "Sil" düğmesi klavyeyle etkinleştirildiğinde `bos === true` olur, `#koli-liste` boşaltılıp gizlenir ve `if (!bos)` bloğu çalışmadığından odak `document.body`'ye düşer. (b) Birden fazla satır varken `seri = 2` olan alt bir satırda `−` (veya `seri = 98` iken `+`) tıklandığında ilgili düğme `disabled` olur; `querySelectorAll('button:not(:disabled)')` aynı `aria-label`'ı bulamadığından odak `dugmeler[0]`'a (en üst satıra) sıçrar.
- **Kesin düzeltme:** `bos === true` ve `odakEtiketi` varsa odağı `#koli-bos a` (veya `#koli-whatsapp`) öğesine taşıyın. Satır içi `−`/`+` düğmesi `disabled` olduğunda odağı aynı kalemin diğer etkin düğmesine (`+` veya `Sil`) taşıyın.

### 8. [Orta] Dokunmatik cihazlarda `#toptan` seri hücresine uzun basma seriyi 1 yerine 2 azaltıyor
- **Konum:** `src/arayuz/toptanMasasi.js:326-368`
- **Tetikleyen durum:** Dokunmatik cihazda (ör. Android Chrome) `#toptan` seri tablosunda `seri >= 2` olan bir renk hücresine uzun basıldığında: 450 ms'de `pointerdown` zamanlayıcısı `uzunBasti = true; degistir(-1)` çalıştırır; ~500 ms'de tarayıcı aynı basış için `contextmenu` olayını tetikler ve `contextmenu` dinleyicisi `uzunBasti` kontrolü olmadan `degistir(-1)` çağırarak seriyi ikinci kez düşürür.
- **Kesin düzeltme:** `contextmenu` dinleyicisinde `if (uzunBasti) { uzunBasti = false; return; }` kontrolü ekleyin ve `pointerdown` uzun basma zamanlayıcısını yalnızca `e.pointerType !== 'mouse'` iken başlatın.

### 9. [Orta] 320px mobilde `#toptan` seri tablosu yatay taşıyor ve yapışkan `thead` başlığı çalışmıyor
- **Konum:** `src/stil/toptan.css:133-147`, `src/stil/toptan.css:690-693`, `src/stil/toptan.css:709-715`
- **Tetikleyen durum:** 320px ekran genişliğinde `#toptan` "Seri tablosu" sekmesinde herhangi bir renkten en az 1 seri seçildiğinde. `.toptan-masa` iç genişliği `288px`'tir; 3 sütun (`min-width: 140px` model + `44px` hücre + `36px` `−` düğmesi + `4.5rem` parça + dolgular) ~`308px` tutarak `.toptan-tablo-sarici` içinde yatay kaydırmaya yol açar. Ayrıca 133. satırdaki `overflow-x: auto` ile mobildeki `overflow-y: visible` birleşince CSS Overflow gereği `overflow-y: auto` hesaplanır; yükseklik sınırı olmadığı için `thead th { position: sticky; top: 0 }` mobilde sayfaya yapışmaz.
- **Kesin düzeltme:** `@media (max-width: 800px)` içinde `.toptan-tablo-sarici` için `overflow: visible` verin ve 320px'te taşmayacak sütun ölçüleri (ör. `.toptan-td-model { min-width: 0; width: 40%; }`, `.toptan-th-parca { width: 3rem; }` veya dar ekranda yığılı satır düzeni) ile `thead th` için uygun `top` değeri tanımlayın.

### 10. [Orta] Mobilde (`<=800px`) `#toptan` beden dağılımı çubuk grafiği ve "1 kutu 1 seriyi gösterir" notu gizleniyor
- **Konum:** `src/stil/toptan.css:754-757`
- **Tetikleyen durum:** `<= 800px` genişlikteki tüm mobil cihazlarda `#toptan` bölümü görüntülendiğinde. `.toptan-beden-grafik, .toptan-not { display: none; }` kuralı hem canlı beden dağılımı grafiğini hem de 3D palet için zorunlu gösterim notunu (`"1 kutu 1 seriyi gösterir. Fiyat ve stok WhatsApp'ta netleşir."`) tamamen gizler.
- **Kesin düzeltme:** `.toptan-beden-grafik` ve `.toptan-not` öğelerini `display: none` ile gizlemek yerine mobilde `.toptan-masa` akışı içinde (ör. yapışkan toplam çubuğunun üstünde veya panel sonunda) görünür bırakın.

### 11. [Orta] Kırmızı eylem düğmeleri, `#dene` gövde metni ve `.hata-mesaj` 4.5:1 kontrast koşulunu sağlamıyor
- **Konum:** `src/stil/temel.css:3-8`, `src/stil/temel.css:386-393`, `src/stil/temel.css:412-416`, `src/stil/temel.css:635-638`, `src/stil/bolumler.css:213-218`, `src/stil/bolumler.css:458-462`, `src/stil/duvar.css:256-267`
- **Tetikleyen durum:** Normal boyutlu metin (`0.94-1.06rem`, 400-500 ağırlık) taşıyan `.dugme-ana`, `.ust-whatsapp`, `.alt-whatsapp`, `.duvar-hizli-ekle` ve `#dene` metinlerinde `--acik-metin` (`#F3F0EC`) / `--kirmizi` (`#D8232A`) kontrast oranı `4.41:1`'dir (`< 4.5:1`). `.hata-mesaj` üzerinde `--kirmizi` (`#D8232A`) / `--kagit` (`#ECEAE7`) kontrast oranı `4.17:1`'dir (`< 4.5:1`).
- **Kesin düzeltme:** Kırmızı zeminli düğmelerde ve `#dene` gövde metninde metin rengini `#FFFFFF` (`5.01:1`) yapın; `.hata-mesaj` rengini `#B91C22` (`5.40:1`) olarak güncelleyin.

### 12. [Düşük] `base: './'` derlemesinde `href="/lisanslar.txt"` alt dizin yayınında 404 verir
- **Konum:** `index.html:696`, `vite.config.js:17`
- **Tetikleyen durum:** Proje `vite.config.js`'deki `base: './'` ayarıyla derlenip kök dışındaki bir alt dizinde (ör. `/ncd-tekstil/`) yayınlandığında iletişim bölümündeki lisans bağlantısına tıklandığında. Vite `<a href>` değerlerini `base` ile dönüştürmediği için `/lisanslar.txt` alan adı köküne gider ve 404 verir.
- **Kesin düzeltme:** `index.html:696` satırında `href="./lisanslar.txt"` kullanın.

### 13. [Düşük] `index.html` başlık ve Open Graph metinlerinde yasaklanan uzun tire (`—`) kalmış
- **Konum:** `index.html:12`, `index.html:20`
- **Tetikleyen durum:** Tarayıcı sekmesi başlığında ve `og:title` paylaşım özetinde (`NCD Collection — Kadın Giyim Toptancısı`).
- **Kesin düzeltme:** `index.html:12` ve `index.html:20` satırlarındaki `—` karakterini `·` veya `|` ile değiştirin.

### 14. [Düşük] 3D sahne yüklenmeden önce `#dene` ürün seçimi yapılırsa sahne açılınca seçim ezilir (yarış durumu)
- **Konum:** `src/main.js:162-175`, `src/main.js:237-244`
- **Tetikleyen durum:** `yeniSahne.yukle()` tamamlanmadan önce kullanıcı `#dene` bölümünde başka bir ürün seçtiğinde, `deneBolumuKur` yalnızca yerel `seciliUrunId` değişkenini günceller ve `sahne` henüz `null` olduğu için `setDeneUrun` çağrılmaz. Sahne yüklendiğinde `depoSahneBagla` `aktifSahne.setDeneUrun(ilk.urun, ilk.renk)` çalıştırarak 3D'yi başlangıç ürününe çeker; seçili radyo düğmesi ile 3D model uyuşmaz.
- **Kesin düzeltme:** `deneBolumuKur` içinden güncel `{ urunId, renk }` bilgisini döndüren bir okuyucu (veya eşitleme işlevi) alıp `depoSahneBagla` içinde `aktifSahne.setDeneUrun` çağrısında onu kullanın.

### 15. [Düşük] Mobilde `#toptan` içindeki `−` ve alt çubuk eylem düğmeleri 44px dokunma hedefinin altında
- **Konum:** `src/stil/toptan.css:275-285`, `src/stil/toptan.css:712-715`, `src/stil/toptan.css:747-752`
- **Tetikleyen durum:** Dokunmatik cihazlarda `#toptan` tablosundaki `.toptan-hucre-eksi` düğmesi `36px` genişlikte (masaüstünde `28px`), alt çubuktaki "Temizle" ve "Fişe geç" düğmeleri ise `min-height: 36px` yüksekliktedir.
- **Kesin düzeltme:** Mobilde `.toptan-hucre-eksi` için `min-width: 44px`, `.toptan-alt-eylemler .cizgi-dugme` ve `.dugme` için `min-height: 44px` tanımlayın.

---

## Belgede İstenip Yapılmamış veya Eksik Kalan Maddeler

1. **`docs/superpowers/specs/2026-12-26-toptan-masasi.md` & `docs/gorevler/6-arayuz.md` — Mobilde `#toptan` palet gösterim notu ve beden dağılımı grafiği:** "Palette 1 kutu = 1 seri. Bu bir gösterimdir, gerçek koli ölçüsü değildir; sayfada yazılır." kuralı ve canlı beden dağılımı çubuk grafiği `<= 800px` görünümünde `src/stil/toptan.css:754-757` ile gizlenmiştir (ayrıca masaüstündeki not metni gerçek koli ölçüsü olmadığını açıkça belirtmez, yalnızca `"1 kutu 1 seriyi gösterir"` der).
2. **`docs/gorevler/6-arayuz.md` — Mobil `#toptan` taşmasızlık ve 44px dokunma hedefleri:** 320-389px genişliklerde `.toptan-toplam-satir`, `.doldur-aski-sira` ve `.toptan-tablo` yatay taşmaktadır; `.toptan-hucre-eksi` (`36px`) ve alt çubuk düğmeleri (`36px`) 44px hedefinin altındadır.
3. **`docs/gorevler/6-arayuz.md` — 4.5:1 kontrast:** Kırmızı eylem düğmeleri / `#dene` gövde metni (`4.41:1`) ve `.hata-mesaj` (`4.17:1`) 4.5:1 sınırının altındadır.
4. **`docs/gorevler/6-arayuz.md` — Uzun tire (`—`) yasağı:** `index.html:12` (`<title>`) ve `index.html:20` (`og:title`) içinde `—` karakteri kalmıştır.

---

## Sonuç

1. **Bulgu 1 (`#duvar-dialog` "3D'de gör" kaydırma yarışı):** düzeltildi (`src/arayuz/duvar.js` içinde `dialogKapat` artık `dialogEl.close()` öncesinde senkron olarak `kaydirma?.surdur()` ve `dialog-acik` temizliğini çalıştırıyor).
2. **Bulgu 2 (320-360px `#toptan` alt çubuk taşması):** düzeltildi (`src/stil/toptan.css` mobil kuralında `.toptan-toplam-satir` için `flex-wrap: wrap` ve `.toptan-alt-eylemler` düğmelerine `min-height: 44px` verildi).
3. **Bulgu 3 (320-389px "Dükkânımı doldur" askı sırası taşması):** düzeltildi (`src/stil/toptan.css` içinde `.doldur-aski-sira` için `gap: 1px; width: 100%; overflow: hidden` ve `.doldur-aski-cizgi` için `min-width: 0` tanımlandı).
4. **Bulgu 4 (`#duvar` kartlarında `<button>` içine blok/başlık gömülmesi):** düzeltildi (`src/arayuz/duvar.js` ve `src/stil/duvar.css` içinde görsel, başlık, renkler ve seri bilgisi doğrudan `<article>` altına alındı; detay açma düğmesi `<h3>` içinde `::after` kaplamalı kuruldu ve `.duvar-hizli-ekle` `z-index: 2` aldı).
5. **Bulgu 5 (Mobil menü odak tuzağı ters sırası):** düzeltildi (`src/arayuz/gezinme.js` içinde `odaklanabilir` dizisi DOM sırasına uygun `[...anaGezinme.querySelectorAll('a'), menuDugme]` olarak güncellendi).
6. **Bulgu 6 (Kategori, dükkân tipi ve "Kalan N modeli göster" odak kaybı):** düzeltildi (`src/arayuz/duvar.js` ve `src/arayuz/toptanMasasi.js` içinde kategori/tip düğmeleri silinmeden `aria-pressed` güncelleniyor; `#duvar-devam` yalnız kalan kartları sona ekleyip odağı ilk yeni kartın açma düğmesine taşıyor).
7. **Bulgu 7 (`#koli` fişinde son kalem silinince / sınırda odak kaybı):** düzeltildi (`src/arayuz/koliPaneli.js` içinde liste boşalınca odak `#koli-bos a` / `#koli-whatsapp` öğesine, satır içi düğme devre dışı kalınca aynı satırın etkin düğmesine taşınıyor).
8. **Bulgu 8 (Dokunmatikte `#toptan` uzun basma çift azaltma):** düzeltildi (`src/arayuz/toptanMasasi.js` içinde uzun basma zamanlayıcısı yalnız `e.pointerType !== 'mouse'` iken başlıyor ve `contextmenu` içinde `uzunBasti` kontrolü yapılıyor).
9. **Bulgu 9 (320px `#toptan` seri tablosu taşması ve yapışkan `thead`):** düzeltildi (`src/stil/toptan.css` mobil kuralında `.toptan-tablo-sarici` `overflow: visible`, `thead th` `top: var(--ust-boy)` ve sütun genişlikleri 320px'te taşmayacak biçimde güncellendi).
10. **Bulgu 10 (Mobilde beden grafiği ve palet notunun gizlenmesi + eksik madde 1):** düzeltildi (`src/stil/toptan.css` içinde mobildeki `display: none` kaldırılarak her iki öğe görünür bırakıldı; `index.html` palet notu gerçek koli ölçüsü olmadığını açıkça belirtecek biçimde güncellendi).
11. **Bulgu 11 (4.5:1 kontrast eksikliği):** düzeltildi (`src/stil/temel.css`, `src/stil/bolumler.css`, `src/stil/duvar.css` içinde kırmızı zeminli düğmeler ve `#dene` metinleri `#FFFFFF`, `.hata-mesaj` `#B91C22` yapıldı).
12. **Bulgu 12 (`href="/lisanslar.txt"` alt dizin 404):** düzeltildi (`index.html` içinde `href="./lisanslar.txt"` yapıldı).
13. **Bulgu 13 (`index.html` uzun tire `—`):** düzeltildi (`index.html` `<title>` ve `og:title` içinde `—` yerine `·` kullanıldı).
14. **Bulgu 14 (Sahne yüklenmeden `#dene` seçim yarışı):** düzeltildi (`src/main.js` içinde `deneBolumuKur` güncel seçim okuyucusu döndürüyor ve `depoSahneBagla` bunu kullanıyor).
15. **Bulgu 15 (Mobilde `#toptan` `−` ve alt çubuk 44px dokunma hedefi):** düzeltildi (`src/stil/toptan.css` mobil kuralında `.toptan-hucre-eksi` `min-width: 44px` ve `.toptan-alt-eylemler` düğmeleri `min-height: 44px` yapıldı).
