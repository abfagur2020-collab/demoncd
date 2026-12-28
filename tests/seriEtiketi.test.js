import test from 'node:test';
import assert from 'node:assert/strict';
import { KATALOG, urunBul } from '../src/urunler.js';
import { seriParca } from '../src/toptan.js';
import { dilAyarla } from '../src/i18n.js';
import { seriKutulari, seriEtiketiOlustur } from '../src/arayuz/seriEtiketi.js';

function sahteBelgeYap() {
  return {
    createElement(etiket) {
      const nitelikler = new Map();
      const sinifSeti = new Set();
      const cocuklar = [];
      return {
        tagName: String(etiket).toUpperCase(),
        textContent: '',
        children: cocuklar,
        get className() {
          return [...sinifSeti].join(' ');
        },
        set className(deger) {
          sinifSeti.clear();
          for (const parca of String(deger || '').split(/\s+/).filter(Boolean)) {
            sinifSeti.add(parca);
          }
        },
        classList: {
          add(...adlar) {
            for (const ad of adlar) {
              if (ad) sinifSeti.add(ad);
            }
          },
          contains(ad) {
            return sinifSeti.has(ad);
          },
        },
        setAttribute(ad, deger) {
          nitelikler.set(ad, String(deger));
        },
        getAttribute(ad) {
          return nitelikler.has(ad) ? nitelikler.get(ad) : null;
        },
        appendChild(cocuk) {
          cocuklar.push(cocuk);
          return cocuk;
        },
      };
    },
  };
}

test('seriKutulari beden sırasını korur ve bilinen ürünlerde beklenen diziyi döndürür', () => {
  assert.deepEqual(seriKutulari(urunBul('bluz')), ['S', 'S', 'M', 'M', 'L', 'L']);
  assert.deepEqual(seriKutulari('body'), ['S', 'S', 'M', 'M', 'L', 'L', 'XL', 'XL']);
  assert.deepEqual(seriKutulari(urunBul('k1030')), ['S', 'M', 'L']);

  const karisik = {
    seri: {
      '3XL': 1,
      L: 2,
      XS: 1,
      '2XL': 1,
      S: 2,
      OZEL: 1,
    },
  };
  assert.deepEqual(seriKutulari(karisik), ['XS', 'S', 'S', 'L', 'L', '2XL', '3XL', 'OZEL']);
});

test('seriKutulari katalogdaki 54 ürünün tamamında seriParca ile birebir örtüşür', () => {
  assert.equal(KATALOG.length, 54);
  for (const urun of KATALOG) {
    const kutular = seriKutulari(urun);
    assert.equal(kutular.length, seriParca(urun), `Parça sayısı uyuşmadı: ${urun.kod}`);
    assert.ok(kutular.length > 0, `Seri boş olmamalı: ${urun.kod}`);
    for (const beden of kutular) {
      assert.ok(typeof beden === 'string' && beden.length > 0);
    }
  }
});

test('seriKutulari boş, bozuk veya geçersiz seri girdilerinde boş dizi döndürür', () => {
  assert.deepEqual(seriKutulari(null), []);
  assert.deepEqual(seriKutulari(undefined), []);
  assert.deepEqual(seriKutulari('olmayan-urun'), []);
  assert.deepEqual(seriKutulari({}), []);
  assert.deepEqual(seriKutulari({ seri: null }), []);
  assert.deepEqual(seriKutulari({ seri: {} }), []);
  assert.deepEqual(
    seriKutulari({ seri: { S: 0, M: -2, L: Number.NaN, XL: Infinity, '2XL': 'abc' } }),
    []
  );
});

test('seriEtiketiOlustur role=img, dört dilde tek aria-label ve aria-hidden iç yapı üretir', () => {
  const belge = sahteBelgeYap();
  const bluz = urunBul('bluz');

  try {
    dilAyarla('tr');
    const trEl = seriEtiketiOlustur(bluz, { belge });
    assert.equal(trEl.getAttribute('role'), 'img');
    assert.equal(trEl.getAttribute('aria-label'), "6'lı seri: S 2, M 2, L 2");
    assert.equal(trEl.children.length, 2);
    for (const cocuk of trEl.children) {
      assert.equal(cocuk.getAttribute('aria-hidden'), 'true');
    }
    assert.equal(trEl.children[0].children.length, 6);
    assert.equal(trEl.children[1].textContent, "6'lı seri");

    const kisaEl = seriEtiketiOlustur(bluz, { kisa: true, belge });
    assert.equal(kisaEl.getAttribute('role'), 'img');
    assert.equal(kisaEl.getAttribute('aria-label'), "6'lı seri: S 2, M 2, L 2");
    assert.equal(kisaEl.classList.contains('seri-etiketi--kisa'), true);
    assert.equal(kisaEl.children.length, 1);

    const onParca = { kod: '900', seri: { S: 2, M: 3, L: 3, XL: 2 } };
    const kartEl = seriEtiketiOlustur(onParca, { kod: '900', belge });
    assert.equal(kartEl.getAttribute('aria-label'), "10'lu seri: S 2, M 3, L 3, XL 2");
    assert.equal(kartEl.classList.contains('seri-etiketi--kart'), true);
    assert.equal(kartEl.classList.contains('seri-etiketi--kalabalik'), true);

    dilAyarla('en');
    assert.equal(
      seriEtiketiOlustur(bluz, { belge }).getAttribute('aria-label'),
      '6-piece run: S 2, M 2, L 2'
    );

    dilAyarla('ru');
    assert.equal(
      seriEtiketiOlustur(bluz, { belge }).getAttribute('aria-label'),
      'серия 6 шт.: S 2, M 2, L 2'
    );

    dilAyarla('ar');
    assert.equal(
      seriEtiketiOlustur(bluz, { belge }).getAttribute('aria-label'),
      'سيري 6 قطع: S 2, M 2, L 2'
    );
  } finally {
    dilAyarla('tr');
  }
});
