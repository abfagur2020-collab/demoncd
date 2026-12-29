import test from 'node:test';
import assert from 'node:assert/strict';
import { KATALOG } from '../src/urunler.js';
import { dilAyarla } from '../src/i18n.js';
import { renkAdi } from '../src/urunDil.js';
import { urunSkoru } from '../src/arama.js';

const ara = (metin) =>
  KATALOG.map((urun) => ({ urun, skor: urunSkoru(urun, metin) }))
    .filter((x) => x.skor > 0)
    .sort((a, b) => b.skor - a.skor)
    .map((x) => x.urun);
const kodlar = (metin) => ara(metin).map((u) => u.kod);

test('kod ve renk birlikte yazılınca yalnız o kod ailesi çıkar', () => {
  const sonuc = ara('330 siyah');
  assert.equal(sonuc[0].kod, '330');
  for (const u of sonuc) {
    assert.match(u.kod, /^330/);
    assert.ok(u.renkler.some((r) => r.includes('siyah')), u.kod);
  }
  assert.deepEqual(kodlar('siyah 330'), kodlar('330 siyah'));
  assert.equal(kodlar('kod #330, SİYAH')[0], '330');
});

test('renk ve model birlikte yazılınca yalnız o rengi olan modeller çıkar', () => {
  const sonuc = ara('bordo body');
  assert.ok(sonuc.length > 0);
  for (const u of sonuc) {
    assert.ok(u.kategori === 'body' || /body/i.test(u.ad), u.kod);
    assert.ok(u.renkler.some((r) => r.includes('bordo')), u.kod);
  }
  assert.ok(sonuc.length < ara('body').length);
});

test('bir kelimesi bile uymayan arama sonuç vermez', () => {
  for (const metin of ['9999', '330 zzz', '', '   ', '-', '#', 'kod', null, undefined]) {
    assert.deepEqual(kodlar(metin), [], String(metin));
  }
});

test('tam metin araması eskisi gibi çalışır', () => {
  assert.equal(kodlar('1001 - 1')[0], '1001-1');
  assert.equal(kodlar('1001–1')[0], '1001-1');
  assert.equal(kodlar('330')[0], '330');
  assert.equal(kodlar('1001 - 1 siyah')[0], '1001-1');
  assert.ok(kodlar('balıkçı yaka').includes('330'));
  assert.ok(kodlar('BALIKCI').includes('330'));
});

test('etkin dildeki ad da Türkçe ad da aranır', () => {
  try {
    for (const dil of ['en', 'ru', 'ar']) {
      dilAyarla(dil);
      assert.equal(kodlar(`330 ${renkAdi('siyah')}`)[0], '330', dil);
      assert.equal(kodlar('330 siyah')[0], '330', dil);
    }
  } finally {
    dilAyarla('tr');
  }
});
