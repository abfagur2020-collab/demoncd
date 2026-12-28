import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { metniCoz, turkceNorm } from '../src/yapistir.js';
import { KATALOG, urunBul } from '../src/urunler.js';
import { mesajPaketi } from '../src/siparis.js';

describe('turkceNorm', () => {
  it('Türkçe harfleri ve birleşik noktaları sadeleştirir', () => {
    assert.equal(turkceNorm('SİYAH IŞIK ŞĞÜÖÇ'), 'siyah isik sguoc');
    assert.equal(turkceNorm('I\u0307stanbul i\u0307ndigo'), 'istanbul indigo');
    assert.equal(turkceNorm('Kırmızı Yeşil Taş'), 'kirmizi yesil tas');
  });
});

describe('metniCoz — temel ve plan örnekleri', () => {
  it('tek satırda birden çok kod ve ekli renkleri çözer', () => {
    const r = metniCoz('330 siyahtan 2 bordodan 1 seri, 1001-1 kırmızı 3');
    assert.equal(r.sorunlar.length, 0);
    assert.deepEqual(
      r.kalemler.map(({ id, renk, seri, uyari }) => ({ id, renk, seri, uyari })),
      [
        { id: 'body', renk: 'siyah', seri: 2, uyari: '' },
        { id: 'body', renk: 'bordo', seri: 1, uyari: '' },
        { id: 'bluz', renk: 'kirmizi', seri: 3, uyari: '' },
      ]
    );
  });

  it('302-1 metninde 302 değil 302-1 eşleşir', () => {
    const r = metniCoz('302-1 siyah 2');
    assert.equal(r.sorunlar.length, 0);
    assert.equal(r.kalemler.length, 1);
    assert.equal(r.kalemler[0].id, 'cizgili');
    assert.equal(r.kalemler[0].renk, 'siyah');
    assert.equal(r.kalemler[0].seri, 2);
  });

  it('302 - siyah 1 boşluklu tireyle 302 olarak eşleşir', () => {
    const r = metniCoz('302 - siyah 1');
    assert.equal(r.sorunlar.length, 0);
    assert.equal(r.kalemler.length, 1);
    assert.equal(r.kalemler[0].id, 'uzunkol');
    assert.equal(r.kalemler[0].renk, 'siyah');
    assert.equal(r.kalemler[0].seri, 1);
  });

  it('302 -1 boşluklu tireyi kodun parçası saymaz', () => {
    const r = metniCoz('302 -1');
    assert.equal(r.kalemler.length, 0);
    assert.equal(r.sorunlar.length, 1);
    assert.equal(r.sorunlar[0].tur, 'renk-eksik');
    assert.equal(r.sorunlar[0].kod, '302');
  });

  it('302-9 geçersiz alt kodda 302 eşleşmez, kod-yok verir', () => {
    const r = metniCoz('302-9 siyah 2');
    assert.equal(r.kalemler.length, 0);
    assert.equal(r.sorunlar.length, 1);
    assert.equal(r.sorunlar[0].tur, 'kod-yok');
    assert.equal(r.sorunlar[0].kod, '302-9');
  });

  it('harf veya rakama bitişik kod eşleşmez', () => {
    const r = metniCoz('a330 siyah 2\n330a siyah 2\n1330 siyah 2');
    assert.equal(r.kalemler.length, 0);
    assert.ok(r.sorunlar.some((s) => s.tur === 'kod-yok' && s.kod === '1330'));
  });

  it('modelde olmayan renk için renk-yok ve modelin renklerini önerir', () => {
    const r = metniCoz('330 mor 2');
    assert.equal(r.kalemler.length, 0);
    assert.equal(r.sorunlar.length, 1);
    assert.equal(r.sorunlar[0].tur, 'renk-yok');
    assert.equal(r.sorunlar[0].kod, '330');
    assert.deepEqual(r.sorunlar[0].oneriler, urunBul('body').renkler);
  });

  it('katalogda olmayan kodda kod-yok üretir, kalem yapmaz', () => {
    const r = metniCoz('9999 siyah 2');
    assert.equal(r.kalemler.length, 0);
    assert.equal(r.sorunlar.length, 1);
    assert.equal(r.sorunlar[0].tur, 'kod-yok');
    assert.equal(r.sorunlar[0].kod, '9999');
    assert.deepEqual(r.sorunlar[0].oneriler, []);
  });

  it('baştaki sıfır önemlidir: 075 kalem olur, 75 yalnız öneri olarak soruna yazılır', () => {
    const r1 = metniCoz('075 siyah 2');
    assert.equal(r1.sorunlar.length, 0);
    assert.equal(r1.kalemler.length, 1);
    assert.equal(r1.kalemler[0].id, 'palazzo');

    const r2 = metniCoz('75 siyah 2');
    assert.equal(r2.kalemler.length, 0);
    assert.equal(r2.sorunlar.length, 1);
    assert.equal(r2.sorunlar[0].tur, 'kod-yok');
    assert.equal(r2.sorunlar[0].kod, '75');
    assert.deepEqual(r2.sorunlar[0].oneriler, ['075']);
  });

  it('adet yazılmayan renkte seri 1 ve adet-yok uyarısı verir', () => {
    const r = metniCoz('330 siyah');
    assert.equal(r.sorunlar.length, 0);
    assert.equal(r.kalemler.length, 1);
    assert.deepEqual(
      { id: r.kalemler[0].id, renk: r.kalemler[0].renk, seri: r.kalemler[0].seri, uyari: r.kalemler[0].uyari },
      { id: 'body', renk: 'siyah', seri: 1, uyari: 'adet-yok' }
    );
  });

  it('adet sözcüğü adet-belirsiz üretir ve kalem yapmaz', () => {
    const r = metniCoz('330 siyah 12 adet');
    assert.equal(r.kalemler.length, 0);
    assert.equal(r.sorunlar.length, 1);
    assert.equal(r.sorunlar[0].tur, 'adet-belirsiz');
    assert.equal(r.sorunlar[0].kod, '330');
  });

  it('alt satırlardaki renkler önceki modele bağlanır', () => {
    const r = metniCoz('330\nsiyah 2\nbordo 1');
    assert.equal(r.sorunlar.length, 0);
    assert.deepEqual(
      r.kalemler.map(({ id, renk, seri }) => ({ id, renk, seri })),
      [
        { id: 'body', renk: 'siyah', seri: 2 },
        { id: 'body', renk: 'bordo', seri: 1 },
      ]
    );
  });

  it('yalnız kod yazılan satır renk-eksik üretir', () => {
    const r = metniCoz('330');
    assert.equal(r.kalemler.length, 0);
    assert.equal(r.sorunlar.length, 1);
    assert.equal(r.sorunlar[0].tur, 'renk-eksik');
    assert.equal(r.sorunlar[0].kod, '330');
  });

  it('selamlaşma ve soru satırları sessizce atlanır', () => {
    const r = metniCoz('Merhaba, kargo ne kadar?');
    assert.equal(r.kalemler.length, 0);
    assert.equal(r.sorunlar.length, 0);
  });
});

describe('metniCoz — atlanan bilgi satırları', () => {
  it('telefon, tarih, sipariş no, URL, toplam ve üst bilgi satırlarını sessizce atlar', () => {
    const metin = [
      'Merhaba, iyi çalışmalar',
      '0532 330 12 34',
      '28.12.2026',
      'Sipariş no: NCD-261228-K7QF',
      'Tarih: 28.12.2026',
      'Kaynak: Instagram',
      'Firma: Örnek Butik',
      'Şehir: İstanbul',
      'Teslimat: Ambar',
      'Not: Acil',
      'Seri: S×2 / M×2 (6 parça)',
      '_Ara toplam: 3 seri (18 parça)_',
      '*TOPLAM: 3 seri · 18 parça* (1 model)',
      'https://ncd-collection.vercel.app/#siparis?fis=330:siyah:2',
    ].join('\n');

    const r = metniCoz(metin);
    assert.equal(r.kalemler.length, 0);
    assert.equal(r.sorunlar.length, 0);
  });
});

describe('metniCoz — renk eşleşmeleri, ekler ve çift renkler', () => {
  it('ekli renk adları ve eş anlamlıları çözer (kahverengi, ekrudan, gri melanj)', () => {
    const metin = [
      '330 siyahı 1 kahverengi 2 lacivertten 3',
      '3077 ekrudan 2',
      '316 gri melanj 2',
      '075 grimelanj 1',
    ].join('\n');

    const r = metniCoz(metin);
    assert.equal(r.sorunlar.length, 0);
    assert.deepEqual(
      r.kalemler.map(({ id, renk, seri }) => ({ id, renk, seri })),
      [
        { id: 'body', renk: 'siyah', seri: 1 },
        { id: 'body', renk: 'kahve', seri: 2 },
        { id: 'body', renk: 'lacivert', seri: 3 },
        { id: 'k3077', renk: 'ekru', seri: 2 },
        { id: 'fermuarli', renk: 'grimelanj', seri: 2 },
        { id: 'palazzo', renk: 'grimelanj', seri: 1 },
      ]
    );
  });

  it('krem ve ekru ayrı kalır', () => {
    const r = metniCoz('3077 krem 2');
    assert.equal(r.kalemler.length, 0);
    assert.equal(r.sorunlar.length, 1);
    assert.equal(r.sorunlar[0].tur, 'renk-yok');
    assert.equal(r.sorunlar[0].kod, '3077');
  });

  it('yaygın Türkçe ama sözlükte olmayan renkler renk-yok üretir', () => {
    const r = metniCoz('330 turuncu 2\n330 pembe 1');
    assert.equal(r.kalemler.length, 0);
    assert.equal(r.sorunlar.length, 2);
    assert.equal(r.sorunlar[0].tur, 'renk-yok');
    assert.equal(r.sorunlar[1].tur, 'renk-yok');
  });

  it('çift renkler üç biçimde de çözülür ve aynı model-renk toplanır', () => {
    const r = metniCoz('1002-3 krem / kahve 2\n1002-3 krem kahve 1\n1002-3 krem-kahve 3');
    assert.equal(r.sorunlar.length, 0);
    assert.equal(r.kalemler.length, 1);
    assert.deepEqual(
      { id: r.kalemler[0].id, renk: r.kalemler[0].renk, seri: r.kalemler[0].seri },
      { id: 'k1002-3', renk: 'krem-kahve', seri: 6 }
    );
  });

  it('çift renk yalnız o modelde varsa denenir; tekli renkli modelde iki renk olarak çözülür', () => {
    const r = metniCoz('330 lacivert 2 beyaz 1');
    assert.equal(r.sorunlar.length, 0);
    assert.deepEqual(
      r.kalemler.map(({ id, renk, seri }) => ({ id, renk, seri })),
      [
        { id: 'body', renk: 'lacivert', seri: 2 },
        { id: 'body', renk: 'beyaz', seri: 1 },
      ]
    );
  });

  it('yalnız çift renkli modelde tekli renk birden çok çifte uyarsa renk-belirsiz verir', () => {
    const r = metniCoz('1002-3 kahve 2');
    assert.equal(r.kalemler.length, 0);
    assert.equal(r.sorunlar.length, 1);
    assert.equal(r.sorunlar[0].tur, 'renk-belirsiz');
    assert.equal(r.sorunlar[0].kod, '1002-3');
    assert.deepEqual(r.sorunlar[0].oneriler, ['haki-kahve', 'krem-kahve', 'mavi-kahve']);
  });
});

describe('metniCoz — adet yönü, dağıtım, sınırlar ve toplama', () => {
  it('rengin önündeki sayı düzenini çözer (330 2 siyah 1 bordo)', () => {
    const r = metniCoz('330 2 siyah 1 bordo');
    assert.equal(r.sorunlar.length, 0);
    assert.deepEqual(
      r.kalemler.map(({ id, renk, seri }) => ({ id, renk, seri })),
      [
        { id: 'body', renk: 'siyah', seri: 2 },
        { id: 'body', renk: 'bordo', seri: 1 },
      ]
    );
  });

  it('330 siyah bordo 2 durumunda bordo 2, siyah 1 + adet-yok olur', () => {
    const r = metniCoz('330 siyah bordo 2');
    assert.equal(r.sorunlar.length, 0);
    assert.deepEqual(
      r.kalemler.map(({ id, renk, seri, uyari }) => ({ id, renk, seri, uyari })),
      [
        { id: 'body', renk: 'siyah', seri: 1, uyari: 'adet-yok' },
        { id: 'body', renk: 'bordo', seri: 2, uyari: '' },
      ]
    );
  });

  it('dağıtım sözcükleri (ikişer, üçer) iki renge de uygulanır', () => {
    const r = metniCoz('330 siyah ve bordo ikişer seri\n302 beyaz ve kahve üçer');
    assert.equal(r.sorunlar.length, 0);
    assert.deepEqual(
      r.kalemler.map(({ id, renk, seri, uyari }) => ({ id, renk, seri, uyari })),
      [
        { id: 'body', renk: 'siyah', seri: 2, uyari: '' },
        { id: 'body', renk: 'bordo', seri: 2, uyari: '' },
        { id: 'uzunkol', renk: 'beyaz', seri: 3, uyari: '' },
        { id: 'uzunkol', renk: 'kahve', seri: 3, uyari: '' },
      ]
    );
  });

  it('her renkten 2 ifadesi modelin tüm renklerini 2 seri ekler', () => {
    const r = metniCoz('330 her renkten 2');
    assert.equal(r.sorunlar.length, 0);
    const renkler = urunBul('body').renkler;
    assert.equal(r.kalemler.length, renkler.length);
    for (const renk of renkler) {
      assert.ok(r.kalemler.some((k) => k.id === 'body' && k.renk === renk && k.seri === 2));
    }
  });

  it('x2, *3 ve yazı sayıları (bir–on) kabul eder', () => {
    const r = metniCoz('330 siyah x2, bordo *3, kahve dört seri');
    assert.equal(r.sorunlar.length, 0);
    assert.deepEqual(
      r.kalemler.map(({ id, renk, seri }) => ({ id, renk, seri })),
      [
        { id: 'body', renk: 'siyah', seri: 2 },
        { id: 'body', renk: 'bordo', seri: 3 },
        { id: 'body', renk: 'kahve', seri: 4 },
      ]
    );
  });

  it('0 ve 99 üstü adetler adet-belirsiz üretir; 99 geçerlidir', () => {
    const r0 = metniCoz('330 siyah 0');
    assert.equal(r0.kalemler.length, 0);
    assert.equal(r0.sorunlar[0].tur, 'adet-belirsiz');

    const r100 = metniCoz('330 siyah 100');
    assert.equal(r100.kalemler.length, 0);
    assert.equal(r100.sorunlar[0].tur, 'adet-belirsiz');

    const r99 = metniCoz('330 siyah 99');
    assert.equal(r99.sorunlar.length, 0);
    assert.equal(r99.kalemler[0].seri, 99);
  });

  it('aynı model-renk toplanır ve 99 üst sınırında durur', () => {
    const r = metniCoz('330 siyah 60\n330 siyah 50');
    assert.equal(r.sorunlar.length, 0);
    assert.equal(r.kalemler.length, 1);
    assert.equal(r.kalemler[0].seri, 99);
  });

  it('noktalı virgülle ayrılan modelleri çözer', () => {
    const r = metniCoz('330 siyah 2; 302 bordo 1; 075 lacivert 3');
    assert.equal(r.sorunlar.length, 0);
    assert.deepEqual(
      r.kalemler.map(({ id, renk, seri }) => ({ id, renk, seri })),
      [
        { id: 'body', renk: 'siyah', seri: 2 },
        { id: 'uzunkol', renk: 'bordo', seri: 1 },
        { id: 'palazzo', renk: 'lacivert', seri: 3 },
      ]
    );
  });
});

describe('metniCoz — site mesajları ve güvenlik sınırları', () => {
  it('tam site mesajını birebir geri çözer; ürün adındaki renk/sayı ve parça parantezi kalem üretmez', () => {
    const tamMesaj = [
      '*NCD COLLECTION — TOPTAN SİPARİŞ*',
      'Sipariş no: NCD-261228-K7QF',
      'Tarih: 28.12.2026',
      'Kaynak: Instagram',
      'Firma: Örnek Butik',
      '',
      '*1) 330 — Sıfır kol balıkçı yaka body*',
      'Seri: S×2 / M×2 / L×2 / XL×2 (8 parça)',
      '• Siyah: *2 seri*',
      '• Bordo: *1 seri*',
      '_Ara toplam: 3 seri (24 parça)_',
      '',
      '*2) 0214 — Taş kanatlı üç iplik kapüşonlu sweat*',
      'Seri: S×2 / M×2 / L×2 (6 parça)',
      '• Gri melanj: *2 seri* (12 parça)',
      '',
      '*3) 1002-3 — Renkli kalın çizgili tişört*',
      'Seri: S×2 / M×2 / L×2 (6 parça)',
      '• Krem / kahve: *1 seri* (6 parça)',
      '',
      '──────────────',
      '*TOPLAM: 6 seri · 42 parça* (3 model)',
      '',
      'Canlı sipariş fişi:',
      'https://ncd-collection.vercel.app/#siparis?fis=330:siyah:2,330:bordo:1,0214:grimelanj:2,1002-3:krem-kahve:1',
      '',
      'Fiyat, stok ve kargo bilgisi alabilir miyim?',
    ].join('\n');

    const r = metniCoz(tamMesaj);
    assert.equal(r.sorunlar.length, 0);
    assert.deepEqual(
      r.kalemler.map(({ id, renk, seri, uyari }) => ({ id, renk, seri, uyari })),
      [
        { id: 'body', renk: 'siyah', seri: 2, uyari: '' },
        { id: 'body', renk: 'bordo', seri: 1, uyari: '' },
        { id: 'k0214', renk: 'grimelanj', seri: 2, uyari: '' },
        { id: 'k1002-3', renk: 'krem-kahve', seri: 1, uyari: '' },
      ]
    );
  });

  it('kısa site mesajı satırlarını doğru çözer', () => {
    const kisaMesaj = [
      '*NCD COLLECTION — TOPTAN SİPARİŞ*',
      'Sipariş no: NCD-261228-K7QF',
      'Tarih: 28.12.2026',
      '',
      '3) 330 | Siyah 2 seri, Bordo 1 seri',
      '4) 1008-1 | Haki / koyu haki 2 seri',
      '',
      '──────────────',
      '*TOPLAM: 5 seri · 36 parça* (2 model)',
    ].join('\n');

    const r = metniCoz(kisaMesaj);
    assert.equal(r.sorunlar.length, 0);
    assert.deepEqual(
      r.kalemler.map(({ id, renk, seri }) => ({ id, renk, seri })),
      [
        { id: 'body', renk: 'siyah', seri: 2 },
        { id: 'body', renk: 'bordo', seri: 1 },
        { id: 'k1008-1', renk: 'haki-koyu', seri: 2 },
      ]
    );
  });

  it('20.000 karakterden uzun metni keser ve patlamaz', () => {
    const dolgu = 'Merhaba, bilgi alabilir miyim?\n'.repeat(800); // > 24.000 karakter
    const r = metniCoz(`330 siyah 2\n${dolgu}\n302 bordo 5`);
    assert.equal(r.sorunlar.length, 0);
    assert.equal(r.kalemler.length, 1);
    assert.equal(r.kalemler[0].id, 'body');
    assert.equal(r.kalemler[0].seri, 2);
  });
});

describe('metniCoz — denetim düzeltmeleri (A: yanlış kalem engelleme)', () => {
  it('A1: renk koddan önce yazılınca virgül parçalarını kendi koduna bağlar', () => {
    const r = metniCoz('siyah 330 2 seri, bordo 1001-1 1 seri');
    assert.equal(r.sorunlar.length, 0);
    assert.deepEqual(
      r.kalemler.map(({ id, renk, seri }) => ({ id, renk, seri })),
      [
        { id: 'body', renk: 'siyah', seri: 2 },
        { id: 'bluz', renk: 'bordo', seri: 1 },
      ]
    );
  });

  it('A1: renk öndeyken aynı parçada birden çok kod varsa belirsiz sorun üretir', () => {
    const r = metniCoz('siyah 330 1001-1 2 seri');
    assert.equal(r.kalemler.length, 0);
    assert.equal(r.sorunlar.length, 1);
    assert.equal(r.sorunlar[0].tur, 'renk-belirsiz');
  });

  it('A2: siyah 330 dan 2 seri ve 2 seri 330 siyah doğru çözülür', () => {
    const r1 = metniCoz('siyah 330 dan 2 seri');
    assert.equal(r1.sorunlar.length, 0);
    assert.deepEqual(
      r1.kalemler.map(({ id, renk, seri }) => ({ id, renk, seri })),
      [{ id: 'body', renk: 'siyah', seri: 2 }]
    );

    const r2 = metniCoz('2 seri 330 siyah');
    assert.equal(r2.sorunlar.length, 0);
    assert.deepEqual(
      r2.kalemler.map(({ id, renk, seri }) => ({ id, renk, seri })),
      [{ id: 'body', renk: 'siyah', seri: 2 }]
    );
  });

  it('A3: olumsuzluk ve iptal sözcükleri kalem üretmez, olumsuz sorunu verir', () => {
    const r1 = metniCoz('330 siyah olmasın bordo 2 olsun');
    assert.deepEqual(
      r1.kalemler.map(({ id, renk, seri }) => ({ id, renk, seri })),
      [{ id: 'body', renk: 'bordo', seri: 2 }]
    );
    assert.equal(r1.sorunlar.length, 1);
    assert.equal(r1.sorunlar[0].tur, 'olumsuz');
    assert.deepEqual(r1.sorunlar[0].oneriler, []);

    const r2 = metniCoz('330 siyah değil bordo 2');
    assert.deepEqual(
      r2.kalemler.map(({ id, renk, seri }) => ({ id, renk, seri })),
      [{ id: 'body', renk: 'bordo', seri: 2 }]
    );
    assert.equal(r2.sorunlar.length, 1);
    assert.equal(r2.sorunlar[0].tur, 'olumsuz');

    const r3 = metniCoz('330 siyah 2 seri iptal');
    assert.equal(r3.kalemler.length, 0);
    assert.equal(r3.sorunlar.length, 1);
    assert.equal(r3.sorunlar[0].tur, 'olumsuz');

    const r4 = metniCoz('330 her renkten 2 siyah hariç');
    assert.equal(r4.kalemler.length, 0);
    assert.equal(r4.sorunlar.length, 1);
    assert.equal(r4.sorunlar[0].tur, 'olumsuz');
  });

  it('A4: aralık (2-3) ve kesir (yarım, buçuk) adet-belirsiz üretir', () => {
    for (const girdi of ['330 siyah 2-3 seri', '330 yarım seri siyah', '330 buçuk']) {
      const r = metniCoz(girdi);
      assert.equal(r.kalemler.length, 0, girdi);
      assert.equal(r.sorunlar.length, 1, girdi);
      assert.equal(r.sorunlar[0].tur, 'adet-belirsiz', girdi);
    }
  });

  it('A5: 1002-3 krem 2 tek çifte uysa bile kalem üretmez, renk-belirsiz verir', () => {
    const r = metniCoz('1002-3 krem 2');
    assert.equal(r.kalemler.length, 0);
    assert.equal(r.sorunlar.length, 1);
    assert.equal(r.sorunlar[0].tur, 'renk-belirsiz');
    assert.equal(r.sorunlar[0].kod, '1002-3');
    assert.deepEqual(r.sorunlar[0].oneriler, ['krem-kahve']);
  });

  it('A6: tane/parça/ad. adet-belirsiz; beden belirtilmişse beden-var üretir', () => {
    for (const girdi of ['330 siyah 2 tane', '330 siyah 2 parça', '330 siyah 2 ad.']) {
      const r = metniCoz(girdi);
      assert.equal(r.kalemler.length, 0, girdi);
      assert.equal(r.sorunlar[0].tur, 'adet-belirsiz', girdi);
    }

    const rBeden = metniCoz('330 S beden siyah 2');
    assert.equal(rBeden.kalemler.length, 0);
    assert.equal(rBeden.sorunlar.length, 1);
    assert.equal(rBeden.sorunlar[0].tur, 'beden-var');

    const r38 = metniCoz('330 38 beden siyah 2');
    assert.equal(r38.kalemler.length, 0);
    assert.equal(r38.sorunlar[0].tur, 'beden-var');

    const rKarma = metniCoz('1001-1 kırmızı M beden 5 tane');
    assert.equal(rKarma.kalemler.length, 0);
    assert.ok(rKarma.sorunlar.some((s) => s.tur === 'beden-var'));
    assert.ok(rKarma.sorunlar.some((s) => s.tur === 'adet-belirsiz'));
  });
});

describe('metniCoz — denetim düzeltmeleri (B: kaçırmama)', () => {
  it('B7: kesme işareti, boşluk ve çoğul/iyelik eklerini çözer', () => {
    const r1 = metniCoz("330'un siyahından 2 seri");
    assert.equal(r1.sorunlar.length, 0);
    assert.deepEqual(
      r1.kalemler.map(({ id, renk, seri }) => ({ id, renk, seri })),
      [{ id: 'body', renk: 'siyah', seri: 2 }]
    );

    const r2 = metniCoz('330 siyahları 2, siyahlardan 1, bordoları 2, kahvelerden 3');
    assert.equal(r2.sorunlar.length, 0);
    assert.deepEqual(
      r2.kalemler.map(({ id, renk, seri }) => ({ id, renk, seri })),
      [
        { id: 'body', renk: 'siyah', seri: 3 },
        { id: 'body', renk: 'bordo', seri: 2 },
        { id: 'body', renk: 'kahve', seri: 3 },
      ]
    );

    const r3 = metniCoz('slm abla 330 un siyahından 2 seri birde 302-1 lacivert 1 seri alalım');
    assert.equal(r3.sorunlar.length, 0);
    assert.deepEqual(
      r3.kalemler.map(({ id, renk, seri }) => ({ id, renk, seri })),
      [
        { id: 'body', renk: 'siyah', seri: 2 },
        { id: 'cizgili', renk: 'lacivert', seri: 1 },
      ]
    );
  });

  it('B8: kodun hemen ardından renk gelirse (330siyah 2) çözer', () => {
    const r = metniCoz('330siyah 2');
    assert.equal(r.sorunlar.length, 0);
    assert.deepEqual(
      r.kalemler.map(({ id, renk, seri }) => ({ id, renk, seri })),
      [{ id: 'body', renk: 'siyah', seri: 2 }]
    );
  });

  it('B9: başlık biçimi dışındaki uzun tirede (KOD: 330 — SİYAH — 2 SERİ) satır kesilmez', () => {
    const r = metniCoz('KOD: 330 — SİYAH — 2 SERİ');
    assert.equal(r.sorunlar.length, 0);
    assert.deepEqual(
      r.kalemler.map(({ id, renk, seri }) => ({ id, renk, seri })),
      [{ id: 'body', renk: 'siyah', seri: 2 }]
    );
  });

  it('B10: laci, antra ve karmelanj kısaltmaları yalnız modelde varsa eşleşir', () => {
    const r = metniCoz('330 laci 2\n323 antra 1\n316 karmelanj 3');
    assert.equal(r.sorunlar.length, 0);
    assert.deepEqual(
      r.kalemler.map(({ id, renk, seri }) => ({ id, renk, seri })),
      [
        { id: 'body', renk: 'lacivert', seri: 2 },
        { id: 'yuruyus', renk: 'antrasit', seri: 1 },
        { id: 'fermuarli', renk: 'grimelanj', seri: 3 },
      ]
    );

    const rYok = metniCoz('330 antra 1\n330 karmelanj 1');
    assert.equal(rYok.kalemler.length, 0);
    assert.equal(rYok.sorunlar.length, 2);
    assert.equal(rYok.sorunlar[0].tur, 'renk-yok');
    assert.equal(rYok.sorunlar[1].tur, 'renk-yok');
  });
});

describe('metniCoz — denetim düzeltmeleri (C: site mesajı gidiş-dönüş)', () => {
  it('site mesajında bilinmeyen kod ve renk yine sorun üretir', () => {
    const bozuk = [
      '*1) 9999 — Bilinmeyen ürün*',
      '• Siyah: *2 seri*',
      '*2) 330 — Sıfır kol balıkçı yaka body*',
      '• Mor: *2 seri*',
    ].join('\n');
    const r = metniCoz(bozuk);
    assert.equal(r.kalemler.length, 0);
    assert.equal(r.sorunlar.length, 2);
    assert.equal(r.sorunlar[0].tur, 'kod-yok');
    assert.equal(r.sorunlar[1].tur, 'renk-yok');
  });

  it('300 tohumlu rastgele koli mesajPaketi ile birebir ve sorunsuz gidiş-dönüş yapar', () => {
    let tohum = 20261228;
    const rasgele = () => {
      tohum = (tohum * 1664525 + 1013904223) >>> 0;
      return tohum / 4294967296;
    };
    const sec = (n) => Math.floor(rasgele() * n);

    const alici = {
      firma: 'Moda 330 Siyah 2 Butik',
      not: '330 bordo 5 seri vardı',
    };

    for (let deneme = 1; deneme <= 300; deneme += 1) {
      const cokModelli = deneme % 20 === 0;
      const modelSayisi = cokModelli ? 15 + sec(25) : 1 + sec(6);

      const karisik = [...KATALOG].sort(() => rasgele() - 0.5).slice(0, modelSayisi);
      const koli = [];
      for (const urun of karisik) {
        const renkAdedi = cokModelli
          ? 1 + sec(Math.min(3, urun.renkler.length))
          : 1 + sec(urun.renkler.length);
        const secilenRenkler = [...urun.renkler]
          .sort(() => rasgele() - 0.5)
          .slice(0, renkAdedi);
        for (const renk of secilenRenkler) {
          koli.push({ id: urun.id, renk, seri: 1 + sec(99) });
        }
      }

      const paket = mesajPaketi(koli, alici, { no: 'NCD-261228-K7QF' });
      const cozulmus = metniCoz(paket.metin);

      assert.equal(cozulmus.sorunlar.length, 0, `deneme ${deneme} (${paket.bicim}) sorun üretti`);

      const sirala = (liste) =>
        [...liste]
          .map(({ id, renk, seri }) => ({ id, renk, seri }))
          .sort((a, b) => `${a.id}:${a.renk}`.localeCompare(`${b.id}:${b.renk}`));

      assert.deepEqual(
        sirala(cozulmus.kalemler),
        sirala(koli),
        `deneme ${deneme} (${paket.bicim}) uyuşmadı`
      );
    }
  });
});
