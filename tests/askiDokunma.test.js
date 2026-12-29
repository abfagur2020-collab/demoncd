import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const askiCss = fs.readFileSync(new URL('../src/stil/aski.css', import.meta.url), 'utf8');
const temelCss = fs.readFileSync(new URL('../src/stil/temel.css', import.meta.url), 'utf8');

function ilkKural(css, secici) {
  const kacis = secici.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const eslesme = css.match(new RegExp(`${kacis}\\s*\\{([^}]*)\\}`));
  assert.ok(eslesme, `Kural bulunamadı: ${secici}`);
  return eslesme[1];
}

test('Askı ayrıntısı renk kareleri masaüstünde en az 44px tanımlanır', () => {
  const kural = ilkKural(askiCss, '.detail-panel .renk-dugme');
  const genislik = kural.match(/(?:^|[;\s])width:\s*(\d+(?:\.\d+)?)px/);
  const yukseklik = kural.match(/(?:^|[;\s])height:\s*(\d+(?:\.\d+)?)px/);
  assert.ok(genislik && Number(genislik[1]) >= 44, `Genişlik 44px'ten küçük: ${kural.trim()}`);
  assert.ok(yukseklik && Number(yukseklik[1]) >= 44, `Yükseklik 44px'ten küçük: ${kural.trim()}`);
});

test('Temel renk düğmesi en az 44px kalır', () => {
  const kural = ilkKural(temelCss, '.renk-dugme');
  assert.match(kural, /min-width:\s*44px/);
  assert.match(kural, /min-height:\s*44px/);
});
