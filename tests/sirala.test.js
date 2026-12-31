import test from 'node:test';
import assert from 'node:assert/strict';
import { KATALOG } from '../src/urunler.js';
import { urunleriSirala } from '../src/sirala.js';

const kodlar = (liste) => liste.map((u) => u.kod);
const urun = (kod, renk = 1, ek = {}) => ({ kod, renkler: Array(renk).fill('siyah'), ...ek });

test('kod sırası sayıya göre artar', () => {
  const karisik = ['1001-1', '330', '075-11', '302-1', '075', '302'].map((k) => urun(k));
  assert.deepEqual(kodlar(urunleriSirala(karisik, 'kod')), ['075', '075-11', '302', '302-1', '330', '1001-1']);
});

test('renk sırası çoktan aza iner, eşitlikte eski sıra kalır', () => {
  const liste = [urun('A', 2), urun('B', 4), urun('C', 2), urun('D', 1), urun('E', 4)];
  assert.deepEqual(kodlar(urunleriSirala(liste, 'renk')), ['B', 'E', 'A', 'C', 'D']);
});

test('yeni sırasında tükenenler sona kalır', () => {
  const liste = [
    urun('eski', 1, { foto: '4100' }),
    urun('biten', 1, { foto: '4900', durum: 'tukendi' }),
    urun('yeni', 1, { foto: '4500' }),
  ];
  assert.deepEqual(kodlar(urunleriSirala(liste, 'yeni')), ['yeni', 'eski', 'biten']);
});

test('hiçbir sıra ürün kaybetmez ve girdiyi değiştirmez', () => {
  const once = kodlar(KATALOG);
  for (const sira of ['onerilen', 'yeni', 'kod', 'renk', 'constructor', undefined]) {
    const sonuc = urunleriSirala(KATALOG, sira);
    assert.notEqual(sonuc, KATALOG);
    assert.deepEqual(kodlar(sonuc).sort(), [...once].sort(), String(sira));
    assert.deepEqual(kodlar(KATALOG), once);
  }
  assert.deepEqual(kodlar(urunleriSirala(KATALOG, 'constructor')), once);
});
