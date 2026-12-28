import test from 'node:test';
import assert from 'node:assert/strict';
import { kaynakCoz, kaynakKod, kaynakTut, gecerliKaynak, sonGelenler } from '../src/kaynak.js';

function bellekDepoYap(baslangic = {}) {
  const veri = new Map(Object.entries(baslangic));
  return {
    getItem: (k) => (veri.has(k) ? veri.get(k) : null),
    setItem: (k, v) => veri.set(k, String(v)),
    removeItem: (k) => veri.delete(k),
  };
}

test('kaynakCoz ? ve # içi sorgulardan k ve utm_source parametrelerini çözer', () => {
  assert.equal(kaynakCoz('https://ornek.com/?k=ig'), 'Instagram');
  assert.equal(kaynakCoz('https://ornek.com/?k=INSTAGRAM'), 'Instagram');
  assert.equal(kaynakCoz('https://ornek.com/?utm_source=tg'), 'Telegram');
  assert.equal(kaynakCoz('https://ornek.com/?utm_source=Telegram'), 'Telegram');
  assert.equal(kaynakCoz('https://ornek.com/?k=wa'), 'WhatsApp');
  assert.equal(kaynakCoz('https://ornek.com/?utm_source=WhatsApp'), 'WhatsApp');

  assert.equal(kaynakCoz('https://ornek.com/#katalog?urun=330&k=tg'), 'Telegram');
  assert.equal(kaynakCoz('#siparis?utm_source=IG'), 'Instagram');
  assert.equal(kaynakCoz('?k=bilinmeyen#katalog?k=wa'), 'WhatsApp');

  assert.equal(kaynakCoz('https://ornek.com/?k=facebook'), '');
  assert.equal(kaynakCoz('https://ornek.com/'), '');
  assert.equal(kaynakCoz(''), '');
  assert.equal(kaynakCoz(null), '');
});

test('kaynakKod ters eşlemeyi yapar ve bilinmeyende boş döner', () => {
  assert.equal(kaynakKod('Instagram'), 'ig');
  assert.equal(kaynakKod('Telegram'), 'tg');
  assert.equal(kaynakKod('WhatsApp'), 'wa');
  assert.equal(kaynakKod('instagram'), 'ig');
  assert.equal(kaynakKod('Bilinmeyen'), '');
  assert.equal(kaynakKod(null), '');
});

test('kaynakTut yeni kaynağı yazar, yoksa depodan okur ve depolama hatalarına dayanıklıdır', () => {
  const depo = bellekDepoYap();
  assert.equal(kaynakTut(depo, 'https://ornek.com/'), '');
  assert.equal(kaynakTut(depo, 'https://ornek.com/?k=ig'), 'Instagram');
  assert.equal(kaynakTut(depo, 'https://ornek.com/#katalog'), 'Instagram');
  assert.equal(kaynakTut(depo, 'https://ornek.com/#katalog?k=tg'), 'Telegram');
  assert.equal(kaynakTut(depo, ''), 'Telegram');

  // Geçersiz depolama değeri yok sayılır.
  const bozukDepo = bellekDepoYap({ 'ncd-kaynak': 'Bilinmeyen' });
  assert.equal(kaynakTut(bozukDepo, ''), '');

  // Hata fırlatan depolama patlamaz.
  const hataDepo = {
    getItem() {
      throw new Error('kapali');
    },
    setItem() {
      throw new Error('dolu');
    },
  };
  assert.equal(kaynakTut(hataDepo, '?k=wa'), 'WhatsApp');
  assert.equal(kaynakTut(hataDepo, ''), '');
  assert.equal(kaynakTut(null, '?k=tg'), 'Telegram');
});

test('sonGelenler eklenme tarihini önce alır, sonra foto numarasına göre azalan sıralar ve tükendileri atlar', () => {
  const katalog = [
    { kod: '100', foto: '4100', durum: '' },
    { kod: '200', foto: '4250', durum: 'tukendi' },
    { kod: '300', foto: '4230', durum: '' },
    { kod: '400', foto: '4200', durum: '', eklenme: '2026-12-20' },
    { kod: '500', foto: '500', durum: '', eklenme: '2026-12-25' },
    { kod: '600', foto: '600', durum: 'tukendi', eklenme: '2026-12-28' },
  ];
  const yedek = katalog.map((x) => x.kod);

  const sonuc = sonGelenler(katalog, 3);
  assert.deepEqual(
    sonuc.map((u) => u.kod),
    ['500', '400', '300']
  );
  // Girdi dizisi değişmez.
  assert.deepEqual(
    katalog.map((x) => x.kod),
    yedek
  );
  assert.deepEqual(sonGelenler(katalog, 0), []);
  assert.deepEqual(sonGelenler(null, 5), []);
});

test('gecerliKaynak tarayıcı dışında boş döner, tarayıcı ortamında sessionStorage ve location.href kullanır', () => {
  assert.equal(gecerliKaynak(), '');

  const oncekiLocation = Object.getOwnPropertyDescriptor(globalThis, 'location');
  const oncekiSession = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
  try {
    const oturum = bellekDepoYap();
    Object.defineProperty(globalThis, 'sessionStorage', {
      value: oturum,
      configurable: true,
      writable: true,
    });
    Object.defineProperty(globalThis, 'location', {
      value: { href: 'https://ncd-collection.vercel.app/#katalog?urun=330&k=ig' },
      configurable: true,
      writable: true,
    });

    assert.equal(gecerliKaynak(), 'Instagram');
    assert.equal(oturum.getItem('ncd-kaynak'), 'Instagram');

    // Sonraki gezinmede kaynak parametresi olmasa da oturumdan okunur.
    globalThis.location = { href: 'https://ncd-collection.vercel.app/#siparis' };
    assert.equal(gecerliKaynak(), 'Instagram');

    // Yeni kaynak gelince güncellenir.
    globalThis.location = { href: 'https://ncd-collection.vercel.app/?utm_source=tg' };
    assert.equal(gecerliKaynak(), 'Telegram');

    // sessionStorage erişimi hata fırlatsa bile çökmez.
    Object.defineProperty(globalThis, 'sessionStorage', {
      get() {
        throw new Error('SecurityError');
      },
      configurable: true,
    });
    globalThis.location = { href: 'https://ncd-collection.vercel.app/?k=wa' };
    assert.equal(gecerliKaynak(), 'WhatsApp');
  } finally {
    if (oncekiLocation) Object.defineProperty(globalThis, 'location', oncekiLocation);
    else delete globalThis.location;
    if (oncekiSession) Object.defineProperty(globalThis, 'sessionStorage', oncekiSession);
    else delete globalThis.sessionStorage;
  }
});
