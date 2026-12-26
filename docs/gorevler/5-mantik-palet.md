docs/superpowers/specs/2026-12-26-toptan-masasi.md belgesini oku. YALNIZCA şu dosyalar senin: src/toptan.js (yeni), src/siparis.js, src/sahne/palet.js (yeni), tests/toptan.test.js (yeni), tests/siparis.test.js, tests/depo.test.js. Başka dosyaya dokunma (başkaları aynı anda çalışıyor). Üslup: vanilla ES modules, Türkçe adlar, 2 boşluk. src/urunler.js okunur, değiştirilmez.

1) src/toptan.js: belgedeki imzalar. Bilinmeyen/bozuk kalemler sessizce atlanır, seri 1..99 arasına kırpılır, hiçbir işlev girdisini değiştirmez.
 dukkanDoldur: aski 12..1000 arasına kırpılır (geçersizse 60). tip'e göre ağırlık: gunluk = body+ust %50, alt+tayt %40, takim %10; spor = esofman+tayt %50, ust %30, takim %20; buyuk = battal %100; karisik = tüm kategoriler dengeli. Seçim tohumla belirlenimli (mulberry32). Aynı ürün+renk ancak tüm uygun ürünler bir kez kullanıldıktan sonra tekrar eder; bir üründen en çok 3 renk önce. En temel renkler (siyah, lacivert, kahve, bordo, beyaz) biraz daha olası. Parça toplamı aski'yi AŞMAZ ve mümkün olan en yakın değere gelir (kalan en küçük uygun seriden azsa durur). Sonsuz döngü imkânsız olsun.

2) src/siparis.js: mesaj biçimi değişir. Kalemler ürün bazında gruplanır:
```
Merhaba NCD Collection, siteden sipariş fişi hazırladım:

*330* Sıfır kol balıkçı yaka body (2S 2M 2L 2XL)
- Siyah: 2 seri
- Bordo: 1 seri

Toplam: 3 seri, 24 parça
Fiyat, stok ve kargo bilgisi alabilir miyim?
```
Boş koli mesajı aynı kalır. Mevcut dışa aktarımların adı ve imzası aynı kalır. Adres 1800 karakteri aşarsa sondaki ÜRÜNLER bütün olarak düşer ve "… ve N ürün daha (tam liste sitede kopyalanabilir)" satırı eklenir; toplam satırı tüm koliyi gösterir. koliOku kayıt sınırı: en çok 400 kalem.

3) Testler: yeni kataloğa ve biçime göre güncelle; toptan.test.js her işlev için: dağılım toplamı, parça hesabı, bozuk girdi, dukkanDoldur (aşmama, belirlenimlilik, farklı tohum farklı sonuç, tip kuralı, aski uçları), KATALOG tutarlılığı (54 benzersiz kod, her renk RENKLER içinde, her seri > 0).

4) src/sahne/palet.js (three 0.188; src/sahne/koli.js içindeki karton dokusu ve logo çizimine bak, gerekli küçük işlevleri orada `export` YAPMA, kendi dosyanda yaz): toptan depo sahnesi.
 - Ahşap euro palet (1.2 x 0.8 m, üst tahtalar, takozlar, hafif renk farkı; InstancedMesh). Üst yüzeyi y=0.14.
 - Kutular: 0.38 x 0.25 x 0.255 m, köşeleri hafif yuvarlak kraft koli, bant şeridi, ön yüzde küçük NCD logosu ve kırmızı şerit. InstancedMesh, en çok 240 kutu, tek malzeme. Her kutunun ön yüzünde ürün renginde kare etiket: ikinci InstancedMesh (instanceColor = RENKLER[renk].hex).
 - setKoli(koli): 1 kutu = 1 seri. Dizilim 3 x 3 = 9 kutu/kat, en çok 8 kat bir palette; sonrası yandaki ikinci, üçüncü palete geçer (palet aralığı 1.35 m, en çok 3 palet). Palet sayısı değişince palet de yumuşakça belirir. Katlar arasında dizilim 180 derece döner, küçük (en çok 1.2 cm, 1.5 derece) düzensizlik.
 - Yeni kutu yukarıdan (1.1 m) düşer: yerçekimi 9.8, sönümlü küçük sekme, aralarında 45 ms gecikme (aynı anda çok eklenirse toplam süre 1.6 sn'yi geçmesin). Çıkan kutu yana kayıp küçülerek kaybolur. Aradan silinince kalanlar yeni yerlerine yumuşak iner. Aynı renk/ürün kutuları kimliğini korur.
 - Arkada sade depo: zemin yok (sayfa zemini görünür), yalnızca 2 sıra yüksek metal raf silüeti (ince dikmeler, traversler, üzerinde açık renk birkaç koli; tek InstancedMesh, açık gri #C9C4BC, gölge almaz). Çok yer kaplamasın.
 - guncelle(dt) içinde nesne yaratma. `boyut.y` en yüksek kutunun üst kenarı (yumuşak). castShadow/receiveShadow açık (raf hariç). `azHareket` seçeneği: `constructor({ azHareket })`, true ise animasyonsuz yerleşir.
 - `dokular` dizisinde CanvasTexture'lar.
