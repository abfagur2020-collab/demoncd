import test from 'node:test';
import assert from 'node:assert/strict';
import { MARKA } from '../marka.config.js';
import { KATALOG, TEMEL_KATALOG } from '../src/urunler.js';
import { kodCoz } from '../src/kodArama.js';
import { sonGelenler } from '../src/kaynak.js';
import { PAKET_SURUM, paketiUygula } from '../src/urunPaketi.js';
import { urunSayfasiYap, sitemapYap } from '../tools/vite-urun-sayfalari.mjs';
import { doluKategoriler } from '../tools/katalog-sayfalari.mjs';

test('geçerli ek ürünle birleşik katalog ürün, sayfa, sitemap ve kodCoz sonuçlarını doğru üretir', () => {
  const paket = {
    surum: PAKET_SURUM,
    urunler: [
      {
        kod: '9910',
        ad: 'Fitilli kayık yaka uzun kol bluz',
        kategori: 'ust',
        renkler: ['siyah', 'bordo'],
        seri: { S: 2, M: 2, L: 2 },
        eklenme: '2026-12-29',
      },
    ],
  };

  const { ekUrunler } = paketiUygula(paket, { ekUrunler: [], durum: {} });
  assert.equal(ekUrunler.length, 1);

  const kayit = ekUrunler[0];
  const ekUrun = {
    id: `k${kayit.kod}`,
    kod: kayit.kod,
    ad: kayit.ad,
    kisa: kayit.ad,
    kategori: kayit.kategori,
    renkler: kayit.renkler,
    seri: kayit.seri,
    foto: kayit.foto,
    kanal: kayit.kanal || '',
    aciklama: kayit.aciklama || '',
    eklenme: kayit.eklenme,
    durum: '',
  };

  const birlesikKatalog = [ekUrun, ...KATALOG];
  assert.equal(TEMEL_KATALOG.length, 54);
  assert.equal(birlesikKatalog.length, KATALOG.length + 1);
  assert.equal(new Set(birlesikKatalog.map((u) => u.kod)).size, birlesikKatalog.length);

  // Ürün sayfası isteğe bağlı alanlar (aciklama, kanal, detay, renk fotoğrafı) olmadan da üretilir
  const html = urunSayfasiYap(ekUrun, MARKA, { katalog: birlesikKatalog });
  assert.ok(html.includes(`<title>9910 ${ekUrun.ad} | ${MARKA.ad} toptan</title>`));
  assert.ok(html.includes('https://ncd-collection.vercel.app/u/9910/'));
  assert.ok(html.includes('href="../../#katalog?urun=9910">Renk ve seri seç</a>'));
  assert.ok(html.includes(`href="${MARKA.telegram}" rel="noopener noreferrer">Telegram'da gör</a>`));
  assert.ok(html.includes('<span class="u-renk-yok">fotoğraf yok</span>'));
  assert.equal(html.includes('class="u-aciklama"'), false);

  const ldEslesme = html.match(/<script type="application\/ld\+json">\n([\s\S]*?)\n\s*<\/script>/);
  assert.ok(ldEslesme);
  const ld = JSON.parse(ldEslesme[1]);
  assert.equal(ld.sku, '9910');
  assert.equal(Object.hasOwn(ld, 'offers'), false);

  // Sitemap birleşik katalog uzunluğu + 1 adres içerir
  const xml = sitemapYap(birlesikKatalog, MARKA);
  const adresler = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  // ana sayfa, rehber, yazdırılabilir katalog ve dolu kategoriler ürünlere eklenir
  assert.equal(adresler.length, birlesikKatalog.length + 3 + doluKategoriler(birlesikKatalog).length);
  assert.ok(adresler.includes('https://ncd-collection.vercel.app/u/9910/'));

  // kodCoz yeni ek ürünü birleşik katalogda bulur, temel katalogda bulmaz
  assert.equal(kodCoz('9910', birlesikKatalog)?.kod, '9910');
  assert.equal(kodCoz('kod 9910', birlesikKatalog)?.kod, '9910');
  assert.equal(kodCoz('9910', KATALOG), null);

  // Eklenme tarihi en güncel olan ek ürün sonGelenler başında yer alır
  assert.equal(sonGelenler(birlesikKatalog, 8)[0]?.kod, '9910');
});
