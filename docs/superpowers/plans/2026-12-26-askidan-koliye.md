# Askıdan Koliye Uygulama Planı

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development. Yazan: Antigravity `gemini-4-carbon-medium`. Görev denetçisi: Sonnet 5.6. Son denetim ve düzeltme: yönetici (Claude Opus 5.6).

**Goal:** NCD Collection için 3D sinematik, WhatsApp/Telegram'a yönlendiren toptan vitrin sitesi.

**Architecture:** Tek sabit WebGL tuvali (`#sahne`) sayfanın arkasında durur; `Sahne` sınıfı kaydırma ilerlemesine göre kamera ve nesneleri yönetir. Arayüz modülleri `depo` (küçük yayın/abone durumu) üzerinden sahneyle konuşur. Üstünde dene penceresi ayrı ve tembel yüklenir.

**Tech Stack:** Vite 8, three 0.188, gsap 3.15 + ScrollTrigger, lenis 1.3, @mediapipe/pose 0.5 (yerel), node:test.

**Spec:** `docs/superpowers/specs/2026-12-26-askidan-koliye-design.md`

## Global Constraints
- Saf JavaScript ES modülleri. Yeni paket ekleme.
- Arayüz metni Türkçe, "siz" dili; kod adları bu plandaki gibi Türkçe.
- Fiyat, minimum adet, seri içeriği uydurulmaz. Sabit cümle: `Seri içeriği ve fiyat WhatsApp'ta netleşir.`
- `innerHTML` ile kullanıcı/durum verisi basılmaz; `textContent` / `createElement` kullanılır.
- Dış alan adına istek yok. Dış bağlantılar `target="_blank" rel="noopener noreferrer"`.
- Satır içi `<script>` ve `style=""` yok (CSP). JS'ten `el.style.x = ...` serbest.
- Renk değişkenleri: `--murekkep:#141112; --kirmizi:#D8232A; --bordo:#3A0713; --kagit:#ECEAE7; --kraft:#B98B5E`.
- 60 fps: kare içinde nesne yaratma yok, `getBoundingClientRect` yok, DPR en çok 1.75.
- `prefers-reduced-motion`: Lenis kapalı, salınım kapalı, geçişler anında.
- 320 px genişlikte yatay taşma yok; dokunma hedefi en az 44 px; `:focus-visible` belirgin.

## Review Focus
1. Koli boşken WhatsApp'a basmak: genel bilgi mesajı açılır, boş liste gönderilmez.
2. Bozuk/eski `localStorage`: site çökmez, koli boş başlar.
3. WebGL yok ya da bağlam kaybı: ürün, koli ve bağlantılar çalışır.
4. Kamera izni reddi: net mesaj ve fotoğraf yolu açık kalır; pencere kapanınca kamera kapanır.
5. Çok uzun koli: WhatsApp adresi 1800 karakteri aşmaz; mesaj kısaltılır ve kısaltıldığı yazılır.

## Dosyalar
| Dosya | Sorumluluk |
|---|---|
| `index.html` | Anlamsal içerik, CSP, meta |
| `src/ayar.js` | İletişim bilgisi, bağlantılar |
| `src/urunler.js` | 6 ürün, renkler |
| `src/depo.js` | Durum + yayın |
| `src/siparis.js` | Saf sipariş mantığı |
| `src/stil/*.css` | `temel.css`, `bolumler.css`, `deneme.css` |
| `src/sahne/yukle.js` | GLB yükleme |
| `src/sahne/kumas.js` | Kumaş malzemesi (dokuma, salınım) |
| `src/sahne/koli.js` | 3D koli ve katlı ürünler |
| `src/sahne/raf.js` | Askılı raf |
| `src/sahne/sahne.js` | Çizici, ışık, kamera, döngü, yönetmen |
| `src/arayuz/*.js` | `kaydirma`, `studyo`, `kombin`, `koliPaneli`, `gezinme` |
| `src/deneme/*.js` | `deneme.js` (pencere), `poz.js` (MediaPipe), `yerlestir.js` (saf matematik) |
| `src/main.js` | Kurulum |

## 3D varlık sözleşmesi (yönetici hazırladı, değiştirme)
`public/models/<ad>.glb`, `ad`: `manken, bluz, body, fermuarli, palazzo, yuruyus, balon`. Birim metre, y yukarı, zemin y=0, ön yüz +z, manken boyu 1.80. Kök düğüm ölçeksiz; mankenle giysiler aynı koordinatta, yan yana konunca giyinik olur.
- Giysi ağı `uv` = kalıp konumu (metre), `color.r` = ortam gölgesi (0.28–1), `color.g` = serbestlik (0 bedene yapışık, 1 serbest). three'de **vertexColors ile renge çarpma**; özel gölgelendiricide oku.
- `fermuarli.glb` içinde ikinci ağ `fermuar`; `palazzo.glb` ve `yuruyus.glb` içinde `kordon0`, `kordon1`.
- `public/models/aski-<ad>.glb`: askıda düşük çokgenli hâl. Üstler askı y≈1.47; altlar bel y≈1.06.

---

### Görev 1: Veri ve sipariş mantığı
**Files:** Create `src/ayar.js`, `src/urunler.js`, `src/depo.js`, `src/siparis.js`, `tests/siparis.test.js`, `tests/depo.test.js`

**Interfaces (Produces):**
- `AYAR = { telefon:'905444877334', telefonYazi:'0544 487 73 34', telegram:'https://t.me/ncdtoptan', instagram:'https://www.instagram.com/ncdtekstil/', adres:'Beştelsiz Mah. 110. Sk. No: 12 B, Zeytinburnu / İstanbul', harita:'https://www.google.com/maps/search/?api=1&query=Be%C5%9Ftelsiz%20Mah.%20110.%20Sk.%20No%2012%20B%20Zeytinburnu%20%C4%B0stanbul' }`
- `RENKLER: Record<id,{ad,hex}>`: bordo `#6E1430`, siyah `#17161A`, lacivert `#1E2A44`, vizon `#A48D7C`, haki `#6F6A52`, ekru `#E9E1D3`, gri `#9A9A9E`, kahve `#4A2C22`
- `URUNLER: {id,ad,kisa,tur:'ust'|'alt',model,renkler:string[],aciklama,kanal}[]`:
  - `bluz` "Yanı büzgülü modal bluz" (bordo, siyah, lacivert, vizon) kanal 4199
  - `body` "Sıfır kol balıkçı yaka body" (vizon, siyah, bordo, ekru) kanal 4231
  - `fermuarli` "Fermuarlı takım üstü" (gri, siyah, kahve, lacivert) kanal 4204
  - `palazzo` "Modal düz palazzo pantolon" (haki, siyah, vizon, bordo) kanal 4211
  - `yuruyus` "Modal düz yürüyüş pantolon" (siyah, lacivert, gri, kahve) kanal 4194
  - `balon` "Modal balon pantolon" (ekru, siyah, haki, kahve) kanal 4219
  - `kanal` tam adres: `https://t.me/ncdtoptan/<no>`
- `depoYap(ilk) -> { al(), yaz(parca), dinle(fn) -> birak }`; `depo` varsayılan örneği `{ urun:'bluz', renk:'bordo', ust:{id:'bluz',renk:'bordo'}, alt:{id:'palazzo',renk:'siyah'}, gorunum:'manken'|'raf', seri:3, koli:[] }`
- `koliEkle(koli,{id,renk,seri}) -> yeni koli` (aynı id+renk birleşir, seri 1–99 kırpılır), `koliSeri(koli,id,renk,seri)`, `koliSil(koli,id,renk)`, `toplamSeri(koli)`, `koliOku(metin) -> koli` (hatalıysa `[]`, bilinmeyen ürün/renk atılır), `mesajYap(koli) -> string`, `whatsappAdresi(koli) -> string`

Mesaj biçimi:
```
Merhaba NCD Collection, siteden koli hazırladım:

• Yanı büzgülü modal bluz / Bordo: 3 seri
• ...

Toplam: 5 seri
Seri içeriği, fiyat ve kargo bilgisi alabilir miyim?
```
Boş koli: `Merhaba NCD Collection, toptan ürünleriniz ve seri fiyatlarınız hakkında bilgi alabilir miyim?`

- [ ] Testler: birleşme, kırpma (0→1, 150→99, `'abc'`→1), `koliOku('{bozuk')` → `[]`, `koliOku('[{"id":"yok"}]')` → `[]`, 24 farklı ürün-renkte adres ≤1800 karakter ve kısaltıldığı yazıyor, `&`/`#`/Türkçe harf doğru kodlanıyor, girdiler değiştirilmiyor.
- [ ] `npm test` geçer.

### Görev 2: Sahne
**Files:** Create `src/sahne/*.js`
**Interfaces:** Consumes Görev 1. Produces:
- `export class Sahne { constructor(tuval, {azHareket}); async yukle(ilerleme:(0..1)=>void); basla(); dur(); setIlerleme(bolum:string, p:number); setUrun(id,renk); setKombin(ust,alt); setGorunum('manken'|'raf'); setSeri(n); setKoli(koli); bak('on'|'yan'|'arka'); surukle(dx); istatistik() }`
- `webglVar(): boolean`
- `kumasMalzemesi(hex,{azHareket}) -> MeshPhysicalMaterial` ve `.userData.zaman` uniform'u
- `modelYukle(ad) -> Promise<Group>`; `ortamKur(renderer, scene)`

### Görev 3: Sayfa ve arayüz
**Files:** Create `index.html`, `src/stil/temel.css`, `src/stil/bolumler.css`, `src/arayuz/*.js`, `src/main.js`, `vite.config.js`
**Interfaces:** Consumes `Sahne`, `depo`, sipariş işlevleri, `denemeAc({urunId,renk})`.

### Görev 4: Üstünde dene
**Files:** Create `src/deneme/*.js`, `src/stil/deneme.css`, `tests/yerlestir.test.js`
**Interfaces:** Produces `export async function denemeAc({urunId,renk})`; `yerlestir(noktalar, {tur, en, boy}) -> {x,y,olcek,aci,donus,guven}|null`

Ayrıntılı davranış, her görevin Antigravity yönergesindedir (`docs/gorevler/`).

### Görev 5: Denetim
Sonnet 5.6 alt ajanı kodu okur, bulguları dosya:satır ile yazar. Yönetici her bulguyu doğrular, düzeltir, tarayıcıda 1440, 768 ve 375 px'te dener, kare süresini ölçer.
