Plan dosyasını oku: docs/superpowers/plans/2026-12-26-askidan-koliye.md (Global Constraints, 3D varlık sözleşmesi, Görev 1 ve 4 arayüzleri). Yalnızca Görev 4'ü yap: src/deneme/deneme.js, src/deneme/poz.js, src/deneme/yerlestir.js, src/stil/deneme.css (deneme.js içe aktarır), tests/yerlestir.test.js. `modelYukle`, `kumasMalzemesi`, `kumasRenk` src/sahne/yukle.js ve kumas.js'ten gelir (başkası aynı anda yazıyor).

AMAÇ: Kullanıcı kamerayla ya da fotoğrafla ürünü üstünde görür. 3D giysi, bedene omuz/kalça noktalarından oturur ve gövdeyle birlikte döner.

yerlestir.js (saf, DOM'suz, test edilir): `yerlestir(noktalar, {tur, en, boy})`. noktalar: MediaPipe 33 nokta [{x,y,z,visibility}] (0–1). Omuz 11/12, kalça 23/24, ayak bileği 27/28. Görünürlük eşiği .5; gerekli noktalar yoksa null.
  - Manken referansı (metre): omuz merkezi y 1.40, omuz arası .30; kalça merkezi y .88, kalça arası .18; bilek y .09.
  - ust: ölçek = max(omuz arası px/.30, gövde boyu px/.52) mantığıyla, yan dönünce omuz daralsa da ölçek gövde boyundan gelsin. alt: ölçek kalça–bilek boyundan (bilek yoksa gövde boyundan), konum kalçadan.
  - aci: omuz (ya da kalça) çizgisinin eğimi (kişi kameraya dönükken 0; nokta 11 kişinin sol omzu, görüntüde sağda). donus: gövdenin y ekseni dönüşü, omuz z farkından, ±60° kırpılı.
  - Çıktı {x,y,olcek,aci,donus,guven}: x,y referans noktasının piksel konumu, olcek piksel/metre.
  - Ayrıca `yumusat(onceki, yeni, dt)`: zaman tabanlı üstel yumuşatma, büyük sıçramada hızlı.
  - Testler: düz duruş, 15° eğik, yan dönük, eksik nokta → null, bilek yok, en/boy farklı oranlar, NaN girmez.

poz.js: MediaPipe Pose yerel dosyalardan: `${BASE_URL}poz/`. pose.js klasik script olarak eklenir (window.Pose), bir kez. `new Pose({locateFile:f=>taban+f})`, setOptions({modelComplexity:0 (kamera) / 1 (fotoğraf), smoothLandmarks:true, minDetectionConfidence:.5, minTrackingConfidence:.5}). `pozBaslat() -> { bul(kaynak, {foto}) : Promise<noktalar|null>, kapat() }`. Üst üste istek gönderme (meşgulken atla). 20 sn'de yüklenmezse anlaşılır hata.

deneme.js: `<dialog>` tam ekran. Odak hapsi dialog ile, Escape kapatır, kapanınca odak geri döner.
  - Açılış ekranı: "Kamerayı aç", "Fotoğraf seç" (input file accept image/*), not "Görüntü bu cihazda işlenir, hiçbir yere gönderilmez."
  - Görüntü alanı: 2D/video altta, üstte saydam three.js tuvali (ayrı WebGLRenderer, DPR ≤1.5, OrthographicCamera piksel birimli). Kamera ön yüz ve aynalı; giysi de aynalı uyumlu. Fotoğraf aynalanmaz.
  - Fotoğraf: createImageBitmap ile EXIF yönü düzgün, uzun kenar en çok 1600 px. 20 MB üstü ya da görüntü olmayan dosyada mesaj.
  - Bir ürün seçici şerit (6 ürün; üst ve alt aynı anda giyilebilir: her türden bir seçim, tekrar basınca çıkarılır), renkler, seri değil.
  - Poz bulunamazsa giysi ortada varsayılan boyda durur ve "Omuzlarınız ve kalçanız görünsün" yazar. Her zaman elle düzeltme: sürükle taşı, iki parmak/tekerlek büyüt, ayrıca klavye ve düğmeler (Büyüt, Küçült, Sıfırla). Elle ayar otomatik konuma ek fark olarak uygulanır.
  - Kollar: boyun ve ellerin kumaş altında kalması için gizleme yapmaya çalışma; giysi üstte çizilir. Giysi ağının arka iç yüzü (boyun boşluğu) kişinin boynunu kapatmasın: iç yüzü yalnızca yüz yukarıda kalan bölgede atma, basitçe `side: FrontSide` klon malzeme kullan.
  - Işık: yumuşak ana ışık + ortam ışığı; kişinin görüntüsüyle uyumlu nötr.
  - "Fotoğrafı kaydet" düğmesi: görüntü + giysi birleştirilip PNG indirilir (cihazda). "Koliye ekle": giyili ürünleri birer seri ekler (depo + koliEkle).
  - Kapatınca: kamera track.stop(), rAF iptal, renderer.dispose, objectURL geri alınır, poz kapatılır. Yarışa dikkat: izin beklerken pencere kapanırsa gelen akış da hemen durdurulur.
  - Hatalar: NotAllowedError "Kamera izni verilmedi. Tarayıcı ayarından izin verin ya da fotoğraf seçin.", NotFoundError "Kamera bulunamadı…", güvenli olmayan bağlam (navigator.mediaDevices yok) "Kamera yalnızca https adresinde açılır. Fotoğraf seçebilirsiniz."
  - Ana sahneyi duraklatmak için açılışta `document.dispatchEvent(new CustomEvent('deneme:acildi'))`, kapanışta `deneme:kapandi`.
  - Görünüm: mürekkep zemin, keskin köşeler, Sofia Sans, kırmızı yalnızca ana eylem. 320 px'te taşma yok, mobilde alt kontrol paneli.
