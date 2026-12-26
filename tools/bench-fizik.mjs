// Kumaş fiziği ölçüm aracı: kalıp + çözücü + geometri maliyetini Node'da ölçer.
import { BufferGeometry, BufferAttribute } from 'three';
import { KATALOG, RENKLER } from '../src/urunler.js';
import { desenUret, parcaFizikVerisi, parcaGeometriVerisi } from '../src/sahne/askidaDesen.js';
import { KumasFizik } from '../src/sahne/kumasFizik.js';

const idler = ['bluz', 'palazzo', 'k1030', 'body', 'k321', 'k075-11', 'balon'];
const parcalar = [];

let t0 = performance.now();
for (const id of idler) {
  const urun = KATALOG.find((u) => u.id === id);
  const desen = desenUret(urun);
  for (const parca of desen.parcalar) {
    const fv = parcaFizikVerisi(parca);
    const gv = parcaGeometriVerisi(parca);
    const fizik = new KumasFizik(fv);
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(gv.pozisyon, 3));
    geo.setAttribute('uv', new BufferAttribute(gv.uv, 2));
    geo.setIndex(new BufferAttribute(gv.indeks, 1));
    parcalar.push({ id, fizik, geo, poz: geo.getAttribute('position') });
  }
}
const kurulumMs = performance.now() - t0;
console.log(`panel sayısı: ${parcalar.length}, kurulum: ${kurulumMs.toFixed(1)} ms`);

function kos(adim, dt) {
  const t = performance.now();
  for (const p of parcalar) {
    for (let i = 0; i < adim; i += 1) p.fizik._altAdim(dt, 0);
    p.poz.array.set(p.fizik.konum);
    p.poz.needsUpdate = true;
    p.geo.computeVertexNormals();
  }
  return performance.now() - t;
}

// ısınma
kos(30, 1 / 60);

for (const [ad, adim, dt] of [
  ['1 alt adım/60fps', 1, 1 / 60],
  ['2 alt adım/60fps', 2, 1 / 60],
  ['3 alt adım/60fps (1/120)', 3, 1 / 120],
]) {
  const sure = kos(120, dt);
  console.log(`${ad}: kare başına ${(sure / 120).toFixed(3)} ms (${parcalar.length} panel)`);
}

// Çözücü ve geometri ayrı
{
  let t = performance.now();
  for (let f = 0; f < 120; f += 1) for (const p of parcalar) for (let i = 0; i < 2; i += 1) p.fizik._altAdim(1 / 120, 0);
  console.log(`çözücü 2 alt adım (8 panel): kare başına ${((performance.now() - t) / 120).toFixed(3)} ms`);
  t = performance.now();
  for (let f = 0; f < 120; f += 1) {
    for (const p of parcalar) {
      p.poz.array.set(p.fizik.konum);
      p.poz.needsUpdate = true;
      p.geo.computeVertexNormals();
    }
  }
  console.log(`geometri kopya+normal (8 panel): kare başına ${((performance.now() - t) / 120).toFixed(3)} ms`);
}

let bozulma = 0;
for (const p of parcalar) bozulma += p.fizik.bozulmaSayaci;
console.log(`bozulma sayacı: ${bozulma}, örnek renk: ${Object.keys(RENKLER).length}`);
