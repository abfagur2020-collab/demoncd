import { koliOku } from './siparis.js';

const KOLI_ANAHTARI = 'ncd-koli';

function varsayilanIlkDurum() {
  return {
    urun: 'bluz',
    renk: 'bordo',
    ust: { id: 'bluz', renk: 'bordo' },
    alt: { id: 'palazzo', renk: 'siyah' },
    gorunum: 'manken',
    seri: 3,
    koli: [],
  };
}

export function depoYap(ilk) {
  let durum = ilk === undefined ? varsayilanIlkDurum() : { ...ilk };

  if (Object.hasOwn(durum, 'koli')) {
    const baslangicKoli = Array.isArray(durum.koli)
      ? durum.koli.map((k) => ({ ...k }))
      : [];
    durum.koli = baslangicKoli;
    try {
      const saklama = globalThis.localStorage;
      if (saklama && typeof saklama.getItem === 'function') {
        const kayitli = saklama.getItem(KOLI_ANAHTARI);
        if (kayitli !== null && kayitli !== undefined) {
          durum.koli = koliOku(kayitli);
        }
      }
    } catch {
      // Gizli mod veya Node ortamında sessizce bellekte sürer.
    }
  }

  const dinleyiciler = new Set();

  function al() {
    return durum;
  }

  function yaz(parca) {
    if (!parca || typeof parca !== 'object') return durum;
    const eski = durum;
    const yeni = { ...durum, ...parca };
    durum = yeni;

    if (Object.hasOwn(parca, 'koli')) {
      try {
        const saklama = globalThis.localStorage;
        if (saklama && typeof saklama.setItem === 'function') {
          saklama.setItem(KOLI_ANAHTARI, JSON.stringify(yeni.koli));
        }
      } catch {
        // Gizli mod, kota aşımı veya Node ortamında sessizce bellekte sürer.
      }
    }

    for (const fn of [...dinleyiciler]) {
      try {
        fn(yeni, eski);
      } catch (hata) {
        console.error(hata);
      }
    }

    return yeni;
  }

  function dinle(fn) {
    dinleyiciler.add(fn);
    return () => {
      dinleyiciler.delete(fn);
    };
  }

  return { al, yaz, dinle };
}

export const depo = depoYap();
