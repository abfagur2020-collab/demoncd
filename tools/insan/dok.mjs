// glTF -> ham ikili diziler (Python tarafı okur).  node dok.mjs <insan.glb> <anim.glb> <çıktı klasörü>
import fs from 'node:fs';
import { glbOku } from './oku.mjs';
const [, , insan, anim, cikti] = process.argv;
fs.mkdirSync(cikti, { recursive: true });
const dosya = fs.openSync(`${cikti}/ham.bin`, 'w');
let ofs = 0;
const yaz = (dizi, en = 1) => {
  const b = Buffer.from(new Float64Array(dizi).buffer);
  fs.writeSync(dosya, b);
  const r = { o: ofs, n: dizi.length, en };
  ofs += b.length;
  return r;
};
const { j, erisim, gorunum } = await glbOku(insan);
const A = await glbOku(anim);
const adlar = j.meshes[0].extras.targetNames;
const MORF = ['AK_09_EyeBlinkLeft', 'AK_10_EyeBlinkRight', 'AK_44_MouthSmileLeft', 'AK_45_MouthSmileRight'];
const cikis = {
  dugum: j.nodes.map((n) => ({ ad: n.name, c: n.children || [], t: n.translation || [0, 0, 0], r: n.rotation || [0, 0, 0, 1], s: n.scale || [1, 1, 1], mesh: n.mesh })),
  kok: j.scenes[0].nodes,
  eklem: j.skins[0].joints,
  ibm: yaz(erisim(j.skins[0].inverseBindMatrices), 16),
  parca: j.meshes[0].primitives.map((p) => ({
    malz: j.materials[p.material],
    P: yaz(erisim(p.attributes.POSITION), 3), N: yaz(erisim(p.attributes.NORMAL), 3), U: yaz(erisim(p.attributes.TEXCOORD_0), 2),
    J: yaz(erisim(p.attributes.JOINTS_0), 4), W: yaz(erisim(p.attributes.WEIGHTS_0), 4), F: yaz(erisim(p.indices), 3),
    morf: Object.fromEntries(MORF.map((m) => [m, yaz(erisim(p.targets[adlar.indexOf(m)].POSITION), 3)])),
  })),
  doku: j.textures.map((t) => t.extensions?.EXT_texture_webp?.source ?? t.source),
  anim: Object.fromEntries(A.j.animations.map((a) => [a.name, a.channels.map((c) => {
    const s = a.samplers[c.sampler];
    return { dugum: A.j.nodes[c.target.node].name, yol: c.target.path, ara: s.interpolation || 'LINEAR', t: yaz(erisimA(s.input)), v: yaz(erisimA(s.output), c.target.path === 'rotation' ? 4 : 3) };
  })])),
};
function erisimA(i) { return A.erisim(i); }
j.images.forEach((im, i) => fs.writeFileSync(`${cikti}/doku${i}.webp`, gorunum[im.bufferView]));
fs.writeFileSync(`${cikti}/ham.json`, JSON.stringify(cikis));
console.log('tamam', ofs);
