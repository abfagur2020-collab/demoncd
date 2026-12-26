import test from 'node:test';
import assert from 'node:assert/strict';
import { kolAcilari, yerlestir, yumusat } from '../src/deneme/yerlestir.js';

function bosNoktalar() {
  return Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 0 }));
}

/**
 * Manken referansında (metre) duruş üretip piksel uzayı üzerinden [0..1] normalize eder.
 * Manken: omuz y=1.40 (arası 0.30), kalça y=0.88 (arası 0.18), bilek y=0.09.
 */
function pozUret({
  en = 1000,
  boy = 1000,
  olcek = 500, // px/m
  merkezX = en * 0.5,
  omuzEkranY = 200,
  egimDerece = 0,
  donusDerece = 0,
  gorunurluk = 0.92,
} = {}) {
  const noktalar = bosNoktalar();
  const egim = (egimDerece * Math.PI) / 180;
  const donus = (donusDerece * Math.PI) / 180;
  const cosE = Math.cos(egim);
  const sinE = Math.sin(egim);
  const cosD = Math.cos(donus);
  const sinD = Math.sin(donus);

  // Manken yerel koordinatı (omuz merkezine göre metre: +x sol omuz/ekran sağı, +y aşağı ekran)
  const ekle = (indeks, mx, my, vis = gorunurluk) => {
    const xDonuk = mx * cosD;
    const zDonuk = mx * sinD; // MediaPipe z: pozitif = kameradan uzak
    const px = merkezX + (xDonuk * cosE - my * sinE) * olcek;
    const py = omuzEkranY + (xDonuk * sinE + my * cosE) * olcek;
    const pz = zDonuk * olcek;
    noktalar[indeks] = {
      x: px / en,
      y: py / boy,
      z: pz / en,
      visibility: vis,
    };
  };

  ekle(11, +0.15, 0); // sol omuz (görüntüde sağda)
  ekle(12, -0.15, 0); // sağ omuz (görüntüde solda)
  ekle(23, +0.09, 0.52); // sol kalça
  ekle(24, -0.09, 0.52); // sağ kalça
  ekle(27, +0.09, 1.31); // sol ayak bileği (0.52 + 0.79 = 1.31)
  ekle(28, -0.09, 1.31); // sağ ayak bileği

  return noktalar;
}

function tumAlanlarSonlu(sonuc) {
  assert.ok(sonuc && typeof sonuc === 'object');
  for (const anahtar of ['x', 'y', 'olcek', 'aci', 'donus', 'guven']) {
    assert.equal(typeof sonuc[anahtar], 'number', `${anahtar} sayı olmalı`);
    assert.ok(Number.isFinite(sonuc[anahtar]), `${anahtar} sonlu olmalı`);
    assert.ok(!Number.isNaN(sonuc[anahtar]), `${anahtar} NaN olmamalı`);
  }
}

test('düz duruş: üst ve alt referans konum, ölçek ve sıfır açı üretir', () => {
  const noktalar = pozUret({ en: 1000, boy: 1200, olcek: 500, merkezX: 500, omuzEkranY: 220 });

  const ust = yerlestir(noktalar, { tur: 'ust', en: 1000, boy: 1200 });
  tumAlanlarSonlu(ust);
  assert.ok(Math.abs(ust.x - 500) < 1e-6);
  assert.ok(Math.abs(ust.y - 220) < 1e-6);
  assert.ok(Math.abs(ust.olcek - 500) < 1e-6);
  assert.ok(Math.abs(ust.aci) < 1e-6);
  assert.ok(Math.abs(ust.donus) < 1e-6);
  assert.ok(Math.abs(ust.guven - 0.92) < 1e-6);

  const alt = yerlestir(noktalar, { tur: 'alt', en: 1000, boy: 1200 });
  tumAlanlarSonlu(alt);
  assert.ok(Math.abs(alt.x - 500) < 1e-6);
  assert.ok(Math.abs(alt.y - (220 + 0.52 * 500)) < 1e-6);
  assert.ok(Math.abs(alt.olcek - 500) < 1e-6);
  assert.ok(Math.abs(alt.aci) < 1e-6);
  assert.ok(Math.abs(alt.donus) < 1e-6);
});

test('15° eğik duruş: eğim açısı doğru bulunur ve ölçek korunur', () => {
  const beklenenAci = (15 * Math.PI) / 180;
  const noktalar = pozUret({ en: 1000, boy: 1200, olcek: 480, egimDerece: 15 });

  const ust = yerlestir(noktalar, { tur: 'ust', en: 1000, boy: 1200 });
  tumAlanlarSonlu(ust);
  assert.ok(Math.abs(ust.aci - beklenenAci) < 1e-4);
  assert.ok(Math.abs(ust.olcek - 480) < 1e-3);

  const alt = yerlestir(noktalar, { tur: 'alt', en: 1000, boy: 1200 });
  tumAlanlarSonlu(alt);
  assert.ok(Math.abs(alt.aci - beklenenAci) < 1e-4);
  assert.ok(Math.abs(alt.olcek - 480) < 1e-3);
});

test('yan dönük duruş: omuz daralsa da ölçek gövde boyundan gelir, dönüş ±60° kırpılır', () => {
  const sagYan = pozUret({ en: 1000, boy: 1200, olcek: 520, donusDerece: 85 });
  const ust = yerlestir(sagYan, { tur: 'ust', en: 1000, boy: 1200 });
  tumAlanlarSonlu(ust);
  assert.ok(Math.abs(ust.olcek - 520) < 1e-3, 'ölçek gövde boyundan korunmalı');
  assert.ok(Math.abs(ust.donus - Math.PI / 3) < 1e-4, '+60° sınırına kırpılmalı');
  assert.ok(Math.abs(ust.aci) < 1e-3, 'yan duruşta eğim sıçramamalı');

  const solYan = pozUret({ en: 1000, boy: 1200, olcek: 520, donusDerece: -85 });
  const ustSol = yerlestir(solYan, { tur: 'ust', en: 1000, boy: 1200 });
  tumAlanlarSonlu(ustSol);
  assert.ok(Math.abs(ustSol.donus + Math.PI / 3) < 1e-4, '-60° sınırına kırpılmalı');
});

test('eksik nokta veya düşük görünürlük null döner', () => {
  assert.equal(yerlestir(null, { tur: 'ust', en: 800, boy: 600 }), null);
  assert.equal(yerlestir([], { tur: 'ust', en: 800, boy: 600 }), null);

  const omuzEksik = pozUret();
  omuzEksik[11].visibility = 0.49;
  assert.equal(yerlestir(omuzEksik, { tur: 'ust', en: 1000, boy: 1000 }), null);

  const kalcaEksik = pozUret();
  kalcaEksik[24] = undefined;
  assert.equal(yerlestir(kalcaEksik, { tur: 'ust', en: 1000, boy: 1000 }), null);
  assert.equal(yerlestir(kalcaEksik, { tur: 'alt', en: 1000, boy: 1000 }), null);

  const bilekVeOmuzYok = pozUret();
  bilekVeOmuzYok[11].visibility = 0.1;
  bilekVeOmuzYok[27].visibility = 0.1;
  bilekVeOmuzYok[28].visibility = 0.1;
  assert.equal(yerlestir(bilekVeOmuzYok, { tur: 'alt', en: 1000, boy: 1000 }), null);
});

test('bilek yok: alt giysi ölçeği gövde boyundan hesaplanır ve konum kalçadandır', () => {
  const noktalar = pozUret({ en: 900, boy: 1400, olcek: 450, merkezX: 420, omuzEkranY: 180 });
  noktalar[27].visibility = 0.2;
  noktalar[28].visibility = 0.1;

  const alt = yerlestir(noktalar, { tur: 'alt', en: 900, boy: 1400 });
  tumAlanlarSonlu(alt);
  assert.ok(Math.abs(alt.x - 420) < 1e-6);
  assert.ok(Math.abs(alt.y - (180 + 0.52 * 450)) < 1e-6);
  assert.ok(Math.abs(alt.olcek - 450) < 1e-4);
});

test('en/boy farklı oranlar: yatay ve dikey çerçevelerde piksel ölçeği doğru hesaplanır', () => {
  const yatayPoz = pozUret({ en: 1920, boy: 1080, olcek: 420, merkezX: 960, omuzEkranY: 160, egimDerece: -10 });
  const yatayUst = yerlestir(yatayPoz, { tur: 'ust', en: 1920, boy: 1080 });
  tumAlanlarSonlu(yatayUst);
  assert.ok(Math.abs(yatayUst.x - 960) < 1e-5);
  assert.ok(Math.abs(yatayUst.y - 160) < 1e-5);
  assert.ok(Math.abs(yatayUst.olcek - 420) < 1e-3);
  assert.ok(Math.abs(yatayUst.aci - (-10 * Math.PI) / 180) < 1e-4);

  const dikeyPoz = pozUret({ en: 720, boy: 1600, olcek: 610, merkezX: 360, omuzEkranY: 250, donusDerece: 30 });
  const dikeyAlt = yerlestir(dikeyPoz, { tur: 'alt', en: 720, boy: 1600 });
  tumAlanlarSonlu(dikeyAlt);
  assert.ok(Math.abs(dikeyAlt.x - 360) < 1e-5);
  assert.ok(Math.abs(dikeyAlt.olcek - 610) < 1e-3);
  assert.ok(Math.abs(dikeyAlt.donus - (30 * Math.PI) / 180) < 1e-3);
});

test('NaN girmez ve yumusat büyük sıçramada hızlı yaklaşır', () => {
  const gecerli = pozUret({ en: 800, boy: 1000, olcek: 400 });

  assert.equal(yerlestir(gecerli, { tur: 'ust', en: Number.NaN, boy: 1000 }), null);
  assert.equal(yerlestir(gecerli, { tur: 'ust', en: 800, boy: 0 }), null);
  assert.equal(yerlestir(gecerli, { tur: 'ust', en: -800, boy: Infinity }), null);
  assert.equal(yerlestir(gecerli, { tur: 'gecersiz', en: 800, boy: 1000 }), null);

  const bozukNoktali = pozUret();
  bozukNoktali[11].x = Number.NaN;
  assert.equal(yerlestir(bozukNoktali, { tur: 'ust', en: 1000, boy: 1000 }), null);

  const bozukZ = pozUret();
  bozukZ[12].z = Number.NaN;
  assert.equal(yerlestir(bozukZ, { tur: 'ust', en: 1000, boy: 1000 }), null);

  // Üst üste çakışan sıfır boyutlu noktalar -> null (sıfıra bölme / NaN yok)
  const cokus = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 1 }));
  assert.equal(yerlestir(cokus, { tur: 'ust', en: 1000, boy: 1000 }), null);

  // yumusat testleri
  const baz = { x: 400, y: 200, olcek: 500, aci: 0, donus: 0, guven: 0.9 };
  const kucukHedef = { x: 405, y: 200, olcek: 500, aci: 0, donus: 0, guven: 0.9 };
  const buyukHedef = { x: 650, y: 200, olcek: 500, aci: 0, donus: 0, guven: 0.9 };

  const kucukAdim = yumusat(baz, kucukHedef, 1 / 60);
  const buyukAdim = yumusat(baz, buyukHedef, 1 / 60);
  tumAlanlarSonlu(kucukAdim);
  tumAlanlarSonlu(buyukAdim);

  const kucukOran = (kucukAdim.x - baz.x) / (kucukHedef.x - baz.x);
  const buyukOran = (buyukAdim.x - baz.x) / (buyukHedef.x - baz.x);
  assert.ok(buyukOran > kucukOran * 2, 'büyük sıçramada yaklaşım oranı çok daha hızlı olmalı');

  const nanDt = yumusat(baz, buyukHedef, Number.NaN);
  tumAlanlarSonlu(nanDt);

  const nanOnceki = yumusat({ ...baz, x: Number.NaN }, kucukHedef, 0.016);
  tumAlanlarSonlu(nanOnceki);
});

test('kolAcilari: dinlenmede 0, yana açılan kolda doğru dönüş, görünmeyende 0', () => {
  const secenek = { en: 1000, boy: 1000 };
  const px = (x, y) => ({ x: 0.5 + x * 0.5, y: 0.9 - y * 0.5, z: 0, visibility: 0.9 });
  const n = bosNoktalar();
  n[11] = px(0.15, 1.392);
  n[12] = px(-0.15, 1.392);
  assert.deepEqual(kolAcilari(n, secenek).arti, { ustKol: 0, onKol: 0 });

  n[13] = px(0.292, 1.145);
  n[15] = px(0.392, 0.905);
  n[14] = px(-0.435, 1.392); // sağ kol tam yana açık
  n[16] = px(-0.7, 1.392);
  const k = kolAcilari(n, secenek);
  assert.ok(Math.abs(k.arti.ustKol) < 1e-6 && Math.abs(k.arti.onKol) < 1e-6);
  assert.ok(Math.abs(k.eksi.ustKol - Math.atan2(0.247, 0.142)) < 1e-6);
  assert.ok(Math.abs(k.eksi.onKol - Math.atan2(0.24, 0.1)) < 1e-6);
});
