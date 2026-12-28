# Yeni müşteriye kurulum

Bu proje başka bir giyim, tekstil veya toptan firmasına uyarlanabilir. Çoğu iş üç yerde biter: marka dosyası, ürün verisi, görseller.

## Neyi nerede değiştirirsiniz

| Ne | Nerede |
|---|---|
| Firma adı, telefon, WhatsApp, Telegram, Instagram, adres, harita | `marka.config.js` |
| Fiş numarasının ön eki (`NCD-…`) | `marka.config.js` → `fisOnEk` |
| Site adresi (ürün linkleri, sitemap, fiş linki bundan üretilir) | `marka.config.js` → `siteAdresi` |
| Unvan, MERSİS, vergi no, KEP, e-posta | `marka.config.js` → `yasal` (boş alan sitede görünmez) |
| Renkler, yazı tipi, boşluk | `src/stil/temel.css` baştaki değişkenler; ürün sayfaları için `public/u.css` |
| Logo | `public/logo.svg` ve `index.html` içindeki iki satır içi SVG |
| Kapak fotoğrafı | `public/img/kapak-hero*` |
| Ürünler, renkler, kategoriler | `src/urunler.js`, `src/veri/ek-urunler.json` |
| Tükendi işareti | `src/veri/durum.json` |
| Metinler ve diller | `src/i18n.js` |
| Güvenlik başlıkları (Vercel) | `vercel.json` |

Marka dosyası şu yerleri kendiliğinden doldurur: sayfa başlığı ve açıklaması, paylaşım etiketleri, yapılandırılmış veri, `manifest.json`, `robots.txt`, `sitemap.xml`, ürün sayfaları, WhatsApp mesajının başlığı, iletişim bağlantıları.

## Ürün şeması

```json
{
  "kod": "330",
  "ad": "Sıfır kol balıkçı yaka body",
  "kategori": "body",
  "renkler": ["siyah", "bordo"],
  "seri": { "S": 2, "M": 2, "L": 2, "XL": 2 },
  "aciklama": "İnce fitilli kumaş, dik yaka.",
  "kanal": "https://t.me/kanaladi/123",
  "foto": "330",
  "eklenme": "2026-12-28"
}
```

| Alan | Kural |
|---|---|
| `kod` | Rakam veya harf, isteğe bağlı bir tire: `330`, `1001-1`. Tekrar edemez |
| `ad` | 3–80 karakter |
| `kategori` | `src/urunler.js` → `KATEGORILER` içindeki kimliklerden biri |
| `renkler` | `RENKLER` içindeki kimlikler; en az 1 |
| `seri` | Bir serideki beden dağılımı. Bedenler: XS–6XL, adet 1–9 |
| `kanal` | İsteğe bağlı; yalnız `https://t.me/` |
| `eklenme` | "Son gelenler" sırasını belirler |
| `kombin` | İsteğe bağlı; birlikte önerilecek en çok 4 ürün kodu: `["1001-1"]`. Ürün penceresinde "Bununla kombinle" olarak çıkar, boşsa bölüm görünmez. Satıcı formunda alanı yok, paket dosyasına elle yazılır |

Kurallar kodda denetlenir: `src/urunPaketi.js` → `urunPaketiDogrula`. Fiyat ve stok alanı bilerek yok; statik sitede yazılan fiyat herkese açık olur.

### Görseller

| Dosya | Ölçü |
|---|---|
| `public/urun/KOD.webp` | En çok 800 px genişlik |
| `public/urun/KOD-k.webp` | 400 px, liste görseli |
| `public/urun/og/KOD.jpg` | 1200×630, WhatsApp ve Telegram önizlemesi |
| `public/urun/r/KOD--renk.webp` | 300×400, renk fotoğrafı |

Satıcı aracı dördünü de fotoğraftan üretir. Elde yalnız kolaj varsa `tools/renk-kutulari.json` içine her rengin kutusu yazılır:

```bash
node tools/renk-katalog.mjs > renk-katalog.json
python tools/renk-kirp.py renk-katalog.json .
```

`renk-katalog.json` geçici dosyadır, iş bitince silinebilir.

## Yeni ürün yayımlama

1. `satici.html` → "Yeni ürün / tükendi": fotoğraf, kod, renk, seri girilir, paket indirilir.
2. Deneme, hiçbir dosyaya dokunmaz:
   ```bash
   npm run urun -- ncd-urun-paketi.json --dene
   ```
3. Uygulama:
   ```bash
   npm run urun -- ncd-urun-paketi.json
   npm test
   npm run build
   ```
4. Yayın.

Hatalı pakette komut hiçbir dosya yazmaz ve neyin yanlış olduğunu listeler.

## Metinden fiş çözücüyü uyarlama

`src/yapistir.js` kodu, rengi ve adedi `src/urunler.js` verisinden okur; yeni ürün için ek iş gerekmez. Şu iki durumda elle bakın:

- **Yeni renk:** Halk arasında başka adı varsa eş anlamlılar listesine ekleyin ("laci" → lacivert).
- **Farklı satış birimi:** Müşteri seri yerine parça satıyorsa adet kuralları değişir. Bugün "2 tane" bilerek belirsiz sayılır.

Değişiklikten sonra `node --test tests/yapistir.test.js` geçmeli.

## Kurulum kontrol listesi

**Bilgi**
- [ ] Ürün fotoğraflarını ve marka adını kullanma izni yazılı alındı
- [ ] Telefon numarası müşteriyle tek tek okundu
- [ ] Sevkiyat, iade, üretim yeri gibi sözler yazılı onaylandı; onaysız olan siteye girmedi
- [ ] Yasal bilgiler alındı, gizlilik metni hukukçuya gösterildi

**Kurulum**
- [ ] Proje yeni klasöre kopyalandı, eski git geçmişi ayrıldı
- [ ] `marka.config.js` dolduruldu
- [ ] `src/urunler.js` ürünleri yeni müşteriye göre değiştirildi, `ek-urunler.json` `[]`, `durum.json` `{}` yapıldı
- [ ] Eski ürün görselleri ve `renk-foto.json` yenilendi
- [ ] Logo, kapak, renkler değişti
- [ ] `src/i18n.js` içindeki sektör metinleri okundu
- [ ] 3D kullanılmayacaksa menüden kaldırıldı

**Kontrol**
- [ ] `npm run kontrol` geçti
- [ ] Projede eski marka adı, telefonu ve kanal adresi arandı, sonuç çıkmadı
- [ ] `/u/KOD/` linki WhatsApp'ta doğru önizlemeyi gösterdi
- [ ] Gerçek iPhone ve Android'de 1, 10 ve 25 modelli fiş denendi

## NCD'ye özgü kalan yerler

Bunlar marka dosyasından gelmez, elle değişir:

- 3D modeller ve manken giysileri (`public/models/`): NCD ürünlerine göre üretildi. Yeni müşteride ya yeniden üretilir (README, "İnsan ve Kıyafet Üretim Zinciri") ya da sayfa kapatılır.
- "Kadın giyim" geçen metinler: `index.html`, `src/i18n.js`, `tools/vite-marka.mjs`.
- `src/urunler.js` içindeki temel katalog ve Telegram kanal adresi.
- Testlerin bir kısmı çekirdek katalogdaki (54 temel ürün) örnek kodları kullanır (330, 1001-1); ek ürün eklendiğinde sayılar ve testler veriden türetilir, ancak çekirdek katalog başka markaya göre değiştirilirse testlerdeki kodlar da güncellenir.
