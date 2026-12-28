// Ürün başı statik HTML sayfaları, site haritası ve geliştirme ara katmanı.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { KATALOG, renkBul } from '../src/urunler.js';
import { seriParca, seriYazi } from '../src/toptan.js';
import { renkFotoYolu, ogFotoYolu } from '../src/renkFoto.js';

const BEDEN_SIRASI = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL', '6XL'];
const PROJE_KOKU = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC_DIZINI = path.join(PROJE_KOKU, 'public');
const gorselBoyutOnbellek = new Map();

function htmlKacis(deger) {
  return String(deger ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function xmlKacis(deger) {
  return htmlKacis(deger).replace(/'/g, '&apos;');
}

function jsonLdMetni(veri) {
  return JSON.stringify(veri, null, 2)
    .replace(/&/g, '\\u0026')
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e');
}

function siteTabani(marka) {
  return String(marka?.siteAdresi || '').replace(/\/+$/, '');
}

function seriEki(sayi) {
  const n = Math.abs(Math.trunc(Number(sayi) || 0));
  const birler = n % 10;
  if (birler === 1 || birler === 2 || birler === 5 || birler === 7 || birler === 8) return "'li";
  if (birler === 3 || birler === 4) return "'lü";
  if (birler === 6) return "'lı";
  if (birler === 9) return "'lu";
  const onlar = n % 100;
  if (onlar === 10 || onlar === 30) return "'lu";
  if (onlar === 20 || onlar === 50 || onlar === 70 || onlar === 80) return "'li";
  if (onlar === 40 || onlar === 60 || onlar === 90) return "'lı";
  return "'lü";
}

function siraliSeriGirdileri(urun) {
  const seri = urun?.seri;
  if (!seri || typeof seri !== 'object') return [];
  const anahtarlar = Object.keys(seri);
  const sirali = [
    ...BEDEN_SIRASI.filter((b) => Object.hasOwn(seri, b)),
    ...anahtarlar.filter((b) => !BEDEN_SIRASI.includes(b)),
  ];
  const sonuc = [];
  for (const beden of sirali) {
    const sayi = Math.trunc(Number(seri[beden]));
    if (Number.isFinite(sayi) && sayi > 0) {
      sonuc.push([beden, sayi]);
    }
  }
  return sonuc;
}

function seriBilgisiYap(urun) {
  const girdiler = siraliSeriGirdileri(urun);
  const kutular = [];
  const ozetParcalar = [];
  for (const [beden, adet] of girdiler) {
    ozetParcalar.push(`${beden} ${adet}`);
    for (let i = 0; i < adet; i += 1) {
      kutular.push(beden);
    }
  }
  const toplam = seriParca(urun);
  const kisaEtiket = `${toplam}${seriEki(toplam)} seri`;
  const ariaEtiket = ozetParcalar.length > 0 ? `${kisaEtiket}: ${ozetParcalar.join(', ')}` : kisaEtiket;
  return { kutular, kisaEtiket, ariaEtiket, toplam };
}

function webpBoyutCoz(buf) {
  if (!buf || buf.length < 30) return null;
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP') {
    return null;
  }
  const tur = buf.toString('ascii', 12, 16);
  if (tur === 'VP8 ' && buf[23] === 0x9d && buf[24] === 0x01 && buf[25] === 0x2a) {
    return {
      en: buf.readUInt16LE(26) & 0x3fff,
      boy: buf.readUInt16LE(28) & 0x3fff,
    };
  }
  if (tur === 'VP8L' && buf[20] === 0x2f) {
    const bitler = buf.readUInt32LE(21);
    return {
      en: (bitler & 0x3fff) + 1,
      boy: ((bitler >>> 14) & 0x3fff) + 1,
    };
  }
  if (tur === 'VP8X') {
    return {
      en: buf.readUIntLE(24, 3) + 1,
      boy: buf.readUIntLE(27, 3) + 1,
    };
  }
  return null;
}

function gorselBoyutuAl(goreliYol, yedekEn = 600, yedekBoy = 800) {
  if (gorselBoyutOnbellek.has(goreliYol)) {
    return gorselBoyutOnbellek.get(goreliYol);
  }
  const tamYol = path.join(PUBLIC_DIZINI, goreliYol);
  let sonuc = { en: yedekEn, boy: yedekBoy };
  try {
    if (fs.existsSync(tamYol)) {
      const fd = fs.openSync(tamYol, 'r');
      try {
        const buf = Buffer.alloc(32);
        const okunan = fs.readSync(fd, buf, 0, 32, 0);
        const cozulmus = webpBoyutCoz(buf.subarray(0, okunan));
        if (cozulmus && cozulmus.en > 0 && cozulmus.boy > 0) {
          sonuc = cozulmus;
        }
      } finally {
        fs.closeSync(fd);
      }
    }
  } catch {
    // yedek boyutu koru
  }
  gorselBoyutOnbellek.set(goreliYol, sonuc);
  return sonuc;
}

function guvenliRenkSinifi(renkId) {
  return String(renkId || '').replace(/[^a-z0-9-]/gi, '');
}

function renkKaresiHtml(renkId, renk) {
  const sinif = guvenliRenkSinifi(renkId);
  if (renk && renk.hex2 && sinif) {
    return (
      `<span class="u-renk-kare u-renk-kare--cift" aria-hidden="true">` +
      `<span class="u-renk-yari u-renk--${sinif}-1"></span>` +
      `<span class="u-renk-yari u-renk--${sinif}-2"></span>` +
      `</span>`
    );
  }
  const ekSinif = sinif ? ` u-renk--${sinif}` : '';
  return `<span class="u-renk-kare${ekSinif}" aria-hidden="true"></span>`;
}

function adresMetniYap(marka) {
  const sokak = String(marka?.adres?.sokak || '').trim();
  const ilce = String(marka?.adres?.ilce || '').trim();
  const il = String(marka?.adres?.il || '').trim();
  const sehir = [ilce, il].filter(Boolean).join(' / ');
  return [sokak, sehir].filter(Boolean).join(', ');
}

export function urunSayfasiYap(urun, marka, { taban = '../../', katalog = KATALOG } = {}) {
  if (!urun || typeof urun !== 'object' || typeof urun.kod !== 'string' || !urun.kod.trim()) {
    throw new Error('Geçersiz ürün verisi');
  }

  const kod = String(urun.kod).trim();
  const ad = String(urun.ad || '').trim();
  const markaAdi = String(marka?.ad || '').trim();
  const siteKok = siteTabani(marka);
  const kodUrl = encodeURIComponent(kod);
  const sayfaAdresi = `${siteKok}/u/${kodUrl}/`;

  const renkIdleri = Array.isArray(urun.renkler) ? urun.renkler : [];
  const renkAdlari = renkIdleri.map((rId) => renkBul(rId)?.ad || String(rId));
  const seri = seriBilgisiYap(urun);
  const seriDagilim = seriYazi(urun);

  const baslik = `${kod} ${ad} | ${markaAdi} toptan`;
  const metaAciklamaParcalari = [`${kod} ${ad}`];
  if (renkAdlari.length > 0) metaAciklamaParcalari.push(`Renkler: ${renkAdlari.join(', ')}`);
  if (seriDagilim) metaAciklamaParcalari.push(`${seri.kisaEtiket} (${seriDagilim})`);
  const metaAciklama = `${metaAciklamaParcalari.join('. ')}.`;

  const ogYol = ogFotoYolu(urun) || `urun/og/${kod}.jpg`;
  const ogYolKodlu = ogYol.replace(/[^/]+$/, (dosya) => encodeURIComponent(dosya));
  const ogGorselTam = `${siteKok}/${ogYolKodlu}`;
  const fotoAd = String(urun.foto || '').trim();
  const anaGorselGoreli = `urun/${fotoAd}.webp`;
  const anaGorselUrl = `${taban}urun/${encodeURIComponent(fotoAd)}.webp`;
  const anaBoyut = gorselBoyutuAl(anaGorselGoreli, 600, 800);
  const gorselAlt = `${kod} — ${ad}`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: `${kod} ${ad}`,
    sku: kod,
    url: sayfaAdresi,
    image: [`${siteKok}/urun/${encodeURIComponent(fotoAd)}.webp`, ogGorselTam],
    description: urun.aciklama ? `${urun.aciklama} ${metaAciklama}` : metaAciklama,
    brand: {
      '@type': 'Brand',
      name: markaAdi,
    },
    color: renkAdlari,
  };

  const seriKutulariHtml = seri.kutular
    .map((beden) => `<span class="u-seri-kutu" aria-hidden="true">${htmlKacis(beden)}</span>`)
    .join('');

  const renklerHtml = renkIdleri
    .map((rId) => {
      const renk = renkBul(rId);
      const renkAd = renk ? renk.ad : String(rId);
      const kirpmaYolu = renkFotoYolu(urun, rId);
      if (kirpmaYolu) {
        const boyut = gorselBoyutuAl(kirpmaYolu, 300, 400);
        const kodluKirpma = kirpmaYolu
          .split('/')
          .map((p) => encodeURIComponent(p))
          .join('/');
        return (
          `<li class="u-renk-oge">` +
          `<img class="u-renk-foto" src="${htmlKacis(taban + kodluKirpma)}" alt="${htmlKacis(`${kod} ${renkAd}`)}" width="${boyut.en}" height="${boyut.boy}" loading="lazy" decoding="async">` +
          `<span class="u-renk-ad">${htmlKacis(renkAd)}</span>` +
          `</li>`
        );
      }
      return (
        `<li class="u-renk-oge u-renk-oge--eksik">` +
        `<div class="u-renk-eksik">` +
        renkKaresiHtml(rId, renk) +
        `<span class="u-renk-yok">fotoğraf yok</span>` +
        `</div>` +
        `<span class="u-renk-ad">${htmlKacis(renkAd)}</span>` +
        `</li>`
      );
    })
    .join('\n          ');

  const katalogLink = `${taban}#katalog?urun=${kodUrl}`;
  const waTaban = String(marka?.whatsapp || (marka?.telefon ? `https://wa.me/${marka.telefon}` : '')).replace(
    /\?.*$/,
    '',
  );
  const waMesaj = `Merhaba, ${kod} — ${ad} modeli için fiyat ve stok bilgisi alabilir miyim?\n${sayfaAdresi}`;
  const waLink = `${waTaban}?text=${encodeURIComponent(waMesaj)}`;
  const tgLink = String(urun.kanal || marka?.telegram || '').trim();

  const liste = Array.isArray(katalog) ? katalog : KATALOG;
  const benzerler = liste
    .filter((x) => x && x.kategori === urun.kategori && x.kod !== urun.kod)
    .slice(0, 4);

  const benzerBolumuHtml =
    benzerler.length > 0
      ? `\n      <section class="u-benzer" aria-labelledby="u-benzer-baslik">\n` +
        `        <h2 id="u-benzer-baslik" class="u-bolum-baslik">Aynı kategoriden diğer modeller</h2>\n` +
        `        <ul class="u-benzer-liste">\n` +
        benzerler
          .map((b) => {
            const bKod = String(b.kod);
            const bFoto = String(b.foto || '');
            const bGoreli = `urun/${bFoto}-k.webp`;
            const bBoyut = gorselBoyutuAl(bGoreli, 300, 400);
            const bLink = `${taban}u/${encodeURIComponent(bKod)}/`;
            const bGorsel = `${taban}urun/${encodeURIComponent(bFoto)}-k.webp`;
            return (
              `          <li class="u-benzer-oge">` +
              `<a class="u-benzer-kart" href="${htmlKacis(bLink)}">` +
              `<img class="u-benzer-foto" src="${htmlKacis(bGorsel)}" alt="${htmlKacis(`${bKod} — ${b.ad || ''}`)}" width="${bBoyut.en}" height="${bBoyut.boy}" loading="lazy" decoding="async">` +
              `<span class="u-benzer-kod">${htmlKacis(bKod)}</span>` +
              `</a>` +
              `</li>`
            );
          })
          .join('\n') +
        `\n        </ul>\n` +
        `      </section>`
      : '';

  const adresMetni = adresMetniYap(marka);
  const aciklamaHtml = urun.aciklama
    ? `\n          <p class="u-aciklama">${htmlKacis(urun.aciklama)}</p>`
    : '';
  const telegramHtml = tgLink
    ? `\n            <a class="u-dugme u-dugme--ikincil" href="${htmlKacis(tgLink)}" rel="noopener noreferrer">Telegram'da gör</a>`
    : '';

  return (
    `<!doctype html>\n` +
    `<html lang="tr">\n` +
    `  <head>\n` +
    `    <meta charset="UTF-8">\n` +
    `    <meta name="viewport" content="width=device-width, initial-scale=1.0">\n` +
    `    <meta http-equiv="Content-Security-Policy" content="default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; font-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'">\n` +
    `    <title>${htmlKacis(baslik)}</title>\n` +
    `    <meta name="description" content="${htmlKacis(metaAciklama)}">\n` +
    `    <link rel="canonical" href="${htmlKacis(sayfaAdresi)}">\n` +
    `    <meta property="og:type" content="product">\n` +
    `    <meta property="og:locale" content="tr_TR">\n` +
    `    <meta property="og:site_name" content="${htmlKacis(markaAdi)}">\n` +
    `    <meta property="og:title" content="${htmlKacis(baslik)}">\n` +
    `    <meta property="og:description" content="${htmlKacis(metaAciklama)}">\n` +
    `    <meta property="og:url" content="${htmlKacis(sayfaAdresi)}">\n` +
    `    <meta property="og:image" content="${htmlKacis(ogGorselTam)}">\n` +
    `    <meta property="og:image:width" content="1200">\n` +
    `    <meta property="og:image:height" content="630">\n` +
    `    <meta property="og:image:alt" content="${htmlKacis(gorselAlt)}">\n` +
    `    <meta name="twitter:card" content="summary_large_image">\n` +
    `    <meta name="twitter:title" content="${htmlKacis(baslik)}">\n` +
    `    <meta name="twitter:description" content="${htmlKacis(metaAciklama)}">\n` +
    `    <meta name="twitter:image" content="${htmlKacis(ogGorselTam)}">\n` +
    `    <meta name="twitter:image:alt" content="${htmlKacis(gorselAlt)}">\n` +
    `    <link rel="icon" type="image/svg+xml" href="${htmlKacis(taban)}logo.svg">\n` +
    `    <link rel="stylesheet" href="${htmlKacis(taban)}u.css">\n` +
    `    <script type="application/ld+json">\n${jsonLdMetni(jsonLd)}\n    </script>\n` +
    `  </head>\n` +
    `  <body>\n` +
    `    <header class="u-ust">\n` +
    `      <div class="u-kap">\n` +
    `        <a class="u-marka" href="${htmlKacis(taban)}">${htmlKacis(markaAdi)}</a>\n` +
    `      </div>\n` +
    `    </header>\n` +
    `    <main class="u-kap u-ana">\n` +
    `      <div class="u-urun">\n` +
    `        <figure class="u-gorsel-kutu">\n` +
    `          <img class="u-gorsel" src="${htmlKacis(anaGorselUrl)}" alt="${htmlKacis(gorselAlt)}" width="${anaBoyut.en}" height="${anaBoyut.boy}" fetchpriority="high" decoding="async">\n` +
    `        </figure>\n` +
    `        <div class="u-bilgi">\n` +
    `          <h1 class="u-baslik">\n` +
    `            <span class="u-kod">${htmlKacis(kod)}</span>\n` +
    `            <span class="u-ad">${htmlKacis(ad)}</span>\n` +
    `          </h1>${aciklamaHtml}\n` +
    `          <div class="u-seri" role="img" aria-label="${htmlKacis(seri.ariaEtiket)}">\n` +
    `            <div class="u-seri-kutular" aria-hidden="true">${seriKutulariHtml}</div>\n` +
    `            <span class="u-seri-ozet" aria-hidden="true">${htmlKacis(seri.kisaEtiket)}</span>\n` +
    `          </div>\n` +
    `          <section class="u-renkler-bolum" aria-labelledby="u-renkler-baslik">\n` +
    `            <h2 id="u-renkler-baslik" class="u-bolum-baslik">Renkler (${renkIdleri.length})</h2>\n` +
    `            <ul class="u-renk-liste">\n` +
    `          ${renklerHtml}\n` +
    `            </ul>\n` +
    `          </section>\n` +
    `          <div class="u-eylemler">\n` +
    `            <a class="u-dugme u-dugme--ana" href="${htmlKacis(katalogLink)}">Renk ve seri seç</a>\n` +
    `            <a class="u-dugme u-dugme--ikincil" href="${htmlKacis(waLink)}" rel="noopener noreferrer">WhatsApp'tan sor</a>${telegramHtml}\n` +
    `          </div>\n` +
    `        </div>\n` +
    `      </div>${benzerBolumuHtml}\n` +
    `    </main>\n` +
    `    <footer class="u-alt">\n` +
    `      <div class="u-kap">\n` +
    (adresMetni ? `        <address class="u-adres">${htmlKacis(adresMetni)}</address>\n` : '') +
    `        <p class="u-not">Fiyat ve stok teyidi WhatsApp'tan yapılır.</p>\n` +
    `      </div>\n` +
    `    </footer>\n` +
    `    <script src="${htmlKacis(taban)}u.js" defer></script>\n` +
    `  </body>\n` +
    `</html>\n`
  );
}

export function sitemapYap(katalog, marka) {
  const siteKok = siteTabani(marka);
  const liste = Array.isArray(katalog) ? katalog : [];
  const adresler = [
    `${siteKok}/`,
    ...liste.map((u) => `${siteKok}/u/${encodeURIComponent(String(u.kod).trim())}/`),
  ];

  const satirlar = adresler.map((adres) => `  <url>\n    <loc>${xmlKacis(adres)}</loc>\n  </url>`);

  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    `${satirlar.join('\n')}\n` +
    `</urlset>\n`
  );
}

function istektenYolVeSorguCoz(hamUrl) {
  const metin = String(hamUrl || '/');
  const diyez = metin.indexOf('#');
  const diyezsiz = diyez >= 0 ? metin.slice(0, diyez) : metin;
  const soru = diyezsiz.indexOf('?');
  if (soru >= 0) {
    return { yol: diyezsiz.slice(0, soru), sorgu: diyezsiz.slice(soru) };
  }
  return { yol: diyezsiz, sorgu: '' };
}

function araKatmanYap(marka, katalog = KATALOG) {
  const kodHaritasi = new Map();
  for (const urun of katalog) {
    kodHaritasi.set(String(urun.kod), urun);
  }

  return function urunSayfasiAraKatmani(req, res, next) {
    const metot = String(req?.method || 'GET').toUpperCase();
    if (metot !== 'GET' && metot !== 'HEAD') {
      next();
      return;
    }

    const { yol, sorgu } = istektenYolVeSorguCoz(req?.url);
    if (!yol.startsWith('/u/')) {
      next();
      return;
    }

    const eslesme = yol.match(/^\/u\/([^/]+)(\/?)$/);
    if (!eslesme) {
      res.statusCode = 404;
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.end(metot === 'HEAD' ? '' : 'Bulunamadı');
      return;
    }

    let kod;
    try {
      kod = decodeURIComponent(eslesme[1]);
    } catch {
      res.statusCode = 404;
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.end(metot === 'HEAD' ? '' : 'Bulunamadı');
      return;
    }

    const urun = kodHaritasi.get(kod);
    if (!urun) {
      res.statusCode = 404;
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.end(metot === 'HEAD' ? '' : 'Bulunamadı');
      return;
    }

    const egikCizgiVar = eslesme[2] === '/';
    if (!egikCizgiVar) {
      res.statusCode = 302;
      res.setHeader('Location', `/u/${encodeURIComponent(urun.kod)}/${sorgu}`);
      res.end();
      return;
    }

    const html = urunSayfasiYap(urun, marka, { taban: '../../', katalog });
    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end(metot === 'HEAD' ? '' : html);
  };
}

export default function urunSayfalariEklentisi(marka) {
  let ciktiDizini = '';
  let derlemeMi = false;

  return {
    name: 'ncd-urun-sayfalari',
    configResolved(config) {
      derlemeMi = config.command === 'build';
      ciktiDizini = path.resolve(config.root, config.build.outDir);
    },
    configureServer(server) {
      server.middlewares.use(araKatmanYap(marka, KATALOG));
    },
    closeBundle() {
      if (!derlemeMi || !ciktiDizini || !fs.existsSync(ciktiDizini)) return;
      for (const urun of KATALOG) {
        const hedefDizin = path.join(ciktiDizini, 'u', String(urun.kod));
        fs.mkdirSync(hedefDizin, { recursive: true });
        const html = urunSayfasiYap(urun, marka, { taban: '../../', katalog: KATALOG });
        fs.writeFileSync(path.join(hedefDizin, 'index.html'), html, 'utf8');
      }
      fs.writeFileSync(path.join(ciktiDizini, 'sitemap.xml'), sitemapYap(KATALOG, marka), 'utf8');
    },
  };
}
