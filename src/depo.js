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
    durum.koli = Array.isArray(durum.koli)
      ? durum.koli.map((k) => ({ ...k }))
      : [];
    // Önceki ziyaretten kalan eski localStorage kolisini temizle — siteye her giriş temiz başlar
    try {
      const saklama = globalThis.localStorage;
      if (saklama && typeof saklama.removeItem === 'function') {
        saklama.removeItem(KOLI_ANAHTARI);
      }
    } catch {
      // Gizli mod veya Node ortamında sessizce sürer.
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
