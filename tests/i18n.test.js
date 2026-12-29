import test from 'node:test';
import assert from 'node:assert/strict';
import { DIL_SECENEKLERI, SOZLUKLER, dilAl, dilYon, dilAyarla, dilBaslat, t } from '../src/i18n.js';

test('4 dil vardır ve tr ile anahtar eşitliği %100', () => {
  assert.deepEqual(DIL_SECENEKLERI, ['tr', 'en', 'ru', 'ar']);
  const trAnahtar = Object.keys(SOZLUKLER.tr).sort();
  assert.ok(trAnahtar.length >= 105);
  for (const dil of DIL_SECENEKLERI) {
    assert.deepEqual(Object.keys(SOZLUKLER[dil]).sort(), trAnahtar, dil);
    for (const k of trAnahtar) assert.ok(SOZLUKLER[dil][k].trim(), `${dil}:${k}`);
  }
});

test('t() çeviri, {n} enterpolasyonu ve geri dönüş', () => {
  assert.equal(dilAyarla('en'), 'en');
  assert.equal(t('nav.katalog'), 'Catalog');
  assert.equal(t('katalog.seriRozet', { n: 6 }), '6-piece run');
  assert.equal(t('yok.anahtar'), 'yok.anahtar');
  dilAyarla('ru');
  assert.equal(t('nav.toptan'), 'Оптом');
  dilAyarla('ar');
  assert.equal(t('katalog.seriAdet', { n: 3 }), '3 سيريا');
  dilAyarla('xx');
  assert.equal(dilAl(), 'tr');
  assert.equal(t('katalog.seriAdet'), '{n} seri');
  assert.equal(t('katalog.seriRozet', { n: 6 }), '6 parça seri');
});

test('İngilizcede tekil ve çoğul doğru seçilir', () => {
  dilAyarla('en');
  assert.equal(t('katalog.koliOzet', { n: 1, p: 8 }), '1 run, 8 pieces');
  assert.equal(t('katalog.koliOzet', { n: 2, p: 1 }), '2 runs, 1 piece');
  dilAyarla('tr');
});

test('Koliye ekle düğmesi ekleme ve çıkarma metinlerini dört dilde doğru söyler', () => {
  const beklenen = {
    tr: ['Koliye eklendi', 'Koliden çıkarıldı'],
    en: ['Added to box', 'Removed from box'],
    ru: ['Добавлено в коробку', 'Удалено из коробки'],
    ar: ['تمت الإضافة إلى الكرتون', 'تمت الإزالة من الكرتون'],
  };
  for (const dil of DIL_SECENEKLERI) {
    dilAyarla(dil);
    assert.equal(t('katalog.eklendi'), beklenen[dil][0], `${dil}: katalog.eklendi`);
    assert.equal(t('dialog.koliCikti'), beklenen[dil][1], `${dil}: dialog.koliCikti`);
  }
  dilAyarla('tr');
});

test('Rusçada adetler etiket biçimiyle her sayıda doğru okunur', () => {
  dilAyarla('ru');
  assert.equal(t('genel.seriParca', { seri: 1, parca: 8 }), 'Серий: 1, шт.: 8');
  assert.equal(t('genel.seriParca', { seri: 2, parca: 16 }), 'Серий: 2, шт.: 16');
  assert.equal(t('genel.seriParca', { seri: 3, parca: 24 }), 'Серий: 3, шт.: 24');
  assert.equal(t('genel.seriParca', { seri: 5, parca: 40 }), 'Серий: 5, шт.: 40');
  assert.equal(t('toptan.ozet', { urun: 1, seri: 1, parca: 8 }), 'Моделей: 1, серий: 1, шт.: 8');
  assert.equal(t('toptan.ozet', { urun: 2, seri: 3, parca: 24 }), 'Моделей: 2, серий: 3, шт.: 24');
  assert.equal(t('toptan.ozet', { urun: 5, seri: 5, parca: 40 }), 'Моделей: 5, серий: 5, шт.: 40');
  // Sayıdan hemen sonra yalın genitif çoğul (1 серий, 1 моделей) kullanılmaz
  for (const [anahtar, deger] of Object.entries(SOZLUKLER.ru)) {
    assert.ok(
      !/\{\w+\}\s+(серий|моделей|штук)(?![а-яё])/i.test(deger),
      `Rusça çoğul hatası: ${anahtar}: ${deger}`
    );
  }
  dilAyarla('tr');
});

test('İngilizcede tekil ve çoğul genel ve toptan özetlerinde de doğru seçilir', () => {
  dilAyarla('en');
  assert.equal(t('genel.seriParca', { seri: 1, parca: 8 }), '1 set, 8 pcs');
  assert.equal(t('genel.seriParca', { seri: 3, parca: 24 }), '3 sets, 24 pcs');
  assert.equal(t('toptan.ozet', { urun: 1, seri: 1, parca: 8 }), '1 model, 1 set, 8 pcs');
  assert.equal(t('toptan.ozet', { urun: 2, seri: 3, parca: 24 }), '2 models, 3 sets, 24 pcs');
  dilAyarla('tr');
});

test('toptan sayaç birimleri sayıya göre tekil/çoğul yazılır (dört dil)', () => {
  // Türkçe ve Arapça etiket sayıdan bağımsız kalır
  dilAyarla('tr');
  for (const n of [0, 1, 2, 5]) {
    assert.equal(t('toptan.seriBirim', { n }), 'seri');
    assert.equal(t('toptan.parcaBirim', { n }), 'parça');
    assert.equal(t('toptan.modelBirim', { n }), 'model');
  }
  dilAyarla('ar');
  for (const n of [0, 1, 2, 5]) {
    assert.equal(t('toptan.seriBirim', { n }), 'سيري');
    assert.equal(t('toptan.parcaBirim', { n }), 'قطعة');
    assert.equal(t('toptan.modelBirim', { n }), 'موديل');
  }

  // İngilizce: 1 tekil, 0 ve 1'den büyükler çoğul
  dilAyarla('en');
  for (const [n, seri, parca, model] of [
    [0, 'runs', 'pieces', 'styles'],
    [1, 'run', 'piece', 'style'],
    [2, 'runs', 'pieces', 'styles'],
    [8, 'runs', 'pieces', 'styles'],
  ]) {
    assert.equal(t('toptan.seriBirim', { n }), seri, `en seri ${n}`);
    assert.equal(t('toptan.parcaBirim', { n }), parca, `en parça ${n}`);
    assert.equal(t('toptan.modelBirim', { n }), model, `en model ${n}`);
  }

  // Rusça: 1, 21 → серия/модель; 2-4, 22-24 → серии/модели; 0, 5-20, 11-14 → серий/моделей
  dilAyarla('ru');
  for (const [n, seri, model] of [
    [0, 'серий', 'моделей'],
    [1, 'серия', 'модель'],
    [2, 'серии', 'модели'],
    [3, 'серии', 'модели'],
    [4, 'серии', 'модели'],
    [5, 'серий', 'моделей'],
    [11, 'серий', 'моделей'],
    [12, 'серий', 'моделей'],
    [14, 'серий', 'моделей'],
    [21, 'серия', 'модель'],
    [22, 'серии', 'модели'],
    [25, 'серий', 'моделей'],
  ]) {
    assert.equal(t('toptan.seriBirim', { n }), seri, `ru seri ${n}`);
    assert.equal(t('toptan.modelBirim', { n }), model, `ru model ${n}`);
  }
  for (const n of [0, 1, 2, 5, 21]) {
    assert.equal(t('toptan.parcaBirim', { n }), 'шт.', `ru parça ${n}`);
  }
  dilAyarla('tr');
});

test('dilYon: ar rtl, diğerleri ltr', () => {
  assert.equal(dilYon('ar'), 'rtl');
  for (const k of ['tr', 'en', 'ru']) assert.equal(dilYon(k), 'ltr');
  dilAyarla('ar');
  assert.equal(dilYon(), 'rtl');
  assert.equal(dilBaslat(), 'tr');
});

test('yeni katalog chip ve siparis WhatsApp+Excel anahtarları 4 dilde mevcut', () => {
  const beklenen = [
    'katalog.chipYeni',
    'katalog.chipSardonlu',
    'katalog.chipBuyukBeden',
    'katalog.chipYuksekBel',
    'katalog.oneriBaslik',
    'katalog.yakinlastir',
    'siparis.excelWaToast',
    'siparis.excelWaPaylas',
    'koli.sepetiGoruntule',
  ];
  for (const dil of DIL_SECENEKLERI) {
    for (const anahtar of beklenen) {
      assert.ok(SOZLUKLER[dil][anahtar]?.trim(), `Eksik anahtar: ${dil}:${anahtar}`);
    }
  }
  assert.equal(SOZLUKLER.tr['koli.sepetiGoruntule'], 'Sepeti görüntüle');
  assert.equal(SOZLUKLER.en['koli.sepetiGoruntule'], 'View cart');
  assert.equal(SOZLUKLER.ru['koli.sepetiGoruntule'], 'Открыть корзину');
  assert.equal(SOZLUKLER.ar['koli.sepetiGoruntule'], 'عرض السلة');
});

test('başlıklarda yapay son nokta ve metinlerde orta nokta (·) kullanılmaz', () => {
  const baslikAnahtarlari = [
    'hero.baslik',
    'katalog.baslik',
    'toptan.baslik',
    'kombin.baslik',
    'siparis.baslik',
  ];
  for (const dil of DIL_SECENEKLERI) {
    for (const anahtar of baslikAnahtarlari) {
      const metin = SOZLUKLER[dil][anahtar];
      assert.ok(metin && !metin.endsWith('.'), `Başlıkta nokta olmamalı: ${dil}:${anahtar}`);
    }
    for (const [anahtar, deger] of Object.entries(SOZLUKLER[dil])) {
      assert.ok(!deger.includes('·'), `Orta nokta (·) bulunmamalı: ${dil}:${anahtar}`);
    }
  }
});




