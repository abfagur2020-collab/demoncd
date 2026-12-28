// Vite marka eklentisi — HTML yer tutucuları, JSON-LD ve derleme statiklerini üretir.
import fs from 'node:fs';
import path from 'node:path';
import { KATALOG } from '../src/urunler.js';

function htmlKacis(deger) {
  return String(deger)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function jsonKacis(deger) {
  return JSON.stringify(String(deger)).slice(1, -1).replace(/</g, '\\u003c');
}

function degerKacir(deger, kacis) {
  if (kacis === 'html') return htmlKacis(deger);
  if (kacis === 'json') return jsonKacis(deger);
  if (kacis === 'yok') return String(deger);
  throw new Error(`Geçersiz kaçış modu: ${kacis}`);
}

function markaYolOku(marka, yol) {
  const parcalar = yol.split('.');
  let mevcut = marka;
  for (const parca of parcalar) {
    if (
      mevcut === null ||
      mevcut === undefined ||
      typeof mevcut !== 'object' ||
      !Object.prototype.hasOwnProperty.call(mevcut, parca)
    ) {
      throw new Error(`Bilinmeyen marka anahtarı: MARKA.${yol}`);
    }
    mevcut = mevcut[parca];
  }
  if (mevcut === null || mevcut === undefined || typeof mevcut === 'object') {
    throw new Error(`Bilinmeyen marka anahtarı: MARKA.${yol}`);
  }
  return mevcut;
}

const YASAL_ALANLAR = [
  ['unvan', 'Unvan'],
  ['mersis', 'MERSİS No'],
  ['vergiNo', 'Vergi No'],
  ['kep', 'KEP Adresi'],
  ['eposta', 'E-posta'],
];

export function markaYasalHtmlUret(marka) {
  const yasal = marka?.yasal;
  if (!yasal || typeof yasal !== 'object') return '';

  const satirlar = [];
  for (const [anahtar, etiket] of YASAL_ALANLAR) {
    const ham = yasal[anahtar];
    if (ham === null || ham === undefined) continue;
    const deger = String(ham).trim();
    if (!deger) continue;
    satirlar.push(`  <dt>${htmlKacis(etiket)}</dt>\n  <dd>${htmlKacis(deger)}</dd>`);
  }

  if (satirlar.length === 0) return '';
  return `<dl class="u-yasal">\n${satirlar.join('\n')}\n</dl>`;
}

export function markaMetniUygula(metin, marka, { kacis = 'html' } = {}) {
  return String(metin).replace(/%MARKA\.([A-Za-z0-9_.]+)%/g, (_, yol) => {
    const deger = markaYolOku(marka, yol);
    return degerKacir(deger, kacis);
  });
}

function siteTabani(marka) {
  return String(marka?.siteAdresi || '').replace(/\/+$/, '');
}

function aciklamaMetni(marka, urunSayisi) {
  return String(marka?.aciklama || '').replace(/%URUN_SAYISI%/g, String(urunSayisi));
}

function jsonLdUret(marka, urunSayisi) {
  const taban = siteTabani(marka);
  const veri = {
    '@context': 'https://schema.org',
    '@type': ['ClothingStore', 'WholesaleStore'],
    name: marka.ad,
    url: `${taban}/`,
    image: `${taban}/img/kapak-hero.jpg`,
    logo: `${taban}/logo.svg`,
    description: aciklamaMetni(marka, urunSayisi),
    telephone: marka.telefon ? `+${marka.telefon}` : '',
    address: {
      '@type': 'PostalAddress',
      streetAddress: marka.adres?.sokak || '',
      addressLocality: marka.adres?.ilce || '',
      addressRegion: marka.adres?.il || '',
      postalCode: marka.adres?.postaKodu || '',
      addressCountry: marka.adres?.ulke || '',
    },
    hasMap: marka.harita || '',
    sameAs: [marka.instagram, marka.telegram].filter(Boolean),
  };

  if (marka.yasal?.unvan) veri.legalName = marka.yasal.unvan;
  if (marka.yasal?.eposta) veri.email = marka.yasal.eposta;

  return JSON.stringify(veri, null, 2).replace(/</g, '\\u003c');
}

function manifestUret(marka, urunSayisi) {
  return JSON.stringify(
    {
      name: `${marka.ad} · Toptan Kadın Giyim`,
      short_name: marka.kisaAd,
      description: aciklamaMetni(marka, urunSayisi),
      start_url: './',
      scope: './',
      display: 'standalone',
      theme_color: '#FFFFFF',
      background_color: '#FFFFFF',
      lang: 'tr',
      icons: [
        {
          src: './img/kapak-hero.jpg',
          sizes: '1344x756',
          type: 'image/jpeg',
          purpose: 'any',
        },
      ],
    },
    null,
    2,
  );
}

function robotsUret(marka) {
  const taban = siteTabani(marka);
  return `User-agent: *\nAllow: /\n\nSitemap: ${taban}/sitemap.xml\n`;
}

export default function markaEklentisi(marka) {
  const urunSayisi = KATALOG.length;
  let ciktiDizini = '';
  let derlemeMi = false;

  return {
    name: 'ncd-marka',
    configResolved(config) {
      derlemeMi = config.command === 'build';
      ciktiDizini = path.resolve(config.root, config.build.outDir);
    },
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        let sonuc = String(html).replace(/%MARKA_JSONLD%/g, () => jsonLdUret(marka, urunSayisi));
        sonuc = markaMetniUygula(sonuc, marka, { kacis: 'html' });
        sonuc = sonuc.replace(/%URUN_SAYISI%/g, String(urunSayisi));
        sonuc = sonuc.replace(/%MARKA_YASAL%/g, () => markaYasalHtmlUret(marka));
        return sonuc;
      },
    },
    closeBundle() {
      if (!derlemeMi || !ciktiDizini || !fs.existsSync(ciktiDizini)) return;
      fs.writeFileSync(path.join(ciktiDizini, 'manifest.json'), `${manifestUret(marka, urunSayisi)}\n`, 'utf8');
      fs.writeFileSync(path.join(ciktiDizini, 'robots.txt'), robotsUret(marka), 'utf8');
    },
  };
}
