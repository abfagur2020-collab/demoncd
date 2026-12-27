/* Beden algılama arka plan işçisi: MediaPipe'ı arayüzden ayrı iş parçacığında çalıştırır. */
'use strict';

const taban = self.location.href.slice(0, self.location.href.lastIndexOf('/') + 1);

// MediaPipe'ın işçi yolu .tflite dosyalarını betik sanıp yüklüyor (kütüphane hatası).
// Bu yüzden sayfa yolunu, gereken en küçük document karşılığıyla çalıştırıyoruz.
const bos = () => {};
const govde = {
  appendChild(oge) {
    if (oge.betikMi) {
      try {
        importScripts(oge.src);
        oge.dinleyiciler.load?.();
      } catch (hata) {
        oge.dinleyiciler.error?.(hata);
      }
    }
    return oge;
  },
  insertBefore: (oge) => oge,
  removeChild: bos,
};
self.window = self;
self.alert = bos;
self.document = {
  title: '',
  body: govde,
  head: govde,
  addEventListener: bos,
  removeEventListener: bos,
  getElementById: () => null,
  querySelector: () => null,
  createElement(ad) {
    if (ad === 'canvas') {
      const tuval = new OffscreenCanvas(1, 1);
      tuval.style = {};
      return tuval;
    }
    const dinleyiciler = {};
    return {
      betikMi: ad === 'script',
      dinleyiciler,
      style: {},
      setAttribute(anahtar, deger) {
        this[anahtar] = deger;
      },
      addEventListener(olay, islev) {
        dinleyiciler[olay] = islev;
      },
      appendChild: govde.appendChild,
    };
  },
};
importScripts('pose.js');

let pose = null;
let fotoModu = false;
let sonuc = null;
let sira = Promise.resolve();

function ayarla() {
  pose.setOptions({
    modelComplexity: fotoModu ? 1 : 0,
    smoothLandmarks: true,
    minDetectionConfidence: 0.5,
    minTrackingConfidence: 0.5,
  });
}

async function baslat() {
  pose = new self.Pose({ locateFile: (dosya) => taban + dosya });
  ayarla();
  pose.onResults((s) => {
    sonuc = s && Array.isArray(s.poseLandmarks) && s.poseLandmarks.length > 0
      ? s.poseLandmarks.map((n) => ({ x: n.x, y: n.y, z: n.z, visibility: n.visibility }))
      : null;
  });
  await pose.initialize();
}

async function bul(bitmap, foto) {
  if (foto !== fotoModu) {
    fotoModu = foto;
    ayarla();
  }
  if (foto) pose.reset();
  sonuc = null;
  try {
    await pose.send({ image: bitmap });
  } finally {
    bitmap.close();
  }
  return sonuc;
}

self.onmessage = ({ data }) => {
  sira = sira.then(async () => {
    try {
      const deger = data.tur === 'baslat' ? await baslat() : await bul(data.bitmap, data.foto);
      self.postMessage({ no: data.no, deger });
    } catch (hata) {
      self.postMessage({ no: data.no, hata: String((hata && hata.message) || hata) });
    }
  });
};
