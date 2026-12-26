Plan dosyasını oku: docs/superpowers/plans/2026-12-26-askidan-koliye.md (Global Constraints, 3D varlık sözleşmesi, Görev 1 arayüzü, Görev 2). Yalnızca Görev 2'yi yap: src/sahne/yukle.js, kumas.js, koli.js, raf.js, sahne.js. Başka dosyaya dokunma. three 0.188 sürümünün node_modules içindeki kaynağına bakarak API'yi doğrula. Görev 1 dosyalarını başka bir yazılımcı aynı anda yazıyor; plandaki arayüze güven.

GÖRSEL HEDEF: pahalı moda çekimi. Bordo karanlık stüdyoda yumuşak ana ışık, belirgin kenar ışığı, derin ama okunur kıvrımlar. Oyuncak/plastik görünüm başarısızlıktır.

yukle.js
- GLTFLoader, önbellekli `modelYukle(ad)`; `import.meta.env.BASE_URL` ile yol. Geometride `color` özniteliğini `aBilgi` adına taşı (setAttribute + deleteAttribute).

kumas.js
- `kumasMalzemesi(hex)`: MeshPhysicalMaterial, side DoubleSide, roughness .82, sheen .55, sheenRoughness .5, sheenColor rengin %35 açığı. onBeforeCompile ile:
  * vertex: `attribute vec4 aBilgi; varying float vGolge; uniform float zaman, ruzgar;` begin_vertex sonrası `float s = aBilgi.g*aBilgi.g; transformed += s*ruzgar*vec3(sin(zaman*1.3+position.y*5.+position.x*3.)*.010, 0., cos(zaman*1.1+position.y*4.+position.x*6.)*.012);`
  * fragment: `vGolge` hem diffuse rengi (`mix(.38,1.,vGolge)`) hem dolaylı ışığı (`vGolge`) kıssın.
- Örgü dokusu: bir kez üretilen 256x256 prosedürel örgü (küçük V ilmekleri) NORMAL haritası (CanvasTexture ya da DataTexture, NoColorSpace, RepeatWrapping, anisotropy 8, mipmap). uv metre olduğu için repeat yaklaşık 70 (bir karo ≈ 1,4 cm). normalScale ≈ .35. Yakın planda örgü görünmeli, uzakta parazit yapmamalı.
- `kumasRenk(malzeme, hex)`: hedef rengi yazar; geçiş sahne döngüsünde yumuşak ilerler (`userData.hedef`). Nesne yaratmadan.

koli.js
- `KoliSahnesi` (Group): kraft karton kutu, genişlik .9, derinlik .62, yükseklik .5; 1,2 cm kalın duvarlar; dört kapak menteşeden döner (`setKapak(0 açık..1 kapalı)`), açıkken yaklaşık 115° dışa yatık. Karton dokusu canvas'tan (ince lif gürültüsü, hafif oluk). Ön yüzde canvas ile çizilmiş NCD logosu (public/logo.svg içindeki path'leri `Path2D` ile koyu mürekkep renginde bas, altında kırmızı şerit ve "COLLECTION").
- Katlı ürün: yuvarlatılmış köşeli, hafif şişkin, kenarında kat çizgileri görünen geometri (RoundedBoxGeometry üstüne köşe kaydırma ile yumuşat), .38 x .055 x .27. InstancedMesh, en çok 60 örnek, renk örnek başına. `setKoli(koli)`: her 1 seri = 1 katlı paket (60'ta durur), iki sütun halinde dizilir, dolunca kutu üstünden biraz taşabilir. Yeni paketler yukarıdan sırayla düşer (yerçekimi + tek küçük sekme, 60 ms arayla), çıkarılanlar yukarı çekilip kaybolur. `guncelle(dt) -> bool` hareket varsa true.

raf.js
- `RafSahnesi` (Group): zarif siyah metal ray (y 1.62, uzunluk 2.6, iki ayak, yuvarlak kesit) ve askılar. `kur(modeller)`; `setKombin(ust,alt)`, `setSeri(n)`. Ray üstünde üst ve alt modellerin `aski-*` ağları InstancedMesh ile; her seri 4 askıdan oluşan bir renk grubu (temsili), sıra: seri 1 üst, seri 1 alt, seri 2 üst... Renkler ürünün `renkler` listesinden döner, ilk grup seçili renk. n 1–8 arası kırpılır, askı aralığı sığacak şekilde sıkışır (en az .035). Askılar 90° dönük (yandan görünür), her örnekte ±6° küçük sapma (sabit tohum). Altlar için bel, askı seviyesine yükseltilir. Metal askı kancası ince torus yayı + omuz çubuğu InstancedMesh. Görünürken askılar soldan kayarak girer.
- InstancedMesh'te kumaş malzemesi instanceColor ile çalışmalı (malzeme rengi beyaz).

sahne.js
- WebGLRenderer { canvas, alpha:true, antialias:true, powerPreference:'high-performance' }, ACESFilmic, sRGB, exposure ≈1.05. setClearColor(0,0). DPR `min(devicePixelRatio,1.75)`; son 45 karenin ortalaması 19 ms'yi geçerse DPR'yi .2 düşür (en az .8), 12 saniye boyunca 14 ms altındaysa bir adım geri yükselt; salınım (yo-yo) olmasın.
- `ortamKur`: PMREMGenerator ile kendi küçük stüdyo sahnesinden (siyah oda, 3 büyük yumuşak ışık paneli) ortam haritası. environmentIntensity düşük (.45). Işık: ana DirectionalLight (sol ön üst, sıcak beyaz, 2.6, gölge haritası 1024, yalnızca giysi+manken, yumuşak), kenar ışığı 2 adet (arka sağ kırmızımsı #ff5a5f 2.2, arka sol soğuk beyaz 1.4). `tema` 0 (bordo) → 1 (kâğıt) arasında ışık şiddet ve renkleri karışır; kâğıtta kırmızı kenar ışığı söner, dolgu artar.
- Zeminde yumuşak temas gölgesi: radyal degrade dokulu düzlem.
- Manken malzemesi: mat siyahımsı porselen (#1b1819, roughness .42, clearcoat .35). Mankeni gizlerken scale değil, `onBeforeCompile` ile gürültülü erime (discard, y ekseninde yukarıdan aşağı) kullan; tamamen görünmezken visible=false.
- Giysiler: 6 modelin hepsi yüklenir; sahnede `ust` ve `alt` yuvası. Ürün değişince eskisi 0.35 sn'de yukarı kalkıp erir, yenisi aşağıdan gelir. Hızlı art arda değişimde bozulma yok: her zaman son istek kazanır, artık ağ kalmaz. `fermuar` metalik gümüş, `kordon*` ürün renginin açığı.
- Yönetmen: `setIlerleme(bolum,p)` yalnızca hedefleri yazar; döngü her karede kritik sönümlü yaklaşım (`damp`, lambda ≈5) uygular. Kamera fov 28. Konu kaydırması `camera.setViewOffset` ile (tek satırda kaydırma x,y oranı); mobilde (en<800) konu yukarı kaydırılır.
  * vitrin: manken + bluz + palazzo (depo.ust/alt), kamera (0,1.18,4.7)→(0,1.12,4.2), hedef (0,1.08,0). Konu ortada. İmleç ±12° gövde dönüşü ve kamerada küçük paralaks. Mobilde kamera daha uzak.
  * kumas: p 0–.45 kamera bluzun yan büzgüsüne dalar: konum (.34,1.04,.62) hedef (.09,1.03,.08); .45–.62 yavaş kayma; .62–1 geri çekilirken manken 180° döner ve bel üstünden (0,1.25,2.6) sırt görünür.
  * studyo: tema→1, manken erir, yalnızca `setUrun` ile seçilen ürün kalır ve kendi merkezine göre kadraja sığar (sınır kutusu yüksekliğine göre mesafe). Konu masaüstünde sola %17, mobilde yukarı %16. Boştayken çok yavaş döner; `surukle(dx)` atalet ile döndürür, `bak()` en kısa yoldan açıya gider.
  * kombin: manken geri belirir, seçili üst+alt giyili, konu sola %18; `raf` görünümünde manken sola/arkaya çekilip erir, raf öne gelir ve kamera hafif çapraz (1.3,1.3,3.6) bakar.
  * dene: hiçbir şey çizilmez (döngü durur).
  * koli: yalnızca koli sahnesi, kamera (.75,1.15,2.5) hedef (0,.32,0), konu sola %18; p>.85 iken kapaklar %35 kapanır.
  * iletisim: çizim durur.
- Giysi, manken ve koli yalnızca gerektiğinde visible. Tüm malzemeler `yukle` sonunda `renderer.compileAsync` ile derlenir (ilk kaydırmada takılma olmasın); dokular `initTexture` ile yüklenir.
- Döngü: `basla/dur`, sekme gizliyken durur, dt en çok .05. azHareket: rüzgâr 0, damp anında, boşta dönme yok.
- `webglcontextlost` → preventDefault, dur ve `sahne:kayip` CustomEvent; `restored` → yeniden başla.
- Yeniden boyutlandırma ResizeObserver ile, kare içinde ölçüm yok.
- `istatistik()` → { fps, dpr, cizim: renderer.info.render.calls, ucgen }.
