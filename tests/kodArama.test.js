import test from 'node:test';
import assert from 'node:assert/strict';
import { KATALOG, urunBul } from '../src/urunler.js';
import {
  kodCoz,
  urunTukendiMi,
  benzeriniSorMesaji,
  benzeriniSorAdresi,
  urunDurumBilgisi,
  koduSorMesaji,
  koduSorAdresi,
  modelSorAdresi,
} from '../src/kodArama.js';

test('kodCoz tam ürün kodlarını boşluk, #, kod ön eki ve küçük harfle çözer', () => {
  assert.equal(kodCoz('330', KATALOG)?.kod, '330');
  assert.equal(kodCoz('  330  ', KATALOG)?.kod, '330');
  assert.equal(kodCoz('#330', KATALOG)?.kod, '330');
  assert.equal(kodCoz('# 330', KATALOG)?.kod, '330');
  assert.equal(kodCoz('kod 330', KATALOG)?.kod, '330');
  assert.equal(kodCoz('KOD: 330', KATALOG)?.kod, '330');
  assert.equal(kodCoz('Kod #330', KATALOG)?.kod, '330');
  assert.equal(kodCoz('kod#330', KATALOG)?.kod, '330');
  assert.equal(kodCoz('#kod 330', KATALOG)?.kod, '330');
  assert.equal(kodCoz('kodu: 330', KATALOG)?.kod, '330');
  assert.equal(kodCoz('330 kod', KATALOG)?.kod, '330');

  assert.equal(kodCoz('1001-1', KATALOG)?.kod, '1001-1');
  assert.equal(kodCoz('1001 - 1', KATALOG)?.kod, '1001-1');
  assert.equal(kodCoz('1001–1', KATALOG)?.kod, '1001-1');
  assert.equal(kodCoz('KOD 1001-1', KATALOG)?.kod, '1001-1');
  assert.equal(kodCoz('#1001-1', KATALOG)?.kod, '1001-1');
});

test('kodCoz tireli ve tiresiz yakın kodları birbirine karıştırmaz (300-1 vs 3001, 075 vs 075-1 vs 075-11)', () => {
  assert.equal(kodCoz('300-1', KATALOG)?.kod, '300-1');
  assert.equal(kodCoz('300 - 1', KATALOG)?.kod, '300-1');
  assert.equal(kodCoz('3001', KATALOG)?.kod, '3001');
  assert.equal(kodCoz('302', KATALOG)?.kod, '302');
  assert.equal(kodCoz('302-1', KATALOG)?.kod, '302-1');
  assert.equal(kodCoz('075', KATALOG)?.kod, '075');
  assert.equal(kodCoz('075-1', KATALOG)?.kod, '075-1');
  assert.equal(kodCoz('075-11', KATALOG)?.kod, '075-11');
});

test('kodCoz harfli model kodlarında büyük/küçük ve Türkçe İ/ı farkını hoş görür', () => {
  const ozelKatalog = [
    { id: 'kalo1', kod: 'ALO-1', ad: 'Spor takım' },
    { id: 'kinci', kod: 'İNCİ-2', ad: 'İnci bluz' },
  ];
  assert.equal(kodCoz('alo-1', ozelKatalog)?.id, 'kalo1');
  assert.equal(kodCoz('kod ALO-1', ozelKatalog)?.id, 'kalo1');
  assert.equal(kodCoz('inci-2', ozelKatalog)?.id, 'kinci');
  assert.equal(kodCoz('İNCİ-2', ozelKatalog)?.id, 'kinci');
});

test('kodCoz tam kod olmayan aramalarda ve geçersiz girdilerde null döndürür', () => {
  assert.equal(kodCoz('9999', KATALOG), null);
  assert.equal(kodCoz('palazzo', KATALOG), null);
  assert.equal(kodCoz('siyah body', KATALOG), null);
  assert.equal(kodCoz('330 siyah', KATALOG), null);
  assert.equal(kodCoz('75', KATALOG), null);
  assert.equal(kodCoz('', KATALOG), null);
  assert.equal(kodCoz('   ', KATALOG), null);
  assert.equal(kodCoz('#', KATALOG), null);
  assert.equal(kodCoz('kod', KATALOG), null);
  assert.equal(kodCoz('kod:', KATALOG), null);
  assert.equal(kodCoz(null, KATALOG), null);
  assert.equal(kodCoz(undefined, KATALOG), null);
  assert.equal(kodCoz('330', null), null);
  assert.equal(kodCoz('330', []), null);
});

test('tükendi durumu parametreyle saf yardımcı üzerinden denenebilir ve Benzerini sor linki kod/ad taşır', () => {
  const urun = urunBul('body'); // 330
  assert.equal(KATALOG.some((u) => u.durum === 'tukendi'), false);
  assert.equal(urunTukendiMi(urun), false);
  assert.equal(urunTukendiMi(urun, 'tukendi'), true);
  assert.equal(urunTukendiMi(urun, ''), false);
  assert.equal(urunTukendiMi(urun, { '330': 'tukendi' }), true);
  assert.equal(urunTukendiMi(urun, { '302': 'tukendi' }), false);
  assert.equal(urunTukendiMi({ ...urun, durum: 'tukendi' }), true);
  assert.equal(urunTukendiMi(null, 'tukendi'), false);

  const normalBilgi = urunDurumBilgisi(urun);
  assert.equal(normalBilgi.tukendi, false);
  assert.equal(normalBilgi.eklemeDevreDisi, false);
  assert.equal(normalBilgi.benzerAdresi, '');

  const tukendiBilgi = urunDurumBilgisi(urun, {
    durum: { '330': 'tukendi' },
    telefon: '905444877334',
  });
  assert.equal(tukendiBilgi.tukendi, true);
  assert.equal(tukendiBilgi.eklemeDevreDisi, true);
  assert.ok(tukendiBilgi.benzerAdresi.startsWith('https://wa.me/905444877334?text='));

  const cozulmusMesaj = new URL(tukendiBilgi.benzerAdresi).searchParams.get('text');
  assert.equal(cozulmusMesaj, benzeriniSorMesaji(urun));
  assert.ok(cozulmusMesaj.includes(urun.kod));
  assert.ok(cozulmusMesaj.includes(urun.ad));
  assert.equal(benzeriniSorAdresi(null), '');
});

test('koduSorMesaji aranan metni tek satıra indirir ve 60 karakterde keser', () => {
  assert.equal(koduSorMesaji(''), '');
  assert.equal(koduSorMesaji(' \n\t '), '');
  assert.equal(koduSorMesaji(null), '');
  assert.ok(koduSorMesaji('9999').includes('"9999"'));
  assert.ok(koduSorMesaji('99\r\n99\u2028x').includes('"99 99 x"'));
  assert.ok(koduSorMesaji('a'.repeat(200)).includes(`"${'a'.repeat(60)}"`));
});

test('koduSorAdresi garip metinde de geçerli bir WhatsApp bağlantısı üretir', () => {
  assert.equal(koduSorAdresi(''), '');
  assert.equal(koduSorAdresi('9999', ''), '');
  for (const metin of ['a&text=b#c?d%', '👗'.repeat(80), `${'a'.repeat(59)}👗`, 'x\ud83dy', '\u202e330', 'أسود 330']) {
    const adres = new URL(koduSorAdresi(metin, '+90 544 487 73 34'));
    assert.equal(adres.origin + adres.pathname, 'https://wa.me/905444877334');
    assert.deepEqual([...adres.searchParams.keys()], ['text']);
    assert.equal(adres.hash, '');
    assert.equal(adres.searchParams.get('text'), koduSorMesaji(metin));
    assert.ok(!adres.searchParams.get('text').includes('\ufffd'));
  }
});

test('modelSorAdresi kod ve adı Türkçe soruya yazar', () => {
  const adres = new URL(modelSorAdresi(urunBul('body'), '+90 544 487 73 34'));
  assert.equal(adres.pathname, '/905444877334');
  assert.equal(
    adres.searchParams.get('text'),
    'Merhaba, 330 — Sıfır kol balıkçı yaka body modeli için fiyat ve stok bilgisi alabilir miyim?'
  );
});
