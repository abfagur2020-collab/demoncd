import test from 'node:test';
import assert from 'node:assert/strict';
import {
  OTURUM_ANAHTAR,
  SON_ANAHTAR,
  YARIM_ANAHTAR,
  OTUZ_GUN_MS,
  kaliciKoliYap,
  kolileriBirlestir,
  koliAyni,
} from '../src/kaliciKoli.js';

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

const GECERLI_NO = 'NCD-261228-K7QF';

test('yaz oturum ve son kayıtlarını yazar, oku oturumdan geri okur', () => {
  const oturum = bellekSaklamaYap();
  const yerel = bellekSaklamaYap();
  const k = kaliciKoliYap({ oturum, yerel, simdi: () => 1_700_000_000_000 });

  const koli = [{ id: 'bluz', renk: 'bordo', seri: 2 }];
  k.yaz({ koli, fisNo: GECERLI_NO });

  assert.deepEqual(k.oku(), { koli, fisNo: GECERLI_NO });
  assert.ok(oturum.getItem(OTURUM_ANAHTAR));
  assert.ok(yerel.getItem(SON_ANAHTAR));
});

test('boş koli yazılınca oturum ve son kayıtları silinir', () => {
  const oturum = bellekSaklamaYap();
  const yerel = bellekSaklamaYap();
  const k = kaliciKoliYap({ oturum, yerel });

  k.yaz({ koli: [{ id: 'bluz', renk: 'siyah', seri: 1 }], fisNo: GECERLI_NO });
  assert.ok(k.oku());

  k.yaz({ koli: [], fisNo: '' });
  assert.equal(k.oku(), null);
  assert.equal(oturum.getItem(OTURUM_ANAHTAR), null);
  assert.equal(yerel.getItem(SON_ANAHTAR), null);
});

test('bozuk JSON ve geçersiz kayıtlar null döner, geçersiz kalemler ve fisNo süzülür', () => {
  const oturum = bellekSaklamaYap({ [OTURUM_ANAHTAR]: '{bozuk-json' });
  const yerel = bellekSaklamaYap({ [YARIM_ANAHTAR]: '[]' });
  const k = kaliciKoliYap({ oturum, yerel });

  assert.equal(k.oku(), null);
  assert.equal(k.yarimOku(), null);

  oturum.setItem(
    OTURUM_ANAHTAR,
    JSON.stringify({
      v: 1,
      koli: [
        { id: 'bluz', renk: 'bordo', seri: 2 },
        { id: 'olmayan-urun', renk: 'siyah', seri: 3 },
        { id: 'bluz', renk: 'olmayan-renk', seri: 1 },
      ],
      fisNo: 'GECERSIZ-NO',
      zaman: 1_700_000_000_000,
    })
  );

  assert.deepEqual(k.oku(), {
    koli: [{ id: 'bluz', renk: 'bordo', seri: 2 }],
    fisNo: '',
  });
});

test('sonuYarimaTasi ncd-koli-son kaydını ncd-koli-yarim anahtarına taşır ve yarimSil temizler', () => {
  let simdiDeger = 1_700_000_000_000;
  const yerel = bellekSaklamaYap();
  const k1 = kaliciKoliYap({ oturum: bellekSaklamaYap(), yerel, simdi: () => simdiDeger });
  const koli = [{ id: 'body', renk: 'siyah', seri: 3 }];
  k1.yaz({ koli, fisNo: GECERLI_NO });

  // Yeni ziyaret: oturum boş, yerel aynı
  const k2 = kaliciKoliYap({ oturum: bellekSaklamaYap(), yerel, simdi: () => simdiDeger });
  assert.equal(k2.oku(), null);
  assert.equal(k2.sonuYarimaTasi(), true);
  assert.equal(yerel.getItem(SON_ANAHTAR), null);

  const yarim = k2.yarimOku();
  assert.deepEqual(yarim, { koli, fisNo: GECERLI_NO, zaman: simdiDeger });

  k2.yarimSil();
  assert.equal(k2.yarimOku(), null);
  assert.equal(yerel.getItem(YARIM_ANAHTAR), null);
});

test('30 günden eski yarım koli kaydı null döner', () => {
  const baslangic = 1_700_000_000_000;
  let simdiDeger = baslangic;
  const yerel = bellekSaklamaYap({
    [YARIM_ANAHTAR]: JSON.stringify({
      v: 1,
      koli: [{ id: 'bluz', renk: 'siyah', seri: 2 }],
      fisNo: GECERLI_NO,
      zaman: baslangic,
    }),
  });

  const k = kaliciKoliYap({ oturum: null, yerel, simdi: () => simdiDeger });

  simdiDeger = baslangic + OTUZ_GUN_MS - 1000;
  assert.ok(k.yarimOku());

  simdiDeger = baslangic + OTUZ_GUN_MS + 1;
  assert.equal(k.yarimOku(), null);
});

test('setItem, getItem ve removeItem hata atınca hiçbir çağrı patlamaz', () => {
  const bozuk = {
    getItem() {
      throw new Error('SecurityError');
    },
    setItem() {
      throw new Error('QuotaExceededError');
    },
    removeItem() {
      throw new Error('SecurityError');
    },
  };

  const k = kaliciKoliYap({ oturum: bozuk, yerel: bozuk });
  assert.doesNotThrow(() => {
    k.yaz({ koli: [{ id: 'bluz', renk: 'bordo', seri: 2 }], fisNo: GECERLI_NO });
    k.yaz({ koli: [], fisNo: '' });
    assert.equal(k.oku(), null);
    assert.equal(k.yarimOku(), null);
    k.yarimSil();
    assert.equal(k.sonuYarimaTasi(), false);
  });
});

test('koliAyni sıradan bağımsız karşılaştırır', () => {
  const a = [
    { id: 'bluz', renk: 'bordo', seri: 2 },
    { id: 'body', renk: 'siyah', seri: 4 },
  ];
  const b = [
    { id: 'body', renk: 'siyah', seri: 4 },
    { id: 'bluz', renk: 'bordo', seri: 2 },
  ];
  const farkliSeri = [
    { id: 'body', renk: 'siyah', seri: 3 },
    { id: 'bluz', renk: 'bordo', seri: 2 },
  ];

  assert.equal(koliAyni(a, b), true);
  assert.equal(koliAyni(a, farkliSeri), false);
  assert.equal(koliAyni([], []), true);
  assert.equal(koliAyni(a, []), false);
});

test('kolileriBirlestir aynı model-renkte serileri toplar ve 99 sınırında durur', () => {
  const a = [
    { id: 'bluz', renk: 'bordo', seri: 60 },
    { id: 'body', renk: 'siyah', seri: 2 },
  ];
  const b = [
    { id: 'bluz', renk: 'bordo', seri: 55 },
    { id: 'uzunkol', renk: 'lacivert', seri: 3 },
  ];

  const birlesik = kolileriBirlestir(a, b);
  assert.deepEqual(birlesik, [
    { id: 'bluz', renk: 'bordo', seri: 99 },
    { id: 'body', renk: 'siyah', seri: 2 },
    { id: 'uzunkol', renk: 'lacivert', seri: 3 },
  ]);
});
