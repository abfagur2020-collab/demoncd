import test from 'node:test';
import assert from 'node:assert/strict';
import { depo, depoYap } from '../src/depo.js';
import { fisNoGecerli } from '../src/fisNo.js';
import { MARKA } from '../marka.config.js';
import { kaliciKoliYap, SON_ANAHTAR, YARIM_ANAHTAR } from '../src/kaliciKoli.js';

function saklamaIle(ad, sahteSaklama, fn) {
  const eskiTanim = Object.getOwnPropertyDescriptor(globalThis, ad);
  if (typeof sahteSaklama === 'function') {
    Object.defineProperty(globalThis, ad, {
      get: sahteSaklama,
      configurable: true,
    });
  } else {
    Object.defineProperty(globalThis, ad, {
      value: sahteSaklama,
      configurable: true,
      writable: true,
    });
  }
  try {
    fn();
  } finally {
    if (eskiTanim) {
      Object.defineProperty(globalThis, ad, eskiTanim);
    } else {
      delete globalThis[ad];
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
  assert.equal(durum.fisNo, '');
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

test('aynı sekmede yenileme benzetimi koliyi ve fiş numarasını korur', () => {
  const oturum = bellekSaklamaYap();
  const yerel = bellekSaklamaYap();

  const d1 = depoYap(undefined, { kalici: kaliciKoliYap({ oturum, yerel }) });
  const yeniKoli = [{ id: 'bluz', renk: 'bordo', seri: 2 }];
  d1.yaz({ koli: yeniKoli });

  const uretilenNo = d1.al().fisNo;
  assert.ok(fisNoGecerli(uretilenNo));
  assert.ok(uretilenNo.startsWith(`${MARKA.fisOnEk}-`));

  // Yenileme: aynı oturum, yeni depoYap
  const d2 = depoYap(undefined, { kalici: kaliciKoliYap({ oturum, yerel }) });
  assert.deepEqual(d2.al().koli, yeniKoli);
  assert.equal(d2.al().fisNo, uretilenNo);
  assert.equal(d2.yarim.oku(), null);
});

test('yeni ziyarette ncd-koli-son kaydı ncd-koli-yarim anahtarına taşınır ve koli boş başlar', () => {
  const yerel = bellekSaklamaYap({
    'ncd-koli': JSON.stringify([{ id: 'bluz', renk: 'siyah', seri: 9 }]),
  });

  const d1 = depoYap(undefined, { kalici: { oturum: bellekSaklamaYap(), yerel } });
  const ilkKoli = [{ id: 'body', renk: 'siyah', seri: 3 }];
  d1.yaz({ koli: ilkKoli });
  const ilkNo = d1.al().fisNo;

  // Yeni ziyaret: boş oturum, aynı yerel
  const d2 = depoYap(undefined, { kalici: { oturum: bellekSaklamaYap(), yerel } });
  assert.deepEqual(d2.al().koli, []);
  assert.equal(d2.al().fisNo, '');
  assert.equal(yerel.getItem(SON_ANAHTAR), null);
  assert.ok(yerel.getItem(YARIM_ANAHTAR));

  // Eski 'ncd-koli' anahtarı silinmez ve okunmaz
  assert.ok(yerel.getItem('ncd-koli'));

  const yarim = d2.yarim.oku();
  assert.deepEqual(yarim.koli, ilkKoli);
  assert.equal(yarim.fisNo, ilkNo);

  d2.yarim.sil();
  assert.equal(d2.yarim.oku(), null);
});

test('fisNo kuralları: boş->dolu üretir, dolu->dolu korur, açık fisNo kullanır, dolu->boş sıfırlar', () => {
  const oturum = bellekSaklamaYap();
  const yerel = bellekSaklamaYap();
  const d = depoYap(undefined, { kalici: { oturum, yerel } });

  const gorulen = [];
  d.dinle((yeni) => {
    gorulen.push({ koliUzunluk: yeni.koli.length, fisNo: yeni.fisNo, ayniMi: d.al() === yeni });
  });

  // boş -> dolu: yeni fisNo
  d.yaz({ koli: [{ id: 'bluz', renk: 'bordo', seri: 1 }] });
  const ilkNo = d.al().fisNo;
  assert.ok(fisNoGecerli(ilkNo));

  // dolu -> dolu: mevcut fisNo korunur
  d.yaz({ koli: [{ id: 'bluz', renk: 'bordo', seri: 2 }] });
  assert.equal(d.al().fisNo, ilkNo);

  // link yükleme: açık fisNo kullanılır
  const linkNo = 'NCD-261228-K7QF';
  d.yaz({ koli: [{ id: 'body', renk: 'siyah', seri: 4 }], fisNo: linkNo });
  assert.equal(d.al().fisNo, linkNo);

  // dolu -> boş: fisNo boşalır ve kayıtlar silinir
  d.yaz({ koli: [] });
  assert.equal(d.al().fisNo, '');
  assert.equal(oturum.getItem('ncd-koli-oturum'), null);
  assert.equal(yerel.getItem('ncd-koli-son'), null);

  assert.equal(gorulen.length, 4);
  assert.ok(gorulen.every((g) => g.ayniMi));
  assert.equal(gorulen[0].fisNo, ilkNo);
  assert.equal(gorulen[2].fisNo, linkNo);
  assert.equal(gorulen[3].fisNo, '');
});

test('localStorage ve sessionStorage hata verdiğinde sessizce bellekte sürer', () => {
  saklamaIle(
    'localStorage',
    () => {
      throw new Error('SecurityError');
    },
    () => {
      saklamaIle(
        'sessionStorage',
        () => {
          throw new Error('SecurityError');
        },
        () => {
          const d = depoYap({ koli: [] });
          d.yaz({ koli: [{ id: 'body', renk: 'siyah', seri: 3 }] });
          assert.deepEqual(d.al().koli, [{ id: 'body', renk: 'siyah', seri: 3 }]);
          assert.ok(fisNoGecerli(d.al().fisNo));
        }
      );
    }
  );

  const bozukSaklama = {
    getItem() {
      throw new Error('Okuma hatası');
    },
    setItem() {
      throw new Error('QuotaExceededError');
    },
    removeItem() {
      throw new Error('Silme hatası');
    },
  };

  const d = depoYap(undefined, { kalici: { oturum: bozukSaklama, yerel: bozukSaklama } });
  d.yaz({ koli: [{ id: 'bluz', renk: 'bordo', seri: 2 }] });
  assert.deepEqual(d.al().koli, [{ id: 'bluz', renk: 'bordo', seri: 2 }]);
  assert.equal(d.yarim.oku(), null);
});
