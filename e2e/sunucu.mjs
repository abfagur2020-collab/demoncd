// dist klasörünü vercel.json güvenlik başlıklarıyla sunan küçük HTTP sunucusu.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const PROJE_KOKU = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VARSAYILAN_DIST = path.join(PROJE_KOKU, 'dist');
const VARSAYILAN_VERCEL = path.join(PROJE_KOKU, 'vercel.json');

const MIME_TURLERI = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.wasm': 'application/wasm',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.map': 'application/json; charset=utf-8',
};

const SIKISTIRILABILIR = new Set([
  '.html',
  '.js',
  '.mjs',
  '.css',
  '.json',
  '.svg',
  '.xml',
  '.txt',
  '.wasm',
  '.map',
]);

function vercelBasliklariniOku(vercelYolu) {
  try {
    if (!fs.existsSync(vercelYolu)) return [];
    const veri = JSON.parse(fs.readFileSync(vercelYolu, 'utf8'));
    if (!Array.isArray(veri?.headers)) return [];
    const genel = veri.headers.find((kural) => kural?.source === '/(.*)');
    if (!genel || !Array.isArray(genel.headers)) return [];
    return genel.headers
      .filter((h) => h && typeof h.key === 'string' && typeof h.value === 'string')
      .map((h) => [h.key, h.value]);
  } catch {
    return [];
  }
}

function guvenliYolCoz(kokDizin, hamPathname) {
  let cozulmus;
  try {
    cozulmus = decodeURIComponent(hamPathname);
  } catch {
    return { durum: 400, yol: null, pathname: '' };
  }
  if (cozulmus.includes('\0')) {
    return { durum: 400, yol: null, pathname: '' };
  }
  const goreli = cozulmus.replace(/^\/+/, '');
  const tamYol = path.resolve(kokDizin, goreli);
  if (tamYol !== kokDizin && !tamYol.startsWith(kokDizin + path.sep)) {
    return { durum: 403, yol: null, pathname: cozulmus };
  }
  return { durum: 200, yol: tamYol, pathname: cozulmus };
}

// Vercel gibi: dist/404.html varsa onu, yoksa düz metni 404 koduyla sunar.
function bulunamadiSun(res, kok, metot) {
  let icerik = 'Bulunamadı';
  let tur = 'text/plain; charset=utf-8';
  try {
    icerik = fs.readFileSync(path.join(kok, '404.html'));
    tur = MIME_TURLERI['.html'];
  } catch {
    // Derlemede 404 sayfası yok; düz metin kalır.
  }
  res.statusCode = 404;
  res.setHeader('Content-Type', tur);
  res.end(metot === 'HEAD' ? undefined : icerik);
}

export async function sunucuBaslat({
  kokDizin = VARSAYILAN_DIST,
  vercelYolu = VARSAYILAN_VERCEL,
  port = 0,
  host = '127.0.0.1',
} = {}) {
  const kok = path.resolve(kokDizin);
  const genelBasliklar = vercelBasliklariniOku(vercelYolu);

  const sunucu = http.createServer((req, res) => {
    for (const [anahtar, deger] of genelBasliklar) {
      res.setHeader(anahtar, deger);
    }

    const metot = String(req.method || 'GET').toUpperCase();
    if (metot !== 'GET' && metot !== 'HEAD') {
      res.statusCode = 405;
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.end('Yöntem desteklenmiyor');
      return;
    }

    let url;
    try {
      url = new URL(req.url || '/', `http://${host}`);
    } catch {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.end('Geçersiz adres');
      return;
    }

    const { durum, yol, pathname } = guvenliYolCoz(kok, url.pathname);
    if (durum !== 200 || !yol) {
      res.statusCode = durum;
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.end(durum === 403 ? 'Yasak' : 'Geçersiz istek');
      return;
    }

    let hedef = yol;
    let stat;
    try {
      stat = fs.statSync(hedef);
    } catch {
      bulunamadiSun(res, kok, metot);
      return;
    }

    if (stat.isDirectory()) {
      if (!pathname.endsWith('/')) {
        res.statusCode = 302;
        res.setHeader('Location', `${url.pathname}/${url.search}`);
        res.end();
        return;
      }
      hedef = path.join(hedef, 'index.html');
      try {
        stat = fs.statSync(hedef);
        if (!stat.isFile()) throw new Error('dosya-degil');
      } catch {
        bulunamadiSun(res, kok, metot);
        return;
      }
    }

    const uzanti = path.extname(hedef).toLowerCase();
    const mime = MIME_TURLERI[uzanti] || 'application/octet-stream';
    res.setHeader('Content-Type', mime);

    let icerik;
    try {
      icerik = fs.readFileSync(hedef);
    } catch {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.end(metot === 'HEAD' ? '' : 'Sunucu hatası');
      return;
    }

    const kabul = String(req.headers['accept-encoding'] || '');
    if (SIKISTIRILABILIR.has(uzanti) && icerik.length >= 512 && /\bgzip\b/i.test(kabul)) {
      const sikistirilmis = zlib.gzipSync(icerik);
      res.setHeader('Content-Encoding', 'gzip');
      res.setHeader('Vary', 'Accept-Encoding');
      res.setHeader('Content-Length', String(sikistirilmis.length));
      res.statusCode = 200;
      res.end(metot === 'HEAD' ? undefined : sikistirilmis);
      return;
    }

    res.setHeader('Content-Length', String(icerik.length));
    res.statusCode = 200;
    res.end(metot === 'HEAD' ? undefined : icerik);
  });

  await new Promise((coz, reddet) => {
    sunucu.once('error', reddet);
    sunucu.listen(port, host, () => {
      sunucu.removeListener('error', reddet);
      coz();
    });
  });

  const dinlenen = sunucu.address();
  const aktifPort = typeof dinlenen === 'object' && dinlenen ? dinlenen.port : port;
  const adres = `http://${host}:${aktifPort}`;

  function kapat() {
    return new Promise((coz) => {
      if (typeof sunucu.closeAllConnections === 'function') {
        sunucu.closeAllConnections();
      }
      sunucu.close(() => coz());
    });
  }

  return { adres, port: aktifPort, kapat };
}
