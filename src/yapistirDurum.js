// Yapıştır kutusu önizleme durumu için DOM'suz saf yardımcılar.

import { KATALOG, urunBul, renkBul } from './urunler.js';
import { metniCoz } from './yapistir.js';

export const AZAMI_METIN_UZUNLUGU = 20000;
export const AZAMI_SERI = 99;

export function seriKirp(deger) {
  const sayi = Number(deger);
  if (Number.isNaN(sayi)) return 1;
  if (sayi === Infinity) return AZAMI_SERI;
  if (sayi === -Infinity) return 1;
  const tam = Math.trunc(sayi);
  if (tam < 1) return 1;
  if (tam > AZAMI_SERI) return AZAMI_SERI;
  return tam;
}

export function koddanUrunBul(kod) {
  if (typeof kod !== 'string' || !kod.trim()) return null;
  const temiz = kod.trim();
  const dogrudan = urunBul(temiz);
  if (dogrudan) return dogrudan;
  const kucuk = temiz.toLocaleLowerCase('tr-TR');
  return KATALOG.find((u) => u.kod.toLocaleLowerCase('tr-TR') === kucuk) ?? null;
}

function sorunHazirla(ham) {
  if (!ham || typeof ham !== 'object') return null;
  const tur = typeof ham.tur === 'string' ? ham.tur : '';
  const kod = typeof ham.kod === 'string' ? ham.kod : '';
  const satir = typeof ham.satir === 'string' ? ham.satir : '';
  const oneriler = Array.isArray(ham.oneriler) ? [...ham.oneriler] : [];

  if (tur === 'kod-yok') {
    const adayKod = oneriler.length === 1 && typeof oneriler[0] === 'string' ? oneriler[0] : '';
    const oneriUrun = adayKod ? koddanUrunBul(adayKod) : null;
    return {
      tur,
      kod,
      satir,
      oneriler,
      oneriKod: oneriUrun ? oneriUrun.kod : '',
      hedefUrunId: oneriUrun ? oneriUrun.id : '',
      renkOnerileri: oneriUrun ? [...oneriUrun.renkler] : [],
    };
  }

  const urun = koddanUrunBul(kod);
  const renkOnerileri = urun
    ? oneriler.filter((r) => typeof r === 'string' && urun.renkler.includes(r) && Boolean(renkBul(r)))
    : [];

  return {
    tur,
    kod: urun ? urun.kod : kod,
    satir,
    oneriler,
    oneriKod: '',
    hedefUrunId: urun ? urun.id : '',
    renkOnerileri,
  };
}

/** Verilen metni çözer ve önizleme durumunu oluşturur. */
export function onizlemeKur(metin) {
  const hamMetin = typeof metin === 'string' ? metin : '';
  const kirpildi = hamMetin.length > AZAMI_METIN_UZUNLUGU;
  const okunanMetin = kirpildi ? hamMetin.slice(0, AZAMI_METIN_UZUNLUGU) : hamMetin;
  const cozulmus = metniCoz(okunanMetin);

  const kalemler = [];
  for (const k of cozulmus.kalemler) {
    const urun = urunBul(k.id);
    if (!urun || !renkBul(k.renk) || !urun.renkler.includes(k.renk)) continue;
    kalemler.push({
      id: urun.id,
      renk: k.renk,
      seri: seriKirp(k.seri),
      uyari: k.uyari === 'adet-yok' ? 'adet-yok' : '',
    });
  }

  const sorunlar = [];
  for (const s of cozulmus.sorunlar) {
    const hazir = sorunHazirla(s);
    if (hazir) sorunlar.push(hazir);
  }

  return {
    metin: hamMetin,
    kirpildi,
    sinir: AZAMI_METIN_UZUNLUGU,
    cozuldu: hamMetin.trim().length > 0,
    bos: kalemler.length === 0 && sorunlar.length === 0,
    kalemler,
    sorunlar,
  };
}

/** Önizlemedeki bir kalemin seri adedini 1-99 aralığında günceller. */
export function kalemSeriDegistir(durum, id, renk, yeniSeri) {
  if (!durum || !Array.isArray(durum.kalemler)) return durum;
  const seri = seriKirp(yeniSeri);
  const kalemler = durum.kalemler.map((k) =>
    k.id === id && k.renk === renk ? { ...k, seri, uyari: '' } : { ...k }
  );
  return {
    ...durum,
    kalemler,
    bos: kalemler.length === 0 && durum.sorunlar.length === 0,
  };
}

/** Önizlemedeki bir kalemi listeden çıkarır. */
export function kalemCikar(durum, id, renk) {
  if (!durum || !Array.isArray(durum.kalemler)) return durum;
  const kalemler = durum.kalemler
    .filter((k) => !(k.id === id && k.renk === renk))
    .map((k) => ({ ...k }));
  return {
    ...durum,
    kalemler,
    bos: kalemler.length === 0 && durum.sorunlar.length === 0,
  };
}

/** Sorunlu satırdaki önerilen renge tıklanınca 1 seri olarak kalemlere katar. */
export function oneriUygula(durum, sorunIndeks, renkId) {
  if (!durum || !Array.isArray(durum.sorunlar) || !Array.isArray(durum.kalemler)) {
    return durum;
  }
  const idx = Number(sorunIndeks);
  if (!Number.isInteger(idx) || idx < 0 || idx >= durum.sorunlar.length) {
    return durum;
  }
  const sorun = durum.sorunlar[idx];
  const urun = urunBul(sorun.hedefUrunId);
  if (!urun || typeof renkId !== 'string' || !sorun.renkOnerileri.includes(renkId)) {
    return durum;
  }

  const kalemler = durum.kalemler.map((k) => ({ ...k }));
  const mevcutIndeks = kalemler.findIndex((k) => k.id === urun.id && k.renk === renkId);
  if (mevcutIndeks >= 0) {
    kalemler[mevcutIndeks] = {
      ...kalemler[mevcutIndeks],
      seri: seriKirp(kalemler[mevcutIndeks].seri + 1),
    };
  } else {
    kalemler.push({
      id: urun.id,
      renk: renkId,
      seri: 1,
      uyari: '',
    });
  }

  const sorunlar = durum.sorunlar
    .filter((_, i) => i !== idx)
    .map((s) => ({ ...s, oneriler: [...s.oneriler], renkOnerileri: [...s.renkOnerileri] }));

  return {
    ...durum,
    kalemler,
    sorunlar,
    bos: kalemler.length === 0 && sorunlar.length === 0,
  };
}

/** onEkle geri çağrısına verilecek temiz kalem listesini döndürür. */
export function eklenebilirKalemler(durum) {
  if (!durum || !Array.isArray(durum.kalemler)) return [];
  return durum.kalemler.map(({ id, renk, seri, uyari }) => ({
    id,
    renk,
    seri: seriKirp(seri),
    uyari: uyari === 'adet-yok' ? 'adet-yok' : '',
  }));
}
