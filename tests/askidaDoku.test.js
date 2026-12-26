import test from 'node:test';
import assert from 'node:assert/strict';
import { KATALOG, RENKLER } from '../src/urunler.js';
import { DokuOnbellegi, dokuAnahtari, dokuPlani } from '../src/sahne/askidaDoku.js';

test('dokuPlani 54 ürün ve tüm renkler için geçerli plan üretir', () => {
  for (const urun of KATALOG) {
    for (const renkId of urun.renkler) {
      const renk = RENKLER[renkId];
      const plan = dokuPlani(urun, renk);
      assert.ok(plan.hex.startsWith('#'), `${urun.id}/${renkId}: hex yok`);
      assert.ok(plan.cizgiSayisi >= 7 && plan.cizgiSayisi <= 30);
      if (renk.hex2) {
        assert.equal(plan.hex2, renk.hex2, `${urun.id}/${renkId}: iki renk kayboldu`);
        assert.ok(plan.cizgili || plan.leopar, `${urun.id}/${renkId}: iki renk çizgi ya da leopar olmalı`);
      }
      assert.equal(typeof plan.fermuar, 'boolean');
      assert.ok(Number.isInteger(plan.tohum));
    }
  }
  const ince = KATALOG.find((u) => u.ad.includes('İnce çizgili'));
  assert.ok(ince);
  assert.ok(dokuPlani(ince, RENKLER.lacivert).cizgiSayisi > dokuPlani(ince, RENKLER.lacivert).cizgiSayisi - 1);
  const kalin = KATALOG.find((u) => u.ad.includes('kalın çizgili'));
  assert.ok(dokuPlani(kalin, RENKLER['haki-kahve']).cizgili);
  assert.equal(dokuPlani(kalin, RENKLER['haki-kahve']).hex2, RENKLER['haki-kahve'].hex2);
  const leopar = KATALOG.find((u) => u.ad.includes('leopar'));
  assert.ok(dokuPlani(leopar, RENKLER.bordo).leopar);
  const fermuarli = KATALOG.find((u) => u.id === 'fermuarli');
  assert.ok(dokuPlani(fermuarli, RENKLER.grimelanj).fermuar);
  const mont = KATALOG.find((u) => u.id === 'fermuarli');
  assert.equal(dokuAnahtari(mont, 'grimelanj', true), 'fermuarli|grimelanj|z');
});

test('DokuOnbellegi LRU sırasını korur, azami boyutu aşmaz ve tahliye edileni dispose eder', () => {
  const onbellek = new DokuOnbellegi(4);
  let disposeSayisi = 0;
  const yap = (ad) => ({ ad, dispose() { disposeSayisi += 1; } });
  for (const ad of ['a', 'b', 'c', 'd']) onbellek.al(ad, () => yap(ad));
  // 'a' en eski; dokunulursa 'b' en eski olur
  onbellek.al('a', () => yap('a-yeni'));
  onbellek.al('e', () => yap('e'));
  assert.equal(onbellek.boyut(), 4);
  assert.deepEqual([...onbellek.kayitlar.keys()], ['c', 'd', 'a', 'e']);
  assert.equal(disposeSayisi, 1);
  // Aynı anahtar yeniden üretilmez
  const onceki = onbellek.uretim;
  onbellek.al('e', () => yap('e-yeni'));
  assert.equal(onbellek.uretim, onceki);
  onbellek.temizle();
  assert.equal(onbellek.boyut(), 0);
  assert.equal(disposeSayisi, 5);
});
