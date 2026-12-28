// Ürün paketi doğrulama, uygulama ve gönderi metni üretimi (tarayıcı ve Node ortak, DOM yok).

import { KATEGORILER, RENKLER, renkBul } from './urunler.js';
import { seriYazi } from './toptan.js';

export const PAKET_SURUM = 1;

export const BEDENLER = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL', '6XL'];

const KOD_DESEN = /^[0-9A-Z]{1,8}(-[0-9A-Z]{1,4})?$/i;
const TARIH_DESEN = /^\d{4}-\d{2}-\d{2}$/;
const DATA_URL_DESEN = /^data:image\/(webp|jpeg|png);base64,([A-Za-z0-9+/=]+)$/;

const AZAMI_URUN = 40;
const AZAMI_GORSEL_BAYT = Math.floor(1.5 * 1024 * 1024); // 1.5 MB
const KATEGORI_SET = new Set(KATEGORILER.map((k) => k.id));
const BEDEN_SET = new Set(BEDENLER);

function duzNesneMi(deger) {
  return Boolean(deger) && typeof deger === 'object' && !Array.isArray(deger);
}

function base64Coz(b64) {
  if (typeof globalThis.Buffer === 'function') {
    return new Uint8Array(globalThis.Buffer.from(b64, 'base64'));
  }
  if (typeof atob === 'function') {
    const ikili = atob(b64);
    const baytlar = new Uint8Array(ikili.length);
    for (let i = 0; i < ikili.length; i += 1) {
      baytlar[i] = ikili.charCodeAt(i);
    }
    return baytlar;
  }
  return null;
}

function imzaUygunMu(tur, baytlar) {
  if (!baytlar || baytlar.length === 0) return false;
  if (tur === 'webp') {
    return (
      baytlar.length >= 12 &&
      baytlar[0] === 0x52 && // R
      baytlar[1] === 0x49 && // I
      baytlar[2] === 0x46 && // F
      baytlar[3] === 0x46 && // F
      baytlar[8] === 0x57 && // W
      baytlar[9] === 0x45 && // E
      baytlar[10] === 0x42 && // B
      baytlar[11] === 0x50 // P
    );
  }
  if (tur === 'jpeg') {
    return (
      baytlar.length >= 3 &&
      baytlar[0] === 0xff &&
      baytlar[1] === 0xd8 &&
      baytlar[2] === 0xff
    );
  }
  if (tur === 'png') {
    return (
      baytlar.length >= 8 &&
      baytlar[0] === 0x89 &&
      baytlar[1] === 0x50 &&
      baytlar[2] === 0x4e &&
      baytlar[3] === 0x47 &&
      baytlar[4] === 0x0d &&
      baytlar[5] === 0x0a &&
      baytlar[6] === 0x1a &&
      baytlar[7] === 0x0a
    );
  }
  return false;
}

/** Data URL'yi çözümler, tür, boyut ve dosya imzasını denetler. */
export function gorselDataUrlCoz(url, izinliTurler = ['webp', 'jpeg', 'png']) {
  if (typeof url !== 'string' || !url) {
    return { gecerli: false, hata: 'geçerli bir data URL olmalı' };
  }
  const eslesme = DATA_URL_DESEN.exec(url);
  if (!eslesme) {
    return { gecerli: false, hata: 'yalnız webp/jpeg/png base64 data URL kabul edilir' };
  }
  const tur = eslesme[1];
  if (!izinliTurler.includes(tur)) {
    return { gecerli: false, hata: `görsel türü ${izinliTurler.join('/')} olmalı` };
  }
  const b64 = eslesme[2];
  let baytlar;
  try {
    baytlar = base64Coz(b64);
  } catch {
    return { gecerli: false, hata: 'base64 verisi çözülemedi' };
  }
  if (!baytlar || baytlar.length === 0) {
    return { gecerli: false, hata: 'görsel verisi boş olamaz' };
  }
  if (baytlar.length > AZAMI_GORSEL_BAYT) {
    return { gecerli: false, hata: 'görsel boyutu en çok 1.5 MB olabilir' };
  }
  if (!imzaUygunMu(tur, baytlar)) {
    return { gecerli: false, hata: `dosya imzası ${tur} biçimiyle uyuşmuyor` };
  }
  return { gecerli: true, tur, baytlar };
}

/** Ürün paketini şema, iş kuralları ve görsel imzaları açısından doğrular. */
export function urunPaketiDogrula(paket, mevcutKodlar = []) {
  const hatalar = [];

  if (!duzNesneMi(paket)) {
    return { tamam: false, hatalar: ['paket: nesne olmalı'] };
  }

  if (paket.surum !== PAKET_SURUM) {
    hatalar.push(`surum: ${PAKET_SURUM} olmalı`);
  }

  const mevcutSet = new Set(
    Array.isArray(mevcutKodlar)
      ? mevcutKodlar.filter((k) => typeof k === 'string').map((k) => k.trim().toLowerCase())
      : []
  );
  const paketKodSet = new Set();

  if (paket.urunler !== undefined && !Array.isArray(paket.urunler)) {
    hatalar.push('urunler: dizi olmalı');
  }

  const urunler = Array.isArray(paket.urunler) ? paket.urunler : [];
  if (urunler.length > AZAMI_URUN) {
    hatalar.push(`urunler: en çok ${AZAMI_URUN} ürün içerebilir`);
  }

  for (let i = 0; i < urunler.length; i += 1) {
    const u = urunler[i];
    const on = `urunler[${i}]`;
    if (!duzNesneMi(u)) {
      hatalar.push(`${on}: nesne olmalı`);
      continue;
    }

    const kod = typeof u.kod === 'string' ? u.kod.trim() : '';
    if (!kod || !KOD_DESEN.test(kod)) {
      hatalar.push(`${on}.kod: geçersiz ürün kodu`);
    } else {
      const kucukKod = kod.toLowerCase();
      if (mevcutSet.has(kucukKod)) {
        hatalar.push(`${on}.kod: '${kod}' katalogda zaten var`);
      } else if (paketKodSet.has(kucukKod)) {
        hatalar.push(`${on}.kod: '${kod}' paket içinde tekrar ediyor`);
      } else {
        paketKodSet.add(kucukKod);
      }
    }

    const ad = typeof u.ad === 'string' ? u.ad.trim() : '';
    if (ad.length < 3 || ad.length > 80) {
      hatalar.push(`${on}.ad: 3 ile 80 karakter arasında olmalı`);
    }

    if (typeof u.kategori !== 'string' || !KATEGORI_SET.has(u.kategori)) {
      hatalar.push(`${on}.kategori: bilinen bir kategori olmalı`);
    }

    const gecerliRenkler = new Set();
    if (!Array.isArray(u.renkler) || u.renkler.length === 0) {
      hatalar.push(`${on}.renkler: en az 1 renk içermeli`);
    } else {
      for (const r of u.renkler) {
        if (typeof r !== 'string' || !Object.hasOwn(RENKLER, r)) {
          hatalar.push(`${on}.renkler: bilinmeyen renk '${String(r)}'`);
        } else if (gecerliRenkler.has(r)) {
          hatalar.push(`${on}.renkler: tekrarlayan renk '${r}'`);
        } else {
          gecerliRenkler.add(r);
        }
      }
    }

    if (!duzNesneMi(u.seri) || Object.keys(u.seri).length === 0) {
      hatalar.push(`${on}.seri: en az 1 beden içermeli`);
    } else {
      for (const [beden, adet] of Object.entries(u.seri)) {
        if (!BEDEN_SET.has(beden)) {
          hatalar.push(`${on}.seri.${beden}: geçersiz beden`);
        }
        if (!Number.isInteger(adet) || adet < 1 || adet > 9) {
          hatalar.push(`${on}.seri.${beden}: adet 1-9 arası tam sayı olmalı`);
        }
      }
    }

    if (u.kanal !== undefined && u.kanal !== '') {
      if (typeof u.kanal !== 'string' || !u.kanal.startsWith('https://t.me/') || u.kanal.length <= 13) {
        hatalar.push(`${on}.kanal: yalnız https://t.me/ ile başlayan adres kabul edilir`);
      }
    }

    if (u.eklenme !== undefined && u.eklenme !== '') {
      if (typeof u.eklenme !== 'string' || !TARIH_DESEN.test(u.eklenme.trim())) {
        hatalar.push(`${on}.eklenme: YYYY-AA-GG biçiminde olmalı`);
      }
    }

    if (!duzNesneMi(u.gorseller)) {
      hatalar.push(`${on}.gorseller: zorunlu nesne`);
    } else {
      const anaSonuc = gorselDataUrlCoz(u.gorseller.ana, ['webp', 'jpeg', 'png']);
      if (!anaSonuc.gecerli) {
        hatalar.push(`${on}.gorseller.ana: ${anaSonuc.hata}`);
      }

      const kucukSonuc = gorselDataUrlCoz(u.gorseller.kucuk, ['webp']);
      if (!kucukSonuc.gecerli) {
        hatalar.push(`${on}.gorseller.kucuk: ${kucukSonuc.hata}`);
      }

      const ogSonuc = gorselDataUrlCoz(u.gorseller.og, ['jpeg']);
      if (!ogSonuc.gecerli) {
        hatalar.push(`${on}.gorseller.og: ${ogSonuc.hata}`);
      }

      if (u.gorseller.renkler !== undefined) {
        if (!duzNesneMi(u.gorseller.renkler)) {
          hatalar.push(`${on}.gorseller.renkler: nesne olmalı`);
        } else {
          for (const [renkId, dataUrl] of Object.entries(u.gorseller.renkler)) {
            if (!gecerliRenkler.has(renkId)) {
              hatalar.push(`${on}.gorseller.renkler.${renkId}: renk ürünün renklerinde yok`);
              continue;
            }
            const rSonuc = gorselDataUrlCoz(dataUrl, ['webp', 'jpeg', 'png']);
            if (!rSonuc.gecerli) {
              hatalar.push(`${on}.gorseller.renkler.${renkId}: ${rSonuc.hata}`);
            }
          }
        }
      }
    }
  }

  if (paket.durum !== undefined) {
    if (!duzNesneMi(paket.durum)) {
      hatalar.push('durum: nesne olmalı');
    } else {
      for (const [kod, deger] of Object.entries(paket.durum)) {
        const kucukKod = kod.trim().toLowerCase();
        if (!mevcutSet.has(kucukKod) && !paketKodSet.has(kucukKod)) {
          hatalar.push(`durum.${kod}: bilinmeyen ürün kodu`);
        }
        if (deger !== 'tukendi' && deger !== '') {
          hatalar.push(`durum.${kod}: yalnız 'tukendi' veya '' olabilir`);
        }
      }
    }
  }

  for (let i = 0; i < urunler.length; i += 1) {
    const kombin = urunler[i]?.kombin;
    if (kombin === undefined) continue;
    if (!Array.isArray(kombin) || kombin.length > 4) {
      hatalar.push(`urunler[${i}].kombin: en çok 4 ürün kodu içeren dizi olmalı`);
      continue;
    }
    for (const k of kombin) {
      const kod = typeof k === 'string' ? k.trim().toLowerCase() : '';
      if (!kod || (!mevcutSet.has(kod) && !paketKodSet.has(kod))) {
        hatalar.push(`urunler[${i}].kombin: '${String(k)}' katalogda yok`);
      }
    }
  }

  return { tamam: hatalar.length === 0, hatalar };
}

function bugunIso() {
  return new Date().toISOString().slice(0, 10);
}

/** Paketi mevcut ekUrunler ve durum üzerine girdileri değiştirmeden uygular. */
export function paketiUygula(paket, { ekUrunler = [], durum = {} } = {}) {
  const mevcutEk = Array.isArray(ekUrunler)
    ? ekUrunler.map((u) => ({
        ...u,
        renkler: Array.isArray(u.renkler) ? [...u.renkler] : [],
        seri: duzNesneMi(u.seri) ? { ...u.seri } : {},
      }))
    : [];
  const yeniDurum = duzNesneMi(durum) ? { ...durum } : {};

  const varOlanKodlar = new Set(
    mevcutEk.filter((u) => typeof u?.kod === 'string').map((u) => u.kod.toLowerCase())
  );

  const eklenecekler = [];
  if (paket && Array.isArray(paket.urunler)) {
    for (const u of paket.urunler) {
      if (!duzNesneMi(u) || typeof u.kod !== 'string') continue;
      const kod = u.kod.trim();
      if (!kod || varOlanKodlar.has(kod.toLowerCase())) continue;
      varOlanKodlar.add(kod.toLowerCase());

      const kayit = {
        kod,
        ad: typeof u.ad === 'string' ? u.ad.trim() : '',
        kategori: u.kategori,
        renkler: Array.isArray(u.renkler) ? [...u.renkler] : [],
        seri: duzNesneMi(u.seri) ? { ...u.seri } : {},
        foto: typeof u.foto === 'string' && u.foto.trim() ? u.foto.trim() : kod,
        eklenme:
          typeof u.eklenme === 'string' && TARIH_DESEN.test(u.eklenme.trim())
            ? u.eklenme.trim()
            : bugunIso(),
      };
      if (typeof u.aciklama === 'string' && u.aciklama.trim()) {
        kayit.aciklama = u.aciklama.trim();
      }
      if (Array.isArray(u.kombin) && u.kombin.length > 0) {
        kayit.kombin = u.kombin.map((k) => String(k).trim());
      }
      if (duzNesneMi(u.detay)) {
        kayit.detay = { ...u.detay };
      }
      if (typeof u.kanal === 'string' && u.kanal.trim()) {
        kayit.kanal = u.kanal.trim();
      }
      eklenecekler.push(kayit);
    }
  }

  if (paket && duzNesneMi(paket.durum)) {
    for (const [kod, deger] of Object.entries(paket.durum)) {
      if (deger === 'tukendi') {
        yeniDurum[kod] = 'tukendi';
      } else if (deger === '') {
        delete yeniDurum[kod];
      }
    }
  }

  return {
    ekUrunler: [...eklenecekler, ...mevcutEk],
    durum: yeniDurum,
  };
}

/** Telegram veya Instagram paylaşımı için doğrulanabilir gönderi metni üretir. */
export function gonderiMetniYap(urun, marka, kanal = 'telegram') {
  if (!duzNesneMi(urun) || typeof urun.kod !== 'string') return '';
  const kod = urun.kod.trim();
  const ad = typeof urun.ad === 'string' ? urun.ad.trim() : '';
  const renkAdlari = Array.isArray(urun.renkler)
    ? urun.renkler.map((r) => renkBul(r)?.ad || r).join(', ')
    : '';
  const seri = seriYazi(urun);

  const hamSite =
    marka && typeof marka.siteAdresi === 'string' && marka.siteAdresi.trim()
      ? marka.siteAdresi.trim()
      : 'https://ncd-collection.vercel.app/';
  const siteTaban = hamSite.endsWith('/') ? hamSite : `${hamSite}/`;
  const kParam = kanal === 'instagram' ? 'ig' : 'tg';
  const link = `${siteTaban}u/${encodeURIComponent(kod)}/?k=${kParam}`;

  const satirlar = [`Model ${kod} — ${ad}`];
  if (renkAdlari) satirlar.push(`Renkler: ${renkAdlari}`);
  if (seri) satirlar.push(`Seri: ${seri}`);

  if (kanal === 'instagram') {
    satirlar.push(`Kod: ${kod} — profildeki linkten kodu yazın`);
    satirlar.push(link);
  } else {
    satirlar.push(`Ürün ve sipariş fişi: ${link}`);
  }

  return satirlar.join('\n');
}
