// glTF (meshopt + quantization) dosyasını düz dizilere açar.
import fs from 'node:fs';
import { MeshoptDecoder } from '../../node_modules/three/examples/jsm/libs/meshopt_decoder.module.js';
const TIP = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const BOY = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
export async function glbOku(yol) {
  await MeshoptDecoder.ready;
  const d = fs.readFileSync(yol);
  const n = d.readUInt32LE(12);
  const j = JSON.parse(d.subarray(20, 20 + n));
  const bin = d.subarray(28 + n);
  const gorunum = j.bufferViews.map((v) => {
    const m = v.extensions?.EXT_meshopt_compression;
    if (!m) return bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
    const c = new Uint8Array(m.count * m.byteStride);
    MeshoptDecoder.decodeGltfBuffer(c, m.count, m.byteStride, bin.subarray(m.byteOffset || 0, (m.byteOffset || 0) + m.byteLength), m.mode, m.filter);
    return c;
  });
  const erisim = (i) => {
    const a = j.accessors[i]; const T = TIP[a.componentType]; const k = BOY[a.type];
    const o = new Float64Array(a.count * k);
    const bol = a.normalized ? { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 }[a.componentType] : 1;
    const yaz = (vi, bo, say, T2, f) => { const v = j.bufferViews[vi]; const st = v.byteStride || v.extensions?.EXT_meshopt_compression?.byteStride || k * T2.BYTES_PER_ELEMENT; const b = Buffer.from(gorunum[vi]); const dv = new DataView(b.buffer, b.byteOffset, b.length); const g = { 5120: 'getInt8', 5121: 'getUint8', 5122: 'getInt16', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32' }; f(dv, st, g); };
    if (a.bufferView !== undefined) yaz(a.bufferView, a.byteOffset || 0, a.count, T, (dv, st, g) => { for (let q = 0; q < a.count; q++) for (let c = 0; c < k; c++) o[q * k + c] = dv[g[a.componentType]]((a.byteOffset || 0) + q * st + c * T.BYTES_PER_ELEMENT, true) / bol; });
    if (a.sparse) {
      const { indices: I, values: V, count } = a.sparse; const ix = [];
      yaz(I.bufferView, 0, count, TIP[I.componentType], (dv, _s, g) => { const b = TIP[I.componentType].BYTES_PER_ELEMENT; for (let q = 0; q < count; q++) ix.push(dv[g[I.componentType]]((I.byteOffset || 0) + q * b, true)); });
      yaz(V.bufferView, 0, count, T, (dv, _s, g) => { const st = j.bufferViews[V.bufferView].byteStride || j.bufferViews[V.bufferView].extensions?.EXT_meshopt_compression?.byteStride || k * T.BYTES_PER_ELEMENT; ix.forEach((e, q) => { for (let c = 0; c < k; c++) o[e * k + c] = dv[g[a.componentType]]((V.byteOffset || 0) + q * st + c * T.BYTES_PER_ELEMENT, true) / bol; }); });
    }
    return o;
  };
  return { j, erisim, gorunum };
}
