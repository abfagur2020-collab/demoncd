// Kategori sayfaları (/k/<ad>/) ve yazdırılabilir katalog sayfası (/liste/) üreticileri.
import { KATALOG, KATEGORILER, renkBul } from '../src/urunler.js';
import {
  htmlKacis,
  jsonLdMetni,
  siteTabani,
  seriBilgisiYap,
  gorselBoyutuAl,
  adresMetniYap,
} from './sayfa-ortak.mjs';

export const KATEGORI_ADRES = {
  body: 'body',
  ust: 'bluz',
  alt: 'pantolon',
  esofman: 'esofman',
  tayt: 'tayt',
  takim: 'takim',
  battal: 'buyuk-beden',
};

const CSP_ICERIK =
  "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; font-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'";

export function doluKategoriler(katalog = KATALOG) {
  const liste = Array.isArray(katalog) ? katalog : [];
  return KATEGORILER.filter(
    (kat) => Object.hasOwn(KATEGORI_ADRES, kat.id) && liste.some((u) => u && u.kategori === kat.id),
  );
}

function urunKartiHtml(urun, { taban, yuklemeLazy }) {
  const kod = String(urun?.kod || '').trim();
  const ad = String(urun?.ad || '').trim();
  const fotoAd = String(urun?.foto || '').trim();
  const goreli = `urun/${fotoAd}-k.webp`;
  const boyut = gorselBoyutuAl(goreli, 300, 400);
  const kartHref = `${taban}u/${encodeURIComponent(kod)}/`;
  const gorselSrc = `${taban}urun/${encodeURIComponent(fotoAd)}-k.webp`;
  const gorselAlt = `${kod} — ${ad}`;
  const yuklemeEk = yuklemeLazy ? ' loading="lazy"' : '';

  const renkIdleri = Array.isArray(urun?.renkler) ? urun.renkler : [];
  const renkAdlari = renkIdleri.map((rId) => renkBul(rId)?.ad || String(rId));
  const seri = seriBilgisiYap(urun);
  const seriKutulariHtml = seri.kutular
    .map((beden) => `<span class="u-seri-kutu" aria-hidden="true">${htmlKacis(beden)}</span>`)
    .join('');

  const durumHtml =
    urun?.durum === 'tukendi' ? `<span class="u-kart-durum">Tükendi</span>` : '';
  const renklerHtml =
    renkAdlari.length > 0
      ? `<span class="u-kart-renkler">${htmlKacis(renkAdlari.join(', '))}</span>`
      : '';

  return (
    `          <li class="u-kart-oge">` +
    `<a class="u-kart" href="${htmlKacis(kartHref)}">` +
    `<img class="u-kart-foto" src="${htmlKacis(gorselSrc)}" alt="${htmlKacis(gorselAlt)}" width="${boyut.en}" height="${boyut.boy}"${yuklemeEk} decoding="async">` +
    `<span class="u-kart-govde">` +
    durumHtml +
    `<span class="u-kart-kod">${htmlKacis(kod)}</span>` +
    `<span class="u-kart-ad">${htmlKacis(ad)}</span>` +
    `<span class="u-seri u-seri--kucuk" role="img" aria-label="${htmlKacis(seri.ariaEtiket)}">` +
    `<span class="u-seri-kutular" aria-hidden="true">${seriKutulariHtml}</span>` +
    `<span class="u-seri-ozet" aria-hidden="true">${htmlKacis(seri.kisaEtiket)}</span>` +
    `</span>` +
    renklerHtml +
    `</span>` +
    `</a>` +
    `</li>`
  );
}

function sayfaKabuguYap({
  baslik,
  aciklama,
  sayfaAdresi,
  markaAdi,
  ogGorselTam,
  taban,
  jsonLdBloklari,
  govdeHtml,
  adresMetni,
  ekBetikler = [],
}) {
  const ldHtml = jsonLdBloklari
    .map((veri) => `    <script type="application/ld+json">\n${jsonLdMetni(veri)}\n    </script>`)
    .join('\n');

  const betikSatirlari = [
    `    <script src="${htmlKacis(taban)}u.js" defer></script>`,
    ...ekBetikler.map((dosya) => `    <script src="${htmlKacis(taban)}${htmlKacis(dosya)}" defer></script>`),
  ].join('\n');

  return (
    `<!doctype html>\n` +
    `<html lang="tr">\n` +
    `  <head>\n` +
    `    <meta charset="UTF-8">\n` +
    `    <meta name="viewport" content="width=device-width, initial-scale=1.0">\n` +
    `    <meta http-equiv="Content-Security-Policy" content="${CSP_ICERIK}">\n` +
    `    <title>${htmlKacis(baslik)}</title>\n` +
    `    <meta name="description" content="${htmlKacis(aciklama)}">\n` +
    `    <link rel="canonical" href="${htmlKacis(sayfaAdresi)}">\n` +
    `    <meta property="og:type" content="website">\n` +
    `    <meta property="og:locale" content="tr_TR">\n` +
    `    <meta property="og:site_name" content="${htmlKacis(markaAdi)}">\n` +
    `    <meta property="og:title" content="${htmlKacis(baslik)}">\n` +
    `    <meta property="og:description" content="${htmlKacis(aciklama)}">\n` +
    `    <meta property="og:url" content="${htmlKacis(sayfaAdresi)}">\n` +
    `    <meta property="og:image" content="${htmlKacis(ogGorselTam)}">\n` +
    `    <meta property="og:image:alt" content="${htmlKacis(baslik)}">\n` +
    `    <meta name="twitter:card" content="summary_large_image">\n` +
    `    <meta name="twitter:title" content="${htmlKacis(baslik)}">\n` +
    `    <meta name="twitter:description" content="${htmlKacis(aciklama)}">\n` +
    `    <meta name="twitter:image" content="${htmlKacis(ogGorselTam)}">\n` +
    `    <meta name="twitter:image:alt" content="${htmlKacis(baslik)}">\n` +
    `    <link rel="icon" type="image/svg+xml" href="${htmlKacis(taban)}logo.svg">\n` +
    `    <link rel="stylesheet" href="${htmlKacis(taban)}u.css">\n` +
    `${ldHtml}\n` +
    `  </head>\n` +
    `  <body>\n` +
    `    <header class="u-ust">\n` +
    `      <div class="u-kap u-kap--genis">\n` +
    `        <a class="u-marka" href="${htmlKacis(taban)}">${htmlKacis(markaAdi)}</a>\n` +
    `      </div>\n` +
    `    </header>\n` +
    `    <main class="u-kap u-kap--genis u-ana">\n` +
    `${govdeHtml}\n` +
    `    </main>\n` +
    `    <footer class="u-alt">\n` +
    `      <div class="u-kap u-kap--genis">\n` +
    (adresMetni ? `        <address class="u-adres">${htmlKacis(adresMetni)}</address>\n` : '') +
    `        <p class="u-not">Fiyat ve stok teyidi WhatsApp'tan yapılır.</p>\n` +
    `      </div>\n` +
    `    </footer>\n` +
    `${betikSatirlari}\n` +
    `  </body>\n` +
    `</html>\n`
  );
}

export function kategoriSayfasiYap(kategoriId, marka, { taban = '../../', katalog = KATALOG } = {}) {
  if (typeof kategoriId !== 'string' || !Object.hasOwn(KATEGORI_ADRES, kategoriId)) {
    throw new Error(`Bilinmeyen kategori: ${String(kategoriId)}`);
  }
  const kategori = KATEGORILER.find((k) => k.id === kategoriId);
  if (!kategori) {
    throw new Error(`Bilinmeyen kategori: ${kategoriId}`);
  }

  const liste = Array.isArray(katalog) ? katalog : [];
  const urunler = liste.filter((u) => u && u.kategori === kategori.id);
  if (urunler.length === 0) {
    throw new Error(`Boş kategori: ${kategori.id}`);
  }

  const markaAdi = String(marka?.ad || '').trim();
  const siteKok = siteTabani(marka);
  const adres = KATEGORI_ADRES[kategori.id];
  const sayfaAdresi = `${siteKok}/k/${encodeURIComponent(adres)}/`;
  const ogGorselTam = `${siteKok}/img/kapak-hero.jpg`;
  const baslik = `Toptan ${kategori.ad} Modelleri | ${markaAdi}`;
  const aciklama = `Toptan ${kategori.ad} modelleri (${urunler.length} model). Satış seri bazlıdır, fiyat ve stok teyidi WhatsApp'tan yapılır.`;

  const yolJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Ana sayfa',
        item: `${siteKok}/`,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: kategori.ad,
        item: sayfaAdresi,
      },
    ],
  };

  const listeJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `Toptan ${kategori.ad}`,
    url: sayfaAdresi,
    numberOfItems: urunler.length,
    itemListElement: urunler.map((u, indeks) => {
      const uKod = String(u.kod).trim();
      const uAd = String(u.ad || '').trim();
      return {
        '@type': 'ListItem',
        position: indeks + 1,
        name: uAd ? `${uKod} ${uAd}` : uKod,
        url: `${siteKok}/u/${encodeURIComponent(uKod)}/`,
      };
    }),
  };

  const kartlarHtml = urunler
    .map((urun, indeks) => urunKartiHtml(urun, { taban, yuklemeLazy: indeks >= 4 }))
    .join('\n');

  const waTaban = String(marka?.whatsapp || (marka?.telefon ? `https://wa.me/${marka.telefon}` : '')).replace(
    /\?.*$/,
    '',
  );
  const waMesaj = `Merhaba, ${kategori.ad} modelleriniz için fiyat ve stok bilgisi alabilir miyim?\n${sayfaAdresi}`;
  const waLink = `${waTaban}?text=${encodeURIComponent(waMesaj)}`;

  const digerKategoriler = doluKategoriler(liste).filter((k) => k.id !== kategori.id);
  const digerHtml =
    digerKategoriler.length > 0
      ? `\n      <nav class="u-diger-kat" aria-labelledby="u-diger-kat-baslik">\n` +
        `        <h2 id="u-diger-kat-baslik" class="u-bolum-baslik">Diğer kategoriler</h2>\n` +
        `        <ul class="u-diger-kat-liste">\n` +
        digerKategoriler
          .map((k) => {
            const adet = liste.filter((u) => u && u.kategori === k.id).length;
            const kLink = `${taban}k/${encodeURIComponent(KATEGORI_ADRES[k.id])}/`;
            return (
              `          <li class="u-diger-kat-oge">` +
              `<a class="u-diger-kat-bag" href="${htmlKacis(kLink)}">${htmlKacis(k.ad)} (${adet})</a>` +
              `</li>`
            );
          })
          .join('\n') +
        `\n        </ul>\n` +
        `      </nav>`
      : '';

  const govdeHtml =
    `      <nav class="u-yol" aria-label="Sayfa yolu">\n` +
    `        <ol class="u-yol-liste">\n` +
    `          <li class="u-yol-oge"><a class="u-yol-bag" href="${htmlKacis(taban)}">Ana sayfa</a></li>\n` +
    `          <li class="u-yol-oge"><span class="u-yol-ayir" aria-hidden="true">/</span><span class="u-yol-mevcut" aria-current="page">${htmlKacis(kategori.ad)}</span></li>\n` +
    `        </ol>\n` +
    `      </nav>\n` +
    `      <header class="u-sayfa-baslik">\n` +
    `        <h1 class="u-kat-baslik">Toptan ${htmlKacis(kategori.ad)}</h1>\n` +
    `        <p class="u-kat-ozet">${urunler.length} model. Satış seri bazlıdır, fiyat ve stok teyidi WhatsApp'tan yapılır.</p>\n` +
    `      </header>\n` +
    `      <ul class="u-kart-izgara">\n` +
    `${kartlarHtml}\n` +
    `      </ul>\n` +
    `      <div class="u-eylemler u-kat-eylemler">\n` +
    `        <a class="u-dugme u-dugme--ana" href="${htmlKacis(`${taban}#katalog`)}">Renk ve seri seç</a>\n` +
    `        <a class="u-dugme u-dugme--ikincil" href="${htmlKacis(waLink)}" rel="noopener noreferrer">WhatsApp'tan sor</a>\n` +
    `        <a class="u-dugme u-dugme--ikincil" href="${htmlKacis(`${taban}liste/`)}">Yazdırılabilir katalog</a>\n` +
    `      </div>${digerHtml}`;

  return sayfaKabuguYap({
    baslik,
    aciklama,
    sayfaAdresi,
    markaAdi,
    ogGorselTam,
    taban,
    jsonLdBloklari: [yolJsonLd, listeJsonLd],
    govdeHtml,
    adresMetni: adresMetniYap(marka),
  });
}

export function listeSayfasiYap(marka, { taban = '../', katalog = KATALOG } = {}) {
  const liste = Array.isArray(katalog) ? katalog : [];
  const kategoriler = doluKategoriler(liste);
  const markaAdi = String(marka?.ad || '').trim();
  const siteKok = siteTabani(marka);
  const sayfaAdresi = `${siteKok}/liste/`;
  const ogGorselTam = `${siteKok}/img/kapak-hero.jpg`;

  const gosterilenUrunler = kategoriler.flatMap((kat) => liste.filter((u) => u && u.kategori === kat.id));
  const baslik = `Toptan katalog | ${markaAdi}`;
  const aciklama = `${markaAdi} yazdırılabilir toptan giyim kataloğu (${gosterilenUrunler.length} model). Satış seri bazlıdır, fiyat ve stok teyidi WhatsApp'tan yapılır.`;

  const listeJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `${markaAdi} Toptan katalog`,
    url: sayfaAdresi,
    numberOfItems: gosterilenUrunler.length,
    itemListElement: gosterilenUrunler.map((u, indeks) => {
      const uKod = String(u.kod).trim();
      const uAd = String(u.ad || '').trim();
      return {
        '@type': 'ListItem',
        position: indeks + 1,
        name: uAd ? `${uKod} ${uAd}` : uKod,
        url: `${siteKok}/u/${encodeURIComponent(uKod)}/`,
      };
    }),
  };

  const telHam = String(marka?.telefon || marka?.telefonYazi || '').replace(/[^\d+]/g, '');
  const telHref = telHam ? `tel:+${telHam.replace(/^\+/, '')}` : '';
  const telMetin = String(marka?.telefonYazi || marka?.telefon || '').trim();
  const adresMetni = adresMetniYap(marka);

  const iletisimParcalari = [];
  if (telHref && telMetin) {
    iletisimParcalari.push(`<a class="u-liste-bag" href="${htmlKacis(telHref)}">${htmlKacis(telMetin)}</a>`);
  }
  if (adresMetni) {
    iletisimParcalari.push(`<span class="u-liste-adres">${htmlKacis(adresMetni)}</span>`);
  }
  if (siteKok) {
    iletisimParcalari.push(`<a class="u-liste-bag" href="${htmlKacis(`${siteKok}/`)}">${htmlKacis(siteKok)}</a>`);
  }

  let gorselSayaci = 0;
  const bolumlerHtml = kategoriler
    .map((kat) => {
      const katUrunleri = liste.filter((u) => u && u.kategori === kat.id);
      const kartlar = katUrunleri
        .map((urun) => {
          const yuklemeLazy = gorselSayaci >= 4;
          gorselSayaci += 1;
          return urunKartiHtml(urun, { taban, yuklemeLazy });
        })
        .join('\n');
      return (
        `      <section class="u-liste-bolum" aria-labelledby="kat-${htmlKacis(kat.id)}">\n` +
        `        <h2 id="kat-${htmlKacis(kat.id)}" class="u-liste-kat-baslik">${htmlKacis(kat.ad)}</h2>\n` +
        `        <ul class="u-kart-izgara">\n` +
        `${kartlar}\n` +
        `        </ul>\n` +
        `      </section>`
      );
    })
    .join('\n');

  const iletisimHtml =
    iletisimParcalari.length > 0
      ? `\n        <div class="u-liste-iletisim">\n          ${iletisimParcalari.join('\n          ')}\n        </div>`
      : '';

  const govdeHtml =
    `      <header class="u-liste-baslik">\n` +
    `        <div class="u-liste-baslik-ust">\n` +
    `          <div class="u-liste-baslik-metin">\n` +
    `            <h1 class="u-kat-baslik">Toptan katalog</h1>\n` +
    `            <p class="u-liste-marka">${htmlKacis(markaAdi)}</p>\n` +
    `          </div>\n` +
    `          <button type="button" id="liste-yazdir" class="u-dugme u-dugme--ana u-liste-yazdir" hidden>Yazdır / PDF kaydet</button>\n` +
    `        </div>${iletisimHtml}\n` +
    `        <p class="u-kat-ozet">${gosterilenUrunler.length} model. Satış seri bazlıdır, fiyat ve stok teyidi WhatsApp'tan yapılır.</p>\n` +
    `      </header>` +
    (bolumlerHtml ? `\n${bolumlerHtml}` : '');

  return sayfaKabuguYap({
    baslik,
    aciklama,
    sayfaAdresi,
    markaAdi,
    ogGorselTam,
    taban,
    jsonLdBloklari: [listeJsonLd],
    govdeHtml,
    adresMetni,
    ekBetikler: ['liste.js'],
  });
}
