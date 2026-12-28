import { MARKA } from '../marka.config.js';
import { fisNoGecerli, fisNoUret } from './fisNo.js';
import { kaliciKoliYap } from './kaliciKoli.js';

function guvenliSaklama(ad) {
  try {
    return globalThis[ad] ?? null;
  } catch {
    return null;
  }
}

function kaliciCoz(kalici) {
  if (kalici === null || kalici === false) {
    return kaliciKoliYap({ oturum: null, yerel: null });
  }
  if (kalici && typeof kalici.oku === 'function' && typeof kalici.yaz === 'function') {
    return kalici;
  }
  if (kalici && typeof kalici === 'object') {
    return kaliciKoliYap(kalici);
  }
  return kaliciKoliYap({
    oturum: guvenliSaklama('sessionStorage'),
    yerel: guvenliSaklama('localStorage'),
  });
}

function yeniFisNo() {
  return fisNoUret(new Date(), Math.random, MARKA.fisOnEk);
}

function varsayilanIlkDurum() {
  return {
    urun: 'bluz',
    renk: 'bordo',
    ust: { id: 'bluz', renk: 'bordo' },
    alt: { id: 'palazzo', renk: 'siyah' },
    gorunum: 'manken',
    seri: 3,
    koli: [],
    fisNo: '',
  };
}

export function depoYap(ilk, { kalici } = {}) {
  const saklayici = kaliciCoz(kalici);
  const varsayilanMi = ilk === undefined;
  let durum = varsayilanMi ? varsayilanIlkDurum() : { ...ilk };

  if (varsayilanMi) {
    const oturumKaydi = saklayici.oku();
    if (oturumKaydi && oturumKaydi.koli.length > 0) {
      durum.koli = oturumKaydi.koli;
      durum.fisNo = fisNoGecerli(oturumKaydi.fisNo) ? oturumKaydi.fisNo : yeniFisNo();
    } else {
      saklayici.sonuYarimaTasi?.();
    }
  } else if (Object.hasOwn(durum, 'koli')) {
    durum.koli = Array.isArray(durum.koli)
      ? durum.koli.map((k) => ({ ...k }))
      : [];
    if (!Object.hasOwn(durum, 'fisNo')) {
      durum.fisNo = durum.koli.length > 0 ? yeniFisNo() : '';
    } else {
      const hamNo = typeof durum.fisNo === 'string' ? durum.fisNo.trim() : '';
      durum.fisNo = durum.koli.length > 0 && fisNoGecerli(hamNo) ? hamNo : '';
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

    const koliDegisti = Object.hasOwn(parca, 'koli');
    const fisNoVerildi = Object.hasOwn(parca, 'fisNo');

    if (koliDegisti) {
      const eskiKoli = Array.isArray(eski.koli) ? eski.koli : [];
      const yeniKoli = Array.isArray(parca.koli) ? parca.koli : [];
      yeni.koli = yeniKoli;

      if (yeniKoli.length === 0) {
        yeni.fisNo = '';
      } else if (fisNoVerildi && fisNoGecerli(typeof parca.fisNo === 'string' ? parca.fisNo.trim() : '')) {
        yeni.fisNo = parca.fisNo.trim();
      } else if (eskiKoli.length === 0 || !fisNoGecerli(eski.fisNo)) {
        yeni.fisNo = yeniFisNo();
      } else {
        yeni.fisNo = eski.fisNo;
      }
    } else if (fisNoVerildi) {
      const hamNo = typeof parca.fisNo === 'string' ? parca.fisNo.trim() : '';
      yeni.fisNo = fisNoGecerli(hamNo) ? hamNo : '';
    }

    durum = yeni;

    if ((koliDegisti || fisNoVerildi) && Object.hasOwn(durum, 'koli')) {
      saklayici.yaz({ koli: durum.koli, fisNo: durum.fisNo || '' });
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

  return {
    al,
    yaz,
    dinle,
    yarim: {
      oku: () => saklayici.yarimOku(),
      sil: () => saklayici.yarimSil(),
    },
  };
}

export const depo = depoYap();
