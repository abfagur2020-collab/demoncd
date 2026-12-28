// Ürün paketini doğrulayıp görselleri ve katalog JSON dosyalarını yazar.
// Kullanım: npm run urun -- paket.json [--dene]

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { KATALOG } from '../src/urunler.js';
import {
  gorselDataUrlCoz,
  paketiUygula,
  urunPaketiDogrula,
} from '../src/urunPaketi.js';

function jsonOku(dosyaYolu, varsayilan) {
  if (!existsSync(dosyaYolu)) return varsayilan;
  const ham = readFileSync(dosyaYolu, 'utf8');
  return JSON.parse(ham);
}

function jsonYaz(dosyaYolu, veri) {
  mkdirSync(path.dirname(dosyaYolu), { recursive: true });
  writeFileSync(dosyaYolu, `${JSON.stringify(veri, null, 2)}\n`, 'utf8');
}

function guvenliAltYol(tabanKlasor, altYol) {
  const cozulmusTaban = path.resolve(tabanKlasor);
  const hedef = path.resolve(cozulmusTaban, altYol);
  if (!hedef.startsWith(cozulmusTaban + path.sep)) {
    return null;
  }
  return hedef;
}

function anahtarlariSirala(nesne) {
  const sirali = {};
  for (const anahtar of Object.keys(nesne).sort()) {
    sirali[anahtar] = nesne[anahtar];
  }
  return sirali;
}

/**
 * Ürün paketini doğrular ve (dene=false ise) belirtilen proje köküne yazar.
 * Herhangi bir doğrulama veya çakışma hatasında hiçbir dosyaya dokunmaz.
 */
export function paketIsle({ paket, kok, dene = false } = {}) {
  if (!kok || typeof kok !== 'string') {
    return { tamam: false, hatalar: ['kok: geçerli klasör yolu gerekli'], yazilanlar: [] };
  }

  const veriKlasoru = path.resolve(kok, 'src', 'veri');
  const ekYol = path.join(veriKlasoru, 'ek-urunler.json');
  const durumYol = path.join(veriKlasoru, 'durum.json');
  const renkFotoYol = path.join(veriKlasoru, 'renk-foto.json');
  const urunGorselKoku = path.resolve(kok, 'public', 'urun');

  let mevcutEk;
  let mevcutDurum;
  let mevcutRenkFoto;
  try {
    mevcutEk = jsonOku(ekYol, []);
    mevcutDurum = jsonOku(durumYol, {});
    mevcutRenkFoto = jsonOku(renkFotoYol, {});
  } catch (err) {
    return {
      tamam: false,
      hatalar: [`veri okuma hatası: ${err.message}`],
      yazilanlar: [],
    };
  }

  const mevcutKodSet = new Set(KATALOG.map((u) => u.kod));
  if (Array.isArray(mevcutEk)) {
    for (const u of mevcutEk) {
      if (u && typeof u.kod === 'string' && u.kod.trim()) {
        mevcutKodSet.add(u.kod.trim());
      }
    }
  }

  const dogrulama = urunPaketiDogrula(paket, [...mevcutKodSet]);
  const hatalar = [...dogrulama.hatalar];
  const gorselPlani = [];

  if (paket && Array.isArray(paket.urunler)) {
    for (let i = 0; i < paket.urunler.length; i += 1) {
      const u = paket.urunler[i];
      if (!u || typeof u !== 'object') continue;
      const kod = typeof u.kod === 'string' ? u.kod.trim() : '';
      const on = `urunler[${i}]`;
      const g = u.gorseller;
      if (!g || typeof g !== 'object') continue;

      // Node tarafında dönüştürme yapılmadığı için ana ve renk görselleri webp zorunludur.
      const ana = gorselDataUrlCoz(g.ana, ['webp']);
      if (!ana.gecerli) {
        if (!hatalar.some((h) => h.startsWith(`${on}.gorseller.ana:`))) {
          hatalar.push(`${on}.gorseller.ana: ${ana.hata}`);
        }
      }

      const kucuk = gorselDataUrlCoz(g.kucuk, ['webp']);
      if (!kucuk.gecerli) {
        if (!hatalar.some((h) => h.startsWith(`${on}.gorseller.kucuk:`))) {
          hatalar.push(`${on}.gorseller.kucuk: ${kucuk.hata}`);
        }
      }

      const og = gorselDataUrlCoz(g.og, ['jpeg']);
      if (!og.gecerli) {
        if (!hatalar.some((h) => h.startsWith(`${on}.gorseller.og:`))) {
          hatalar.push(`${on}.gorseller.og: ${og.hata}`);
        }
      }

      const renkPlanlari = [];
      if (g.renkler && typeof g.renkler === 'object' && !Array.isArray(g.renkler)) {
        for (const [renkId, url] of Object.entries(g.renkler)) {
          const rCoz = gorselDataUrlCoz(url, ['webp']);
          if (!rCoz.gecerli) {
            if (!hatalar.some((h) => h.startsWith(`${on}.gorseller.renkler.${renkId}:`))) {
              hatalar.push(`${on}.gorseller.renkler.${renkId}: ${rCoz.hata}`);
            }
          } else {
            renkPlanlari.push({ renkId, baytlar: rCoz.baytlar });
          }
        }
      }

      if (hatalar.length > 0 || !kod) continue;

      const hedefler = [
        { altYol: `${kod}.webp`, baytlar: ana.baytlar },
        { altYol: `${kod}-k.webp`, baytlar: kucuk.baytlar },
        { altYol: path.join('og', `${kod}.jpg`), baytlar: og.baytlar },
        ...renkPlanlari.map((rp) => ({
          altYol: path.join('r', `${kod}--${rp.renkId}.webp`),
          baytlar: rp.baytlar,
        })),
      ];

      for (const h of hedefler) {
        const tamYol = guvenliAltYol(urunGorselKoku, h.altYol);
        if (!tamYol) {
          hatalar.push(`${on}.kod: güvensiz çıktı yolu '${h.altYol}'`);
          continue;
        }
        if (existsSync(tamYol)) {
          hatalar.push(`${on}: var olan görselin üzerine yazılamaz (${h.altYol})`);
          continue;
        }
        gorselPlani.push({ tamYol, baytlar: h.baytlar });
      }
    }
  }

  if (hatalar.length > 0) {
    return { tamam: false, hatalar, yazilanlar: [] };
  }

  const { ekUrunler: yeniEk, durum: yeniDurum } = paketiUygula(paket, {
    ekUrunler: mevcutEk,
    durum: mevcutDurum,
  });

  const yeniRenkFoto = { ...(mevcutRenkFoto || {}) };
  let renkFotoDegisti = false;
  if (Array.isArray(paket.urunler)) {
    for (const u of paket.urunler) {
      const renkler = u?.gorseller?.renkler;
      if (renkler && typeof renkler === 'object') {
        const anahtarlar = Object.keys(renkler).sort();
        if (anahtarlar.length > 0) {
          yeniRenkFoto[u.kod.trim()] = anahtarlar;
          renkFotoDegisti = true;
        }
      }
    }
  }

  const yazilanlar = [
    ...gorselPlani.map((g) => g.tamYol),
    ekYol,
    durumYol,
    ...(renkFotoDegisti ? [renkFotoYol] : []),
  ];

  if (dene) {
    return { tamam: true, hatalar: [], dene: true, yazilanlar };
  }

  for (const g of gorselPlani) {
    mkdirSync(path.dirname(g.tamYol), { recursive: true });
    writeFileSync(g.tamYol, g.baytlar);
  }

  jsonYaz(ekYol, yeniEk);
  jsonYaz(durumYol, yeniDurum);
  if (renkFotoDegisti) {
    jsonYaz(renkFotoYol, anahtarlariSirala(yeniRenkFoto));
  }

  return { tamam: true, hatalar: [], dene: false, yazilanlar };
}

function cliCalistir() {
  const argumanlar = process.argv.slice(2);
  const dene = argumanlar.includes('--dene');
  const dosyaArg = argumanlar.find((a) => !a.startsWith('-'));

  if (!dosyaArg) {
    console.error('Kullanım: npm run urun -- <paket.json> [--dene]');
    process.exit(1);
  }

  const paketYolu = path.resolve(process.cwd(), dosyaArg);
  if (!existsSync(paketYolu)) {
    console.error(`Paket dosyası bulunamadı: ${paketYolu}`);
    process.exit(1);
  }

  let paket;
  try {
    paket = JSON.parse(readFileSync(paketYolu, 'utf8'));
  } catch (err) {
    console.error(`Paket JSON okunamadı: ${err.message}`);
    process.exit(1);
  }

  const sonuc = paketIsle({ paket, kok: process.cwd(), dene });
  if (!sonuc.tamam) {
    console.error('Paket doğrulama hataları:');
    for (const hata of sonuc.hatalar) {
      console.error(`- ${hata}`);
    }
    process.exit(1);
  }

  const etiket = dene ? 'Deneme başarılı (dosya yazılmadı)' : 'Paket uygulandı';
  console.log(`${etiket}: ${sonuc.yazilanlar.length} dosya.`);
  for (const yol of sonuc.yazilanlar) {
    console.log(`  ${path.relative(process.cwd(), yol)}`);
  }
}

const kendiYolu = path.resolve(fileURLToPath(import.meta.url));
if (process.argv[1] && path.resolve(process.argv[1]) === kendiYolu) {
  cliCalistir();
}
