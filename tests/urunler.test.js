import test from 'node:test';
import assert from 'node:assert/strict';
import {
  RENKLER,
  OZELLIK_ETIKETLERI,
  KATEGORILER,
  KATALOG,
  TEMEL_KATALOG,
  URUNLER,
  urunBul,
  renkBul,
} from '../src/urunler.js';

const YAKA_ENUM = new Set([
  'bisiklet',
  'balikci',
  'yarim-balikci',
  'kayik',
  'sandik',
  'v-yaka',
  'dik',
  'kapuson',
  'roba',
  null,
]);

const KOL_ENUM = new Set(['uzun', 'sifir-kol', 'ispanyol-kol', 'uc-ceyrek', 'genis-uzun', null]);
const BEL_ENUM = new Set(['duz', 'yuksek-kemer', 'kordonlu', 'katlamali-bel', 'katlamali-kordonlu', null]);
const PACA_ENUM = new Set(['palazzo', 'duz', 'ispanyol', 'balon', 'balon-manset', 'stoperli', 'dar', null]);
const KUMAS_ENUM = new Set([
  'buzzy',
  'modal',
  'selanik',
  'kore',
  'inci-celik',
  'uc-iplik',
  'sardonlu',
  'panda',
  'yumos',
  'leopar-jakar',
  'pamuk',
]);
const CIZGI_ENUM = new Set(['yok', 'ince', 'orta', 'kalin']);
const OZELLIK_ENUM = new Set(Object.keys(OZELLIK_ETIKETLERI));

test('kalibre edilmiş RENKLER derin ve ayrışan hex değerlerine sahiptir', () => {
  assert.equal(Object.keys(RENKLER).length, 35);
  assert.equal(renkBul('siyah')?.hex, '#101114');
  assert.equal(renkBul('kahve')?.hex, '#3A221A');
  assert.equal(renkBul('bordo')?.hex, '#591024');
  assert.equal(renkBul('lacivert')?.hex, '#141D3B');
  assert.equal(renkBul('antrasit')?.hex, '#3A3C42');
  assert.equal(renkBul('grimelanj')?.hex, '#BEC0C6');
  assert.equal(renkBul('bej')?.hex, '#D2BE9F');
  assert.equal(renkBul('camel')?.hex, '#AC9363');
  assert.notEqual(renkBul('kemik')?.hex, renkBul('ekru')?.hex);

  for (const [id, renk] of Object.entries(RENKLER)) {
    assert.match(renk.hex, /^#[0-9A-F]{6}$/, `Geçersiz hex: ${id}`);
    if (renk.hex2) {
      assert.match(renk.hex2, /^#[0-9A-F]{6}$/, `Geçersiz hex2: ${id}`);
    }
  }
});

test('çekirdek 54 üründe detay şeması ve aciklama zorunlu, ek ürünlerde isteğe bağlı alanlar geçerlidir', () => {
  assert.equal(TEMEL_KATALOG.length, 54);
  assert.ok(KATALOG.length >= TEMEL_KATALOG.length);
  assert.equal(URUNLER.length, 9);
  assert.equal(KATEGORILER.length, 7);

  const cekirdekKodlar = new Set(TEMEL_KATALOG.map((u) => u.kod));

  for (const u of KATALOG) {
    const cekirdekMi = cekirdekKodlar.has(u.kod);
    assert.equal(typeof u.aciklama, 'string', `${u.kod}: aciklama string olmalı`);
    if (cekirdekMi) {
      assert.ok(u.aciklama.trim().length >= 20, `${u.kod}: aciklama çok kısa`);
      assert.ok(u.detay && typeof u.detay === 'object', `${u.kod}: detay eksik`);
    }

    if (u.detay) {
      assert.ok(typeof u.detay === 'object', `${u.kod}: detay nesne olmalı`);
      assert.ok(YAKA_ENUM.has(u.detay.yaka), `${u.kod}: geçersiz yaka ${u.detay.yaka}`);
      assert.ok(KOL_ENUM.has(u.detay.kol), `${u.kod}: geçersiz kol ${u.detay.kol}`);
      assert.ok(BEL_ENUM.has(u.detay.bel), `${u.kod}: geçersiz bel ${u.detay.bel}`);
      assert.ok(PACA_ENUM.has(u.detay.paca), `${u.kod}: geçersiz paca ${u.detay.paca}`);
      assert.ok(KUMAS_ENUM.has(u.detay.kumas), `${u.kod}: geçersiz kumas ${u.detay.kumas}`);
      assert.ok(CIZGI_ENUM.has(u.detay.cizgi), `${u.kod}: geçersiz cizgi ${u.detay.cizgi}`);
      assert.ok(Array.isArray(u.detay.ozellik), `${u.kod}: ozellik dizi olmalı`);

      const tekil = new Set(u.detay.ozellik);
      assert.equal(tekil.size, u.detay.ozellik.length, `${u.kod}: tekrarlayan ozellik`);
      for (const o of u.detay.ozellik) {
        assert.ok(OZELLIK_ENUM.has(o), `${u.kod}: bilinmeyen ozellik ${o}`);
      }
    }
  }
});

test('fotoğrafla doğrulanan kritik terzilik detayları birebir işlenmiştir', () => {
  const byKod = (kod) => KATALOG.find((x) => x.kod === kod);

  // 086: kordonsuz düz yüksek bel + ön pile + cep
  assert.equal(byKod('086').detay.bel, 'duz');
  assert.ok(!byKod('086').detay.ozellik.includes('kordon'));
  assert.ok(byKod('086').detay.ozellik.includes('pile'));
  assert.ok(byKod('086').detay.ozellik.includes('cep'));

  // 202, 203, 315: stoperli; 202 katlamalı bel + biyeli cep; 315 arka cep
  assert.equal(byKod('202').detay.bel, 'katlamali-kordonlu');
  assert.equal(byKod('202').detay.paca, 'stoperli');
  assert.ok(byKod('202').detay.ozellik.includes('biyeli-cep'));
  assert.equal(byKod('203').detay.paca, 'stoperli');
  assert.ok(byKod('203').detay.ozellik.includes('pile'));
  assert.equal(byKod('315').detay.paca, 'stoperli');
  assert.ok(byKod('315').detay.ozellik.includes('arka-cep'));

  // 077, 3077, 3001: ön çıma dikişi
  assert.ok(byKod('077').detay.ozellik.includes('cima'));
  assert.equal(byKod('077').detay.paca, 'balon-manset');
  assert.ok(byKod('3077').detay.ozellik.includes('cima'));
  assert.ok(byKod('3077').detay.ozellik.includes('altin-kordon'));
  assert.ok(byKod('3001').detay.ozellik.includes('cima'));
  assert.ok(byKod('3001').detay.ozellik.includes('beyaz-garni'));

  // 316, 326, 0214, 1039, 1001-1, 1010-2
  assert.ok(byKod('316').detay.ozellik.includes('kapakli-gogus-cep'));
  assert.ok(byKod('326').detay.ozellik.includes('beyaz-garni'));
  assert.ok(byKod('326').detay.ozellik.includes('buzgu'));
  assert.ok(byKod('0214').detay.ozellik.includes('tas-kanat-sirt'));
  assert.ok(byKod('0214').detay.ozellik.includes('kanguru-cep'));
  assert.equal(byKod('1039').detay.kumas, 'leopar-jakar');
  assert.ok(byKod('1039').detay.ozellik.includes('cift-beyaz-serit'));
  assert.equal(urunBul('bluz').detay.kol, 'ispanyol-kol');
  assert.ok(byKod('1010-2').detay.ozellik.includes('beyaz-yaka-biye'));

  // 300-305 Buzzy & parmak geçmeli
  for (const kod of ['300', '301', '302', '303', '304', '305']) {
    assert.equal(byKod(kod).detay.kumas, 'buzzy');
    assert.ok(byKod(kod).detay.ozellik.includes('parmak-gecmeli'));
  }

  // Tayt ve büyük beden taytların kesimleri
  assert.equal(byKod('324').detay.paca, 'ispanyol');
  assert.equal(byKod('051-1').detay.paca, 'ispanyol');
  assert.ok(byKod('051-1').detay.ozellik.includes('sardonlu-ic'));
  for (const kod of ['321', '320', '329', '03007', '03036']) {
    assert.equal(byKod(kod).detay.bel, 'yuksek-kemer');
    assert.equal(byKod(kod).detay.paca, 'dar');
  }
});
