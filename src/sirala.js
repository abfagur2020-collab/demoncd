// Katalog sıralaması. Girdiyi değiştirmez, her zaman yeni dizi döndürür.
import { sonGelenler } from './kaynak.js';

const SIRALAR = {
  yeni(liste) {
    const satista = sonGelenler(liste, liste.length);
    return [...satista, ...liste.filter((urun) => !satista.includes(urun))];
  },
  kod: (liste) =>
    [...liste].sort((a, b) => a.kod.localeCompare(b.kod, 'tr', { numeric: true })),
  renk: (liste) => [...liste].sort((a, b) => b.renkler.length - a.renkler.length),
};

/** `sira`: 'yeni' | 'kod' | 'renk'; başka değerde gelen sıra korunur. */
export function urunleriSirala(liste, sira) {
  return Object.hasOwn(SIRALAR, sira) ? SIRALAR[sira](liste) : [...liste];
}
