import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MARKA } from '../marka.config.js';
import markaEklentisi, { markaYasalHtmlUret } from '../tools/vite-marka.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function cspCoz(deger) {
  const harita = new Map();
  for (const parca of String(deger).split(';')) {
    const temiz = parca.trim();
    if (!temiz) continue;
    const [ad, ...kaynaklar] = temiz.split(/\s+/);
    harita.set(ad.toLowerCase(), kaynaklar);
  }
  return harita;
}

function metaCspOku(html) {
  const metaEslesme = String(html).match(
    /<meta\b[^>]*http-equiv=["']Content-Security-Policy["'][^>]*>/i,
  );
  if (!metaEslesme) return '';
  const icerikEslesme = metaEslesme[0].match(/\bcontent="([^"]*)"/i);
  return icerikEslesme ? icerikEslesme[1] : '';
}

function kuralBasliklari(vercel, source) {
  const kural = vercel.headers.find((h) => h.source === source);
  assert.ok(kural, `vercel.json içinde "${source}" kuralı bulunmalı`);
  return new Map(kural.headers.map((h) => [h.key.toLowerCase(), h.value]));
}

test('vercel.json geçerli JSON ve zorunlu güvenlik/önbellek/robot başlıklarını içerir', () => {
  const ham = fs.readFileSync(path.join(KOK, 'vercel.json'), 'utf8');
  const vercel = JSON.parse(ham);

  assert.ok(Array.isArray(vercel.headers), 'headers dizisi olmalı');
  assert.notEqual(vercel.trailingSlash, true, 'trailingSlash: true .html yollarını bozmamalı');

  const genel = kuralBasliklari(vercel, '/(.*)');
  assert.equal(genel.get('x-content-type-options'), 'nosniff');
  assert.equal(genel.get('referrer-policy'), 'strict-origin-when-cross-origin');
  assert.equal(genel.get('cross-origin-opener-policy'), 'same-origin-allow-popups');

  const izin = genel.get('permissions-policy') || '';
  assert.ok(izin.includes('camera=(self)'));
  assert.ok(izin.includes('microphone=()'));
  assert.ok(izin.includes('geolocation=()'));
  assert.ok(izin.includes('payment=()'));

  const assets = kuralBasliklari(vercel, '/assets/(.*)');
  assert.equal(assets.get('cache-control'), 'public, max-age=31536000, immutable');

  const urun = kuralBasliklari(vercel, '/urun/(.*)');
  assert.equal(urun.get('cache-control'), 'public, max-age=86400, stale-while-revalidate=604800');

  const satici = kuralBasliklari(vercel, '/satici.html');
  assert.equal(satici.get('x-robots-tag'), 'noindex');
});

test('site aramaya kapalı: başlık ve ana sayfa noindex, robots.txt taramaya açık', () => {
  const vercel = JSON.parse(fs.readFileSync(path.join(KOK, 'vercel.json'), 'utf8'));
  assert.equal(kuralBasliklari(vercel, '/(.*)').get('x-robots-tag'), 'noindex');

  const html = fs.readFileSync(path.join(KOK, 'index.html'), 'utf8');
  assert.match(html, /<meta name="robots" content="noindex">/);
  assert.match(html, /<meta name="googlebot" content="noindex">/);

  // Tarama engellenirse arama motoru noindex talimatını okuyamaz
  assert.doesNotMatch(fs.readFileSync(path.join(KOK, 'public/robots.txt'), 'utf8'), /^Disallow:\s*\//m);
});

test('vercel.json CSP başlığı script-src için unsafe-inline içermez ve index.html meta CSP yönergelerini kapsar', () => {
  const vercel = JSON.parse(fs.readFileSync(path.join(KOK, 'vercel.json'), 'utf8'));
  const genel = kuralBasliklari(vercel, '/(.*)');
  const baslikCsp = genel.get('content-security-policy');
  assert.ok(baslikCsp, 'Content-Security-Policy başlığı olmalı');

  const baslikYonergeler = cspCoz(baslikCsp);
  const scriptSrc = baslikYonergeler.get('script-src') || [];
  assert.ok(!scriptSrc.includes("'unsafe-inline'"), "script-src içinde 'unsafe-inline' olmamalı");
  assert.deepEqual(baslikYonergeler.get('frame-ancestors'), ["'none'"]);

  const imgSrc = baslikYonergeler.get('img-src') || [];
  assert.ok(imgSrc.includes("'self'"));
  assert.ok(imgSrc.includes('data:'));
  assert.ok(imgSrc.includes('blob:'));

  const indexHtml = fs.readFileSync(path.join(KOK, 'index.html'), 'utf8');
  const metaCsp = metaCspOku(indexHtml);
  assert.ok(metaCsp, 'index.html içinde CSP meta etiketi bulunmalı');

  const metaYonergeler = cspCoz(metaCsp);
  for (const [yonerge, kaynaklar] of metaYonergeler.entries()) {
    assert.ok(
      baslikYonergeler.has(yonerge),
      `index.html CSP yönergesi başlıkta eksik: ${yonerge}`,
    );
    const baslikKaynaklar = new Set(baslikYonergeler.get(yonerge));
    for (const kaynak of kaynaklar) {
      assert.ok(
        baslikKaynaklar.has(kaynak),
        `index.html ${yonerge} kaynağı başlıkta eksik: ${kaynak}`,
      );
    }
  }
});

test('gizlilik.html yer tutucuları temiz işlenir, betik içermez ve sıkı CSP taşır', () => {
  const hamHtml = fs.readFileSync(path.join(KOK, 'gizlilik.html'), 'utf8');
  const islenmis = markaEklentisi(MARKA).transformIndexHtml.handler(hamHtml);

  assert.ok(!/%MARKA[\w.]*%/.test(islenmis), 'gizlilik.html içinde %MARKA yer tutucusu kalmamalı');
  assert.ok(!islenmis.includes('%URUN_SAYISI%'));
  assert.ok(islenmis.includes(MARKA.telefonYazi));
  assert.ok(islenmis.includes(MARKA.adres.sokak));
  assert.ok(islenmis.includes('<link rel="canonical" href="https://ncd-collection.vercel.app/gizlilik.html">'));
  assert.ok(islenmis.includes('<link rel="stylesheet" href="./u.css">'));
  assert.ok(!/<script\b/i.test(islenmis), 'gizlilik.html betik içermemeli');
  assert.ok(!/kvkk\s+uyumlu/i.test(islenmis), 'hukuki uygunluk iddiası olmamalı');
  assert.ok(!islenmis.includes('<dl'), 'yasal alanlar boşken <dl> üretilmemeli');

  const gizlilikCsp = metaCspOku(islenmis);
  assert.ok(gizlilikCsp, 'gizlilik.html CSP meta etiketi içermeli');
  const yonergeler = cspCoz(gizlilikCsp);
  assert.deepEqual(yonergeler.get('default-src'), ["'self'"]);
  assert.ok(!(yonergeler.get('script-src') || []).includes("'unsafe-inline'"));
});

test('MARKA_YASAL boşken boş metin, doluyken HTML-kaçışlı <dl> üretir', () => {
  assert.equal(markaYasalHtmlUret(MARKA), '');
  assert.equal(markaYasalHtmlUret({ yasal: { unvan: '   ', eposta: '' } }), '');

  const doluMarka = {
    ...MARKA,
    yasal: {
      unvan: 'NCD & Tekstil <Ltd.> "Şti."',
      mersis: '0123456789000011',
      vergiNo: '',
      kep: '',
      eposta: "bilgi@ornek.com'<>",
    },
  };

  const yasalHtml = markaYasalHtmlUret(doluMarka);
  assert.ok(yasalHtml.startsWith('<dl'));
  assert.ok(yasalHtml.endsWith('</dl>'));
  assert.ok(yasalHtml.includes('NCD &amp; Tekstil &lt;Ltd.&gt; &quot;Şti.&quot;'));
  assert.ok(yasalHtml.includes('0123456789000011'));
  assert.ok(yasalHtml.includes('bilgi@ornek.com&#39;&lt;&gt;'));
  assert.ok(!yasalHtml.includes('<Ltd.>'));
  assert.ok(!yasalHtml.includes('Vergi No'));
  assert.ok(!yasalHtml.includes('KEP Adresi'));

  const hamHtml = fs.readFileSync(path.join(KOK, 'gizlilik.html'), 'utf8');
  const islenmis = markaEklentisi(doluMarka).transformIndexHtml.handler(hamHtml);
  assert.ok(!/%MARKA[\w.]*%/.test(islenmis));
  assert.ok(islenmis.includes('<dl class="u-yasal">'));
  assert.ok(islenmis.includes('NCD &amp; Tekstil &lt;Ltd.&gt; &quot;Şti.&quot;'));
});
