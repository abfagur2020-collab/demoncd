// 404 sayfası: içerik, derlenmiş yollar ve yerel sunucunun 404 cevabı.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import MARKA from '../marka.config.js';
import { sunucuBaslat } from '../e2e/sunucu.mjs';
import markaEklentisi from '../tools/vite-marka.mjs';
import ayar from '../vite.config.js';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Gerçek ayarın girişi ve tabanıyla yalnız 404.html derlenir; diske yazılmaz.
async function dortYuzDortDerle() {
  const giris = ayar.build.rolldownOptions.input.dortYuzDort;
  assert.ok(giris, 'vite.config.js girişlerinde 404 sayfası olmalı');
  const sonuc = await build({
    root: KOK,
    configFile: false,
    logLevel: 'silent',
    base: ayar.base,
    plugins: [markaEklentisi(MARKA)],
    build: {
      write: false,
      outDir: path.join(os.tmpdir(), 'ncd-404-yazilmaz'),
      rolldownOptions: { input: { dortYuzDort: giris } },
    },
  });
  const sayfa = sonuc.output.find((dosya) => dosya.fileName === '404.html');
  assert.ok(sayfa, 'derleme kökte 404.html üretmeli');
  return String(sayfa.source);
}

test('derlenen 404.html markalı, betiksiz, dizine kapalı ve bütün yolları kökten başlar', async () => {
  const html = await dortYuzDortDerle();

  assert.ok(!/%[A-Z][\w.]*%/.test(html), 'yer tutucu kalmamalı');
  assert.ok(html.includes(MARKA.ad));
  assert.match(html, /<html lang="tr">/);
  assert.match(html, /<meta name="robots" content="noindex">/);
  assert.ok(!/<script\b/i.test(html), 'betik olmamalı');
  assert.ok(!html.includes('rel="canonical"'));
  assert.ok(!html.includes('·'));

  const yollar = [...html.matchAll(/\b(?:href|src)="([^"]*)"/g)].map((e) => e[1]);
  for (const yol of yollar) {
    assert.match(yol, /^(\/(?!\/)|https:\/\/)/, `kökten başlamayan yol: ${yol}`);
  }
  for (const beklenen of ['/', '/#katalog', '/u.css', '/logo.svg', MARKA.whatsapp]) {
    assert.ok(yollar.includes(beklenen), `eksik bağlantı: ${beklenen}`);
  }
  for (const statik of ['u.css', 'logo.svg']) {
    assert.ok(fs.existsSync(path.join(KOK, 'public', statik)));
  }

  for (const dil of ['en', 'ru', 'ar']) {
    assert.match(html, new RegExp(`<p[^>]* lang="${dil}"[^>]*>\\s*\\S`), `${dil} satırı olmalı`);
  }
  assert.match(html, /lang="ar" dir="rtl"/);
});

test('yerel sunucu bilinmeyen yolda 404.html içeriğini 404 koduyla sunar', async (t) => {
  const dizin = fs.mkdtempSync(path.join(os.tmpdir(), 'ncd-404-'));
  fs.mkdirSync(path.join(dizin, 'bos'));
  fs.writeFileSync(path.join(dizin, 'index.html'), 'ana');
  const sunucu = await sunucuBaslat({ kokDizin: dizin });
  t.after(async () => {
    await sunucu.kapat();
    fs.rmSync(dizin, { recursive: true, force: true });
  });

  const sayfasiz = await fetch(`${sunucu.adres}/yok`);
  assert.equal(sayfasiz.status, 404);
  assert.equal(await sayfasiz.text(), 'Bulunamadı');

  const govde = `<!doctype html><p>Sayfa yok</p>${' '.repeat(600)}`;
  fs.writeFileSync(path.join(dizin, '404.html'), govde);
  for (const yol of ['/yok', '/kotu/adres', '/kotu/adres/', '/bos/', '/assets/eski.js']) {
    const cevap = await fetch(`${sunucu.adres}${yol}`);
    assert.equal(cevap.status, 404, yol);
    assert.match(cevap.headers.get('content-type'), /^text\/html/, yol);
    assert.ok(cevap.headers.get('content-security-policy'), yol);
    assert.equal(await cevap.text(), govde, yol);
  }

  const bas = await fetch(`${sunucu.adres}/yok`, { method: 'HEAD' });
  assert.equal(bas.status, 404);
  assert.equal(await bas.text(), '');
  assert.equal((await fetch(`${sunucu.adres}/`)).status, 200);
});
