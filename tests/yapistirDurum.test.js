import test from 'node:test';
import assert from 'node:assert/strict';
import { urunBul } from '../src/urunler.js';
import { mesajPaketi } from '../src/siparis.js';
import { cevapMetniYap } from '../src/saticiMetin.js';
import {
  AZAMI_METIN_UZUNLUGU,
  onizlemeKur,
  kalemSeriDegistir,
  kalemCikar,
  oneriUygula,
  eklenebilirKalemler,
} from '../src/yapistirDurum.js';

test('onizlemeKur geçerli kalemleri, adet-yok uyarısını ve kaynaklı site mesajını çözer', () => {
  const d = onizlemeKur('330 siyah, bordo 3');
  assert.equal(d.kirpildi, false);
  assert.equal(d.bos, false);
  assert.equal(d.sorunlar.length, 0);
  assert.deepEqual(d.kalemler, [
    { id: 'body', renk: 'siyah', seri: 1, uyari: 'adet-yok' },
    { id: 'body', renk: 'bordo', seri: 3, uyari: '' },
  ]);

  // Kaynak satırı içeren site mesajı sorunsuz geri çözülür
  const paket = mesajPaketi(
    [
      { id: 'body', renk: 'siyah', seri: 2 },
      { id: 'bluz', renk: 'kirmizi', seri: 1 },
    ],
    null,
    { no: 'NCD-261228-K7QF', kaynak: 'Instagram' }
  );
  const geri = onizlemeKur(paket.metin);
  assert.equal(geri.sorunlar.length, 0);
  assert.deepEqual(eklenebilirKalemler(geri), [
    { id: 'body', renk: 'siyah', seri: 2, uyari: '' },
    { id: 'bluz', renk: 'kirmizi', seri: 1, uyari: '' },
  ]);
});

test('onizlemeKur çözülecek ürün yoksa bos=true döner', () => {
  const bos1 = onizlemeKur('');
  assert.equal(bos1.bos, true);
  assert.equal(bos1.cozuldu, false);

  const bos2 = onizlemeKur('Merhaba, kargo ne kadar?');
  assert.equal(bos2.bos, true);
  assert.equal(bos2.cozuldu, true);
  assert.deepEqual(bos2.kalemler, []);
  assert.deepEqual(bos2.sorunlar, []);
});

test('kalemSeriDegistir 1-99 sınırına kırpar, uyariyi temizler ve kalemCikar satırı siler', () => {
  const ilk = onizlemeKur('330 siyah\n1001-1 bordo 2');
  assert.equal(ilk.kalemler[0].uyari, 'adet-yok');

  const artmis = kalemSeriDegistir(ilk, 'body', 'siyah', 150);
  assert.equal(artmis.kalemler[0].seri, 99);
  assert.equal(artmis.kalemler[0].uyari, '');
  // Orijinal durum değişmez
  assert.equal(ilk.kalemler[0].seri, 1);
  assert.equal(ilk.kalemler[0].uyari, 'adet-yok');

  const azalmis = kalemSeriDegistir(artmis, 'body', 'siyah', 0);
  assert.equal(azalmis.kalemler[0].seri, 1);

  const cikarilmis = kalemCikar(azalmis, 'body', 'siyah');
  assert.deepEqual(eklenebilirKalemler(cikarilmis), [{ id: 'bluz', renk: 'bordo', seri: 2, uyari: '' }]);
});

test('sorun türleri ve oneriUygula renk önerisini 1 seri olarak kalemlere ekler', () => {
  const metin = [
    '330 mor 2',
    '1001-1',
    '1002-3 krem 1',
    '9999 siyah 1',
    '75 siyah 2',
    '330 siyah 12 adet',
    '330 siyah iptal',
    '330 S beden siyah 1',
  ].join('\n');

  const d = onizlemeKur(metin);
  const turler = d.sorunlar.map((s) => s.tur);
  assert.deepEqual(turler, [
    'renk-yok',
    'renk-eksik',
    'renk-belirsiz',
    'kod-yok',
    'kod-yok',
    'adet-belirsiz',
    'olumsuz',
    'beden-var',
  ]);

  // 330 mor 2 -> 330'un renk önerileri
  assert.deepEqual(d.sorunlar[0].renkOnerileri, urunBul('body').renkler);
  // 1002-3 krem 1 -> çift renk önerisi krem-kahve
  assert.deepEqual(d.sorunlar[2].renkOnerileri, ['krem-kahve']);
  // 9999 -> öneri yok
  assert.deepEqual(d.sorunlar[3].renkOnerileri, []);
  // 75 -> yakın kod 075 önerisi ve 075 renkleri
  assert.equal(d.sorunlar[4].oneriKod, '075');
  assert.deepEqual(d.sorunlar[4].renkOnerileri, urunBul('palazzo').renkler);

  // İlk sorundan 'bordo' önerisini uygula -> 1 seri eklenir ve o sorun listeden kalkar
  const guncel1 = oneriUygula(d, 0, 'bordo');
  assert.equal(guncel1.sorunlar.length, d.sorunlar.length - 1);
  assert.deepEqual(eklenebilirKalemler(guncel1), [{ id: 'body', renk: 'bordo', seri: 1, uyari: '' }]);

  // 1002-3 renk-belirsiz sorunundan (yeni indeks 1) 'krem-kahve' önerisini uygula
  const guncelBelirsiz = oneriUygula(guncel1, 1, 'krem-kahve');
  assert.deepEqual(eklenebilirKalemler(guncelBelirsiz), [
    { id: 'body', renk: 'bordo', seri: 1, uyari: '' },
    { id: 'k1002-3', renk: 'krem-kahve', seri: 1, uyari: '' },
  ]);

  // 75 -> 075 yakın kod sorunundan (yeni indeks 2) 'siyah' önerisini uygula
  const guncel2 = oneriUygula(guncelBelirsiz, 2, 'siyah');
  assert.deepEqual(eklenebilirKalemler(guncel2), [
    { id: 'body', renk: 'bordo', seri: 1, uyari: '' },
    { id: 'k1002-3', renk: 'krem-kahve', seri: 1, uyari: '' },
    { id: 'palazzo', renk: 'siyah', seri: 1, uyari: '' },
  ]);

  // Geçersiz renk veya indeks durumu bozmaz
  assert.equal(oneriUygula(guncel2, 99, 'siyah'), guncel2);
  assert.equal(oneriUygula(guncel2, 0, 'olmayan-renk'), guncel2);
});

test('200.000 karakterlik metinde kilitlenmez ve kirpildi=true ile sınırı bildirir', () => {
  const satir = '330 siyah 1\n';
  const tekrar = Math.ceil(200000 / satir.length);
  const devMetin = satir.repeat(tekrar);
  assert.ok(devMetin.length >= 200000);

  const baslangic = performance.now();
  const d = onizlemeKur(devMetin);
  const sureMs = performance.now() - baslangic;

  assert.equal(d.kirpildi, true);
  assert.equal(d.sinir, AZAMI_METIN_UZUNLUGU);
  assert.equal(d.kalemler.length, 1);
  assert.equal(d.kalemler[0].id, 'body');
  assert.equal(d.kalemler[0].renk, 'siyah');
  assert.equal(d.kalemler[0].seri, 99);
  assert.ok(sureMs < 1500, `200k karakter çok yavaş çözüldü: ${sureMs}ms`);
});

test('metin -> onizlemeKur -> eklenebilirKalemler -> cevapMetniYap zinciri adet-yok uyarısını taşır ve elle değişince kaldırır', () => {
  const ilkDurum = onizlemeKur('330 siyah');
  const ilkKalemler = eklenebilirKalemler(ilkDurum);
  assert.deepEqual(ilkKalemler, [{ id: 'body', renk: 'siyah', seri: 1, uyari: 'adet-yok' }]);

  const ilkCevap = cevapMetniYap({ koli: ilkKalemler, link: '' });
  assert.ok(ilkCevap.includes('adet belirtilmedi, 1 seri yazıldı'));

  const guncelDurum = kalemSeriDegistir(ilkDurum, 'body', 'siyah', 2);
  const guncelKalemler = eklenebilirKalemler(guncelDurum);
  assert.deepEqual(guncelKalemler, [{ id: 'body', renk: 'siyah', seri: 2, uyari: '' }]);

  const guncelCevap = cevapMetniYap({ koli: guncelKalemler, link: '' });
  assert.ok(!guncelCevap.includes('adet belirtilmedi, 1 seri yazıldı'));
  assert.ok(guncelCevap.includes('Siyah: 2 seri'));
});
