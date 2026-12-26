# Son Kontrol Denetim Raporu

Kapsam: `docs/denetim/arayuz.md` (15 bulgu + belge eksikleri) ve `docs/denetim/sahne.md` (11 bulgu + belge maddeleri) raporlarında `düzeltildi` olarak işaretlenen tüm maddelerin güncel kodda doğrulanması ve bu düzeltmelerin doğurduğu yeni/kalan hataların taranması.

## Doğrulama Özeti

- **`docs/denetim/arayuz.md` (Bulgular 1–15 ve eksik maddeler):** Tamamı güncel kodda doğrulandı; yeni bir hata (odak kaybı, dinleyici sızıntısı, 320px yatay taşma, çalışma hatası) saptanmadı.
- **`docs/denetim/sahne.md` (Bulgular 1–11 ve belge maddeleri):** Bulgular 1–6, 9–11 ve `giysi.js` `SONUM` (`Math.exp(-2.2 * ALT_ADIM)`) / `birikim` alt adım birikimi temiz doğrulandı. Bulgu 7 (`Sahne.dispose()`) ve Bulgu 8 (`poz.js` işçi/ana iplik kuyruğu) düzeltmelerinde aşağıda listelenen 2 kesin ve tetiklenebilir sorun bulundu.

---

## Bulgular

### 1. [Orta] `src/sahne/sahne.js:903-966, 1221-1289, 1318-1334, 1456-1461, 1582-1646` — `Sahne.dispose()` sonrası yöntem çağrıları yok edilmiş GPU kaynaklarını kullanıp çizim döngüsünü yeniden başlatabiliyor
- **Tetikleyici:** `Sahne.dispose()` çağrıldıktan sonra (ör. sahne yaşam döngüsü kapatıldığında veya `depo` / kaydırma / `deneme:kapandi` geri çağrılarıyla) `basla()`, `setIlerleme()`, `setUrun()`, `setDeneUrun()`, `setKombin()`, `setGorunum()`, `setSeri()` veya `setKoli()` yöntemlerinden biri çağrıldığında. `dispose()` yalnızca `this._yokEdildi = true` yapıp `this.dur()` çağırır; ancak `this.yuklendi` değerini `false` yapmaz ve yalnızca `_baglamGeriDinle`, `yukle()`, `_arkaPlanYukle()` içinde `this._yokEdildi` kontrolü vardır. `basla()` / `_icBasla()` / `setIlerleme()` çağrısı `requestAnimationFrame(this._donguBagli)` döngüsünü yeniden başlatarak (veya `this.renderer.clear()` çağırarak) bağlamı koparılmış `WebGLRenderer` ile `dispose()` edilmiş `raf`, `koliSahnesi`, `paletSahnesi` ve `temasGolgesi` kaynaklarını çizmeye / güncellemeye çalışır.
- **Kesin düzeltme:**
  1. `Sahne.dispose()` (`src/sahne/sahne.js:1582-1586`) içinde `this.yuklendi = false;` ekle.
  2. `basla()`, `_icBasla()`, `_dongu()`, `setIlerleme()`, `setUrun()`, `setDeneUrun()`, `setKombin()`, `setGorunum()`, `setSeri()`, `setKoli()`, `bak()`, `surukle()` girişlerine `if (this._yokEdildi) return;` koruması ekle.

### 2. [Orta] `src/deneme/poz.js:179-187, 285-293` — İşçi ve ana iplik kuyruğunda arka arkaya seçilen ikinci fotoğraf `if (kapali || mesgul) return null` ile düşürülüyor
- **Tetikleyici:** "Üstünde dene" penceresinde kamera akışı poz sorgularken (`mesgul === true`, `aktifIs` kamera karesini beklerken) kullanıcı arka arkaya iki fotoğraf seçtiğinde (Foto 1 ve ardından ilk kare henüz dönmeden Foto 2). Hem `iscideBaslat` (`285-293`) hem `anaIplikteBaslat` (`179-187`) tek seferlik `if (mesgul && fotoMu) { await aktifIs; if (kapali || mesgul) return null; }` kullandığından, Foto 1 ve Foto 2 aynı kamera sözüne (`aktifIs`) takılır. Kamera karesi bitince mikro-görev kuyruğunda önce bayat Foto 1 uyanıp `mesgul = true` alır (sonucu `deneme.js` tarafından bayat `istekNo` nedeniyle atılır); hemen ardından uyanan güncel Foto 2 `mesgul === true` görüp `null` döndürür. Güncel fotoğraf için beden noktaları hiç hesaplanmaz (`hamNoktalar = null`) ve ekranda kalıcı olarak "Omuzlarınız ve kalçanız görünsün" uyarısı kalır.
- **Kesin düzeltme:** Hem `anaIplikteBaslat` (`src/deneme/poz.js:179-187`) hem `iscideBaslat` (`src/deneme/poz.js:285-293`) içindeki tek `if` bloğunu `while` döngüsüne çevir:
  ```js
  while (mesgul && fotoMu && !kapali) {
    try {
      await aktifIs;
    } catch {
      // Önceki kare hatası yeni fotoğrafı engellemesin
    }
  }
  if (kapali || mesgul) return null;
  ```

---

## Kapanış

Her iki bulgunun düzeltmesi kaynak kodda satır satır doğrulandı; açık sorun kalmadı.

- **Bulgu 1 (`src/sahne/sahne.js`) — Doğrulandı (kapandı):**
  - `Sahne.dispose()` (`1585–1589`) içinde `this._yokEdildi = true;`, `this.yuklendi = false;` ve `this.dur();` birlikte uygulanıyor; tüm gözlemci ve olay dinleyicileri sökülüyor.
  - `setIlerleme()` (`852`), `setUrun()` (`1186`), `setDeneUrun()` (`1207`), `setKombin()` (`1218`), `setGorunum()` (`1237`), `setSeri()` (`1253`), `setKoli()` (`1259`), `bak()` (`1272`), `surukle()` (`1288`), `basla()` (`1305`), `_icBasla()` (`1316`) ve `_dongu()` (`1444`) girişlerinde `if (this._yokEdildi) return;` koruması mevcut; `dispose()` sonrası `requestAnimationFrame` yeniden başlamıyor ve yok edilmiş GPU kaynaklarına erişilmiyor.
  - Normal akış etkilenmiyor: `_yokEdildi` kurucuda `false` başlar ve yalnızca `dispose()` içinde `true` yapılır.
- **Bulgu 2 (`src/deneme/poz.js`) — Doğrulandı (kapandı):**
  - Hem `anaIplikteBaslat` (`181–188`) hem `iscideBaslat` (`284–291`) içindeki `bul()` işlevinde tek seferlik `if` yerine `while (mesgul && fotoMu && !kapali)` ve `try { await aktifIs; } catch {}` döngüsü uygulanmış; ardından `if (kapali || mesgul) return null;` koruması korunuyor.
  - Sonsuz döngü / kilitlenme yok: Her iki yolda da `mesgul = true` ile `aktifIs = is` arasında `await` yok; hem `.finally(() => { mesgul = false; ... })` (`191–192`) hem `try ... finally { mesgul = false; }` (`310–312`) `aktifIs` sözü sonuçlanmadan önce `mesgul = false` yaptığı için döngü yerleşmiş bir söz üzerinde dönmez. Her `aktifIs` 20 sn `zamanAsimli` sınırıyla sonlanır; `kapat()` çağrısında `kapali = true` olur ve bekleyenler çözülerek `null` döner.
  - Normal akış etkilenmiyor: Kamera akışı (`foto = false`) `if (mesgul && !fotoMu) return sonNoktalar;` ile döngüye girmeden çalışmaya devam eder; ardışık seçilen fotoğraf istekleri sırayla işlenir ve son fotoğraf düşürülmez.

