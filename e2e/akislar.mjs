// Uçtan uca test akışları (a–u). Ekran seçicileri en üstte SECICI sabitinde toplanır.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { KATALOG } from '../src/urunler.js';
import { fisLinkiYap } from '../src/siparis.js';
import { fisNoGecerli } from '../src/fisNo.js';
import { SON_ANAHTAR } from '../src/kaliciKoli.js';
import { urunPaketiDogrula } from '../src/urunPaketi.js';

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

        await sayfa.evaluate(AXE_KAYNAK);
        const sonuc = await sayfa.evaluate(() => window.axe.run());
        const ciddi = (sonuc.violations || []).filter(
          (v) => v.impact === 'serious' || v.impact === 'critical'
        );
        if (ciddi.length > 0) {
          const detay = ciddi
            .map((v) => `${v.id}[${v.impact}]: ${v.help} (${v.nodes?.length || 0} düğüm)`)
            .join(' | ');
          assert.fail(`axe-core ihlali (${hedef.ad}): ${detay}`);
        }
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

      await sayfa.evaluate(() => {
        window.location.hash = '#katalog';
      });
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
];
