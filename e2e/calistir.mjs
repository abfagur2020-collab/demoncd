// Sade E2E koşucu: 4'erli paralel, temiz bağlam, sıfır dış istek, hata ekran görüntüsü.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { sunucuBaslat } from './sunucu.mjs';
import { AKISLAR } from './akislar.mjs';

const PROJE_KOKU = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST_DIZINI = path.join(PROJE_KOKU, 'dist');
const HATA_DIZINI = path.join(PROJE_KOKU, 'docs', 'test', 'hata');
const ESZAMANLILIK = 4;

function yalnizSuzgeciOku(argv) {
  for (const arg of argv) {
    if (arg.startsWith('--yalniz=')) {
      const ham = arg.slice('--yalniz='.length).trim();
      if (!ham) return [];
      return ham
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }
  return [];
}

function yerelIstekMi(urlStr) {
  if (urlStr.startsWith('data:') || urlStr.startsWith('blob:')) return true;
  try {
    const u = new URL(urlStr);
    return u.hostname === '127.0.0.1';
  } catch {
    return false;
  }
}

function izinliEngelMi(urlStr, izinliAlanlar) {
  if (!izinliAlanlar.length) return false;
  try {
    const u = new URL(urlStr);
    return izinliAlanlar.some((alan) => u.hostname === alan || u.hostname.endsWith(`.${alan}`));
  } catch {
    return false;
  }
}

async function akisKos(tarayici, adres, akis) {
  const baslangic = Date.now();
  const izinliDisEngel = Array.isArray(akis.izinliDisEngel) ? akis.izinliDisEngel : [];
  // Yalnız adresi bu kalıba uyan 404 kaydı beklenir (bulunamadı sayfasının kendisi)
  const beklenen404 = akis.beklenen404 || null;
  const baglamlar = [];
  const sayfalar = [];
  const konsolHatalari = [];
  const sayfaHatalari = [];
  const disIstekler = [];

  async function yeniBaglamAc({ viewport = { width: 1280, height: 800 } } = {}) {
    const baglam = await tarayici.newContext({ viewport });
    baglamlar.push(baglam);

    await baglam.addInitScript(() => {
      window.__cspIhlalleri = [];
      document.addEventListener('securitypolicyviolation', (e) => {
        window.__cspIhlalleri.push({
          yonerge: e.violatedDirective || e.effectiveDirective || '',
          adres: e.blockedURI || '',
        });
      });
    });

    await baglam.route('**/*', (route) => {
      const urlStr = route.request().url();
      if (yerelIstekMi(urlStr)) {
        return route.continue();
      }
      if (!izinliEngelMi(urlStr, izinliDisEngel)) {
        disIstekler.push(urlStr);
      }
      return route.abort('blockedbyclient');
    });

    const sayfaDinle = (sayfa) => {
      sayfalar.push(sayfa);
      sayfa.on('console', (mesaj) => {
        if (mesaj.type() !== 'error') return;
        const metin = mesaj.text();
        if (izinliDisEngel.length > 0 && /ERR_BLOCKED_BY_CLIENT/i.test(metin)) return;
        if (beklenen404 && /\b404\b/.test(metin) && beklenen404.test(mesaj.location().url)) return;
        konsolHatalari.push(metin);
      });
      sayfa.on('pageerror', (err) => {
        sayfaHatalari.push(String(err?.message || err));
      });
    };

    baglam.on('page', sayfaDinle);
    const sayfa = await baglam.newPage();
    sayfa.setDefaultTimeout(15000);
    return { baglam, sayfa };
  }

  let anaSayfa = null;
  let hata = null;

  try {
    const ilk = await yeniBaglamAc();
    anaSayfa = ilk.sayfa;
    await akis.calistir({
      adres,
      baglam: ilk.baglam,
      sayfa: ilk.sayfa,
      yeniBaglamAc,
    });

    const cspIhlalleri = [];
    for (const s of sayfalar) {
      if (s.isClosed()) continue;
      try {
        const liste = await s.evaluate(() => window.__cspIhlalleri || []);
        for (const oge of liste) cspIhlalleri.push(oge);
      } catch {
        // sayfa gezinme aşamasında olabilir
      }
    }

    const sorunlar = [];
    if (disIstekler.length > 0) {
      sorunlar.push(`Dış istek (${disIstekler.length}): ${disIstekler.slice(0, 3).join(', ')}`);
    }
    if (konsolHatalari.length > 0) {
      sorunlar.push(`Konsol hatası (${konsolHatalari.length}): ${konsolHatalari.slice(0, 3).join(' | ')}`);
    }
    if (sayfaHatalari.length > 0) {
      sorunlar.push(`Sayfa hatası (${sayfaHatalari.length}): ${sayfaHatalari.slice(0, 3).join(' | ')}`);
    }
    if (cspIhlalleri.length > 0) {
      const ozet = cspIhlalleri.slice(0, 3).map((x) => `${x.yonerge}:${x.adres}`).join(' | ');
      sorunlar.push(`CSP ihlali (${cspIhlalleri.length}): ${ozet}`);
    }
    if (sorunlar.length > 0) {
      throw new Error(sorunlar.join(' ; '));
    }
  } catch (err) {
    hata = err;
    try {
      if (anaSayfa && !anaSayfa.isClosed()) {
        fs.mkdirSync(HATA_DIZINI, { recursive: true });
        await anaSayfa.screenshot({
          path: path.join(HATA_DIZINI, `${akis.ad}.png`),
          fullPage: true,
        });
      }
    } catch {
      // ekran görüntüsü alınamazsa yine hatayı raporla
    }
  } finally {
    for (const b of baglamlar) {
      await b.close().catch(() => {});
    }
  }

  return {
    ad: akis.ad,
    gecti: !hata,
    sureMs: Date.now() - baslangic,
    disIstekSayisi: disIstekler.length,
    hataMesaji: hata ? String(hata.message || hata) : '',
  };
}

async function ana() {
  if (!fs.existsSync(path.join(DIST_DIZINI, 'index.html'))) {
    console.error('dist/index.html bulunamadı. Önce "npm run build" çalıştırın.');
    process.exit(1);
  }

  const suzgec = yalnizSuzgeciOku(process.argv.slice(2));
  const secili =
    suzgec.length === 0
      ? AKISLAR
      : AKISLAR.filter((a) => suzgec.some((s) => a.ad === s || a.ad.includes(s)));

  if (secili.length === 0) {
    console.error(`Eşleşen akış yok (--yalniz=${suzgec.join(',')}). Mevcut akışlar:`);
    console.error(AKISLAR.map((a) => a.ad).join(', '));
    process.exit(1);
  }

  const toplamBaslangic = Date.now();
  const sunucu = await sunucuBaslat({ kokDizin: DIST_DIZINI });
  let tarayici = null;

  try {
    tarayici = await chromium.launch({
      channel: 'chrome',
      headless: true,
    });

    const sonuclar = new Array(secili.length);
    let siradaki = 0;

    async function isci() {
      while (siradaki < secili.length) {
        const indeks = siradaki;
        siradaki += 1;
        const sonuc = await akisKos(tarayici, sunucu.adres, secili[indeks]);
        sonuclar[indeks] = sonuc;
        const durum = sonuc.gecti ? 'GECTI' : 'KALDI';
        console.log(`[${durum}] ${sonuc.ad} (${sonuc.sureMs} ms)`);
        if (!sonuc.gecti) {
          console.error(`  -> ${sonuc.hataMesaji}`);
        }
      }
    }

    const isciSayisi = Math.min(ESZAMANLILIK, secili.length);
    await Promise.all(Array.from({ length: isciSayisi }, () => isci()));

    const toplamSureMs = Date.now() - toplamBaslangic;
    const gecen = sonuclar.filter((s) => s.gecti).length;
    const kalan = sonuclar.length - gecen;
    const toplamDisIstek = sonuclar.reduce((t, s) => t + s.disIstekSayisi, 0);

    console.log('');
    console.log(
      `Özet: ${gecen}/${sonuclar.length} geçti, ${kalan} kaldı, toplam ${(toplamSureMs / 1000).toFixed(1)} sn, dış istek: ${toplamDisIstek}`
    );

    if (kalan > 0 || toplamDisIstek > 0) {
      process.exitCode = 1;
    }
  } finally {
    if (tarayici) await tarayici.close().catch(() => {});
    await sunucu.kapat().catch(() => {});
  }
}

ana().catch((err) => {
  console.error(err);
  process.exit(1);
});
