import test from 'node:test';
import assert from 'node:assert/strict';
import { KATALOG, kombinUrunleri } from '../src/urunler.js';
import { paketiUygula, urunPaketiDogrula } from '../src/urunPaketi.js';

test('kombinUrunleri alan yoksa boş, varsa yalnız katalogdaki diğer ürünleri döndürür', () => {
  assert.deepEqual(kombinUrunleri(KATALOG[0]), []);
  const kodlar = kombinUrunleri({ kod: '330', kombin: ['1001-1', '1001-1', '330', 'yok', 5] }).map((u) => u.kod);
  assert.deepEqual(kodlar, ['1001-1']);
});

test('ürün paketi kombin alanını doğrular ve kayda taşır', () => {
  const urun = { kod: 'T1', ad: 'Deneme', kategori: 'body', renkler: ['siyah'], seri: { S: 1 } };
  const hatalar = (kombin) =>
    urunPaketiDogrula({ surum: 1, urunler: [{ ...urun, kombin }] }, ['330']).hatalar.filter((h) => h.includes('kombin'));
  assert.equal(hatalar(['330']).length, 0);
  assert.equal(hatalar(['9999']).length, 1);
  assert.equal(hatalar('330').length, 1);
  assert.deepEqual(paketiUygula({ urunler: [{ ...urun, kombin: ['330'] }] }).ekUrunler[0].kombin, ['330']);
});
