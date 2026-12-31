// Ana sayfa hızlı kod ayrıştırma ve ürün tükenme durumu saf yardımcıları.
import { AYAR } from './ayar.js';
import { KATALOG } from './urunler.js';

function harfNorm(metin) {
  return String(metin || '')
    .replace(/İ/g, 'i')
    .toLowerCase()
    .replace(/ı/g, 'i')
    .replace(/i̇/g, 'i');
}

function kodBicimle(metin) {
  return harfNorm(metin)
    .replace(/[\u2010-\u2015\u2212]/g, '-')
    .replace(/\s*-\s*/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Kullanıcının yazdığı metin tam bir ürün koduysa ürünü, değilse null döndürür. */
export function kodCoz(metin, katalog = KATALOG) {
  if (typeof metin !== 'string' || !Array.isArray(katalog) || katalog.length === 0) {
    return null;
  }

  const hamTemiz = kodBicimle(metin).replace(/^#+\s*/, '').trim();
  if (!hamTemiz) return null;

  const eslesmeBul = (aday) => {
    if (!aday) return null;
    for (const urun of katalog) {
      if (!urun || typeof urun.kod !== 'string') continue;
      if (kodBicimle(urun.kod) === aday) return urun;
    }
    return null;
  };

  const dogrudan = eslesmeBul(hamTemiz);
  if (dogrudan) return dogrudan;

  const soyulmus = hamTemiz
    .replace(/^kodu?(?:\s*[:.]?\s*#+\s*|\s*[:.]\s*|\s+)/, '')
    .replace(/^#+\s*/, '')
    .replace(/\s+kodu?$/, '')
    .trim();

  if (!soyulmus) return null;
  return eslesmeBul(soyulmus);
}

/** Ürünün tükendi durumunda olup olmadığını belirler; durum parametresiyle sınanabilir. */
export function urunTukendiMi(urun, durum = null) {
  if (!urun || typeof urun !== 'object') return false;
  if (typeof durum === 'string') return durum === 'tukendi';
  if (durum && typeof durum === 'object') {
    const kod = typeof urun.kod === 'string' ? urun.kod.trim() : '';
    if (kod && Object.hasOwn(durum, kod)) {
      return durum[kod] === 'tukendi';
    }
  }
  return urun.durum === 'tukendi';
}

/** Tükenen ürün için kod ve ürün adını içeren WhatsApp soru metnini üretir. */
export function benzeriniSorMesaji(urun) {
  if (!urun || typeof urun !== 'object') return '';
  const kod = String(urun.kod ?? '').trim();
  if (!kod) return '';
  const ad = String(urun.ad ?? '').trim();
  const etiket = ad ? `${kod} — ${ad}` : kod;
  return `Merhaba, ${etiket} modeli tükenmiş; benzer modeller hakkında bilgi alabilir miyim?`;
}

/** Tükenen ürün için "Benzerini sor" WhatsApp bağlantısını üretir. */
export function benzeriniSorAdresi(urun, telefon = AYAR.telefon) {
  const mesaj = benzeriniSorMesaji(urun);
  const temizTel = String(telefon ?? AYAR.telefon ?? '').replace(/\D+/g, '');
  if (!mesaj || !temizTel) return '';
  return `https://wa.me/${temizTel}?text=${encodeURIComponent(mesaj)}`;
}

/** Satıştaki model için fiyat ve stok sorusunun WhatsApp bağlantısı. */
export function modelSorAdresi(urun, telefon = AYAR.telefon) {
  const mesaj = `Merhaba, ${urun.kod} — ${urun.ad} modeli için fiyat ve stok bilgisi alabilir miyim?`;
  return `https://wa.me/${String(telefon).replace(/\D+/g, '')}?text=${encodeURIComponent(mesaj)}`;
}

/** Aranan metni WhatsApp sorusuna girecek hale getirir: tek satır, en çok 60 karakter. */
function arananMetinTemizle(metin) {
  const tekSatir = String(metin ?? '')
    .replace(/[\p{Cf}\p{Cs}]/gu, '')
    .replace(/[\s\p{Cc}]+/gu, ' ')
    .trim();
  return [...tekSatir].slice(0, 60).join('').trim();
}

/** Katalogda bulunamayan kod ya da model için WhatsApp soru metnini üretir. */
export function koduSorMesaji(metin) {
  const aranan = arananMetinTemizle(metin);
  if (!aranan) return '';
  return `Merhaba, sitede "${aranan}" aradım ama bulamadım. Bu model var mı?`;
}

/** Katalogda bulunamayan kod ya da model için WhatsApp bağlantısını üretir. */
export function koduSorAdresi(metin, telefon = AYAR.telefon) {
  const mesaj = koduSorMesaji(metin);
  const temizTel = String(telefon ?? AYAR.telefon ?? '').replace(/\D+/g, '');
  if (!mesaj || !temizTel) return '';
  return `https://wa.me/${temizTel}?text=${encodeURIComponent(mesaj)}`;
}

/** Ürünün arayüzde kullanılacak tükenme ve benzerini sor bilgilerini döndürür. */
export function urunDurumBilgisi(urun, secenekler = {}) {
  const { durum = null, telefon = AYAR.telefon } =
    secenekler && typeof secenekler === 'object' ? secenekler : {};
  const tukendi = urunTukendiMi(urun, durum);
  if (!tukendi) {
    return {
      tukendi: false,
      eklemeDevreDisi: false,
      benzerMesaji: '',
      benzerAdresi: '',
    };
  }
  return {
    tukendi: true,
    eklemeDevreDisi: true,
    benzerMesaji: benzeriniSorMesaji(urun),
    benzerAdresi: benzeriniSorAdresi(urun, telefon),
  };
}
