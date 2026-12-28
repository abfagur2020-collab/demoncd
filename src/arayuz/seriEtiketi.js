// Askı Etiketi seri şeridi — beden kutucukları ve dört dilli tek aria-label.

import { urunBul } from '../urunler.js';
import { t } from '../i18n.js';

const BEDEN_SIRASI = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL', '6XL'];

function urunCoz(urun) {
  if (typeof urun === 'string') return urunBul(urun);
  if (!urun || typeof urun !== 'object') return null;
  return urun;
}

function seriEki(sayi) {
  const n = Math.abs(Math.trunc(Number(sayi) || 0));
  if (n === 0) return "'lı";
  const birler = n % 10;
  if (birler === 1 || birler === 2 || birler === 5 || birler === 7 || birler === 8) return "'li";
  if (birler === 3 || birler === 4) return "'lü";
  if (birler === 6) return "'lı";
  if (birler === 9) return "'lu";
  const onlar = n % 100;
  if (onlar === 10 || onlar === 30) return "'lu";
  if (onlar === 20 || onlar === 50 || onlar === 70 || onlar === 80) return "'li";
  if (onlar === 40 || onlar === 60 || onlar === 90) return "'lı";
  return "'lü";
}

function siraliSeriGirdileri(urun) {
  const cozulmus = urunCoz(urun);
  const seri = cozulmus?.seri;
  if (!seri || typeof seri !== 'object') return [];

  const anahtarlar = Object.keys(seri);
  const sirali = [
    ...BEDEN_SIRASI.filter((b) => Object.hasOwn(seri, b)),
    ...anahtarlar.filter((b) => !BEDEN_SIRASI.includes(b)),
  ];

  const sonuc = [];
  for (const beden of sirali) {
    const sayi = Number(seri[beden]);
    if (!Number.isFinite(sayi) || sayi <= 0) continue;
    const adet = Math.trunc(sayi);
    if (adet > 0) {
      sonuc.push([beden, adet]);
    }
  }
  return sonuc;
}

export function seriKutulari(urun) {
  const girdiler = siraliSeriGirdileri(urun);
  const kutular = [];
  for (const [beden, adet] of girdiler) {
    for (let i = 0; i < adet; i += 1) {
      kutular.push(beden);
    }
  }
  return kutular;
}

export function seriEtiketiBilgisi(urun) {
  const girdiler = siraliSeriGirdileri(urun);
  const kutular = [];
  const parcalar = [];
  let toplam = 0;

  for (const [beden, adet] of girdiler) {
    toplam += adet;
    parcalar.push(`${beden} ${adet}`);
    for (let i = 0; i < adet; i += 1) {
      kutular.push(beden);
    }
  }

  const ozet = t('etiket.seriOzet', { n: toplam, ek: seriEki(toplam) });
  const dagilim = parcalar.join(', ');
  const aria = dagilim ? t('etiket.seriAria', { ozet, dagilim }) : ozet;

  return { kutular, toplam, ozet, dagilim, aria };
}

export function seriEtiketiOlustur(
  urun,
  { kisa = false, kod = '', belge = typeof document !== 'undefined' ? document : null } = {}
) {
  if (!belge || typeof belge.createElement !== 'function') {
    throw new Error('seriEtiketiOlustur için geçerli bir document nesnesi gerekir.');
  }

  const { kutular, ozet, aria } = seriEtiketiBilgisi(urun);
  const kodMetni = typeof kod === 'string' ? kod.trim() : '';

  const kok = belge.createElement('div');
  kok.className = 'seri-etiketi';
  if (kisa) kok.classList.add('seri-etiketi--kisa');
  if (kodMetni) kok.classList.add('seri-etiketi--kart');
  if (kutular.length > 6) kok.classList.add('seri-etiketi--kalabalik');
  kok.setAttribute('role', 'img');
  kok.setAttribute('aria-label', aria);

  if (kodMetni) {
    const ust = belge.createElement('div');
    ust.className = 'seri-etiketi-ust';
    ust.setAttribute('aria-hidden', 'true');

    const kodEl = belge.createElement('span');
    kodEl.className = 'seri-etiketi-kod duvar-kart-kod';
    kodEl.setAttribute('aria-hidden', 'true');
    kodEl.textContent = kodMetni;
    ust.appendChild(kodEl);

    if (!kisa) {
      const ozetEl = belge.createElement('span');
      ozetEl.className = 'seri-etiketi-ozet';
      ozetEl.setAttribute('aria-hidden', 'true');
      ozetEl.textContent = ozet;
      ust.appendChild(ozetEl);
    }

    kok.appendChild(ust);
  }

  const kutularEl = belge.createElement('div');
  kutularEl.className = 'seri-etiketi-kutular';
  kutularEl.setAttribute('aria-hidden', 'true');

  for (const beden of kutular) {
    const kutu = belge.createElement('span');
    kutu.className = 'seri-etiketi-kutu';
    kutu.setAttribute('aria-hidden', 'true');
    kutu.textContent = beden;
    kutularEl.appendChild(kutu);
  }
  kok.appendChild(kutularEl);

  if (!kodMetni && !kisa) {
    const ozetEl = belge.createElement('span');
    ozetEl.className = 'seri-etiketi-ozet';
    ozetEl.setAttribute('aria-hidden', 'true');
    ozetEl.textContent = ozet;
    kok.appendChild(ozetEl);
  }

  return kok;
}
