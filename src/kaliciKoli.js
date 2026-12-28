import { koliEkle, koliOku } from './siparis.js';
import { fisNoGecerli } from './fisNo.js';

export const OTURUM_ANAHTAR = 'ncd-koli-oturum';
export const SON_ANAHTAR = 'ncd-koli-son';
export const YARIM_ANAHTAR = 'ncd-koli-yarim';
export const OTUZ_GUN_MS = 30 * 24 * 60 * 60 * 1000;

function guvenliOku(saklama, anahtar) {
  try {
    if (!saklama || typeof saklama.getItem !== 'function') return null;
    return saklama.getItem(anahtar);
  } catch {
    return null;
  }
}

function guvenliYaz(saklama, anahtar, deger) {
  try {
    if (!saklama || typeof saklama.setItem !== 'function') return false;
    saklama.setItem(anahtar, deger);
    return true;
  } catch {
    return false;
  }
}

function guvenliSil(saklama, anahtar) {
  try {
    if (!saklama || typeof saklama.removeItem !== 'function') return false;
    saklama.removeItem(anahtar);
    return true;
  } catch {
    return false;
  }
}

function koliSuz(koli) {
  if (!Array.isArray(koli) || koli.length === 0) return [];
  try {
    return koliOku(JSON.stringify(koli));
  } catch {
    return [];
  }
}

function kayitCoz(ham) {
  if (typeof ham !== 'string' || ham.trim() === '') return null;
  let veri;
  try {
    veri = JSON.parse(ham);
  } catch {
    return null;
  }
  if (!veri || typeof veri !== 'object' || veri.v !== 1 || !Array.isArray(veri.koli)) {
    return null;
  }
  const koli = koliSuz(veri.koli);
  if (koli.length === 0) return null;

  const hamNo = typeof veri.fisNo === 'string' ? veri.fisNo.trim() : '';
  const fisNo = fisNoGecerli(hamNo) ? hamNo : '';
  const zaman = typeof veri.zaman === 'number' && Number.isFinite(veri.zaman) ? veri.zaman : 0;

  return { koli, fisNo, zaman };
}

function kayitPaketle(koli, fisNo, zaman) {
  const hamNo = typeof fisNo === 'string' ? fisNo.trim() : '';
  return JSON.stringify({
    v: 1,
    koli,
    fisNo: fisNoGecerli(hamNo) ? hamNo : '',
    zaman,
  });
}

export function kolileriBirlestir(a, b) {
  let sonuc = [];
  if (Array.isArray(a)) {
    for (const kalem of a) {
      sonuc = koliEkle(sonuc, kalem);
    }
  }
  if (Array.isArray(b)) {
    for (const kalem of b) {
      sonuc = koliEkle(sonuc, kalem);
    }
  }
  return sonuc;
}

export function koliAyni(a, b) {
  const listeA = kolileriBirlestir(a, []);
  const listeB = kolileriBirlestir(b, []);
  if (listeA.length !== listeB.length) return false;

  const harita = new Map();
  for (const kalem of listeA) {
    harita.set(`${kalem.id}::${kalem.renk}`, kalem.seri);
  }
  for (const kalem of listeB) {
    if (harita.get(`${kalem.id}::${kalem.renk}`) !== kalem.seri) {
      return false;
    }
  }
  return true;
}

export function kaliciKoliYap({ oturum = null, yerel = null, simdi = Date.now } = {}) {
  const zamanAl = typeof simdi === 'function' ? simdi : Date.now;

  function oku() {
    const kayit = kayitCoz(guvenliOku(oturum, OTURUM_ANAHTAR));
    if (!kayit) return null;
    return { koli: kayit.koli, fisNo: kayit.fisNo };
  }

  function yaz({ koli = [], fisNo = '' } = {}) {
    const temizKoli = koliSuz(koli);
    if (temizKoli.length === 0) {
      guvenliSil(oturum, OTURUM_ANAHTAR);
      guvenliSil(yerel, SON_ANAHTAR);
      return;
    }
    const paket = kayitPaketle(temizKoli, fisNo, zamanAl());
    guvenliYaz(oturum, OTURUM_ANAHTAR, paket);
    guvenliYaz(yerel, SON_ANAHTAR, paket);
  }

  function yarimOku() {
    const kayit = kayitCoz(guvenliOku(yerel, YARIM_ANAHTAR));
    if (!kayit) return null;
    if (!kayit.zaman || zamanAl() - kayit.zaman > OTUZ_GUN_MS) {
      guvenliSil(yerel, YARIM_ANAHTAR);
      return null;
    }
    return { koli: kayit.koli, fisNo: kayit.fisNo, zaman: kayit.zaman };
  }

  function yarimSil() {
    guvenliSil(yerel, YARIM_ANAHTAR);
  }

  function sonuYarimaTasi() {
    const hamSon = guvenliOku(yerel, SON_ANAHTAR);
    if (hamSon === null) return false;
    const kayit = kayitCoz(hamSon);
    guvenliSil(yerel, SON_ANAHTAR);
    if (!kayit) return false;
    if (!kayit.zaman || zamanAl() - kayit.zaman > OTUZ_GUN_MS) return false;
    return guvenliYaz(yerel, YARIM_ANAHTAR, kayitPaketle(kayit.koli, kayit.fisNo, kayit.zaman));
  }

  return { oku, yaz, yarimOku, yarimSil, sonuYarimaTasi };
}
