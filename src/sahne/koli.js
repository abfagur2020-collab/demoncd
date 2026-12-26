import {
  BoxGeometry,
  CanvasTexture,
  Color,
  DataTexture,
  Euler,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  LinearFilter,
  LinearMipmapLinearFilter,
  MathUtils,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  NoColorSpace,
  Quaternion,
  RGBAFormat,
  RepeatWrapping,
  SRGBColorSpace,
  UnsignedByteType,
  Vector3,
} from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RENKLER } from '../urunler.js';
import { kumasMalzemesi } from './kumas.js';

const AZAMI_PAKET = 60;
const EN = 0.9;
const DERINLIK = 0.62;
const YUKSEKLIK = 0.5;
const KALINLIK = 0.012;
const ACIK_DERECE = 128;
const KAPANAN_AZAMI = 44;

const LOGO_YOLLARI = [
  'M31 377V291A87 88 0 0 1 205 291V377Q167 373 167 340V291A49 50 0 0 0 69 291V340Q69 373 31 377Z',
  'M424 203H322A88 88 0 0 0 322 379H424Q418 340 385 340H322A49.500 49.500 0 0 1 322 241H385Q418 241 424 203Z',
  'M458 203H560A88 88 0 0 1 560 379H458Q464 340 497 340H560A49.500 49.500 0 0 0 560 241H497Q464 241 458 203Z',
];
const SERIT_YOLU = 'M33 416H643V475H33Z';

const _matris = new Matrix4();
const _konum = new Vector3();
const _olcek = new Vector3();
const _euler = new Euler();
const _yonelim = new Quaternion();
const _beyaz = new Color(0xffffff);

function tohumlu(i) {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function kraftZeminCiz(ctx, g, y, olukSikligi = 96) {
  ctx.fillStyle = '#B98B5E';
  ctx.fillRect(0, 0, g, y);

  for (let x = 0; x < g; x += 1) {
    const faz = (x / g) * olukSikligi * Math.PI * 2;
    const oluk = Math.sin(faz) * 0.5 + 0.5;
    const alpha = 0.028 * oluk;
    ctx.fillStyle = `rgba(38, 22, 12, ${alpha.toFixed(4)})`;
    ctx.fillRect(x, 0, 1, y);
  }

  const lifSayisi = Math.round((g * y) / 140);
  for (let i = 0; i < lifSayisi; i += 1) {
    const r1 = tohumlu(i * 3 + 1);
    const r2 = tohumlu(i * 3 + 2);
    const r3 = tohumlu(i * 3 + 3);
    const x = r1 * g;
    const py = r2 * y;
    const boy = 3 + r3 * 11;
    const aci = (tohumlu(i * 7 + 5) - 0.5) * 1.4;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(245, 226, 198, 0.09)' : 'rgba(58, 34, 18, 0.08)';
    ctx.lineWidth = 0.8 + (i % 2) * 0.5;
    ctx.beginPath();
    ctx.moveTo(x, py);
    ctx.lineTo(x + Math.cos(aci) * boy, py + Math.sin(aci) * boy);
    ctx.stroke();
  }

  const benekSayisi = Math.round((g * y) / 900);
  for (let i = 0; i < benekSayisi; i += 1) {
    const x = tohumlu(i * 11 + 9) * g;
    const py = tohumlu(i * 13 + 4) * y;
    ctx.fillStyle = 'rgba(46, 26, 14, 0.12)';
    ctx.fillRect(x, py, 1.4, 1.4);
  }
}

function kartonDokulariUret() {
  if (typeof document === 'undefined') {
    const veri = new Uint8Array([185, 139, 94, 255]);
    const yedek = new DataTexture(veri, 1, 1, RGBAFormat, UnsignedByteType);
    yedek.colorSpace = SRGBColorSpace;
    yedek.needsUpdate = true;
    return { duz: yedek, kabartma: null, onYuz: yedek };
  }

  const karTuval = document.createElement('canvas');
  karTuval.width = 512;
  karTuval.height = 512;
  const karCtx = karTuval.getContext('2d');
  kraftZeminCiz(karCtx, 512, 512, 84);

  const duz = new CanvasTexture(karTuval);
  duz.colorSpace = SRGBColorSpace;
  duz.wrapS = RepeatWrapping;
  duz.wrapT = RepeatWrapping;
  duz.anisotropy = 4;

  const kabTuval = document.createElement('canvas');
  kabTuval.width = 256;
  kabTuval.height = 256;
  const kabCtx = kabTuval.getContext('2d');
  kabCtx.fillStyle = '#808080';
  kabCtx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 1) {
    const v = Math.round(128 + Math.sin((x / 256) * 84 * Math.PI * 2) * 26);
    kabCtx.fillStyle = `rgb(${v},${v},${v})`;
    kabCtx.fillRect(x, 0, 1, 256);
  }
  for (let i = 0; i < 650; i += 1) {
    const v = i % 2 === 0 ? 156 : 102;
    kabCtx.strokeStyle = `rgba(${v},${v},${v},0.35)`;
    kabCtx.beginPath();
    const x = tohumlu(i * 5 + 1) * 256;
    const y = tohumlu(i * 5 + 2) * 256;
    kabCtx.moveTo(x, y);
    kabCtx.lineTo(x + (tohumlu(i * 5 + 3) - 0.5) * 10, y + (tohumlu(i * 5 + 4) - 0.5) * 8);
    kabCtx.stroke();
  }
  const kabartma = new CanvasTexture(kabTuval);
  kabartma.colorSpace = NoColorSpace;
  kabartma.wrapS = RepeatWrapping;
  kabartma.wrapT = RepeatWrapping;
  kabartma.magFilter = LinearFilter;
  kabartma.minFilter = LinearMipmapLinearFilter;

  const onTuval = document.createElement('canvas');
  onTuval.width = 1024;
  onTuval.height = 576;
  const onCtx = onTuval.getContext('2d');
  kraftZeminCiz(onCtx, 1024, 576, 128);

  if (typeof Path2D !== 'undefined') {
    const vbX = 24;
    const vbY = 196;
    const vbG = 626;
    const vbYuks = 286;
    const hedefG = 420;
    const olcek = hedefG / vbG;
    const hedefYuks = vbYuks * olcek;
    const sol = (1024 - hedefG) * 0.5;
    const ust = (576 - hedefYuks) * 0.5 - 6;

    onCtx.save();
    onCtx.translate(sol - vbX * olcek, ust - vbY * olcek);
    onCtx.scale(olcek, olcek);

    onCtx.fillStyle = '#141112';
    onCtx.globalAlpha = 0.9;
    for (let i = 0; i < LOGO_YOLLARI.length; i += 1) {
      onCtx.fill(new Path2D(LOGO_YOLLARI[i]));
    }

    onCtx.fillStyle = '#D8232A';
    onCtx.globalAlpha = 0.92;
    onCtx.fill(new Path2D(SERIT_YOLU));

    onCtx.fillStyle = '#ECEAE7';
    onCtx.globalAlpha = 0.95;
    onCtx.font = "800 38px 'Sofia Sans Extra Condensed Variable', 'Arial Narrow', sans-serif";
    onCtx.textBaseline = 'middle';
    const harfler = 'COLLECTION'.split('');
    const basX = 88;
    const bitX = 588;
    const adim = (bitX - basX) / (harfler.length - 1);
    onCtx.textAlign = 'center';
    for (let i = 0; i < harfler.length; i += 1) {
      onCtx.fillText(harfler[i], basX + i * adim, 446.5);
    }

    onCtx.restore();
  }

  const onYuz = new CanvasTexture(onTuval);
  onYuz.colorSpace = SRGBColorSpace;
  onYuz.anisotropy = 8;

  return { duz, kabartma, onYuz };
}

function katliUrunGeometrisi() {
  const g = 0.38;
  const y = 0.055;
  const d = 0.27;
  const geo = new RoundedBoxGeometry(g, y, d, 5, 0.018);

  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const adet = pos.count;
  const bilgi = new Float32Array(adet * 4);
  const yariG = g * 0.5;
  const yariY = y * 0.5;
  const yariD = d * 0.5;

  for (let i = 0; i < adet; i += 1) {
    let px = pos.getX(i);
    let py = pos.getY(i);
    let pz = pos.getZ(i);

    const nx = px / yariG;
    const ny = py / yariY;
    const nz = pz / yariD;

    const kubbe = Math.max(0, (1 - nx * nx * 0.72) * (1 - nz * nz * 0.72));
    py += ny * kubbe * 0.0065;

    const kenarYakinlik = Math.max(Math.abs(nx), Math.abs(nz));
    let katOluk = 0;
    if (kenarYakinlik > 0.72 && Math.abs(ny) < 0.85) {
      const katDalga = Math.cos(ny * Math.PI * 2.0);
      katOluk = Math.max(0, -katDalga) * ((kenarYakinlik - 0.72) / 0.28);
      const iceri = 1 - katOluk * 0.032;
      px *= iceri;
      pz *= iceri;
    }

    const koseYumusa = 1 - Math.pow(Math.abs(nx * nz), 2) * 0.035;
    px *= koseYumusa;
    pz *= koseYumusa;

    pos.setXYZ(i, px, py, pz);

    if (uv) {
      uv.setXY(i, px + py * 0.5 + 0.5, pz + py * 0.5 + 0.5);
    }

    const altKararma = MathUtils.lerp(0.58, 1.0, MathUtils.clamp((ny + 1) * 0.5, 0, 1));
    const golge = MathUtils.clamp(altKararma * (1 - katOluk * 0.34), 0.35, 1.0);
    bilgi[i * 4] = golge;
    bilgi[i * 4 + 1] = 0;
    bilgi[i * 4 + 2] = 0;
    bilgi[i * 4 + 3] = 1;
  }

  geo.setAttribute('aBilgi', new Float32BufferAttribute(bilgi, 4));
  geo.deleteAttribute('normal');
  const kaynasik = mergeVertices(geo, 1e-4);
  geo.dispose();
  kaynasik.computeVertexNormals();
  return kaynasik;
}

function renkCoz(renkId) {
  if (RENKLER && RENKLER[renkId] && RENKLER[renkId].hex) {
    return RENKLER[renkId].hex;
  }
  if (typeof renkId === 'string' && renkId.startsWith('#')) return renkId;
  return '#6E1430';
}

export class KoliSahnesi extends Group {
  constructor({ azHareket = false } = {}) {
    super();
    this.azHareket = Boolean(azHareket);

    const { duz, kabartma, onYuz } = kartonDokulariUret();
    this.dokular = [duz, kabartma, onYuz].filter(Boolean);

    const kraftMat = new MeshStandardMaterial({
      map: duz,
      bumpMap: kabartma,
      bumpScale: 0.0035,
      roughness: 0.88,
      metalness: 0.0,
    });

    const onMat = new MeshStandardMaterial({
      map: onYuz,
      bumpMap: kabartma,
      bumpScale: 0.003,
      roughness: 0.86,
      metalness: 0.0,
    });

    const icMat = new MeshStandardMaterial({
      map: duz,
      bumpMap: kabartma,
      bumpScale: 0.004,
      color: new Color('#a6794e'),
      roughness: 0.92,
      metalness: 0.0,
    });

    const taban = new Mesh(new BoxGeometry(EN - KALINLIK * 2, KALINLIK, DERINLIK - KALINLIK * 2), icMat);
    taban.position.set(0, KALINLIK * 0.5, 0);
    taban.receiveShadow = true;

    const onDuvarMalzemeleri = [kraftMat, kraftMat, kraftMat, kraftMat, onMat, icMat];
    const onDuvar = new Mesh(new BoxGeometry(EN, YUKSEKLIK, KALINLIK), onDuvarMalzemeleri);
    onDuvar.position.set(0, YUKSEKLIK * 0.5, DERINLIK * 0.5 - KALINLIK * 0.5);
    onDuvar.receiveShadow = true;

    const arkaDuvarMalzemeleri = [kraftMat, kraftMat, kraftMat, kraftMat, icMat, kraftMat];
    const arkaDuvar = new Mesh(new BoxGeometry(EN, YUKSEKLIK, KALINLIK), arkaDuvarMalzemeleri);
    arkaDuvar.position.set(0, YUKSEKLIK * 0.5, -DERINLIK * 0.5 + KALINLIK * 0.5);
    arkaDuvar.receiveShadow = true;

    const solDuvarMalzemeleri = [icMat, kraftMat, kraftMat, kraftMat, kraftMat, kraftMat];
    const solDuvar = new Mesh(new BoxGeometry(KALINLIK, YUKSEKLIK, DERINLIK - KALINLIK * 2), solDuvarMalzemeleri);
    solDuvar.position.set(-EN * 0.5 + KALINLIK * 0.5, YUKSEKLIK * 0.5, 0);
    solDuvar.receiveShadow = true;

    const sagDuvarMalzemeleri = [kraftMat, icMat, kraftMat, kraftMat, kraftMat, kraftMat];
    const sagDuvar = new Mesh(new BoxGeometry(KALINLIK, YUKSEKLIK, DERINLIK - KALINLIK * 2), sagDuvarMalzemeleri);
    sagDuvar.position.set(EN * 0.5 - KALINLIK * 0.5, YUKSEKLIK * 0.5, 0);
    sagDuvar.receiveShadow = true;

    this.add(taban, onDuvar, arkaDuvar, solDuvar, sagDuvar);

    const onArkaKapakBoy = DERINLIK * 0.5;
    const yanKapakBoy = DERINLIK * 0.45;
    const kapakKalinlik = KALINLIK * 0.85;
    const kapakMalzemeleri = [kraftMat, kraftMat, kraftMat, icMat, kraftMat, kraftMat];

    this.menteseOn = new Group();
    this.menteseOn.position.set(0, YUKSEKLIK, DERINLIK * 0.5 - KALINLIK * 0.5);
    const kapakOn = new Mesh(new BoxGeometry(EN - 0.004, kapakKalinlik, onArkaKapakBoy), kapakMalzemeleri);
    kapakOn.position.set(0, kapakKalinlik * 0.5, -onArkaKapakBoy * 0.5);
    this.menteseOn.add(kapakOn);

    this.menteseArka = new Group();
    this.menteseArka.position.set(0, YUKSEKLIK, -DERINLIK * 0.5 + KALINLIK * 0.5);
    const kapakArka = new Mesh(new BoxGeometry(EN - 0.004, kapakKalinlik, onArkaKapakBoy), kapakMalzemeleri);
    kapakArka.position.set(0, kapakKalinlik * 0.5, onArkaKapakBoy * 0.5);
    this.menteseArka.add(kapakArka);

    this.menteseSol = new Group();
    this.menteseSol.position.set(-EN * 0.5 + KALINLIK * 0.5, YUKSEKLIK - 0.0125, 0);
    const kapakSol = new Mesh(
      new BoxGeometry(yanKapakBoy, kapakKalinlik, DERINLIK - KALINLIK * 2 - 0.006),
      kapakMalzemeleri
    );
    kapakSol.position.set(yanKapakBoy * 0.5, kapakKalinlik * 0.5, 0);
    this.menteseSol.add(kapakSol);

    this.menteseSag = new Group();
    this.menteseSag.position.set(EN * 0.5 - KALINLIK * 0.5, YUKSEKLIK - 0.0125, 0);
    const kapakSag = new Mesh(
      new BoxGeometry(yanKapakBoy, kapakKalinlik, DERINLIK - KALINLIK * 2 - 0.006),
      kapakMalzemeleri
    );
    kapakSag.position.set(-yanKapakBoy * 0.5, kapakKalinlik * 0.5, 0);
    this.menteseSag.add(kapakSag);

    this.add(this.menteseOn, this.menteseArka, this.menteseSol, this.menteseSag);

    this.kapakHedef = 0;
    this.kapakSimdiki = 0;
    this.kapakIstek = 0;
    this._kapakUygula(0);

    const paketGeo = katliUrunGeometrisi();
    this.paketMalzeme = kumasMalzemesi('#ffffff', { azHareket: true });
    this.paketMalzeme.userData.sahneYonetir = true;
    this.paketAg = new InstancedMesh(paketGeo, this.paketMalzeme, AZAMI_PAKET);
    this.paketAg.frustumCulled = false;
    this.paketAg.receiveShadow = true;

    this.yuvalar = new Array(AZAMI_PAKET);
    for (let i = 0; i < AZAMI_PAKET; i += 1) {
      const sutun = i & 1;
      const sira = (i >> 1) & 1;
      const kat = i >> 2;
      const hedefX = (sutun === 0 ? -0.202 : 0.202) + (tohumlu(i * 3 + 1) - 0.5) * 0.009;
      const hedefZ = (sira === 0 ? -0.142 : 0.142) + (tohumlu(i * 3 + 2) - 0.5) * 0.009;
      const hedefY = KALINLIK + 0.0275 + kat * 0.039;
      const sapmaY = (tohumlu(i * 3 + 3) - 0.5) * 0.045;

      this.yuvalar[i] = {
        durum: 0,
        x: hedefX,
        y: hedefY,
        z: hedefZ,
        hedefY,
        sapmaY,
        vy: 0,
        olcek: 0,
        gecikme: 0,
        sekme: 0,
        renk: new Color(0xffffff),
      };

      _matris.makeScale(0, 0, 0);
      this.paketAg.setMatrixAt(i, _matris);
      this.paketAg.setColorAt(i, _beyaz);
    }
    this.paketAg.count = 0;
    this.paketAg.instanceMatrix.needsUpdate = true;
    if (this.paketAg.instanceColor) this.paketAg.instanceColor.needsUpdate = true;

    this.aktifAdet = 0;
    this.add(this.paketAg);
  }

  setKapak(deger) {
    // Boş ya da ağzına kadar dolu koli kapanmaz
    const kapanir = this.aktifAdet > 0 && this.aktifAdet <= KAPANAN_AZAMI;
    this.kapakIstek = MathUtils.clamp(Number(deger) || 0, 0, 1);
    this.kapakHedef = kapanir ? this.kapakIstek : 0;
    if (this.azHareket) {
      this.kapakSimdiki = this.kapakHedef;
      this._kapakUygula(this.kapakSimdiki);
    }
  }

  _kapakUygula(kapaliOrani) {
    const acikRadyan = MathUtils.degToRad(ACIK_DERECE);
    // Gerçek koli gibi: önce yan kapaklar, onlar yatınca ön ve arka kapaklar
    const yanOran = MathUtils.clamp(kapaliOrani / 0.45, 0, 1);
    const onArkaAci = (1 - MathUtils.clamp((kapaliOrani - 0.45) / 0.55, 0, 1)) * acikRadyan;
    const yanAci = (1 - yanOran) * acikRadyan;

    this.menteseOn.rotation.x = onArkaAci;
    this.menteseArka.rotation.x = -onArkaAci;
    this.menteseSol.rotation.z = yanAci;
    this.menteseSag.rotation.z = -yanAci;
  }

  setKoli(koli) {
    const liste = Array.isArray(koli) ? koli : [];
    const yeniRenkler = [];

    for (let i = 0; i < liste.length && yeniRenkler.length < AZAMI_PAKET; i += 1) {
      const kalem = liste[i];
      if (!kalem) continue;
      const seri = Math.max(0, Math.floor(Number(kalem.seri) || 0));
      const hex = renkCoz(kalem.renk);
      for (let s = 0; s < seri && yeniRenkler.length < AZAMI_PAKET; s += 1) {
        yeniRenkler.push(hex);
      }
    }

    const yeniAdet = yeniRenkler.length;
    const eskiAdet = this.aktifAdet;
    const aninda = this.azHareket;

    let renkDegisti = false;
    let matrisDegisti = false;

    const ortak = Math.min(eskiAdet, yeniAdet);
    let kuyrukGecikme = 0;
    let enUstY = 0.92;
    for (let i = 0; i < ortak; i += 1) {
      const yuva = this.yuvalar[i];
      yuva.renk.set(yeniRenkler[i]);
      this.paketAg.setColorAt(i, yuva.renk);
      renkDegisti = true;
      if (yuva.durum !== 1) {
        yuva.durum = 1;
        yuva.olcek = 1;
        yuva.gecikme = 0;
      }
      if (yuva.gecikme > kuyrukGecikme) kuyrukGecikme = yuva.gecikme;
      if (yuva.y > yuva.hedefY + 0.01 && yuva.y > enUstY) enUstY = yuva.y;
    }

    if (yeniAdet > eskiAdet) {
      const basGecikme = kuyrukGecikme > 0 ? kuyrukGecikme + 0.06 : 0;
      for (let i = eskiAdet; i < yeniAdet; i += 1) {
        const yuva = this.yuvalar[i];
        yuva.renk.set(yeniRenkler[i]);
        this.paketAg.setColorAt(i, yuva.renk);
        renkDegisti = true;
        yuva.durum = 1;
        yuva.sekme = 0;
        if (aninda) {
          yuva.y = yuva.hedefY;
          yuva.vy = 0;
          yuva.olcek = 1;
          yuva.gecikme = 0;
          matrisDegisti = true;
        } else {
          const sira = i - eskiAdet;
          yuva.y = Math.max(enUstY + 0.04, yuva.hedefY + 0.52) + Math.min(sira, 12) * 0.03;
          yuva.vy = -0.35;
          yuva.olcek = 1;
          yuva.gecikme = basGecikme + sira * 0.06;
          matrisDegisti = true;
        }
      }
    } else if (yeniAdet < eskiAdet) {
      for (let i = yeniAdet; i < eskiAdet; i += 1) {
        const yuva = this.yuvalar[i];
        if (aninda || yuva.durum === 0) {
          yuva.durum = 0;
          yuva.olcek = 0;
          yuva.gecikme = 0;
          matrisDegisti = true;
        } else {
          yuva.durum = 2;
          yuva.vy = 1.45;
          yuva.gecikme = (eskiAdet - 1 - i) * 0.03;
          matrisDegisti = true;
        }
      }
    }

    this.aktifAdet = yeniAdet;
    this.setKapak(this.kapakIstek);

    if (renkDegisti && this.paketAg.instanceColor) {
      this.paketAg.instanceColor.needsUpdate = true;
    }
    if (matrisDegisti) {
      this._matrisleriYaz();
    }
  }

  _matrisleriYaz() {
    let enSonGorunen = -1;
    for (let i = 0; i < AZAMI_PAKET; i += 1) {
      const yuva = this.yuvalar[i];
      if (yuva.durum === 0 || (yuva.durum === 1 && yuva.gecikme > 0) || yuva.olcek <= 0.001) {
        _matris.makeScale(0, 0, 0);
        this.paketAg.setMatrixAt(i, _matris);
      } else {
        enSonGorunen = i;
        _konum.set(yuva.x, yuva.y, yuva.z);
        _euler.set(0, yuva.sapmaY, 0);
        _yonelim.setFromEuler(_euler);
        _olcek.set(yuva.olcek, yuva.olcek, yuva.olcek);
        _matris.compose(_konum, _yonelim, _olcek);
        this.paketAg.setMatrixAt(i, _matris);
      }
    }
    this.paketAg.count = enSonGorunen + 1;
    this.paketAg.instanceMatrix.needsUpdate = true;
  }

  guncelle(dt) {
    let hareket = false;

    // Paketler havadayken kapak kapanmaya başlamaz
    let havada = false;
    for (let i = 0; i < this.aktifAdet && !havada; i += 1) {
      const yuva = this.yuvalar[i];
      havada = yuva.gecikme > 0 || yuva.y > yuva.hedefY + 0.002;
    }
    const kapakBekler = havada && this.kapakHedef > this.kapakSimdiki;

    if (!kapakBekler && Math.abs(this.kapakSimdiki - this.kapakHedef) > 1e-4) {
      if (this.azHareket) {
        this.kapakSimdiki = this.kapakHedef;
      } else {
        this.kapakSimdiki = MathUtils.damp(this.kapakSimdiki, this.kapakHedef, 6, dt);
        if (Math.abs(this.kapakSimdiki - this.kapakHedef) <= 1e-4) {
          this.kapakSimdiki = this.kapakHedef;
        } else {
          hareket = true;
        }
      }
      this._kapakUygula(this.kapakSimdiki);
    }

    let paketDegisti = false;
    for (let i = 0; i < AZAMI_PAKET; i += 1) {
      const yuva = this.yuvalar[i];
      if (yuva.durum === 1) {
        if (yuva.gecikme > 0) {
          yuva.gecikme = Math.max(0, yuva.gecikme - dt);
          hareket = true;
          if (yuva.gecikme === 0) paketDegisti = true;
        } else if (yuva.y > yuva.hedefY || Math.abs(yuva.vy) > 1e-4) {
          yuva.vy -= 11.5 * dt;
          yuva.y += yuva.vy * dt;
          if (yuva.y <= yuva.hedefY) {
            yuva.y = yuva.hedefY;
            if (yuva.sekme === 0 && Math.abs(yuva.vy) > 0.45) {
              yuva.vy = Math.min(0.95, -yuva.vy * 0.2);
              yuva.sekme = 1;
              hareket = true;
            } else {
              yuva.vy = 0;
            }
          } else {
            hareket = true;
          }
          paketDegisti = true;
        }
      } else if (yuva.durum === 2) {
        hareket = true;
        if (yuva.gecikme > 0) {
          yuva.gecikme = Math.max(0, yuva.gecikme - dt);
        } else {
          yuva.vy += 4.2 * dt;
          yuva.y += yuva.vy * dt;
          yuva.olcek = Math.max(0, yuva.olcek - dt * 3.8);
          paketDegisti = true;
          if (yuva.olcek <= 0.001) {
            yuva.durum = 0;
            yuva.olcek = 0;
            yuva.vy = 0;
          }
        }
      }
    }

    if (paketDegisti) {
      this._matrisleriYaz();
    }

    return hareket;
  }

  dispose() {
    const temizlenenGeo = new Set();
    const temizlenenMat = new Set();
    this.traverse((nesne) => {
      if (!nesne.isMesh) return;
      if (nesne.geometry && !temizlenenGeo.has(nesne.geometry)) {
        temizlenenGeo.add(nesne.geometry);
        nesne.geometry.dispose();
      }
      const mats = Array.isArray(nesne.material) ? nesne.material : [nesne.material];
      for (let i = 0; i < mats.length; i += 1) {
        const m = mats[i];
        if (m && !temizlenenMat.has(m)) {
          temizlenenMat.add(m);
          m.dispose();
        }
      }
    });
    this.paketAg.dispose();
    const temizlenenDoku = new Set();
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
