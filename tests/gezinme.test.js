import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DIL_SECENEKLERI, SOZLUKLER } from '../src/i18n.js';
import { DUKKAN_TIPLERI } from '../src/toptan.js';

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');

function parca(bas, son) {
  const ilk = html.indexOf(bas);
  assert.ok(ilk >= 0, `Bulunamadı: ${bas}`);
  return html.slice(ilk, html.indexOf(son, ilk));
}

const hedefler = (metin) => [...metin.matchAll(/data-git="([^"]+)"/g)].map((m) => m[1]);

const BOLUMLER = {
  'üst çubuk': parca('<header id="ust-cubuk"', '</header>'),
  çekmece: parca('<aside id="yan-cekmece"', '</aside>'),
  kapak: parca('<section id="sayfa-ana"', '</section>'),
  toptan: parca('<section id="sayfa-toptan"', '</section>'),
  kombin: parca('<section id="sayfa-kombin"', '</section>'),
};

test('üst çubukta yalnız Katalog ve Sipariş var, dil ve iletişim düğmeleri durur', () => {
  assert.deepEqual(hedefler(parca('<nav class="ust-hizli-nav"', '</nav>')), ['katalog', 'siparis']);
  const ust = BOLUMLER['üst çubuk'];
  assert.equal([...ust.matchAll(/data-dil="/g)].length, 4);
  assert.ok(ust.includes('id="ust-koli-dugme"'));
  assert.ok(ust.includes('data-whatsapp-baglanti'));
});

test('çekmecede askı, toptan ve kombin "Diğer görünümler" altında', () => {
  const menu = parca('<nav class="cekmece-menu"', '</nav>');
  const [ana, diger] = menu.split('data-i18n="nav.digerGorunumler"');
  assert.deepEqual(hedefler(ana), ['ana-sayfa', 'katalog', 'siparis']);
  assert.deepEqual(hedefler(diger), ['aski', 'toptan', 'kombin']);
});

test('kapakta tek ana kart katalog, askı ikincil bağlantı', () => {
  const kapak = BOLUMLER.kapak;
  assert.equal([...kapak.matchAll(/class="kapak-eylem-kart/g)].length, 1);
  assert.match(kapak, /class="kapak-eylem-kart kapak-eylem-ana" data-git="katalog"/);
  assert.match(kapak, /class="kapak-bolum-link" data-git="aski"/);
});

test('gezinme, toptan ve kombin bölümlerinde çevrilmemiş sabit yazı kalmaz', () => {
  const SERBEST = /^(TR|EN|RU|AR|COLLECTION|Instagram|Telegram|[\d()‹›\s]*|%MARKA\..*)$/;
  for (const [ad, ham] of Object.entries(BOLUMLER)) {
    const etiketler = [...ham.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<([a-z0-9]+)((?:\s+[\w-]+(?:="[^"]*")?)*)\s*\/?>([^<]*)/g)];
    for (const [, etiket, nitelik, ic] of etiketler) {
      const metin = ic.trim();
      if (!SERBEST.test(metin)) assert.match(nitelik, /data-i18n="/, `${ad}: <${etiket}> "${metin}"`);
      const aria = nitelik.match(/aria-label="([^"]*)"/)?.[1];
      if (aria) assert.match(nitelik, /data-i18n-aria="/, `${ad}: <${etiket}> aria "${aria}"`);
    }
    for (const [, anahtar] of ham.matchAll(/data-i18n(?:-aria|-placeholder|-title)?="([^"]+)"/g)) {
      for (const dil of DIL_SECENEKLERI) assert.ok(SOZLUKLER[dil][anahtar], `${dil}:${anahtar}`);
    }
  }
});

test('dükkân tiplerinin dört dilde adı var', () => {
  for (const { id } of DUKKAN_TIPLERI) {
    for (const dil of DIL_SECENEKLERI) assert.ok(SOZLUKLER[dil][`toptan.tip.${id}`], `${dil}:${id}`);
  }
});
