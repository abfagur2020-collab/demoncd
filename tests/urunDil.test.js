import assert from 'node:assert/strict';
import test from 'node:test';
import {
  kategoriAdi, kumasAdi, ozellikAdi, renkAdi, urunAciklama, urunAdi,
} from '../src/urunDil.js';
import { KATEGORILER, OZELLIK_ETIKETLERI, RENKLER, TEMEL_KATALOG } from '../src/urunler.js';

const DILLER = ['en', 'ru', 'ar'];
const TURKCE_HARF = /[çğışöüÇĞİŞÖÜ]/;
const YAZI = { en: /[a-z]/i, ru: /[а-яё]/i, ar: /[\u0600-\u06ff]/ };
const KUMASLAR = [...new Set(TEMEL_KATALOG.map((u) => u.detay.kumas))];

function karsilikDogru(metin, dil, turkce, yer) {
  assert.equal(typeof metin, 'string', yer);
  assert.equal(metin, metin.trim(), `${yer}: kenarda boşluk`);
  assert.match(metin, YAZI[dil], `${yer}: ${dil} yazısı yok (${metin})`);
  assert.doesNotMatch(metin, TURKCE_HARF, `${yer}: Türkçe harf (${metin})`);
  assert.ok(!metin.includes('·'), `${yer}: orta nokta`);
  if (turkce.includes(' ')) assert.notEqual(metin, turkce, `${yer}: çevrilmemiş`);
}

test('temel katalogda 54 ürün var ve kodları tekil', () => {
  assert.equal(TEMEL_KATALOG.length, 54);
  assert.equal(new Set(TEMEL_KATALOG.map((u) => u.kod)).size, 54);
});

for (const dil of DILLER) {
  test(`${dil}: her ürünün adı ve açıklaması çevrili`, () => {
    for (const urun of TEMEL_KATALOG) {
      karsilikDogru(urunAdi(urun, dil), dil, urun.ad, `${urun.kod} ad`);
      karsilikDogru(urunAciklama(urun, dil), dil, urun.aciklama, `${urun.kod} açıklama`);
    }
    const adlar = TEMEL_KATALOG.map((u) => urunAdi(u, dil));
    assert.equal(new Set(adlar).size, adlar.length, 'iki ürün aynı adı taşıyor');
  });

  test(`${dil}: her renk, kategori, kumaş ve özellik çevrili`, () => {
    for (const [id, renk] of Object.entries(RENKLER)) {
      karsilikDogru(renkAdi(id, dil), dil, renk.ad, `renk ${id}`);
      assert.equal(renkAdi(id, dil).includes(' / '), renk.ad.includes(' / '), `renk ${id}: çift renk`);
    }
    for (const k of KATEGORILER) karsilikDogru(kategoriAdi(k.id, dil), dil, k.ad, `kategori ${k.id}`);
    for (const id of KUMASLAR) {
      // Kendi karşılığı olmayan kumaş Türkçe ada döner; bunu yakala.
      karsilikDogru(kumasAdi(id, dil), dil, `${id} `, `kumaş ${id}`);
      if (id !== 'modal') assert.notEqual(kumasAdi(id, dil), kumasAdi(id, 'tr'), `kumaş ${id}`);
    }
    for (const [id, ad] of Object.entries(OZELLIK_ETIKETLERI)) {
      karsilikDogru(ozellikAdi(id, dil), dil, ad, `özellik ${id}`);
    }
  });
}

// Yaka, kol, bel, paça ve kumaş terimleri ürün kaydındaki bilgiyle uyuşmalı.
const TERIM = {
  yaka: {
    bisiklet: [/crew[- ]neck/i, /кругл/i, /ياقة (?:[\u0600-\u06ff]+ )?دائرية/],
    balikci: [/turtleneck/i, /водолазк|высок\S+ ворот/i, /ياقة عالية/],
    'yarim-balikci': [/mock[- ]neck/i, /полустойк/i, /نصف عالية/],
    kayik: [/boat[- ]neck/i, /лодочк/i, /قارب/],
    sandik: [/square[- ]neck/i, /квадратн/i, /مربعة/],
    'v-yaka': [/v-neck/i, /V-образн/i, /حرف V/],
    dik: [/stand collar/i, /стойк/i, /ياقة واقفة/],
    kapuson: [/hood/i, /худи/i, /هودي/],
    roba: [/yoke/i, /кокетк/i, /سفرة/],
  },
  kol: {
    'sifir-kol': [/sleeveless/i, /без рукавов/i, /بدون أكمام/],
    'ispanyol-kol': [/(?:flared|wide|flounced)[^,]* sleeve/i, /рукав[^,]*(?:клёш|волан)/i, /أكمام[^،]*(?:كلوش|واسعة)/],
    'uc-ceyrek': [/three-quarter sleeve/i, /рукав\S* три четверти/i, /ثلاثة أرباع/],
  },
  bel: {
    kordonlu: [/drawstring|\btie\b/i, /шнур|завязк/i, /رباط/],
    'yuksek-kemer': [/high|wide plain waistband/i, /высок|широк\S+ гладк\S+ пояс/i, /عالٍ|عريض سادة/],
    'katlamali-bel': [/fold-over/i, /отворот/i, /قابل للطي/],
    'katlamali-kordonlu': [/fold-over/i, /отворот/i, /قابل للطي/],
  },
  paca: {
    palazzo: [/palazzo|wide-leg|wide legs/i, /палаццо|широк/i, /بالازو|واسع/],
    ispanyol: [/flare/i, /клёш/i, /شارلستون/],
    balon: [/balloon/i, /баллон/i, /بالون/],
    'balon-manset': [/balloon/i, /баллон/i, /بالون/],
    stoperli: [/toggle/i, /стоппер/i, /ستوبر/],
    dar: [/slim-leg/i, /узк/i, /ضيقة/],
    duz: [/straight/i, /прям/i, /مستقيم/],
  },
  kumas: {
    buzzy: [/Buzzy/, /Buzzy/, /Buzzy/],
    modal: [/modal/i, /модал/i, /مودال/],
    selanik: [/Selanik/, /Селаник/i, /سيلانيك/],
    kore: [/Korean/, /корейск/i, /كوري/],
    'inci-celik': [/Inci Celik/, /Инджи Челик/, /إنجي تشيليك/],
    'uc-iplik': [/three-thread/i, /тр[её]хнитк/i, /ثلاثي الخيوط/],
    sardonlu: [/brushed/i, /начёс/i, /وبر/],
    panda: [/Panda/, /Панда/, /باندا/],
    yumos: [/Yumosh/, /Юмош/, /يوموش/],
    'leopar-jakar': [/leopard/i, /леопард/i, /ليوبارد/],
    pamuk: [/cotton/i, /хлоп/i, /قطني/],
  },
  ozellik: {
    'parmak-gecmeli': [/thumbhole/i, /для пальц/i, /للإبهام/],
    cima: [/stitched front crease/i, /отстроченн\S+ стрелк/i, /كسرة أمامية مخيطة/],
    pile: [/front pleat/i, /складк/i, /ثنيات أمامية/],
    'sardonlu-ic': [/brushed/i, /начёс/i, /وبر/],
    fermuar: [/zip/i, /молни/i, /سحاب/],
    'yarim-fermuar': [/half-zip/i, /полумолни/i, /نصف سحاب/],
    'altin-kordon': [/gold-tipped/i, /золотист/i, /ذهبية/],
    'kanguru-cep': [/kangaroo/i, /кенгуру/i, /كنغر/],
  },
};

// Türkçe ad ve açıklamada geçmeyen, yalnız kayıtta duran bilgiler.
const METINDE_YOK = new Set([
  '1002-2 yaka', '1002-3 yaka', '1002-4 yaka', '1010-2 yaka', '3001 yaka', '1039 bel', '1039 paca',
]);

test('çevrilen metinler ürün kaydındaki yaka, kol, bel, paça, kumaş ve özelliği söyler', () => {
  for (const urun of TEMEL_KATALOG) {
    DILLER.forEach((dil, i) => {
      const metin = `${urunAdi(urun, dil)}, ${urunAciklama(urun, dil)}`;
      for (const [alan, tablo] of Object.entries(TERIM)) {
        if (METINDE_YOK.has(`${urun.kod} ${alan}`)) continue;
        for (const deger of [urun.detay[alan] ?? []].flat()) {
          if (tablo[deger]) assert.match(metin, tablo[deger][i], `${urun.kod} ${dil} ${alan}=${deger}`);
        }
      }
      // Kayıtta olmayan yaka ya da belirgin özellik de yazılmamalı.
      for (const [yaka, desen] of Object.entries(TERIM.yaka)) {
        const ayni = yaka === urun.detay.yaka
          || (yaka === 'dik' && urun.detay.yaka === 'yarim-balikci')
          || (yaka === 'roba' || yaka === 'bisiklet');
        if (!ayni && urun.detay.yaka) assert.doesNotMatch(metin, desen[i], `${urun.kod} ${dil} fazladan ${yaka}`);
      }
      for (const oz of ['parmak-gecmeli', 'cima', 'pile', 'altin-kordon']) {
        if (!urun.detay.ozellik.includes(oz)) {
          assert.doesNotMatch(metin, TERIM.ozellik[oz][i], `${urun.kod} ${dil} fazladan ${oz}`);
        }
      }
    });
  }
});

test('Türkçe adlar kaynaktan, kumaşlar kendi tablosundan gelir', () => {
  const urun = TEMEL_KATALOG[0];
  assert.equal(urunAdi(urun, 'tr'), urun.ad);
  assert.equal(urunAciklama(urun, 'tr'), urun.aciklama);
  assert.equal(renkAdi('kirmizi', 'tr'), 'Kırmızı');
  assert.equal(kategoriAdi('esofman', 'tr'), 'Eşofman');
  assert.equal(ozellikAdi('cep', 'tr'), 'Yan cepli');
  assert.equal(kumasAdi('inci-celik', 'tr'), 'İnci çelik');
  assert.equal(kumasAdi('uc-iplik', 'tr'), 'Üç iplik');
  for (const id of KUMASLAR) assert.notEqual(kumasAdi(id, 'tr'), id, `kumaş ${id}`);
});

test('bilinmeyen kimlik patlamaz', () => {
  for (const dil of ['tr', ...DILLER, 'xx']) {
    assert.equal(urunAdi({ kod: 'yok-1', ad: 'Yeni ürün' }, dil), 'Yeni ürün');
    assert.equal(urunAciklama({ kod: 'yok-1' }, dil), '');
    assert.equal(urunAdi(undefined, dil), '');
    assert.equal(urunAciklama(null, dil), '');
    assert.equal(renkAdi('toString', dil), 'toString');
    assert.equal(renkAdi(undefined, dil), '');
    assert.equal(kategoriAdi('yok', dil), '');
    assert.equal(kumasAdi('yok', dil), 'yok');
    assert.equal(ozellikAdi('yok', dil), 'yok');
  }
});
