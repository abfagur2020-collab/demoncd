import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import MARKA_VARSAYILAN, { MARKA } from '../marka.config.js';
import { AYAR } from '../src/ayar.js';
import { KATALOG } from '../src/urunler.js';
import markaEklentisi, { markaMetniUygula } from '../tools/vite-marka.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function dosyalariTopla(dizin) {
  const sonuc = [];
  for (const girdi of fs.readdirSync(dizin, { withFileTypes: true })) {
    const tamYol = path.join(dizin, girdi.name);
    if (girdi.isDirectory()) {
      sonuc.push(...dosyalariTopla(tamYol));
    } else if (/\.(js|mjs|css|html)$/i.test(girdi.name)) {
      sonuc.push(tamYol);
    }
  }
  return sonuc;
}

test('MARKA yapılandırması geçerli, telefon yalnız rakam ve yasal alanlar boş', () => {
  assert.equal(MARKA_VARSAYILAN, MARKA);
  assert.match(MARKA.telefon, /^\d+$/);
  assert.equal(MARKA.fisOnEk, 'NCD');
  assert.equal(MARKA.minimumSeri, 1);
  assert.equal(MARKA.atolye, false);
  assert.deepEqual(MARKA.renkler, { marka: '#6A1530', etiket: '#C9A87C' });
  for (const alan of ['unvan', 'mersis', 'vergiNo', 'kep', 'eposta']) {
    assert.equal(MARKA.yasal[alan], '', `yasal.${alan} boş olmalı`);
  }
});

test('AYAR nesnesi MARKA üzerinden birebir türetilir', () => {
  assert.equal(AYAR.telefon, MARKA.telefon);
  assert.equal(AYAR.telefonYazi, MARKA.telefonYazi);
  assert.equal(AYAR.telegram, MARKA.telegram);
  assert.equal(AYAR.instagram, MARKA.instagram);
  assert.equal(AYAR.adres, 'Beştelsiz Mah. 110. Sk. No: 12 B, Zeytinburnu / İstanbul');
  assert.equal(AYAR.harita, MARKA.harita);
  assert.equal(AYAR.siparisWebhook, '');
});

test('markaMetniUygula yer tutucuları değiştirir ve kaçış uygular', () => {
  const ozelMarka = {
    ad: 'A & B <"Marka"> \'Test\'',
    adres: { ilce: 'Zeytinburnu' },
  };
  assert.equal(
    markaMetniUygula('%MARKA.ad% / %MARKA.adres.ilce%', ozelMarka, { kacis: 'html' }),
    'A &amp; B &lt;&quot;Marka&quot;&gt; &#39;Test&#39; / Zeytinburnu',
  );
  assert.equal(
    markaMetniUygula('"%MARKA.ad%"', ozelMarka, { kacis: 'json' }),
    '"A & B \\u003c\\"Marka\\"> \'Test\'"',
  );
  assert.equal(
    markaMetniUygula('%MARKA.ad%', ozelMarka, { kacis: 'yok' }),
    'A & B <"Marka"> \'Test\'',
  );
});

test('markaMetniUygula bilinmeyen anahtarda anahtar adıyla hata fırlatır', () => {
  assert.throws(
    () => markaMetniUygula('Merhaba %MARKA.olmayanAnahtar%', MARKA),
    /MARKA\.olmayanAnahtar/,
  );
  assert.throws(
    () => markaMetniUygula('%MARKA.adres.olmayanAlt%', MARKA),
    /MARKA\.adres\.olmayanAlt/,
  );
  assert.throws(
    () => markaMetniUygula('%MARKA.adres%', MARKA),
    /MARKA\.adres/,
  );
  assert.throws(
    () => markaMetniUygula('%MARKA.toString%', MARKA),
    /MARKA\.toString/,
  );
});

test('transformIndexHtml sonrası index.html içinde yer tutucu kalmaz ve JSON-LD geçerlidir', () => {
  const hamHtml = fs.readFileSync(path.join(KOK, 'index.html'), 'utf8');
  const eklenti = markaEklentisi(MARKA);
  assert.equal(eklenti.transformIndexHtml.order, 'pre');

  const islenmis = eklenti.transformIndexHtml.handler(hamHtml);
  assert.ok(!/%MARKA[\w.]*%/.test(islenmis), 'HTML içinde %MARKA...% yer tutucusu kalmamalı');
  assert.ok(!islenmis.includes('%URUN_SAYISI%'), 'HTML içinde %URUN_SAYISI% kalmamalı');
  assert.ok(islenmis.includes(MARKA.ad));
  assert.ok(islenmis.includes(MARKA.telefonYazi));
  assert.ok(islenmis.includes(`${KATALOG.length} model`));

  const jsonLdEslesme = islenmis.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(jsonLdEslesme, 'JSON-LD bloğu bulunmalı');
  const veri = JSON.parse(jsonLdEslesme[1]);
  assert.equal(veri.name, MARKA.ad);
  assert.equal(veri.url, MARKA.siteAdresi);
  assert.equal(veri.address.addressLocality, MARKA.adres.ilce);
  assert.ok(!Object.hasOwn(veri, 'legalName'));
  assert.ok(!Object.hasOwn(veri, 'email'));

  const guvensizMarka = { ...MARKA, ad: 'Test </script><img src=x>' };
  const guvensizHtml = markaEklentisi(guvensizMarka).transformIndexHtml.handler(hamHtml);
  const guvensizJsonLd = guvensizHtml.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(guvensizJsonLd);
  assert.ok(!guvensizJsonLd[1].includes('</script>'));
  assert.ok(guvensizJsonLd[1].includes('\\u003c/script>'));
  assert.equal(JSON.parse(guvensizJsonLd[1]).name, guvensizMarka.ad);
});

test('src/ ve index.html içinde dayanaksız "aynı gün" ve "güvence" ifadeleri geçmez', () => {
  const hedefler = [path.join(KOK, 'index.html'), ...dosyalariTopla(path.join(KOK, 'src'))];
  for (const dosya of hedefler) {
    const icerik = fs.readFileSync(dosya, 'utf8').toLocaleLowerCase('tr-TR');
    const goreli = path.relative(KOK, dosya);
    assert.ok(!icerik.includes('aynı gün'), `Yasaklı ifade "aynı gün": ${goreli}`);
    assert.ok(!icerik.includes('güvence'), `Yasaklı ifade "güvence": ${goreli}`);
  }
});
