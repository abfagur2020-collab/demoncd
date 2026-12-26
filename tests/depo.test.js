import test from 'node:test';
import assert from 'node:assert/strict';
import { depo, depoYap } from '../src/depo.js';

function localStorageIle(sahteSaklama, fn) {
  const eskiTanim = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  if (typeof sahteSaklama === 'function') {
    Object.defineProperty(globalThis, 'localStorage', {
      get: sahteSaklama,
      configurable: true,
    });
  } else {
    Object.defineProperty(globalThis, 'localStorage', {
      value: sahteSaklama,
      configurable: true,
      writable: true,
    });
  }
  try {
    fn();
  } finally {
    if (eskiTanim) {
      Object.defineProperty(globalThis, 'localStorage', eskiTanim);
    } else {
      delete globalThis.localStorage;
    }
  }
}

function bellekSaklamaYap(baslangic = {}) {
  const veri = new Map(Object.entries(baslangic));
  return {
    getItem(anahtar) {
      return veri.has(anahtar) ? veri.get(anahtar) : null;
    },
    setItem(anahtar, deger) {
      veri.set(anahtar, String(deger));
    },
    removeItem(anahtar) {
      veri.delete(anahtar);
    },
  };
}

test('varsayılan depo örneği beklenen başlangıç durumunu taşır', () => {
  const durum = depo.al();
  assert.equal(durum.urun, 'bluz');
  assert.equal(durum.renk, 'bordo');
  assert.deepEqual(durum.ust, { id: 'bluz', renk: 'bordo' });
  assert.deepEqual(durum.alt, { id: 'palazzo', renk: 'siyah' });
  assert.equal(durum.gorunum, 'manken');
  assert.equal(durum.seri, 3);
  assert.deepEqual(durum.koli, []);
});

test('yaz sığ birleştirir, dinle(fn) (yeni, eski) alır ve abonelikten çıkılabilir', () => {
  const d = depoYap({ urun: 'bluz', seri: 3 });
  const cagrilar = [];

  const birak = d.dinle((yeni, eski) => {
    cagrilar.push({ yeni, eski });
  });

  d.yaz({ seri: 5 });
  assert.deepEqual(d.al(), { urun: 'bluz', seri: 5 });
  assert.equal(cagrilar.length, 1);
  assert.deepEqual(cagrilar[0].eski, { urun: 'bluz', seri: 3 });
  assert.deepEqual(cagrilar[0].yeni, { urun: 'bluz', seri: 5 });

  birak();
  d.yaz({ urun: 'body' });
  assert.equal(cagrilar.length, 1);
  assert.deepEqual(d.al(), { urun: 'body', seri: 5 });
});

test('dinleyicilerden biri hata fırlatırsa diğerleri yine çalışır ve console.error çağrılır', () => {
  const d = depoYap({ seri: 1 });
  const iz = [];
  const hatalar = [];
  const orijinalError = console.error;
  console.error = (...argumanlar) => {
    hatalar.push(argumanlar);
  };

  try {
    d.dinle((yeni) => iz.push(`ilk:${yeni.seri}`));
    d.dinle(() => {
      throw new Error('beklenen dinleyici hatası');
    });
    d.dinle((yeni) => iz.push(`son:${yeni.seri}`));

    d.yaz({ seri: 4 });
  } finally {
    console.error = orijinalError;
  }

  assert.deepEqual(iz, ['ilk:4', 'son:4']);
  assert.equal(hatalar.length, 1);
  assert.equal(hatalar[0][0].message, 'beklenen dinleyici hatası');
});

test('koli ncd-koli anahtarında saklanır, okunur ve bozuk veride boş başlar', () => {
  const saklama = bellekSaklamaYap();

  localStorageIle(saklama, () => {
    const d1 = depoYap({ seri: 3, koli: [] });
    const yeniKoli = [{ id: 'bluz', renk: 'bordo', seri: 2 }];
    d1.yaz({ koli: yeniKoli });

    assert.equal(saklama.getItem('ncd-koli'), JSON.stringify(yeniKoli));

    const d2 = depoYap({ seri: 3, koli: [] });
    assert.deepEqual(d2.al().koli, yeniKoli);

    saklama.setItem('ncd-koli', '{bozuk json');
    const d3 = depoYap({ seri: 3, koli: [] });
    assert.deepEqual(d3.al().koli, []);

    saklama.setItem('ncd-koli', JSON.stringify([{ id: 'eski_urun' }]));
    const d4 = depoYap({ seri: 3, koli: [] });
    assert.deepEqual(d4.al().koli, []);
  });
});

test('localStorage hata verdiğinde (gizli mod / kota aşımı) sessizce bellekte sürer', () => {
  localStorageIle(
    () => {
      throw new Error('SecurityError');
    },
    () => {
      const d = depoYap({ koli: [] });
      d.yaz({ koli: [{ id: 'body', renk: 'siyah', seri: 3 }] });
      assert.deepEqual(d.al().koli, [{ id: 'body', renk: 'siyah', seri: 3 }]);
    }
  );

  const bozukSaklama = {
    getItem() {
      throw new Error('Okuma hatası');
    },
    setItem() {
      throw new Error('QuotaExceededError');
    },
  };

  localStorageIle(bozukSaklama, () => {
    const d = depoYap({ koli: [] });
    d.yaz({ koli: [{ id: 'palazzo', renk: 'kahve', seri: 2 }] });
    assert.deepEqual(d.al().koli, [{ id: 'palazzo', renk: 'kahve', seri: 2 }]);
  });
});
