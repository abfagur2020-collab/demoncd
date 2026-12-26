# Askıda Fizik Vitrini Uygulama Planı

**Tarih:** 26 Aralık 2026
**Hedef:** Ana 3D vitrindeki insan modelini kaldırmak. Katalogdaki 54 ürünün tamamını `giysi.mp4` referansındaki gibi askıda, gerçek zamanlı kumaş fiziğiyle sallanan ve dalgalanan giysiler olarak göstermek. Hızlı seçimlerde kuyruk, donma, NaN veya bellek sızıntısı olmaması.

**Referanslar:** `C:\Users\lenovo\Desktop\giysi.mp4`, `_video_kareler/sheet.jpg`, `_video_kareler/f06.jpg`, `Build-3D-Websites-Designed-by-Russ-v3.pdf` (metni: `Build-3D-Websites-Designed-by-Russ-v3.txt`).

## 1. Yön ve Tasarım Kararları

- **Sahne dili:** Soğuk açık gri-mavi duvar (`#DCE3E8`), üstte ince metal askı borusu, boruya kancayla asılı 7 giysi. Ortadaki seçili giysi büyük, yanındakiler küçülerek uzaklaşır. Seçili giyside siyah `NCD` etiketi, sağda bilgi sütunu, altta asit yeşili kayan şerit.
- **Tipografi:** Mevcut `Sofia Sans Extra Condensed Variable` (800) başlıklar, `Sofia Sans Variable` metin. Yeni font yüklenmez.
- **Renk jetonları:** `--gok: #DCE3E8`, `--gok-koyu: #C9D3DA`, `--asit: #D8F34A`. Marka renkleri (`--murekkep`, `--kirmizi`, `--bordo`, `--kagit`) korunur.
- **Referans PDF'den alınanlar:**
  - Bölüm 08: tek kahraman, dar görüş açısı (28°), az sayıda marka malzemesi, ağırlıklı hareket, etkileşim daveti.
  - Bölüm 05: `dt` sınırı, sönümleme, sabit alt adım.
  - Bölüm 07: `MeshPhysicalMaterial` + `sheen`, sRGB renk uzayı, ACES ton eşleme, gölgede önce ucuz çözüm.
  - Bölüm 10-12: DPR tavanı, `prefers-reduced-motion`, WebGL yoksa düşüş, mobil dokunma.
  - Bölüm 13: NaN koruması, görünürlük duraklatma, bellek temizliği.
- **İnsan modeli:** Ana sahneden `insan.glb`, `.kiy` ve `raf.js` çıkar. Üstünde dene penceresi (`src/deneme/`) ayrı kalır; yalnız 3D modeli olan 9 temel üründe açılır.
- **Kapsam:** 54 ürünün tamamı prosedürel kalıp ve dokularla giysi olarak gösterilir. Ürün fotoğrafları (filigranlı) doku olarak kullanılmaz.
- **Fiyat uydurulmaz.** "Sepete ekle" değil, gerçek işlev olan "Koliye ekle" kullanılır; adet olarak 1 seri eklenir.

## 2. Mimari

```
src/sahne/
  kumasFizik.js     Saf PBD/Verlet kumaş çözücü (three bağımlılığı yok, test edilebilir)
  askidaDesen.js    Ürün -> kalıp ızgarası (üst, body, pantolon, tayt, takım, battal)
  askidaDoku.js     Prosedürel kumaş dokuları (düz, çizgili, leopar, fermuar, etiket)
  askida.js         AskidaSahne: aynı genel API, askı sahnesi + koli/palet korunur
src/arayuz/vitrin.js  Vitrin bilgi sütunu, renk, sürükleme, ok tuşları, koliye ekle
```

`AskidaSahne` genel API'si `Sahne` ile aynıdır: `yukle`, `setUrun`, `setDeneUrun`, `setKombin`, `setGorunum`, `setSeri`, `setIlerleme`, `bak`, `surukle`, `basla`, `dur`, `istatistik`, `dispose`. `main.js` yalnız sınıfı değiştirir. Eski `sahne.js` silinmez, kullanılmaz.

### Kumaş fiziği

- Izgara kalıbı: her giysi için `S x R` düğüm, hücre maskesiyle kesim (yaka, kol, paça, ağ).
- Ön ve arka panel aynı kalıptan iki katman; kenar dikişleri ve zayıf iç basınç kısıtıyla kapalı hacim.
- Kısıtlar: yapısal (kenar), makas (çapraz), eğilme (iki hücre ötesi), dikiş/basınç.
- Zaman: sabit `1/120 sn` alt adım, kare başına en fazla 3 alt adım, Verlet sönümlemesi, 2 projeksiyon turu.
- Kuvvet: yerçekimi + yapısal rüzgar + düğüm bazlı salınım (dalgalanma). Seçim, sürükleme ve renk değişiminde darbe.
- Askıda asılı giysi ayrıca yay-sönüm sarkacıyla boru çevresinde sallanır; kumaş içi salınım bunu taklit eder.
- NaN koruması: her 60 karede sonlu değer denetimi; bozulursa kalıp dinlenme konumuna döner ve sayaç artar.
- Azaltılmış harekette rüzgar ve salınım kapanır, tek statik çözüm uygulanır.

### Kalıp çeşitleri (54 ürün)

| Kalıp | Ürünler | Kesim |
|---|---|---|
| Üst gövde + kol | `ust`, `body` (kol/genişlik isme göre) | Omuzdan askılı, yaka tipine göre hücre kesme; kol ayrık sarkar |
| Sıfır kol body | `Sıfır kol` / `kolsuz` | Kolsuz gövde |
| Palazzzo / bol paça | `palazzo`, `bol paça`, `bol eşofman` | İki geniş paça, klipsli askı |
| Balon | `balon` | Orta geniş, bilekte daralan |
| İspanyol | `ispanyol` | Dizden açılan paça |
| Tayt | `tayt` | İnce paça |
| Düz / yürüyüş | `yürüyüş`, diğer pantolonlar | Düz paça |
| Takım | `takim` | Aynı askıda üst + alt (iki parça) |
| Battal | `battal` | Genişletilmiş bel ve paça |

Battal ürünlerde ve çoğu üründe `desen: 'cizgili'` veya renk `hex2` varsa çizgi dokusu; adında `leopar` geçen takımda leopar dokusu; `fermuarlı` ürünlerde orta fermuar şeridi dokuya çizilir.

### Seçim kuyruğu

- `setUrun` senkron çalışır; model yükleme vaadi yoktur.
- Yine de tek slotlu `TekSecimKuyrugu` kullanılır: aynı kare içinde gelen tüm seçimlerden yalnız sonuncusu uygulanır. Görsel panel `depo` ile anında, sahne kare başında en son isteği uygular. Çakışan geçiş, eski renk, yarım kalan animasyon olmaz.
- Renk değişimi dokuyu önbellekten alır; yoksa üretir. Doku önbelleği 54 ürün x renk için sınırlı tutulur (LRU 48).

### Bölüm koreografisi

| Bölüm | Sahne |
|---|---|
| `vitrin` | Askı borusu, 7 giysi, seçili ortada; kaydırmayla hafif yaklaşma |
| `kumas` | Seçili giysiye yakın plan; kaydırmayla ön → yan → arka tur |
| `studyo` | Tek giysi, kağıt zemin, sürükle/döndür, ön/yan/arka |
| `duvar` | Çizim yok (tarayıcı boş) |
| `toptan` | `PaletSahnesi` korunur |
| `kombin` | İki giysi askıda yan yana; "seri askısı" görünümünde seri adedince çift |
| `dene` | Seçili deneme ürünü kırmızı bölümün üstünde tek askıda |
| `koli` | `KoliSahnesi` korunur |
| `iletisim` | Çizim yok |

## 3. Adımlar

### Adım 1: Plan ve yedek
- [x] Kaynak yedeği (`%LOCALAPPDATA%\Temp\opencode\ncd-yedek-20261226`).
- [x] Bu plan belgesi.

### Adım 2: Saf kumaş motoru ve kalıp üretici
- `kumasFizik.js`: `KumasFizik` sınıfı, `TekSecimKuyrugu`.
- `askidaDesen.js`: `desenUret(urun)` -> `{tip, sutun, satir, noktalar, hucreler, kisitlar, sabitler, en, boy, parcalar}`. Takım için iki parça.
- Birim testleri: tüm 54 ürün için sonlu konum, boş olmayan hücre, askı noktaları sabit; 600 adım sonra NaN yok, hareket sönümleniyor; kuyruk son isteği veriyor; 54 ürün için renk/doku eşlemesi.

### Adım 3: Prosedürel dokular ve malzemeler
- `askidaDoku.js`: tuval tabanlı doku üretimi, LRU önbellek; `dispose` desteği.
- `MeshPhysicalMaterial`: sheen, orgu normal haritası, çift yüz, pürüzlülük 0.82.
- Askı, kanca, klips, etiket ve fermuar geometrileri.

### Adım 4: `AskidaSahne`
- Işık, ortam, gölge, kamera, bölüm hedefleri, koli/palet devri, DPR, bağlam kaybı, görünürlük duraklatma, `dispose`.

### Adım 5: Vitrin arayüzü
- `index.html`: yeni `#vitrin` içeriği, kayan şerit, bilgi sütunu, erişilebilir sürükleme alanı; kredi satırının kaldırılması.
- `src/arayuz/vitrin.js`: 54 ürün gezinme, renk, koliye ekle, sürükleme, sayaç.
- `src/arayuz/kaydirma.js`: `vitrin` teması, dev yazı kaldırıldı.
- `temel.css` / `bolumler.css`: tema, hero, mobil, azaltılmış hareket, sahnesiz düşüş.

### Adım 6: 54 ürüne açılan bölümler
- `studyo.js`: 54 sekmeli seçici, otomatik açıklama, deneme düğmesi yalnız modelli 9 üründe.
- `duvar.js`: 3D işareti ve "3D'de gör" tüm 54 ürün için.
- `kombin.js`: üst/alt listeleri katalogdan; manken metinleri askıya çevrilir.
- `main.js`: `AskidaSahne` bağlantısı, `vitrinKur`, deneme ürünü kırpma.
- `urunler.js`: `urunAciklama` yardımcısı.

### Adım 7: Doğrulama
- `npm test`, `npm run build`.
- CDP ile 1440x900, 390x844, 768x1024: vitrin, hızlı 30 seçim, renk değişimi, stüdyo döndürme, kombin iki görünüm, 54 ürün "3D'de gör", deneme önizleme, azaltılmış hareket, WebGL kapalı, konsol hataları, bellek/çizim sayısı.

### Adım 8: Denetimler ve son rapor
- Beş denetim skill'i çalıştırılır: `site-tasarim-kalite-denetimi`, `site-guvenlik-denetimi`, `site-kopya-gizlilik-denetimi`, `yerlesim-denetimi`, `yukleme-akicilik-denetimi`. Bulgular düzeltilir.
- Sonuç Türkçe ve kanıtlı raporlanır.

## 4. Skill Kullanım Tablosu

| Skill | Nerede / nasıl kullanıldı |
|---|---|
| `frontend-design` | Referanstaki askı vitrini ile NCD'nin toptan dilini birleştiren özgün yön: soğuk gri-mavi duvar, asit yeşili şerit, siyah dar başlıklar. |
| `ui-ux-pro-max` | `search.py` ile threejs dokunma/performans ve GSAP marquee/reveal kuralları sorgulandı; dokunma olayları, reduced-motion, pasif dinleyiciler uygulandı. |
| `apple-design` | Sürükleme ve seçim geçişleri kesilebilir, mevcut değerden başlayan, hız devralan yay-sönüm mantığıyla kuruldu. |
| `hallmark` | Token zorunluluğu, `transition: all` yok, `overflow-x: clip`, `minmax(0, 1fr)`, görünür odak, azaltılmış hareket karşılığı. |
| `impeccable` | Hiyerarşi, kontrast, dokunma hedefi, boş durum, hareket ve responsive denetimi; son kontrol listesi. |
| `framer-motion-animator` | Proje React/Framer Motion değil; aynı ilkeler (giriş, stagger, spring, GPU dostu özellikler) GSAP/CSS ve fizik motoruyla uygulandı. Paket eklenmedi. |
| `21st` / `21st-ai` | Projede 21st CLI/MCP ve React/Tailwind yok; bileşen bulutu kullanılmadı. Referans video + PDF tasarım yönü olarak alındı. |
| `astryx` | Proje Astryx kullanmıyor; CLI kurulu değil. Kuralı gereği mevcut yığın değiştirilmedi. |
| `hairline-adopt` / `hairline-create` | Görev izometrik SVG figürü değil, WebGL giysi fiziği. Uygulanmadı; gerekçe raporda. |
| `caveman` | Arayüz mikro metinleri kısa: "Sürükle, askıyı gezdir", "1 seri · 6 parça", "Koliye ekle". |
| `unslop` | Türkçe arayüz metinlerinde şişirme, "sadece X değil Y" kalıbı ve gereksiz sıfatlar ayıklandı. |
| `find-skills` | Mevcut yerel skill envanteri tarandı; kumaş fiziği için özel kurulu skill yok, motor projede yazıldı. Yeni dış paket kurulmadı. |
| `karpathy-guidelines` | Varsayımlar açık: "modeli iptal et" = ana sahneden insanı kaldır, deneme penceresini koru. Küçük, sınırlı dosyalar. |
| `ponytail` | Koli, palet, 26 ürün verisi, sipariş mantığı yeniden yazılmadı; yalnız askı sahnesi eklendi. |
| `sharp-edges` | `AskidaSahne` API'si bilinmeyen ürün/renk ve hızlı çağrılarda güvenli; geçersiz girdi yoksayılır, kuyruk tek slota indirgenir. |
| `computer-use` | Bu oturumda masaüstü denetim aracı yok. Doğrulama headless Chrome + CDP (`tools/cdp.mjs`) ve `playwright-core` ile yapıldı. |
| `site-tasarim-kalite-denetimi` | `denetle.cjs` / CDP kontrolleri: konsol, klavye, kontrast, hedef, zoom, JS kapalı, yazdırma, hareket. |
| `site-guvenlik-denetimi` | `statik-guvenlik.mjs` + CSP, dış kaynak, sır, bağlantı denetimi. |
| `site-kopya-gizlilik-denetimi` | Kaynakta filigranlı ürün fotoğrafları, insan modeli kredisi, dış kaynak ve kopya riski denetimi. |
| `yerlesim-denetimi` | 320-1920 px arası taşma, üst üste binme, dev yazı ve oran kontrolü. |
| `yukleme-akicilik-denetimi` | Ağır kaynak, geç gelen görsel, kırık bağlantı ve kaydırma akıcılığı. |

## 5. Riskler ve Önlemler

- **SwiftShader'da yavaş kare:** DPR tavanı 1.5, 7 giysi düşük çözünürlüklü ızgara, gölge haritası 1024; sekiz gizli bölümde çizim durur.
- **Bellek sızıntısı:** Ürün değişiminde geometri yeniden kullanılır, yalnız malzeme dokusu değişir; LRU doku önbelleği; `dispose` tüm dokuları serbest bırakır.
- **Eski testlerin kırılması:** `depo` varsayılanları, `KATALOG` 54, `URUNLER` 9 ve `.kiy` biçimi değiştirilmez.
- **Görsel gerileme:** Denetimlerde önce/sonra ekran görüntüleri karşılaştırılır.
