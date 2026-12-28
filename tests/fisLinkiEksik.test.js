import test from 'node:test';
import assert from 'node:assert/strict';
import { fisLinkiCoz, fisLinkindenKoliOku } from '../src/siparis.js';

test('fiş linkinde katalogda olmayan satır sessizce düşmez, dusen listesinde bildirilir', () => {
  const link = 'https://ornek.test/#siparis?fis=330:siyah:2,ESKI9:bordo:3,330:yokrenk:1';
  const { koli, dusen } = fisLinkiCoz(link);
  assert.equal(koli.length, 1);
  assert.equal(koli[0].seri, 2);
  assert.deepEqual(dusen, ['ESKI9 Bordo 3', '330 yokrenk 1']);
  assert.deepEqual(fisLinkindenKoliOku(link), koli);
});

test('eksiksiz linkte dusen listesi boştur', () => {
  assert.deepEqual(fisLinkiCoz('#siparis?fis=330:siyah:2').dusen, []);
  assert.deepEqual(fisLinkiCoz('#ana-sayfa'), { koli: [], dusen: [] });
});
