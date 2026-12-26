Plan dosyasını oku: docs/superpowers/plans/2026-12-26-askidan-koliye.md. Yalnızca "Görev 1"i yap. Yalnızca şu dosyaları oluştur: src/ayar.js, src/urunler.js, src/depo.js, src/siparis.js, tests/siparis.test.js, tests/depo.test.js.
Ek kurallar:
- urunler.js: `aciklama` alanı 1 kısa cümle, yalnızca adından ve fotoğraftan bilinen şeyler (kesim, yaka, büzgü, kordon, fermuar). Kumaş yüzdesi, beden, fiyat YAZMA. `urunBul(id)` ve `renkBul(id)` de dışa aktar. `kisa` en fazla 2 sözcük (Büzgülü bluz, Balıkçı body, Fermuarlı üst, Palazzo, Yürüyüş, Balon).
- depo.js: `koli` localStorage `ncd-koli` anahtarında saklanır; localStorage hata verirse (gizli mod, Node) sessizce bellekte sürer. `yaz` sığ birleştirir, `dinle(fn)` her yazımda `fn(yeni, eski)` çağırır. Dinleyicilerden biri hata verirse diğerleri yine çalışır (console.error).
- whatsappAdresi: `https://wa.me/905444877334?text=` + encodeURIComponent. Toplam uzunluk 1800'ü aşarsa sondaki satırlar çıkarılır ve yerine `… ve N kalem daha (liste sitede)` satırı gelir; Toplam satırı gerçek toplamı korur.
- Testler node:test ve node:assert/strict ile, plandaki tüm durumlar dahil.
