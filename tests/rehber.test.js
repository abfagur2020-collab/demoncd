// Toptan alım rehberi: dört dil bölümü, katalog seri verileri, CSP ve yasaklı ifadeler.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import MARKA from '../marka.config.js';
import { SOZLUKLER } from '../src/i18n.js';
import { seriParca } from '../src/toptan.js';
import { KATALOG } from '../src/urunler.js';
import markaEklentisi from '../tools/vite-marka.mjs';
import ayar from '../vite.config.js';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DILLER = ['tr', 'en', 'ru', 'ar'];

function etiketTemizle(html) {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function bolumAyikla(html, dil) {
  const eslesme = html.match(
    new RegExp(`<section\\b[^>]*\\bid="${dil}"[^>]*>([\\s\\S]*?)<\\/section>`, 'i')
  );
  assert.ok(eslesme, `#${dil} bölümü bulunmalı`);
  return { etiketiyle: eslesme[0], govde: eslesme[1] };
}

async function rehberDerle() {
  const giris = ayar.build.rolldownOptions.input.rehber;
  assert.ok(giris, 'vite.config.js girişlerinde rehber sayfası olmalı');
  const sonuc = await build({
    root: KOK,
    configFile: false,
    logLevel: 'silent',
    base: ayar.base,
    plugins: [markaEklentisi(MARKA)],
    build: {
      write: false,
      outDir: path.join(os.tmpdir(), 'ncd-rehber-yazilmaz'),
      rolldownOptions: { input: { rehber: giris } },
    },
  });
  const sayfa = sonuc.output.find((dosya) => dosya.fileName === 'rehber.html');
  assert.ok(sayfa, 'derleme kökte rehber.html üretmeli');
  return String(sayfa.source);
}

test('derlenen rehber.html betiksiz, satır içi stilsiz, tek h1 ve yasaklı simgelerden arındırılmış', async () => {
  const html = await rehberDerle();
  const cssYolu = path.join(KOK, 'public', 'rehber.css');
  assert.ok(fs.existsSync(cssYolu), 'public/rehber.css bulunmalı');
  const css = fs.readFileSync(cssYolu, 'utf8');

  assert.ok(!html.includes('%MARKA'), 'çözülmemiş yer tutucu kalmamalı');
  assert.match(html, /script-src 'none'/);
  assert.ok(!/<script\b/i.test(html), 'script etiketi olmamalı');
  assert.ok(!/\bstyle\s*=/i.test(html), 'style= niteliği olmamalı');
  assert.ok(!/[₺$€]/.test(html), 'para birimi simgesi olmamalı');
  assert.ok(!/\bTL\b/i.test(html) && !html.includes('TL'), 'TL ifadesi olmamalı');
  assert.ok(!html.includes('·'), 'HTML içinde orta nokta olmamalı');
  assert.ok(!css.includes('·'), 'CSS içinde orta nokta olmamalı');

  assert.ok(html.includes(`<title>Toptan Alım Rehberi | ${MARKA.ad}</title>`));
  assert.ok(html.includes(`href="${MARKA.siteAdresi}rehber.html"`));

  const h1ler = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)];
  assert.equal(h1ler.length, 1, 'sayfada yalnız tek h1 olmalı');
  assert.equal(etiketTemizle(h1ler[0][1]), 'Toptan alım rehberi');

  for (const [dil, etiket] of [
    ['tr', 'Türkçe'],
    ['en', 'English'],
    ['ru', 'Русский'],
    ['ar', 'العربية'],
  ]) {
    assert.match(html, new RegExp(`<a\\b[^>]*href="#${dil}"[^>]*>${etiket}<\\/a>`));
  }
});

test('dört dil bölümünde 4 adım, 8 soru, KATALOG seri sayıları ve SOZLUKLER Koliye ekle metni yer alır', async () => {
  const html = await rehberDerle();

  const parcaSayilari = KATALOG.map((u) => seriParca(u)).filter((n) => n > 0);
  const enAz = Math.min(...parcaSayilari);
  const enCok = Math.max(...parcaSayilari);
  const urun330 = KATALOG.find((u) => u.kod === '330');
  assert.ok(urun330, 'KATALOG içinde 330 kodlu ürün bulunmalı');
  const toplam330 = seriParca(urun330);

  let oncekiKonum = -1;
  for (const dil of DILLER) {
    const konum = html.indexOf(`id="${dil}"`);
    assert.ok(konum > oncekiKonum, `${dil} bölümü sırayla yer almalı`);
    oncekiKonum = konum;

    const { etiketiyle, govde } = bolumAyikla(html, dil);
    assert.match(etiketiyle, new RegExp(`\\blang="${dil}"`));
    if (dil === 'ar') {
      assert.match(etiketiyle, /\bdir="rtl"/);
    }

    if (dil === 'tr') {
      assert.equal((govde.match(/<h1\b/gi) || []).length, 1, 'tr bölümünde h1 olmalı');
    } else {
      assert.equal((govde.match(/<h1\b/gi) || []).length, 0, `${dil} bölümünde h1 olmamalı`);
      assert.ok(/<h2\b[^>]*class="[^"]*\br-baslik\b/.test(govde), `${dil} başlığı h2.r-baslik olmalı`);
    }

    const olEslesme = govde.match(/<ol\b[^>]*>([\s\S]*?)<\/ol>/i);
    assert.ok(olEslesme, `${dil}: adım listesi (ol) olmalı`);
    const adimlar = [...olEslesme[1].matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)];
    assert.equal(adimlar.length, 4, `${dil}: tam 4 adım olmalı`);

    const sorular = [...govde.matchAll(/<details\b[^>]*>([\s\S]*?)<\/details>/gi)];
    assert.equal(sorular.length, 8, `${dil}: tam 8 soru olmalı`);
    for (const soru of sorular) {
      assert.match(soru[1], /<summary\b/i, `${dil}: her details içinde summary olmalı`);
    }

    const metin = etiketTemizle(govde);
    assert.ok(metin.includes('330'), `${dil}: 330 kodu geçmeli`);
    assert.ok(metin.includes(String(toplam330)), `${dil}: 330 seri toplamı (${toplam330}) geçmeli`);
    assert.ok(metin.includes(String(enAz)), `${dil}: en az seri parçası (${enAz}) geçmeli`);
    assert.ok(metin.includes(String(enCok)), `${dil}: en çok seri parçası (${enCok}) geçmeli`);

    const koliyeEkle = SOZLUKLER[dil]['dialog.koliyeEkle'];
    assert.ok(koliyeEkle, `${dil}: SOZLUKLER dialog.koliyeEkle tanımlı olmalı`);
    assert.ok(metin.includes(koliyeEkle), `${dil}: "${koliyeEkle}" metni geçmeli`);

    assert.match(govde, /class="u-seri"[^>]*role="img"[^>]*aria-label="[^"]+"/);
    assert.equal(
      (govde.match(/class="u-seri-kutu"/g) || []).length,
      toplam330,
      `${dil}: seri etiketinde ${toplam330} beden kutusu olmalı`
    );

    assert.ok(govde.includes('href="./liste/"'), `${dil}: yazdırılabilir katalog bağlantısı olmalı`);
    assert.ok(govde.includes('href="./#katalog"'), `${dil}: kataloğa git düğmesi olmalı`);
    assert.ok(govde.includes(`href="${MARKA.whatsapp}"`), `${dil}: WhatsApp düğmesi olmalı`);
    assert.ok(govde.includes(MARKA.adres.sokak), `${dil}: adres geçmeli`);
  }
});
