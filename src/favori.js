// Beğenilen model kodları. Yalnız bu cihazda durur; depolama kapalıysa sayfa açık kaldıkça çalışır.

const ANAHTAR = 'ncd-begeniler';

function kayitliKodlar(yerel) {
  try {
    const veri = JSON.parse(yerel?.getItem(ANAHTAR) ?? '[]');
    return Array.isArray(veri) ? veri : [];
  } catch {
    return [];
  }
}

/** Katalogdan kalkmış kodlar sayılmaz. */
export function favoriYap(yerel, gecerliKodlar) {
  const gecerli = new Set(gecerliKodlar);
  const secili = new Set(kayitliKodlar(yerel).filter((kod) => gecerli.has(kod)));

  return {
    liste: () => [...secili],
    varMi: (kod) => secili.has(kod),
    sayi: () => secili.size,
    /** Beğeniyi tersine çevirir, yeni durumu döndürür. */
    degistir(kod) {
      if (!gecerli.has(kod)) return false;
      if (!secili.delete(kod)) secili.add(kod);
      try {
        yerel?.setItem(ANAHTAR, JSON.stringify([...secili]));
      } catch {
        // Depolama dolu ya da kapalı; seçim bellekte kalır
      }
      return secili.has(kod);
    },
  };
}
