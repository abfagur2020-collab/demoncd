const HARFLER = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const FIS_NO_DESEN = /^[A-Z]{2,5}-\d{6}-[2-9A-HJKMNP-Z]{4}$/;
const ONEK_DESEN = /^[A-Z]{2,5}$/;

export function fisNoGecerli(metin) {
  return typeof metin === 'string' && FIS_NO_DESEN.test(metin);
}

export function fisNoUret(tarih = new Date(), rastgele = Math.random, onEk = 'NCD') {
  const d = tarih instanceof Date && !Number.isNaN(tarih.getTime()) ? tarih : new Date();
  const yil = String(d.getFullYear() % 100).padStart(2, '0');
  const ay = String(d.getMonth() + 1).padStart(2, '0');
  const gun = String(d.getDate()).padStart(2, '0');

  const temizOnEk =
    typeof onEk === 'string' && ONEK_DESEN.test(onEk.trim().toUpperCase())
      ? onEk.trim().toUpperCase()
      : 'NCD';

  const rng = typeof rastgele === 'function' ? rastgele : Math.random;
  let kod = '';
  for (let i = 0; i < 4; i += 1) {
    const ham = Number(rng());
    const deger = Number.isFinite(ham) ? Math.max(0, ham) : 0;
    const indeks = Math.min(HARFLER.length - 1, Math.floor(deger * HARFLER.length));
    kod += HARFLER[indeks];
  }

  return `${temizOnEk}-${yil}${ay}${gun}-${kod}`;
}
