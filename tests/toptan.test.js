import test from 'node:test';
import assert from 'node:assert/strict';
import { KATALOG, TEMEL_KATALOG, KATEGORILER, RENKLER, urunBul, renkBul } from '../src/urunler.js';
import {
  DUKKAN_TIPLERI,
  seriParca,
  seriYazi,
  seriEkran,
  koliOzeti,
  dukkanDoldur,
} from '../src/toptan.js';

test('KATALOG tutarlıdır: çekirdek 54 ve ek ürünlerle benzersiz kodlar, geçerli renkler ve pozitif seriler', () => {
  assert.equal(TEMEL_KATALOG.length, 54);
  assert.ok(KATALOG.length >= TEMEL_KATALOG.length);

  const kodlar = new Set();
  const kimlikler = new Set();
  const kategoriIdleri = new Set(KATEGORILER.map((k) => k.id));

  for (const urun of KATALOG) {
    assert.ok(urun.kod, 'Ürün kodu boş olamaz');
    assert.ok(!kodlar.has(urun.kod), `Tekrarlayan kod: ${urun.kod}`);
    kodlar.add(urun.kod);

    assert.ok(urun.id, 'Ürün id boş olamaz');
    assert.ok(!kimlikler.has(urun.id), `Tekrarlayan id: ${urun.id}`);
    kimlikler.add(urun.id);

    assert.ok(kategoriIdleri.has(urun.kategori), `Geçersiz kategori: ${urun.kategori}`);
    assert.ok(Array.isArray(urun.renkler) && urun.renkler.length > 0);
    for (const r of urun.renkler) {
      assert.ok(Object.hasOwn(RENKLER, r), `Bilinmeyen renk: ${r} (${urun.kod})`);
      assert.ok(renkBul(r));
    }

    assert.ok(seriParca(urun) > 0, `Seri parça sayısı 0'dan büyük olmalı: ${urun.kod}`);
    assert.ok(seriYazi(urun).length > 0, `Seri yazısı boş olamaz: ${urun.kod}`);
  }

  assert.equal(kodlar.size, KATALOG.length);
  assert.equal(kimlikler.size, KATALOG.length);
});

test('seriParca ve seriYazi dağılımı doğru hesaplar, bozuk girdide güvenlidir', () => {
  assert.equal(seriParca(urunBul('bluz')), 6);
  assert.equal(seriParca(urunBul('body')), 8);
  assert.equal(seriParca(urunBul('fermuarli')), 4);
  assert.equal(seriParca(urunBul('yuruyus')), 7);
  assert.equal(seriParca(urunBul('k1030')), 3);
  assert.equal(seriParca(urunBul('k320')), 8);

  assert.equal(seriYazi(urunBul('bluz')), 'S×2 · M×2 · L×2');
  assert.equal(seriYazi(urunBul('body')), 'S×2 · M×2 · L×2 · XL×2');
  assert.equal(seriYazi(urunBul('k203')), 'XS×1 · S×2 · M×2 · L×1');
  assert.equal(seriYazi(urunBul('k075-11')), '2XL×2 · 3XL×2 · 4XL×2');
  assert.equal(seriYazi(urunBul('k312')).includes('2XL×'), true);
  assert.equal(seriEkran(urunBul('bluz')), 'S×2 / M×2 / L×2');

  assert.equal(seriParca(null), 0);
  assert.equal(seriParca(undefined), 0);
  assert.equal(seriParca({}), 0);
  assert.equal(seriParca({ seri: { S: -3, M: 'abc', L: NaN } }), 0);
  assert.equal(seriYazi(null), '');
  assert.equal(seriYazi({}), '');
  assert.equal(seriYazi({ seri: { S: 0, M: -1 } }), '');
});

test('koliOzeti seri, parça, beden sırasını doğru toplar ve bozuk kalemleri atlar', () => {
  assert.deepEqual(koliOzeti([]), {
    seri: 0,
    parca: 0,
    kalem: 0,
    urun: 0,
    bedenler: [],
  });
  assert.deepEqual(koliOzeti(null), {
    seri: 0,
    parca: 0,
    kalem: 0,
    urun: 0,
    bedenler: [],
  });

  const koli = Object.freeze([
    Object.freeze({ id: 'body', renk: 'siyah', seri: 2 }),
    Object.freeze({ id: 'body', renk: 'bordo', seri: 1 }),
    Object.freeze({ id: 'k203', renk: 'siyah', seri: 1 }),
    Object.freeze({ id: 'k075-11', renk: 'siyah', seri: 0 }), // 1'e kırpılır
    Object.freeze({ id: 'yok', renk: 'siyah', seri: 5 }), // atlanır
    Object.freeze({ id: 'body', renk: 'yok-renk', seri: 3 }), // atlanır
    null,
  ]);

  const ozet = koliOzeti(koli);
  assert.equal(ozet.seri, 5);
  assert.equal(ozet.parca, 3 * 8 + 1 * 6 + 1 * 6);
  assert.equal(ozet.kalem, 4);
  assert.equal(ozet.urun, 3);
  assert.deepEqual(ozet.bedenler, [
    ['XS', 1],
    ['S', 8],
    ['M', 8],
    ['L', 7],
    ['XL', 6],
    ['2XL', 2],
    ['3XL', 2],
    ['4XL', 2],
  ]);

  const asiri = koliOzeti([{ id: 'bluz', renk: 'siyah', seri: 500 }]);
  assert.equal(asiri.seri, 99);
  assert.equal(asiri.parca, 99 * 6);
});

test('DUKKAN_TIPLERI beklenen dört tipi içerir', () => {
  assert.deepEqual(
    DUKKAN_TIPLERI.map((t) => t.id),
    ['gunluk', 'spor', 'buyuk', 'karisik']
  );
  for (const tip of DUKKAN_TIPLERI) {
    assert.ok(typeof tip.ad === 'string' && tip.ad.length > 0);
  }
});

test('dukkanDoldur belirlenimlidir, farklı tohumda farklı sonuç verir ve askiyi aşmaz', () => {
  const ilk = dukkanDoldur({ aski: 80, tip: 'gunluk', tohum: 42 });
  const ikinci = dukkanDoldur({ aski: 80, tip: 'gunluk', tohum: 42 });
  const farkli = dukkanDoldur({ aski: 80, tip: 'gunluk', tohum: 99 });

  assert.deepEqual(ilk, ikinci);
  assert.notDeepEqual(ilk.koli, farkli.koli);
  assert.ok(ilk.parca <= 80);
  assert.equal(ilk.parca, koliOzeti(ilk.koli).parca);
  assert.ok(80 - ilk.parca < 3, `Kalan en küçük seriden büyük: ${80 - ilk.parca}`);
});

test('dukkanDoldur tip kurallarına uyar', () => {
  const buyuk = dukkanDoldur({ aski: 120, tip: 'buyuk', tohum: 7 });
  assert.ok(buyuk.koli.length > 0);
  assert.ok(buyuk.parca <= 120);
  for (const k of buyuk.koli) {
    assert.equal(urunBul(k.id)?.kategori, 'battal');
  }

  const gunluk = dukkanDoldur({ aski: 150, tip: 'gunluk', tohum: 11 });
  const gunlukKat = new Set(['body', 'ust', 'alt', 'tayt', 'takim']);
  for (const k of gunluk.koli) {
    assert.ok(gunlukKat.has(urunBul(k.id)?.kategori));
  }

  const spor = dukkanDoldur({ aski: 150, tip: 'spor', tohum: 13 });
  const sporKat = new Set(['esofman', 'tayt', 'ust', 'takim']);
  for (const k of spor.koli) {
    assert.ok(sporKat.has(urunBul(k.id)?.kategori));
  }

  const karisik = dukkanDoldur({ aski: 300, tip: 'karisik', tohum: 17 });
  const kategoriler = new Set(karisik.koli.map((k) => urunBul(k.id)?.kategori));
  assert.ok(kategoriler.size >= 5, 'Karışık tipte çoklu kategori beklenir');
});

test('dukkanDoldur aski uç değerlerini ve geçersiz girdileri kırpar', () => {
  const dusuk = dukkanDoldur({ aski: 3, tip: 'karisik', tohum: 5 });
  assert.ok(dusuk.parca > 0 && dusuk.parca <= 12);

  const yuksek = dukkanDoldur({ aski: 5000, tip: 'karisik', tohum: 5 });
  assert.ok(yuksek.parca <= 1000 && yuksek.parca >= 995);

  const gecersiz = dukkanDoldur({ aski: 'abc', tip: 'bilinmeyen', tohum: 5 });
  assert.ok(gecersiz.parca <= 60 && gecersiz.parca >= 55);

  const bos = dukkanDoldur();
  assert.ok(bos.parca <= 60 && bos.parca >= 55);
});
