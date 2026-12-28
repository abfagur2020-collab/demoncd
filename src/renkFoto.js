import veri from './veri/renk-foto.json' with { type: 'json' };

/** Ürünün seçilen rengi için kırpılmış fotoğraf yolunu döndürür; yoksa null. */
export function renkFotoYolu(urun, renkId) {
  if (!urun || typeof urun !== 'object') return null;
  if (typeof urun.kod !== 'string' || !urun.kod) return null;
  if (typeof renkId !== 'string' || !renkId) return null;
  if (!Object.hasOwn(veri, urun.kod)) return null;
  const renkler = veri[urun.kod];
  if (!Array.isArray(renkler) || !renkler.includes(renkId)) return null;
  return `urun/r/${urun.kod}--${renkId}.webp`;
}

/** Ürünün Open Graph paylaşım fotoğrafı yolunu döndürür; geçersizse null. */
export function ogFotoYolu(urun) {
  if (!urun || typeof urun !== 'object') return null;
  if (typeof urun.kod !== 'string' || !urun.kod.trim()) return null;
  return `urun/og/${urun.kod}.jpg`;
}

/** Ürün detayına göre 3:4 kırpmanın dikey konumunu belirler: 'ust' | 'alt' | 'orta'. */
export function kirpmaKonumu(urun) {
  const detay = urun && typeof urun === 'object' ? urun.detay : null;
  if (!detay || typeof detay !== 'object') return 'ust';
  const yaka = Boolean(detay.yaka);
  const paca = Boolean(detay.paca);
  const bel = Boolean(detay.bel);
  if (yaka && paca) return 'orta';
  if (!yaka && (paca || bel)) return 'alt';
  return 'ust';
}
