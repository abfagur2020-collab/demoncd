# NCD Collection · Kadın Giyim Toptan Web Sitesi

Toptan kadın giyim kataloğu ve WhatsApp sipariş fişi. Alıcı ürünü kodla ya da linkle bulur, renk ve seri seçer, numaralı fişini WhatsApp'tan gönderir. Statik site: sunucu, veritabanı, üyelik ve ödeme yok.

## Çalıştırma

Node.js güncel LTS gerekir. Uçtan uca testler kurulu Google Chrome'u kullanır.

```bash
npm install
npm run dev       # http://127.0.0.1:5178
npm run build     # dist/
npm run preview   # http://127.0.0.1:5179
```

## Test

```bash
npm run lint      # ESLint
npm test          # birim testleri
npm run test:e2e  # tarayıcıda akışlar; önce npm run build gerekir
npm run kontrol   # dördü sırayla: lint, birim, derleme, uçtan uca
```

Testler WhatsApp'a mesaj göndermez, yalnız hazırlanan adresi okur. Son sonuçlar: [docs/test-raporu.md](docs/test-raporu.md).

## Sayfalar

| Adres | İçerik |
|---|---|
| `/` | Ana sayfa, katalog, sipariş, 3D askı, iletişim (`#katalog`, `#siparis`, …) |
| `/u/330/` | Ürünün paylaşım sayfası; WhatsApp ve Telegram önizlemesi buradan gelir |
| `/satici.html` | Satıcı aracı. Menüde yok, arama motoruna kapalı; ama şifreli de değil |
| `/k/bluz/` | Kategori sayfası; arama motorları için, `src/urunler.js` verisinden derlemede üretilir |
| `/liste/` | Yazdırılabilir katalog; tarayıcıdan PDF olarak kaydedilir |
| `/rehber.html` | Toptan alım rehberi, dört dil (`#tr`, `#en`, `#ru`, `#ar`) |
| `/gizlilik.html` | Sitenin cihazda ne sakladığı |
| `/404.html` | Olmayan adreslerde çıkan sayfa |

Link ekleri: `?k=ig`, `?k=tg`, `?k=wa` geldiği kanalı fişe yazar.

## Ortam değişkenleri

Yok. Bütün ayarlar [marka.config.js](marka.config.js) içinde ve hepsi herkese açık bilgi. Bu dosyaya şifre veya anahtar yazmayın; tarayıcıya gider.

## Klasör yapısı

- `marka.config.js`: firma, iletişim, adres, yasal bilgiler
- `index.html`, `satici.html`, `rehber.html`, `gizlilik.html`, `404.html`: sayfalar
- `vercel.json`: güvenlik ve önbellek başlıkları
- `src/`
  - `urunler.js`, `veri/`: temel katalog, ek ürünler, tükendi işaretleri, renk fotoğrafı listesi
  - `siparis.js`, `fisNo.js`: mesaj metni, fiş linki, Excel, fiş numarası
  - `depo.js`, `kaliciKoli.js`, `gecmis.js`: koli durumu, yenilemede koruma, son fişler
  - `arama.js`, `kodArama.js`, `urunDil.js`: katalog araması, kod çözme, ürün ve renk adlarının çevirisi
  - `favori.js`, `sirala.js`: beğenilen modeller (yalnız cihazda saklanır) ve katalog sıralaması
  - `yapistir.js`: günlük dille yazılmış mesajı fişe çevirme
  - `kaynak.js`: Instagram, Telegram, WhatsApp kaynağı
  - `tembel.js`: katalog, toptan ve kombin bölümlerini ilk açılışta bir kez yükleme
  - `urunPaketi.js`: yeni ürün paketi denetimi, gönderi metni
  - `arayuz/`, `stil/`: ekranlar ve CSS
  - `sahne/`, `deneme/`: 3D askı ve sanal deneme
- `public/urun/`: ürün fotoğrafları (`r/` renk, `og/` paylaşım)
- `tools/`: marka ve ürün sayfası üretimi, `urun-ekle.mjs`, görsel ve 3D araçları
- `tests/`, `e2e/`: birim ve tarayıcı testleri
- `docs/`: kurulum belgesi, test raporu

## Ürün ekleme ve tükendi işareti

`satici.html` ürün paketini hazırlar, komut projeye ekler:

```bash
npm run urun -- ncd-urun-paketi.json --dene   # yalnız denetler
npm run urun -- ncd-urun-paketi.json          # görselleri ve kayıtları yazar
```

Ardından derleme ve yayın gerekir. Ürün şeması, görsel ölçüleri ve başka firmaya kurulum: [docs/yeniden-kullanım.md](docs/yeniden-kullanım.md).

Temel kataloğu elle düzenlemek için `src/urunler.js` içindeki `u(kod, post, kategori, ad, renkler, seri, ek)` satırlarını kullanın. Toplu görsel küçültme: `python tools/urun-gorsel.py <foto_klasoru> <liste.json> public/urun`.

## Arama motorları

Site şu an aramaya kapalı (`noindex`); bağlantıyı bilen herkes açabilir. Açmak için `vercel.json` içindeki `/(.*)` kuralından `X-Robots-Tag` başlığını silin, `index.html` içindeki `robots` ve `googlebot` etiketlerini `index, follow` yapın, `tests/guvenlik.test.js` içindeki ilgili testi güncelleyin. `robots.txt` açık kalmalı, yoksa arama motoru `noindex` talimatını okuyamaz.

## Bilinen sınırlar

- Fiyat ve stok sitede yok; satıcı WhatsApp'tan teyit eder.
- Fiş linkindeki bir ürün sonradan katalogdan kalkarsa o satır eklenmez, sayfa hangi satırların eksik olduğunu yazar.
- `xlsx` paketinde dosya okumayla ilgili iki bilinen açık var ve npm'de düzeltmesi yok. Site bu paketle dosya okumaz, yalnız Excel yazar. Dosya okuma eklenecekse önce paket değiştirilmeli.

## İnsan ve Kıyafet Üretim Zinciri

3D varlık üretimi için Node.js (kök `node_modules/three` kurulu) ve Python (`numpy`, `opencv-python`, `Pillow`) gerekir.

1. **Kaynak insan ve animasyon GLB'sini ham dizilere açma (`tools/insan/dok.mjs`):**
   ```bash
   node tools/insan/dok.mjs <insan.glb> <anim.glb> <ham_klasoru>
   ```
   `ham.bin`, `ham.json` ve `doku*.webp` dosyalarını üretir.

2. **Kalıpları insana dökme ve `.kiy` üretme (`tools/insan/giydir.py`):**
   ```bash
   python -I tools/insan/giydir.py tools/insan <ham_klasoru> <ad> public/models/insan/<ad>.kiy <onizleme.png> [h]
   ```
   Desteklenen `<ad>` değerleri (`tools/kumas/kalip.py`): üstte `bluz`, `body`, `uzunkol`, `fermuarli`; altta `palazzo`, `yuruyus`, `balon`, `ispanyol`. İsteğe bağlı `h` ağ adımıdır (varsayılan `0.0125`). Her çalışma `<ham_klasoru>/ortu-<ad>.npz` örtü maskesini de yazar.

3. **Sade glTF 2.0 insan GLB'sini yazma (`tools/insan/yaz.py`):**
   Tüm üst/alt örtü maskeleri (`ortu-*.npz`) üretildikten sonra çalıştırılır:
   ```bash
   python -I tools/insan/yaz.py tools/insan <ham_klasoru> <cikti.glb>
   ```
   `idle`, `idle_look_around`, `stroll`, `walk` kliplerini, yüz morf hedeflerini ve `_ORTU_UST` / `_ORTU_ALT` özniteliklerini içeren tek bir `.glb` üretir.

4. **Manken veya askı için tekil `.glb` kumaş dökümü (`tools/kumas/dok.py`):**
   ```bash
   python -I tools/kumas/dok.py <ad> <cikti.glb> <onizleme.png> [--aski] [--h 0.012]
   ```
   `<ad>` olarak kalıp adları veya `manken` verilebilir; `--aski` askıda döküm, `--h` ağ adımı (varsayılan `0.0115`) içindir.

## Lisanslar

Üçüncü taraf yazılım ve varlık lisanslarının tam metni `public/lisanslar.txt` dosyasındadır (site altbilgisinden de erişilir):

- 3D insan modeli: Microsoft Rocketbox Avatar Library (MIT)
- Animasyon dönüşümü: `rocketbox-threejs` / `ch-bas` (MIT)
- Kütüphaneler ve yazı tipleri: `three.js` (MIT), `GSAP` (Standard License), `Lenis` (MIT), `MediaPipe` (Apache-2.0), `Sofia Sans` (OFL 1.1)

## Yayın Öncesi Bilinen Sınırlar

- **Fiyat, stok ve ödeme:** Sitede fiyat/stok veritabanı veya çevrimiçi ödeme yoktur; sipariş fişi istemci tarafında (`localStorage`) hazırlanır ve WhatsApp bağlantısıyla iletilir.
- **3D kapsama alanı:** Katalogdaki 54 üründen yalnızca `model` alanı tanımlı 9 ürün 3D stüdyo, kombin ve sanal denemede giydirilebilir; diğer modeller ürün duvarı ve toptan masasında yer alır.
- **Temsili görselleştirme:** 3D modeller, raf görünümü ve paletteki kutu yerleşimi temsilidir; gerçek koli ölçüsü veya birebir dikim kalıbı yerine geçmez.
- **Sanal deneme ve WebGL:** Kamera ile "Üstünde dene" yalnızca HTTPS (veya `localhost` / `127.0.0.1`) üzerinde çalışır; fotoğraf yükleme en fazla 20 MB ile sınırlıdır. WebGL desteklemeyen veya bağlamı kaybeden cihazlarda site otomatik olarak sahnesiz moda geçer.
- **CSP ve yerel varlıklar:** `index.html` içindeki sıkı CSP (`default-src 'self'`, `script-src 'self' 'wasm-unsafe-eval'`) nedeniyle MediaPipe Pose dosyalarının (`public/poz/`) ve yazı tiplerinin uygulama ile birlikte sunulması gerekir.
