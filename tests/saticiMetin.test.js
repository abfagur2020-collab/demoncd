import test from 'node:test';
import assert from 'node:assert/strict';
import { MARKA } from '../marka.config.js';
import { fisLinkiYap, fisLinkindenKoliOku, fisLinkindenNoOku } from '../src/siparis.js';
import {
  cevapMetniYap,
  kalanSorunlariBul,
  saticiWhatsappAdresi,
} from '../src/saticiMetin.js';

test('cevapMetniYap selamlama, kalem satırları, toplam, onay sorusu ve fiş linkini kurar', () => {
  const koli = [
    { id: 'body', renk: 'siyah', seri: 2 },
    { id: 'bluz', renk: 'bordo', seri: 1 },
  ];
  const no = 'NCD-261228-K7QF';
  const beklenenLink = fisLinkiYap(koli, { no, taban: MARKA.siteAdresi });

  const metin = cevapMetniYap({ koli, no, link: beklenenLink, sorunlar: [] });

  assert.ok(metin.startsWith('Merhaba, siparişinizi şöyle anladım:'));
  assert.ok(metin.includes(`Fiş no: ${no}`));
  assert.ok(metin.includes('330'));
  assert.ok(metin.includes('Siyah: 2 seri (16 parça)'));
  assert.ok(metin.includes('1001-1'));
  assert.ok(metin.includes('Bordo: 1 seri (6 parça)'));
  assert.ok(metin.includes('Toplam: 3 seri · 22 parça'));
  assert.ok(metin.includes('Kontrol edip onaylar mısınız?'));
  assert.ok(metin.includes(beklenenLink));
  assert.ok(!metin.includes('satici.html'));
  assert.ok(!metin.includes('Şunları netleştirelim:'));

  // Üretilen link ana siteden geri okunabilir
  assert.equal(fisLinkindenNoOku(beklenenLink), no);
  assert.deepEqual(fisLinkindenKoliOku(beklenenLink), koli);
});

test('cevapMetniYap link verilmezse MARKA.siteAdresi tabanlı fiş linkini kendisi üretir', () => {
  const koli = [{ id: 'body', renk: 'lacivert', seri: 3 }];
  const no = 'NCD-261228-2345';
  const metin = cevapMetniYap({ koli, no });

  const beklenenLink = fisLinkiYap(koli, { no, taban: MARKA.siteAdresi });
  assert.ok(metin.includes(beklenenLink));
  assert.ok(beklenenLink.startsWith(MARKA.siteAdresi));
});

test('cevapMetniYap sorunlu satır varsa sona "Şunları netleştirelim:" bölümünü ekler', () => {
  const koli = [{ id: 'body', renk: 'siyah', seri: 2, uyari: 'adet-yok' }];
  const sorunlar = [
    {
      satir: '330 mor 2',
      tur: 'renk-yok',
      kod: '330',
      oneriler: ['siyah', 'bordo'],
    },
    {
      satir: '9999 siyah 1',
      tur: 'kod-yok',
      kod: '9999',
      oneriler: [],
    },
    '330 siyah 12 adet',
    '330 siyah 12 adet', // tekrarlayan satır tekilleştirilir
  ];

  const metin = cevapMetniYap({
    koli,
    no: 'NCD-261228-K7QF',
    sorunlar,
  });

  assert.ok(metin.includes('adet belirtilmedi, 1 seri yazıldı'));
  const netlestirIndeks = metin.indexOf('Şunları netleştirelim:');
  const onayIndeks = metin.indexOf('Kontrol edip onaylar mısınız?');
  assert.ok(onayIndeks > 0);
  assert.ok(netlestirIndeks > onayIndeks, 'Netleştirme bloğu mesajın sonunda olmalı');

  const altBolum = metin.slice(netlestirIndeks);
  assert.ok(altBolum.includes('330 mor 2'));
  assert.ok(altBolum.includes('Siyah, Bordo'));
  assert.ok(altBolum.includes('9999 siyah 1'));
  assert.ok(altBolum.includes('model kodu bulunamadı'));
  assert.equal(altBolum.split('330 siyah 12 adet').length - 1, 1);
});

test('cevapMetniYap aynı model-renk kalemlerini toplar ve boş girdide boş dizge döner', () => {
  assert.equal(cevapMetniYap({ koli: [], sorunlar: [] }), '');

  const birlesikMetin = cevapMetniYap({
    koli: [
      { id: 'body', renk: 'siyah', seri: 2 },
      { id: 'body', renk: 'siyah', seri: 3 },
    ],
    link: '',
  });
  assert.ok(birlesikMetin.includes('Siyah: 5 seri (40 parça)'));
  assert.ok(birlesikMetin.includes('Toplam: 5 seri · 40 parça'));
});

test('saticiWhatsappAdresi numarasız wa.me bağlantısı üretir', () => {
  const cevap = 'Merhaba, siparişinizi şöyle anladım:\n• 330 — Siyah: 2 seri';
  const adres = saticiWhatsappAdresi(cevap);

  assert.ok(adres.startsWith('https://wa.me/?text='));
  const url = new URL(adres);
  assert.equal(url.pathname, '/');
  assert.equal(url.searchParams.get('text'), cevap);
});

test('kalanSorunlariBul çözülen renk sorununu düşer, kalan sorunları korur', () => {
  const hamMetin = '330 siyah 2\n330 mor 1\n9999 siyah 2';

  // Sorun kalmadıysa boş döner
  assert.deepEqual(
    kalanSorunlariBul({
      kalemler: [
        { id: 'body', renk: 'siyah', seri: 2 },
        { id: 'body', renk: 'bordo', seri: 1 },
      ],
      sorunSayisi: 0,
      metin: hamMetin,
    }),
    []
  );

  // 330 mor -> bordo olarak çözüldü, yalnız 9999 kod-yok kaldı (sorunSayisi: 1)
  const kalan = kalanSorunlariBul({
    kalemler: [
      { id: 'body', renk: 'siyah', seri: 2, satir: '330 siyah 2' },
      { id: 'body', renk: 'bordo', seri: 1, satir: '330 mor 1' },
    ],
    sorunSayisi: 1,
    metin: hamMetin,
  });
  assert.equal(kalan.length, 1);
  assert.equal(kalan[0].tur, 'kod-yok');
  assert.equal(kalan[0].kod, '9999');
});

test('cevapMetniYap tükenen ürün satırına " — tükendi" notunu ekler ve kalemi silmez', () => {
  const koli = [
    { id: 'body', renk: 'siyah', seri: 2 },
    { id: 'bluz', renk: 'bordo', seri: 1 },
  ];

  const metin = cevapMetniYap({
    koli,
    link: '',
    durum: { 330: 'tukendi' },
  });

  assert.ok(metin.includes('330'));
  assert.ok(metin.includes('Siyah: 2 seri (16 parça) — tükendi'));
  assert.ok(metin.includes('1001-1'));
  assert.ok(!metin.includes('Bordo: 1 seri (6 parça) — tükendi'));
});
