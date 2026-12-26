# Sahne ve Üstünde Dene Son Denetim Raporu

**Kapsam:** `docs/gorevler/8-insan-sahne.md` (ve referans `docs/superpowers/specs/2026-12-26-toptan-masasi.md`) karşısında `src/sahne/**` (`sahne.js`, `insan.js`, `giysi.js`, `kumas.js`, `raf.js`, `yukle.js`, `koli.js`, `palet.js`) ve `src/deneme/**` (`deneme.js`, `poz.js`, `yerlestir.js`).

**Three.js 0.188 API doğrulaması (`node_modules/three`):**
- Kullanılan `three` sürümü `0.188.0`. `PCFShadowMap`, `AttachedBindMode`, `WebGLRenderer.compileAsync`, `initTexture`, `forceContextLoss`, `GLTFLoader` (`_ORTU_UST` → `_ortu_ust`), `BufferGeometryUtils` (`mergeGeometries`, `mergeVertices`), `RoundedBoxGeometry` ve `onBeforeCompile` parça adları (`<beginnormal_vertex>`, `<begin_vertex>`, `<skinnormal_vertex>`, `<skinning_vertex>`, `<clipping_planes_fragment>`, `<color_fragment>`, `<lights_physical_fragment>`, `<aomap_fragment>`, `USE_COLOR` + `vColor` örnekli ağda) 0.188 kaynak kodunda doğrulandı; kırık API çağrısı yok.
- Not: `src/sahne/sahne.js:616` ve `src/sahne/insan.js:126` içindeki `MeshDepthMaterial({ depthPacking: RGBADepthPacking })` 0.188'de `PCFShadowMap`'in yerel `DepthTexture` kullanımı nedeniyle gereksizdir (`depth.glsl.js:96` `// TODO Deprecate`); donanım derinliği ve `discard` çalışmaya devam ettiği için çalışma anında gölge bozulması üretmez.

---

## Bulgular

### 1. [Yüksek] `src/deneme/deneme.js:7, 110-124, 518-520` — `cizgili` ürününde çizgi deseni hiç uygulanmıyor
- **Tetikleyen durum:** "Üstünde dene" penceresinde `cizgili` (`Çizgili bisiklet yaka body`, `model: 'uzunkol'`, `desen: 'cizgili'`) seçildiğinde veya bu ürünle pencere açıldığında. `deneme.js` `kumasCizgi` işlevini içe aktarmıyor ve ne `yuvaSenkronla` içinde ne de `malzemeRengiUygula` içinde çağırıyor; `uCizgi` uniformu `0` kaldığı için ürün düz tek renk `uzunkol` olarak çiziliyor.
- **Kesin düzeltme:**
  1. `src/deneme/deneme.js:7` satırına `kumasCizgi` ekle: `import { kumasCizgi, kumasMalzemesi, kumasRenk } from '../sahne/kumas.js';`.
  2. `malzemeRengiUygula(kayit, hex, hex2 = null)` içinde her `malz` için `kumasCizgi(malz, hex2)` çağır.
  3. `yuvaSenkronla` içinde (`513-566` ve `489-493` renk güncelleme dalı) `const hex2 = RENKLER[guncelSecim.renk]?.hex2 || (urun.desen === 'cizgili' ? '#F1EFEB' : null);` hesaplayıp `malzemeRengiUygula(kayit, guncelHex, hex2)` (ve ilk kurulumda `kumasCizgi(kumasMalz, hex2)`) uygula.

### 2. [Yüksek] `src/deneme/deneme.js:520` — Kol bükme koşulundaki sabit ürün listesinde `uzunkol` ve `cizgili` yok
- **Tetikleyen durum:** "Üstünde dene" penceresinde `uzunkol` veya `cizgili` (ikisinin de modeli uzun kollu `uzunkol`) giyilip kamera/fotoğraf ile kollar hareket ettirildiğinde. Satır `520`'deki `guncelSecim.id === 'bluz' || guncelSecim.id === 'fermuarli'` sabit listesi bu iki ürünü dışarıda bıraktığı için `kayit.kollar` `null` olur ve kollar hiç bükülmez (`uzunkol.glb` aynı kol ekseniyle üretildiği halde).
- **Kesin düzeltme:** `src/deneme/deneme.js:520`'de ürün kimliği yerine model adına göre kontrol et:
  ```js
  const KOLLU_MODELLER = new Set(['bluz', 'fermuarli', 'uzunkol']);
  // ...
  const kollar = KOLLU_MODELLER.has(urun.model || urun.id) ? kolBukmeEkle(kumasMalz) : null;
  ```

### 3. [Yüksek] `src/deneme/deneme.js:726-758` — Kamera oynatma hatasında akış kapatılmıyor (kamera açık kalıyor)
- **Tetikleyen durum:** Kullanıcı "Kamerayı aç" dediğinde `getUserMedia` başarılı olup `kameraAkisi = yeniAkis; videoEl.srcObject = yeniAkis;` atandıktan sonra `loadedmetadata` `error` olayı verirse veya `videoEl.play()` reddederse (`!kapandi && istekNo === kaynakIstekNo`). Satır `746-753`'teki `catch` bloğu `akisiDurdur(yeniAkis)` çağırmadan `return` eder; kullanıcıya hata gösterilmesine rağmen kamera izleri durdurulmaz ve donanım kamera ışığı açık kalır. Ayrıca satır `755-758`'de `play()` sonrası bayat istek çıkışında `akisiDurdur(yeniAkis)` çağrılır ancak `kameraAkisi` ve `videoEl.srcObject` sıfırlanmaz.
- **Kesin düzeltme:** `catch` bloğunda koşulsuz olarak `akisiDurdur(yeniAkis)` çağır ve `if (kameraAkisi === yeniAkis) { kameraAkisi = null; videoEl.srcObject = null; }` ekle. Satır `755-758`'deki `if (kapandi || istekNo !== kaynakIstekNo)` bloğunda da `if (kameraAkisi === yeniAkis) { kameraAkisi = null; videoEl.srcObject = null; }` uygula.

### 4. [Yüksek] `src/sahne/giysi.js:169-178` — `dt < 1/120` sn karelerde kilitli düğümler güncellenmiyor ve `hedefOnce` eziliyor
- **Tetikleyen durum:** 120 Hz / 144 Hz / 165 Hz / 240 Hz yenileme hızlı ekranlarda (veya `dt < 8.33 ms` olan herhangi bir karede) insan yürürken (`kombin`) ya da döndürülürken (`studyo`). `adimSay === 0` dalı `durum.p`'yi güncellemeden döner ve `hedefOnce`'yi `hedefKonum` ile ezer. Ardından `giysi.js:808` o karede `p - hedefKonum` farkını GPU dokusuna yazar; bu nedenle `serbest < 0.002` kilitli düğümler (omuz, yaka, bel) bile bir önceki karenin konumunda kalır ve her atlanan karede iskelet ile kumaş arasında titreme / ten sızması oluşur. Ayrıca `hedefOnce` ezildiği için bir sonraki alt adımda hareket ara değerlemesi eksik kalır.
- **Kesin düzeltme:** `src/sahne/giysi.js:175-178` bloğunda `hedefOnce`'yi ezme ve kilitli düğümleri anında `hedefKonum`'a eşitle:
  ```js
  if (adimSay === 0) {
    const serbest = sim.serbest;
    for (let i = 0; i < n; i += 1) {
      if (serbest[i] < 0.002) {
        const i3 = i * 3;
        p[i3] = pOnce[i3] = hedefKonum[i3];
        p[i3 + 1] = pOnce[i3 + 1] = hedefKonum[i3 + 1];
        p[i3 + 2] = pOnce[i3 + 2] = hedefKonum[i3 + 2];
      }
    }
    return;
  }
  ```

### 5. [Orta] `src/deneme/deneme.js:684-725` — Kamera açıkken "Kamerayı aç" tekrar tıklandığında eski akış durdurulmadan `getUserMedia` çağrılıyor
- **Tetikleyen durum:** Kamera akışı çalışıyorken kullanıcı yan paneldeki "Kamerayı aç" düğmesine yeniden tıkladığında. Mevcut `kameraAkisi` ancak `getUserMedia` başarılı olduktan sonra (`722-724`) durdurulduğu için tek istemcili kamera sürücülerinde (Windows/Android yaygın) ikinci `getUserMedia` çağrısı `NotReadableError` ile başarısız olur ve yanıltıcı biçimde "Başka bir uygulama kullanıyor olabilir" hatası gösterir.
- **Kesin düzeltme:** `kameraBaslat()` başında mevcut akış çalışıyorsa (`kaynakTuru === 'kamera' && kameraAkisi?.getVideoTracks().some((t) => t.readyState === 'live')`) erken dön; değilse `getUserMedia` öncesinde `akisiDurdur(kameraAkisi); kameraAkisi = null; videoEl.srcObject = null;` yap.

### 6. [Orta] `src/deneme/deneme.js:322-324, 963-1003, 1244-1318` — `pagehide`, `visibilitychange` ve `webglcontextlost` yönetimi eksik
- **Tetikleyen durum:**
  1. "Üstünde dene" penceresi kamera açıkken kullanıcı sayfadan ayrılırsa (`pagehide` / BFCache) `temizleVeKapat()` tetiklenmez; kamera akışı, `poz-isci.js` Web Worker'ı ve WebGL2 bağlamı açık kalır.
  2. Sekme gizlenip dönüldüğünde `visibilitychange` dinlenmediği için döngü ve poz sorgusu açıkça durdurulup sıfırlanmaz.
  3. `glTuval`'de WebGL bağlamı kaybolduğunda `322-324` yalnızca `preventDefault()` yapar; `dongu` kayıp bağlama `cizici.render` çağırmayı sürdürür, kullanıcıya hata gösterilmez ve `webglcontextrestored` ile toparlanma yapılmaz.
- **Kesin düzeltme:**
  1. `window.addEventListener('pagehide', temizleVeKapat)` bağla ve `temizleVeKapat` içinde `removeEventListener` ile kaldır.
  2. `document.addEventListener('visibilitychange', ...)` ile `document.hidden` iken `cancelAnimationFrame(rafId); rafId = 0;` yap, görünür olunca `sonKareZamani = 0` yapıp döngüyü yeniden başlat (`temizleVeKapat` içinde kaldır).
  3. `webglcontextlost` içinde `baglamKayip = true`, `cancelAnimationFrame`, `hataGoster('3D görüntüleme bağlamı kesildi...')`; `webglcontextrestored` içinde `baglamKayip = false`, `hataGoster('')` ve döngüyü yeniden başlat.

### 7. [Orta] `src/sahne/sahne.js:347-352, 464-510` ve `src/sahne/insan.js:368-386` — WebGL kaynak sızıntıları ve bağlam geri dönüşünde `ortamHedefi` temizlenmemesi
- **Tetikleyen durum:**
  1. `sahne.js:349`: `webglcontextrestored` tetiklendiğinde yeni `PMREM` hedefi (`ortamKur`) üretilirken eski `this.ortamHedefi` `dispose()` edilmeden üzerine yazılır.
  2. `sahne.js`: `Sahne` (ve `RafSahnesi`, `KoliSahnesi`, `PaletSahnesi`) sınıflarında `dispose()` yoktur. `yukle()` aşamasında `insan.glb` 404/ağ hatasıyla reddederse (`main.js:345` `sahnesizModaGec()` çağırır, `sahne` `null` kalır), kurucuda oluşturulan `WebGLRenderer` bağlamı, `ortamHedefi`, `ResizeObserver`, 5 `CanvasTexture` ve `document`/`window` dinleyicileri sayfa boyunca sızar.
  3. `insan.js:368-386`: `Insan.dispose()` içinde `this.skeleton?.dispose()` (`boneTexture` RGBA32F GPU dokusu) ve `this.mixer.uncacheRoot(this._sahneKok)` çağrılmaz.
- **Kesin düzeltme:**
  1. `src/sahne/sahne.js:349` öncesi `this.ortamHedefi?.dispose();` ekle.
  2. `Sahne` sınıfına tüm olay dinleyicilerini (`_boyutGozlemci`, `tuval`, `document`, `window`) söküp `renderer`, `ortamHedefi`, `golgeDokusu`, `golgeMat`, `temasGolgesi.geometry`, `insan`, `modeller` (giysi + malzemeler), `raf`, `koliSahnesi`, `paletSahnesi` kaynaklarını serbest bırakan `dispose()` yöntemi ekle; `yukle()` başarısız olduğunda `catch` içinde `this.dispose()` çağırıp hatayı yeniden fırlat.
  3. `src/sahne/insan.js:369` ardından `this.mixer.uncacheRoot(this._sahneKok); if (this.skeleton) this.skeleton.dispose();` ekle.

### 8. [Orta] `src/deneme/poz.js:277-296` — İşçi yolunda (`iscideBaslat`) kamera→fotoğraf geçişinde `mesgul` yarış durumu
- **Tetikleyen durum:** Kamera akışı poz sorgularken (`mesgul === true`) kullanıcı fotoğraf seçerse (`foto: true`), `iscideBaslat` içindeki `bul()` işlevi `anaIplikteBaslat`'tan (`179-187`) farklı olarak mevcut kamera isteğini beklemeden eşzamanlı ilerler. Önceki kamera isteği işçiden dönünce `finally { mesgul = false; }` fotoğraf isteği hâlâ sürerken `mesgul`'ü erken sıfırlar; kullanıcı bu aralıkta kameraya döner veya yeni fotoğraf seçerse işçiye paralel istek yığılır.
- **Kesin düzeltme:** `iscideBaslat` içine `let aktifIs = Promise.resolve(null);` ekleyip `foto === true && mesgul` durumunda `await aktifIs.catch(() => {})` ile önceki kareyi bekle (aynı `anaIplikteBaslat` mantığıyla).

### 9. [Düşük] `src/sahne/insan.js:254-258` — `azHareket` modunda `setHareket('yuru')` donuk `idle` pozuna yürüyüş yön ofseti uyguluyor
- **Tetikleyen durum:** `prefers-reduced-motion: reduce` açıkken `kombin` (`manken`) bölümüne geçildiğinde. `azHareket` nedeniyle `mixer` yalnızca `idle` klibinin 0. karesinde sabit durduğu halde `setHareket('yuru')` `this.yonOfset`'i `_yuruYonOfset` değerine çevirir (`sahne.js:1463` `konuKoku.rotation.y`'yi değiştirir); böylece insan `idle` pozundayken `stroll` klibinin yön telafisiyle yanlış açıya döner.
- **Kesin düzeltme:** `src/sahne/insan.js:254-258` satırlarında `if (this.azHareket) return;` yaparak `_hedefYonOfset` ve `yonOfset` değerlerini `_idleYonOfset`'te bırak.

### 10. [Düşük] `src/sahne/sahne.js:299-306` — `toptan` bölümünde çoklu palet / yüksek istifte gölge haritası kesiliyor
- **Tetikleyen durum:** "Toptan masası"nda 72 seriyi aşan (2–3 palet, genişlik `±1.275 m` ile `±1.95 m`) veya 8 katlı (`y = 2.14 m`) koli istifinde. `anaIsik.shadow.camera` sabit `left = -1.15, right = 1.15, top = 2.0` sınırında olduğundan, `castShadow/receiveShadow = true` olan yan palet ve üst kutularda gölge keskin bir çizgiyle kesilir.
- **Kesin düzeltme:** `_hedefleriHesapla()` içinde `bolum === 'toptan'` iken `anaIsik.shadow.camera` `left/right/top` değerlerini palet genişlik ve yüksekliğine (`±Math.max(1.15, paletEn * 0.55)`, `Math.max(2.0, paletY + 0.3)`) göre güncelleyip `updateProjectionMatrix()` çağır; diğer bölümlerde `[-1.15, 1.15]` / `2.0` varsayılanlarına dön.

### 11. [Düşük] `src/deneme/deneme.js:973` ve `src/deneme/yerlestir.js:35-182, 211-234, 250-269` — Deneme döngüsünde kare başına nesne yaratma
- **Tetikleyen durum:** "Üstünde dene" penceresi açıkken her `requestAnimationFrame` karesinde. `deneme.js:973` her karede `['ust', 'alt']` dizisi, `yerlestir()` / `yumusat()` / `kolAcilari()` ise aktif giysi başına ~20–25 geçici nesne üretir (üst+alt birlikteyken ~50 nesne/kare).
- **Kesin düzeltme:** `const TURLER = ['ust', 'alt'];` sabitini `dongu` dışına al; `yerlestir.js` içinde modül içi yeniden kullanılan ara nokta tamponları ve isteğe bağlı çıkış nesnesi parametresi (`hedef`) kullanarak `deneme.js` döngüsündeki kare başına nesne üretimini kaldır.

---

## Belgede (`docs/gorevler/8-insan-sahne.md`) İstenip Yapılmamış veya Farklı Uygulanan Maddeler

1. **Kaynak temizliği (`Sahne` ve `Insan`):** Belge sonunda "Kaynak temizliği, 60 fps ve mevcut DPR mantığı korunur" isteniyor; `Sahne`, `RafSahnesi`, `KoliSahnesi`, `PaletSahnesi` sınıflarında `dispose()` yok, `Sahne`'nin olay dinleyicileri sökülemiyor ve `Insan.dispose()` `skeleton.dispose()` / `mixer.uncacheRoot(...)` çağırmıyor (Bulgu 7).
2. **`deneme.js` yeni ürün desteği (`uzunkol`, `cizgili`, `ispanyol`):** `ispanyol` alt giysi olarak çalışsa da, `cizgili` için çizgi deseni (`kumasCizgi`) ve `uzunkol`/`cizgili` için kol bükme (`kolBukmeEkle`) eklenmemiş (Bulgu 1 ve 2).
3. **`giysi.js` hız sönümü sabiti:** Belge bölüm B'de `exp(−2.2h)` istenmiş; `src/sahne/giysi.js:19`'da `Math.exp(-2.6 * ALT_ADIM)` kullanılmış.
4. **`insan.js` alt örtü eşiği:** Belge bölüm A'da `vOrtu = max(dot(..),dot(..))` ve `vOrtu > .5` discard istenmiş; `src/sahne/insan.js:74`'te `vOrtuUst > 0.5 || vOrtuAlt > 0.04` olarak ayrılmış.
5. **`sahne.js` toptan kamera ofseti değerleri:** Belge bölüm D'de masaüstü `kaydirX .22`, mobil `kaydirY .3` yazılmış; `src/sahne/sahne.js:1035-1036`'da masaüstünde `kaydirX = -0.28, kaydirY = -0.04`, mobilde `kaydirY = 0.24` uygulanmış (`toptan.css`'teki `%56 / %44` yerleşimi ve `setViewOffset` işaret kuralına uyarlanmış).

---

## Sonuç

- **Bulgu 1:** düzeltildi — `src/deneme/deneme.js` içine `kumasCizgi` eklendi; `malzemeRengiUygula` ve `yuvaSenkronla` renk/desen bilgisinden `hex2` hesaplayıp çizgi desenini uygular.
- **Bulgu 2:** düzeltildi — `src/deneme/deneme.js` kol bükme kontrolü `KOLLU_MODELLER` (`bluz`, `fermuarli`, `uzunkol`) üzerinden model adına göre yapılıyor.
- **Bulgu 3:** düzeltildi — `kameraBaslat` oynatma `catch` ve bayat istek çıkışlarında `akisiDurdur(yeniAkis)` ile `kameraAkisi`/`videoEl.srcObject` temizleniyor.
- **Bulgu 4:** düzeltildi — `src/sahne/giysi.js` `adimSay === 0` dalında artan süre `durum.birikim` içinde biriktirilirken `hedefOnce` korunuyor ve `serbest < 0.002` kilitli düğümler anında güncel `hedefKonum`'a yazılıp her karede GPU dokusu güncelleniyor (`tests/giysi.test.js` testi eklendi).
- **Bulgu 5:** düzeltildi — `kameraBaslat` canlı akışta erken döner, değilse `getUserMedia` öncesinde eski akışı durdurup sıfırlar.
- **Bulgu 6:** düzeltildi — `src/deneme/deneme.js` içine `pagehide`, `visibilitychange`, `webglcontextlost` ve `webglcontextrestored` dinleyicileri eklendi, `temizleVeKapat` içinde kaldırılıyor.
- **Bulgu 7:** düzeltildi — `sahne.js` bağlam geri dönüşünde eski `ortamHedefi` temizleniyor, `Sahne`/`RafSahnesi`/`KoliSahnesi`/`PaletSahnesi` sınıflarına `dispose()` eklendi, `yukle()` hatasında `this.dispose()` çağrılıyor, kullanılmayan `kordonMat` hemen serbest bırakılıyor ve `Insan.dispose()` içine `mixer.uncacheRoot` + `skeleton.dispose()` eklendi.
- **Bulgu 8:** düzeltildi — `src/deneme/poz.js` `iscideBaslat` içine `aktifIs` sıraya alma eklendi.
- **Bulgu 9:** düzeltildi — `src/sahne/insan.js` `azHareket` açıkken `setHareket` yön ofsetini `_idleYonOfset`'te bırakır.
- **Bulgu 10:** düzeltildi — `src/sahne/sahne.js` `_golgeKamerasiAyarla` ile `toptan` bölümünde palet genişlik/yüksekliğine göre gölge kamerası güncelleniyor, diğer bölümlerde varsayılana dönülüyor.
- **Bulgu 11:** düzeltildi — `TURLER` sabiti döngü dışına alındı; `yerlestir.js` modül içi tamponlar ve isteğe bağlı `hedef` çıktısıyla, `deneme.js` ise ön-ayrılmış tamponlarla kare başına nesne üretimini kaldırdı.
- **Belge eksik/farklı maddeler:** Madde 1 ve 2 yukarıdaki bulgularla düzeltildi; Madde 3 (`giysi.js` `SONUM`) belgeyle uyumlu `Math.exp(-2.2 * ALT_ADIM)` yapıldı; Madde 4 (`insan.js` `vOrtuAlt > 0.04`) ve Madde 5 (`sahne.js` toptan kamera ofsetleri) yanlış bulgu (mevcut görsel ten sızması önlemi ve `toptan.css` `%56 / %44` `setViewOffset` yerleşimini koruduğu için dokunulmadı).
