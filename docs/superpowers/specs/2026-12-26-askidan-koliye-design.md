# Askıdan Koliye — NCD Collection tasarım belgesi

Onay: kullanıcı soru sorulmamasını istedi; kararlar yöneticiye (Claude) bırakıldı.

## Amaç
Kadın giyim toptancısı NCD Collection için, butik sahibini telefonda WhatsApp siparişine götüren sinematik 3D site. Başarı: ziyaretçi ürünü her açıdan görür, kombin kurar, kolisini doldurur, hazır mesajla WhatsApp'a geçer.

## Yaklaşımlar
1. **Fotoğraf + kaydırma efekti:** ucuz; ama eldeki görseller 280 px, referans videodaki etkiyi vermez.
2. **Önceden render edilmiş kare dizisi:** akıcı; renk ve kombin değişimi için onlarca dizi gerekir.
3. **Gerçek zamanlı 3D, simüle edilmiş kumaş (seçildi):** renk, açı, kombin, raf ve deneme aynı modelden gelir.

## Anlatı
Bordo sahnede giyinik manken → kumaşın içine dalış → açık zeminde 360° stüdyo → kombin ve dolu raf → üstünde dene → 3D koli dolar → WhatsApp / Telegram.

## Bölümler
| id | İçerik | 3D |
|---|---|---|
| vitrin | "ZARAFETİNLE GÖZ ALACAKSIN" dev yazı, renk seçici | Manken yazının önünde, imleci izler |
| kumas | Kumaş yakın plan metni | Kamera kumaşa dalar, sonra arkaya dolanır |
| studyo | 6 ürün, renk, Ön/Yan/Arka, seri sayacı, koliye ekle | Ürün tek başına, sürükleyerek döner |
| kombin | Üst + alt seçimi, "Rafını gör" | Manken giyinir; raf seri sayısı kadar dolar |
| dene | Kamera ya da fotoğrafla deneme | Ayrı pencere, ayrı çizici |
| koli | Sipariş özeti, WhatsApp / Telegram / kopyala | Katlı ürünler kraft koliye düşer |
| iletisim | Adres, harita, telefon, kanal | yok |

## Görsel dil
- Renk: mürekkep `#141112`, logo kırmızısı `#D8232A`, bordo sahne `#3A0713`, kâğıt `#ECEAE7`, kraft `#B98B5E`.
- Yazı: Sofia Sans Extra Condensed (başlık, logodaki dar harfe akraba), Sofia Sans (metin). Yerel dosyadan.
- Kırmızı yalnızca eylem ve logo şeridinde.

## Kurallar
- Fiyat, minimum adet, seri içeriği **uydurulmaz**: "Seri içeriği ve fiyat WhatsApp'ta netleşir."
- 3D modeller temsilidir ve öyle yazılır; her ürün kanaldaki gerçek gönderiye bağlanır.
- Deneme fotoğrafı/kamera görüntüsü cihazdan çıkmaz.
- Üçüncü taraf istek yok, çerez yok, izleme yok. Katı CSP.
- WebGL yoksa ya da `prefers-reduced-motion` varsa site yine kullanılabilir ve sipariş verilebilir.
- Hedef 60 fps; DPR en çok 1,75 ve kendini düşürür; sahne görünmüyorsa çizim durur.

## Kapsam dışı
Ödeme, üyelik, sunucu, stok. Sipariş WhatsApp'ta tamamlanır.
