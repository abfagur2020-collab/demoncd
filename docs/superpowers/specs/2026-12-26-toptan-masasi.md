# Toptan Masası — ikinci sürüm tasarımı

Kullanıcı onayı: gerçek ürün görselleri + Microsoft Rocketbox insan modeli (yaklaşım 1).

## Neden
İlk sürümde manken plastik, kumaş hareketi yapaydı; tek tük ürün vardı; toptan alıcıya özel bir şey yoktu.

## Sıra
vitrin → kumas → studyo → **duvar** → **toptan** → kombin → dene → koli → iletisim

| Bölüm | Ne yapar |
|---|---|
| vitrin, kumas, studyo, kombin | İnsan modeli kıyafeti giyer, nefes alır, yürür; kumaş gerçek zamanlı parçacık benzetimiyle geriden gelir |
| duvar | 54 ürün: gerçek görsel, kod, renkler, seri dağılımı; arama, kategori süzgeci, büyüteçli büyük görünüm |
| toptan | Renk × seri tablosu, canlı parça ve beden toplamı, 3D depoda palete dizilen koliler, "Dükkânımı doldur" |
| koli | Kodlu sipariş fişi; WhatsApp'a gider |

## Kurallar
- Seri dağılımı ürün görselinden okunur ("SS MM LL" = 2S 2M 2L). Kanal metni bunu doğrular: 301-1 için "SS MM LL XLXL 8 adet", 077 için "6 ADET SS MM L XL".
- Fiyat, stok, asgari sipariş yazılmaz; WhatsApp'ta netleşir.
- Palette 1 kutu = 1 seri. Bu bir gösterimdir, gerçek koli ölçüsü değildir; sayfada yazılır.
- Üçüncü taraf istek yok. Görseller `public/urun/` içinden gelir.
- 60 fps; duvar bölümünde 3D çizim durur.

## Arayüz sözleşmesi
`src/toptan.js` (saf işlevler):
- `seriParca(urun)` → bir serideki parça sayısı
- `seriYazi(urun)` → "2S · 2M · 2L"
- `koliOzeti(koli)` → `{ seri, parca, kalem, urun, bedenler: [['S', 4], ...] }` (beden sırası XS S M L XL 2XL 3XL 4XL 5XL 6XL)
- `DUKKAN_TIPLERI` → `[{ id, ad }]`: `gunluk`, `spor`, `buyuk`, `karisik`
- `dukkanDoldur({ aski, tip, tohum })` → `{ koli: [{id, renk, seri}], parca }`

`src/sahne/palet.js`: `class PaletSahnesi extends Group` → `setKoli(koli)`, `guncelle(dt)`, `dokular` (dizi), `boyut` → `{ y }`

Sahne: `sahne.setIlerleme('toptan', p)`; diğer sahne işleri `sahne.js` içinde.
