import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { MARKA } from '../marka.config.js';
import { KATALOG, TEMEL_KATALOG, urunBul } from '../src/urunler.js';
import { DIL_SECENEKLERI, SOZLUKLER, dilAyarla, t } from '../src/i18n.js';
import { doluKategoriler } from '../tools/katalog-sayfalari.mjs';
import urunSayfalariEklentisi, {
  urunSayfasiYap,
  sitemapYap,
} from '../tools/vite-urun-sayfalari.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BEKLENEN_CSP =
  "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; font-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'";

test('katalogdaki her ürün için sayfa üretilir; meta, CSP, JSON-LD (offers yok) ve içerik sırası doğrudur', () => {
  assert.equal(TEMEL_KATALOG.length, 54);
  assert.ok(KATALOG.length >= TEMEL_KATALOG.length);

  for (const urun of KATALOG) {
    const html = urunSayfasiYap(urun, MARKA);
    assert.ok(html.startsWith('<!doctype html>\n<html lang="tr">'));
    assert.ok(html.includes(`<title>${urun.kod} ${urun.ad} | ${MARKA.ad} toptan</title>`));
    assert.ok(html.includes(`content="${BEKLENEN_CSP}"`));
    assert.equal(/\sstyle\s*=/i.test(html), false, `Satır içi style olmamalı: ${urun.kod}`);

    const sayfaUrl = `https://ncd-collection.vercel.app/u/${encodeURIComponent(urun.kod)}/`;
    const ogUrl = `https://ncd-collection.vercel.app/urun/og/${encodeURIComponent(urun.kod)}.jpg`;
    assert.ok(html.includes(`<link rel="canonical" href="${sayfaUrl}">`));
    assert.ok(html.includes('<meta property="og:type" content="product">'));
    assert.ok(html.includes(`<meta property="og:url" content="${sayfaUrl}">`));
    assert.ok(html.includes(`<meta property="og:image" content="${ogUrl}">`));
    assert.ok(html.includes('<meta property="og:image:width" content="1200">'));
    assert.ok(html.includes('<meta property="og:image:height" content="630">'));
    assert.ok(html.includes('<meta name="twitter:card" content="summary_large_image">'));
    assert.ok(html.includes('<link rel="stylesheet" href="../../u.css">'));
    assert.ok(html.includes('<script src="../../u.js" defer></script>'));

    const anaImg = html.match(/<img class="u-gorsel"[^>]*>/);
    assert.ok(anaImg, `Ana görsel bulunmalı: ${urun.kod}`);
    assert.ok(anaImg[0].includes(`src="../../urun/${urun.foto}.webp"`));
    assert.ok(anaImg[0].includes('fetchpriority="high"'));
    const enEslesme = anaImg[0].match(/width="(\d+)"/);
    const boyEslesme = anaImg[0].match(/height="(\d+)"/);
    assert.ok(enEslesme && Number(enEslesme[1]) > 0);
    assert.ok(boyEslesme && Number(boyEslesme[1]) > 0);

    const ldEslesme = html.match(/<script type="application\/ld\+json">\n([\s\S]*?)\n\s*<\/script>/);
    assert.ok(ldEslesme, `JSON-LD bulunmalı: ${urun.kod}`);
    const ld = JSON.parse(ldEslesme[1]);
    assert.equal(ld['@type'], 'Product');
    assert.equal(ld.sku, urun.kod);
    assert.equal(ld.name, `${urun.kod} ${urun.ad}`);
    assert.equal(ld.brand.name, MARKA.ad);
    assert.equal(Array.isArray(ld.color), true);
    assert.equal(ld.color.length, urun.renkler.length);
    assert.equal(Object.hasOwn(ld, 'offers'), false, `JSON-LD offers içermemeli: ${urun.kod}`);

    assert.ok(
      html.includes(`href="../../#katalog?urun=${encodeURIComponent(urun.kod)}">Renk ve seri seç</a>`),
    );

    const waHref = html.match(/href="(https:\/\/wa\.me\/[^"]+)"[^>]*>WhatsApp'tan sor<\/a>/);
    assert.ok(waHref, `WhatsApp bağlantısı bulunmalı: ${urun.kod}`);
    const waMetin = new URL(waHref[1]).searchParams.get('text');
    assert.ok(
      waMetin.includes(
        `Merhaba, ${urun.kod} — ${urun.ad} modeli için fiyat ve stok bilgisi alabilir miyim?`,
      ),
    );
    assert.ok(waMetin.includes(sayfaUrl));

    const beklenenTg = urun.kanal || MARKA.telegram;
    assert.ok(html.includes(`href="${beklenenTg}" rel="noopener noreferrer">Telegram'da gör</a>`));

    const benzerKartlar = [...html.matchAll(/<a class="u-benzer-kart" href="\.\.\/\.\.\/u\/([^/"]+)\/">/g)];
    assert.ok(benzerKartlar.length >= 1 && benzerKartlar.length <= 4);
    for (const m of benzerKartlar) {
      assert.notEqual(decodeURIComponent(m[1]), urun.kod);
    }
    assert.ok(html.includes('-k.webp"'));

    const siraNoktalari = [
      html.indexOf('class="u-marka"'),
      html.indexOf('class="u-gorsel"'),
      html.indexOf('class="u-kod"'),
      html.indexOf('class="u-ad"'),
      ...(urun.aciklama ? [html.indexOf('class="u-aciklama"')] : []),
      html.indexOf('class="u-seri"'),
      html.indexOf('class="u-renk-liste"'),
      html.indexOf('>Renk ve seri seç<'),
      html.indexOf(">WhatsApp'tan sor<"),
      html.indexOf(">Telegram'da gör<"),
      html.indexOf('class="u-benzer"'),
      html.indexOf('class="u-adres"'),
      html.indexOf("Fiyat ve stok teyidi WhatsApp'tan"),
    ];
    for (let i = 0; i < siraNoktalari.length; i += 1) {
      assert.ok(siraNoktalari[i] >= 0, `Eksik bölüm (${i}) ürün: ${urun.kod}`);
      if (i > 0) {
        assert.ok(
          siraNoktalari[i] > siraNoktalari[i - 1],
          `İçerik sırası bozuk (${i - 1} -> ${i}) ürün: ${urun.kod}`,
        );
      }
    }
  }
});

test('seri kutucukları ve aria-label biçimi doğru üretilir', () => {
  const bluzHtml = urunSayfasiYap(urunBul('bluz'), MARKA);
  assert.ok(bluzHtml.includes('aria-label="6\'lı seri: S 2, M 2, L 2"'));
  const kutular = [...bluzHtml.matchAll(/<span class="u-seri-kutu" aria-hidden="true">([^<]+)<\/span>/g)].map(
    (m) => m[1],
  );
  assert.deepEqual(kutular, ['S', 'S', 'M', 'M', 'L', 'L']);

  const bodyHtml = urunSayfasiYap(urunBul('body'), MARKA);
  assert.ok(bodyHtml.includes('aria-label="8\'li seri: S 2, M 2, L 2, XL 2"'));

  const takimHtml = urunSayfasiYap(urunBul('k1030'), MARKA);
  assert.ok(takimHtml.includes('aria-label="3\'lü seri: S 1, M 1, L 1"'));
});

test('fotoğrafı olmayan renkler için renk karesi ve "fotoğraf yok" metni gösterilir', () => {
  const u3077 = urunSayfasiYap(urunBul('k3077'), MARKA);
  assert.equal(u3077.includes('3077--ekru.webp'), false);
  assert.ok(u3077.includes('u-renk-kare u-renk--ekru'));
  assert.ok(u3077.includes('<span class="u-renk-yok">fotoğraf yok</span>'));
  assert.ok(u3077.includes('3077--siyah.webp'));

  const u07511 = urunSayfasiYap(urunBul('k075-11'), MARKA);
  assert.equal(u07511.includes('075-11--grimelanj.webp'), false);
  assert.ok(u07511.includes('u-renk-kare u-renk--grimelanj'));
  assert.ok(u07511.includes('<span class="u-renk-yok">fotoğraf yok</span>'));

  const u330 = urunSayfasiYap(urunBul('body'), MARKA);
  assert.equal(u330.includes('fotoğraf yok'), false);
});

test('HTML ve JSON-LD içinde <, ", & ve </script> tam kaçışlıdır', () => {
  const tehlikeliUrun = {
    id: 'kxss',
    kod: 'X&"1',
    ad: 'Özel <script>alert("x")</script> & "Model"',
    aciklama: 'Kumaş </script><img src=x onerror=alert(1)> & "pamuk"',
    kategori: 'body',
    renkler: ['siyah', 'ozel<"renk&'],
    seri: { S: 2, M: 2, L: 2 },
    foto: '4231',
    kanal: 'https://t.me/ncdtoptan/4231?a=1&b="2"',
  };
  const tehlikeliMarka = {
    ...MARKA,
    ad: 'Marka & <"Toptan"> </script>',
    adres: {
      ...MARKA.adres,
      sokak: '110. Sk. <No: "12" & B>',
    },
  };

  const html = urunSayfasiYap(tehlikeliUrun, tehlikeliMarka, { katalog: [tehlikeliUrun] });
  assert.equal(html.includes('<script>alert'), false);
  assert.equal(html.includes('<img src=x'), false);
  assert.equal(html.includes('<No:'), false);
  assert.ok(html.includes('&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &quot;Model&quot;'));

  const ldBloklari = [...html.matchAll(/<script type="application\/ld\+json">\n([\s\S]*?)\n\s*<\/script>/g)];
  assert.equal(ldBloklari.length, 2);
  assert.equal(ldBloklari[0][1].includes('<'), false);
  assert.equal(ldBloklari[1][1].includes('<'), false);
  const cozulmus = JSON.parse(ldBloklari[0][1]);
  assert.equal(cozulmus.sku, tehlikeliUrun.kod);
  assert.equal(cozulmus.brand.name, tehlikeliMarka.ad);
  assert.ok(cozulmus.color.includes('ozel<"renk&'));
  const yolCozulmus = JSON.parse(ldBloklari[1][1]);
  assert.equal(yolCozulmus['@type'], 'BreadcrumbList');
});

test('sitemapYap kök + tüm katalog ürünleri için adres üretir ve XML kaçışı uygular', () => {
  const xml = sitemapYap(KATALOG, MARKA);
  assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
  const adresler = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.equal(adresler.length, KATALOG.length + 3 + doluKategoriler(KATALOG).length);
  assert.equal(adresler[0], 'https://ncd-collection.vercel.app/');
  assert.ok(adresler.includes('https://ncd-collection.vercel.app/u/330/'));
  assert.ok(adresler.includes('https://ncd-collection.vercel.app/u/1001-1/'));

  const kacisliXml = sitemapYap(
    [{ kod: '330' }],
    { ...MARKA, siteAdresi: 'https://ornek.com/?a=1&b=2/' },
  );
  assert.ok(kacisliXml.includes('&amp;'));
});

test('geçersiz ürün verisi ve geliştirme sunucusunda bilinmeyen kod 404 / yönlendirme davranışı', () => {
  assert.throws(() => urunSayfasiYap(null, MARKA), /Geçersiz ürün/);
  assert.throws(() => urunSayfasiYap({}, MARKA), /Geçersiz ürün/);
  assert.throws(() => urunSayfasiYap({ kod: '   ' }, MARKA), /Geçersiz ürün/);

  let araKatman = null;
  const eklenti = urunSayfalariEklentisi(MARKA);
  eklenti.configureServer({
    middlewares: {
      use(fn) {
        araKatman = fn;
      },
    },
  });
  assert.equal(typeof araKatman, 'function');

  function istekYap(url, method = 'GET') {
    const basliklar = new Map();
    let govde = '';
    let bitti = false;
    let devamCagrildi = false;
    const res = {
      statusCode: 200,
      setHeader(k, v) {
        basliklar.set(k.toLowerCase(), v);
      },
      end(icerik = '') {
        govde = String(icerik);
        bitti = true;
      },
    };
    araKatman({ url, method }, res, () => {
      devamCagrildi = true;
    });
    return { statusCode: res.statusCode, basliklar, govde, bitti, devamCagrildi };
  }

  const basarili = istekYap('/u/330/');
  assert.equal(basarili.statusCode, 200);
  assert.equal(basarili.basliklar.get('content-type'), 'text/html; charset=utf-8');
  assert.ok(basarili.govde.includes('<title>330 Sıfır kol balıkçı yaka body | NCD Collection toptan</title>'));

  const yonlendirme = istekYap('/u/330?k=ig');
  assert.equal(yonlendirme.statusCode, 302);
  assert.equal(yonlendirme.basliklar.get('location'), '/u/330/?k=ig');

  const bilinmeyenEgik = istekYap('/u/9999/');
  assert.equal(bilinmeyenEgik.statusCode, 404);
  assert.equal(bilinmeyenEgik.devamCagrildi, false);

  const bilinmeyenDuz = istekYap('/u/OLMAYAN-KOD');
  assert.equal(bilinmeyenDuz.statusCode, 404);

  const bosKod = istekYap('/u/');
  assert.equal(bosKod.statusCode, 404);

  const bozukUrl = istekYap('/u/%E0%A4%A/');
  assert.equal(bozukUrl.statusCode, 404);

  assert.equal(istekYap('/u.css').devamCagrildi, true);
  assert.equal(istekYap('/u.js').devamCagrildi, true);
  assert.equal(istekYap('/').devamCagrildi, true);
});

test('public/u.js içinde innerHTML yoktur ve yalnız ig|tg|wa kaynağını iç linklere ekler', () => {
  const uJs = fs.readFileSync(path.join(KOK, 'public', 'u.js'), 'utf8');
  assert.equal(uJs.includes('innerHTML'), false);
  assert.equal(uJs.includes('outerHTML'), false);
  assert.equal(uJs.includes('insertAdjacentHTML'), false);
  assert.equal(uJs.includes('document.write'), false);

  function uJsCalistir(search, hrefListesi) {
    const baglantilar = hrefListesi.map((h) => ({
      href: h,
      getAttribute(ad) {
        return ad === 'href' ? this.href : null;
      },
      setAttribute(ad, deger) {
        if (ad === 'href') this.href = String(deger);
      },
    }));
    const baglam = {
      URLSearchParams,
      window: { location: { search } },
      document: {
        querySelectorAll(secici) {
          return secici === 'a[href]' ? baglantilar : [];
        },
      },
    };
    vm.runInNewContext(uJs, baglam);
    return baglantilar.map((b) => b.href);
  }

  const ornekLinkler = [
    '#katalog?urun=330',
    '../../#katalog?urun=330',
    '../../',
    '../../u/302/',
    'https://wa.me/905444877334?text=Merhaba',
    'https://t.me/ncdtoptan/4231',
  ];

  assert.deepEqual(uJsCalistir('?k=ig', ornekLinkler), [
    '#katalog?urun=330&k=ig',
    '../../#katalog?urun=330&k=ig',
    '../../?k=ig',
    '../../u/302/?k=ig',
    'https://wa.me/905444877334?text=Merhaba',
    'https://t.me/ncdtoptan/4231',
  ]);
  assert.equal(uJsCalistir('?k=tg', ['#katalog?urun=330'])[0], '#katalog?urun=330&k=tg');
  assert.equal(uJsCalistir('?k=wa', ['#katalog?urun=330'])[0], '#katalog?urun=330&k=wa');
  assert.deepEqual(uJsCalistir('?k=gecersiz', ornekLinkler), ornekLinkler);
  assert.deepEqual(uJsCalistir('', ornekLinkler), ornekLinkler);
});

test('public/u.css tasarım kurallarına ve i18n marka değişkenlerine uyar', () => {
  const uCss = fs.readFileSync(path.join(KOK, 'public', 'u.css'), 'utf8');
  assert.equal(/box-shadow|text-shadow|gradient|@font-face/i.test(uCss), false);
  for (const renk of ['#FFFFFF', '#EFF0EE', '#16181A', '#54585C', '#D5D7D4', '#6A1530', '#C9A87C']) {
    assert.ok(uCss.includes(renk), `Eksik tasarım rengi: ${renk}`);
  }

  for (const dil of DIL_SECENEKLERI) {
    assert.ok(SOZLUKLER[dil]['meta.title'].includes('{marka}'));
    assert.ok(SOZLUKLER[dil]['meta.title'].includes('{ilce}'));
    assert.ok(SOZLUKLER[dil]['hizmet.nokta'].includes('{ilce}'));
  }
  dilAyarla('tr');
  assert.equal(t('meta.title'), 'NCD Collection — Kadın Toptan Giyim, Zeytinburnu');
  assert.equal(t('hizmet.nokta'), "Zeytinburnu'nda satış noktası");
});
