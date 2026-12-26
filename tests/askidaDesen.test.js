import test from 'node:test';
import assert from 'node:assert/strict';
import { KATALOG } from '../src/urunler.js';
import {
  desenTipi,
  desenUret,
  parcaFizikVerisi,
  parcaGeometriVerisi,
} from '../src/sahne/askidaDesen.js';
import { KumasFizik } from '../src/sahne/kumasFizik.js';

test('54 ürünün tamamı için kalıp üretilir; hücre, düğüm ve askı sabiti vardır', () => {
  const tipler = new Set();
  for (const urun of KATALOG) {
    const desen = desenUret(urun);
    const tip = desenTipi(urun);
    tipler.add(tip);
    assert.ok(desen.parcalar.length >= 1, `${urun.id}: parça yok`);
    assert.ok(desen.en > 0.3 && desen.boy > 0.3, `${urun.id}: boyut anlamsız`);
    for (const parca of desen.parcalar) {
      assert.ok(parca.hucreler.length >= 40, `${urun.id}: çok az hücre`);
      assert.ok(parca.dugumSayisi >= 20, `${urun.id}: çok az düğüm`);
      assert.ok(parca.sabitIndeksler.length >= 2, `${urun.id}: askı noktası yok`);
      assert.ok(parca.kisitlar.a.length > parca.dugumSayisi, `${urun.id}: kısıt yok`);
      for (const n of parca.dugumler) {
        assert.ok(Number.isFinite(n.x) && Number.isFinite(n.y), `${urun.id}: sonsuz düğüm`);
      }
      for (const i of parca.sabitIndeksler) {
        assert.ok(parca.dugumGrid[i * 2 + 1] === 0, `${urun.id}: sabit düğüm üst sırada değil`);
      }
      for (let i = 0; i < parca.hucreler.length; i += 2) {
        const c = parca.hucreler[i];
        const r = parca.hucreler[i + 1];
        assert.ok(c >= 0 && r >= 0, `${urun.id}: hücre sınır dışı`);
      }
    }
    if (tip === 'takim') assert.equal(desen.parcalar.length, 2, `${urun.id}: takım iki parça olmalı`);
    else assert.equal(desen.parcalar.length, 1);
  }
  for (const beklenen of ['ust', 'body', 'takim', 'palazzo', 'duz', 'balon', 'ispanyol', 'tayt', 'battal-tayt', 'battal-palazzo']) {
    assert.ok(tipler.has(beklenen), `kalıp tipi kullanılmadı: ${beklenen}`);
  }
});

test('geometri ve fizik verisi tüm katalogda tutarlı indeks üretir', () => {
  for (const urun of KATALOG) {
    const desen = desenUret(urun);
    for (const parca of desen.parcalar) {
      const fiz = parcaFizikVerisi(parca);
      const geo = parcaGeometriVerisi(parca);
      assert.equal(fiz.dinlenme.length, parca.dugumSayisi * 2 * 3);
      assert.equal(fiz.sabitler.length, parca.dugumSayisi * 2);
      assert.equal(geo.toplamDugum, parca.dugumSayisi * 2);
      assert.equal(geo.indeks.length, (parca.hucreler.length / 2) * 6 * 2);
      const ustSinir = parca.dugumSayisi * 2;
      for (const idx of geo.indeks) assert.ok(idx >= 0 && idx < ustSinir, `${urun.id}: indeks taşması`);
      for (let i = 0; i < parca.hucreler.length; i += 2) {
        const c = parca.hucreler[i];
        const r = parca.hucreler[i + 1];
        for (const [dc, dr] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
          assert.ok(parca.harita[(r + dr) * (parca.sutun + 1) + (c + dc)] >= 0, `${urun.id}: hücre köşesi eksik`);
        }
      }
      for (const v of geo.uv) assert.ok(v >= 0 && v <= 1);
    }
  }
});

test('örnek kalıplar (bluz, palazzo, tayt, takım, battal) fizikte 240 adım kararlı kalır', () => {
  const ornekler = ['bluz', 'palazzo', 'balon', 'ispanyol', 'k051-1', 'k1039', 'k075-11', 'k300', 'fermuarli'];
  for (const id of ornekler) {
    const urun = KATALOG.find((u) => u.id === id);
    assert.ok(urun, `ürün yok: ${id}`);
    const desen = desenUret(urun);
    for (const parca of desen.parcalar) {
      const fiz = new KumasFizik(parcaFizikVerisi(parca));
      for (let i = 0; i < 240; i += 1) fiz.adim(1 / 60, i / 60);
      assert.equal(fiz.bozulmaSayaci, 0, `${id} ${parca.tip}: bozulma`);
      for (const deger of fiz.konum) assert.ok(Number.isFinite(deger), `${id}: NaN`);
      for (const i of parca.sabitIndeksler) {
        assert.ok(Math.abs(fiz.konum[i * 3] - fiz.dinlenme[i * 3]) < 1e-5, `${id}: sabit düğüm kaydı`);
      }
      assert.ok(fiz.enBuyukSapma() < 2.2, `${id}: aşırı sapma ${fiz.enBuyukSapma()}`);
    }
  }
});
