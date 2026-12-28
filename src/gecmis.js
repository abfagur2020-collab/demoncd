// Cihaz içi son fiş geçmişi (en çok 10 kayıt, alıcı bilgisi saklanmaz).

import { koliOku } from './siparis.js';
import { fisNoGecerli } from './fisNo.js';

const GECMIS_ANAHTAR = 'ncd-fis-gecmisi';
const AZAMI_FIS = 10;

function hamOku(yerel) {
  try {
    return yerel?.getItem?.(GECMIS_ANAHTAR) ?? null;
  } catch {
    return null;
  }
}

function hamYaz(yerel, deger) {
  try {
    yerel?.setItem?.(GECMIS_ANAHTAR, deger);
    return true;
  } catch {
    return false;
  }
}

function hamSil(yerel) {
  try {
    yerel?.removeItem?.(GECMIS_ANAHTAR);
    return true;
  } catch {
    return false;
  }
}

function koliSuz(hamKoli) {
  if (typeof hamKoli === 'string') {
    return koliOku(hamKoli);
  }
  if (!Array.isArray(hamKoli)) return [];
  try {
    return koliOku(JSON.stringify(hamKoli));
  } catch {
    return [];
  }
}

function kayitSuz(ham, varsayilanTarih = '') {
  if (!ham || typeof ham !== 'object') return null;
  const no = typeof ham.no === 'string' ? ham.no.trim() : '';
  if (!fisNoGecerli(no)) return null;

  const koli = koliSuz(ham.koli);
  if (koli.length === 0) return null;

  const tarih =
    typeof ham.tarih === 'string' && ham.tarih.trim()
      ? ham.tarih.trim()
      : varsayilanTarih;

  return { no, koli, tarih };
}

/** Verilen yerel depolama üzerinde son fiş geçmişi yöneticisi oluşturur. */
export function gecmisYap(yerel) {
  function liste() {
    const metin = hamOku(yerel);
    if (typeof metin !== 'string' || !metin.trim()) return [];
    let veri;
    try {
      veri = JSON.parse(metin);
    } catch {
      return [];
    }
    if (!Array.isArray(veri)) return [];

    const sonuc = [];
    const gorulen = new Set();
    for (const ham of veri) {
      const temiz = kayitSuz(ham);
      if (!temiz || gorulen.has(temiz.no)) continue;
      gorulen.add(temiz.no);
      sonuc.push(temiz);
      if (sonuc.length >= AZAMI_FIS) break;
    }
    return sonuc;
  }

  function ekle(girdi) {
    if (!girdi || typeof girdi !== 'object') return null;
    // Alıcı bilgisi asla alınmaz ve yazılmaz; yalnız üç alan kabul edilir.
    const { no, koli, tarih } = girdi;
    const kayit = kayitSuz({ no, koli, tarih }, new Date().toISOString());
    if (!kayit) return null;

    const mevcut = liste().filter((k) => k.no !== kayit.no);
    const guncel = [kayit, ...mevcut].slice(0, AZAMI_FIS);
    hamYaz(yerel, JSON.stringify(guncel));
    return kayit;
  }

  function sil(no) {
    if (typeof no !== 'string' || !no.trim()) return false;
    const hedef = no.trim();
    const mevcut = liste();
    const guncel = mevcut.filter((k) => k.no !== hedef);
    if (guncel.length === mevcut.length) return false;
    hamYaz(yerel, JSON.stringify(guncel));
    return true;
  }

  function temizle() {
    hamSil(yerel);
  }

  return { ekle, liste, sil, temizle };
}
