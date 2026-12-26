import test from 'node:test';
import assert from 'node:assert/strict';
import { AskiFizik, KumasFizik, TekSecimKuyrugu } from '../src/sahne/kumasFizik.js';

// 5x5 kumaş ağı: üst sıra askıya sabit, kalan düğümler serbest.
function agKur() {
  const S = 5;
  const dinlenme = new Float32Array(S * S * 3);
  const sabitler = new Uint8Array(S * S);
  for (let y = 0; y < S; y += 1) {
    for (let x = 0; x < S; x += 1) {
      const i = y * S + x;
      dinlenme[i * 3] = (x - (S - 1) / 2) * 0.1;
      dinlenme[i * 3 + 1] = -y * 0.1;
      dinlenme[i * 3 + 2] = 0;
      sabitler[i] = y === 0 ? 1 : 0;
    }
  }
  const a = [];
  const b = [];
  const d = [];
  const k = [];
  const ekle = (i, j, sertlik) => {
    const dx = dinlenme[i * 3] - dinlenme[j * 3];
    const dy = dinlenme[i * 3 + 1] - dinlenme[j * 3 + 1];
    const dz = dinlenme[i * 3 + 2] - dinlenme[j * 3 + 2];
    a.push(i);
    b.push(j);
    d.push(Math.hypot(dx, dy, dz));
    k.push(sertlik);
  };
  for (let y = 0; y < S; y += 1) {
    for (let x = 0; x < S; x += 1) {
      const i = y * S + x;
      if (x + 1 < S) ekle(i, i + 1, 1);
      if (y + 1 < S) ekle(i, i + S, 1);
      if (x + 1 < S && y + 1 < S) {
        ekle(i, i + S + 1, 0.7);
        ekle(i + 1, i + S, 0.7);
      }
      if (x + 2 < S) ekle(i, i + 2, 0.25);
      if (y + 2 < S) ekle(i, i + S * 2, 0.2);
    }
  }
  return {
    dinlenme,
    sabitler,
    kisitlar: {
      a: Int32Array.from(a),
      b: Int32Array.from(b),
      d: Float32Array.from(d),
      k: Float32Array.from(k),
    },
  };
}

test('KumasFizik 900 adım boyunca kararlı kalır, NaN üretmez', () => {
  const fizik = new KumasFizik(agKur());
  for (let i = 0; i < 900; i += 1) {
    fizik.adim(1 / 60, i / 60);
  }
  assert.equal(fizik.bozulmaSayaci, 0);
  assert.equal(fizik.sifirlamaSayaci, 1);
  for (const deger of fizik.konum) assert.ok(Number.isFinite(deger));
  assert.ok(fizik.enBuyukSapma() < 2.5, 'kumaş makul aralıkta kalmalı');
  assert.ok(fizik.istatistik().adim > 600);
});

test('KumasFizik askıya sabitlenen düğümleri oynatmaz', () => {
  const veri = agKur();
  const fizik = new KumasFizik(veri);
  for (const i of [0, 1, 2, 3, 4]) {
    assert.equal(fizik.sabit[i], 1);
  }
  for (let i = 0; i < 240; i += 1) fizik.adim(1 / 60, i / 60);
  for (const i of [0, 1, 2, 3, 4]) {
    assert.ok(Math.abs(fizik.konum[i * 3 + 1] - fizik.dinlenme[i * 3 + 1]) < 1e-6);
  }
});

test('KumasFizik itki sonrası sönümlenir; sıfır dt ve bozuk dt zarar vermez', () => {
  const fizik = new KumasFizik(agKur());
  for (let i = 0; i < 120; i += 1) fizik.adim(1 / 60, i / 60);
  const once = fizik.hizKaresiOrtalama();
  fizik.itkiUygula(4.2, 0.3, 1.5);
  fizik.adim(1 / 60, 2);
  fizik.adim(1 / 60, 2.02);
  const sonra = fizik.hizKaresiOrtalama();
  assert.ok(sonra > once, 'itki hareketi artırmalı');
  for (let i = 0; i < 600; i += 1) fizik.adim(1 / 60, 2 + i / 60);
  assert.ok(fizik.hizKaresiOrtalama() < 0.05, 'hareket sönümlenmeli');
  fizik.adim(0);
  fizik.adim(NaN);
  fizik.adim(-1);
  fizik.itkiUygula(NaN, Infinity, 0);
  assert.equal(fizik.bozulmaSayaci, 0);
});

test('TekSecimKuyrugu hızlı seçimlerde yalnız en sonuncuyu tutar', () => {
  const kuyruk = new TekSecimKuyrugu();
  assert.equal(kuyruk.bosMu(), true);
  for (let i = 1; i <= 30; i += 1) kuyruk.teklif({ id: 'urun', renk: `r${i}` });
  assert.equal(kuyruk.bosMu(), false);
  const son = kuyruk.cek();
  assert.equal(son.renk, 'r30');
  assert.equal(kuyruk.bosMu(), true);
  assert.equal(kuyruk.cek(), null);
  assert.equal(kuyruk.sonUygulanan().renk, 'r30');
  assert.equal(kuyruk.sayac(), 30);
  kuyruk.teklif({ id: 'a', renk: 'x' });
  assert.equal(kuyruk.cek().id, 'a');
});

test('AskiFizik ray kayması askı sarkacına, etiket sarkacına ve kumaş itkisine bağlanır', () => {
  const fiz = new AskiFizik({ faz: 0.5 });
  fiz.yerlestir(0, 1.12);
  let maxSalZ = 0;
  let maxTagZ = 0;
  let maxClothIx = 0;
  for (let i = 0; i < 180; i += 1) {
    const out = fiz.adim(1 / 60, { hedefX: -0.68, hedefYaw: 0, zaman: i / 60, ruzgar: 0.6 });
    assert.ok(Number.isFinite(fiz.posX) && Number.isFinite(fiz.yaw));
    assert.ok(Number.isFinite(fiz.salZ) && Number.isFinite(fiz.tagZ));
    assert.ok(Number.isFinite(out.clothIx) && Number.isFinite(out.clothIz));
    maxSalZ = Math.max(maxSalZ, Math.abs(fiz.salZ));
    maxTagZ = Math.max(maxTagZ, Math.abs(fiz.tagZ));
    maxClothIx = Math.max(maxClothIx, Math.abs(out.clothIx));
  }
  assert.ok(Math.abs(fiz.posX - -0.68) < 0.02, 'ray hedef X konumuna oturmalı');
  assert.ok(Math.abs(fiz.yaw) < 0.03, 'burulma yayı öne (0) dönmeli');
  assert.ok(maxSalZ > 0.02, 'ray kayması askı sarkacını sallamalı');
  assert.ok(maxTagZ > 0.03, 'etiket sarkacı ikincil salınım üretmeli');
  assert.ok(maxClothIx > 0.1, 'kumaşa eylemsizlik kuvveti aktarılmalı');

  // Azaltılmış hareket modu doğrudan hedefe oturur ve salınım üretmez
  const outAz = fiz.adim(1 / 60, { hedefX: 1.2, hedefYaw: -1.12, azHareket: true });
  assert.equal(fiz.posX, 1.2);
  assert.equal(fiz.yaw, -1.12);
  assert.equal(fiz.salZ, 0);
  assert.equal(fiz.tagZ, 0);
  assert.equal(outAz.clothIx, 0);
});

test('KumasFizik yerelItkiUygula yalnız serbest düğümleri yerel olarak iter ve kararlıdır', () => {
  const fizik = new KumasFizik(agKur());
  for (let i = 0; i < 30; i += 1) fizik.adim(1 / 60, i / 60);
  const once = fizik.hizKaresiOrtalama();
  fizik.yerelItkiUygula(0, -0.25, 2.0, 1.4, 0.3);
  fizik.adim(1 / 60, 0.52);
  const sonra = fizik.hizKaresiOrtalama();
  assert.ok(sonra > once, 'yerel hava itkisi kumaş hareketini artırmalı');
  for (const i of [0, 1, 2, 3, 4]) {
    assert.ok(Math.abs(fizik.konum[i * 3 + 1] - fizik.dinlenme[i * 3 + 1]) < 1e-6);
  }
  assert.equal(fizik.bozulmaSayaci, 0);
});
