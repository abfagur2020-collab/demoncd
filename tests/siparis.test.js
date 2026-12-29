import test from 'node:test';
import assert from 'node:assert/strict';
import { AYAR } from '../src/ayar.js';
import { KATALOG, TEMEL_KATALOG, RENKLER, URUNLER, urunBul, renkBul } from '../src/urunler.js';
import {
  koliEkle,
  koliSeri,
  koliSil,
  koliGeriKoy,
  toplamSeri,
  koliOku,
  mesajPaketi,
  mesajYap,
  excelSatirlariYap,
  whatsappAdresi,
  fisLinkiYap,
  fisLinkindenNoOku,
  fisLinkindenKoliOku,
  fisLinkindenAliciOku,
} from '../src/siparis.js';
import { depoYap } from '../src/depo.js';

test('ayar ve ürün katalog sözleşmesi eksiksizdir', () => {
  assert.equal(AYAR.telefon, '905444877334');
  assert.equal(AYAR.telefonYazi, '0544 487 73 34');
  assert.equal(AYAR.telegram, 'https://t.me/ncdtoptan');
  assert.equal(AYAR.instagram, 'https://www.instagram.com/ncdtekstil/');

  assert.equal(TEMEL_KATALOG.length, 54);
  assert.ok(KATALOG.length >= TEMEL_KATALOG.length);
  assert.equal(URUNLER.length, 9);
  for (const urun of URUNLER) {
    assert.ok(urun.id);
    assert.ok(urun.kod);
    assert.ok(urun.ad);
    assert.ok(urun.tur === 'ust' || urun.tur === 'alt');
    assert.ok(urun.model);
    assert.ok(urun.renkler.length >= 2);
    for (const r of urun.renkler) {
      assert.ok(renkBul(r));
    }
    assert.ok(urun.aciklama.length > 0);
    assert.ok(urun.kanal.startsWith('https://t.me/ncdtoptan/'));
  }

  assert.equal(urunBul('bluz')?.ad, 'Yanı büzgülü uzun kol bluz');
  assert.equal(urunBul('yok'), null);
  assert.deepEqual(renkBul('bordo'), { ad: 'Bordo', hex: '#591024' });
  assert.equal(renkBul('yok'), null);
  assert.equal(renkBul('toString'), null);
  assert.equal(Object.keys(RENKLER).length, 35);
});

test('koliEkle aynı id ve rengi birleştirir, farklıları ayrı tutar', () => {
  let koli = [];
  koli = koliEkle(koli, { id: 'bluz', renk: 'bordo', seri: 2 });
  koli = koliEkle(koli, { id: 'bluz', renk: 'bordo', seri: 3 });
  koli = koliEkle(koli, { id: 'bluz', renk: 'siyah', seri: 4 });

  assert.deepEqual(koli, [
    { id: 'bluz', renk: 'bordo', seri: 5 },
    { id: 'bluz', renk: 'siyah', seri: 4 },
  ]);
  assert.equal(toplamSeri(koli), 9);

  koli = koliEkle(koli, { id: 'bluz', renk: 'bordo', seri: 98 });
  assert.equal(koli[0].seri, 99);
});

test('seri değerleri 1-99 aralığına kırpılır (0->1, 150->99, abc->1)', () => {
  assert.equal(koliEkle([], { id: 'bluz', renk: 'bordo', seri: 0 })[0].seri, 1);
  assert.equal(
    koliEkle([], { id: 'bluz', renk: 'bordo', seri: -12 })[0].seri,
    1
  );
  assert.equal(
    koliEkle([], { id: 'bluz', renk: 'bordo', seri: 150 })[0].seri,
    99
  );
  assert.equal(
    koliEkle([], { id: 'bluz', renk: 'bordo', seri: 'abc' })[0].seri,
    1
  );

  const baslangic = [{ id: 'palazzo', renk: 'kahve', seri: 5 }];
  assert.equal(koliSeri(baslangic, 'palazzo', 'kahve', 0)[0].seri, 1);
  assert.equal(koliSeri(baslangic, 'palazzo', 'kahve', 150)[0].seri, 99);
  assert.equal(koliSeri(baslangic, 'palazzo', 'kahve', 'abc')[0].seri, 1);
  assert.equal(koliSeri(baslangic, 'palazzo', 'kahve', 12)[0].seri, 12);
});

test('koliSil yalnızca eşleşen ürün-renk kalemini kaldırır', () => {
  const koli = [
    { id: 'bluz', renk: 'bordo', seri: 3 },
    { id: 'bluz', renk: 'siyah', seri: 2 },
    { id: 'balon', renk: 'tas', seri: 4 },
  ];
  const kalan = koliSil(koli, 'bluz', 'bordo');
  assert.deepEqual(kalan, [
    { id: 'bluz', renk: 'siyah', seri: 2 },
    { id: 'balon', renk: 'tas', seri: 4 },
  ]);
  assert.equal(toplamSeri(kalan), 6);
  assert.equal(toplamSeri([]), 0);
});

test('sipariş işlevleri girdileri kesinlikle değiştirmez', () => {
  const kalem1 = Object.freeze({ id: 'bluz', renk: 'bordo', seri: 2 });
  const kalem2 = Object.freeze({ id: 'palazzo', renk: 'siyah', seri: 4 });
  const orijinal = Object.freeze([kalem1, kalem2]);
  const girdi = Object.freeze({ id: 'bluz', renk: 'bordo', seri: 3 });

  const eklenmis = koliEkle(orijinal, girdi);
  const guncellenmis = koliSeri(orijinal, 'palazzo', 'siyah', 10);
  const silinmis = koliSil(orijinal, 'bluz', 'bordo');
  const toplam = toplamSeri(orijinal);
  const mesaj = mesajYap(orijinal);
  const adres = whatsappAdresi(orijinal);

  assert.equal(eklenmis.length, 2);
  assert.equal(guncellenmis[1].seri, 10);
  assert.equal(silinmis.length, 1);
  assert.equal(toplam, 6);
  assert.ok(mesaj.length > 0);
  assert.ok(adres.length > 0);
  assert.deepEqual(orijinal, [
    { id: 'bluz', renk: 'bordo', seri: 2 },
    { id: 'palazzo', renk: 'siyah', seri: 4 },
  ]);
});

test('koliOku bozuk JSON ve bilinmeyen ürün/renkleri eler, en çok 400 kayıt okur', () => {
  assert.deepEqual(koliOku('{bozuk'), []);
  assert.deepEqual(koliOku(''), []);
  assert.deepEqual(koliOku(null), []);
  assert.deepEqual(koliOku('{}'), []);
  assert.deepEqual(koliOku('[{"id":"yok"}]'), []);
  assert.deepEqual(koliOku('[{"id":"yok","renk":"bordo","seri":2}]'), []);
  assert.deepEqual(koliOku('[{"id":"bluz","renk":"yok","seri":2}]'), []);
  assert.deepEqual(koliOku('[{"id":"bluz","renk":"ekru","seri":2}]'), []);
  assert.deepEqual(
    koliOku('[{"id":"__proto__","renk":"toString","seri":2}]'),
    []
  );

  const karisik = JSON.stringify([
    { id: 'yok', renk: 'bordo', seri: 3 },
    { id: 'bluz', renk: 'bordo', seri: 2 },
    { id: 'bluz', renk: 'bordo', seri: 4 },
    { id: 'body', renk: 'beyaz', seri: 150 },
    { id: 'balon', renk: 'tas', seri: 0 },
  ]);
  assert.deepEqual(koliOku(karisik), [
    { id: 'bluz', renk: 'bordo', seri: 6 },
    { id: 'body', renk: 'beyaz', seri: 99 },
    { id: 'balon', renk: 'tas', seri: 1 },
  ]);

  const coklu = [];
  for (let i = 0; i < 450; i += 1) {
    const u = KATALOG[i % 10];
    coklu.push({ id: u.id, renk: u.renkler[0], seri: 1 });
  }
  const okunan = koliOku(JSON.stringify(coklu));
  assert.equal(toplamSeri(okunan), 400);
});

test('boş ve dolu kolide mesaj biçimi ürün bazında gruplanır', () => {
  const bosMesaj =
    'Merhaba NCD Collection, toptan ürünleriniz ve seri fiyatlarınız hakkında bilgi alabilir miyim?';
  const bosPaket = mesajPaketi([]);
  assert.equal(bosPaket.bicim, 'bos');
  assert.equal(bosPaket.metin, bosMesaj);
  assert.equal(bosPaket.uzun, false);
  assert.equal(mesajYap([]), bosMesaj);
  assert.equal(
    whatsappAdresi([]),
    `https://wa.me/905444877334?text=${encodeURIComponent(bosMesaj)}`
  );

  const koli = [
    { id: 'body', renk: 'siyah', seri: 2 },
    { id: 'body', renk: 'bordo', seri: 1 },
  ];
  const paket = mesajPaketi(koli, null, { no: 'NCD-261228-K7QF', kaynak: 'Instagram' });
  const mesaj = paket.metin;
  assert.equal(paket.bicim, 'tam');
  assert.equal(paket.uzun, false);
  assert.equal(new URL(paket.adres).searchParams.get('text'), mesaj);

  const satirlar = mesaj.split('\n');
  assert.equal(satirlar[0], '*NCD COLLECTION — TOPTAN SİPARİŞ*');
  assert.equal(satirlar[1], 'Sipariş no: NCD-261228-K7QF');
  assert.ok(satirlar[2].startsWith('Tarih: '));
  assert.equal(satirlar[3], 'Kaynak: Instagram');

  assert.ok(mesaj.includes('*1) 330 — Sıfır kol balıkçı yaka body*'));
  assert.ok(mesaj.includes('Seri: S×2 / M×2 / L×2 / XL×2 (8 parça)'));
  assert.ok(mesaj.includes('• Siyah: *2 seri*'));
  assert.ok(mesaj.includes('• Bordo: *1 seri*'));
  assert.ok(mesaj.includes('_Ara toplam: 3 seri (24 parça)_'));
  assert.ok(mesaj.includes('*TOPLAM: 3 seri · 24 parça* (1 model)'));
  assert.ok(mesaj.includes('Sipariş fişi (açıp kontrol edin):'));
  assert.ok(mesaj.includes('#siparis?fis=330:siyah:2,330:bordo:1&no=NCD-261228-K7QF'));
  assert.ok(mesaj.includes('Fiyat, stok ve kargo bilgisi alabilir miyim?'));

  const gecersizNoMesaj = mesajYap(koli, null, { no: 'gecersiz' });
  assert.equal(gecersizNoMesaj.includes('Sipariş no:'), false);
});

test('fisLinkiYap alıcı taşımaz, geçerli no taşır; eski linkler yine okunur', () => {
  const koli = [
    { id: 'yuruyus', renk: 'siyah', seri: 1 },
    { id: 'yuruyus', renk: 'lacivert', seri: 2 },
    { id: 'palazzo', renk: 'siyah', seri: 3 },
  ];
  const link = fisLinkiYap(koli, { taban: 'https://ncd-collection.vercel.app/' });
  assert.equal(
    link,
    'https://ncd-collection.vercel.app/#siparis?fis=323:siyah:1,323:lacivert:2,075:siyah:3'
  );
  assert.deepEqual(fisLinkindenKoliOku(link), koli);
  assert.equal(fisLinkindenNoOku(link), '');
  assert.deepEqual(
    fisLinkindenKoliOku('#siparis?fis=323:siyah:2,YOK:siyah:1,323:uydurma:1,bozuk'),
    [{ id: 'yuruyus', renk: 'siyah', seri: 2 }]
  );
  assert.deepEqual(fisLinkindenKoliOku('#siparis'), []);

  const noluLink = fisLinkiYap(koli, {
    no: 'NCD-261228-K7QF',
    taban: 'https://ncd-collection.vercel.app/',
    firma: 'A Butik',
    sehir: 'Ankara',
  });
  assert.equal(
    noluLink,
    'https://ncd-collection.vercel.app/#siparis?fis=323:siyah:1,323:lacivert:2,075:siyah:3&no=NCD-261228-K7QF'
  );
  assert.equal(noluLink.includes('firma'), false);
  assert.equal(noluLink.includes('sehir'), false);
  assert.equal(fisLinkindenNoOku(noluLink), 'NCD-261228-K7QF');
  assert.equal(fisLinkindenNoOku('#siparis?fis=323:siyah:1&no=BOZUK'), '');

  const eskiAliciliLink =
    'https://ncd-collection.vercel.app/#siparis?fis=323:siyah:1,323:lacivert:2,075:siyah:3&firma=A%20Butik&sehir=Ankara&teslimat=Kargo&not=Acil';
  assert.deepEqual(fisLinkindenKoliOku(eskiAliciliLink), koli);
  assert.deepEqual(fisLinkindenAliciOku(eskiAliciliLink), {
    firma: 'A Butik',
    sehir: 'Ankara',
    teslimat: 'Kargo',
    not: 'Acil',
  });
  assert.equal(fisLinkindenAliciOku('#siparis?fis=323:siyah:1'), null);
});

test('katalogdaki tüm modellerin tüm renklerinde hiçbir kalem düşmez ve kısa biçime geçer', () => {
  const koli = KATALOG.flatMap((u) => u.renkler.map((renk) => ({ id: u.id, renk, seri: 2 })));
  const p = mesajPaketi(koli, null, { no: 'NCD-261228-K7QF' });

  const satirlar = p.metin.split('\n');
  for (const u of KATALOG) {
    for (const r of u.renkler) {
      assert.ok(
        satirlar.some((s) => s.includes(u.kod) && s.includes(renkBul(r).ad)),
        `Eksik kalem: ${u.kod} ${r}`
      );
    }
  }
  assert.equal(p.bicim, 'kisa');
  assert.equal(new URL(p.adres).searchParams.get('text'), p.metin);
  assert.ok(!/Excel|model daha/.test(p.metin));
  assert.ok(satirlar.some((s) => /^\d+\) 330 \| .+ 2 seri/.test(s)));
  assert.ok(p.metin.includes(`*TOPLAM: ${toplamSeri(koli)} seri · `));
  assert.ok(p.metin.includes('Sipariş fişi (açıp kontrol edin):'));
  assert.equal(p.uzun, p.adres.length > 6000);
});

test('&, # ve Türkçe harfler WhatsApp adresinde doğru kodlanır', () => {
  const koli = [
    { id: 'yuruyus', renk: 'kahve', seri: 2 },
    {
      id: 'ozel-kalem',
      ad: 'Şık & Özel Üst #1',
      renk: 'Çivit & İndigo #2',
      seri: 1,
    },
  ];

  const adres = whatsappAdresi(koli);
  const sorguDegeri = adres.slice('https://wa.me/905444877334?text='.length);

  assert.ok(sorguDegeri.includes('%26'));
  assert.ok(sorguDegeri.includes('%23'));
  assert.equal(sorguDegeri.includes('&'), false);
  assert.equal(sorguDegeri.includes('#'), false);

  const url = new URL(adres);
  assert.equal(url.hash, '');
  assert.deepEqual([...url.searchParams.keys()], ['text']);
  const cozulmus = url.searchParams.get('text');
  assert.ok(cozulmus.includes('*1) 323 — Modal yürüyüş pantolon*'));
  assert.ok(cozulmus.includes('• Kahve: *2 seri* (14 parça)'));
  assert.ok(cozulmus.includes('Şık & Özel Üst #1'));
  assert.ok(cozulmus.includes('• Çivit & İndigo #2: *1 seri*'));
});

test('excelSatirlariYap geçerli satırları ve TOPLAM özetini üretir', () => {
  assert.deepEqual(excelSatirlariYap([]), []);

  const koli = [
    { id: 'bluz', renk: 'bordo', seri: 2 },
    { id: 'palazzo', renk: 'siyah', seri: 1 },
    { id: 'olmayan-id', renk: 'siyah', seri: 3 },
  ];
  const satirlar = excelSatirlariYap(koli);
  assert.equal(satirlar.length, 3);

  assert.equal(satirlar[0]['Model Kodu'], '1001-1');
  assert.equal(satirlar[0]['Ürün Adı'], 'Yanı büzgülü uzun kol bluz');
  assert.equal(satirlar[0].Renk, 'Bordo');
  assert.equal(satirlar[0]['Seri İçi Parça'], 6);
  assert.equal(satirlar[0]['Seri Adedi'], 2);
  assert.equal(satirlar[0]['Toplam Parça'], 12);
  assert.equal(satirlar[0]['Birim Fiyat (TL)'], '');

  assert.equal(satirlar[1]['Model Kodu'], '075');
  assert.equal(satirlar[1]['Seri Adedi'], 1);
  assert.equal(satirlar[1]['Toplam Parça'], 6);

  const toplam = satirlar[2];
  assert.equal(toplam['Model Kodu'], 'TOPLAM');
  assert.equal(toplam['Seri Adedi'], 3);
  assert.equal(toplam['Toplam Parça'], 18);
  assert.equal(toplam['Beden Dağılımı'], 'Tahmini Koli: 3');
});

test('alici bilgisi WhatsApp mesajına ve Excel satırlarına eklenir', () => {
  const koli = [{ id: 'bluz', renk: 'bordo', seri: 2 }];
  const alici = {
    firma: 'Lina Butik',
    sehir: 'İzmir',
    teslimat: 'Şehirlerarası Ambar',
    not: 'Ege Ambarı',
  };

  const mesaj = mesajYap(koli, alici);
  assert.ok(mesaj.includes('Firma: Lina Butik'));
  assert.ok(mesaj.includes('Şehir: İzmir'));
  assert.ok(mesaj.includes('Teslimat: Şehirlerarası Ambar'));
  assert.ok(mesaj.includes('Not: Ege Ambarı'));

  const wa = new URL(whatsappAdresi(koli, alici)).searchParams.get('text');
  assert.ok(wa.includes('Firma: Lina Butik'));

  const satirlar = excelSatirlariYap(koli, alici);
  assert.equal(satirlar.length, 3);
  assert.equal(satirlar[0]['Model Kodu'], 'FİRMA');
  assert.equal(satirlar[0]['Ürün Adı'], 'Lina Butik');
  assert.equal(satirlar[0].Kategori, 'İzmir');
  assert.equal(satirlar[0].Renk, 'Şehirlerarası Ambar');
  assert.equal(satirlar[0]['Beden Dağılımı'], 'Ege Ambarı');
  assert.equal(satirlar[2]['Model Kodu'], 'TOPLAM');
  assert.equal(satirlar[2]['Ürün Adı'], '1 kalem');
});

test('kaynak seçeneği yalnız doluysa fiş linkinden önce yazılır ve boş kolide çıkmaz', () => {
  const koli = [{ id: 'body', renk: 'siyah', seri: 2 }];

  const igPaket = mesajPaketi(koli, null, { no: 'NCD-261228-K7QF', kaynak: 'Instagram' });
  const linkIndeks = igPaket.metin.indexOf('Sipariş fişi (açıp kontrol edin):');
  const kaynakIndeks = igPaket.metin.indexOf('Kaynak: Instagram');
  assert.ok(kaynakIndeks > 0);
  assert.ok(linkIndeks > kaynakIndeks);
  assert.ok(new URL(whatsappAdresi(koli, null, { kaynak: 'Telegram' })).searchParams.get('text').includes('Kaynak: Telegram'));

  const bosKaynak = mesajPaketi(koli, null, { no: 'NCD-261228-K7QF', kaynak: '   ' });
  assert.equal(bosKaynak.metin.includes('Kaynak:'), false);

  const bosKoli = mesajPaketi([], null, { no: 'NCD-261228-K7QF', kaynak: 'Instagram' });
  assert.equal(bosKoli.bicim, 'bos');
  assert.equal(bosKoli.metin.includes('Kaynak:'), false);
  assert.equal(bosKoli.metin.includes('TOPTAN SİPARİŞ'), false);
});

test('koliGeriKoy silinen kalemi eski sırasına koyar ve girdiyi değiştirmez', () => {
  const kalan = [{ id: 'a', renk: 'siyah', seri: 1 }, { id: 'c', renk: 'siyah', seri: 3 }];
  const kalem = { id: 'b', renk: 'bordo', seri: 2 };
  const once = structuredClone({ kalan, kalem });
  const sonuc = koliGeriKoy(kalan, kalem, 1);
  assert.deepEqual(sonuc.map((k) => k.id), ['a', 'b', 'c']);
  assert.equal(sonuc[1].seri, 2);
  sonuc[0].seri = 9;
  sonuc[1].seri = 9;
  assert.deepEqual({ kalan, kalem }, once);
  assert.deepEqual(koliGeriKoy(kalan, kalem, 0).map((k) => k.id), ['b', 'a', 'c']);
});

test('koliGeriKoy taşan ya da geçersiz dizinde sona ekler', () => {
  const kalan = [{ id: 'a', renk: 'siyah', seri: 1 }];
  const kalem = { id: 'b', renk: 'bordo', seri: 2 };
  for (const dizin of [5, -1, NaN, undefined]) {
    assert.deepEqual(koliGeriKoy(kalan, kalem, dizin).map((k) => k.id), ['a', 'b']);
  }
  assert.deepEqual(koliGeriKoy([], kalem, 3), [kalem]);
  assert.deepEqual(koliGeriKoy(null, kalem, 0), [kalem]);
  assert.deepEqual(koliGeriKoy(kalan, null, 0), kalan);
});

test('koliGeriKoy aynı ürün ve renk varsa toplamaz, büyük seriyi tutar', () => {
  const koli = [{ id: 'a', renk: 'siyah', seri: 4 }, { id: 'b', renk: 'bordo', seri: 1 }];
  assert.deepEqual(koliGeriKoy(koli, { id: 'a', renk: 'siyah', seri: 2 }, 1), koli);
  assert.deepEqual(koliGeriKoy(koli, { id: 'b', renk: 'bordo', seri: 5 }, 0), [
    koli[0],
    { id: 'b', renk: 'bordo', seri: 5 },
  ]);
});

test('son satır silinip geri konunca fiş numarası aynı kalır', () => {
  const kalem = { id: 'bluz', renk: 'bordo', seri: 2 };
  const depo = depoYap({ koli: [kalem] }, { kalici: null });
  const { fisNo } = depo.al();
  assert.ok(fisNo);
  depo.yaz({ koli: koliSil(depo.al().koli, 'bluz', 'bordo') });
  assert.equal(depo.al().fisNo, '');
  depo.yaz({ koli: koliGeriKoy(depo.al().koli, kalem, 0), fisNo });
  assert.equal(depo.al().fisNo, fisNo);
  assert.deepEqual(depo.al().koli, [kalem]);
});
