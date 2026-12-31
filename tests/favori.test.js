import test from 'node:test';
import assert from 'node:assert/strict';
import { favoriYap } from '../src/favori.js';

const KODLAR = ['330', '302', '1001-1'];

function depoYap(ilk) {
  let deger = ilk ?? null;
  return { getItem: () => deger, setItem: (_, v) => { deger = v; }, oku: () => deger };
}

test('beğeni eklenir, çıkarılır ve sonraki açılışta durur', () => {
  const depo = depoYap();
  const ilk = favoriYap(depo, KODLAR);
  assert.equal(ilk.degistir('330'), true);
  assert.equal(ilk.degistir('302'), true);
  assert.equal(ilk.degistir('330'), false);

  const sonraki = favoriYap(depo, KODLAR);
  assert.deepEqual(sonraki.liste(), ['302']);
  assert.equal(sonraki.varMi('302'), true);
  assert.equal(sonraki.varMi('330'), false);
});

test('katalogdan kalkan, tekrarlı ve bilinmeyen kodlar sayılmaz', () => {
  const favori = favoriYap(depoYap('["330","KALKTI","330",5,null]'), KODLAR);
  assert.equal(favori.sayi(), 1);
  assert.equal(favori.degistir('KALKTI'), false);
  assert.equal(favori.sayi(), 1);
});

test('bozuk kayıt boş liste verir', () => {
  for (const bozuk of ['{bozuk', '{"a":1}', 'null', '""', '']) {
    assert.deepEqual(favoriYap(depoYap(bozuk), KODLAR).liste(), [], bozuk);
  }
});

test('depolama yoksa ya da hata verirse beğeni oturumda çalışır', () => {
  const hatali = {
    getItem() { throw new Error('kapalı'); },
    setItem() { throw new Error('dolu'); },
  };
  for (const depo of [hatali, null]) {
    const favori = favoriYap(depo, KODLAR);
    assert.equal(favori.degistir('330'), true);
    assert.equal(favori.sayi(), 1);
    assert.equal(favori.degistir('330'), false);
  }
});
