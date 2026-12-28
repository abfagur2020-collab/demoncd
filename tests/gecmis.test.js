import test from 'node:test';
import assert from 'node:assert/strict';
import { gecmisYap } from '../src/gecmis.js';

function bellekDepoYap(baslangic = {}) {
  const veri = new Map(Object.entries(baslangic));
  return {
    getItem: (k) => (veri.has(k) ? veri.get(k) : null),
    setItem: (k, v) => veri.set(k, String(v)),
    removeItem: (k) => veri.delete(k),
    ham: (k) => veri.get(k),
  };
}

test('gecmisYap fiş ekler, aynı noyu günceller, en çok 10 fiş tutar ve alıcı bilgisini asla yazmaz', () => {
  const depo = bellekDepoYap();
  const gecmis = gecmisYap(depo);

  assert.deepEqual(gecmis.liste(), []);

  const eklenen = gecmis.ekle({
    no: 'NCD-261228-K7QF',
    koli: [{ id: 'body', renk: 'siyah', seri: 2 }],
    tarih: '2026-12-28T10:00:00.000Z',
    firma: 'Gizli Firma',
    sehir: 'İstanbul',
    not: 'Özel not',
  });

  assert.equal(eklenen.no, 'NCD-261228-K7QF');
  assert.deepEqual(Object.keys(eklenen).sort(), ['koli', 'no', 'tarih']);

  const hamJson = depo.ham('ncd-fis-gecmisi');
  assert.ok(hamJson && !hamJson.includes('Gizli Firma') && !hamJson.includes('Özel not'));

  // Aynı fiş no güncellenir ve başa alınır.
  gecmis.ekle({
    no: 'NCD-261228-M2NP',
    koli: [{ id: 'bluz', renk: 'bordo', seri: 1 }],
    tarih: '2026-12-28T11:00:00.000Z',
  });
  gecmis.ekle({
    no: 'NCD-261228-K7QF',
    koli: [{ id: 'body', renk: 'siyah', seri: 5 }],
    tarih: '2026-12-28T12:00:00.000Z',
  });

  const liste = gecmis.liste();
  assert.equal(liste.length, 2);
  assert.equal(liste[0].no, 'NCD-261228-K7QF');
  assert.equal(liste[0].koli[0].seri, 5);

  // 12 farklı fiş eklenince en çok 10 tane kalır.
  const harfler = 'ABCDEFGHJKMN';
  for (let i = 0; i < 12; i += 1) {
    gecmis.ekle({
      no: `NCD-261228-A2B${harfler[i]}`,
      koli: [{ id: 'body', renk: 'siyah', seri: 1 }],
    });
  }
  assert.equal(gecmis.liste().length, 10);
  assert.equal(gecmis.liste()[0].no, 'NCD-261228-A2BN');
});

test('gecmisYap geçersiz no, boş koli ve bozuk JSON kayıtlarını süzer', () => {
  const depo = bellekDepoYap({
    'ncd-fis-gecmisi': JSON.stringify([
      { no: 'GECERSIZ', koli: [{ id: 'body', renk: 'siyah', seri: 1 }], tarih: '2026-12-28' },
      { no: 'NCD-261228-K7QF', koli: [{ id: 'yok', renk: 'siyah', seri: 1 }], tarih: '2026-12-28' },
      {
        no: 'NCD-261228-M2NP',
        koli: [
          { id: 'body', renk: 'siyah', seri: 2 },
          { id: 'body', renk: 'bilinmeyen', seri: 3 },
        ],
        tarih: '2026-12-28',
        firma: 'Silinmeli',
      },
    ]),
  });

  const gecmis = gecmisYap(depo);
  const liste = gecmis.liste();
  assert.equal(liste.length, 1);
  assert.equal(liste[0].no, 'NCD-261228-M2NP');
  assert.deepEqual(liste[0].koli, [{ id: 'body', renk: 'siyah', seri: 2 }]);
  assert.equal('firma' in liste[0], false);

  assert.equal(gecmis.ekle({ no: 'YOK', koli: [{ id: 'body', renk: 'siyah', seri: 1 }] }), null);
  assert.equal(gecmis.ekle({ no: 'NCD-261228-K7QF', koli: [] }), null);

  assert.equal(gecmis.sil('NCD-261228-M2NP'), true);
  assert.deepEqual(gecmis.liste(), []);

  gecmis.ekle({ no: 'NCD-261228-K7QF', koli: [{ id: 'body', renk: 'siyah', seri: 1 }] });
  gecmis.temizle();
  assert.deepEqual(gecmis.liste(), []);

  // Bozuk JSON ve hata atan depolama güvenlidir.
  const bozuk = gecmisYap(bellekDepoYap({ 'ncd-fis-gecmisi': '{bozuk' }));
  assert.deepEqual(bozuk.liste(), []);

  const patlayan = gecmisYap({
    getItem() {
      throw new Error('kapali');
    },
    setItem() {
      throw new Error('dolu');
    },
    removeItem() {
      throw new Error('kapali');
    },
  });
  assert.deepEqual(patlayan.liste(), []);
  assert.doesNotThrow(() => patlayan.temizle());
});
