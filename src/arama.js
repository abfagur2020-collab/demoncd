// Katalog araması: önce yazılan metnin tamamı, tutmazsa her kelimesi ayrı ayrı aranır.
import { dilAl } from './i18n.js';
import { kategoriAdi, kumasAdi, ozellikAdi, renkAdi, urunAdi } from './urunDil.js';

function aramaNorm(metin) {
  return String(metin || '')
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/[\u0300-\u036f\u064b-\u065f]/g, '')
    .trim();
}

export function kodNorm(metin) {
  return aramaNorm(metin).replace(/[\s\-_\u2010-\u2015\u2212]+/g, '');
}

/** Alıcı Türkçe adı da ekranda gördüğü dildeki adı da yazabilir. */
function ikiDilde(adBul) {
  return [...new Set(['tr', dilAl()])].map((dil) => aramaNorm(adBul(dil)));
}

function metinSkoru(urun, metin) {
  const aranan = aramaNorm(metin);
  const arananKod = kodNorm(metin);
  if (!arananKod) return 0;
  const kod = kodNorm(urun.kod);
  if (kod === arananKod) return 100;
  if (kod.startsWith(arananKod)) return 85;
  if (kod.includes(arananKod)) return 70;

  const gecer = (ad) => ad.includes(aranan);
  const adlar = ikiDilde((dil) => urunAdi(urun, dil));
  if (adlar.some((ad) => ad.startsWith(aranan))) return 60;
  if (adlar.some(gecer)) return 50;

  const kumas = urun.detay?.kumas;
  if (kumas && ikiDilde((dil) => `${kumasAdi(kumas, dil)} ${kumas}`).some(gecer)) return 40;
  if (urun.renkler?.some((id) => ikiDilde((dil) => renkAdi(id, dil)).some(gecer))) return 35;
  if (urun.detay?.ozellik?.some((id) => ikiDilde((dil) => ozellikAdi(id, dil)).some(gecer))) {
    return 30;
  }
  return 0;
}

function kelimeSkoru(urun, kelime) {
  const skor = metinSkoru(urun, kelime);
  if (skor > 0) return skor;
  const aranan = aramaNorm(kelime);
  return ikiDilde((dil) => kategoriAdi(urun.kategori, dil)).some((ad) => ad.includes(aranan)) ? 25 : 0;
}

/** Ürünün aranan metne uygunluğu; 0 ise uymuyor. */
export function urunSkoru(urun, metin) {
  if (!urun) return 0;
  const tam = metinSkoru(urun, metin);
  if (tam > 0) return tam;

  const kelimeler = aramaNorm(metin)
    .replace(/\s*[-\u2010-\u2015\u2212]\s*/g, '-')
    .split(/[\s,;/#:]+/)
    .filter((kelime) => kodNorm(kelime) && !/^kod(u|lu)?$/.test(kelime));
  if (kelimeler.length === 0) return 0;

  let toplam = 0;
  for (const kelime of kelimeler) {
    const skor = kelimeSkoru(urun, kelime);
    if (skor === 0) return 0;
    toplam += skor;
  }
  // Tam metin eşleşmesi (en az 30) her zaman kelime eşleşmesinin önünde kalır.
  return (toplam / kelimeler.length) * 0.29;
}
