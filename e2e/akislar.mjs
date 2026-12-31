// Uçtan uca test akışları (a–u ve alıcı gözü düzeltmeleri, v–ag; toptancı eksikleri, ah–am). Ekran seçicileri en üstte SECICI sabitinde toplanır.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { KATALOG } from '../src/urunler.js';
import { fisLinkiYap } from '../src/siparis.js';
import { fisNoGecerli } from '../src/fisNo.js';
import { SON_ANAHTAR } from '../src/kaliciKoli.js';
import { urunPaketiDogrula } from '../src/urunPaketi.js';
import { kategoriAdi, renkAdi, urunAdi } from '../src/urunDil.js';

const require = createRequire(import.meta.url);
const AXE_KAYNAK = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const KUCUK_PNG_TAM = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

// Ekranların gerçek kesin seçicileri.
export const SECICI = {
  // Ortak seçiciler
  kartAc: '.duvar-kart-ac',
  dialog: '#duvar-dialog',
  dialogAcik: '#duvar-dialog[open]',
  dialogKod: '#duvar-dialog-kod',
  dialogEkle: '#duvar-dialog-ekle',
  dialogKapat: '#duvar-kapat',
  ustKoliDugme: '#ust-koli-dugme',
  koliListe: '#koli-liste',
  koliBos: '#koli-bos',
  koliSatir: '#koli-liste .koli-satir',
  koliSilDugme: '#koli-liste .koli-sil-dugme',
  koliFisNo: '#koli-fis-no',
  koliToplamDeger: '#koli-toplam-deger',
  koliWhatsapp: '#koli-whatsapp',
  koliBandi: '#koli-bandi',
  duvarArama: '#duvar-arama',
  duvarBos: '#duvar-bos',
  sayfaKatalog: '#sayfa-katalog',
  sayfaSiparis: '#sayfa-siparis',
  sayfaAna: '#sayfa-ana',
  railFallback: '#rail-fallback',
  vitrinYedekListe: '#vitrin-urun-izgara li',

  // (f) Ürün sayfası
  urunRenkSecLink: /Renk ve seri seç/i,

  // (n) Ana sayfa kod arama
  anaKodAramaForm: '#kapak-kod-form',
  anaKodAramaGirdi: '#kapak-kod-girdi',

  // (o) Sipariş sayfasında mesajdan ekle
  koliYapistirDetay: '#koli-yapistir-detay',
  koliYapistirOzet: '#koli-yapistir-detay > summary',
  mesajdanEkleGirdi: '#koli-yapistir-detay .yapistir-girdi',
  mesajdanEkleCozDugme: '#koli-yapistir-detay .yapistir-coz-dugme',
  mesajdanEkleOnizleme: '#koli-yapistir-detay .yapistir-satir',
  mesajdanEkleSorun: '#koli-yapistir-detay .yapistir-sorun-satir',
  mesajdanEkleOnayla: '#koli-yapistir-detay .yapistir-ekle-dugme',

  // (p) Son fişler
  sonFislerKap: '#koli-gecmis',
  sonFisTekrar: '#koli-gecmis .koli-gecmis-tekrar',

  // (r, t) Satıcı aracı — mesajı fişe çevir
  saticiYapistirKap: '#satici-yapistir-kap',
  saticiMesajGirdi: '#satici-yapistir-kap .yapistir-girdi',
  saticiCozDugme: '#satici-yapistir-kap .yapistir-coz-dugme',
  saticiOnizlemeSatir: '#satici-yapistir-kap .yapistir-satir',
  saticiSorunSatir: '#satici-yapistir-kap .yapistir-sorun-satir',
  saticiEkleDugme: '#satici-yapistir-kap .yapistir-ekle-dugme',
  saticiSonucBolum: '#fis-sonuc-bolum',
  saticiFisOzetListe: '#fis-ozet-liste',
  saticiCevap: '#fis-cevap-metin',
  saticiYeniDugme: '#fis-yeni-dugme',

  // (u) Satıcı aracı — yeni ürün paketi
  saticiSekmeUrun: '#sekme-urun',
  saticiPanelUrun: '#panel-urun',
  yeniUrunKod: '#urun-kod',
  yeniUrunAd: '#urun-ad',
  yeniUrunKategori: '#urun-kategori',
  yeniUrunRenkIlk: '#urun-renkler-kap input[type="checkbox"]',
  yeniUrunAnaFoto: '#urun-ana-foto',
  yeniUrunAnaFotoBilgi: '#urun-ana-foto-bilgi',
  yeniUrunPaketeEkle: '#urun-pakete-ekle',
  paketUrunlerListe: '#paket-urunler-liste',
  paketIndirDugme: '#paket-indir-dugme',
};

const GENISLIKLER = [320, 360, 390, 430, 768, 1440];
const DENETIM_SAYFALARI = [
  { ad: 'ana-sayfa', yol: '/#ana-sayfa', bolum: '#sayfa-ana' },
  { ad: 'katalog', yol: '/#katalog', bolum: '#sayfa-katalog' },
  { ad: 'siparis', yol: '/#siparis', bolum: '#sayfa-siparis' },
  { ad: 'iletisim', yol: '/#iletisim', bolum: '#sayfa-siparis' },
  { ad: 'urun-330', yol: '/u/330/', bolum: 'main' },
  { ad: 'satici', yol: '/satici.html', bolum: 'main' },
  { ad: 'gizlilik', yol: '/gizlilik.html', bolum: 'main' },
  { ad: 'rehber', yol: '/rehber.html', bolum: 'main' },
  { ad: 'liste', yol: '/liste/', bolum: 'main' },
  { ad: 'kategori-bluz', yol: '/k/bluz/', bolum: 'main' },
];

async function acilisBitsin(sayfa) {
  await sayfa
    .waitForFunction(
      () => {
        const el = document.getElementById('acilis-yukleyici');
        return !el || el.hidden || getComputedStyle(el).display === 'none' || !document.body.classList.contains('acilis-bekliyor');
      },
      null,
      { timeout: 10000 }
    )
    .catch(() => {});
}

// Pencere kapanınca adres history.back ile geri alınır; bu bitmeden adres değiştirmek ya da
// sayfayı yenilemek iki gezinmeyi yarıştırır
async function pencereKapat(sayfa) {
  await sayfa.locator(SECICI.dialogKapat).click();
  await sayfa.locator(SECICI.dialogAcik).waitFor({ state: 'hidden' });
  await sayfa.waitForFunction(() => !window.location.hash.includes('urun='));
}

function waMesajiniCoz(href) {
  assert.ok(typeof href === 'string' && href.startsWith('https://wa.me/'), `Geçersiz WhatsApp adresi: ${href}`);
  const u = new URL(href);
  const metin = u.searchParams.get('text') || '';
  assert.ok(metin.length > 0, 'WhatsApp mesajı boş');
  return metin;
}

function mesajdanFisLinkiBul(metin) {
  const eslesme = metin.match(/https?:\/\/\S+#siparis\?fis=\S+/);
  assert.ok(eslesme, `Mesajda fiş linki bulunamadı:\n${metin}`);
  return eslesme[0];
}

async function renkArtir(sayfa, renkAdi, kez = 1) {
  const dugme = sayfa.locator(`${SECICI.dialog} button[aria-label="${renkAdi} +1"]`);
  await dugme.waitFor({ state: 'visible' });
  for (let i = 0; i < kez; i += 1) {
    await dugme.click();
  }
}

async function sipariseGit(sayfa) {
  await sayfa.locator(SECICI.ustKoliDugme).click();
  await sayfa.locator(`${SECICI.sayfaSiparis}:not([hidden])`).waitFor({ state: 'visible' });
}

async function axeDenetle(sayfa, ad) {
  // Yarım kalmış renk geçişi kontrast ölçümünü bozar; süreli geçişlerin bitmesi beklenir
  await sayfa.evaluate(() =>
    Promise.allSettled(
      document
        .getAnimations()
        .filter((g) => Number.isFinite(g.effect?.getComputedTiming().endTime))
        .map((g) => g.finished)
    )
  );
  await sayfa.evaluate(AXE_KAYNAK);
  const sonuc = await sayfa.evaluate(() => window.axe.run());
  const ciddi = (sonuc.violations || []).filter(
    (v) => v.impact === 'serious' || v.impact === 'critical'
  );
  if (ciddi.length > 0) {
    const detay = ciddi
      .map(
        (v) =>
          `${v.id}[${v.impact}]: ${v.help} (${v.nodes?.length || 0} düğüm, ilk: ${v.nodes?.[0]?.target})`
      )
      .join(' | ');
    assert.fail(`axe-core ihlali (${ad}): ${detay}`);
  }
}

async function tasmaYok(sayfa, ad) {
  const fark = await sayfa.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(fark <= 0, `Yatay taşma (${ad}): ${fark}px`);
}

async function urunPenceresiAc(sayfa, adres, kod, sorgu = '') {
  await sayfa.goto(`${adres}/${sorgu}#katalog?urun=${kod}`, { waitUntil: 'domcontentloaded' });
  await sayfa.locator(SECICI.dialogAcik).waitFor({ state: 'visible' });
  await sayfa.waitForFunction(
    ({ s, k }) => document.querySelector(s)?.textContent?.trim() === k,
    { s: SECICI.dialogKod, k: kod }
  );
}

const koliSayisi = async (sayfa) =>
  (await sayfa.locator('#ust-koli-dugme [data-koli-sayi]').first().textContent())?.trim();

/** Görünür metin ve erişilebilirlik etiketlerinde kalan Türkçe parçaları döndürür. */
function turkceKalanlar(sayfa, secici) {
  return sayfa.locator(secici).evaluate((kok) => {
    const metinler = [];
    const gezgin = document.createTreeWalker(kok, NodeFilter.SHOW_TEXT);
    while (gezgin.nextNode()) metinler.push(gezgin.currentNode.data);
    for (const el of kok.querySelectorAll('[aria-label],[title],[alt],[placeholder]')) {
      // Gizli öğenin etiketi açılırken yeniden yazılır
      if (el.closest('[hidden]')) continue;
      for (const n of ['aria-label', 'title', 'alt', 'placeholder']) {
        metinler.push(el.getAttribute(n) || '');
      }
    }
    const turkce = /[çğışöüÇĞİŞÖÜ]|(^|[^a-z])(seri|renk|adet|beden|yaka|kol|model ara|kapat|siyah|beyaz|bordo|koliye|parca)([^a-z]|$)/i;
    return [...new Set(metinler.map((m) => m.trim()).filter((m) => turkce.test(m)))];
  });
}

export const AKISLAR = [
  // (a) #katalog?urun=330 -> iki renk ekle -> #siparis -> WA href çöz -> linki temiz bağlamda aç
  {
    ad: 'a-siparis-ve-temiz-link',
    async calistir({ adres, sayfa, yeniBaglamAc }) {
      await sayfa.goto(`${adres}/#katalog?urun=330`, { waitUntil: 'domcontentloaded' });
      await sayfa.locator(SECICI.dialogAcik).waitFor({ state: 'visible' });
      await sayfa.waitForFunction(
        (s) => document.querySelector(s)?.textContent?.trim() === '330',
        SECICI.dialogKod
      );

      await renkArtir(sayfa, 'Siyah', 2);
      await renkArtir(sayfa, 'Beyaz', 1);
      await sayfa.locator(SECICI.dialogEkle).click();
      await sayfa.locator(SECICI.dialogKapat).click();
      await sayfa.locator(SECICI.dialogAcik).waitFor({ state: 'hidden' });

      await sipariseGit(sayfa);
      await sayfa.locator(`${SECICI.koliListe}:not([hidden])`).waitFor({ state: 'visible' });

      const fisNo = (await sayfa.locator(SECICI.koliFisNo).textContent())?.trim() || '';
      assert.ok(fisNoGecerli(fisNo), `Geçersiz fiş no: ${fisNo}`);

      const waHref = await sayfa.locator(SECICI.koliWhatsapp).getAttribute('href');
      const metin = waMesajiniCoz(waHref);
      assert.ok(metin.includes('330'), 'Mesajda 330 kodu yok');
      assert.ok(metin.includes('Siyah') && metin.includes('2 seri'), 'Mesajda Siyah 2 seri yok');
      assert.ok(metin.includes('Beyaz') && metin.includes('1 seri'), 'Mesajda Beyaz 1 seri yok');
      assert.ok(metin.includes('3 seri') && metin.includes('24 parça'), 'Mesajda toplam 3 seri / 24 parça yok');
      assert.ok(metin.includes(`Sipariş no: ${fisNo}`), 'Mesajda fiş no yok');

      const fisLinki = mesajdanFisLinkiBul(metin);
      const { sayfa: temizSayfa } = await yeniBaglamAc();
      await temizSayfa.goto(fisLinki, { waitUntil: 'domcontentloaded' });
      await temizSayfa.locator(`${SECICI.koliListe}:not([hidden])`).waitFor({ state: 'visible' });

      const temizNo = (await temizSayfa.locator(SECICI.koliFisNo).textContent())?.trim() || '';
      assert.equal(temizNo, fisNo, 'Temiz bağlamda fiş no eşleşmedi');

      const satirlar = await temizSayfa.locator(SECICI.koliSatir).evaluateAll((liste) =>
        liste.map((el) => ({
          anahtar: el.dataset.koliAnahtar,
          seri: el.querySelector('.koli-sayac span')?.textContent?.trim(),
        }))
      );
      assert.deepEqual(satirlar, [
        { anahtar: 'body::siyah', seri: '2' },
        { anahtar: 'body::beyaz', seri: '1' },
      ]);
    },
  },

  // (b) Yenileme: koli ve fiş no korunur
  {
    ad: 'b-yenileme-kalicilik',
    async calistir({ adres, sayfa }) {
      await sayfa.goto(`${adres}/#katalog?urun=330`, { waitUntil: 'domcontentloaded' });
      await sayfa.locator(SECICI.dialogAcik).waitFor({ state: 'visible' });
      await renkArtir(sayfa, 'Siyah', 2);
      await sayfa.locator(SECICI.dialogEkle).click();
      await sayfa.locator(SECICI.dialogKapat).click();
      await sipariseGit(sayfa);
      await sayfa.locator(`${SECICI.koliListe}:not([hidden])`).waitFor({ state: 'visible' });

      const ilkNo = (await sayfa.locator(SECICI.koliFisNo).textContent())?.trim() || '';
      const ilkToplam = (await sayfa.locator(SECICI.koliToplamDeger).textContent())?.trim() || '';
      assert.ok(fisNoGecerli(ilkNo), 'Yenileme öncesi fiş no geçersiz');

      await sayfa.reload({ waitUntil: 'domcontentloaded' });
      await sayfa.locator(`${SECICI.koliListe}:not([hidden])`).waitFor({ state: 'visible' });

      const yeniNo = (await sayfa.locator(SECICI.koliFisNo).textContent())?.trim() || '';
      const yeniToplam = (await sayfa.locator(SECICI.koliToplamDeger).textContent())?.trim() || '';
      assert.equal(yeniNo, ilkNo, 'Yenilemede fiş no değişti');
      assert.equal(yeniToplam, ilkToplam, 'Yenilemede koli toplamı değişti');
      await sayfa.locator('[data-koli-anahtar="body::siyah"]').waitFor({ state: 'visible' });
    },
  },

  // (c) Link çakışması bandı: üç düğmenin üçü de doğru sonuç verir
  {
    ad: 'c-link-cakisma-bandi',
    async calistir({ adres, yeniBaglamAc }) {
      const mevcutLink = fisLinkiYap([{ id: 'body', renk: 'siyah', seri: 2 }], { taban: `${adres}/` });
      const gelenHash = new URL(
        fisLinkiYap([{ id: 'bluz', renk: 'bordo', seri: 1 }], { taban: `${adres}/` })
      ).hash;

      async function cakismaHazirla() {
        const { sayfa } = await yeniBaglamAc();
        await sayfa.goto(mevcutLink, { waitUntil: 'domcontentloaded' });
        await sayfa.locator(`${SECICI.koliListe}:not([hidden])`).waitFor({ state: 'visible' });
        await sayfa.evaluate((h) => {
          window.location.hash = h;
        }, gelenHash);
        await sayfa.locator(`${SECICI.koliBandi}:not([hidden])`).waitFor({ state: 'visible' });
        return sayfa;
      }

      // 1) Linktekini aç
      {
        const s = await cakismaHazirla();
        await s.locator(SECICI.koliBandi).getByRole('button', { name: 'Linktekini aç' }).click();
        await s.locator(SECICI.koliBandi).waitFor({ state: 'hidden' });
        const anahtarlar = await s.locator(SECICI.koliSatir).evaluateAll((els) =>
          els.map((el) => `${el.dataset.koliAnahtar}:${el.querySelector('.koli-sayac span')?.textContent?.trim()}`)
        );
        assert.deepEqual(anahtarlar, ['bluz::bordo:1']);
      }

      // 2) İkisini birleştir
      {
        const s = await cakismaHazirla();
        await s.locator(SECICI.koliBandi).getByRole('button', { name: 'İkisini birleştir' }).click();
        await s.locator(SECICI.koliBandi).waitFor({ state: 'hidden' });
        const anahtarlar = await s.locator(SECICI.koliSatir).evaluateAll((els) =>
          els.map((el) => `${el.dataset.koliAnahtar}:${el.querySelector('.koli-sayac span')?.textContent?.trim()}`)
        );
        assert.deepEqual(anahtarlar.sort(), ['bluz::bordo:1', 'body::siyah:2']);
      }

      // 3) Kolimi koru
      {
        const s = await cakismaHazirla();
        await s.locator(SECICI.koliBandi).getByRole('button', { name: 'Kolimi koru' }).click();
        await s.locator(SECICI.koliBandi).waitFor({ state: 'hidden' });
        const anahtarlar = await s.locator(SECICI.koliSatir).evaluateAll((els) =>
          els.map((el) => `${el.dataset.koliAnahtar}:${el.querySelector('.koli-sayac span')?.textContent?.trim()}`)
        );
        assert.deepEqual(anahtarlar, ['body::siyah:2']);
      }
    },
  },

  // (d) Bozuk link (#siparis?fis=%%%, bilinmeyen kod) sayfayı bozmaz
  {
    ad: 'd-bozuk-link',
    async calistir({ adres, sayfa }) {
      await sayfa.goto(`${adres}/#siparis?fis=%%%`, { waitUntil: 'domcontentloaded' });
      await sayfa.locator(`${SECICI.sayfaSiparis}:not([hidden])`).waitFor({ state: 'visible' });
      await sayfa.locator(`${SECICI.koliBos}:not([hidden])`).waitFor({ state: 'visible' });

      await sayfa.goto(`${adres}/#siparis?fis=BILINMEYEN999:mor:5,330:yokrenk:2`, {
        waitUntil: 'domcontentloaded',
      });
      await sayfa.locator(`${SECICI.sayfaSiparis}:not([hidden])`).waitFor({ state: 'visible' });
      await sayfa.locator(`${SECICI.koliBos}:not([hidden])`).waitFor({ state: 'visible' });
      // Eklenemeyen satırlar sessizce düşmez, kullanıcıya yazılır
      await sayfa.getByText(/2 satır katalogda bulunamadı.*BILINMEYEN999 mor 5/).waitFor({ state: 'visible' });
    },
  },

  // (e) Boş koli WhatsApp düğmesi fiş üretmez
  {
    ad: 'e-bos-koli-wa',
    async calistir({ adres, sayfa }) {
      await sayfa.goto(`${adres}/#siparis`, { waitUntil: 'domcontentloaded' });
      await sayfa.locator(`${SECICI.koliBos}:not([hidden])`).waitFor({ state: 'visible' });

      const fisNoGizli = await sayfa.locator(SECICI.koliFisNo).isHidden();
      assert.equal(fisNoGizli, true, 'Boş kolide fiş no gizli olmalı');

      const waHref = await sayfa.locator(SECICI.koliWhatsapp).getAttribute('href');
      const metin = waMesajiniCoz(waHref);
      assert.ok(!metin.includes('Sipariş no:'), 'Boş kolide fiş numarası üretildi');
      assert.ok(!metin.includes('#siparis?fis='), 'Boş kolide fiş linki üretildi');
      assert.ok(!metin.includes('TOPLAM:'), 'Boş kolide toplam bloğu üretildi');
    },
  },

  // (f) /u/330/?k=ig -> 'Renk ve seri seç' -> pencere açılır; ürün eklenince 'Kaynak: Instagram'
  {
    ad: 'f-urun-sayfasi-kaynak',
    async calistir({ adres, sayfa }) {
      await sayfa.goto(`${adres}/u/330/?k=ig`, { waitUntil: 'domcontentloaded' });
      const secLink = sayfa.getByRole('link', { name: SECICI.urunRenkSecLink });
      await secLink.waitFor({ state: 'visible' });

      const href = await secLink.getAttribute('href');
      assert.ok(href && href.includes('k=ig'), `u.js kaynak parametresini taşımadı: ${href}`);

      await secLink.click();
      await sayfa.locator(SECICI.dialogAcik).waitFor({ state: 'visible' });
      await sayfa.waitForFunction(
        (s) => document.querySelector(s)?.textContent?.trim() === '330',
        SECICI.dialogKod
      );

      await renkArtir(sayfa, 'Siyah', 1);
      await sayfa.locator(SECICI.dialogEkle).click();
      await sayfa.locator(SECICI.dialogKapat).click();
      await sipariseGit(sayfa);
      await sayfa.locator(`${SECICI.koliListe}:not([hidden])`).waitFor({ state: 'visible' });

      const waHref = await sayfa.locator(SECICI.koliWhatsapp).getAttribute('href');
      const metin = waMesajiniCoz(waHref);
      assert.ok(metin.includes('Kaynak: Instagram'), `Mesajda "Kaynak: Instagram" yok:\n${metin}`);
    },
  },

  // (g) Katalogdaki tüm modeller: tek renk ve yüksek renk çeşidi (6000 sınırını aşınca kısa biçim)
  {
    ad: 'g-elli-dort-model',
    async calistir({ adres, sayfa, yeniBaglamAc }) {
      const modelSayisi = KATALOG.length;
      assert.ok(modelSayisi >= 54, `Katalog en az 54 model olmalı, bulunan: ${modelSayisi}`);

      // 1) Tüm modeller, her birinden 1 renk
      const koliTum = KATALOG.map((u) => ({ id: u.id, renk: u.renkler[0], seri: 1 }));
      const linkTumTek = fisLinkiYap(koliTum, { taban: `${adres}/` });
      await sayfa.goto(linkTumTek, { waitUntil: 'domcontentloaded' });
      await sayfa.locator(`${SECICI.koliListe}:not([hidden])`).waitFor({ state: 'visible' });

      const waHrefTek = await sayfa.locator(SECICI.koliWhatsapp).getAttribute('href');
      const metinTek = waMesajiniCoz(waHrefTek);
      for (const u of KATALOG) {
        assert.ok(metinTek.includes(u.kod), `${modelSayisi} model mesajında ${u.kod} eksik`);
      }

      // 2) Tüm renkler (yüksek çeşit -> adres 6000'i aşar -> kısa biçim yine tüm kodları taşır)
      const koliTumRenk = KATALOG.flatMap((u) =>
        u.renkler.map((renk) => ({ id: u.id, renk, seri: 2 }))
      );
      const linkTum = fisLinkiYap(koliTumRenk, { taban: `${adres}/` });
      const { sayfa: s2 } = await yeniBaglamAc();
      await s2.goto(linkTum, { waitUntil: 'domcontentloaded' });
      await s2.locator(`${SECICI.koliListe}:not([hidden])`).waitFor({ state: 'visible' });

      const waHrefTum = await s2.locator(SECICI.koliWhatsapp).getAttribute('href');
      assert.ok(waHrefTum.length > 6000, `Kısa biçim testi için adres 6000'i aşmalıydı: ${waHrefTum.length}`);
      const metinTum = waMesajiniCoz(waHrefTum);
      assert.ok(metinTum.includes(' | '), '6000 sınırını aşınca kısa biçime geçilmedi');
      assert.ok(!/Excel|model daha/.test(metinTum), 'Kısa biçimde kalem kesme ifadesi bulundu');
      for (const u of KATALOG) {
        assert.ok(metinTum.includes(u.kod), `Kısa biçim mesajında ${u.kod} eksik`);
      }
    },
  },

  // (h) Dört dil: html lang/dir doğru, undefined veya çözülmemiş {...} yok
  {
    ad: 'h-dort-dil',
    async calistir({ adres, sayfa }) {
      await sayfa.goto(`${adres}/`, { waitUntil: 'domcontentloaded' });
      await acilisBitsin(sayfa);

      const diller = [
        { kod: 'tr', dir: 'ltr' },
        { kod: 'en', dir: 'ltr' },
        { kod: 'ru', dir: 'ltr' },
        { kod: 'ar', dir: 'rtl' },
      ];

      for (const { kod, dir } of diller) {
        await sayfa.locator(`#ust-cubuk .dil-dugme[data-dil="${kod}"]`).click();
        await sayfa.waitForFunction(
          ({ k, d }) => document.documentElement.lang === k && document.documentElement.dir === d,
          { k: kod, d: dir }
        );

        for (const gorunum of ['ana-sayfa', 'katalog', 'siparis']) {
          await sayfa.evaluate((g) => {
            window.location.hash = `#${g}`;
          }, gorunum);
          await sayfa.waitForFunction((g) => document.body.dataset.gorunum === g, gorunum);

          const gorunenMetin = await sayfa.evaluate(() => document.body.innerText || '');
          assert.ok(
            !/\bundefined\b/.test(gorunenMetin),
            `${kod}/${gorunum} içinde "undefined" bulundu`
          );
          const cozulmemis = gorunenMetin.match(/\{[a-zA-Z0-9_]+\}/);
          assert.equal(
            cozulmemis,
            null,
            `${kod}/${gorunum} içinde çözülmemiş yer tutucu: ${cozulmemis?.[0]}`
          );
        }
      }
    },
  },

  // (i) Genişlikler: 320, 360, 390, 430, 768, 1440 yatay taşma kontrolü
  {
    ad: 'i-duyarli-tasma',
    async calistir({ adres, sayfa }) {
      for (const hedef of DENETIM_SAYFALARI) {
        await sayfa.goto('about:blank');
        const yanit = await sayfa.goto(`${adres}${hedef.yol}`, { waitUntil: 'domcontentloaded' });
        assert.equal(yanit?.status(), 200, `${hedef.yol} 200 dönmedi (${yanit?.status()})`);
        await sayfa.locator(hedef.bolum).first().waitFor({ state: 'visible' });
        await acilisBitsin(sayfa);

        for (const genislik of GENISLIKLER) {
          await sayfa.setViewportSize({ width: genislik, height: 800 });
          const olcum = await sayfa.evaluate(
            () =>
              new Promise((coz) => {
                requestAnimationFrame(() => {
                  coz({
                    scrollWidth: document.documentElement.scrollWidth,
                    innerWidth: window.innerWidth,
                  });
                });
              })
          );
          assert.ok(
            olcum.scrollWidth <= olcum.innerWidth,
            `Yatay taşma (${hedef.ad} @ ${genislik}px): scrollWidth=${olcum.scrollWidth} > innerWidth=${olcum.innerWidth}`
          );
        }
      }
    },
  },

  // (j) axe-core: aynı sayfalarda serious/critical ihlal 0 (CSP kapatılmadan evaluate ile)
  {
    ad: 'j-erisilebilirlik-axe',
    async calistir({ adres, sayfa }) {
      for (const hedef of DENETIM_SAYFALARI) {
        await sayfa.goto('about:blank');
        const yanit = await sayfa.goto(`${adres}${hedef.yol}`, { waitUntil: 'domcontentloaded' });
        assert.equal(yanit?.status(), 200, `${hedef.yol} 200 dönmedi (${yanit?.status()})`);
        await sayfa.locator(hedef.bolum).first().waitFor({ state: 'visible' });
        await acilisBitsin(sayfa);

        await axeDenetle(sayfa, hedef.ad);
      }
    },
  },

  // (l) Yarım koli: localStorage'da ncd-koli-son varken yeni oturum bandı gösterir, Devam et yükler
  {
    ad: 'l-yarim-koli',
    async calistir({ adres, sayfa }) {
      await sayfa.goto(`${adres}/`, { waitUntil: 'domcontentloaded' });
      const kayit = {
        v: 1,
        koli: [{ id: 'body', renk: 'siyah', seri: 2 }],
        fisNo: 'NCD-261228-K7QF',
        zaman: Date.now(),
      };
      await sayfa.evaluate(
        ({ anahtar, deger }) => {
          sessionStorage.clear();
          localStorage.setItem(anahtar, JSON.stringify(deger));
        },
        { anahtar: SON_ANAHTAR, deger: kayit }
      );

      await sayfa.reload({ waitUntil: 'domcontentloaded' });
      await sayfa.locator(`${SECICI.koliBandi}:not([hidden])`).waitFor({ state: 'visible' });
      await sayfa.locator(SECICI.koliBandi).getByRole('button', { name: 'Devam et' }).click();
      await sayfa.locator(SECICI.koliBandi).waitFor({ state: 'hidden' });

      await sipariseGit(sayfa);
      await sayfa.locator(`${SECICI.koliListe}:not([hidden])`).waitFor({ state: 'visible' });
      await sayfa.locator('[data-koli-anahtar="body::siyah"]').waitFor({ state: 'visible' });
      const no = (await sayfa.locator(SECICI.koliFisNo).textContent())?.trim() || '';
      assert.equal(no, 'NCD-261228-K7QF');
    },
  },

  // (m) Geri tuşu: katalogda ürün penceresi açıkken goBack() pencereyi kapatır, katalogda kalır
  {
    ad: 'm-geri-tusu-dialog',
    async calistir({ adres, sayfa }) {
      await sayfa.goto(`${adres}/#katalog`, { waitUntil: 'domcontentloaded' });
      await sayfa.locator(`${SECICI.sayfaKatalog}:not([hidden])`).waitFor({ state: 'visible' });
      await sayfa.locator(SECICI.kartAc).first().click();
      await sayfa.locator(SECICI.dialogAcik).waitFor({ state: 'visible' });

      await sayfa.goBack();
      await sayfa.locator(SECICI.dialogAcik).waitFor({ state: 'hidden' });
      await sayfa.locator(`${SECICI.sayfaKatalog}:not([hidden])`).waitFor({ state: 'visible' });
      assert.ok(sayfa.url().startsWith(adres), `Geri tuşu siteden çıkardı: ${sayfa.url()}`);
    },
  },

  // (n) Ana sayfa kod arama: '330' -> pencere; 'zzz' -> katalog araması
  {
    ad: 'n-ana-sayfa-kod-arama',
    async calistir({ adres, sayfa }) {
      await sayfa.goto(`${adres}/#ana-sayfa`, { waitUntil: 'domcontentloaded' });
      await acilisBitsin(sayfa);

      await sayfa.locator(SECICI.anaKodAramaForm).waitFor({ state: 'visible' });
      const girdi = sayfa.locator(SECICI.anaKodAramaGirdi);
      await girdi.waitFor({ state: 'visible' });
      await girdi.fill('330');
      await girdi.press('Enter');

      await sayfa.locator(SECICI.dialogAcik).waitFor({ state: 'visible' });
      await sayfa.waitForFunction(
        (s) => document.querySelector(s)?.textContent?.trim() === '330',
        SECICI.dialogKod
      );

      await sayfa.locator(SECICI.dialogKapat).click();
      await sayfa.goto(`${adres}/#ana-sayfa`, { waitUntil: 'domcontentloaded' });
      await acilisBitsin(sayfa);

      await girdi.waitFor({ state: 'visible' });
      await girdi.fill('zzz');
      await girdi.press('Enter');

      await sayfa.locator(`${SECICI.sayfaKatalog}:not([hidden])`).waitFor({ state: 'visible' });
      const aramaDeger = await sayfa.locator(SECICI.duvarArama).inputValue();
      assert.equal(aramaDeger.trim().toLowerCase(), 'zzz', 'Katalog arama kutusuna zzz aktarılmadı');
      await sayfa.locator(`${SECICI.duvarBos}:not([hidden])`).waitFor({ state: 'visible' });
    },
  },

  // (o) Sipariş sayfasında mesajdan ekle
  {
    ad: 'o-siparis-mesajdan-ekle',
    async calistir({ adres, sayfa }) {
      await sayfa.goto(`${adres}/#siparis`, { waitUntil: 'domcontentloaded' });
      await sayfa.locator(`${SECICI.sayfaSiparis}:not([hidden])`).waitFor({ state: 'visible' });

      const detay = sayfa.locator(SECICI.koliYapistirDetay);
      await detay.waitFor({ state: 'visible' });
      const acikMi = await detay.evaluate((el) => el.open);
      if (!acikMi) {
        await sayfa.locator(SECICI.koliYapistirOzet).click();
      }

      const girdi = sayfa.locator(SECICI.mesajdanEkleGirdi);
      await girdi.waitFor({ state: 'visible' });
      await girdi.fill('330 siyahtan 2 bordodan 1 seri, 1001-1 kırmızı 3, 999 mavi 2');

      await sayfa.locator(SECICI.mesajdanEkleCozDugme).click();

      await sayfa.waitForFunction(
        (s) => document.querySelectorAll(s).length === 3,
        SECICI.mesajdanEkleOnizleme
      );
      await sayfa.locator(SECICI.mesajdanEkleSorun).first().waitFor({ state: 'visible' });

      // Onaydan önce koli değişmemiş olmalı
      assert.equal(await sayfa.locator(SECICI.koliBos).isVisible(), true, 'Onaydan önce koli değişti');

      await sayfa.locator(SECICI.mesajdanEkleOnayla).click();

      await sayfa.locator(`${SECICI.koliListe}:not([hidden])`).waitFor({ state: 'visible' });
      const satirSayisi = await sayfa.locator(SECICI.koliSatir).count();
      assert.equal(satirSayisi, 3, `Onay sonrası 3 kalem bekleniyordu, bulunan: ${satirSayisi}`);
    },
  },

  // (p) Son fişler: WA tıklama sonrası liste ve 'Tekrar hazırla' yeni fiş no verir
  {
    ad: 'p-son-fisler-tekrar',
    izinliDisEngel: ['wa.me'],
    async calistir({ adres, baglam, sayfa }) {
      const link = fisLinkiYap([{ id: 'body', renk: 'siyah', seri: 2 }], { taban: `${adres}/` });
      await sayfa.goto(link, { waitUntil: 'domcontentloaded' });
      await sayfa.locator(`${SECICI.koliListe}:not([hidden])`).waitFor({ state: 'visible' });

      const ilkNo = (await sayfa.locator(SECICI.koliFisNo).textContent())?.trim() || '';
      assert.ok(fisNoGecerli(ilkNo), `Geçersiz ilk fiş no: ${ilkNo}`);

      const yeniSekmeSozu = baglam
        .waitForEvent('page', { timeout: 3000 })
        .then((p) => p.close().catch(() => {}))
        .catch(() => {});
      await sayfa.locator(SECICI.koliWhatsapp).click();
      await yeniSekmeSozu;

      await sayfa.locator(`${SECICI.sonFislerKap}:not([hidden])`).waitFor({ state: 'visible' });

      // Koliyi boşaltıp geçmişten tekrar hazırla -> yeni fiş no üretilir
      await sayfa.locator(SECICI.koliSilDugme).first().click();
      await sayfa.locator(`${SECICI.koliBos}:not([hidden])`).waitFor({ state: 'visible' });

      const tekrarDugme = sayfa.locator(SECICI.sonFisTekrar).first();
      await tekrarDugme.waitFor({ state: 'visible' });
      await tekrarDugme.click();

      await sayfa.locator(`${SECICI.koliListe}:not([hidden])`).waitFor({ state: 'visible' });
      await sayfa.waitForFunction(
        ({ sel, eski }) => {
          const no = document.querySelector(sel)?.textContent?.trim() || '';
          return no.length > 0 && no !== eski;
        },
        { sel: SECICI.koliFisNo, eski: ilkNo }
      );
      const yeniNo = (await sayfa.locator(SECICI.koliFisNo).textContent())?.trim() || '';
      assert.ok(fisNoGecerli(yeniNo) && yeniNo !== ilkNo, `Yeni fiş no üretilmedi: ${yeniNo}`);
    },
  },

  // (q) WebGL kapalı: addInitScript ile getContext(webgl*) -> null; #aski ve #katalog bozulmaz
  {
    ad: 'q-webgl-kapali',
    async calistir({ adres, sayfa }) {
      await sayfa.addInitScript(() => {
        const ozgun = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function getContext(tur, ...rest) {
          if (tur === 'webgl' || tur === 'webgl2' || tur === 'experimental-webgl') {
            return null;
          }
          return ozgun.call(this, tur, ...rest);
        };
      });

      await sayfa.goto(`${adres}/#aski`, { waitUntil: 'domcontentloaded' });
      await sayfa.waitForFunction(() => document.body.classList.contains('sahnesiz'));
      await sayfa.locator(SECICI.railFallback).waitFor({ state: 'visible' });
      const yedekSayi = await sayfa.locator(SECICI.vitrinYedekListe).count();
      assert.ok(yedekSayi > 0, 'WebGL kapalıyken yedek ürün listesi dolmadı');
      const yedekLink = await sayfa.locator(`${SECICI.vitrinYedekListe} a`).first().getAttribute('href');
      assert.match(yedekLink, /^https:\/\/t\.me\//, 'Yedek listede kanal bağlantısı yok');

      // Yedek listedeki düğmeler ve katalog penceresi WebGL olmadan da çalışır
      await sayfa.locator(`${SECICI.railFallback} [data-git="katalog"]`).click();
      await sayfa.locator(`${SECICI.sayfaKatalog}:not([hidden])`).waitFor({ state: 'visible' });
      await sayfa.locator(SECICI.kartAc).first().click();
      await sayfa.locator(SECICI.dialogAcik).waitFor({ state: 'visible' });
    },
  },

  // (r) satici.html: mesaj -> çöz -> fişe çevir -> özet liste ve cevap metni + link
  {
    ad: 'r-satici-araci',
    async calistir({ adres, sayfa }) {
      const yanit = await sayfa.goto(`${adres}/satici.html`, { waitUntil: 'domcontentloaded' });
      assert.equal(yanit?.status(), 200, `satici.html 200 dönmedi (${yanit?.status()})`);

      const girdi = sayfa.locator(SECICI.saticiMesajGirdi);
      await girdi.waitFor({ state: 'visible' });
      await girdi.fill('330 siyah 2');

      await sayfa.locator(SECICI.saticiCozDugme).click();
      await sayfa.locator(SECICI.saticiOnizlemeSatir).first().waitFor({ state: 'visible' });
      await sayfa.locator(SECICI.saticiEkleDugme).click();

      await sayfa.locator(`${SECICI.saticiSonucBolum}:not([hidden])`).waitFor({ state: 'visible' });
      await sayfa.locator(`${SECICI.saticiFisOzetListe}:not([hidden])`).waitFor({ state: 'visible' });

      const ozetMetin = (await sayfa.locator(SECICI.saticiFisOzetListe).textContent()) || '';
      assert.ok(ozetMetin.includes('330'), `Fiş özet listesinde 330 yok: ${ozetMetin}`);

      const cevapMetin = await sayfa.locator(SECICI.saticiCevap).inputValue();
      assert.ok(cevapMetin.includes('330'), `Cevap metninde 330 yok:\n${cevapMetin}`);
      assert.ok(
        cevapMetin.includes('#siparis?fis='),
        `Cevap metninde fiş linki yok:\n${cevapMetin}`
      );
    },
  },

  // (s) Ürün penceresi açıkken geri tuşu pencereyi kapatır, katalogda kalır, ileri tuşu bozmaz
  {
    ad: 's-geri-ileri-dialog',
    async calistir({ adres, sayfa }) {
      await sayfa.goto(`${adres}/#katalog`, { waitUntil: 'domcontentloaded' });
      await sayfa.locator(`${SECICI.sayfaKatalog}:not([hidden])`).waitFor({ state: 'visible' });

      await sayfa.locator(SECICI.kartAc).first().click();
      await sayfa.locator(SECICI.dialogAcik).waitFor({ state: 'visible' });
      const acilanKod = (await sayfa.locator(SECICI.dialogKod).textContent())?.trim() || '';
      assert.ok(acilanKod.length > 0, 'Açılan ürün kodu okunamadı');

      await sayfa.goBack();
      await sayfa.locator(SECICI.dialogAcik).waitFor({ state: 'hidden' });
      await sayfa.locator(`${SECICI.sayfaKatalog}:not([hidden])`).waitFor({ state: 'visible' });
      assert.ok(sayfa.url().startsWith(adres), `Geri tuşu siteden çıkardı: ${sayfa.url()}`);

      await sayfa.goForward();
      await sayfa.locator(SECICI.dialogAcik).waitFor({ state: 'visible' });
      const ileriKod = (await sayfa.locator(SECICI.dialogKod).textContent())?.trim() || '';
      assert.equal(ileriKod, acilanKod, 'İleri tuşu aynı ürün penceresini açmadı');
      assert.ok(sayfa.url().startsWith(adres), `İleri tuşu siteden çıkardı: ${sayfa.url()}`);
    },
  },

  // (t) Satıcı aracında adetsiz satır '1 seri yazıldı' notu üretir; yalnız sorunlu satırlar da cevap üretir
  {
    ad: 't-satici-uyari-ve-yalniz-sorun',
    async calistir({ adres, sayfa }) {
      const yanit = await sayfa.goto(`${adres}/satici.html`, { waitUntil: 'domcontentloaded' });
      assert.equal(yanit?.status(), 200, `satici.html 200 dönmedi (${yanit?.status()})`);

      const girdi = sayfa.locator(SECICI.saticiMesajGirdi);
      await girdi.waitFor({ state: 'visible' });
      await girdi.fill('330 siyah');
      await sayfa.locator(SECICI.saticiCozDugme).click();
      await sayfa.locator(SECICI.saticiOnizlemeSatir).first().waitFor({ state: 'visible' });
      await sayfa.locator(SECICI.saticiEkleDugme).click();

      await sayfa.locator(`${SECICI.saticiSonucBolum}:not([hidden])`).waitFor({ state: 'visible' });
      const uyariliCevap = await sayfa.locator(SECICI.saticiCevap).inputValue();
      assert.ok(
        uyariliCevap.includes('1 seri yazıldı'),
        `Adetsiz satır cevabında "1 seri yazıldı" notu yok:\n${uyariliCevap}`
      );

      await sayfa.locator(SECICI.saticiYeniDugme).click();
      await sayfa.locator(SECICI.saticiSonucBolum).waitFor({ state: 'hidden' });

      await girdi.fill('9999 siyah 2\n330 mor 1');
      await sayfa.locator(SECICI.saticiCozDugme).click();
      await sayfa.waitForFunction(
        (s) => document.querySelectorAll(s).length === 2,
        SECICI.saticiSorunSatir
      );

      const ekleDugme = sayfa.locator(SECICI.saticiEkleDugme);
      assert.equal(await ekleDugme.isEnabled(), true, 'Yalnız sorunlu satırlarda ekle düğmesi etkin değil');
      await ekleDugme.click();

      await sayfa.locator(`${SECICI.saticiSonucBolum}:not([hidden])`).waitFor({ state: 'visible' });
      const sorunCevap = await sayfa.locator(SECICI.saticiCevap).inputValue();
      assert.ok(
        sorunCevap.includes('netleştirelim'),
        `Yalnız sorunlu satırlarda netleştirme cevabı yok:\n${sorunCevap}`
      );
      assert.ok(sorunCevap.includes('9999 siyah 2'), 'Cevapta 9999 siyah 2 satırı yok');
      assert.ok(sorunCevap.includes('330 mor 1'), 'Cevapta 330 mor 1 satırı yok');
    },
  },

  // (u) Satıcı aracı Yeni ürün: geçerli form + küçük PNG -> pakete ekle -> indir -> urunPaketiDogrula
  {
    ad: 'u-satici-yeni-urun-paket',
    async calistir({ adres, sayfa }) {
      const yanit = await sayfa.goto(`${adres}/satici.html`, { waitUntil: 'domcontentloaded' });
      assert.equal(yanit?.status(), 200, `satici.html 200 dönmedi (${yanit?.status()})`);

      await sayfa.locator(SECICI.saticiSekmeUrun).click();
      await sayfa.locator(`${SECICI.saticiPanelUrun}:not([hidden])`).waitFor({ state: 'visible' });

      await sayfa.locator(SECICI.yeniUrunKod).fill('9901');
      await sayfa.locator(SECICI.yeniUrunAd).fill('Test modal uzun kol bluz');
      await sayfa.locator(SECICI.yeniUrunKategori).selectOption('ust');
      await sayfa.locator(SECICI.yeniUrunRenkIlk).first().check();

      await sayfa.locator(SECICI.yeniUrunAnaFoto).setInputFiles({
        name: 'test-urun.png',
        mimeType: 'image/png',
        buffer: KUCUK_PNG_TAM,
      });

      await sayfa.waitForFunction(
        ({ bilgiSel, dugmeSel }) => {
          const bilgi = document.querySelector(bilgiSel)?.textContent || '';
          const dugme = document.querySelector(dugmeSel);
          return bilgi.includes('Hazır:') && Boolean(dugme) && !dugme.disabled;
        },
        { bilgiSel: SECICI.yeniUrunAnaFotoBilgi, dugmeSel: SECICI.yeniUrunPaketeEkle }
      );

      await sayfa.locator(SECICI.yeniUrunPaketeEkle).click();
      await sayfa.locator(`${SECICI.paketUrunlerListe}:not([hidden])`).waitFor({ state: 'visible' });

      const paketListeMetin = (await sayfa.locator(SECICI.paketUrunlerListe).textContent()) || '';
      assert.ok(paketListeMetin.includes('9901'), `Pakette 9901 görünmedi: ${paketListeMetin}`);

      const indirDugme = sayfa.locator(SECICI.paketIndirDugme);
      assert.equal(await indirDugme.isEnabled(), true, 'Paketi indir düğmesi etkin değil');

      const indirmeSozu = sayfa.waitForEvent('download');
      await indirDugme.click();
      const indirme = await indirmeSozu;
      const dosyaYolu = await indirme.path();
      assert.ok(dosyaYolu, 'İndirilen paket dosyası kaydedilmedi');

      const paket = JSON.parse(fs.readFileSync(dosyaYolu, 'utf8'));
      const dogrulama = urunPaketiDogrula(
        paket,
        KATALOG.map((u) => u.kod)
      );
      assert.equal(
        dogrulama.tamam,
        true,
        `İndirilen paket doğrulanamadı: ${dogrulama.hatalar.join(' | ')}`
      );
      assert.equal(paket.urunler.length, 1);
      assert.equal(paket.urunler[0].kod, '9901');
    },
  },

  // (v) Renk seçmeden "Koliye ekle": üç üründe de koli değişmez, uyarı çıkar, odak ilk + düğmesine gider
  {
    ad: 'v-bos-ekleme-uyarisi',
    async calistir({ adres, sayfa }) {
      for (const kod of ['330', '1001-1', '075']) {
        const urun = KATALOG.find((u) => u.kod === kod);
        const ilkRenk = renkAdi(urun.renkler[0], 'tr');
        for (const boyut of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
          await sayfa.goto('about:blank');
          await sayfa.setViewportSize(boyut);
          await urunPenceresiAc(sayfa, adres, kod);
          const uyari = sayfa.locator('#duvar-dialog-uyari');
          assert.equal(await uyari.getAttribute('role'), 'status');
          assert.equal(await uyari.textContent(), '');

          await sayfa.locator(SECICI.dialogEkle).click();
          assert.equal(await uyari.textContent(), 'Önce renk ve seri seçin');
          assert.equal(await koliSayisi(sayfa), '0', `${kod}: boş ekleme koliyi değiştirdi`);
          assert.equal(
            await sayfa.evaluate(() => document.activeElement?.getAttribute('aria-label')),
            `${ilkRenk} +1`,
            `${kod}: odak ilk + düğmesine gitmedi`
          );
          assert.equal((await sayfa.locator(SECICI.dialogEkle).textContent())?.trim(), 'Koliye ekle');
          await axeDenetle(sayfa, `${kod} boş ekleme uyarısı`);

          // Seçim yapılınca uyarı gider, ürün ilk renginden 1 seriyle koliye girer
          await sayfa.keyboard.press('Enter');
          assert.equal(await uyari.textContent(), '');
          await sayfa.locator(SECICI.dialogEkle).click();
          assert.equal(await koliSayisi(sayfa), '1', `${kod}: koliye girmedi`);
          assert.equal(
            await sayfa.locator(`${SECICI.dialog} .duvar-sayac .sayac-girdi`).first().inputValue(),
            '1',
            `${kod}: ilk renge 1 seri girmedi`
          );

          // Kolideki ürünün renkleri sıfırlanıp basılırsa ürün koliden çıkar
          await sayfa.locator(`${SECICI.dialog} .duvar-sayac .sayac-dugme`).first().click();
          await sayfa.locator(SECICI.dialogEkle).click();
          assert.equal(await koliSayisi(sayfa), '0', `${kod}: koliden çıkmadı`);
          assert.equal(
            (await sayfa.locator(SECICI.dialogEkle).textContent())?.trim(),
            'Koliden çıkarıldı'
          );
          assert.equal(await uyari.textContent(), '');
        }
      }
    },
  },

  // (w) Fişte sil + geri al: sıra, seri, alıcı bilgisi ve fiş numarası geri gelir
  {
    ad: 'w-sil-geri-al',
    async calistir({ adres, sayfa }) {
      const koli = [
        { id: 'body', renk: 'siyah', seri: 2 },
        { id: 'body', renk: 'beyaz', seri: 1 },
        { id: 'bluz', renk: 'bordo', seri: 3 },
      ];
      await sayfa.goto(fisLinkiYap(koli, { taban: `${adres}/` }), { waitUntil: 'domcontentloaded' });
      await sayfa.locator(`${SECICI.koliListe}:not([hidden])`).waitFor({ state: 'visible' });
      const satirlar = () =>
        sayfa.locator(SECICI.koliSatir).evaluateAll((els) =>
          els.map((el) => `${el.dataset.koliAnahtar}:${el.querySelector('.koli-sayac span')?.textContent?.trim()}`)
        );
      const fisNoOku = async () => (await sayfa.locator(SECICI.koliFisNo).textContent())?.trim();
      const satir = (anahtar) => sayfa.locator(`[data-koli-anahtar="${anahtar}"]`);
      const geriAl = sayfa.locator('#koli-geri-al button');
      const hepsi = ['body::siyah:2', 'body::beyaz:1', 'bluz::bordo:3'];
      const fisNo = await fisNoOku();
      assert.ok(fisNoGecerli(fisNo), `Geçersiz fiş no: ${fisNo}`);
      assert.deepEqual(await satirlar(), hepsi);

      // Alıcı bilgisi girilir; son satır silinip geri alınınca aynı kalmalı
      await sayfa.locator('#alici-firma').fill('Deneme Tekstil');
      await sayfa.locator('#alici-sehir').fill('İzmir');
      await sayfa.locator('#alici-teslimat').selectOption('Kargo');
      await sayfa.locator('#alici-not').fill('Sabah teslim');

      // Ortadaki satır eski yerine döner
      await satir('body::beyaz').locator('.koli-sil-dugme').click();
      await geriAl.waitFor({ state: 'visible' });
      assert.deepEqual(await satirlar(), ['body::siyah:2', 'bluz::bordo:3']);
      assert.ok(
        await sayfa.evaluate(() => document.activeElement?.classList.contains('koli-sil-dugme')),
        'Silince odak listede kalmadı'
      );
      const boy = await geriAl.evaluate((el) => el.getBoundingClientRect().height);
      assert.ok(boy >= 44, `Geri al düğmesi ${boy}px`);
      await axeDenetle(sayfa, 'geri al bildirimi');
      await geriAl.click();
      assert.deepEqual(await satirlar(), hepsi);

      // Arka arkaya silmede son silinen geri gelir
      await satir('body::siyah').locator('.koli-sil-dugme').click();
      await satir('body::beyaz').locator('.koli-sil-dugme').click();
      await geriAl.click();
      assert.deepEqual(await satirlar(), ['body::beyaz:1', 'bluz::bordo:3']);

      // Koli tamamen boşalıp geri alınınca fiş numarası aynı kalır, yenilemede de durur
      await satir('bluz::bordo').locator('.koli-sil-dugme').click();
      await satir('body::beyaz').locator('.koli-sil-dugme').click();
      await sayfa.locator(`${SECICI.koliBos}:not([hidden])`).waitFor({ state: 'visible' });
      await geriAl.click();
      assert.deepEqual(await satirlar(), ['body::beyaz:1']);
      assert.equal(await fisNoOku(), fisNo, 'Geri alınca fiş no değişti');
      assert.equal(await sayfa.locator('#alici-firma').inputValue(), 'Deneme Tekstil');
      assert.equal(await sayfa.locator('#alici-sehir').inputValue(), 'İzmir');
      assert.equal(await sayfa.locator('#alici-teslimat').inputValue(), 'Kargo');
      assert.equal(await sayfa.locator('#alici-not').inputValue(), 'Sabah teslim');
      assert.equal(
        await sayfa.locator('.alici-bilgi-form').isVisible(),
        true,
        'Geri alınca alıcı bilgisi formu görünmedi'
      );
      const metin = waMesajiniCoz(await sayfa.locator(SECICI.koliWhatsapp).getAttribute('href'));
      assert.ok(metin.includes(`Sipariş no: ${fisNo}`), 'Mesajda eski fiş no yok');
      for (const parca of ['Firma: Deneme Tekstil', 'Şehir: İzmir', 'Teslimat: Kargo', 'Not: Sabah teslim']) {
        assert.ok(metin.includes(parca), `Geri alınan mesajda "${parca}" yok`);
      }
      await sayfa.reload({ waitUntil: 'domcontentloaded' });
      await sayfa.locator(`${SECICI.koliListe}:not([hidden])`).waitFor({ state: 'visible' });
      assert.equal(await fisNoOku(), fisNo, 'Yenileyince fiş no değişti');

      // Süre dolunca bildirim kapanır, satır silinmiş kalır
      await sayfa.locator(SECICI.koliSilDugme).first().click();
      await geriAl.waitFor({ state: 'visible' });
      await sayfa.mouse.move(5, 5);
      await geriAl.waitFor({ state: 'hidden', timeout: 12000 });
      assert.equal(await sayfa.locator(SECICI.koliBos).isVisible(), true);
    },
  },

  // (x) Bulunamayan kod WhatsApp'tan sorulur; bağlantıya tıklanmaz, yalnız hedefi okunur
  {
    ad: 'x-bulunamayan-kod-whatsapp',
    async calistir({ adres, sayfa }) {
      const sor = sayfa.locator('#duvar-bos-sor');
      await sayfa.goto(`${adres}/#ana-sayfa`, { waitUntil: 'domcontentloaded' });
      await acilisBitsin(sayfa);
      await sayfa.locator(SECICI.anaKodAramaGirdi).fill('9999');
      await sayfa.locator(SECICI.anaKodAramaGirdi).press('Enter');
      await sor.waitFor({ state: 'visible' });
      const beklenen = (kod) => `Merhaba, sitede "${kod}" aradım ama bulamadım. Bu model var mı?`;
      assert.equal(waMesajiniCoz(await sor.getAttribute('href')), beklenen('9999'));
      assert.match(await sor.getAttribute('href'), /^https:\/\/wa\.me\/\d{10,15}\?text=/);

      // Öneri kutusunda da var; bağlantıyı bozacak ve uzun metin güvenli
      const arama = sayfa.locator(SECICI.duvarArama);
      await arama.fill('zq&x=1#%');
      assert.equal(
        waMesajiniCoz(await sayfa.locator('.duvar-oneri-sor').getAttribute('href')),
        beklenen('zq&x=1#%')
      );
      await arama.fill(`zq${'9'.repeat(300)}`);
      assert.equal(waMesajiniCoz(await sor.getAttribute('href')), beklenen(`zq${'9'.repeat(58)}`));

      // Model var ama süzgeç gizliyorsa satıcıya sordurmaz
      await arama.fill('330');
      await arama.press('Escape');
      await sayfa.locator('.duvar-kat-dugme[data-kategori="tayt"]').click();
      await sayfa.locator(`${SECICI.duvarBos}:not([hidden])`).waitFor({ state: 'visible' });
      assert.equal(await sor.isVisible(), false);
    },
  },

  // (y) Kod+renk ve renk+model araması; yabancı dilde ekrandaki adla da bulur
  {
    ad: 'y-kelimeli-arama',
    async calistir({ adres, sayfa }) {
      const ara = async (metin) => {
        await sayfa.locator(SECICI.duvarArama).fill(metin);
        return sayfa.locator('.duvar-kart-kod').allTextContents();
      };
      const urunBulKod = (kod) => KATALOG.find((u) => u.kod === kod.trim());

      await sayfa.goto(`${adres}/#katalog`, { waitUntil: 'domcontentloaded' });
      await sayfa.locator('.duvar-kart').first().waitFor({ state: 'visible' });

      const siyah = await ara('330 siyah');
      assert.equal(siyah[0], '330');
      for (const kod of siyah) assert.match(kod, /^330/);
      assert.deepEqual(await ara('siyah 330'), siyah);

      const bordo = await ara('bordo body');
      assert.ok(bordo.length > 0, '"bordo body" sonuç vermedi');
      for (const kod of bordo) {
        const u = urunBulKod(kod);
        assert.ok(u.renkler.some((r) => /bordo/i.test(renkAdi(r, 'tr'))), `${kod} bordo değil`);
        assert.ok(u.kategori === 'body' || /body/i.test(u.ad), `${kod} body değil`);
      }
      assert.deepEqual(await ara('330 zzz'), []);

      await sayfa.locator('#ust-cubuk .dil-dugme[data-dil="en"]').click();
      const siyahBody = await ara('black body');
      assert.ok(siyahBody.length > 0, '"black body" sonuç vermedi');
      for (const kod of siyahBody) {
        assert.ok(urunBulKod(kod).renkler.some((r) => /black/i.test(renkAdi(r, 'en'))), kod);
      }
    },
  },

  // (z) EN/RU/AR: katalog, pencere ve fişte Türkçe kalmaz; satıcıya giden mesaj Türkçe kalır
  {
    ad: 'z-uc-dil-urun-adlari',
    async calistir({ adres, yeniBaglamAc }) {
      const urun = KATALOG.find((u) => u.kod === '330');
      for (const [dil, genislik] of [['en', 1440], ['ru', 320], ['ar', 390]]) {
        const { sayfa } = await yeniBaglamAc({ viewport: { width: genislik, height: 844 } });
        // Pencere Türkçe açılır, seçim yapılır, sonra dil değişir: pencere de çevrilir, seçim kalır
        await urunPenceresiAc(sayfa, adres, '330');
        await renkArtir(sayfa, 'Siyah', 2);
        await sayfa.evaluate(
          (d) => document.querySelector(`.dil-dugme[data-dil="${d}"]`).click(),
          dil
        );
        await sayfa.waitForFunction((d) => document.documentElement.lang === d, dil);
        assert.equal(await sayfa.locator(SECICI.dialogAcik).count(), 1, `${dil}: pencere kapandı`);
        assert.equal(
          (await sayfa.locator('#duvar-dialog-baslik').textContent())?.trim(),
          urunAdi(urun, dil)
        );
        assert.equal(
          (await sayfa.locator('#duvar-dialog-kategori').textContent())?.trim(),
          kategoriAdi(urun.kategori, dil)
        );
        for (const bolum of [SECICI.dialog, SECICI.sayfaKatalog]) {
          assert.deepEqual(await turkceKalanlar(sayfa, bolum), [], `${dil} ${bolum} Türkçe kalmış`);
        }
        await tasmaYok(sayfa, `${dil} pencere`);

        await sayfa.locator(SECICI.dialogEkle).click();
        await pencereKapat(sayfa);
        // Dar ekranda üst koli düğmesi yok; sayfaya adresle geçilir
        await sayfa.evaluate(() => {
          window.location.hash = '#siparis';
        });
        const satir = sayfa.locator('[data-koli-anahtar="body::siyah"]');
        await satir.waitFor({ state: 'visible' });
        assert.ok((await satir.textContent()).includes(renkAdi('siyah', dil)), `${dil}: fişte renk çevrilmedi`);
        assert.deepEqual(await turkceKalanlar(sayfa, SECICI.koliListe), [], `${dil} fiş satırları`);
        await tasmaYok(sayfa, `${dil} fiş`);

        const metin = waMesajiniCoz(await sayfa.locator(SECICI.koliWhatsapp).getAttribute('href'));
        for (const parca of [urun.ad, 'Siyah', '2 seri', '16 parça', 'TOPLAM:', 'Sipariş no:']) {
          assert.ok(metin.includes(parca), `${dil}: mesajda "${parca}" yok:\n${metin}`);
        }
        assert.ok(!metin.includes(urunAdi(urun, dil)), `${dil}: mesaja çevrilmiş ad girdi`);
      }
    },
  },

  // (aa) Askı: parça gerçek fotoğrafla açılır, 3D istenince gelir; katalogdaki "Askıda gör" 3D açar
  {
    ad: 'aa-aski-gercek-foto',
    async calistir({ adres, sayfa, yeniBaglamAc }) {
      await sayfa.goto(`${adres}/#aski`, { waitUntil: 'domcontentloaded' });
      await sayfa.locator('#rail-yukleme-isaret').waitFor({ state: 'hidden', timeout: 60000 });
      await sayfa.waitForFunction(() => document.querySelector('#rail-hud-foto')?.naturalWidth > 0);
      await sayfa.locator('#rail-hud-cta').click();

      const foto = sayfa.locator('#detail-foto-kutu');
      const not3d = sayfa.locator('#detail-3d-not');
      await foto.waitFor({ state: 'visible' });
      await sayfa.waitForFunction(() => document.querySelector('#detail-foto-img')?.naturalWidth > 0);
      assert.equal(await sayfa.locator('.detail-gorunum-secim button').first().getAttribute('id'), 'detail-mod-foto');
      assert.equal(await sayfa.locator('#detail-mod-foto').getAttribute('aria-pressed'), 'true');
      assert.equal(await not3d.isVisible(), false);
      await axeDenetle(sayfa, 'askı ayrıntısı');

      await sayfa.locator('#detail-mod-3d').click();
      await foto.waitFor({ state: 'hidden' });
      assert.equal((await not3d.textContent())?.trim(), '3D görünüm temsilidir');
      assert.equal(await not3d.isVisible(), true);

      // Açık ayrıntı dil değişince çevrilir
      await sayfa.locator('#ust-cubuk .dil-dugme[data-dil="en"]').click();
      const kod = (await sayfa.locator('#detail-code').textContent())?.trim();
      assert.equal(
        (await sayfa.locator('#detail-title').textContent())?.trim(),
        urunAdi(KATALOG.find((u) => u.kod === kod), 'en')
      );
      assert.deepEqual(await turkceKalanlar(sayfa, '#rail-stage'), []);

      // Esc ve "Askıya dön" ayrıntıdan listeye döndürür
      await sayfa.keyboard.press('Escape');
      await sayfa.locator('#detail-panel').waitFor({ state: 'hidden' });
      assert.equal(await sayfa.locator('#rail-back-btn').isVisible(), false);
      await sayfa.locator('#rail-hud-cta').click();
      await sayfa.locator('#detail-foto-kutu').waitFor({ state: 'visible' });
      await sayfa.locator('#rail-back-btn').click();
      await sayfa.locator('#detail-panel').waitFor({ state: 'hidden' });
      assert.equal(await sayfa.locator('#rail-hud-cta').isVisible(), true);

      const { sayfa: ikinci } = await yeniBaglamAc();
      await urunPenceresiAc(ikinci, adres, '330');
      await ikinci.locator('#duvar-dialog-3d').click();
      await ikinci.locator('#detail-panel').waitFor({ state: 'visible', timeout: 60000 });
      assert.equal(await ikinci.locator('#detail-mod-3d').getAttribute('aria-pressed'), 'true');
      assert.equal(await ikinci.locator('#detail-foto-kutu').isVisible(), false);
      assert.equal((await ikinci.locator('#detail-code').textContent())?.trim(), '330');
    },
  },

  // (ab) Gezinme: üstte iki bağlantı, çekmecede "Diğer görünümler", kapakta tek ana kart; eski adresler açılır
  {
    ad: 'ab-sade-gezinme',
    async calistir({ adres, sayfa }) {
      await sayfa.goto(`${adres}/#ana-sayfa`, { waitUntil: 'domcontentloaded' });
      await acilisBitsin(sayfa);
      const hedefler = (secici) =>
        sayfa.locator(secici).evaluateAll((els) => els.map((el) => el.dataset.git));

      assert.deepEqual(await hedefler('.ust-hizli-nav [data-git]'), ['katalog', 'siparis']);
      assert.deepEqual(await hedefler('#sayfa-ana .kapak-eylem-kart[data-git]'), ['katalog']);
      assert.deepEqual(await hedefler('#sayfa-ana .kapak-bolum-link'), ['aski']);

      await sayfa.setViewportSize({ width: 390, height: 844 });
      await sayfa.locator('#cekmece-ac-dugme').click();
      const grup = sayfa.locator('#yan-cekmece .cekmece-grup');
      await grup.waitFor({ state: 'visible' });
      assert.deepEqual(await hedefler('.cekmece-menu > [data-git]'), ['ana-sayfa', 'katalog', 'siparis']);
      assert.deepEqual(await hedefler('.cekmece-grup [data-git]'), ['aski', 'toptan', 'kombin']);
      assert.equal((await sayfa.locator('#cekmece-grup-baslik').textContent())?.trim(), 'Diğer görünümler');
      await axeDenetle(sayfa, 'açık çekmece');
      await grup.locator('[data-git="toptan"]').click();
      await sayfa.locator('#sayfa-toptan:not([hidden])').waitFor({ state: 'visible' });

      for (const g of ['aski', 'kombin', 'toptan']) {
        await sayfa.goto('about:blank');
        await sayfa.goto(`${adres}/#${g}`, { waitUntil: 'domcontentloaded' });
        await sayfa.locator(`#sayfa-${g}:not([hidden])`).waitFor({ state: 'visible' });
      }
    },
  },

  // (ac) Toptan: tablo tam genişlik, 3D palet yalnız istenince yüklenir ve açılıp kapanır
  {
    ad: 'ac-toptan-palet',
    async calistir({ adres, sayfa, yeniBaglamAc }) {
      const ucBoyutIzle = (s) => {
        const istekler = [];
        s.on('request', (r) => {
          if (/\/(three|askida)[^/]*\.js|\.glb/.test(r.url())) istekler.push(r.url());
        });
        return istekler;
      };
      const oran = (s) =>
        s.evaluate(
          () =>
            document.querySelector('.toptan-masa-sarici').getBoundingClientRect().width / window.innerWidth
        );

      const istekler = ucBoyutIzle(sayfa);
      await sayfa.setViewportSize({ width: 1440, height: 900 });
      await sayfa.goto(`${adres}/#toptan`, { waitUntil: 'domcontentloaded' });
      await sayfa.locator('.toptan-satir').first().waitFor({ state: 'visible' });
      const dugme = sayfa.locator('#toptan-palet-dugme');
      assert.equal(await dugme.isVisible(), false, 'Boş kolide palet düğmesi görünmemeli');
      const tabloUst = () => sayfa.locator('.toptan-tablo').evaluate((el) => el.getBoundingClientRect().top);
      const tabloBaslangic = await tabloUst();

      await sayfa.locator('.toptan-hucre').first().click();
      await dugme.waitFor({ state: 'visible' });
      assert.ok(
        Math.abs((await tabloUst()) - tabloBaslangic) < 1,
        'Palet düğmesi belirince tablo kaydı'
      );
      assert.equal(await dugme.getAttribute('aria-pressed'), 'false');
      assert.ok((await oran(sayfa)) > 0.95, 'Palet kapalıyken tablo tam genişlikte değil');
      await axeDenetle(sayfa, 'toptan masası');
      assert.deepEqual(istekler, [], 'Palet açılmadan 3D yüklendi');

      const acikBekle = () =>
        sayfa.waitForFunction(
          () =>
            document.querySelector('.toptan-duzen.palet-acik') &&
            document.querySelector('#sahne').classList.contains('gorunur'),
          null,
          { timeout: 60000 }
        );
      await dugme.click();
      await acikBekle();
      assert.equal(await dugme.getAttribute('aria-pressed'), 'true');
      assert.ok(istekler.length > 0, 'Palet açılınca 3D yüklenmedi');
      assert.ok((await oran(sayfa)) < 0.8, 'Palet sütunu açılmadı');

      await dugme.click();
      assert.equal(await dugme.getAttribute('aria-pressed'), 'false');
      assert.ok((await oran(sayfa)) > 0.95, 'Palet kapanınca boş sütun kaldı');

      // Açıkken çıkıp dönünce boş sütun kalmaz, düğme yeniden açar
      await dugme.click();
      await acikBekle();
      await sayfa.evaluate(() => {
        window.location.hash = '#katalog';
      });
      await sayfa.locator(`${SECICI.sayfaKatalog}:not([hidden])`).waitFor({ state: 'visible' });
      await sayfa.goBack();
      await sayfa.locator('#sayfa-toptan:not([hidden])').waitFor({ state: 'visible' });
      assert.equal(await dugme.getAttribute('aria-pressed'), 'false');
      assert.ok((await oran(sayfa)) > 0.95, 'Dönünce boş sütun kaldı');
      await dugme.click();
      await acikBekle();

      // Ekran daralınca palet kapanır, boş sütun kalmaz; genişleyince kapalı kalır
      await sayfa.setViewportSize({ width: 900, height: 900 });
      await sayfa.waitForFunction(() => !document.querySelector('.toptan-duzen.palet-acik'));
      assert.equal(await dugme.getAttribute('aria-pressed'), 'false');
      assert.equal(await dugme.isVisible(), false, 'Dar ekranda palet düğmesi görünmemeli');
      assert.ok((await oran(sayfa)) > 0.95, 'Ekran daralınca boş sütun kaldı');
      await sayfa.setViewportSize({ width: 1440, height: 900 });
      await dugme.waitFor({ state: 'visible' });
      assert.equal(await dugme.getAttribute('aria-pressed'), 'false', 'Genişleyince palet kendiliğinden açıldı');

      // Koli boşalınca palet kapanır ve düğme kaybolur
      await dugme.click();
      await acikBekle();
      await sayfa.locator('#toptan-temizle').click();
      await sayfa.locator('#toptan-temizle').click();
      await sayfa.waitForFunction(() => !document.querySelector('.toptan-duzen.palet-acik'));
      assert.equal(await dugme.getAttribute('aria-pressed'), 'false');
      assert.equal(await dugme.isVisible(), false, 'Boş kolide palet düğmesi kaldı');
      assert.ok((await oran(sayfa)) > 0.95, 'Koli boşalınca boş sütun kaldı');
      assert.equal(await sayfa.locator('#sahne').evaluate((el) => el.classList.contains('gorunur')), false);

      const { sayfa: telefon } = await yeniBaglamAc({ viewport: { width: 390, height: 844 } });
      const telefonIstek = ucBoyutIzle(telefon);
      await telefon.goto(`${adres}/#toptan`, { waitUntil: 'domcontentloaded' });
      await telefon.locator('.toptan-hucre').first().click();
      await telefon.waitForFunction(() => document.querySelector('#toptan-sahne-seri')?.textContent === '1');
      assert.equal(await telefon.locator('#toptan-palet-dugme').isVisible(), false);
      assert.equal(await telefon.locator('#toptan-sahne-seri').isVisible(), true, 'Mobil sayı şeridi yok');
      assert.deepEqual(telefonIstek, [], 'Mobilde 3D yüklendi');
      await tasmaYok(telefon, 'toptan 390');
    },
  },

  // (ad) Olmayan adres: markalı 404 sayfası her derinlikte çalışır
  {
    ad: 'ad-bulunamadi-sayfasi',
    beklenen404: /\/(kotu\/adres\/x|olmayan)$/,
    async calistir({ adres, sayfa }) {
      for (const yol of ['/olmayan', '/kotu/adres/x']) {
        const yanit = await sayfa.goto(`${adres}${yol}`, { waitUntil: 'load' });
        assert.equal(yanit?.status(), 404);
        await sayfa.getByRole('heading', { name: 'Sayfa bulunamadı' }).waitFor({ state: 'visible' });
        assert.ok(
          await sayfa.evaluate(() => [...document.styleSheets].some((s) => s.href?.endsWith('/u.css') && s.cssRules.length)),
          `${yol}: stil yüklenmedi`
        );
        assert.match(await sayfa.locator('meta[name="robots"]').getAttribute('content'), /noindex/);
        await axeDenetle(sayfa, yol);
        for (const width of GENISLIKLER) {
          await sayfa.setViewportSize({ width, height: 800 });
          await tasmaYok(sayfa, `${yol} ${width}`);
        }
      }
      const wa = await sayfa.getByRole('link', { name: "WhatsApp'tan sor" }).getAttribute('href');
      assert.match(wa, /^https:\/\/wa\.me\/\d{10,15}/);
      assert.equal(await sayfa.getByRole('link', { name: 'Ana sayfa' }).getAttribute('href'), '/');
      await sayfa.getByRole('link', { name: 'Kataloğa git' }).click();
      await sayfa.locator(`${SECICI.sayfaKatalog}:not([hidden])`).waitFor({ state: 'visible' });
    },
  },

  // (ae) Askı ayrıntısındaki renk kareleri masaüstünde 44px dokunma hedefidir
  {
    ad: 'ae-aski-renk-kareleri',
    async calistir({ adres, sayfa }) {
      await sayfa.setViewportSize({ width: 1440, height: 900 });
      await sayfa.goto(`${adres}/#aski`, { waitUntil: 'domcontentloaded' });
      await sayfa.locator('#rail-yukleme-isaret').waitFor({ state: 'hidden', timeout: 60000 });
      await sayfa.locator('#rail-hud-cta').click();
      await sayfa.locator('#detail-foto-kutu').waitFor({ state: 'visible' });
      const kutular = await sayfa.locator('#detail-swatches .renk-dugme').evaluateAll((els) =>
        els.map((el) => {
          const r = el.getBoundingClientRect();
          return { genislik: r.width, yukseklik: r.height };
        })
      );
      assert.ok(kutular.length > 0, 'Askı ayrıntısında renk karesi yok');
      for (const k of kutular) {
        assert.ok(k.genislik >= 44, `Renk karesi genişliği ${k.genislik}px`);
        assert.ok(k.yukseklik >= 44, `Renk karesi yüksekliği ${k.yukseklik}px`);
      }
      await tasmaYok(sayfa, 'askı ayrıntısı 1440');
    },
  },

  // (af) Kolideki ürün sıfırlanıp "Koliye ekle"ye basılınca düğme dört dilde "koliden çıkarıldı" der
  {
    ad: 'af-koliden-cikarma-dort-dil',
    async calistir({ adres, yeniBaglamAc }) {
      const metin = {
        tr: { ekle: 'Koliye ekle', eklendi: 'Koliye eklendi', cikti: 'Koliden çıkarıldı' },
        en: { ekle: 'Add to box', eklendi: 'Added to box', cikti: 'Removed from box' },
        ru: { ekle: 'Добавить в коробку', eklendi: 'Добавлено в коробку', cikti: 'Удалено из коробки' },
        ar: { ekle: 'أضف إلى الكرتون', eklendi: 'تمت الإضافة إلى الكرتون', cikti: 'تمت الإزالة من الكرتون' },
      };
      for (const dil of ['tr', 'en', 'ru', 'ar']) {
        const { sayfa } = await yeniBaglamAc({ viewport: { width: 390, height: 844 } });
        await urunPenceresiAc(sayfa, adres, '330', `?lang=${dil}`);
        await sayfa.waitForFunction((d) => document.documentElement.lang === d, dil);
        const ekle = sayfa.locator(SECICI.dialogEkle);
        assert.equal((await ekle.textContent())?.trim(), metin[dil].ekle, `${dil}: düğme başta`);

        const satir = sayfa.locator('#duvar-dialog-renk-matris .duvar-renk-satir').first();
        await satir.locator('.duvar-sayac .sayac-dugme').last().click();
        await ekle.click();
        assert.equal((await ekle.textContent())?.trim(), metin[dil].eklendi, `${dil}: eklenince`);
        assert.equal(await koliSayisi(sayfa), '1', `${dil}: koliye eklenmedi`);

        await satir.locator('.duvar-sayac .sayac-dugme').first().click();
        await ekle.click();
        assert.equal((await ekle.textContent())?.trim(), metin[dil].cikti, `${dil}: çıkarılınca`);
        assert.equal(await koliSayisi(sayfa), '0', `${dil}: koliden çıkmadı`);
        assert.equal((await sayfa.locator('#duvar-dialog-uyari').textContent())?.trim(), '', `${dil}: uyarı çıktı`);
      }
    },
  },

  // (ag) Toptan sayaç birimleri sayıya ve dile göre tekil/çoğul doğru yazılır
  {
    ad: 'ag-toptan-birim-dil',
    async calistir({ adres, sayfa }) {
      const sayiBekle = (secici, deger) =>
        sayfa.waitForFunction(
          ({ s, d }) => document.querySelector(s)?.textContent?.trim() === d,
          { s: secici, d: String(deger) }
        );
      const birimleriDenetle = async (dil, beklenen) => {
        await sayfa.waitForFunction((d) => document.documentElement.lang === d, dil);
        const metinler = await sayfa
          .locator('#sayfa-toptan [data-toptan-birim]')
          .evaluateAll((els) => els.map((el) => `${el.dataset.toptanBirim}:${el.textContent.trim()}`));
        assert.equal(metinler.length, 5, `${dil}: toptan birim etiketi sayısı`);
        for (const [tur, beklenenMetin] of Object.entries(beklenen)) {
          const bulunan = metinler
            .filter((m) => m.startsWith(`${tur}:`))
            .map((m) => m.slice(tur.length + 1));
          assert.ok(bulunan.length >= 1, `${dil}: ${tur} etiketi yok`);
          for (const metin of bulunan) {
            assert.equal(metin, beklenenMetin, `${dil} ${tur}: ${metin}`);
          }
        }
      };
      const dilSec = async (dil) => {
        await sayfa.locator(`#ust-cubuk .dil-dugme[data-dil="${dil}"]`).click();
        await sayfa.waitForFunction((d) => document.documentElement.lang === d, dil);
      };

      await sayfa.setViewportSize({ width: 1440, height: 900 });
      await sayfa.goto(`${adres}/#toptan`, { waitUntil: 'domcontentloaded' });
      await sayfa.locator('.toptan-satir').first().waitFor({ state: 'visible' });

      // Boş koli: sıfır biçimi
      await sayfa.waitForFunction(() => document.querySelectorAll('#sayfa-toptan [data-toptan-birim]').length === 5);
      await dilSec('en');
      await birimleriDenetle('en', { seri: 'runs', parca: 'pieces', model: 'styles' });
      await dilSec('ru');
      await birimleriDenetle('ru', { seri: 'серий', parca: 'шт.', model: 'моделей' });

      // 1 seri, 1 model: tekil
      await sayfa.locator('.toptan-satir').first().locator('.toptan-hucre').first().click();
      await sayiBekle('#toptan-sahne-seri', 1);
      await sayiBekle('#toptan-model-sayi', 1);
      const parca1 = Number((await sayfa.locator('#toptan-sahne-parca').textContent())?.trim());
      assert.ok(parca1 > 1, `Tek seri parça sayısı beklenmedik: ${parca1}`);
      await birimleriDenetle('ru', { seri: 'серия', parca: 'шт.', model: 'модель' });
      await dilSec('en');
      await birimleriDenetle('en', { seri: 'run', parca: 'pieces', model: 'style' });

      // 2 seri, 1 model
      await sayfa.locator('.toptan-satir').first().locator('.toptan-hucre').first().click();
      await sayiBekle('#toptan-sahne-seri', 2);
      await birimleriDenetle('en', { seri: 'runs', parca: 'pieces', model: 'style' });

      // İkinci modelden bir seri: 3 seri, 2 model
      await sayfa.locator('.toptan-satir').nth(1).locator('.toptan-hucre').first().click();
      await sayiBekle('#toptan-sahne-seri', 3);
      await sayiBekle('#toptan-model-sayi', 2);
      await birimleriDenetle('en', { seri: 'runs', parca: 'pieces', model: 'styles' });
      await dilSec('ru');
      await birimleriDenetle('ru', { seri: 'серии', parca: 'шт.', model: 'модели' });

      // Temizle: 0'a döner, sıfır biçimi
      await sayfa.locator('#toptan-temizle').click();
      await sayfa.locator('#toptan-temizle').click();
      await sayiBekle('#toptan-sahne-seri', 0);
      await birimleriDenetle('ru', { seri: 'серий', parca: 'шт.', model: 'моделей' });

      // Arapça ve Türkçe etiketler sayıdan bağımsız kalır
      await dilSec('ar');
      await birimleriDenetle('ar', { seri: 'سيري', parca: 'قطعة', model: 'موديل' });
      await dilSec('tr');
      await birimleriDenetle('tr', { seri: 'seri', parca: 'parça', model: 'model' });
      await tasmaYok(sayfa, 'toptan 1440');
    },
  },

  // (ah) Beğeniler: kartla penceresi eş kalır, yenilemede durur, süzer, son beğeni kalkınca boş durum açıklar
  {
    ad: 'ah-begeniler',
    async calistir({ adres, sayfa }) {
      const kart = (kod) =>
        sayfa.locator('.duvar-kart', { has: sayfa.locator(`.duvar-kart-ac[aria-label^="${kod} "]`) });
      const sayi = async (n) =>
        sayfa.waitForFunction(
          (d) => document.querySelector('#duvar-begeni-sayi')?.textContent?.trim() === d,
          String(n)
        );
      await sayfa.goto(`${adres}/#katalog`, { waitUntil: 'domcontentloaded' });
      await acilisBitsin(sayfa);
      await kart('330').locator('.duvar-begeni').click();
      await sayi(1);
      assert.equal(await sayfa.locator(SECICI.dialogAcik).count(), 0, 'Kalp, ürün penceresini açtı');
      assert.equal(await kart('330').locator('.duvar-begeni').getAttribute('aria-pressed'), 'true');

      await urunPenceresiAc(sayfa, adres, '302');
      await sayfa.locator(`${SECICI.dialog} .duvar-begeni`).click();
      await sayi(2);
      await pencereKapat(sayfa);
      assert.equal(await kart('302').locator('.duvar-begeni').getAttribute('aria-pressed'), 'true');

      await sayfa.reload({ waitUntil: 'domcontentloaded' });
      await acilisBitsin(sayfa);
      await sayi(2);
      await sayfa.locator('#duvar-begeniler').click();
      await sayfa.waitForFunction(() => document.querySelectorAll('.duvar-kart').length === 2);
      await kart('330').locator('.duvar-begeni').click();
      await sayfa.waitForFunction(() => document.querySelectorAll('.duvar-kart').length === 1);
      const odak = await sayfa.evaluate(() => document.activeElement?.className || document.activeElement?.id);
      assert.match(String(odak), /duvar-begeni/, `Odak kayboldu: ${odak}`);
      await kart('302').locator('.duvar-begeni').click();
      await sayfa.locator(`${SECICI.duvarBos}:not([hidden])`).waitFor({ state: 'visible' });
      assert.match((await sayfa.locator(`${SECICI.duvarBos} p`).textContent()) || '', /Beğendiğiniz model yok/);
      await sayfa.locator('#duvar-temizle').click();
      await sayfa.waitForFunction(() => document.querySelectorAll('.duvar-kart').length > 2);
      await sayi(0);
    },
  },

  // (ai) Beğeni süzgeci açıkken ana sayfadan kod arama boş kalmaz
  {
    ad: 'ai-begeni-acikken-arama',
    async calistir({ adres, sayfa }) {
      await sayfa.goto(`${adres}/#katalog`, { waitUntil: 'domcontentloaded' });
      await acilisBitsin(sayfa);
      await sayfa.locator('#duvar-begeniler').click();
      await sayfa.locator(`${SECICI.duvarBos}:not([hidden])`).waitFor({ state: 'visible' });
      await sayfa.evaluate(() => { window.location.hash = '#ana-sayfa'; });
      await sayfa.locator(SECICI.anaKodAramaGirdi).fill('330');
      await sayfa.locator(SECICI.anaKodAramaGirdi).press('Enter');
      await sayfa.locator(SECICI.dialogAcik).waitFor({ state: 'visible' });
      assert.equal((await sayfa.locator(SECICI.dialogKod).textContent())?.trim(), '330');
      assert.equal(await sayfa.locator('#duvar-begeniler').getAttribute('aria-pressed'), 'false');

      // Hızlı filtre de beğeni süzgecini kapatır
      await pencereKapat(sayfa);
      await sayfa.locator('#duvar-begeniler').click();
      await sayfa.locator(`${SECICI.duvarBos}:not([hidden])`).waitFor({ state: 'visible' });
      await sayfa.locator(SECICI.duvarArama).focus();
      await sayfa.locator('.duvar-oneri-chip').first().click();
      await sayfa.waitForFunction(() => document.querySelectorAll('.duvar-kart').length > 0);
      assert.equal(await sayfa.locator('#duvar-begeniler').getAttribute('aria-pressed'), 'false');

      // Pencere açıkken liste yeniden çizilirse kapanışta odak kaybolmaz
      await sayfa.locator(SECICI.kartAc).first().click();
      await sayfa.locator(SECICI.dialogAcik).waitFor({ state: 'visible' });
      await sayfa.evaluate(() => document.querySelector('.dil-dugme[data-dil="en"]').click());
      await sayfa.waitForFunction(() => document.documentElement.lang === 'en');
      await pencereKapat(sayfa);
      assert.notEqual(await sayfa.evaluate(() => document.activeElement?.tagName), 'BODY', 'Odak kayboldu');
    },
  },

  // (an) Dar telefonda pencere üst çubuğundaki bütün düğmeler görünür kalır
  {
    ad: 'an-dar-telefon-pencere',
    async calistir({ adres, yeniBaglamAc }) {
      for (const width of [320, 360, 390]) {
        const { sayfa } = await yeniBaglamAc({ viewport: { width, height: 740 } });
        await urunPenceresiAc(sayfa, adres, '330');
        const tasan = await sayfa.evaluate(() => {
          const kutu = document.querySelector('#duvar-dialog').getBoundingClientRect();
          return [...document.querySelectorAll('.duvar-dialog-ust-cubuk button')]
            .map((b) => ({ ad: b.id || b.className, r: b.getBoundingClientRect() }))
            .filter(({ r }) => r.left < kutu.left || r.right > kutu.right || r.width < 44 || r.height < 44)
            .map(({ ad, r }) => `${ad} ${Math.round(r.left)}-${Math.round(r.right)} (${Math.round(r.width)}x${Math.round(r.height)})`);
        });
        assert.deepEqual(tasan, [], `${width}px üst çubuk`);
      }
    },
  },

  // (aj) Sıralama ve pencereden model sorma
  {
    ad: 'aj-siralama-ve-model-sor',
    async calistir({ adres, sayfa }) {
      await sayfa.goto(`${adres}/#katalog`, { waitUntil: 'domcontentloaded' });
      await acilisBitsin(sayfa);
      const kodlar = () =>
        sayfa.locator('.duvar-kart-ac').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label').split(' ')[0]));
      const ilkSira = await kodlar();
      await sayfa.locator('#duvar-sirala').selectOption('kod');
      const beklenen = KATALOG.map((u) => u.kod).sort((a, b) => a.localeCompare(b, 'tr', { numeric: true }));
      const kodSira = await kodlar();
      assert.ok(kodSira.length > 5);
      assert.deepEqual(kodSira, beklenen.slice(0, kodSira.length));
      await sayfa.locator('#duvar-sirala').selectOption('renk');
      const renkSayisi = new Map(KATALOG.map((u) => [u.kod, u.renkler.length]));
      const adetler = (await kodlar()).map((k) => renkSayisi.get(k));
      assert.deepEqual(adetler, [...adetler].sort((a, b) => b - a));

      // Sıra seçiliyken ilk kart doğru ürünü açar ve WhatsApp sorusu o ürünü yazar
      const ilkKod = (await kodlar())[0];
      await sayfa.locator(SECICI.kartAc).first().click();
      await sayfa.locator(SECICI.dialogAcik).waitFor({ state: 'visible' });
      assert.equal((await sayfa.locator(SECICI.dialogKod).textContent())?.trim(), ilkKod);
      const sor = () => sayfa.locator('#duvar-dialog-sor').getAttribute('href');
      assert.ok(waMesajiniCoz(await sor()).includes(`${ilkKod} —`));
      await sayfa.locator('#duvar-sonraki').click();
      const ikinci = (await sayfa.locator(SECICI.dialogKod).textContent())?.trim();
      assert.notEqual(ikinci, ilkKod);
      assert.ok(waMesajiniCoz(await sor()).includes(`${ikinci} —`));
      await sayfa.locator(SECICI.dialogKapat).click();
      await sayfa.locator('#duvar-sirala').selectOption('onerilen');
      assert.deepEqual(await kodlar(), ilkSira);
    },
  },

  // (ak) Basılabilir katalog: bütün modeller, yazdırma düğmesi, A4 çıktısı
  {
    ad: 'ak-yazdirilabilir-katalog',
    async calistir({ adres, sayfa }) {
      await sayfa.addInitScript(() => {
        window.__yazdir = 0;
        window.print = () => {
          window.__yuklenmemis = [...document.images].filter((g) => !g.complete || !g.naturalWidth).length;
          window.__yazdir += 1;
        };
      });
      await sayfa.goto(`${adres}/liste/`, { waitUntil: 'domcontentloaded' });
      const adresler = await sayfa.locator('main a[href*="u/"]').evaluateAll((els) => [
        ...new Set(els.map((e) => decodeURIComponent(new URL(e.href).pathname.split('/').at(-2)))),
      ]);
      assert.deepEqual(adresler.sort(), KATALOG.map((u) => u.kod).sort());
      await sayfa.getByRole('button', { name: /Yazdır/ }).click();
      await sayfa.waitForFunction(() => window.__yazdir === 1);
      assert.equal(await sayfa.evaluate(() => window.__yuklenmemis), 0, 'Yüklenmemiş görselle yazdırdı');
      const pdf = await sayfa.pdf({ format: 'A4' });
      const sayfaSayisi = (pdf.toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length;
      assert.ok(sayfaSayisi >= 3 && sayfaSayisi <= 12, `A4 sayfa sayısı: ${sayfaSayisi}`);
    },
  },

  // (al) Kategori sayfaları ve ürün sayfasındaki sayfa yolu
  {
    ad: 'al-kategori-sayfalari',
    async calistir({ adres, sayfa }) {
      const yollar = { body: 'body', ust: 'bluz', alt: 'pantolon', esofman: 'esofman', tayt: 'tayt', takim: 'takim', battal: 'buyuk-beden' };
      for (const [id, yol] of Object.entries(yollar)) {
        const yanit = await sayfa.goto(`${adres}/k/${yol}/`, { waitUntil: 'domcontentloaded' });
        assert.equal(yanit?.status(), 200, yol);
        const kodlar = await sayfa.locator('main a[href*="/u/"]').evaluateAll((els) => [
          ...new Set(els.map((e) => decodeURIComponent(new URL(e.href).pathname.split('/').at(-2)))),
        ]);
        const beklenen = KATALOG.filter((u) => u.kategori === id).map((u) => u.kod);
        assert.deepEqual(kodlar.sort(), beklenen.sort(), yol);
      }
      await sayfa.goto(`${adres}/u/330/`, { waitUntil: 'domcontentloaded' });
      await sayfa.getByRole('navigation', { name: 'Sayfa yolu' }).getByRole('link', { name: 'Body' }).click();
      await sayfa.waitForURL('**/k/body/');
      await sayfa.locator('main a[href*="/u/302/"]').first().click();
      await sayfa.waitForURL('**/u/302/');
    },
  },

  // (am) Rehber seçili dilin bölümüne açılır, sorular açılıp kapanır
  {
    ad: 'am-rehber-dort-dil',
    async calistir({ adres, sayfa }) {
      for (const dil of ['tr', 'en', 'ru', 'ar']) {
        await sayfa.goto(`${adres}/#siparis`, { waitUntil: 'domcontentloaded' });
        await acilisBitsin(sayfa);
        await sayfa.locator(`#ust-cubuk .dil-dugme[data-dil="${dil}"]`).click();
        await sayfa.waitForFunction((d) => document.documentElement.lang === d, dil);
        await sayfa.locator('.iletisim-gizlilik[href^="./rehber.html"]').click();
        await sayfa.waitForURL(`**/rehber.html#${dil}`);
        const bolum = sayfa.locator(`section#${dil}`);
        const ust = await bolum.evaluate((el) => el.getBoundingClientRect().top);
        assert.ok(ust < 400, `${dil}: bölüm görünür yerde değil (${ust}px)`);
        const soru = bolum.locator('details').first();
        await soru.locator('summary').click();
        assert.equal(await soru.evaluate((el) => el.open), true, dil);
      }
    },
  },
];
