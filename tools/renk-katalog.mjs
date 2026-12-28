// Katalogdan renk-kirp.py için [{ kod, foto, renkler, konum }] listesini stdout'a yazar.
import { KATALOG } from '../src/urunler.js';
import { kirpmaKonumu } from '../src/renkFoto.js';

const liste = KATALOG.map((urun) => ({
  kod: urun.kod,
  foto: urun.foto,
  renkler: urun.renkler,
  konum: kirpmaKonumu(urun),
}));

process.stdout.write(`${JSON.stringify(liste, null, 2)}\n`);
