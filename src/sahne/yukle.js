import { Float32BufferAttribute } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const MAX_CONCURRENCY = 3;
const MAX_CACHE_ENTRIES = 24;

const yukleyici = new GLTFLoader();
const onbellek = new Map();
const islenenGeometriler = new WeakSet();

let aktifYukleme = 0;
const bekleyenKuyruk = [];
let kuyrukNesli = 0;

export function tabanYolu(base) {
  if (typeof base === 'string' && base.length > 0) {
    return base.endsWith('/') ? base : `${base}/`;
  }
  const taban = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.BASE_URL) || './';
  return taban.endsWith('/') ? taban : `${taban}/`;
}

function geometriHazirla(kok) {
  kok.traverse((nesne) => {
    if (!nesne.isMesh || !nesne.geometry) return;
    const geo = nesne.geometry;
    if (!islenenGeometriler.has(geo)) {
      islenenGeometriler.add(geo);
      if (geo.hasAttribute('color')) {
        const renkOzn = geo.getAttribute('color');
        geo.setAttribute('aBilgi', renkOzn);
        geo.deleteAttribute('color');
      } else if (!geo.hasAttribute('aBilgi')) {
        const adet = geo.attributes.position ? geo.attributes.position.count : 0;
        const veri = new Float32Array(adet * 4);
        for (let i = 0; i < veri.length; i += 4) {
          veri[i] = 1;
          veri[i + 3] = 1;
        }
        geo.setAttribute('aBilgi', new Float32BufferAttribute(veri, 4));
      }
    }
    if (nesne.material) {
      if (Array.isArray(nesne.material)) {
        for (let i = 0; i < nesne.material.length; i += 1) {
          nesne.material[i].vertexColors = false;
        }
      } else {
        nesne.material.vertexColors = false;
      }
    }
  });
}

function kuyrukIlerlet() {
  while (aktifYukleme < MAX_CONCURRENCY && bekleyenKuyruk.length > 0) {
    const is = bekleyenKuyruk.shift();
    if (is.iptal && is.iptal()) {
      is.coz(null);
      continue;
    }
    aktifYukleme += 1;
    yukleyici
      .loadAsync(is.adres)
      .then((gltf) => {
        const kok = gltf.scene;
        geometriHazirla(kok);
        is.coz(kok);
      })
      .catch((hata) => {
        is.reddet(hata);
      })
      .finally(() => {
        aktifYukleme = Math.max(0, aktifYukleme - 1);
        kuyrukIlerlet();
      });
  }
}

function onbellekKirp() {
  while (onbellek.size > MAX_CACHE_ENTRIES) {
    const ilkAnahtar = onbellek.keys().next().value;
    if (ilkAnahtar === undefined) break;
    onbellek.delete(ilkAnahtar);
  }
}

export function kuyrukNesliniArtir() {
  kuyrukNesli += 1;
  return kuyrukNesli;
}

export function kuyrukDurumu() {
  return {
    aktif: aktifYukleme,
    bekleyen: bekleyenKuyruk.length,
    onbellek: onbellek.size,
    nesil: kuyrukNesli,
  };
}

export function modelYukle(ad, { nesil = null } = {}) {
  const temizAd = String(ad).endsWith('.glb') ? String(ad).slice(0, -4) : String(ad);
  let soz = onbellek.get(temizAd);
  if (soz) {
    // LRU dokunma
    onbellek.delete(temizAd);
    onbellek.set(temizAd, soz);
  } else {
    const adres = `${tabanYolu()}models/${temizAd}.glb`;
    soz = new Promise((coz, reddet) => {
      bekleyenKuyruk.push({
        adres,
        coz,
        reddet,
        iptal: nesil !== null ? () => nesil !== kuyrukNesli : null,
      });
      kuyrukIlerlet();
    }).catch((hata) => {
      onbellek.delete(temizAd);
      throw hata;
    });
    onbellek.set(temizAd, soz);
    onbellekKirp();
  }
  return soz.then((sablon) => (sablon ? sablon.clone(true) : null));
}
