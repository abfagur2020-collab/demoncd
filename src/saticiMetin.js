// Satıcı aracı için müşteriye gönderilecek fiş teyit metni üreticisi (saf modül, DOM yok).

import { MARKA } from '../marka.config.js';
import { KATALOG, urunBul, renkBul } from './urunler.js';
import { urunTukendiMi } from './kodArama.js';
import { seriParca } from './toptan.js';
import { fisLinkiYap } from './siparis.js';
import { metniCoz } from './yapistir.js';

function seriKirp(deger) {
  const sayi = Number(deger);
  if (Number.isNaN(sayi)) return 1;
  if (sayi === Infinity) return 99;
  if (sayi === -Infinity) return 1;
  const tam = Math.trunc(sayi);
  if (tam < 1) return 1;
  if (tam > 99) return 99;
  return tam;
}

function urunCoz(kalem) {
  if (!kalem || typeof kalem !== 'object') return null;
  if (typeof kalem.id === 'string' && kalem.id.trim()) {
    const bulunan = urunBul(kalem.id.trim());
    if (bulunan) return bulunan;
  }
  const adayKod = typeof kalem.kod === 'string' ? kalem.kod.trim() : '';
  if (adayKod) {
    return (
      KATALOG.find((u) => u.kod.toLowerCase() === adayKod.toLowerCase()) || null
    );
  }
  return null;
}

function koliBirlestir(koli) {
  if (!Array.isArray(koli)) return [];
  const liste = [];
  const indeksHaritasi = new Map();

  for (const kalem of koli) {
    if (!kalem || typeof kalem !== 'object') continue;
    const urun = urunCoz(kalem);
    const id = urun ? urun.id : String(kalem.id ?? kalem.kod ?? '').trim();
    const renk = String(kalem.renk ?? '').trim();
    if (!id || !renk) continue;

    const seri = seriKirp(kalem.seri);
    const anahtar = `${id}::${renk}`;
    if (indeksHaritasi.has(anahtar)) {
      const mevcut = liste[indeksHaritasi.get(anahtar)];
      mevcut.seri = seriKirp(mevcut.seri + seri);
      if (kalem.uyari === 'adet-yok') {
        mevcut.uyari = 'adet-yok';
      }
    } else {
      indeksHaritasi.set(anahtar, liste.length);
      liste.push({
        id,
        kod: urun ? urun.kod : String(kalem.kod ?? id),
        ad: urun ? urun.ad : String(kalem.ad ?? ''),
        renk,
        seri,
        uyari: kalem.uyari === 'adet-yok' ? 'adet-yok' : '',
        urun,
      });
    }
  }

  return liste;
}

function renkAdlariListesi(renkIdleri) {
  if (!Array.isArray(renkIdleri) || renkIdleri.length === 0) return '';
  return renkIdleri.map((r) => renkBul(r)?.ad || String(r)).join(', ');
}

function sorunNotuYap(sorun) {
  if (!sorun || typeof sorun !== 'object') return '';
  const oneriler = Array.isArray(sorun.oneriler) ? sorun.oneriler : [];
  switch (sorun.tur) {
    case 'kod-yok':
      return oneriler.length > 0
        ? `model kodu bulunamadı; ${oneriler.join(', ')} olabilir mi?`
        : 'model kodu bulunamadı';
    case 'renk-yok': {
      const renkler = renkAdlariListesi(oneriler);
      return renkler ? `bu renk modelde yok; renkler: ${renkler}` : 'bu renk modelde yok';
    }
    case 'renk-belirsiz': {
      const renkler = renkAdlariListesi(oneriler);
      return renkler ? `renk net değil; seçenekler: ${renkler}` : 'renk net değil';
    }
    case 'renk-eksik': {
      const renkler = renkAdlariListesi(oneriler);
      return renkler ? `renk belirtilmemiş; renkler: ${renkler}` : 'renk belirtilmemiş';
    }
    case 'adet-belirsiz':
      return 'kaç seri istediğinizi yazar mısınız?';
    case 'beden-var':
      return 'satışımız seri bazlıdır; kaç seri yazalım?';
    case 'olumsuz':
      return 'bu satırı teyit eder misiniz?';
    default:
      return '';
  }
}

function sorunSatirlariniYap(sorunlar) {
  if (!Array.isArray(sorunlar) || sorunlar.length === 0) return [];
  const sonuc = [];
  const gorulen = new Set();

  for (const sorun of sorunlar) {
    let metin = '';
    if (typeof sorun === 'string') {
      const temiz = sorun.trim();
      if (temiz) {
        metin = temiz.startsWith('•') ? temiz : `• ${temiz}`;
      }
    } else if (sorun && typeof sorun === 'object') {
      const satir = typeof sorun.satir === 'string' ? sorun.satir.trim() : '';
      const kod = typeof sorun.kod === 'string' ? sorun.kod.trim() : '';
      const govde = satir || kod;
      if (govde) {
        const not = sorunNotuYap(sorun);
        metin = not ? `• ${govde} (${not})` : `• ${govde}`;
      }
    }

    if (metin && !gorulen.has(metin)) {
      gorulen.add(metin);
      sonuc.push(metin);
    }
  }

  return sonuc;
}

/**
 * Müşteriye gönderilecek fiş teyit ve netleştirme mesajını üretir.
 * @param {{ koli?: Array, no?: string, link?: string, sorunlar?: Array }} secenekler
 * @returns {string}
 */
export function cevapMetniYap({ koli = [], no = '', link, sorunlar = [], durum = null } = {}) {
  const birlesik = koliBirlestir(koli);
  const temizNo = typeof no === 'string' ? no.trim() : '';
  const sorunSatirlari = sorunSatirlariniYap(sorunlar);

  if (birlesik.length === 0 && sorunSatirlari.length === 0) {
    return '';
  }

  const bolumler = [];

  if (birlesik.length > 0) {
    const satirlar = [];
    let toplamS = 0;
    let toplamP = 0;

    for (const kalem of birlesik) {
      const renkAdi = renkBul(kalem.renk)?.ad || kalem.renk;
      const seriIci = kalem.urun ? seriParca(kalem.urun) : 0;
      const parca = kalem.seri * seriIci;
      toplamS += kalem.seri;
      toplamP += parca;

      const adEk = kalem.ad ? ` ${kalem.ad}` : '';
      const parcaEk = parca > 0 ? ` (${parca} parça)` : '';
      const uyariEk =
        kalem.uyari === 'adet-yok' ? ' — adet belirtilmedi, 1 seri yazıldı' : '';
      const tukendiEk = urunTukendiMi(kalem.urun, durum) ? ' — tükendi' : '';
      satirlar.push(
        `• ${kalem.kod}${adEk} — ${renkAdi}: ${kalem.seri} seri${parcaEk}${uyariEk}${tukendiEk}`
      );
    }

    const ustSatirlar = ['Merhaba, siparişinizi şöyle anladım:'];
    if (temizNo) {
      ustSatirlar.push(`Fiş no: ${temizNo}`);
    }
    bolumler.push(ustSatirlar.join('\n'));

    const toplamYazi =
      toplamP > 0
        ? `Toplam: ${toplamS} seri · ${toplamP} parça`
        : `Toplam: ${toplamS} seri`;
    bolumler.push([...satirlar, toplamYazi].join('\n'));

    let cozulmusLink = '';
    if (link === undefined) {
      cozulmusLink = fisLinkiYap(
        birlesik.map(({ id, renk, seri }) => ({ id, renk, seri })),
        { no: temizNo, taban: MARKA.siteAdresi }
      );
    } else if (typeof link === 'string') {
      cozulmusLink = link.trim();
    }

    const onaySatirlari = ['Kontrol edip onaylar mısınız?'];
    if (cozulmusLink) {
      onaySatirlari.push(cozulmusLink);
    }
    bolumler.push(onaySatirlari.join('\n'));
  }

  if (sorunSatirlari.length > 0) {
    const baslik =
      birlesik.length === 0
        ? 'Merhaba, mesajınızda şunları netleştirelim:'
        : 'Şunları netleştirelim:';
    bolumler.push([baslik, ...sorunSatirlari].join('\n'));
  }

  return bolumler.join('\n\n');
}

/**
 * Satıcının kişiyi kendisinin seçeceği numarasız WhatsApp paylaşım adresini kurar.
 * @param {string} metin
 * @returns {string}
 */
export function saticiWhatsappAdresi(metin) {
  return `https://wa.me/?text=${encodeURIComponent(String(metin ?? ''))}`;
}

/**
 * Yapıştır kutusundan dönen { kalemler, sorunSayisi, metin, sorunlar } bilgisinden
 * çözülmemiş sorunlu satırları ayıklar.
 */
export function kalanSorunlariBul({
  kalemler = [],
  sorunSayisi = 0,
  metin = '',
  sorunlar,
} = {}) {
  if (typeof sorunSayisi === 'number' && sorunSayisi <= 0) {
    return [];
  }
  if (Array.isArray(sorunlar)) {
    return sorunlar.slice(0, Number.isFinite(sorunSayisi) ? sorunSayisi : sorunlar.length);
  }
  if (typeof metin !== 'string' || !metin.trim()) {
    return [];
  }

  const cozum = metniCoz(metin);
  if (!Array.isArray(cozum.sorunlar) || cozum.sorunlar.length === 0) {
    return [];
  }

  // Başlangıçtaki kalem sayılarını ve son kalem sayılarını model koduna göre karşılaştır.
  const ilkSayac = new Map();
  for (const k of cozum.kalemler) {
    const u = urunCoz(k);
    const kod = u ? u.kod.toLowerCase() : '';
    if (kod) ilkSayac.set(kod, (ilkSayac.get(kod) || 0) + 1);
  }

  const sonSayac = new Map();
  const eklenenSatirlar = new Set();
  const ilkSatirRenkSet = new Set(
    cozum.kalemler.map((k) => `${k.satir || ''}::${k.id}::${k.renk}`)
  );

  if (Array.isArray(kalemler)) {
    for (const k of kalemler) {
      const u = urunCoz(k);
      const kod = u ? u.kod.toLowerCase() : '';
      if (kod) sonSayac.set(kod, (sonSayac.get(kod) || 0) + 1);
      if (
        typeof k?.satir === 'string' &&
        k.satir.trim() &&
        !ilkSatirRenkSet.has(`${k.satir}::${k.id}::${k.renk}`)
      ) {
        eklenenSatirlar.add(k.satir.trim());
      }
    }
  }

  const cozulenKodFarki = new Map();
  for (const [kod, sonAdet] of sonSayac.entries()) {
    const fark = sonAdet - (ilkSayac.get(kod) || 0);
    if (fark > 0) cozulenKodFarki.set(kod, fark);
  }

  const renkSorunTurleri = new Set(['renk-yok', 'renk-belirsiz', 'renk-eksik']);
  const kalanlar = [];

  for (const s of cozum.sorunlar) {
    const satirTemiz = typeof s.satir === 'string' ? s.satir.trim() : '';
    if (satirTemiz && eklenenSatirlar.has(satirTemiz) && renkSorunTurleri.has(s.tur)) {
      eklenenSatirlar.delete(satirTemiz);
      continue;
    }
    const sKod = typeof s.kod === 'string' ? s.kod.trim().toLowerCase() : '';
    if (sKod && renkSorunTurleri.has(s.tur) && (cozulenKodFarki.get(sKod) || 0) > 0) {
      cozulenKodFarki.set(sKod, cozulenKodFarki.get(sKod) - 1);
      continue;
    }
    kalanlar.push(s);
  }

  if (Number.isFinite(sorunSayisi) && sorunSayisi > 0 && kalanlar.length > sorunSayisi) {
    return kalanlar.slice(0, sorunSayisi);
  }
  return kalanlar;
}
