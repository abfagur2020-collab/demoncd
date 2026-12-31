import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { MARKA } from './marka.config.js';
import markaEklentisi from './tools/vite-marka.mjs';
import urunSayfalariEklentisi from './tools/vite-urun-sayfalari.mjs';

const KOK = path.dirname(fileURLToPath(import.meta.url));

function gelistirmeCspEklentisi() {
  return {
    name: 'ncd-gelistirme-csp',
    apply: 'serve',
    transformIndexHtml(html) {
      return html.replace(
        "connect-src 'self' blob: data:;",
        "connect-src 'self' blob: data: ws://127.0.0.1:* ws://localhost:* http://127.0.0.1:* http://localhost:*;"
      );
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [markaEklentisi(MARKA), urunSayfalariEklentisi(MARKA), gelistirmeCspEklentisi()],
  server: {
    host: '127.0.0.1',
    port: 5178,
  },
  preview: {
    host: '127.0.0.1',
    port: 5179,
  },
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
    rolldownOptions: {
      input: {
        main: path.resolve(KOK, 'index.html'),
        gizlilik: path.resolve(KOK, 'gizlilik.html'),
        rehber: path.resolve(KOK, 'rehber.html'),
        satici: path.resolve(KOK, 'satici.html'),
        dortYuzDort: path.resolve(KOK, '404.html'),
      },
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'three',
              test: /node_modules[\\/]three[\\/]/,
            },
          ],
        },
      },
    },
  },
});
