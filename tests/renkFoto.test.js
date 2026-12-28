import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { KATALOG, TEMEL_KATALOG, urunBul } from '../src/urunler.js';
import { renkFotoYolu, ogFotoYolu, kirpmaKonumu } from '../src/renkFoto.js';

const PUBLIC_KOK = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'public');

test('ürün-renk çiftleri beklenen yolları döndürür, çekirdekteki iki eksik renk null döner', () => {
  const cekirdekKodlar = new Set(TEMEL_KATALOG.map((u) => u.kod));
  const beklenenToplamCift = KATALOG.reduce((toplam, u) => toplam + u.renkler.length, 0);
  let toplamCift = 0;
  let bulunan = 0;
  const eksikler = [];
  const cekirdekEksikler = [];

  for (const urun of KATALOG) {
    const cekirdekMi = cekirdekKodlar.has(urun.kod);
    for (const renkId of urun.renkler) {
      toplamCift += 1;
      const yol = renkFotoYolu(urun, renkId);
      if (yol === null) {
        eksikler.push(`${urun.id}/${renkId}`);
        if (cekirdekMi) {
          cekirdekEksikler.push(`${urun.id}/${renkId}`);
        }
      } else {
        assert.equal(yol, `urun/r/${urun.kod}--${renkId}.webp`);
        bulunan += 1;
      }
    }
  }

  assert.equal(toplamCift, beklenenToplamCift);
  assert.equal(bulunan + eksikler.length, toplamCift);
  assert.deepEqual(cekirdekEksikler.sort(), ['k075-11/grimelanj', 'k3077/ekru']);
  assert.equal(renkFotoYolu(urunBul('k3077'), 'ekru'), null);
  assert.equal(renkFotoYolu(urunBul('k075-11'), 'grimelanj'), null);
});

test('renkFotoYolu ve ogFotoYolu geçersiz girdilerde null döndürür', () => {
  const ornek = urunBul('body');
  assert.equal(renkFotoYolu(ornek, 'siyah'), 'urun/r/330--siyah.webp');
  assert.equal(renkFotoYolu(null, 'siyah'), null);
  assert.equal(renkFotoYolu(undefined, 'siyah'), null);
  assert.equal(renkFotoYolu({}, 'siyah'), null);
  assert.equal(renkFotoYolu({ kod: '' }, 'siyah'), null);
  assert.equal(renkFotoYolu({ kod: 'toString' }, 'siyah'), null);
  assert.equal(renkFotoYolu({ kod: '__proto__' }, 'siyah'), null);
  assert.equal(renkFotoYolu(ornek, ''), null);
  assert.equal(renkFotoYolu(ornek, null), null);
  assert.equal(renkFotoYolu(ornek, 'mor'), null);

  assert.equal(ogFotoYolu(ornek), 'urun/og/330.jpg');
  assert.equal(ogFotoYolu(null), null);
  assert.equal(ogFotoYolu(undefined), null);
  assert.equal(ogFotoYolu({}), null);
  assert.equal(ogFotoYolu({ kod: '' }), null);
  assert.equal(ogFotoYolu({ kod: '   ' }), null);
  assert.equal(ogFotoYolu('330'), null);
});

test('kirpmaKonumu ürün detayına göre ust, alt veya orta döndürür', () => {
  assert.equal(kirpmaKonumu(urunBul('body')), 'ust'); // 330
  assert.equal(kirpmaKonumu(urunBul('palazzo')), 'alt'); // 075
  assert.equal(kirpmaKonumu(urunBul('k3001')), 'orta'); // 3001
  assert.equal(kirpmaKonumu({ detay: { yaka: null, bel: 'kordonlu', paca: null } }), 'alt');
  assert.equal(kirpmaKonumu(null), 'ust');
  assert.equal(kirpmaKonumu({}), 'ust');

  for (const urun of KATALOG) {
    assert.ok(['ust', 'alt', 'orta'].includes(kirpmaKonumu(urun)));
  }
});

test('dönen her renk fotoğrafı ve OG görseli public/ altında diskte bulunur', () => {
  for (const urun of KATALOG) {
    const ogYolu = ogFotoYolu(urun);
    assert.equal(ogYolu, `urun/og/${urun.kod}.jpg`);
    assert.ok(
      existsSync(resolve(PUBLIC_KOK, ogYolu)),
      `OG görseli eksik: ${ogYolu}`
    );

    for (const renkId of urun.renkler) {
      const renkYolu = renkFotoYolu(urun, renkId);
      if (renkYolu !== null) {
        assert.ok(
          existsSync(resolve(PUBLIC_KOK, renkYolu)),
          `Renk görseli eksik: ${renkYolu}`
        );
      }
    }
  }
});
