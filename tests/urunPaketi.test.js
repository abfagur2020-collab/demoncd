import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  PAKET_SURUM,
  gonderiMetniYap,
  paketiUygula,
  urunPaketiDogrula,
} from '../src/urunPaketi.js';
import { paketIsle } from '../tools/urun-ekle.mjs';
import { KATALOG } from '../src/urunler.js';
import { MARKA } from '../marka.config.js';

const WEBP_BAYT = Buffer.from([
  0x52, 0x49, 0x46, 0x46,
  0x0c, 0x00, 0x00, 0x00,
  0x57, 0x45, 0x42, 0x50,
  0x56, 0x50, 0x38, 0x20,
  0x00, 0x00, 0x00, 0x00,
]);
const JPEG_BAYT = Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0xff, 0xd9,
]);
const PNG_BAYT = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x00,
]);

const WEBP_URL = `data:image/webp;base64,${WEBP_BAYT.toString('base64')}`;
const JPEG_URL = `data:image/jpeg;base64,${JPEG_BAYT.toString('base64')}`;
const PNG_URL = `data:image/png;base64,${PNG_BAYT.toString('base64')}`;

function ornekPaket(ek = {}) {
  return {
    surum: PAKET_SURUM,
    urunler: [
      {
        kod: '9001',
        ad: 'Yeni sezon fitilli body',
        kategori: 'body',
        renkler: ['siyah', 'bordo'],
        seri: { S: 2, M: 2, L: 2 },
        aciklama: 'İnce fitilli kumaş, uzun kol.',
        kanal: 'https://t.me/ncdtoptan/9001',
        foto: '9001',
        eklenme: '2026-12-28',
        gorseller: {
          ana: WEBP_URL,
          kucuk: WEBP_URL,
          og: JPEG_URL,
          renkler: {
            siyah: WEBP_URL,
            bordo: WEBP_URL,
          },
        },
      },
    ],
    durum: {
      '330': 'tukendi',
    },
    ...ek,
  };
}

function geciciKokYap(t) {
  const kok = mkdtempSync(path.join(os.tmpdir(), 'ncd-paket-'));
  t.after(() => rmSync(kok, { recursive: true, force: true }));
  return kok;
}

test('urunPaketiDogrula geçerli paketi kabul eder ve hatalı alanları Türkçe raporlar', () => {
  const mevcutKodlar = KATALOG.map((u) => u.kod);
  const gecerli = urunPaketiDogrula(ornekPaket(), mevcutKodlar);
  assert.equal(gecerli.tamam, true);
  assert.deepEqual(gecerli.hatalar, []);

  // Tekrarlayan kod (mevcut katalogda)
  const tekrar = ornekPaket();
  tekrar.urunler[0].kod = '330';
  const rTekrar = urunPaketiDogrula(tekrar, mevcutKodlar);
  assert.equal(rTekrar.tamam, false);
  assert.ok(rTekrar.hatalar.some((h) => h.includes('kod')));

  // Yol kaçışı girişimi
  const kacis = ornekPaket();
  kacis.urunler[0].kod = '../x';
  const rKacis = urunPaketiDogrula(kacis, mevcutKodlar);
  assert.equal(rKacis.tamam, false);
  assert.ok(rKacis.hatalar.some((h) => h.includes('kod')));

  // Bilinmeyen renk, kanal dışı adres, geçersiz beden/adet, imzasız görsel, bilinmeyen durum
  const bozuk = {
    surum: 99,
    urunler: [
      {
        kod: '9002',
        ad: 'ab',
        kategori: 'bilinmeyen',
        renkler: ['siyah', 'siyah', 'mor'],
        seri: { XXXL: 0, S: 10 },
        kanal: 'https://ornek.com/123',
        gorseller: {
          ana: `data:image/webp;base64,${Buffer.from('sahte').toString('base64')}`,
          kucuk: JPEG_URL,
          og: WEBP_URL,
          renkler: { beyaz: WEBP_URL },
        },
      },
    ],
    durum: { '999999': 'tukendi' },
  };
  const rBozuk = urunPaketiDogrula(bozuk, mevcutKodlar);
  assert.equal(rBozuk.tamam, false);
  assert.ok(rBozuk.hatalar.length >= 8);
});

test('paketiUygula girdileri değiştirmez, görselleri kayda koymaz ve boş durumu siler', () => {
  const oncekiEk = Object.freeze([]);
  const oncekiDurum = Object.freeze({ '330': 'tukendi', '302': 'tukendi' });
  const paket = ornekPaket({ durum: { '330': '', '9001': 'tukendi' } });

  const sonuc = paketiUygula(paket, { ekUrunler: oncekiEk, durum: oncekiDurum });
  assert.equal(oncekiEk.length, 0);
  assert.equal(oncekiDurum['330'], 'tukendi');

  assert.equal(sonuc.ekUrunler.length, 1);
  assert.equal(sonuc.ekUrunler[0].kod, '9001');
  assert.equal('gorseller' in sonuc.ekUrunler[0], false);
  assert.equal('330' in sonuc.durum, false);
  assert.equal(sonuc.durum['302'], 'tukendi');
  assert.equal(sonuc.durum['9001'], 'tukendi');
});

test('gonderiMetniYap Telegram ve Instagram için doğru link ve satırları üretir', () => {
  const urun = KATALOG.find((u) => u.kod === '330');
  const tg = gonderiMetniYap(urun, MARKA, 'telegram');
  assert.ok(tg.includes('330'));
  assert.ok(tg.includes('S×2 · M×2 · L×2 · XL×2'));
  assert.ok(tg.includes('u/330/?k=tg'));
  assert.ok(!/TL|fiyat|stok/i.test(tg));

  const ig = gonderiMetniYap(urun, MARKA, 'instagram');
  assert.ok(ig.includes('u/330/?k=ig'));
  assert.ok(ig.includes('Kod: 330 — profildeki linkten kodu yazın'));
});

test('paketIsle geçerli paketi geçici köke yazar, dene modunda dosya yazmaz', (t) => {
  const kok = geciciKokYap(t);
  const paket = ornekPaket();

  const deneme = paketIsle({ paket, kok, dene: true });
  assert.equal(deneme.tamam, true);
  assert.equal(existsSync(path.join(kok, 'public', 'urun', '9001.webp')), false);
  assert.equal(existsSync(path.join(kok, 'src', 'veri', 'ek-urunler.json')), false);

  const sonuc = paketIsle({ paket, kok, dene: false });
  assert.equal(sonuc.tamam, true);

  assert.equal(existsSync(path.join(kok, 'public', 'urun', '9001.webp')), true);
  assert.equal(existsSync(path.join(kok, 'public', 'urun', '9001-k.webp')), true);
  assert.equal(existsSync(path.join(kok, 'public', 'urun', 'og', '9001.jpg')), true);
  assert.equal(existsSync(path.join(kok, 'public', 'urun', 'r', '9001--siyah.webp')), true);
  assert.equal(existsSync(path.join(kok, 'public', 'urun', 'r', '9001--bordo.webp')), true);

  const ek = JSON.parse(readFileSync(path.join(kok, 'src', 'veri', 'ek-urunler.json'), 'utf8'));
  const durum = JSON.parse(readFileSync(path.join(kok, 'src', 'veri', 'durum.json'), 'utf8'));
  const renkFoto = JSON.parse(readFileSync(path.join(kok, 'src', 'veri', 'renk-foto.json'), 'utf8'));

  assert.equal(ek.length, 1);
  assert.equal(ek[0].kod, '9001');
  assert.equal('gorseller' in ek[0], false);
  assert.equal(durum['330'], 'tukendi');
  assert.deepEqual(renkFoto['9001'], ['bordo', 'siyah']);

  // Aynı paket tekrar uygulanırsa tekrar kod reddedilir ve mevcut dosyalara dokunulmaz.
  const tekrar = paketIsle({ paket, kok, dene: false });
  assert.equal(tekrar.tamam, false);
});

test('paketIsle hatalı paket, PNG ana görsel, yol kaçışı ve mevcut görsel çakışmasında hiçbir dosya yazmaz', (t) => {
  const kok = geciciKokYap(t);

  // 1) PNG ana görsel (Node'da webp zorunlu)
  const pngPaket = ornekPaket();
  pngPaket.urunler[0].gorseller.ana = PNG_URL;
  const rPng = paketIsle({ paket: pngPaket, kok });
  assert.equal(rPng.tamam, false);
  assert.equal(existsSync(path.join(kok, 'public')), false);
  assert.equal(existsSync(path.join(kok, 'src')), false);

  // 2) Yol kaçışı '../x'
  const kacisPaket = ornekPaket();
  kacisPaket.urunler[0].kod = '../x';
  const rKacis = paketIsle({ paket: kacisPaket, kok });
  assert.equal(rKacis.tamam, false);
  assert.equal(existsSync(path.join(kok, 'public')), false);
  assert.equal(existsSync(path.join(kok, 'src')), false);

  // 3) Var olan görselin üzerine yazmama
  const hedef = path.join(kok, 'public', 'urun', '9001.webp');
  mkdirSync(path.dirname(hedef), { recursive: true });
  writeFileSync(hedef, Buffer.from('eski'));
  const rCakisma = paketIsle({ paket: ornekPaket(), kok });
  assert.equal(rCakisma.tamam, false);
  assert.equal(readFileSync(hedef, 'utf8'), 'eski');
  assert.equal(existsSync(path.join(kok, 'public', 'urun', '9001-k.webp')), false);
});
