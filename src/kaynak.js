// Ziyaretçi kaynağı çözme/saklama ve son gelen ürünleri sıralama.

const KAYNAK_ANAHTAR = 'ncd-kaynak';

const KAYNAK_ESLEME = {
  ig: 'Instagram',
  instagram: 'Instagram',
  tg: 'Telegram',
  telegram: 'Telegram',
  wa: 'WhatsApp',
  whatsapp: 'WhatsApp',
};

const TERS_ESLEME = {
  instagram: 'ig',
  telegram: 'tg',
  whatsapp: 'wa',
};

const GECERLI_KAYNAKLAR = new Set(['Instagram', 'Telegram', 'WhatsApp']);
const TARIH_DESEN = /^\d{4}-\d{2}-\d{2}$/;

function sorgudanCoz(sorgu) {
  if (!sorgu) return '';
  let parametreler;
  try {
    parametreler = new URLSearchParams(sorgu);
  } catch {
    return '';
  }
  const adaylar = [parametreler.get('k'), parametreler.get('utm_source')];
  for (const ham of adaylar) {
    if (typeof ham !== 'string') continue;
    const temiz = ham.trim().toLowerCase();
    if (Object.hasOwn(KAYNAK_ESLEME, temiz)) {
      return KAYNAK_ESLEME[temiz];
    }
  }
  return '';
}

/** Adresteki `?` veya `#` içi sorgudan kaynak adını çözer. */
export function kaynakCoz(adres) {
  if (typeof adres !== 'string' || !adres.trim()) return '';
  const hashIndeks = adres.indexOf('#');
  const anaKisim = hashIndeks >= 0 ? adres.slice(0, hashIndeks) : adres;
  const hashKisim = hashIndeks >= 0 ? adres.slice(hashIndeks + 1) : '';

  const anaSoru = anaKisim.indexOf('?');
  if (anaSoru >= 0) {
    const bulunan = sorgudanCoz(anaKisim.slice(anaSoru + 1));
    if (bulunan) return bulunan;
  }

  const hashSoru = hashKisim.indexOf('?');
  if (hashSoru >= 0) {
    const bulunan = sorgudanCoz(hashKisim.slice(hashSoru + 1));
    if (bulunan) return bulunan;
  }

  return '';
}

/** Kaynak adının kısa kodunu döndürür ('Instagram' -> 'ig'). */
export function kaynakKod(ad) {
  if (typeof ad !== 'string') return '';
  const temiz = ad.trim().toLowerCase();
  return Object.hasOwn(TERS_ESLEME, temiz) ? TERS_ESLEME[temiz] : '';
}

/** Yeni kaynak varsa depolamaya yazar ve geçerli kaynağı döndürür. */
export function kaynakTut(depolama, adres) {
  const yeni = kaynakCoz(adres);
  if (yeni) {
    try {
      depolama?.setItem?.(KAYNAK_ANAHTAR, yeni);
    } catch {
      // Depolama kapalıysa veya doluysa sessizce devam et.
    }
    return yeni;
  }

  try {
    const kayitli = depolama?.getItem?.(KAYNAK_ANAHTAR);
    if (typeof kayitli === 'string' && GECERLI_KAYNAKLAR.has(kayitli)) {
      return kayitli;
    }
  } catch {
    // Depolama erişim hatasında boş dön.
  }
  return '';
}

/** Tarayıcıda geçerli oturum kaynağını günceller ve döndürür; tarayıcı dışında ''. */
export function gecerliKaynak() {
  const konum = globalThis.location ?? globalThis.window?.location;
  if (!konum || typeof konum.href !== 'string') return '';
  let depolama;
  try {
    depolama = globalThis.sessionStorage ?? globalThis.window?.sessionStorage ?? null;
  } catch {
    depolama = null;
  }
  return kaynakTut(depolama, konum.href);
}

function eklenmeTarihi(urun) {
  if (!urun || typeof urun.eklenme !== 'string') return '';
  const temiz = urun.eklenme.trim();
  return TARIH_DESEN.test(temiz) ? temiz : '';
}

function fotoNumarasi(urun) {
  if (!urun) return -Infinity;
  const sayi = Number(urun.foto);
  return Number.isFinite(sayi) ? sayi : -Infinity;
}

/** Tükendi olmayan ürünleri önce eklenme tarihine, sonra foto numarasına göre azalan sıralar. */
export function sonGelenler(katalog, n = 8) {
  if (!Array.isArray(katalog)) return [];
  const sinir = Number.isFinite(Number(n)) ? Math.trunc(Number(n)) : 8;
  if (sinir <= 0) return [];

  const uygun = katalog.filter(
    (u) => u && typeof u === 'object' && u.durum !== 'tukendi'
  );

  uygun.sort((a, b) => {
    const aTarih = eklenmeTarihi(a);
    const bTarih = eklenmeTarihi(b);
    if (aTarih && !bTarih) return -1;
    if (!aTarih && bTarih) return 1;
    if (aTarih && bTarih && aTarih !== bTarih) {
      return bTarih.localeCompare(aTarih);
    }
    return fotoNumarasi(b) - fotoNumarasi(a);
  });

  return uygun.slice(0, sinir);
}
