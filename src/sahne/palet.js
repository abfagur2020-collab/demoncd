import {
  BoxGeometry,
  CanvasTexture,
  Color,
  DataTexture,
  Euler,
  Group,
  InstancedMesh,
  MathUtils,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  RGBAFormat,
  SRGBColorSpace,
  UnsignedByteType,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RENKLER } from '../urunler.js';

const AZAMI_KUTU = 240;
const AZAMI_PALET = 3;
const KAT_KUTU = 9;
const PALET_KAT = 8;
const PALET_KUTU = KAT_KUTU * PALET_KAT;
const AZAMI_AKTIF = AZAMI_PALET * PALET_KUTU;

const PALET_EN = 1.2;
const PALET_DERINLIK = 0.8;
const PALET_YUKSEKLIK = 0.14;
const PALET_ARALIK = 1.35;
const PALET_PARCA_ADET = 20;

const KUTU_EN = 0.38;
const KUTU_YUKSEKLIK = 0.25;
const KUTU_DERINLIK = 0.255;

const DUSUS_YUKSEKLIGI = 1.1;
const YERCEKIMI = 9.8;
const VARSAYILAN_GECIKME = 0.045;
const AZAMI_TOPLAM_GECIKME = 1.0;

const LOGO_YOLLARI = [
  'M31 377V291A87 88 0 0 1 205 291V377Q167 373 167 340V291A49 50 0 0 0 69 291V340Q69 373 31 377Z',
  'M424 203H322A88 88 0 0 0 322 379H424Q418 340 385 340H322A49.500 49.500 0 0 1 322 241H385Q418 241 424 203Z',
  'M458 203H560A88 88 0 0 1 560 379H458Q464 340 497 340H560A49.500 49.500 0 0 0 560 241H497Q464 241 458 203Z',
];
const SERIT_YOLU = 'M33 416H643V475H33Z';

const PALET_KONUM_X = [0, PALET_ARALIK, -PALET_ARALIK];

const _matris = new Matrix4();
const _konum = new Vector3();
const _olcek = new Vector3();
const _euler = new Euler();
const _yonelim = new Quaternion();
const _etiketOfset = new Vector3();
const _renk = new Color();
const _beyaz = new Color(0xffffff);

function tohumlu(i) {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function renkCoz(renkId) {
  if (RENKLER && Object.hasOwn(RENKLER, renkId) && RENKLER[renkId].hex) {
    return RENKLER[renkId].hex;
  }
  if (typeof renkId === 'string' && renkId.startsWith('#')) return renkId;
  return '#6A1530';
}

function kraftZeminCiz(ctx, x0, y0, g, y, olukSikligi = 64) {
  ctx.fillStyle = '#B98B5E';
  ctx.fillRect(x0, y0, g, y);

  for (let x = 0; x < g; x += 1) {
    const faz = (x / g) * olukSikligi * Math.PI * 2;
    const oluk = Math.sin(faz) * 0.5 + 0.5;
    const alpha = 0.026 * oluk;
    ctx.fillStyle = `rgba(38, 22, 12, ${alpha.toFixed(4)})`;
    ctx.fillRect(x0 + x, y0, 1, y);
  }

  const lifSayisi = Math.round((g * y) / 180);
  for (let i = 0; i < lifSayisi; i += 1) {
    const px = x0 + tohumlu(i * 3 + 1) * g;
    const py = y0 + tohumlu(i * 3 + 2) * y;
    const boy = 3 + tohumlu(i * 3 + 3) * 10;
    const aci = (tohumlu(i * 7 + 5) - 0.5) * 1.4;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(245, 226, 198, 0.08)' : 'rgba(58, 34, 18, 0.08)';
    ctx.lineWidth = 0.8 + (i % 2) * 0.4;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + Math.cos(aci) * boy, py + Math.sin(aci) * boy);
    ctx.stroke();
  }
}

function yedekDoku(r, g, b) {
  const veri = new Uint8Array([r, g, b, 255]);
  const doku = new DataTexture(veri, 1, 1, RGBAFormat, UnsignedByteType);
  doku.colorSpace = SRGBColorSpace;
  doku.needsUpdate = true;
  return doku;
}

function kutuDokusuUret() {
  if (typeof document === 'undefined') {
    return yedekDoku(185, 139, 94);
  }

  const boyut = 1024;
  const yari = boyut / 2;
  const tuval = document.createElement('canvas');
  tuval.width = boyut;
  tuval.height = boyut;
  const ctx = tuval.getContext('2d');

  // Tum atlas kraft zemin
  kraftZeminCiz(ctx, 0, 0, boyut, boyut, 120);

  // Ust yuz (sol-ust kadran): kapak birlesim cizgisi ve koli bandi
  ctx.fillStyle = 'rgba(48, 28, 14, 0.28)';
  ctx.fillRect(0, yari * 0.5 - 2, yari, 4);
  ctx.fillStyle = 'rgba(218, 194, 156, 0.62)';
  ctx.fillRect(0, yari * 0.5 - 26, yari, 52);
  ctx.fillStyle = 'rgba(255, 245, 228, 0.16)';
  ctx.fillRect(0, yari * 0.5 - 26, yari, 8);

  // On yuz (sol-alt kadran): ust kenarda kisa bant ucu + kucuk NCD logosu ve kirmizi serit
  ctx.fillStyle = 'rgba(218, 194, 156, 0.48)';
  ctx.fillRect(yari * 0.5 - 26, yari, 52, 42);

  if (typeof Path2D !== 'undefined') {
    const vbX = 24;
    const vbY = 196;
    const vbG = 626;
    const vbYuks = 286;
    const hedefG = 190;
    const olcek = hedefG / vbG;
    const hedefYuks = vbYuks * olcek;
    const sol = 62;
    const ust = yari + (yari - hedefYuks) * 0.56;

    ctx.save();
    ctx.translate(sol - vbX * olcek, ust - vbY * olcek);
    ctx.scale(olcek, olcek);

    ctx.fillStyle = '#141112';
    ctx.globalAlpha = 0.88;
    for (let i = 0; i < LOGO_YOLLARI.length; i += 1) {
      ctx.fill(new Path2D(LOGO_YOLLARI[i]));
    }

    ctx.fillStyle = '#D8232A';
    ctx.globalAlpha = 0.92;
    ctx.fill(new Path2D(SERIT_YOLU));

    ctx.restore();
  }

  const doku = new CanvasTexture(tuval);
  doku.colorSpace = SRGBColorSpace;
  doku.anisotropy = 4;
  return doku;
}

function ahsapDokusuUret() {
  if (typeof document === 'undefined') {
    return yedekDoku(196, 158, 108);
  }

  const tuval = document.createElement('canvas');
  tuval.width = 256;
  tuval.height = 256;
  const ctx = tuval.getContext('2d');

  ctx.fillStyle = '#C7A06E';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 1) {
    const damar = Math.sin(y * 0.24 + Math.sin(y * 0.06) * 2.2) * 0.5 + 0.5;
    const alpha = 0.055 * damar;
    ctx.fillStyle = `rgba(68, 42, 18, ${alpha.toFixed(4)})`;
    ctx.fillRect(0, y, 256, 1);
  }

  for (let i = 0; i < 180; i += 1) {
    const x = tohumlu(i * 5 + 1) * 256;
    const y = tohumlu(i * 5 + 2) * 256;
    const boy = 18 + tohumlu(i * 5 + 3) * 44;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(92, 58, 28, 0.14)' : 'rgba(235, 212, 176, 0.1)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + boy, y + (tohumlu(i * 5 + 4) - 0.5) * 2.5);
    ctx.stroke();
  }

  const doku = new CanvasTexture(tuval);
  doku.colorSpace = SRGBColorSpace;
  doku.anisotropy = 4;
  return doku;
}

function kutuGeometrisiUret() {
  const geo = new RoundedBoxGeometry(KUTU_EN, KUTU_YUKSEKLIK, KUTU_DERINLIK, 3, 0.008);
  const normal = geo.attributes.normal;
  const uv = geo.attributes.uv;
  const adet = normal.count;

  for (let i = 0; i < adet; i += 3) {
    const ny = (normal.getY(i) + normal.getY(i + 1) + normal.getY(i + 2)) / 3;
    const nz = (normal.getZ(i) + normal.getZ(i + 1) + normal.getZ(i + 2)) / 3;

    let uBas = 0.52;
    let vBas = 0.02;
    let uOlcek = 0.46;
    let vOlcek = 0.96;

    if (ny > 0.7) {
      // Ust yuz (sol-ust kadran)
      uBas = 0.02;
      vBas = 0.52;
      uOlcek = 0.46;
      vOlcek = 0.46;
    } else if (nz > 0.7) {
      // On yuz (sol-alt kadran)
      uBas = 0.02;
      vBas = 0.02;
      uOlcek = 0.46;
      vOlcek = 0.46;
    }

    for (let k = 0; k < 3; k += 1) {
      const idx = i + k;
      const u = uv.getX(idx);
      const v = uv.getY(idx);
      uv.setXY(idx, uBas + u * uOlcek, vBas + v * vOlcek);
    }
  }

  uv.needsUpdate = true;
  return geo;
}

function paletParcalariUret() {
  const parcalar = [];

  // 5 ust tahta (y ust siniri = 0.14)
  const ustZ = [-0.34, -0.17, 0, 0.17, 0.34];
  for (let i = 0; i < ustZ.length; i += 1) {
    parcalar.push({ x: 0, y: 0.129, z: ustZ[i], sx: PALET_EN, sy: 0.022, sz: 0.12 });
  }

  // 3 enine kiris
  const kirisX = [-0.52, 0, 0.52];
  for (let i = 0; i < kirisX.length; i += 1) {
    parcalar.push({ x: kirisX[i], y: 0.107, z: 0, sx: 0.1, sy: 0.022, sz: PALET_DERINLIK });
  }

  // 9 takoz
  const takozZ = [-0.34, 0, 0.34];
  for (let ix = 0; ix < kirisX.length; ix += 1) {
    for (let iz = 0; iz < takozZ.length; iz += 1) {
      parcalar.push({ x: kirisX[ix], y: 0.059, z: takozZ[iz], sx: 0.12, sy: 0.074, sz: 0.1 });
    }
  }

  // 3 alt taban tahtasi
  for (let i = 0; i < takozZ.length; i += 1) {
    parcalar.push({ x: 0, y: 0.011, z: takozZ[i], sx: PALET_EN, sy: 0.022, sz: 0.1 });
  }

  return parcalar;
}

function rafParcalariUret() {
  const parcalar = [];
  const cz = -1.25;
  const dikmeX = [-1.45, -0.55, 0.35];
  const rafYukseklik = 1.25;
  const rafDerinlik = 0.44;
  const katY = [0.08, 0.68, 1.23];
  const onZ = cz + rafDerinlik * 0.5;
  const arkaZ = cz - rafDerinlik * 0.5;
  const merkezX = (dikmeX[0] + dikmeX[dikmeX.length - 1]) * 0.5;
  const genislik = dikmeX[dikmeX.length - 1] - dikmeX[0];

  // Zemine basan ince dikmeler (y: 0 -> rafYukseklik) ve taban ayaklari
  for (let i = 0; i < dikmeX.length; i += 1) {
    const dx = dikmeX[i];
    parcalar.push({ x: dx, y: rafYukseklik * 0.5, z: onZ, sx: 0.032, sy: rafYukseklik, sz: 0.032 });
    parcalar.push({ x: dx, y: rafYukseklik * 0.5, z: arkaZ, sx: 0.032, sy: rafYukseklik, sz: 0.032 });
    parcalar.push({ x: dx, y: 0.015, z: cz, sx: 0.036, sy: 0.03, sz: rafDerinlik + 0.04 });
  }

  // Yatay traversler (alt, orta, ust)
  for (let k = 0; k < katY.length; k += 1) {
    const y = katY[k];
    parcalar.push({ x: merkezX, y, z: onZ, sx: genislik, sy: 0.036, sz: 0.028 });
    parcalar.push({ x: merkezX, y, z: arkaZ, sx: genislik, sy: 0.036, sz: 0.028 });
  }

  // Raflarda birkaç kucuk acik renk koli silueti
  const kutuKonumlari = [
    [-1.16, 0],
    [-0.82, 0],
    [-0.12, 0],
    [-1.08, 1],
    [-0.18, 1],
    [0.14, 1],
  ];
  for (let b = 0; b < kutuKonumlari.length; b += 1) {
    const [bx, katIdx] = kutuKonumlari[b];
    const by = katY[katIdx] + 0.018 + 0.135;
    parcalar.push({
      x: bx,
      y: by,
      z: cz,
      sx: 0.3,
      sy: 0.27,
      sz: 0.28,
    });
  }

  return parcalar;
}

function hedefKonumHesapla(siraIndeks, hedef) {
  const paletIndeks = Math.min(AZAMI_PALET - 1, Math.floor(siraIndeks / PALET_KUTU));
  const paletIci = siraIndeks - paletIndeks * PALET_KUTU;
  const kat = Math.floor(paletIci / KAT_KUTU);
  const katIci = paletIci % KAT_KUTU;

  let sutun = katIci % 3;
  let sira = Math.floor(katIci / 3);
  if (kat % 2 === 1) {
    sutun = 2 - sutun;
    sira = 2 - sira;
  }

  const paletX = PALET_KONUM_X[paletIndeks];
  const temelX = (sutun - 1) * (KUTU_EN + 0.012);
  const temelZ = (sira - 1) * (KUTU_DERINLIK + 0.008);

  const sapmaX = (tohumlu(siraIndeks * 7 + 1) - 0.5) * 0.016;
  const sapmaZ = (tohumlu(siraIndeks * 7 + 2) - 0.5) * 0.012;
  const sapmaRot = (tohumlu(siraIndeks * 7 + 3) - 0.5) * MathUtils.degToRad(3.0);

  hedef.x = paletX + temelX + sapmaX;
  hedef.y = PALET_YUKSEKLIK + KUTU_YUKSEKLIK * 0.5 + kat * KUTU_YUKSEKLIK;
  hedef.z = temelZ + sapmaZ;
  hedef.rotY = sapmaRot;
}

export class PaletSahnesi extends Group {
  constructor({ azHareket = false } = {}) {
    super();
    this.azHareket = Boolean(azHareket);

    const kutuDokusu = kutuDokusuUret();
    const ahsapDokusu = ahsapDokusuUret();
    this.dokular = [kutuDokusu, ahsapDokusu].filter((d) => d instanceof CanvasTexture);

    this.boyut = { x: PALET_EN, y: PALET_YUKSEKLIK };
    this.hedefBoyutX = PALET_EN;
    this.hedefBoyutY = PALET_YUKSEKLIK;

    // 1) Arkada sade depo raflari (tek InstancedMesh, golge almaz)
    const rafParcalar = rafParcalariUret();
    const rafGeo = new BoxGeometry(1, 1, 1);
    const rafMat = new MeshStandardMaterial({
      color: '#C9C4BC',
      roughness: 0.9,
      metalness: 0.08,
    });
    this.rafAg = new InstancedMesh(rafGeo, rafMat, rafParcalar.length);
    this.rafAg.castShadow = false;
    this.rafAg.receiveShadow = false;
    for (let i = 0; i < rafParcalar.length; i += 1) {
      const p = rafParcalar[i];
      _konum.set(p.x, p.y, p.z);
      _euler.set(0, 0, 0);
      _yonelim.setFromEuler(_euler);
      _olcek.set(p.sx, p.sy, p.sz);
      _matris.compose(_konum, _yonelim, _olcek);
      this.rafAg.setMatrixAt(i, _matris);
    }
    this.rafAg.instanceMatrix.needsUpdate = true;
    this.add(this.rafAg);

    // 2) Paletler + kutular grubu (palet sayisina gore yumusak ortalanir)
    this.paletGrubu = new Group();
    this.add(this.paletGrubu);

    this.paletParcalari = paletParcalariUret();
    const paletGeo = new BoxGeometry(1, 1, 1);
    const paletMat = new MeshStandardMaterial({
      map: ahsapDokusu,
      roughness: 0.88,
      metalness: 0.0,
    });
    this.paletAg = new InstancedMesh(paletGeo, paletMat, AZAMI_PALET * PALET_PARCA_ADET);
    this.paletAg.frustumCulled = false;
    this.paletAg.castShadow = true;
    this.paletAg.receiveShadow = true;

    for (let p = 0; p < AZAMI_PALET; p += 1) {
      for (let i = 0; i < PALET_PARCA_ADET; i += 1) {
        const idx = p * PALET_PARCA_ADET + i;
        const ton = 0.91 + tohumlu(idx * 13 + 7) * 0.16;
        _renk.setRGB(ton, ton * 0.97, ton * 0.92);
        this.paletAg.setColorAt(idx, _renk);
      }
    }
    if (this.paletAg.instanceColor) this.paletAg.instanceColor.needsUpdate = true;
    this.paletGrubu.add(this.paletAg);

    this.paletGorunurluk = [1, 0, 0];
    this.hedefPaletSayisi = 1;
    this.hedefGrupX = 0;
    this._paletleriYaz();

    // 3) Kutular (tek InstancedMesh, tek malzeme)
    const kutuGeo = kutuGeometrisiUret();
    const kutuMat = new MeshStandardMaterial({
      map: kutuDokusu,
      roughness: 0.86,
      metalness: 0.0,
    });
    this.kutuAg = new InstancedMesh(kutuGeo, kutuMat, AZAMI_KUTU);
    this.kutuAg.frustumCulled = false;
    this.kutuAg.castShadow = true;
    this.kutuAg.receiveShadow = true;
    this.paletGrubu.add(this.kutuAg);

    // 4) On yuz renk etiketleri (ikinci InstancedMesh)
    const etiketGeo = new BoxGeometry(0.056, 0.056, 0.002);
    const etiketMat = new MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.65,
      metalness: 0.0,
    });
    this.etiketAg = new InstancedMesh(etiketGeo, etiketMat, AZAMI_KUTU);
    this.etiketAg.frustumCulled = false;
    this.etiketAg.castShadow = true;
    this.etiketAg.receiveShadow = true;
    this.paletGrubu.add(this.etiketAg);

    this.yuvalar = new Array(AZAMI_KUTU);
    for (let i = 0; i < AZAMI_KUTU; i += 1) {
      this.yuvalar[i] = {
        durum: 0, // 0: bos, 1: aktif, 2: cikiyor
        anahtar: '',
        x: 0,
        y: 0,
        z: 0,
        rotY: 0,
        hedefX: 0,
        hedefY: 0,
        hedefZ: 0,
        hedefRotY: 0,
        vx: 0,
        vy: 0,
        olcek: 0,
        gecikme: 0,
        sekme: 0,
        dusuyor: false,
        yerlesiyor: false,
        renk: new Color(0xffffff),
      };
      _matris.makeScale(0, 0, 0);
      this.kutuAg.setMatrixAt(i, _matris);
      this.etiketAg.setMatrixAt(i, _matris);
      this.etiketAg.setColorAt(i, _beyaz);
    }
    this.kutuAg.count = 0;
    this.etiketAg.count = 0;
    this.kutuAg.instanceMatrix.needsUpdate = true;
    this.etiketAg.instanceMatrix.needsUpdate = true;
    if (this.etiketAg.instanceColor) this.etiketAg.instanceColor.needsUpdate = true;

    this._geciciHedef = { x: 0, y: 0, z: 0, rotY: 0 };
  }

  _paletleriYaz() {
    for (let p = 0; p < AZAMI_PALET; p += 1) {
      const gor = this.paletGorunurluk[p];
      const paletX = PALET_KONUM_X[p];
      const yKayma = (1 - gor) * -0.04;

      for (let i = 0; i < PALET_PARCA_ADET; i += 1) {
        const idx = p * PALET_PARCA_ADET + i;
        if (gor <= 0.001) {
          _matris.makeScale(0, 0, 0);
        } else {
          const parca = this.paletParcalari[i];
          _konum.set(paletX + parca.x, parca.y * gor + yKayma, parca.z);
          _euler.set(0, 0, 0);
          _yonelim.setFromEuler(_euler);
          _olcek.set(parca.sx * gor, parca.sy * gor, parca.sz * gor);
          _matris.compose(_konum, _yonelim, _olcek);
        }
        this.paletAg.setMatrixAt(idx, _matris);
      }
    }
    this.paletAg.instanceMatrix.needsUpdate = true;
  }

  _matrisleriYaz() {
    let enSon = -1;
    for (let i = 0; i < AZAMI_KUTU; i += 1) {
      const yuva = this.yuvalar[i];
      if (yuva.durum === 0 || (yuva.durum === 1 && yuva.gecikme > 0) || yuva.olcek <= 0.001) {
        _matris.makeScale(0, 0, 0);
        this.kutuAg.setMatrixAt(i, _matris);
        this.etiketAg.setMatrixAt(i, _matris);
      } else {
        enSon = i;
        _konum.set(yuva.x, yuva.y, yuva.z);
        _euler.set(0, yuva.rotY, 0);
        _yonelim.setFromEuler(_euler);
        _olcek.set(yuva.olcek, yuva.olcek, yuva.olcek);
        _matris.compose(_konum, _yonelim, _olcek);
        this.kutuAg.setMatrixAt(i, _matris);

        _etiketOfset
          .set(0.115 * yuva.olcek, 0.052 * yuva.olcek, (KUTU_DERINLIK * 0.5 + 0.0015) * yuva.olcek)
          .applyQuaternion(_yonelim);
        _konum.set(yuva.x + _etiketOfset.x, yuva.y + _etiketOfset.y, yuva.z + _etiketOfset.z);
        _matris.compose(_konum, _yonelim, _olcek);
        this.etiketAg.setMatrixAt(i, _matris);
      }
    }
    const adet = enSon + 1;
    this.kutuAg.count = adet;
    this.etiketAg.count = adet;
    this.kutuAg.instanceMatrix.needsUpdate = true;
    this.etiketAg.instanceMatrix.needsUpdate = true;
  }

  setKoli(koli) {
    const liste = Array.isArray(koli) ? koli : [];
    const istenenler = [];

    for (let i = 0; i < liste.length && istenenler.length < AZAMI_AKTIF; i += 1) {
      const kalem = liste[i];
      if (!kalem || typeof kalem !== 'object') continue;
      const seri = Math.max(0, Math.floor(Number(kalem.seri) || 0));
      if (seri <= 0) continue;
      const id = String(kalem.id ?? '');
      const renk = String(kalem.renk ?? '');
      const anahtar = `${id}::${renk}`;
      const hex = renkCoz(renk);
      for (let s = 0; s < seri && istenenler.length < AZAMI_AKTIF; s += 1) {
        istenenler.push({ anahtar, hex });
      }
    }

    // Mevcut aktif kutulari kimlik (urun+renk) kuyruguna topla
    const mevcutKuyruk = new Map();
    for (let i = 0; i < AZAMI_KUTU; i += 1) {
      const yuva = this.yuvalar[i];
      if (yuva.durum === 1) {
        let kuyruk = mevcutKuyruk.get(yuva.anahtar);
        if (!kuyruk) {
          kuyruk = [];
          mevcutKuyruk.set(yuva.anahtar, kuyruk);
        }
        kuyruk.push(i);
      }
    }

    const yeniEklenecekler = [];
    const korunanIndeksler = new Set();
    let enYuksekY = PALET_YUKSEKLIK;

    for (let sira = 0; sira < istenenler.length; sira += 1) {
      const istek = istenenler[sira];
      hedefKonumHesapla(sira, this._geciciHedef);
      const ustKenar = this._geciciHedef.y + KUTU_YUKSEKLIK * 0.5;
      if (ustKenar > enYuksekY) enYuksekY = ustKenar;

      const kuyruk = mevcutKuyruk.get(istek.anahtar);
      if (kuyruk && kuyruk.length > 0) {
        const idx = kuyruk.shift();
        korunanIndeksler.add(idx);
        const yuva = this.yuvalar[idx];
        const hedefDegisti =
          Math.abs(yuva.hedefX - this._geciciHedef.x) > 1e-4 ||
          Math.abs(yuva.hedefY - this._geciciHedef.y) > 1e-4 ||
          Math.abs(yuva.hedefZ - this._geciciHedef.z) > 1e-4 ||
          Math.abs(yuva.hedefRotY - this._geciciHedef.rotY) > 1e-4;

        yuva.hedefX = this._geciciHedef.x;
        yuva.hedefY = this._geciciHedef.y;
        yuva.hedefZ = this._geciciHedef.z;
        yuva.hedefRotY = this._geciciHedef.rotY;

        if (this.azHareket) {
          yuva.x = yuva.hedefX;
          yuva.y = yuva.hedefY;
          yuva.z = yuva.hedefZ;
          yuva.rotY = yuva.hedefRotY;
          yuva.olcek = 1;
          yuva.vy = 0;
          yuva.gecikme = 0;
          yuva.dusuyor = false;
          yuva.yerlesiyor = false;
        } else if (hedefDegisti) {
          if (yuva.dusuyor && yuva.gecikme > 0) {
            yuva.x = yuva.hedefX;
            yuva.y = yuva.hedefY + DUSUS_YUKSEKLIGI;
            yuva.z = yuva.hedefZ;
            yuva.rotY = yuva.hedefRotY;
          } else {
            yuva.yerlesiyor = true;
          }
        }
      } else {
        yeniEklenecekler.push({
          anahtar: istek.anahtar,
          hex: istek.hex,
          x: this._geciciHedef.x,
          y: this._geciciHedef.y,
          z: this._geciciHedef.z,
          rotY: this._geciciHedef.rotY,
        });
      }
    }

    // Eslesmeyen aktif kutulari cikis durumuna al
    for (let i = 0; i < AZAMI_KUTU; i += 1) {
      const yuva = this.yuvalar[i];
      if (yuva.durum === 1 && !korunanIndeksler.has(i)) {
        if (this.azHareket) {
          yuva.durum = 0;
          yuva.olcek = 0;
          yuva.vx = 0;
          yuva.vy = 0;
          yuva.gecikme = 0;
          yuva.dusuyor = false;
          yuva.yerlesiyor = false;
        } else {
          yuva.durum = 2;
          yuva.vx = (yuva.x >= 0 ? 1 : -1) * 1.45;
          yuva.vy = 0;
          yuva.gecikme = 0;
          yuva.dusuyor = false;
          yuva.yerlesiyor = false;
        }
      }
    }

    // Yeni kutulari bos yuvalara yerlestir
    const yeniAdet = yeniEklenecekler.length;
    const gecikmeAdimi =
      yeniAdet > 1 ? Math.min(VARSAYILAN_GECIKME, AZAMI_TOPLAM_GECIKME / (yeniAdet - 1)) : 0;

    let renkDegisti = false;
    for (let n = 0; n < yeniAdet; n += 1) {
      let bosIdx = -1;
      for (let i = 0; i < AZAMI_KUTU; i += 1) {
        if (this.yuvalar[i].durum === 0) {
          bosIdx = i;
          break;
        }
      }
      if (bosIdx < 0) {
        for (let i = 0; i < AZAMI_KUTU; i += 1) {
          if (this.yuvalar[i].durum === 2) {
            bosIdx = i;
            break;
          }
        }
      }
      if (bosIdx < 0) break;

      const ek = yeniEklenecekler[n];
      const yuva = this.yuvalar[bosIdx];
      yuva.durum = 1;
      yuva.anahtar = ek.anahtar;
      yuva.hedefX = ek.x;
      yuva.hedefY = ek.y;
      yuva.hedefZ = ek.z;
      yuva.hedefRotY = ek.rotY;
      yuva.vx = 0;
      yuva.sekme = 0;
      yuva.renk.set(ek.hex);
      this.etiketAg.setColorAt(bosIdx, yuva.renk);
      renkDegisti = true;

      if (this.azHareket) {
        yuva.x = ek.x;
        yuva.y = ek.y;
        yuva.z = ek.z;
        yuva.rotY = ek.rotY;
        yuva.vy = 0;
        yuva.olcek = 1;
        yuva.gecikme = 0;
        yuva.dusuyor = false;
        yuva.yerlesiyor = false;
      } else {
        yuva.x = ek.x;
        yuva.y = ek.y + DUSUS_YUKSEKLIGI;
        yuva.z = ek.z;
        yuva.rotY = ek.rotY;
        yuva.vy = 0;
        yuva.olcek = 1;
        yuva.gecikme = n * gecikmeAdimi;
        yuva.dusuyor = true;
        yuva.yerlesiyor = false;
      }
    }

    this.hedefPaletSayisi =
      istenenler.length === 0 ? 1 : Math.min(AZAMI_PALET, Math.ceil(istenenler.length / PALET_KUTU));
    this.hedefGrupX = this.hedefPaletSayisi === 2 ? -PALET_ARALIK * 0.5 : 0;
    this.hedefBoyutX = PALET_EN + (this.hedefPaletSayisi - 1) * PALET_ARALIK;
    this.hedefBoyutY = enYuksekY;

    if (this.azHareket) {
      for (let p = 0; p < AZAMI_PALET; p += 1) {
        this.paletGorunurluk[p] = p < this.hedefPaletSayisi ? 1 : 0;
      }
      this.paletGrubu.position.x = this.hedefGrupX;
      this.boyut.x = this.hedefBoyutX;
      this.boyut.y = this.hedefBoyutY;
      this._paletleriYaz();
    }

    if (renkDegisti && this.etiketAg.instanceColor) {
      this.etiketAg.instanceColor.needsUpdate = true;
    }
    this._matrisleriYaz();
  }

  guncelle(dt) {
    const adim = Math.min(Math.max(Number(dt) || 0, 0), 0.05);
    let hareket = false;

    // Palet gorunurlugu ve grup ortalama
    let paletDegisti = false;
    for (let p = 0; p < AZAMI_PALET; p += 1) {
      const hedef = p < this.hedefPaletSayisi ? 1 : 0;
      if (Math.abs(this.paletGorunurluk[p] - hedef) > 1e-4) {
        if (this.azHareket) {
          this.paletGorunurluk[p] = hedef;
        } else {
          this.paletGorunurluk[p] = MathUtils.damp(this.paletGorunurluk[p], hedef, 7, adim);
          if (Math.abs(this.paletGorunurluk[p] - hedef) <= 1e-4) {
            this.paletGorunurluk[p] = hedef;
          } else {
            hareket = true;
          }
        }
        paletDegisti = true;
      }
    }
    if (paletDegisti) {
      this._paletleriYaz();
    }

    if (Math.abs(this.paletGrubu.position.x - this.hedefGrupX) > 1e-4) {
      if (this.azHareket) {
        this.paletGrubu.position.x = this.hedefGrupX;
      } else {
        this.paletGrubu.position.x = MathUtils.damp(
          this.paletGrubu.position.x,
          this.hedefGrupX,
          6,
          adim
        );
        if (Math.abs(this.paletGrubu.position.x - this.hedefGrupX) <= 1e-4) {
          this.paletGrubu.position.x = this.hedefGrupX;
        } else {
          hareket = true;
        }
      }
    }

    // Yumusak boyut.x ve boyut.y
    if (Math.abs(this.boyut.x - this.hedefBoyutX) > 1e-4) {
      if (this.azHareket) {
        this.boyut.x = this.hedefBoyutX;
      } else {
        this.boyut.x = MathUtils.damp(this.boyut.x, this.hedefBoyutX, 7, adim);
        if (Math.abs(this.boyut.x - this.hedefBoyutX) <= 1e-4) {
          this.boyut.x = this.hedefBoyutX;
        } else {
          hareket = true;
        }
      }
    }
    if (Math.abs(this.boyut.y - this.hedefBoyutY) > 1e-4) {
      if (this.azHareket) {
        this.boyut.y = this.hedefBoyutY;
      } else {
        this.boyut.y = MathUtils.damp(this.boyut.y, this.hedefBoyutY, 7, adim);
        if (Math.abs(this.boyut.y - this.hedefBoyutY) <= 1e-4) {
          this.boyut.y = this.hedefBoyutY;
        } else {
          hareket = true;
        }
      }
    }

    // Kutularin animasyonu
    let kutuDegisti = false;
    for (let i = 0; i < AZAMI_KUTU; i += 1) {
      const yuva = this.yuvalar[i];
      if (yuva.durum === 1) {
        if (yuva.gecikme > 0) {
          yuva.gecikme = Math.max(0, yuva.gecikme - adim);
          hareket = true;
          if (yuva.gecikme === 0) kutuDegisti = true;
        } else if (yuva.dusuyor) {
          yuva.vy -= YERCEKIMI * adim;
          yuva.y += yuva.vy * adim;
          if (yuva.yerlesiyor) {
            yuva.x = MathUtils.damp(yuva.x, yuva.hedefX, 10, adim);
            yuva.z = MathUtils.damp(yuva.z, yuva.hedefZ, 10, adim);
            yuva.rotY = MathUtils.damp(yuva.rotY, yuva.hedefRotY, 10, adim);
          }
          if (yuva.y <= yuva.hedefY) {
            yuva.y = yuva.hedefY;
            if (yuva.sekme === 0 && Math.abs(yuva.vy) > 0.6) {
              yuva.vy = -yuva.vy * 0.22;
              yuva.sekme = 1;
              hareket = true;
            } else {
              yuva.vy = 0;
              yuva.dusuyor = false;
            }
          } else {
            hareket = true;
          }
          kutuDegisti = true;
        } else if (yuva.yerlesiyor) {
          yuva.x = MathUtils.damp(yuva.x, yuva.hedefX, 10, adim);
          yuva.y = MathUtils.damp(yuva.y, yuva.hedefY, 10, adim);
          yuva.z = MathUtils.damp(yuva.z, yuva.hedefZ, 10, adim);
          yuva.rotY = MathUtils.damp(yuva.rotY, yuva.hedefRotY, 10, adim);
          if (
            Math.abs(yuva.x - yuva.hedefX) <= 1e-4 &&
            Math.abs(yuva.y - yuva.hedefY) <= 1e-4 &&
            Math.abs(yuva.z - yuva.hedefZ) <= 1e-4 &&
            Math.abs(yuva.rotY - yuva.hedefRotY) <= 1e-4
          ) {
            yuva.x = yuva.hedefX;
            yuva.y = yuva.hedefY;
            yuva.z = yuva.hedefZ;
            yuva.rotY = yuva.hedefRotY;
            yuva.yerlesiyor = false;
          } else {
            hareket = true;
          }
          kutuDegisti = true;
        }
      } else if (yuva.durum === 2) {
        hareket = true;
        yuva.x += yuva.vx * adim;
        yuva.olcek = Math.max(0, yuva.olcek - adim * 3.4);
        kutuDegisti = true;
        if (yuva.olcek <= 0.001) {
          yuva.durum = 0;
          yuva.olcek = 0;
          yuva.vx = 0;
        }
      }
    }

    if (kutuDegisti) {
      this._matrisleriYaz();
    }

    return hareket;
  }

  dispose() {
    const temizlenenDoku = new Set();
    const aglar = [this.rafAg, this.paletAg, this.kutuAg, this.etiketAg];
    for (let i = 0; i < aglar.length; i += 1) {
      const ag = aglar[i];
      if (!ag) continue;
      if (ag.geometry) ag.geometry.dispose();
      if (ag.material) {
        if (ag.material.map && !temizlenenDoku.has(ag.material.map)) {
          temizlenenDoku.add(ag.material.map);
          ag.material.map.dispose();
        }
        ag.material.dispose();
      }
      ag.dispose();
    }
    for (let i = 0; i < this.dokular.length; i += 1) {
      const d = this.dokular[i];
      if (d && !temizlenenDoku.has(d)) {
        temizlenenDoku.add(d);
        d.dispose();
      }
    }
    this.dokular.length = 0;
  }
}
