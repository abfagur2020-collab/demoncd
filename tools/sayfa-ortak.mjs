// Statik ürün, kategori ve liste sayfaları için ortak yardımcılar.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { seriParca } from '../src/toptan.js';

const BEDEN_SIRASI = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL', '6XL'];
const PROJE_KOKU = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC_DIZINI = path.join(PROJE_KOKU, 'public');
const gorselBoyutOnbellek = new Map();

export function htmlKacis(deger) {
  return String(deger ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function xmlKacis(deger) {
  return htmlKacis(deger).replace(/'/g, '&apos;');
}

export function jsonLdMetni(veri) {
  return JSON.stringify(veri, null, 2)
    .replace(/&/g, '\\u0026')
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e');
}

export function siteTabani(marka) {
  return String(marka?.siteAdresi || '').replace(/\/+$/, '');
}

export function seriEki(sayi) {
  const n = Math.abs(Math.trunc(Number(sayi) || 0));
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

export function siraliSeriGirdileri(urun) {
  const seri = urun?.seri;
  if (!seri || typeof seri !== 'object') return [];
  const anahtarlar = Object.keys(seri);
  const sirali = [
    ...BEDEN_SIRASI.filter((b) => Object.hasOwn(seri, b)),
    ...anahtarlar.filter((b) => !BEDEN_SIRASI.includes(b)),
  ];
  const sonuc = [];
  for (const beden of sirali) {
    const sayi = Math.trunc(Number(seri[beden]));
    if (Number.isFinite(sayi) && sayi > 0) {
      sonuc.push([beden, sayi]);
    }
  }
  return sonuc;
}

export function seriBilgisiYap(urun) {
  const girdiler = siraliSeriGirdileri(urun);
  const kutular = [];
  const ozetParcalar = [];
  for (const [beden, adet] of girdiler) {
    ozetParcalar.push(`${beden} ${adet}`);
    for (let i = 0; i < adet; i += 1) {
      kutular.push(beden);
    }
  }
  const toplam = seriParca(urun);
  const kisaEtiket = `${toplam}${seriEki(toplam)} seri`;
  const ariaEtiket = ozetParcalar.length > 0 ? `${kisaEtiket}: ${ozetParcalar.join(', ')}` : kisaEtiket;
  return { kutular, kisaEtiket, ariaEtiket, toplam };
}

export function webpBoyutCoz(buf) {
  if (!buf || buf.length < 30) return null;
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP') {
    return null;
  }
  const tur = buf.toString('ascii', 12, 16);
  if (tur === 'VP8 ' && buf[23] === 0x9d && buf[24] === 0x01 && buf[25] === 0x2a) {
    return {
      en: buf.readUInt16LE(26) & 0x3fff,
      boy: buf.readUInt16LE(28) & 0x3fff,
    };
  }
  if (tur === 'VP8L' && buf[20] === 0x2f) {
    const bitler = buf.readUInt32LE(21);
    return {
      en: (bitler & 0x3fff) + 1,
      boy: ((bitler >>> 14) & 0x3fff) + 1,
    };
  }
  if (tur === 'VP8X') {
    return {
      en: buf.readUIntLE(24, 3) + 1,
      boy: buf.readUIntLE(27, 3) + 1,
    };
  }
  return null;
}

export function gorselBoyutuAl(goreliYol, yedekEn = 600, yedekBoy = 800) {
  if (gorselBoyutOnbellek.has(goreliYol)) {
    return gorselBoyutOnbellek.get(goreliYol);
  }
  const tamYol = path.join(PUBLIC_DIZINI, goreliYol);
  let sonuc = { en: yedekEn, boy: yedekBoy };
  try {
    if (fs.existsSync(tamYol)) {
      const fd = fs.openSync(tamYol, 'r');
      try {
        const buf = Buffer.alloc(32);
        const okunan = fs.readSync(fd, buf, 0, 32, 0);
        const cozulmus = webpBoyutCoz(buf.subarray(0, okunan));
        if (cozulmus && cozulmus.en > 0 && cozulmus.boy > 0) {
          sonuc = cozulmus;
        }
      } finally {
        fs.closeSync(fd);
      }
    }
  } catch {
    // yedek boyutu koru
  }
  gorselBoyutOnbellek.set(goreliYol, sonuc);
  return sonuc;
}

export function adresMetniYap(marka) {
  const sokak = String(marka?.adres?.sokak || '').trim();
  const ilce = String(marka?.adres?.ilce || '').trim();
  const il = String(marka?.adres?.il || '').trim();
  const sehir = [ilce, il].filter(Boolean).join(' / ');
  return [sokak, sehir].filter(Boolean).join(', ');
}
