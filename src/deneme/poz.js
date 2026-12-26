const YUKLEME_ZAMAN_ASIMI_MS = 20_000;

let betikSozu = null;

function tabanYoluAl() {
  const ham = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || './';
  const kok = ham.endsWith('/') ? ham : `${ham}/`;
  return `${kok}poz/`;
}

function zamanAsimli(soz, sureMs, hataMesaji) {
  let zamanlayici = null;
  const asimSozu = new Promise((_, reddet) => {
    zamanlayici = setTimeout(() => {
      reddet(new Error(hataMesaji));
    }, sureMs);
  });

  return Promise.race([soz, asimSozu]).finally(() => {
    if (zamanlayici !== null) clearTimeout(zamanlayici);
  });
}

function poseBetikYukle(taban, sureMs) {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.reject(new Error('Beden algılama yalnızca tarayıcı ortamında çalışır.'));
  }

  if (typeof window.Pose === 'function') {
    return Promise.resolve(window.Pose);
  }

  if (!betikSozu) {
    betikSozu = new Promise((coz, reddet) => {
      const mevcut = document.querySelector('script[data-ncd-poz="1"]');
      if (mevcut) mevcut.remove();

      const betik = document.createElement('script');
      betik.src = `${taban}pose.js`;
      betik.async = true;
      betik.dataset.ncdPoz = '1';

      betik.addEventListener('load', () => {
        if (typeof window.Pose === 'function') {
          coz(window.Pose);
        } else {
          betik.remove();
          betikSozu = null;
          reddet(new Error('Beden algılama bileşeni başlatılamadı.'));
        }
      });

      betik.addEventListener('error', () => {
        betik.remove();
        betikSozu = null;
        reddet(new Error('Beden algılama dosyaları yüklenemedi.'));
      });

      document.head.appendChild(betik);
    });
  }

  return zamanAsimli(
    betikSozu,
    sureMs,
    'Beden algılama modeli 20 saniye içinde yüklenemedi. Lütfen tekrar deneyin.'
  ).catch((hata) => {
    if (typeof window.Pose !== 'function') {
      betikSozu = null;
    }
    throw hata;
  });
}

// Arka plan işçisi kullanılamayan tarayıcılar için aynı iş parçacığında çalışan yol.
async function anaIplikteBaslat() {
  const baslangic = Date.now();
  const taban = tabanYoluAl();

  const PoseSinifi = await poseBetikYukle(taban, YUKLEME_ZAMAN_ASIMI_MS);

  const gecen = Date.now() - baslangic;
  const kalanSure = Math.max(1000, YUKLEME_ZAMAN_ASIMI_MS - gecen);

  const pose = new PoseSinifi({
    locateFile: (dosya) => `${taban}${dosya}`,
  });

  pose.setOptions({
    modelComplexity: 0,
    smoothLandmarks: true,
    minDetectionConfidence: 0.5,
    minTrackingConfidence: 0.5,
  });

  let kapali = false;
  let mesgul = false;
  let aktifFotoModu = false;
  let sonNoktalar = null;
  let bekleyenCoz = null;
  let aktifIs = Promise.resolve(null);

  pose.onResults((sonuc) => {
    const ham = sonuc && Array.isArray(sonuc.poseLandmarks) && sonuc.poseLandmarks.length > 0
      ? sonuc.poseLandmarks
      : null;
    sonNoktalar = ham;
    if (bekleyenCoz) {
      const coz = bekleyenCoz;
      bekleyenCoz = null;
      coz(kapali ? null : ham);
    }
  });

  try {
    if (typeof pose.initialize === 'function') {
      await zamanAsimli(
        pose.initialize(),
        kalanSure,
        'Beden algılama modeli 20 saniye içinde yüklenemedi. Lütfen tekrar deneyin.'
      );
    }
  } catch (hata) {
    kapali = true;
    try {
      await pose.close();
    } catch {
      // Kapatma hatası yutulur
    }
    throw hata instanceof Error
      ? hata
      : new Error('Beden algılama modeli başlatılamadı.');
  }

  async function tekKareIsle(kaynak, fotoMu) {
    if (kapali) return null;

    if (fotoMu !== aktifFotoModu) {
      aktifFotoModu = fotoMu;
      pose.setOptions({
        modelComplexity: fotoMu ? 1 : 0,
        smoothLandmarks: true,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });
    }

    if (fotoMu && typeof pose.reset === 'function') {
      pose.reset();
    }

    const sonucSozu = new Promise((coz) => {
      bekleyenCoz = coz;
    });

    const gonderim = Promise.resolve(pose.send({ image: kaynak })).then(
      () => sonucSozu,
      (hata) => {
        bekleyenCoz = null;
        throw hata;
      }
    );

    return zamanAsimli(
      gonderim,
      YUKLEME_ZAMAN_ASIMI_MS,
      'Beden algılama modeli 20 saniye içinde yanıt vermedi.'
    );
  }

  async function bul(kaynak, { foto = false } = {}) {
    if (kapali || !kaynak) return null;
    const fotoMu = Boolean(foto);

    // Kamera akışında meşgulken üst üste istek gönderme, hemen atla.
    if (mesgul && !fotoMu) {
      return sonNoktalar;
    }

    // Tekil fotoğraf isteği geldiğinde varsa bitmekte olan kareyi bekle.
    while (mesgul && fotoMu && !kapali) {
      try {
        await aktifIs;
      } catch {
        // Önceki kare hatası yeni fotoğrafı engellemesin
      }
    }
    if (kapali || mesgul) return null;

    mesgul = true;
    const is = tekKareIsle(kaynak, fotoMu).finally(() => {
      mesgul = false;
      if (bekleyenCoz) {
        const coz = bekleyenCoz;
        bekleyenCoz = null;
        coz(null);
      }
    });

    aktifIs = is;
    return is;
  }

  function kapat() {
    if (kapali) return;
    kapali = true;
    if (bekleyenCoz) {
      const coz = bekleyenCoz;
      bekleyenCoz = null;
      coz(null);
    }
    aktifIs.catch(() => {}).finally(() => {
      try {
        pose.close();
      } catch {
        // WASM kapanış hatası yutulur
      }
    });
  }

  return { bul, kapat };
}

const KAMERA_KARE_ENI = 480;

async function iscideBaslat() {
  const isci = new Worker(`${tabanYoluAl()}poz-isci.js`);
  const bekleyenler = new Map();
  let no = 0;
  let kapali = false;
  let mesgul = false;
  let sonNoktalar = null;
  let aktifIs = Promise.resolve(null);

  const hepsiniReddet = (hata) => {
    for (const { reddet } of bekleyenler.values()) reddet(hata);
    bekleyenler.clear();
  };
  isci.onmessage = ({ data }) => {
    const bekleyen = bekleyenler.get(data.no);
    if (!bekleyen) return;
    bekleyenler.delete(data.no);
    if (data.hata) bekleyen.reddet(new Error(data.hata));
    else bekleyen.coz(data.deger ?? null);
  };
  isci.onerror = (olay) => {
    olay.preventDefault();
    hepsiniReddet(new Error('Beden algılama işçisi çalışmadı.'));
  };

  const iste = (ileti, aktarilan = []) => {
    const soz = new Promise((coz, reddet) => {
      no += 1;
      bekleyenler.set(no, { coz, reddet });
      isci.postMessage({ ...ileti, no }, aktarilan);
    });
    return zamanAsimli(
      soz,
      YUKLEME_ZAMAN_ASIMI_MS,
      'Beden algılama modeli 20 saniye içinde yanıt vermedi.'
    );
  };

  function kapat() {
    if (kapali) return;
    kapali = true;
    isci.terminate();
    for (const { coz } of bekleyenler.values()) coz(null);
    bekleyenler.clear();
  }

  try {
    await iste({ tur: 'baslat' });
  } catch (hata) {
    kapat();
    throw hata;
  }

  async function bul(kaynak, { foto = false } = {}) {
    if (kapali || !kaynak) return null;
    const fotoMu = Boolean(foto);
    if (mesgul && !fotoMu) return sonNoktalar;

    while (mesgul && fotoMu && !kapali) {
      try {
        await aktifIs;
      } catch {
        // Önceki kare hatası yeni fotoğrafı engellemesin
      }
    }
    if (kapali || mesgul) return null;

    mesgul = true;
    const is = (async () => {
      try {
        const en = kaynak.videoWidth || kaynak.width;
        const kucult = !fotoMu && en > KAMERA_KARE_ENI;
        const bitmap = await createImageBitmap(
          kaynak,
          kucult ? { resizeWidth: KAMERA_KARE_ENI, resizeQuality: 'low' } : {}
        );
        if (kapali) {
          bitmap.close();
          return null;
        }
        sonNoktalar = await iste({ tur: 'bul', bitmap, foto: fotoMu }, [bitmap]);
        return sonNoktalar;
      } finally {
        mesgul = false;
      }
    })();

    aktifIs = is;
    return is;
  }

  return { bul, kapat };
}

/**
 * Yerel MediaPipe Pose oturumunu başlatır.
 * @returns {Promise<{ bul: (kaynak: HTMLVideoElement|HTMLImageElement|HTMLCanvasElement, secenek?: {foto?: boolean}) => Promise<Array|null>, kapat: () => void }>}
 */
export async function pozBaslat() {
  if (typeof Worker === 'function' && typeof OffscreenCanvas === 'function') {
    try {
      return await iscideBaslat();
    } catch {
      // İşçi desteklenmiyorsa aynı iş parçacığındaki yol denenir
    }
  }
  return anaIplikteBaslat();
}
