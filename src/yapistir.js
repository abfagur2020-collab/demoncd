import { KATALOG, RENKLER } from './urunler.js';

const AZAMI_METIN_UZUNLUGU = 20000;
const AZAMI_SERI = 99;

const TR_HARF_HARITASI = {
  ı: 'i',
  ş: 's',
  ğ: 'g',
  ü: 'u',
  ö: 'o',
  ç: 'c',
};

/** Türkçe küçük harf + ASCII sadeleştirme; birleşik noktaları temizler. */
export function turkceNorm(metin) {
  if (typeof metin !== 'string') return '';
  return metin
    .normalize('NFC')
    .toLocaleLowerCase('tr-TR')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[ışğüöç]/g, (c) => TR_HARF_HARITASI[c]);
}

// Katalog kodlarını uzunluğa göre azalan sırada indeksle.
const KODLAR_AZALAN = [...KATALOG].sort((a, b) => b.kod.length - a.kod.length);
const KOD_HARITASI = new Map();
const SIFIRSIZ_ADAYLAR = new Map();

for (const urun of KODLAR_AZALAN) {
  const normKod = turkceNorm(urun.kod);
  KOD_HARITASI.set(normKod, urun);
  if (normKod.startsWith('0')) {
    const sifirsiz = normKod.replace(/^0+/, '');
    if (sifirsiz) {
      const liste = SIFIRSIZ_ADAYLAR.get(sifirsiz) || [];
      liste.push(urun.kod);
      SIFIRSIZ_ADAYLAR.set(sifirsiz, liste);
    }
  }
}

// Site mesajındaki tam renk adlarından renkId eşlemesi.
const RENK_AD_HARITASI = new Map();
for (const [id, bilgi] of Object.entries(RENKLER)) {
  RENK_AD_HARITASI.set(turkceNorm(bilgi.ad), id);
  RENK_AD_HARITASI.set(turkceNorm(id), id);
}

// Tekli renk kökleri (RENKLER içindeki tekli renkler + eş anlamlılar/kısaltmalar).
// Krem ve ekru ayrı kalır; kahverengi → kahve; laci → lacivert; antra → antrasit; karmelanj → grimelanj.
const TEKLI_RENK_KOKLERI = new Map([
  ['siyah', 'siyah'],
  ['beyaz', 'beyaz'],
  ['ekru', 'ekru'],
  ['kemik', 'kemik'],
  ['kemig', 'kemik'],
  ['tas', 'tas'],
  ['bej', 'bej'],
  ['camel', 'camel'],
  ['kahve', 'kahve'],
  ['kahverengi', 'kahve'],
  ['bordo', 'bordo'],
  ['kirmizi', 'kirmizi'],
  ['lacivert', 'lacivert'],
  ['laci', 'lacivert'],
  ['mavi', 'mavi'],
  ['indigo', 'indigo'],
  ['yesil', 'yesil'],
  ['grimelanj', 'grimelanj'],
  ['karmelanj', 'grimelanj'],
  ['gri', 'gri'],
  ['antrasit', 'antrasit'],
  ['antra', 'antrasit'],
]);

// RENKLER tekli listesinde olmayan yaygın Türkçe renk sözcükleri (renk-yok ve çift renk parçası için).
const DIGER_RENK_KOKLERI = new Set([
  'mor',
  'turuncu',
  'pembe',
  'sari',
  'haki',
  'fusya',
  'krem',
  'lila',
  'eflatun',
  'turkuaz',
  'petrol',
  'pudra',
  'vizon',
  'mint',
  'hardal',
  'kiremit',
  'tarcin',
  'somon',
  'mercan',
  'murdum',
  'fume',
  'gumus',
  'altin',
  'bronz',
  'saks',
  'sax',
  'taba',
  'cagla',
  'zeytin',
  'fistik',
  'kapucino',
  'latte',
  'moka',
  'gulkurusu',
  'neon',
]);

// Çift renk tanımları: her çift renk için kabul edilen parça dizileri.
const CIFT_RENK_PARCALARI = new Map();
for (const renkId of Object.keys(RENKLER)) {
  if (!renkId.includes('-')) continue;
  if (renkId === 'haki-koyu') {
    CIFT_RENK_PARCALARI.set(renkId, [
      ['haki', 'koyu', 'haki'],
      ['haki', 'koyu'],
    ]);
  } else {
    const [a, b] = renkId.split('-');
    CIFT_RENK_PARCALARI.set(renkId, [
      [a, b],
      [b, a],
    ]);
  }
}

// Çekim eki kalıbı: çoğul + iyelik + hal ekleri, geri izleme olmadan.
const EK_DESENI =
  /^(?:lar|ler)?(?:sindan|sinden|sundan|sunden|sini|sinu|sina|sine|sinda|sinde|sunda|sunde|sinin|sunun|indan|inden|undan|unden|ini|inu|ina|ine|inda|inde|unda|unde|inin|unun|ndan|nden|dan|den|tan|ten|da|de|ta|te|nin|nun|ni|nu|ne|na|yi|yu|ye|ya|si|su|in|un|i|u|a|e)?$/;

const SAYI_SOZCUKLERI = new Map([
  ['sifir', 0],
  ['bir', 1],
  ['iki', 2],
  ['uc', 3],
  ['dort', 4],
  ['bes', 5],
  ['alti', 6],
  ['yedi', 7],
  ['sekiz', 8],
  ['dokuz', 9],
  ['on', 10],
]);

const DAGITIM_SOZCUKLERI = new Map([
  ['birer', 1],
  ['ikiser', 2],
  ['ucer', 3],
  ['dorder', 4],
  ['beser', 5],
  ['altisar', 6],
  ['yediser', 7],
  ['sekizer', 8],
  ['dokuzar', 9],
  ['onar', 10],
]);

const OLUMSUZ_SOZCUKLER = new Set([
  'degil',
  'olmasin',
  'istemiyorum',
  'istemem',
  'istemiyoruz',
  'iptal',
  'cikar',
  'cikart',
  'cikarin',
  'cikartin',
  'kalsin',
  'yok',
  'haric',
  'almayalim',
  'almayacagim',
]);

const BELIRSIZ_BIRIMLER = new Set(['adet', 'ad', 'tane', 'parca']);
const HARF_BEDENLER = new Set(['xs', 's', 'm', 'l', 'xl', 'xxl', 'xxxl', '2xl', '3xl', '4xl', '5xl', '6xl']);

const KOK_LISTESI = [
  ...Array.from(TEKLI_RENK_KOKLERI.keys()),
  ...Array.from(DIGER_RENK_KOKLERI),
].sort((a, b) => b.length - a.length);

// Site mesajı katı desenleri (norm üzerinde).
const SITE_TAM_BASLIK_RE = /^\*?\d+\)\s+([0-9a-z]+(?:-[0-9a-z]+)*)\s+—\s+/;
const SITE_KISA_SATIR_RE = /^\d+\)\s+([0-9a-z]+(?:-[0-9a-z]+)*)\s*\|\s*(.+)$/;
const SITE_MADDE_RE = /^•\s+([^:]+):\s*\*?(\d+)\s+seri\*?(?:\s*\(\d+\s+parca\))?\s*$/;

function kelimeyiRenkKokuneCoz(kelime) {
  if (!kelime) return null;
  for (const kok of KOK_LISTESI) {
    if (!kelime.startsWith(kok)) continue;
    const ek = kelime.slice(kok.length);
    if (EK_DESENI.test(ek)) {
      return TEKLI_RENK_KOKLERI.get(kok) || kok;
    }
  }
  return null;
}

function kelimeEslesirMi(kelime, hedefKok) {
  if (!kelime) return false;
  if (hedefKok === 'kahve') {
    for (const k of ['kahverengi', 'kahve']) {
      if (kelime.startsWith(k) && EK_DESENI.test(kelime.slice(k.length))) return true;
    }
    return false;
  }
  if (hedefKok === 'kemik') {
    for (const k of ['kemik', 'kemig']) {
      if (kelime.startsWith(k) && EK_DESENI.test(kelime.slice(k.length))) return true;
    }
    return false;
  }
  if (hedefKok === 'lacivert') {
    for (const k of ['lacivert', 'laci']) {
      if (kelime.startsWith(k) && EK_DESENI.test(kelime.slice(k.length))) return true;
    }
    return false;
  }
  if (hedefKok === 'antrasit') {
    for (const k of ['antrasit', 'antra']) {
      if (kelime.startsWith(k) && EK_DESENI.test(kelime.slice(k.length))) return true;
    }
    return false;
  }
  return kelime.startsWith(hedefKok) && EK_DESENI.test(kelime.slice(hedefKok.length));
}

function telefonSatiriMi(norm) {
  const temiz = norm.replace(/^(?:tel|telefon|gsm|whatsapp|iletisim)\s*[:.-]?\s*/, '');
  const rakamSayisi = (temiz.match(/\d/g) || []).length;
  if (rakamSayisi < 10) return false;
  return /^[+\d\s().-]+$/.test(temiz);
}

function telefonlariTemizle(norm) {
  return norm.replace(
    /(?:\+?90|0)\s*\(?5\d{2}\)?[\s.-]*\d{3}[\s.-]*\d{2}[\s.-]*\d{2}/g,
    ' '
  );
}

function satirAtlanirMi(norm) {
  const duz = norm.replace(/^[\s*_~>•-]+/, '').trim();
  if (!duz) return 'atla-koru';
  if (/^[─—–_=*~•.,:;|-]+$/.test(duz)) return 'atla-sifirla';
  if (/(?:https?:\/\/|www\.|t\.me\/)/.test(duz)) return 'atla-sifirla';
  if (/^seri\s*:/.test(duz)) return 'atla-koru';
  if (/^(?:ara\s*toplam|toplam)\b/.test(duz)) return 'atla-sifirla';
  if (
    /^(?:siparis\s*no|tarih|firma|sehir|teslimat|not|kaynak|dil\s*\/\s*language|canli\s*siparis\s*fisi|siparis\s*fisi\b)/.test(
      duz
    )
  ) {
    return 'atla-sifirla';
  }
  if (/^\d{1,4}[./-]\d{1,2}[./-]\d{1,4}$/.test(duz)) return 'atla-sifirla';
  if (telefonSatiriMi(duz)) return 'atla-sifirla';
  return null;
}

/** Verilen metindeki tüm geçerli katalog kodu eşleşmelerini döndürür. */
function kodEslesmeleriniBul(norm) {
  const eslesmeler = [];
  const tarayici = /[0-9a-z]+(?:-[0-9]+)*/g;
  let m;
  while ((m = tarayici.exec(norm)) !== null) {
    const aday = m[0];
    const urun = KOD_HARITASI.get(aday);
    if (urun) {
      eslesmeler.push({
        urun,
        bas: m.index,
        son: m.index + aday.length,
      });
      continue;
    }
    // Bitişik kod + renk adı (örn. "330siyah", "302-1lacivert").
    const bitisik = aday.match(/^(\d+(?:-\d+)?)([a-z]+)$/);
    if (bitisik) {
      const kodKismi = bitisik[1];
      const harfKismi = bitisik[2];
      const bitisikUrun = KOD_HARITASI.get(kodKismi);
      if (bitisikUrun && kelimeyiRenkKokuneCoz(harfKismi)) {
        eslesmeler.push({
          urun: bitisikUrun,
          bas: m.index,
          son: m.index + kodKismi.length,
        });
      }
    }
  }
  return eslesmeler;
}

/** Satır içi metni renk/adet çözümlemesi için token dizisine böler. */
function icerikTokenla(norm) {
  const parcasiz = norm.replace(/\(\s*\d+\s*parca\s*\)/g, ' ');
  const tokenlar = [];
  const re = /\d+[.,]\d+|\d+-\d+|[*×x]?\d+[*×x]?|[a-z0-9]+|[/,-]/g;
  let m;
  while ((m = re.exec(parcasiz)) !== null) {
    tokenlar.push(m[0]);
  }
  return tokenlar;
}

function sayiTokeniCoz(tok) {
  if (!tok) return null;
  if (tok === 'yarim' || tok === 'bucuk') {
    return { deger: 0, dagitim: false, belirsiz: true };
  }
  if (/^\d+[.,]\d+$/.test(tok) || /^\d+-\d+$/.test(tok)) {
    return { deger: 0, dagitim: false, belirsiz: true };
  }
  if (SAYI_SOZCUKLERI.has(tok)) {
    return { deger: SAYI_SOZCUKLERI.get(tok), dagitim: false, belirsiz: false };
  }
  if (DAGITIM_SOZCUKLERI.has(tok)) {
    return { deger: DAGITIM_SOZCUKLERI.get(tok), dagitim: true, belirsiz: false };
  }
  const m = tok.match(/^[*×x]?(\d+)[*×x]?$/);
  if (m) {
    return { deger: Number.parseInt(m[1], 10), dagitim: false, belirsiz: false };
  }
  return null;
}

function ciftRenkDene(tokenlar, indeks, urun) {
  const ciftler = urun.renkler.filter((r) => r.includes('-'));
  if (ciftler.length === 0) return null;

  for (const ciftId of ciftler) {
    const kaliplar = CIFT_RENK_PARCALARI.get(ciftId);
    if (!kaliplar) continue;
    for (const kalip of kaliplar) {
      let i = indeks;
      let eslesti = true;
      for (let k = 0; k < kalip.length; k += 1) {
        if (k > 0 && i < tokenlar.length && (tokenlar[i] === '/' || tokenlar[i] === '-')) {
          i += 1;
        }
        if (i >= tokenlar.length || !kelimeEslesirMi(tokenlar[i], kalip[k])) {
          eslesti = false;
          break;
        }
        i += 1;
      }
      if (eslesti) {
        return { renk: ciftId, sonraki: i };
      }
    }
  }
  return null;
}

function renkTokeniDene(tokenlar, indeks, urun) {
  // 1. Önce modelde varsa çift renk dene.
  const cift = ciftRenkDene(tokenlar, indeks, urun);
  if (cift) {
    return { tur: 'renk', renk: cift.renk, sonraki: cift.sonraki };
  }

  const tok = tokenlar[indeks];
  if (!tok || !/^[a-z]+$/.test(tok)) return null;

  // 2. İki sözcüklü "gri melanj" veya "kar melanj" (tireli biçim dahil).
  if (kelimeEslesirMi(tok, 'gri') || tok === 'kar') {
    let j = indeks + 1;
    if (j < tokenlar.length && tokenlar[j] === '-') j += 1;
    if (j < tokenlar.length && kelimeEslesirMi(tokenlar[j], 'melanj')) {
      if (urun.renkler.includes('grimelanj')) {
        return { tur: 'renk', renk: 'grimelanj', sonraki: j + 1 };
      }
      return { tur: 'renk-yok', sonraki: j + 1 };
    }
  }

  // 3. Tekli renk veya bilinen diğer Türkçe renk.
  const kok = kelimeyiRenkKokuneCoz(tok);
  if (!kok) return null;

  if (urun.renkler.includes(kok)) {
    return { tur: 'renk', renk: kok, sonraki: indeks + 1 };
  }

  // Modelde yalnız çift renk varsa tekli renk sözcüğü tek çifte uysa bile tahmin etme → renk-belirsiz.
  const hepsiCift = urun.renkler.length > 0 && urun.renkler.every((r) => r.includes('-'));
  if (hepsiCift) {
    const eslesenCiftler = urun.renkler.filter((ciftId) => {
      const parcalar = ciftId === 'haki-koyu' ? ['haki'] : ciftId.split('-');
      return parcalar.includes(kok);
    });
    if (eslesenCiftler.length >= 1) {
      return { tur: 'renk-belirsiz', oneriler: eslesenCiftler, sonraki: indeks + 1 };
    }
  }

  return { tur: 'renk-yok', sonraki: indeks + 1 };
}

function herRenkKalibiDene(tokenlar, indeks) {
  const t0 = tokenlar[indeks];
  const t1 = tokenlar[indeks + 1];
  if ((t0 === 'her' || t0 === 'tum' || t0 === 'butun') && t1 && /^renk/.test(t1)) {
    return indeks + 2;
  }
  if (t0 === 'hepsi' || t0 === 'hepsinden') {
    return indeks + 1;
  }
  return -1;
}

function bedenBelirtilmisMi(tokenlar) {
  for (let i = 0; i < tokenlar.length; i += 1) {
    const t = tokenlar[i];
    if (!/^beden/.test(t)) continue;
    const onceki = i > 0 ? tokenlar[i - 1] : '';
    const sonraki = i + 1 < tokenlar.length ? tokenlar[i + 1] : '';
    const bedenDegeriMi = (s) =>
      HARF_BEDENLER.has(s) || (/^\d{2}$/.test(s) && Number(s) >= 32 && Number(s) <= 60);
    if (bedenDegeriMi(onceki) || bedenDegeriMi(sonraki)) {
      return true;
    }
  }
  return false;
}

function kalemEkleVeyaTopla(kalemler, yeni) {
  const mevcut = kalemler.find((k) => k.id === yeni.id && k.renk === yeni.renk);
  if (mevcut) {
    mevcut.seri = Math.min(AZAMI_SERI, mevcut.seri + yeni.seri);
    if (yeni.uyari === 'adet-yok') {
      mevcut.uyari = 'adet-yok';
    }
  } else {
    kalemler.push(yeni);
  }
}

function ogeleriCoz(tokenlar, urun) {
  const ogeler = [];
  let i = 0;

  while (i < tokenlar.length) {
    const tok = tokenlar[i];

    // Ayraçlar
    if (tok === ',' || tok === '/' || tok === '-') {
      i += 1;
      continue;
    }

    // Olumsuzluk / iptal sözcüğü
    if (OLUMSUZ_SOZCUKLER.has(tok)) {
      ogeler.push({ tur: 'olumsuz', sozcuk: tok });
      i += 1;
      continue;
    }

    // "her renkten" / "tüm renkler" / "hepsinden"
    const herSonraki = herRenkKalibiDene(tokenlar, i);
    if (herSonraki > 0) {
      ogeler.push({ tur: 'tum-renkler' });
      i = herSonraki;
      continue;
    }

    // Renk
    const renk = renkTokeniDene(tokenlar, i, urun);
    if (renk) {
      ogeler.push(renk);
      i = renk.sonraki;
      continue;
    }

    // Belirsiz birim + sayı sırası (örn. "adet 12", "tane 5")
    if (BELIRSIZ_BIRIMLER.has(tok) && i + 1 < tokenlar.length) {
      const sonrakiSayi = sayiTokeniCoz(tokenlar[i + 1]);
      if (sonrakiSayi) {
        ogeler.push({
          tur: 'adet',
          deger: sonrakiSayi.deger,
          dagitim: sonrakiSayi.dagitim,
          adetSozcugu: true,
        });
        i += 2;
        continue;
      }
    }

    // Sayı (veya aralık: "2 - 3", kesir: "yarım", "buçuk")
    const sayi = sayiTokeniCoz(tok);
    if (sayi) {
      let belirsiz = sayi.belirsiz;
      let sonraki = i + 1;

      // Boşluklu aralık: "2 - 3"
      if (
        !belirsiz &&
        sonraki + 1 < tokenlar.length &&
        tokenlar[sonraki] === '-' &&
        /^\d+$/.test(tokenlar[sonraki + 1])
      ) {
        belirsiz = true;
        sonraki += 2;
      }

      if (sonraki < tokenlar.length) {
        const birim = tokenlar[sonraki];
        if (BELIRSIZ_BIRIMLER.has(birim)) {
          belirsiz = true;
          sonraki += 1;
        } else if (birim === 'seri' || birim === 'seriden' || birim === 'serilik') {
          sonraki += 1;
        }
      }

      ogeler.push({
        tur: 'adet',
        deger: sayi.deger,
        dagitim: sayi.dagitim,
        adetSozcugu: belirsiz,
      });
      i = sonraki;
      continue;
    }

    i += 1;
  }

  return ogeler;
}

function adetSorunuVarMi(adetOgesi) {
  return adetOgesi.adetSozcugu || adetOgesi.deger <= 0 || adetOgesi.deger > AZAMI_SERI;
}

function renkOgesiMi(o) {
  return (
    o.tur === 'renk' ||
    o.tur === 'renk-yok' ||
    o.tur === 'renk-belirsiz' ||
    o.tur === 'tum-renkler'
  );
}

function parcayiUrunleCoz(normParca, urun, hamSatir, kalemler, sorunlar) {
  const tokenlar = icerikTokenla(normParca);
  const bedenVar = bedenBelirtilmisMi(tokenlar);
  const ogeler = ogeleriCoz(tokenlar, urun);

  if (bedenVar) {
    sorunlar.push({
      satir: hamSatir,
      tur: 'beden-var',
      kod: urun.kod,
      oneriler: [],
    });
    if (ogeler.some((o) => o.tur === 'adet' && adetSorunuVarMi(o))) {
      sorunlar.push({
        satir: hamSatir,
        tur: 'adet-belirsiz',
        kod: urun.kod,
        oneriler: [],
      });
    }
    return true;
  }

  const renkVeyaTumuVar = ogeler.some(renkOgesiMi);
  if (!renkVeyaTumuVar) {
    // Renk yok ama belirsiz adet/kesir/aralık varsa (örn. "330 buçuk") adet-belirsiz üret.
    if (ogeler.some((o) => o.tur === 'adet' && adetSorunuVarMi(o))) {
      sorunlar.push({
        satir: hamSatir,
        tur: 'adet-belirsiz',
        kod: urun.kod,
        oneriler: [],
      });
      return true;
    }
    if (ogeler.some((o) => o.tur === 'olumsuz')) {
      sorunlar.push({
        satir: hamSatir,
        tur: 'olumsuz',
        kod: urun.kod,
        oneriler: [],
      });
      return true;
    }
    return false;
  }

  // "hariç" + "her renkten" birlikteyse tüm satır olumsuz sorunu olur.
  const haricVar = ogeler.some((o) => o.tur === 'olumsuz' && o.sozcuk === 'haric');
  const tumuVar = ogeler.some((o) => o.tur === 'tum-renkler');
  if (haricVar && tumuVar) {
    sorunlar.push({
      satir: hamSatir,
      tur: 'olumsuz',
      kod: urun.kod,
      oneriler: [],
    });
    return true;
  }

  // Olumsuz sözcükleri kendilerinden önceki renge (ve onun adedine) bağla.
  const olumsuzIndeksler = new Set();
  for (let i = 0; i < ogeler.length; i += 1) {
    if (ogeler[i].tur !== 'olumsuz') continue;
    olumsuzIndeksler.add(i);

    let bulundu = false;
    for (let j = i - 1; j >= 0; j -= 1) {
      if (olumsuzIndeksler.has(j)) break;
      if (ogeler[j].tur === 'adet') {
        olumsuzIndeksler.add(j);
        continue;
      }
      if (renkOgesiMi(ogeler[j])) {
        olumsuzIndeksler.add(j);
        // Rengin hemen önünde adeti varsa ("330 2 siyah iptal") onu da iptal et.
        if (j > 0 && ogeler[j - 1].tur === 'adet' && !olumsuzIndeksler.has(j - 1)) {
          olumsuzIndeksler.add(j - 1);
        }
        bulundu = true;
        break;
      }
    }

    // Öncesinde renk yoksa ("330 iptal siyah 2"), sonraki ilk rengi iptal et.
    if (!bulundu) {
      for (let j = i + 1; j < ogeler.length; j += 1) {
        if (ogeler[j].tur === 'adet') {
          olumsuzIndeksler.add(j);
          continue;
        }
        if (renkOgesiMi(ogeler[j])) {
          olumsuzIndeksler.add(j);
          if (j + 1 < ogeler.length && ogeler[j + 1].tur === 'adet') {
            olumsuzIndeksler.add(j + 1);
          }
          break;
        }
      }
    }

    sorunlar.push({
      satir: hamSatir,
      tur: 'olumsuz',
      kod: urun.kod,
      oneriler: [],
    });
  }

  // Olumsuzlanmamış öğelerle devam et.
  const aktifOgeler = ogeler.filter((_, idx) => !olumsuzIndeksler.has(idx));
  if (!aktifOgeler.some(renkOgesiMi)) {
    return true;
  }

  // İlk renk-sayı düzeninden yön belirlenir.
  const ilkRenkIndeks = aktifOgeler.findIndex(renkOgesiMi);
  const ilkAdetIndeks = aktifOgeler.findIndex((o) => o.tur === 'adet');
  const yon =
    ilkAdetIndeks >= 0 && ilkAdetIndeks < ilkRenkIndeks ? 'once' : 'sonra';

  const bagliAdet = new Array(aktifOgeler.length).fill(null);
  const kullanilanAdet = new Set();

  // 1. Dağıtım adetleri ("ikişer", "üçer"...).
  for (let i = 0; i < aktifOgeler.length; i += 1) {
    const o = aktifOgeler[i];
    if (o.tur !== 'adet' || !o.dagitim) continue;

    let uygulandi = false;
    for (let j = i - 1; j >= 0; j -= 1) {
      if (aktifOgeler[j].tur === 'adet') break;
      if (bagliAdet[j] === null) {
        bagliAdet[j] = o;
        uygulandi = true;
      }
    }
    if (!uygulandi) {
      for (let j = i + 1; j < aktifOgeler.length; j += 1) {
        if (aktifOgeler[j].tur === 'adet') break;
        if (bagliAdet[j] === null) {
          bagliAdet[j] = o;
          uygulandi = true;
        }
      }
    }
    if (uygulandi) kullanilanAdet.add(i);
  }

  // 2. Normal renk ve "tüm renkler" için yönüne göre hemen bitişik adeti bağla.
  for (let i = 0; i < aktifOgeler.length; i += 1) {
    const o = aktifOgeler[i];
    if (o.tur === 'adet' || bagliAdet[i] !== null) continue;

    if (o.tur === 'tum-renkler') {
      const adayIndeksler = yon === 'once' ? [i - 1, i + 1] : [i + 1, i - 1];
      for (const idx of adayIndeksler) {
        if (
          idx >= 0 &&
          idx < aktifOgeler.length &&
          aktifOgeler[idx].tur === 'adet' &&
          !kullanilanAdet.has(idx)
        ) {
          bagliAdet[i] = aktifOgeler[idx];
          kullanilanAdet.add(idx);
          break;
        }
      }
      continue;
    }

    const komsu = yon === 'once' ? i - 1 : i + 1;
    if (
      komsu >= 0 &&
      komsu < aktifOgeler.length &&
      aktifOgeler[komsu].tur === 'adet' &&
      !kullanilanAdet.has(komsu)
    ) {
      bagliAdet[i] = aktifOgeler[komsu];
      kullanilanAdet.add(komsu);
    }
  }

  // 3. Kalemleri ve sorunları üret.
  for (let i = 0; i < aktifOgeler.length; i += 1) {
    const o = aktifOgeler[i];
    if (o.tur === 'adet') continue;
    const adet = bagliAdet[i];

    if (o.tur === 'renk-yok') {
      sorunlar.push({
        satir: hamSatir,
        tur: 'renk-yok',
        kod: urun.kod,
        oneriler: [...urun.renkler],
      });
      continue;
    }

    if (o.tur === 'renk-belirsiz') {
      sorunlar.push({
        satir: hamSatir,
        tur: 'renk-belirsiz',
        kod: urun.kod,
        oneriler: [...o.oneriler],
      });
      continue;
    }

    if (o.tur === 'tum-renkler') {
      if (adet && adetSorunuVarMi(adet)) {
        sorunlar.push({
          satir: hamSatir,
          tur: 'adet-belirsiz',
          kod: urun.kod,
          oneriler: [],
        });
        continue;
      }
      const seri = adet ? adet.deger : 1;
      const uyari = adet ? '' : 'adet-yok';
      for (const renkId of urun.renkler) {
        kalemEkleVeyaTopla(kalemler, {
          id: urun.id,
          renk: renkId,
          seri,
          satir: hamSatir,
          uyari,
        });
      }
      continue;
    }

    if (adet && adetSorunuVarMi(adet)) {
      sorunlar.push({
        satir: hamSatir,
        tur: 'adet-belirsiz',
        kod: urun.kod,
        oneriler: [],
      });
      continue;
    }

    kalemEkleVeyaTopla(kalemler, {
      id: urun.id,
      renk: o.renk,
      seri: adet ? adet.deger : 1,
      satir: hamSatir,
      uyari: adet ? '' : 'adet-yok',
    });
  }

  return true;
}

/** Koddan önceki metinde anlamlı renk veya açık adet var mı (liste numarası hariç). */
function kodOncesindeRenkVeyaAdetVarMi(oncesi) {
  const temiz = oncesi.replace(/^\s*[*•-]?\s*\d+[).]\s*/, '').trim();
  if (!temiz) return false;
  const tokenlar = icerikTokenla(temiz);
  for (let i = 0; i < tokenlar.length; i += 1) {
    const tok = tokenlar[i];
    if (kelimeyiRenkKokuneCoz(tok)) return true;
    if (/\d/.test(tok) || DAGITIM_SOZCUKLERI.has(tok) || tok === 'yarim' || tok === 'bucuk') {
      return true;
    }
    if (SAYI_SOZCUKLERI.has(tok)) {
      const sonraki = tokenlar[i + 1] || '';
      if (sonraki === 'seri' || BELIRSIZ_BIRIMLER.has(sonraki)) return true;
    }
  }
  return false;
}

/** Geçerli kod bulunmayan parçada bilinmeyen kod ("kod-yok") kontrolü. */
function kodYokKontrol(normParca) {
  const temiz = normParca.replace(/^\s*[*•-]?\s*\d+[).]\s*/, '').trim();
  const tokenlar = temiz.match(/[0-9a-z]+(?:-[0-9]+)*/g) || [];
  if (tokenlar.length === 0) return null;

  let adayKod = null;
  let oneriler = [];

  for (let i = 0; i < tokenlar.length; i += 1) {
    const t = tokenlar[i];
    if (/^\d{3,6}(?:-\d{1,2})?$/.test(t) || /^\d{2}-\d{1,2}$/.test(t)) {
      const oncesiRenk = i > 0 && Boolean(kelimeyiRenkKokuneCoz(tokenlar[i - 1]));
      if (oncesiRenk) continue;
      adayKod = t;
      const sifirsizListe = SIFIRSIZ_ADAYLAR.get(t.replace(/^0+/, ''));
      if (sifirsizListe && sifirsizListe.length === 1) {
        oneriler = [sifirsizListe[0]];
      }
      break;
    }
    if (i === 0 && /^\d{2}$/.test(t)) {
      const sifirsizListe = SIFIRSIZ_ADAYLAR.get(t);
      if (sifirsizListe && sifirsizListe.length === 1) {
        adayKod = t;
        oneriler = [sifirsizListe[0]];
        break;
      }
    }
  }

  if (!adayKod) return null;

  const kalan = temiz.replace(adayKod, ' ');
  const kalanTokenlar = icerikTokenla(kalan);
  const siparisGibi = kalanTokenlar.some((t) => {
    if (t === 'seri' || t === 'seriden' || BELIRSIZ_BIRIMLER.has(t)) return true;
    if (kelimeyiRenkKokuneCoz(t)) return true;
    if (/^[*×x]\d+$/.test(t) || /^\d+[*×x]$/.test(t)) return true;
    if (DAGITIM_SOZCUKLERI.has(t)) return true;
    return false;
  });

  if (!siparisGibi) return null;
  return { kod: adayKod, oneriler };
}

function siteRenkCoz(normRenk, urun) {
  const tam = RENK_AD_HARITASI.get(normRenk);
  if (tam && urun.renkler.includes(tam)) return tam;
  const tokenlar = icerikTokenla(normRenk);
  const sonuc = renkTokeniDene(tokenlar, 0, urun);
  if (sonuc && sonuc.tur === 'renk' && sonuc.sonraki === tokenlar.length) {
    return sonuc.renk;
  }
  return null;
}

/** Sitenin kendi tam/kısa sipariş mesajı için katı ön ayrıştırıcı. */
function siteMesajiniCoz(satirlar) {
  const kalemler = [];
  const sorunlar = [];

  let aktifUrun = null;
  let aktifSatir = '';
  let aktifKullanildi = false;

  function aktifKapat() {
    if (aktifUrun && !aktifKullanildi) {
      sorunlar.push({
        satir: aktifSatir,
        tur: 'renk-eksik',
        kod: aktifUrun.kod,
        oneriler: [...aktifUrun.renkler],
      });
    }
    aktifUrun = null;
    aktifSatir = '';
    aktifKullanildi = false;
  }

  for (const ham of satirlar) {
    const hamSatir = ham.trim();
    if (!hamSatir) continue;
    const norm = turkceNorm(hamSatir);

    // 1. Tam biçim başlığı: "*1) 330 — Ürün adı*"
    const baslik = norm.match(SITE_TAM_BASLIK_RE);
    if (baslik) {
      aktifKapat();
      const kod = baslik[1];
      const urun = KOD_HARITASI.get(kod);
      if (!urun) {
        const sifirsiz = SIFIRSIZ_ADAYLAR.get(kod.replace(/^0+/, ''));
        sorunlar.push({
          satir: hamSatir,
          tur: 'kod-yok',
          kod,
          oneriler: sifirsiz && sifirsiz.length === 1 ? [sifirsiz[0]] : [],
        });
      } else {
        aktifUrun = urun;
        aktifSatir = hamSatir;
        aktifKullanildi = false;
      }
      continue;
    }

    // 2. Kısa biçim satırı: "3) 330 | Siyah 2 seri, Bordo 1 seri"
    const kisa = norm.match(SITE_KISA_SATIR_RE);
    if (kisa) {
      aktifKapat();
      const kod = kisa[1];
      const urun = KOD_HARITASI.get(kod);
      if (!urun) {
        const sifirsiz = SIFIRSIZ_ADAYLAR.get(kod.replace(/^0+/, ''));
        sorunlar.push({
          satir: hamSatir,
          tur: 'kod-yok',
          kod,
          oneriler: sifirsiz && sifirsiz.length === 1 ? [sifirsiz[0]] : [],
        });
        continue;
      }

      const renkParcalari = kisa[2].split(',');
      let enAzBir = false;
      for (const p of renkParcalari) {
        const parca = p.trim();
        if (!parca) continue;
        const m = parca.match(/^(.+?)\s+(\d+)\s+seri$/);
        if (!m) {
          sorunlar.push({
            satir: hamSatir,
            tur: 'adet-belirsiz',
            kod: urun.kod,
            oneriler: [],
          });
          enAzBir = true;
          continue;
        }
        const renkId = siteRenkCoz(m[1].trim(), urun);
        const seri = Number.parseInt(m[2], 10);
        enAzBir = true;
        if (!renkId) {
          sorunlar.push({
            satir: hamSatir,
            tur: 'renk-yok',
            kod: urun.kod,
            oneriler: [...urun.renkler],
          });
        } else if (seri <= 0 || seri > AZAMI_SERI) {
          sorunlar.push({
            satir: hamSatir,
            tur: 'adet-belirsiz',
            kod: urun.kod,
            oneriler: [],
          });
        } else {
          kalemEkleVeyaTopla(kalemler, {
            id: urun.id,
            renk: renkId,
            seri,
            satir: hamSatir,
            uyari: '',
          });
        }
      }
      if (!enAzBir) {
        sorunlar.push({
          satir: hamSatir,
          tur: 'renk-eksik',
          kod: urun.kod,
          oneriler: [...urun.renkler],
        });
      }
      continue;
    }

    // 3. Madde satırı: "• Siyah: *2 seri* (16 parça)"
    if (norm.startsWith('•') && aktifUrun) {
      const madde = norm.match(SITE_MADDE_RE);
      aktifKullanildi = true;
      if (!madde) {
        sorunlar.push({
          satir: hamSatir,
          tur: 'adet-belirsiz',
          kod: aktifUrun.kod,
          oneriler: [],
        });
        continue;
      }
      const renkId = siteRenkCoz(madde[1].trim(), aktifUrun);
      const seri = Number.parseInt(madde[2], 10);
      if (!renkId) {
        sorunlar.push({
          satir: hamSatir,
          tur: 'renk-yok',
          kod: aktifUrun.kod,
          oneriler: [...aktifUrun.renkler],
        });
      } else if (seri <= 0 || seri > AZAMI_SERI) {
        sorunlar.push({
          satir: hamSatir,
          tur: 'adet-belirsiz',
          kod: aktifUrun.kod,
          oneriler: [],
        });
      } else {
        kalemEkleVeyaTopla(kalemler, {
          id: aktifUrun.id,
          renk: renkId,
          seri,
          satir: hamSatir,
          uyari: '',
        });
      }
      continue;
    }

    // Ara toplam / TOPLAM / ayraç bloğu kapatır; diğer satırlar yok sayılır.
    const duz = norm.replace(/^[\s*_~-]+/, '').trim();
    if (/^(?:ara\s*toplam|toplam)\b/.test(duz) || /^[─—–_=*-]+$/.test(duz)) {
      aktifKapat();
    }
  }

  aktifKapat();
  return { kalemler, sorunlar };
}

/**
 * Günlük sipariş mesajını veya site fişini kalemlere ve sorunlara ayırır.
 * @param {string} metin
 */
export function metniCoz(metin) {
  if (typeof metin !== 'string' || metin.trim() === '') {
    return { kalemler: [], sorunlar: [] };
  }

  const kisaltilmis = metin.slice(0, AZAMI_METIN_UZUNLUGU);
  const satirlar = kisaltilmis.split(/\r?\n/);

  // Site mesajı ön denetimi: "*N) KOD — " veya "N) KOD | " varsa katı ayrıştırıcı çalışır.
  const siteMesajiMi = satirlar.some((s) => {
    const n = turkceNorm(s.trim());
    return SITE_TAM_BASLIK_RE.test(n) || SITE_KISA_SATIR_RE.test(n);
  });
  if (siteMesajiMi) {
    return siteMesajiniCoz(satirlar);
  }

  const kalemler = [];
  const sorunlar = [];

  let aktifUrun = null;
  let aktifSatir = '';
  let aktifKullanildi = false;

  function aktifUrunuKapat() {
    if (aktifUrun && !aktifKullanildi) {
      sorunlar.push({
        satir: aktifSatir,
        tur: 'renk-eksik',
        kod: aktifUrun.kod,
        oneriler: [...aktifUrun.renkler],
      });
    }
    aktifUrun = null;
    aktifSatir = '';
    aktifKullanildi = false;
  }

  function tekKodluParcaIsle(urun, icerik, hamSatir) {
    aktifUrunuKapat();
    aktifUrun = urun;
    aktifSatir = hamSatir;
    aktifKullanildi = false;
    if (parcayiUrunleCoz(icerik, aktifUrun, hamSatir, kalemler, sorunlar)) {
      aktifKullanildi = true;
    }
  }

  for (const ham of satirlar) {
    const hamSatir = ham.trim();
    if (!hamSatir) continue;

    const normSatir = turkceNorm(hamSatir);
    const atla = satirAtlanirMi(normSatir);
    if (atla === 'atla-koru') continue;
    if (atla === 'atla-sifirla') {
      aktifUrunuKapat();
      continue;
    }

    // "(534 parça)" parantezi kod veya adet sayılmasın diye önce temizlenir.
    let islenecekNorm = telefonlariTemizle(normSatir).replace(/\(\s*\d+\s*parca\s*\)/g, ' ');

    // "—" sonrası yalnız "*N) KOD — Ad*" başlık biçimindeyse yok sayılır.
    if (/^\*?\d+\)\s/.test(islenecekNorm)) {
      const uzunTireIndeks = islenecekNorm.indexOf('—');
      if (uzunTireIndeks >= 0) {
        const oncesi = islenecekNorm.slice(0, uzunTireIndeks);
        if (kodEslesmeleriniBul(oncesi).length > 0) {
          islenecekNorm = oncesi;
        }
      }
    }

    // ";" ile böl.
    const noktalivirgulParcalari = islenecekNorm.split(';');
    for (const altParca of noktalivirgulParcalari) {
      const normParca = altParca.trim();
      if (!normParca) continue;

      const kodlar = kodEslesmeleriniBul(normParca);

      if (kodlar.length > 0) {
        const ilkOncesi = normParca.slice(0, kodlar[0].bas);
        if (kodOncesindeRenkVeyaAdetVarMi(ilkOncesi)) {
          // Renk/adet koddan ÖNCE yazılmış: virgülle böl, her parçada tek kod varsa ona bağla.
          const virgulParcalari = normParca.split(',');
          for (const vp of virgulParcalari) {
            const vTemiz = vp.trim();
            if (!vTemiz) continue;
            const vKodlar = kodEslesmeleriniBul(vTemiz);
            if (vKodlar.length === 1) {
              const tek = vKodlar[0];
              const birlesik = `${vTemiz.slice(0, tek.bas)} ${vTemiz.slice(tek.son)}`;
              tekKodluParcaIsle(tek.urun, birlesik, hamSatir);
            } else if (vKodlar.length > 1) {
              // Aynı parçada birden çok kod ve önde renk/adet: belirsiz, kalem üretme.
              aktifUrunuKapat();
              sorunlar.push({
                satir: hamSatir,
                tur: 'renk-belirsiz',
                kod: vKodlar[0].urun.kod,
                oneriler: [],
              });
            } else {
              const kodYok = kodYokKontrol(vTemiz);
              if (kodYok) {
                aktifUrunuKapat();
                sorunlar.push({
                  satir: hamSatir,
                  tur: 'kod-yok',
                  kod: kodYok.kod,
                  oneriler: kodYok.oneriler,
                });
              } else if (aktifUrun) {
                if (parcayiUrunleCoz(vTemiz, aktifUrun, hamSatir, kalemler, sorunlar)) {
                  aktifKullanildi = true;
                }
              }
            }
          }
          continue;
        }

        // Normal düzen: kod önce, her yeni kodda böl.
        for (let k = 0; k < kodlar.length; k += 1) {
          const suAn = kodlar[k];
          const sonrakiBas = k + 1 < kodlar.length ? kodlar[k + 1].bas : normParca.length;
          const icerik = normParca.slice(suAn.son, sonrakiBas);
          tekKodluParcaIsle(suAn.urun, icerik, hamSatir);
        }
        continue;
      }

      // Geçerli kod yok: önce bilinmeyen kod ("kod-yok") var mı kontrol et.
      const kodYok = kodYokKontrol(normParca);
      if (kodYok) {
        aktifUrunuKapat();
        sorunlar.push({
          satir: hamSatir,
          tur: 'kod-yok',
          kod: kodYok.kod,
          oneriler: kodYok.oneriler,
        });
        continue;
      }

      // Önceki satırda açılmış model varsa devam satırı olarak çöz.
      if (aktifUrun) {
        if (parcayiUrunleCoz(normParca, aktifUrun, hamSatir, kalemler, sorunlar)) {
          aktifKullanildi = true;
        }
      }
    }
  }

  aktifUrunuKapat();

  return { kalemler, sorunlar };
}
