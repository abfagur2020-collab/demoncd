import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { MARKA } from '../marka.config.js';
import { KATALOG, KATEGORILER, TEMEL_KATALOG, urunBul } from '../src/urunler.js';
import {
  KATEGORI_ADRES,
  kategoriSayfasiYap,
  listeSayfasiYap,
  doluKategoriler,
} from '../tools/katalog-sayfalari.mjs';
import urunSayfalariEklentisi, {
  urunSayfasiYap,
  sitemapYap,
  araKatmanYap,
} from '../tools/vite-urun-sayfalari.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BEKLENEN_CSP =
  "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; font-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'";

function jsonLdBloklariniCoz(html) {
  const eslesmeler = [...html.matchAll(/<script type="application\/ld\+json">\n([\s\S]*?)\n\s*<\/script>/g)];
  return eslesmeler.map((m) => {
    assert.equal(m[1].includes('<'), false, 'JSON-LD içinde kaçışsız < olmamalı');
    return JSON.parse(m[1]);
  });
}

function kartKodlariniCikar(html) {
  return [...html.matchAll(/<a class="u-kart" href="[^"]*\/u\/([^/"]+)\/">/g)].map((m) =>
    decodeURIComponent(m[1]),
  );
}

test('doluKategoriler yalnız en az bir ürünü olan kategorileri KATEGORILER sırasında döndürür', () => {
  assert.deepEqual(KATEGORI_ADRES, {
    body: 'body',
    ust: 'bluz',
    alt: 'pantolon',
    esofman: 'esofman',
    tayt: 'tayt',
    takim: 'takim',
    battal: 'buyuk-beden',
  });

  const tumDolu = doluKategoriler(KATALOG);
  assert.equal(tumDolu.length, KATEGORILER.length);
  assert.deepEqual(tumDolu, KATEGORILER);

  const altKume = KATALOG.filter((u) => u.kategori === 'tayt' || u.kategori === 'body');
  assert.deepEqual(
    doluKategoriler(altKume).map((k) => k.id),
    ['body', 'tayt'],
  );
  assert.deepEqual(doluKategoriler([]), []);
});

test('her dolu kategori sayfasında tam o kategorinin ürünleri, meta, JSON-LD (offers yok) ve bağlantılar yer alır', () => {
  const dolu = doluKategoriler(KATALOG);
  assert.ok(dolu.length > 0);

  for (const kat of dolu) {
    const slug = KATEGORI_ADRES[kat.id];
    const beklenenUrunler = KATALOG.filter((u) => u.kategori === kat.id);
    const html = kategoriSayfasiYap(kat.id, MARKA);

    assert.ok(html.startsWith('<!doctype html>\n<html lang="tr">'));
    assert.ok(html.includes(`content="${BEKLENEN_CSP}"`));
    assert.equal(/\sstyle\s*=/i.test(html), false, `Satır içi style olmamalı: ${kat.id}`);
    assert.equal(html.includes('\u00b7'), false, `Orta nokta olmamalı: ${kat.id}`);
    assert.equal(html.includes('liste.js'), false, `Kategori sayfasında liste.js yüklenmemeli: ${kat.id}`);
    assert.ok(html.includes('<script src="../../u.js" defer></script>'));

    const sayfaUrl = `https://ncd-collection.vercel.app/k/${slug}/`;
    assert.ok(html.includes(`<title>Toptan ${kat.ad} Modelleri | ${MARKA.ad}</title>`));
    assert.ok(html.includes(`<link rel="canonical" href="${sayfaUrl}">`));
    assert.ok(html.includes('<meta property="og:type" content="website">'));
    assert.ok(html.includes('<meta property="og:image" content="https://ncd-collection.vercel.app/img/kapak-hero.jpg">'));
    assert.ok(html.includes('<nav class="u-yol" aria-label="Sayfa yolu">'));
    assert.ok(html.includes(`aria-current="page">${kat.ad}</span>`));
    assert.ok(html.includes(`<h1 class="u-kat-baslik">Toptan ${kat.ad}</h1>`));
    assert.ok(
      html.includes(
        `${beklenenUrunler.length} model. Satış seri bazlıdır, fiyat ve stok teyidi WhatsApp'tan yapılır.`,
      ),
    );
    assert.ok(html.includes("Fiyat ve stok teyidi WhatsApp'tan yapılır."));

    const kodlar = kartKodlariniCikar(html);
    assert.deepEqual(kodlar, beklenenUrunler.map((u) => u.kod));

    const kartGorselleri = [...html.matchAll(/<img class="u-kart-foto"[^>]*>/g)].map((m) => m[0]);
    assert.equal(kartGorselleri.length, beklenenUrunler.length);
    kartGorselleri.forEach((imgEtiketi, i) => {
      assert.ok(imgEtiketi.includes('-k.webp"'));
      assert.ok(/width="\d+"/.test(imgEtiketi));
      assert.ok(/height="\d+"/.test(imgEtiketi));
      if (i < 4) {
        assert.equal(imgEtiketi.includes('loading="lazy"'), false, `İlk 4 görsel lazy olmamalı (${kat.id} #${i})`);
      } else {
        assert.equal(imgEtiketi.includes('loading="lazy"'), true, `5+ görsel lazy olmalı (${kat.id} #${i})`);
      }
    });

    assert.ok(html.includes('href="../../#katalog">Renk ve seri seç</a>'));
    assert.ok(html.includes('href="../../liste/">Yazdırılabilir katalog</a>'));
    const waHref = html.match(/href="(https:\/\/wa\.me\/[^"]+)"[^>]*>WhatsApp'tan sor<\/a>/);
    assert.ok(waHref, `WhatsApp bağlantısı olmalı: ${kat.id}`);
    const waMetin = new URL(waHref[1]).searchParams.get('text');
    assert.ok(
      waMetin.includes(`Merhaba, ${kat.ad} modelleriniz için fiyat ve stok bilgisi alabilir miyim?`),
    );

    for (const diger of dolu) {
      const digerSlug = KATEGORI_ADRES[diger.id];
      const digerAdet = KATALOG.filter((u) => u.kategori === diger.id).length;
      if (diger.id === kat.id) {
        assert.equal(html.includes(`>${diger.ad} (${digerAdet})</a>`), false);
      } else {
        assert.ok(html.includes(`href="../../k/${digerSlug}/">${diger.ad} (${digerAdet})</a>`));
      }
    }

    const ldListesi = jsonLdBloklariniCoz(html);
    assert.equal(ldListesi.length, 2);
    assert.equal(ldListesi[0]['@type'], 'BreadcrumbList');
    assert.equal(ldListesi[1]['@type'], 'ItemList');
    assert.equal(ldListesi[1].numberOfItems, beklenenUrunler.length);
    for (const ld of ldListesi) {
      assert.equal(JSON.stringify(ld).includes('"offers"'), false);
    }
  }
});

test('yazdırılabilir liste sayfasında tüm ürünler, iletişim bilgileri, gizli yazdır düğmesi ve lazy kuralları bulunur', () => {
  assert.ok(KATALOG.length >= 54);
  assert.equal(TEMEL_KATALOG.length, 54);

  const html = listeSayfasiYap(MARKA);
  assert.ok(html.startsWith('<!doctype html>\n<html lang="tr">'));
  assert.ok(html.includes(`content="${BEKLENEN_CSP}"`));
  assert.equal(/\sstyle\s*=/i.test(html), false);
  assert.equal(html.includes('\u00b7'), false);

  assert.ok(html.includes('<link rel="canonical" href="https://ncd-collection.vercel.app/liste/">'));
  assert.ok(html.includes('<meta property="og:type" content="website">'));
  assert.ok(html.includes('<meta property="og:image" content="https://ncd-collection.vercel.app/img/kapak-hero.jpg">'));
  assert.ok(html.includes('<h1 class="u-kat-baslik">Toptan katalog</h1>'));
  assert.ok(html.includes(MARKA.ad));
  assert.ok(html.includes(`href="tel:+${MARKA.telefon}">${MARKA.telefonYazi}</a>`));
  assert.ok(html.includes(MARKA.adres.sokak));
  assert.ok(html.includes('https://ncd-collection.vercel.app'));
  assert.ok(html.includes(`${KATALOG.length} model.`));
  assert.ok(html.includes("Fiyat ve stok teyidi WhatsApp'tan yapılır."));
  assert.ok(
    /<button type="button" id="liste-yazdir"[^>]*\shidden>Yazdır \/ PDF kaydet<\/button>/.test(html),
  );
  assert.ok(html.includes('<script src="../u.js" defer></script>'));
  assert.ok(html.includes('<script src="../liste.js" defer></script>'));

  const kodlar = kartKodlariniCikar(html);
  assert.equal(kodlar.length, KATALOG.length);
  assert.deepEqual([...kodlar].sort(), KATALOG.map((u) => u.kod).sort());

  for (const kat of doluKategoriler(KATALOG)) {
    assert.ok(html.includes(`>${kat.ad}</h2>`));
  }

  const kartGorselleri = [...html.matchAll(/<img class="u-kart-foto"[^>]*>/g)].map((m) => m[0]);
  assert.equal(kartGorselleri.length, KATALOG.length);
  kartGorselleri.forEach((imgEtiketi, i) => {
    if (i < 4) {
      assert.equal(imgEtiketi.includes('loading="lazy"'), false);
    } else {
      assert.equal(imgEtiketi.includes('loading="lazy"'), true);
    }
  });

  const ldListesi = jsonLdBloklariniCoz(html);
  assert.ok(ldListesi.length >= 1);
  for (const ld of ldListesi) {
    assert.equal(JSON.stringify(ld).includes('"offers"'), false);
  }

  const tukenenUrun = { ...KATALOG[0], durum: 'tukendi' };
  const tukenenHtml = listeSayfasiYap(MARKA, { katalog: [tukenenUrun] });
  assert.ok(tukenenHtml.includes('<span class="u-kart-durum">Tükendi</span>'));
});

test('bilinmeyen veya boş kategori Error fırlatır', () => {
  assert.throws(() => kategoriSayfasiYap('bilinmeyen', MARKA), Error);
  assert.throws(() => kategoriSayfasiYap('', MARKA), Error);
  assert.throws(() => kategoriSayfasiYap(null, MARKA), Error);
  assert.throws(() => kategoriSayfasiYap('body', MARKA, { katalog: [] }), Error);

  const yalnizBody = KATALOG.filter((u) => u.kategori === 'body');
  assert.throws(() => kategoriSayfasiYap('tayt', MARKA, { katalog: yalnizBody }), Error);
});

test('kategori, liste ve ürün sayfalarında <script> içeren ad tam kaçışlıdır; bilinmeyen kategorili ürün kırılmaz', () => {
  const tehlikeliUrun = {
    id: 'kxss',
    kod: 'K<"1',
    ad: 'Tehlikeli <script>alert(1)</script> & "Bluz"',
    kategori: 'ust',
    renkler: ['siyah', 'ozel<script>&"'],
    seri: { S: 2, M: 2, L: 2 },
    foto: '4199',
    durum: 'tukendi',
  };
  const tehlikeliMarka = {
    ...MARKA,
    ad: 'NCD <script>evil()</script> & "Marka"',
  };

  for (const html of [
    kategoriSayfasiYap('ust', tehlikeliMarka, { katalog: [tehlikeliUrun] }),
    listeSayfasiYap(tehlikeliMarka, { katalog: [tehlikeliUrun] }),
  ]) {
    assert.equal(html.includes('<script>alert'), false);
    assert.equal(html.includes('<script>evil'), false);
    assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
    assert.equal(/\sstyle\s*=/i.test(html), false);
    const ldler = jsonLdBloklariniCoz(html);
    assert.ok(ldler.length >= 1);
  }

  const bilindikKatUrunHtml = urunSayfasiYap(urunBul('body'), MARKA);
  assert.ok(bilindikKatUrunHtml.includes('<nav class="u-yol" aria-label="Sayfa yolu">'));
  assert.ok(bilindikKatUrunHtml.includes('href="../../k/body/">Body</a>'));
  assert.ok(bilindikKatUrunHtml.includes('aria-current="page">330</span>'));
  const ld330 = jsonLdBloklariniCoz(bilindikKatUrunHtml);
  assert.equal(ld330[0]['@type'], 'Product');
  assert.equal(ld330[1]['@type'], 'BreadcrumbList');
  assert.equal(ld330[1].itemListElement.length, 3);

  const kategorisizUrun = { ...tehlikeliUrun, kategori: 'aksesuar' };
  const kategorisizHtml = urunSayfasiYap(kategorisizUrun, MARKA, { katalog: [kategorisizUrun] });
  assert.ok(kategorisizHtml.includes('<nav class="u-yol" aria-label="Sayfa yolu">'));
  assert.equal(kategorisizHtml.includes('/k/'), false);
  const ldKategorisiz = jsonLdBloklariniCoz(kategorisizHtml);
  assert.equal(ldKategorisiz[1]['@type'], 'BreadcrumbList');
  assert.equal(ldKategorisiz[1].itemListElement.length, 2);
});

test('sitemapYap sırası: ana sayfa, rehber.html, liste/, dolu kategoriler, ürünler', () => {
  const xml = sitemapYap(KATALOG, MARKA);
  const adresler = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const doluKatAdresleri = doluKategoriler(KATALOG).map(
    (k) => `https://ncd-collection.vercel.app/k/${KATEGORI_ADRES[k.id]}/`,
  );
  const urunAdresleri = KATALOG.map(
    (u) => `https://ncd-collection.vercel.app/u/${encodeURIComponent(u.kod)}/`,
  );

  assert.deepEqual(adresler, [
    'https://ncd-collection.vercel.app/',
    'https://ncd-collection.vercel.app/rehber.html',
    'https://ncd-collection.vercel.app/liste/',
    ...doluKatAdresleri,
    ...urunAdresleri,
  ]);
});

test('ara katman /k/<ad>/ ve /liste/ yollarında 200, eğik çizgisiz 302 (sorgu korunur) ve bilinmeyende 404 döner', () => {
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

  function istekYap(url, method = 'GET', ozelKatman = araKatman) {
    const basliklar = new Map();
    let govde = '';
    let devamCagrildi = false;
    const res = {
      statusCode: 200,
      setHeader(k, v) {
        basliklar.set(k.toLowerCase(), v);
      },
      end(icerik = '') {
        govde = String(icerik);
      },
    };
    ozelKatman({ url, method }, res, () => {
      devamCagrildi = true;
    });
    return { statusCode: res.statusCode, basliklar, govde, devamCagrildi };
  }

  const kat200 = istekYap('/k/bluz/');
  assert.equal(kat200.statusCode, 200);
  assert.equal(kat200.basliklar.get('content-type'), 'text/html; charset=utf-8');
  assert.ok(kat200.govde.includes('Toptan Bluz ve üst'));

  const buyukBeden = istekYap('/k/buyuk-beden/');
  assert.equal(buyukBeden.statusCode, 200);
  assert.ok(buyukBeden.govde.includes('Toptan Büyük beden'));

  const kat302 = istekYap('/k/bluz?k=ig');
  assert.equal(kat302.statusCode, 302);
  assert.equal(kat302.basliklar.get('location'), '/k/bluz/?k=ig');

  assert.equal(istekYap('/k/olmayan/').statusCode, 404);
  assert.equal(istekYap('/k/olmayan').statusCode, 404);
  assert.equal(istekYap('/k/').statusCode, 404);
  assert.equal(istekYap('/k').statusCode, 404);
  assert.equal(istekYap('/k/%E0%A4%A/').statusCode, 404);

  const liste200 = istekYap('/liste/');
  assert.equal(liste200.statusCode, 200);
  assert.ok(liste200.govde.includes('<h1 class="u-kat-baslik">Toptan katalog</h1>'));

  const listeHead = istekYap('/liste/', 'HEAD');
  assert.equal(listeHead.statusCode, 200);
  assert.equal(listeHead.govde, '');

  const liste302 = istekYap('/liste?k=wa');
  assert.equal(liste302.statusCode, 302);
  assert.equal(liste302.basliklar.get('location'), '/liste/?k=wa');

  assert.equal(istekYap('/liste/fazla').statusCode, 404);
  assert.equal(istekYap('/liste.js').devamCagrildi, true);

  const darKatman = araKatmanYap(MARKA, KATALOG.filter((u) => u.kategori === 'body'));
  assert.equal(istekYap('/k/body/', 'GET', darKatman).statusCode, 200);
  assert.equal(istekYap('/k/tayt/', 'GET', darKatman).statusCode, 404);
});

test('public/liste.js içinde innerHTML yoktur; görselleri eager yapıp yüklendikten sonra window.print çağırır', () => {
  const listeJs = fs.readFileSync(path.join(KOK, 'public', 'liste.js'), 'utf8');
  assert.equal(listeJs.includes('innerHTML'), false);
  assert.equal(listeJs.includes('outerHTML'), false);
  assert.equal(listeJs.includes('insertAdjacentHTML'), false);
  assert.equal(listeJs.includes('document.write'), false);

  function sahteGorsel(complete) {
    const dinleyiciler = { load: [], error: [] };
    return {
      complete,
      loading: 'lazy',
      setAttribute(ad, deger) {
        if (ad === 'loading') this.loading = String(deger);
      },
      addEventListener(olay, fn) {
        if (dinleyiciler[olay]) dinleyiciler[olay].push(fn);
      },
      removeEventListener(olay, fn) {
        if (!dinleyiciler[olay]) return;
        dinleyiciler[olay] = dinleyiciler[olay].filter((x) => x !== fn);
      },
      yukle() {
        this.complete = true;
        for (const fn of [...dinleyiciler.load]) fn();
      },
    };
  }

  const g1 = sahteGorsel(true);
  const g2 = sahteGorsel(false);
  const dugmeDinleyiciler = {};
  const pencereDinleyiciler = {};
  let yazdirSayisi = 0;
  let bekleyenZamanlayici = null;

  const dugme = {
    hidden: true,
    disabled: false,
    textContent: 'Yazdır / PDF kaydet',
    removeAttribute(ad) {
      if (ad === 'hidden') this.hidden = false;
    },
    addEventListener(olay, fn) {
      dugmeDinleyiciler[olay] = fn;
    },
  };

  const baglam = {
    window: {
      addEventListener(olay, fn) {
        pencereDinleyiciler[olay] = fn;
      },
      print() {
        yazdirSayisi += 1;
      },
    },
    document: {
      getElementById(id) {
        return id === 'liste-yazdir' ? dugme : null;
      },
      querySelectorAll(secici) {
        return secici === 'img' ? [g1, g2] : [];
      },
    },
    setTimeout(fn, sure) {
      bekleyenZamanlayici = { fn, sure };
      return 1;
    },
    clearTimeout() {
      bekleyenZamanlayici = null;
    },
  };

  vm.runInNewContext(listeJs, baglam);
  assert.equal(dugme.hidden, false);

  dugmeDinleyiciler.click();
  assert.equal(g1.loading, 'eager');
  assert.equal(g2.loading, 'eager');
  assert.equal(dugme.textContent, 'Hazırlanıyor…');
  assert.equal(dugme.disabled, true);
  assert.equal(yazdirSayisi, 0);
  assert.equal(bekleyenZamanlayici.sure, 10000);

  g2.yukle();
  assert.equal(yazdirSayisi, 1);
  assert.equal(dugme.textContent, 'Yazdır / PDF kaydet');
  assert.equal(dugme.disabled, false);
  assert.equal(bekleyenZamanlayici, null);

  g2.loading = 'lazy';
  pencereDinleyiciler.beforeprint();
  assert.equal(g2.loading, 'eager');
});
