# NCD Collection · Kadın Giyim Toptan Web Sitesi

NCD Collection (Zeytinburnu / İstanbul) için hazırlanmış statik kadın giyim toptan vitrini, 3D ürün stüdyosu, toptan seri masası ve tarayıcı içi sanal deneme uygulaması.

## Çalıştırma

Node.js (ES modülleri ve `node --test` destekli güncel LTS) gerekir.

```bash
npm install
npm run dev       # Geliştirme sunucusu: http://127.0.0.1:5178
npm test          # Birim testleri: node --test tests/*.test.js
npm run build     # Üretim derlemesi (dist/)
npm run preview   # Derleme önizlemesi: http://127.0.0.1:5179
```

`?olcum` sorgu parametresi ile 3D sahnenin FPS / DPR / çizim istatistikleri görüntülenebilir.

## Klasör Yapısı

- `index.html` — Tek sayfa HTML iskeleti ve CSP tanımları
- `vite.config.js` — Vite yapılandırması (`base: './'`, geliştirme CSP eklentisi, `three` parça ayrımı)
- `src/`
  - `main.js` — Uygulama başlangıcı, bölüm kurulumu ve WebGL yedek akışı
  - `ayar.js` — İletişim bilgileri (telefon, adres, harita, Telegram, Instagram)
  - `urunler.js` — Renk paleti (`RENKLER`), kategoriler (`KATEGORILER`) ve 54 ürünlük katalog (`KATALOG`)
  - `depo.js`, `siparis.js`, `toptan.js` — Durum yönetimi (`localStorage`), WhatsApp sipariş fişi ve dükkân doldurma hesapları
  - `arayuz/` — Kaydırma, gezinme, stüdyo, ürün duvarı, toptan masası, kombin ve koli paneli
  - `sahne/` — Three.js sahnesi, insan modeli, giysi (`.kiy`), kumaş gölgelendiricisi, palet, raf ve koli
  - `deneme/` — Kamera/fotoğraf tabanlı sanal deneme ve MediaPipe Pose entegrasyonu
  - `stil/` — CSS dosyaları
- `public/`
  - `urun/` — Ürün görselleri (`<kod>.webp`, `<kod>-k.webp`, `olcu.json`)
  - `models/` ve `models/insan/` — 3D `.glb` ve `.kiy` varlıkları
  - `poz/` — Yerel MediaPipe Pose betik/WASM dosyaları
  - `logo.svg`, `lisanslar.txt` — Logo ve üçüncü taraf lisans metni
- `tools/` — Görsel (`urun-gorsel.py`), insan/giysi (`tools/insan/`) ve kumaş döküm (`tools/kumas/`) üretim betikleri
- `tests/` — `node --test` ile çalışan testler

## Ürün, Renk ve Seri Ekleme

1. **Veri tanımı (`src/urunler.js`):**
   - Yeni renk gerekiyorsa `RENKLER` nesnesine `{ ad, hex }` (çift renkli desenlerde ek olarak `hex2`) ekleyin.
   - `KATALOG` dizisine `u(kod, post, kategori, ad, renkler, seri, ek)` yardımcısıyla yeni ürün ekleyin.
   - `seri` alanı bir serideki beden dağılımını belirtir (ör. `{ S: 2, M: 2, L: 2 }`).
   - 3D stüdyo, kombin ve sanal denemede giydirilecek ürünlerde `ek` nesnesinde `id`, `kisa`, `tur` (`'ust'` veya `'alt'`) ve `model` alanları tanımlanır.
2. **Ürün görselleri (`tools/urun-gorsel.py`, Python + Pillow):**
   ```bash
   python -I tools/urun-gorsel.py <foto_klasoru> <liste.json> public/urun
   ```
   `liste.json` dosyası `[["kaynak_dosya_adi", "foto_kodu"], ...]` biçiminde olmalıdır. Betik `<foto_kodu>.webp`, 420×480 küçük boy `<foto_kodu>-k.webp` ve `olcu.json` üretir.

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
