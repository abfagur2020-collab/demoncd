// 3D Askıda Giysi Rayı ve Fizik Motoru (NCD Tekstil)
// 54 ürünlük katalog için gerçek 3D askı modelleri (`public/models/aski-*.glb`) +
// gerçek zamanlı köşe-bazlı kumaş dalga/rüzgâr/eylemsizlik deformasyonu,
// askı sarkacı, ikincil etiket sarkacı, ray kayma dinamiği ve iki modlu (rail / detail) koreografi.
import {
  AgXToneMapping,
  Box3,
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DataTexture,
  DirectionalLight,
  DoubleSide,
  DynamicDrawUsage,
  Group,
  HemisphereLight,
  LinearFilter,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PCFSoftShadowMap,
  PMREMGenerator,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  Raycaster,
  RGBAFormat,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  UnsignedByteType,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { KATALOG, urunBul, renkBul } from '../urunler.js';
import { KoliSahnesi } from './koli.js';
import { PaletSahnesi } from './palet.js';
import { orguNormalHaritasi } from './kumas.js';
import { desenTipi, desenUret, parcaFizikVerisi, parcaGeometriVerisi } from './askidaDesen.js';
import { AskiFizik, KumasFizik, TekSecimKuyrugu } from './kumasFizik.js';
import { dokuOnbellek, dokuSetiAl, dokuSetiTemizle, etiketDokuAl, etiketDokusunuBirak } from './askidaDoku.js';
import { detayParcalariOlustur, kalibiSekillendir } from './askidaDetay.js';
import { modelYukle } from './yukle.js';

const CIZIMLI_BOLUMLER = new Set(['vitrin', 'toptan', 'kombin', 'koli']);
const GORUNUM_HARITA = {
  'ana-sayfa': null,
  aski: 'vitrin',
  katalog: null,
  toptan: 'toptan',
  kombin: 'kombin',
  siparis: null,
};

const RAIL_Y = 2.16;
const GARMENT_UST_Y = -0.215;
const GARMENT_ALT_Y = -0.185;
const HANGER_YARI_EN = 0.19;
const SLOT_SAYISI = 7;
const KOMBIN_SLOT_SAYISI = 16;
const EKRAN_ESIK = 800;
const TAN14 = Math.tan(MathUtils.degToRad(14));
const BEYAZ = new Color(0xffffff);
const DINLENME_YAW = 1.12; // ~64 derece profil açısı

const GLB_LISTESI = [
  'aski-bluz',
  'aski-body',
  'aski-uzunkol',
  'aski-fermuarli',
  'aski-palazzo',
  'aski-yuruyus',
  'aski-balon',
  'aski-ispanyol',
];

const _v1 = new Vector3();

function metinFaz(metin) {
  let h = 2166136261;
  const s = String(metin || 'ncd');
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}

/** 54 ürünün her birini en uygun gerçek 3D askı `.glb` parçalarına eşler. */
function urunGlbPlani(urun) {
  const ad = `${urun?.ad || ''} ${urun?.kisa || ''}`.toLocaleLowerCase('tr-TR');
  const tip = desenTipi(urun);

  if (tip === 'takim') {
    const ustGlb = ad.includes('fermuar') ? 'aski-fermuarli' : 'aski-uzunkol';
    const altGlb = ad.includes('balon') ? 'aski-balon' : 'aski-palazzo';
    return [
      { glb: ustGlb, tip: 'ust', olcek: 1.12, ofsetY: 0, ziper: null },
      { glb: altGlb, tip: 'alt', olcek: 0.78, ofsetY: -0.58, ziper: false },
    ];
  }

  if (urun?.model) {
    const ustMu = tip === 'ust' || tip === 'body';
    return [{ glb: `aski-${urun.model}`, tip: ustMu ? 'ust' : 'alt', olcek: ustMu ? 1.38 : 1.12, ofsetY: 0, ziper: null }];
  }

  if (tip === 'body') {
    const kolsuz = ad.includes('sıfır kol') || ad.includes('kolsuz');
    return [{ glb: kolsuz ? 'aski-body' : 'aski-uzunkol', tip: 'ust', olcek: 1.42, ofsetY: 0, ziper: null }];
  }

  if (tip === 'ust') {
    const fermuar = ad.includes('fermuar') || ad.includes('kapüşon') || ad.includes('mont');
    const buzgulu = ad.includes('büzgülü');
    const glb = fermuar ? 'aski-fermuarli' : buzgulu ? 'aski-bluz' : 'aski-uzunkol';
    return [{ glb, tip: 'ust', olcek: 1.38, ofsetY: 0, ziper: null }];
  }

  if (tip === 'balon') return [{ glb: 'aski-balon', tip: 'alt', olcek: 1.12, ofsetY: 0, ziper: false }];
  if (tip === 'ispanyol') return [{ glb: 'aski-ispanyol', tip: 'alt', olcek: 1.12, ofsetY: 0, ziper: false }];
  if (tip === 'tayt' || tip === 'battal-tayt') {
    const glb = ad.includes('ispanyol') ? 'aski-ispanyol' : 'aski-yuruyus';
    return [{ glb, tip: 'alt', olcek: tip === 'battal-tayt' ? 1.18 : 1.12, ofsetY: 0, ziper: false }];
  }
  if (tip === 'palazzo' || tip === 'battal-palazzo') {
    return [{ glb: 'aski-palazzo', tip: 'alt', olcek: tip === 'battal-palazzo' ? 1.18 : 1.12, ofsetY: 0, ziper: false }];
  }
  return [{ glb: 'aski-yuruyus', tip: 'alt', olcek: 1.12, ofsetY: 0, ziper: false }];
}

function silindirAra(x1, y1, z1, x2, y2, z2, yaricap, radyal = 8) {
  const yon = new Vector3(x2 - x1, y2 - y1, z2 - z1);
  const uzunluk = yon.length();
  const geo = new CylinderGeometry(yaricap, yaricap, Math.max(0.0001, uzunluk), radyal, 1, false);
  if (uzunluk > 0.00001) {
    geo.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), yon.normalize()));
  }
  geo.translate((x1 + x2) * 0.5, (y1 + y2) * 0.5, (z1 + z2) * 0.5);
  return geo;
}

function birlestir(parcalar) {
  const birlik = mergeGeometries(parcalar, false);
  for (const p of parcalar) p.dispose();
  return birlik;
}

function askiGeometrileriYap() {
  const kanca = new TorusGeometry(0.028, 0.0044, 8, 28, Math.PI * 1.55);
  kanca.rotateZ(-Math.PI * 0.275);
  const kancaUcuX = 0.018;
  const kancaUcuY = -0.021;
  const boyunParcalari = [silindirAra(kancaUcuX, kancaUcuY, 0, 0, -0.132, 0, 0.0044, 8)];
  const boyunEki = new SphereGeometry(0.005, 8, 8);
  boyunEki.translate(kancaUcuX, kancaUcuY, 0);
  boyunParcalari.push(boyunEki);
  const boyun = birlestir(boyunParcalari);

  // Kavisli terzi ahşap/mat askı omuzu: omuzlara tam oturur
  const omuzParcalari = [
    silindirAra(0, -0.13, 0, -HANGER_YARI_EN, -0.228, 0, 0.0068, 8),
    silindirAra(0, -0.13, 0, HANGER_YARI_EN, -0.228, 0, 0.0068, 8),
    silindirAra(-HANGER_YARI_EN, -0.228, 0, HANGER_YARI_EN, -0.228, 0, 0.0046, 8),
  ];
  for (const x of [-HANGER_YARI_EN, 0, HANGER_YARI_EN]) {
    const ek = new SphereGeometry(x === 0 ? 0.0082 : 0.0072, 8, 8);
    ek.translate(x, x === 0 ? -0.13 : -0.228, 0);
    omuzParcalari.push(ek);
  }
  const omuz = birlestir(omuzParcalari);

  const klipsGovde = birlestir([
    silindirAra(0, -0.13, 0, -1, -0.165, 0, 0.0054, 8),
    silindirAra(0, -0.13, 0, 1, -0.165, 0, 0.0054, 8),
    silindirAra(-1, -0.165, 0, 1, -0.165, 0, 0.0048, 8),
  ]);
  const klips = new RoundedBoxGeometry(0.026, 0.056, 0.04, 2, 0.006);
  return { kanca, boyun, omuz, klipsGovde, klips };
}

function temasGolgesiDokusu() {
  const N = 128;
  const veri = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y += 1) {
    const dy = (y / (N - 1)) * 2 - 1;
    for (let x = 0; x < N; x += 1) {
      const dx = (x / (N - 1)) * 2 - 1;
      const r = Math.min(1, Math.hypot(dx, dy));
      const yumusak = Math.pow(1 - r * r, 2.3);
      const idx = (y * N + x) * 4;
      veri[idx] = 20;
      veri[idx + 1] = 17;
      veri[idx + 2] = 18;
      veri[idx + 3] = Math.round(yumusak * 82);
    }
  }
  const doku = new DataTexture(veri, N, N, RGBAFormat, UnsignedByteType);
  doku.colorSpace = SRGBColorSpace;
  doku.magFilter = LinearFilter;
  doku.minFilter = LinearFilter;
  doku.needsUpdate = true;
  return doku;
}

/**
 * Yüklenen `.glb` şablonunu inceler: tüm mesh geometrilerini üst noktası Y=0,
 * X ve Z ortası 0 olacak şekilde hizalar; askı omuz/bel genişliğini ölçer.
 */
function glbSablonHazirla(kok) {
  kok.updateMatrixWorld(true);
  const kutu = new Box3().setFromObject(kok);
  const merkezX = (kutu.min.x + kutu.max.x) * 0.5;
  const merkezZ = (kutu.min.z + kutu.max.z) * 0.5;
  const ustY = kutu.max.y;
  const boy = Math.max(0.15, kutu.max.y - kutu.min.y);
  const en = Math.max(0.15, kutu.max.x - kutu.min.x);

  // Üst %15 bandındaki genişlik: askı omuzu / bel kıskaçları tam buraya oturur
  let ustSol = Infinity;
  let ustSag = -Infinity;
  const meshVerileri = [];

  kok.traverse((nesne) => {
    if (!nesne.isMesh || !nesne.geometry) return;
    const geo = nesne.geometry.clone();
    geo.applyMatrix4(nesne.matrixWorld);
    geo.translate(-merkezX, -ustY, -merkezZ);

    const posAttr = geo.attributes.position;
    const n = posAttr.count;
    const dinlenme = new Float32Array(n * 3);
    const agirlik = new Float32Array(n);

    for (let i = 0; i < n; i += 1) {
      const x = posAttr.getX(i);
      const y = posAttr.getY(i);
      const z = posAttr.getZ(i);
      dinlenme[i * 3] = x;
      dinlenme[i * 3 + 1] = y;
      dinlenme[i * 3 + 2] = z;

      const t = MathUtils.clamp(-y / boy, 0, 1);
      // Üst %10 askıya/omuzlara sabit (0), aşağı indikçe kumaş serbestçe dalgalanır (0 -> 1)
      agirlik[i] = t <= 0.08 ? 0 : Math.pow((t - 0.08) / 0.92, 1.35);

      if (t <= 0.16) {
        if (x < ustSol) ustSol = x;
        if (x > ustSag) ustSag = x;
      }
    }

    if (!geo.attributes.normal) geo.computeVertexNormals();
    const fermuarMi = String(nesne.name || '').toLowerCase() === 'fermuar';
    meshVerileri.push({
      ad: nesne.name || 'kumas',
      fermuarMi,
      geo,
      dinlenme,
      agirlik,
    });
  });

  const ustYariEn =
    Number.isFinite(ustSol) && Number.isFinite(ustSag) && ustSag - ustSol > 0.08
      ? (ustSag - ustSol) * 0.5
      : en * 0.42;

  return {
    meshVerileri,
    en,
    boy,
    ustYariEn,
  };
}

export function webglVar() {
  if (typeof document === 'undefined') return false;
  try {
    const tuval = document.createElement('canvas');
    const gl = tuval.getContext('webgl2') || tuval.getContext('webgl');
    if (!gl) return false;
    const eklenti = gl.getExtension('WEBGL_lose_context');
    if (eklenti) eklenti.loseContext();
    return true;
  } catch {
    return false;
  }
}

export function ortamKur(renderer, scene) {
  const pmrem = new PMREMGenerator(renderer);
  const oda = new RoomEnvironment();
  const hedef = pmrem.fromScene(oda, 0.04);
  oda.dispose();
  pmrem.dispose();
  scene.environment = hedef.texture;
  scene.environmentIntensity = 0.42;
  return hedef;
}

export class AskidaSahne {
  constructor(tuval, { azHareket = false, katalog = KATALOG, callbacks = {} } = {}) {
    this.tuval = tuval;
    this.azHareket = Boolean(azHareket);
    this.katalog = Array.isArray(katalog) && katalog.length > 0 ? katalog : KATALOG;
    this.aktifListe = this.katalog.slice();
    this.aktifKategori = 'tumu';
    this.callbacks = callbacks || {};

    this.en = tuval.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : 1280) || 1280;
    this.boy = tuval.clientHeight || (typeof window !== 'undefined' ? window.innerHeight : 720) || 720;
    const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
    this._ios = /iPhone|iPad|iPod/i.test(ua);
    this._mobil = this.en < EKRAN_ESIK || this._ios;

    this.renderer = new WebGLRenderer({
      canvas: tuval,
      alpha: true,
      antialias: true,
      powerPreference: this._mobil ? 'default' : 'high-performance',
    });
    this.renderer.toneMapping = AgXToneMapping;
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMappingExposure = 0.96;
    this.renderer.setClearColor(0x000000, 0);
    // Mobil / iOS'ta gölge haritasını kapat (GPU bellek ve takılmayı önler; temas gölgesi kalır)
    this.renderer.shadowMap.enabled = !this._mobil;
    this.renderer.shadowMap.type = PCFSoftShadowMap;
    this._anisotropi = Math.min(8, this.renderer.capabilities.getMaxAnisotropy()) || 4;
    if (this.tuval?.style) {
      this.tuval.style.touchAction = 'pan-y';
    }

    const cihazOrani = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    this.tavanDpr = Math.min(cihazOrani, this._mobil ? 2 : 2);
    this.dpr = this.tavanDpr;
    this.renderer.setPixelRatio(this.dpr);

    this.kareSureleri = new Float32Array(45);
    this.kareIndeks = 0;
    this.kareDolu = 0;
    this.iyiSure = 0;
    this.sonYukseltmeSn = -999;
    this.yoyoKilit = false;
    this.dusmeOncesiMs = 0;
    this.dprKilit = false;

    this.sahne = new Scene();
    this.kamera = new PerspectiveCamera(28, this.en / Math.max(1, this.boy), 0.1, 60);
    this.kamera.position.set(0, 1.52, 5.4);

    this.ortamHedefi = ortamKur(this.renderer, this.sahne);
    this._isiklariKur();
    this._temasGolgesiKur();
    this._paylasimKur();
    this._rayKur();

    // Gerçek 3D GLB giysi şablonları (yukle() ile önbelleğe alınır)
    this._glbSablonlar = new Map();

    // Toptan ve Koli yan sahneleri
    this.koliSahnesi = new KoliSahnesi({ azHareket: this.azHareket });
    this.koliSahnesi.visible = false;
    this.sahne.add(this.koliSahnesi);

    this.paletSahnesi = new PaletSahnesi({ azHareket: this.azHareket });
    this.paletSahnesi.visible = false;
    this.sahne.add(this.paletSahnesi);
    this._paletX = 0;
    this._paletY = 0;
    this._koliBoyutSonX = 1.2;
    this._koliBoyutSonY = 0.14;

    // Sanallaştırılmış 7 yuvalı ana giysi rayı havuzu
    this.vitrinSlotlar = [];
    for (let i = 0; i < SLOT_SAYISI; i += 1) {
      const slot = this._bosSlot(`v${i}`);
      slot.offset = i - 3;
      this.vitrinSlotlar.push(slot);
    }

    // Kombin rafı yuvaları (manken yok — askıda kombin)
    this.kombinSlotlar = [];
    for (let i = 0; i < KOMBIN_SLOT_SAYISI; i += 1) {
      this.kombinSlotlar.push(this._bosSlot(`k${i}`));
    }
    this.kombinUst = { id: 'bluz', renk: 'bordo' };
    this.kombinAlt = { id: 'palazzo', renk: 'siyah' };
    this.gorunum = 'aski';
    this.seri = 3;
    this._kombinKirli = true;

    // Durum
    this.mod = 'rail'; // 'rail' | 'detail'
    this.gorunumAd = 'aski';
    this.bolum = 'vitrin';
    this.aktifIndeks = 0;
    this.odakOffset = 0;
    this.renkTercihleri = new Map();
    this.seciliUrun = {
      id: this.aktifListe[0]?.id || 'bluz',
      renk: this.aktifListe[0]?.renkler?.[0] || 'bordo',
    };
    this.deneUrun = { ...this.seciliUrun };

    // Kuyruk yönetimi
    this._secimKuyrugu = new TekSecimKuyrugu();
    this._kuyrukNesil = 0;
    this._sonKuyrukHata = null;

    // Detay modu döndürme ve sürükleme fiziği
    this.detayAciHedef = 0;
    this.surukleHiz = 0;

    // Kamera hedefleri
    this.kamKonum = new Vector3(0, 1.52, 5.4);
    this.kamKonumHedef = new Vector3(0, 1.52, 5.4);
    this.kamBak = new Vector3(0, 1.46, 0);
    this.kamBakHedef = new Vector3(0, 1.46, 0);
    this.kaydirX = 0;
    this.kaydirY = 0;
    this.kaydirXHedef = 0;
    this.kaydirYHedef = 0;
    this._sonKaydirX = NaN;
    this._sonKaydirY = NaN;
    this._sonOran = NaN;

    // İmleç, ışın dökümü ve rüzgâr etkileşimi
    this._etkilesimli = true;
    this._raycaster = new Raycaster();
    this._imlecNdc = new Vector2(10, 10);
    this._imlecX = 0;
    this._imlecY = 0;
    this._oncekiImlecX = 0;
    this._oncekiImlecY = 0;
    this._surukleme = null;

    // Yaşam döngüsü
    this.zaman = 0;
    this.fps = 60;
    this.sonCizim = 0;
    this.sonUcgen = 0;
    this.aktif = false;
    this.ekranda = true;
    this.denemeAcik = false;
    this.baglamKayip = false;
    this.yuklendi = false;
    this._yokEdildi = false;
    this._rafNo = 0;
    this._sonMs = 0;

    this._donguBagli = (ms) => this._dongu(ms);
    this._olaylariBagla();
    this._boyutUygula(this.en, this.boy);
  }

  _cagir(ad, veri) {
    const fn = this.callbacks && this.callbacks[ad];
    if (typeof fn !== 'function') return;
    try {
      fn(veri);
    } catch (err) {
      console.error(`[AskidaSahne] callback ${ad} hatası:`, err);
    }
  }

  _urunBulAktif(id) {
    if (typeof id !== 'string') return null;
    return this.aktifListe.find((u) => u.id === id) || urunBul(id) || null;
  }

  _renkSec(urun, istenen) {
    if (!urun) return 'bordo';
    if (istenen && Array.isArray(urun.renkler) && urun.renkler.includes(istenen)) return istenen;
    const kayitli = this.renkTercihleri.get(urun.id);
    if (kayitli && Array.isArray(urun.renkler) && urun.renkler.includes(kayitli)) return kayitli;
    return (urun.renkler && urun.renkler[0]) || 'bordo';
  }

  _bilgiOlustur(urun, indeks, ek = {}) {
    if (!urun) return null;
    const renk = this._renkSec(urun, ek.renk);
    return {
      id: urun.id,
      kod: urun.kod,
      ad: urun.ad,
      index: indeks,
      total: this.aktifListe.length,
      renk,
      mode: this.mod,
      ...ek,
    };
  }

  _bosSlot(ad) {
    const root = new Group();
    root.name = `slot:${ad}`;
    const pivot = new Group();
    pivot.rotation.order = 'ZXY';
    root.add(pivot);

    const hitbox = new Mesh(this._paylasim.hitGeo, this._paylasim.hitMat);
    hitbox.position.set(0, -0.78, 0.02);
    hitbox.userData.slotAd = ad;
    pivot.add(hitbox);

    root.visible = false;
    this.sahne.add(root);

    const fiz = new AskiFizik({
      faz: metinFaz(ad) * Math.PI * 2,
      omZ: 3.6 + metinFaz(`${ad}z`) * 0.55,
      omX: 3.9 + metinFaz(`${ad}x`) * 0.5,
      tagOm: 7.0 + metinFaz(`${ad}t`) * 0.8,
    });

    return {
      ad,
      root,
      pivot,
      hitbox,
      fiz,
      icerik: null,
      tagPivot: null,
      hazir: false,
      urunId: null,
      renkId: null,
      listeIndeks: -1,
      parcalar: [],
      glbParcalar: [],
      ekDisposables: [],
      detayGruplari: [],
      // Lokal imleç hava itkisi durumu (GLB kumaş deformasyonu için)
      ruzgarYerel: { x: 0, y: -0.5, vx: 0, vz: 0 },
      eylemsizlik: { x: 0, vx: 0, z: 0, vz: 0 },
      offset: 0,
      yeniOffset: 0,
      xHedef: 0,
      zHedef: 0,
      hedefYaw: 0,
      gorunurHedef: false,
      kareSayac: 0,
    };
  }

  _paylasimKur() {
    const aski = askiGeometrileriYap();
    const rayGeo = new CylinderGeometry(0.022, 0.022, 1, 24, 1, false);
    rayGeo.rotateZ(Math.PI * 0.5);

    const rayMat = new MeshStandardMaterial({
      color: '#cfd4db',
      roughness: 0.22,
      metalness: 0.94,
      envMapIntensity: 1.3,
    });
    const rayAskisiGeo = new CylinderGeometry(0.015, 0.015, 2.2, 16);
    const rayYakaGeo = new CylinderGeometry(0.032, 0.032, 0.045, 20);

    const govdeMat = new MeshStandardMaterial({
      color: '#262220',
      roughness: 0.42,
      metalness: 0.12,
      envMapIntensity: 0.95,
    });
    const metalMat = new MeshStandardMaterial({
      color: '#b8bec7',
      roughness: 0.2,
      metalness: 0.94,
      envMapIntensity: 1.35,
    });
    const klipsMat = new MeshStandardMaterial({
      color: '#18181c',
      roughness: 0.38,
      metalness: 0.45,
      envMapIntensity: 0.95,
    });
    const fermuarMat = new MeshStandardMaterial({
      color: '#cfd5dd',
      roughness: 0.24,
      metalness: 0.9,
      envMapIntensity: 1.25,
    });

    const etiketGeo = new PlaneGeometry(0.088, 0.124);
    etiketGeo.translate(0, -0.095, 0);
    const etiketIpGeo = silindirAra(0, 0, 0, 0, -0.038, 0, 0.0014, 6);

    const hitGeo = new PlaneGeometry(0.76, 1.46);
    const hitMat = new MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: DoubleSide,
    });

    this._paylasim = {
      aski,
      askiMat: govdeMat,
      metalMat,
      klipsMat,
      fermuarMat,
      etiketGeo,
      etiketIpGeo,
      rayGeo,
      rayMat,
      rayAskisiGeo,
      rayYakaGeo,
      hitGeo,
      hitMat,
    };
  }

  _rayKur() {
    this.rayGrubu = new Group();
    this.rayGrubu.name = 'ana-ray';

    this.ray = new Mesh(this._paylasim.rayGeo, this._paylasim.rayMat);
    this.ray.position.set(0, RAIL_Y, 0);
    this.ray.scale.x = 14;
    this.rayGrubu.add(this.ray);

    this._tavanCubukSol = new Group();
    this._tavanCubukSag = new Group();
    for (const grup of [this._tavanCubukSol, this._tavanCubukSag]) {
      const cubuk = new Mesh(this._paylasim.rayAskisiGeo, this._paylasim.rayMat);
      cubuk.position.y = RAIL_Y + 1.1;
      const yaka = new Mesh(this._paylasim.rayYakaGeo, this._paylasim.rayMat);
      yaka.position.y = RAIL_Y;
      grup.add(cubuk, yaka);
      this.rayGrubu.add(grup);
    }
    this._tavanCubukGuncelle();
    this.sahne.add(this.rayGrubu);
  }

  _tavanCubukGuncelle() {
    const x = this._mobil ? 1.35 : 2.95;
    if (this._tavanCubukSol) this._tavanCubukSol.position.set(-x, 0, 0);
    if (this._tavanCubukSag) this._tavanCubukSag.position.set(x, 0, 0);
  }

  _isiklariKur() {
    this.anaIsik = new DirectionalLight('#fff8f0', 2.45);
    this.anaIsik.position.set(-2.4, 3.9, 3.2);
    this.anaIsik.castShadow = true;
    this.anaIsik.shadow.mapSize.set(1024, 1024);
    this.anaIsik.shadow.radius = 3.0;
    this.anaIsik.shadow.bias = -0.0004;
    this.anaIsik.shadow.normalBias = 0.018;
    const sk = this.anaIsik.shadow.camera;
    sk.left = -2.4;
    sk.right = 2.4;
    sk.top = 2.5;
    sk.bottom = -0.5;
    sk.near = 0.5;
    sk.far = 11;
    sk.updateProjectionMatrix();
    this.anaIsik.target.position.set(0, 1.2, 0);

    this.kenarIsik = new DirectionalLight('#e6efff', 0.95);
    this.kenarIsik.position.set(2.8, 2.4, -2.2);
    this.kenarIsik.target.position.set(0, 1.2, 0);

    this.dolguIsik = new HemisphereLight('#faf8f5', '#a69e95', 0.28);

    this.sahne.add(
      this.anaIsik,
      this.anaIsik.target,
      this.kenarIsik,
      this.kenarIsik.target,
      this.dolguIsik
    );
  }

  _temasGolgesiKur() {
    this.golgeDokusu = temasGolgesiDokusu();
    this.golgeMat = new MeshBasicMaterial({
      map: this.golgeDokusu,
      transparent: true,
      depthWrite: false,
      opacity: 0.36,
    });
    this.temasGolgesi = new Mesh(new PlaneGeometry(3.8, 1.2), this.golgeMat);
    this.temasGolgesi.rotation.x = -Math.PI * 0.5;
    this.temasGolgesi.position.set(0, 0.34, 0);
    this.sahne.add(this.temasGolgesi);
  }

  _olaylariBagla() {
    if (typeof ResizeObserver !== 'undefined') {
      this._boyutGozlemci = new ResizeObserver((girdiler) => {
        for (let i = 0; i < girdiler.length; i += 1) {
          const k = girdiler[i].contentRect;
          if (k.width > 0 && k.height > 0) {
            this._boyutUygula(k.width, k.height);
          }
        }
      });
      this._boyutGozlemci.observe(this.tuval);
    }

    if (typeof IntersectionObserver !== 'undefined') {
      this._gorunumGozlemci = new IntersectionObserver(
        (girdiler) => {
          const g = girdiler[0];
          if (!g) return;
          this.ekranda = g.isIntersecting;
          if (this.ekranda && this.aktif) {
            this._icBasla();
          } else if (!this.ekranda) {
            this._icDur();
          }
        },
        { threshold: 0.01 }
      );
      this._gorunumGozlemci.observe(this.tuval);
    }

    this._baglamKayipDinle = (e) => {
      e.preventDefault();
      this.baglamKayip = true;
      this._icDur();
      this.tuval.dispatchEvent(new CustomEvent('sahne:kayip', { bubbles: true }));
    };

    this._baglamGeriDinle = () => {
      if (this._yokEdildi) return;
      this.baglamKayip = false;
      if (this.ortamHedefi) {
        this.ortamHedefi.dispose();
        this.ortamHedefi = null;
      }
      this.ortamHedefi = ortamKur(this.renderer, this.sahne);
      this._dokulariYukle();
      if (this.aktif) this._icBasla();
    };

    this.tuval.addEventListener('webglcontextlost', this._baglamKayipDinle);
    this.tuval.addEventListener('webglcontextrestored', this._baglamGeriDinle);

    this._pointerMoveDinle = (e) => this._onPointerMove(e);
    this._pointerDownDinle = (e) => this._onPointerDown(e);
    this._pointerUpDinle = (e) => this._onPointerUp(e);
    this._pointerLeaveDinle = () => this._onPointerLeave();

    this.tuval.addEventListener('pointermove', this._pointerMoveDinle, { passive: true });
    this.tuval.addEventListener('pointerdown', this._pointerDownDinle, { passive: true });
    if (typeof window !== 'undefined') {
      window.addEventListener('pointerup', this._pointerUpDinle, { passive: true });
      window.addEventListener('pointercancel', this._pointerUpDinle, { passive: true });
    }
    this.tuval.addEventListener('pointerleave', this._pointerLeaveDinle, { passive: true });

    if (typeof document !== 'undefined') {
      this._gorunurlukDinle = () => {
        if (document.hidden) {
          this._icDur();
        } else if (this.aktif) {
          this._icBasla();
        }
      };

      this._denemeAcildiDinle = () => {
        this.denemeAcik = true;
        this._icDur();
      };

      this._denemeKapandiDinle = () => {
        this.denemeAcik = false;
        if (this.aktif) this._icBasla();
      };

      document.addEventListener('visibilitychange', this._gorunurlukDinle);
      document.addEventListener('deneme:acildi', this._denemeAcildiDinle);
      document.addEventListener('deneme:kapandi', this._denemeKapandiDinle);
    }
  }

  _imlecNdcHesapla(e) {
    const rect = this.tuval.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return false;
    this._oncekiImlecX = this._imlecX;
    this._oncekiImlecY = this._imlecY;
    this._imlecX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this._imlecY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this._imlecNdc.set(this._imlecX, this._imlecY);
    return true;
  }

  _slotRaycast() {
    if (!this.yuklendi || this.bolum !== 'vitrin') return null;
    const hedefler = [];
    for (let i = 0; i < this.vitrinSlotlar.length; i += 1) {
      const s = this.vitrinSlotlar[i];
      if (s.root.visible && s.icerik && s.gorunurHedef) {
        hedefler.push(s.hitbox);
      }
    }
    if (hedefler.length === 0) return null;
    this._raycaster.setFromCamera(this._imlecNdc, this.kamera);
    const carpanlar = this._raycaster.intersectObjects(hedefler, false);
    if (!carpanlar.length) return null;
    const carpan = carpanlar[0];
    const slotAd = carpan.object.userData.slotAd;
    const slot = this.vitrinSlotlar.find((s) => s.ad === slotAd) || null;
    return slot ? { slot, point: carpan.point } : null;
  }

  _onPointerMove(e) {
    if (!this._etkilesimli || this.bolum !== 'vitrin' || !this.yuklendi) return;
    if (!this._imlecNdcHesapla(e)) return;

    const dx = this._imlecX - this._oncekiImlecX;
    const dy = this._imlecY - this._oncekiImlecY;

    if (this._surukleme && this._surukleme.aktif) {
      const pikselDx = e.clientX - this._surukleme.sonX;
      const pikselDy = e.clientY - this._surukleme.sonY;
      this._surukleme.toplamDx += pikselDx;
      this._surukleme.toplamDy += pikselDy;
      this._surukleme.sonX = e.clientX;
      this._surukleme.sonY = e.clientY;
      if (this.mod === 'detail' && Math.abs(this._surukleme.toplamDx) > 4) {
        this._surukleme.suruklendi = true;
        this.surukle(pikselDx);
      }
      return;
    }

    const sonuc = this._slotRaycast();
    if (sonuc) {
      const { slot, point } = sonuc;
      this.tuval.style.cursor = this.mod === 'detail' ? 'grab' : 'pointer';

      if (!this.azHareket && (Math.abs(dx) > 0.0015 || Math.abs(dy) > 0.0015)) {
        const lokal = slot.pivot.worldToLocal(_v1.copy(point));
        const ruzX = MathUtils.clamp(dx * 14, -2.2, 2.2);
        const ruzZ = MathUtils.clamp(-dy * 9 + Math.abs(dx) * 4, -1.6, 1.6);

        // GLB lokal kumaş hava itkisi
        slot.ruzgarYerel.x = lokal.x;
        slot.ruzgarYerel.y = lokal.y;
        slot.ruzgarYerel.vx = MathUtils.clamp(slot.ruzgarYerel.vx + ruzX * 0.035, -0.09, 0.09);
        slot.ruzgarYerel.vz = MathUtils.clamp(slot.ruzgarYerel.vz + ruzZ * 0.04, -0.1, 0.1);

        // Yedek PBD kumaş itkisi
        for (let p = 0; p < slot.parcalar.length; p += 1) {
          const parca = slot.parcalar[p];
          parca.fizik.yerelItkiUygula(lokal.x, lokal.y - parca.mesh.position.y, ruzX, ruzZ, 0.38);
        }
        slot.fiz.darbe(ruzX * 0.08, ruzZ * 0.05, ruzX * 0.04);
      }

      if (this.mod === 'rail' && e.pointerType !== 'touch') {
        if (this.odakOffset !== slot.offset) {
          this.odakOffset = slot.offset;
          this._rayKonumlariniHesapla();
          const urun = this._urunBulAktif(slot.urunId);
          if (urun) {
            this.seciliUrun = { id: urun.id, renk: slot.renkId };
            this._cagir('onHoverProduct', this._bilgiOlustur(urun, slot.listeIndeks, { renk: slot.renkId }));
          }
        }
      }
    } else {
      this.tuval.style.cursor = '';
    }
  }

  _onPointerDown(e) {
    if (!this._etkilesimli || this.bolum !== 'vitrin' || !this.yuklendi) return;
    if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
    this._imlecNdcHesapla(e);
    this._surukleme = {
      aktif: true,
      basX: e.clientX,
      basY: e.clientY,
      sonX: e.clientX,
      sonY: e.clientY,
      toplamDx: 0,
      toplamDy: 0,
      suruklendi: false,
      pointerType: e.pointerType || 'mouse',
    };
    if (this.mod === 'detail') {
      this.tuval.style.cursor = 'grabbing';
    }
  }

  _onPointerUp(e) {
    if (!this._surukleme || !this._surukleme.aktif) return;
    const sur = this._surukleme;
    this._surukleme = null;
    if (this.mod === 'detail') {
      this.tuval.style.cursor = '';
    }
    if (!this._etkilesimli || this.bolum !== 'vitrin' || !this.yuklendi) return;

    const absX = Math.abs(sur.toplamDx);
    const absY = Math.abs(sur.toplamDy);

    if (sur.pointerType === 'touch' && absX > 42 && absX > absY * 1.35) {
      if (sur.toplamDx < 0) this.nextProduct();
      else this.prevProduct();
      return;
    }

    if (!sur.suruklendi && absX < 10 && absY < 10) {
      this._imlecNdcHesapla(e);
      const sonuc = this._slotRaycast();
      if (!sonuc) return;
      const { slot } = sonuc;
      if (this.mod === 'rail') {
        if (slot.offset === this.odakOffset) {
          this.selectProduct(slot.urunId, { renk: slot.renkId });
        } else {
          this.odakOffset = slot.offset;
          this._rayKonumlariniHesapla();
          const urun = this._urunBulAktif(slot.urunId);
          if (urun) {
            this.seciliUrun = { id: urun.id, renk: slot.renkId };
            this._cagir('onHoverProduct', this._bilgiOlustur(urun, slot.listeIndeks, { renk: slot.renkId }));
          }
        }
      }
    }
  }

  _onPointerLeave() {
    this._imlecNdc.set(10, 10);
    this.tuval.style.cursor = '';
  }

  _boyutUygula(en, boy) {
    this.en = Math.max(1, Math.round(en));
    this.boy = Math.max(1, Math.round(boy));
    const eskiMobil = this._mobil;
    this._mobil = this.en < EKRAN_ESIK || this._ios;
    const cihazOrani = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    this.tavanDpr = Math.min(cihazOrani, 2);
    if (this.dpr > this.tavanDpr) {
      this.dpr = this.tavanDpr;
      this.renderer.setPixelRatio(this.dpr);
    }
    this.renderer.setSize(this.en, this.boy, false);
    this._tavanCubukGuncelle();
    if (eskiMobil !== this._mobil && this.yuklendi) {
      this._vitrinDoldur(this.aktifIndeks, { aninda: true });
    }
    this._kameraKaydirmaUygula();
    this._hedefleriHesapla();
  }

  _kameraKaydirmaUygula() {
    const oran = this.en / Math.max(1, this.boy);
    const sifirMi = Math.abs(this.kaydirX) < 1e-4 && Math.abs(this.kaydirY) < 1e-4;
    const kx = sifirMi ? 0 : this.kaydirX;
    const ky = sifirMi ? 0 : this.kaydirY;

    if (
      Math.abs(oran - this._sonOran) < 1e-6 &&
      Math.abs(kx - this._sonKaydirX) < 1e-5 &&
      Math.abs(ky - this._sonKaydirY) < 1e-5
    ) {
      return;
    }

    this._sonOran = oran;
    this._sonKaydirX = kx;
    this._sonKaydirY = ky;
    this.kamera.aspect = oran;

    if (sifirMi) {
      this.kamera.clearViewOffset();
    } else {
      this.kamera.setViewOffset(this.en, this.boy, kx * this.en, ky * this.boy, this.en, this.boy);
    }
    this.kamera.updateProjectionMatrix();
  }

  _dokulariYukle() {
    this.renderer.initTexture(orguNormalHaritasi());
    this.renderer.initTexture(this.golgeDokusu);
    for (let i = 0; i < this.koliSahnesi.dokular.length; i += 1) {
      this.renderer.initTexture(this.koliSahnesi.dokular[i]);
    }
    if (Array.isArray(this.paletSahnesi.dokular)) {
      for (let i = 0; i < this.paletSahnesi.dokular.length; i += 1) {
        this.renderer.initTexture(this.paletSahnesi.dokular[i]);
      }
    }
  }

  _hangerEkle(grup, tip, yariEn, tipY) {
    const askiMat = this._paylasim.askiMat;
    const klipsMat = this._paylasim.klipsMat;
    if (tip === 'ust') {
      const omuz = new Mesh(this._paylasim.aski.omuz, askiMat);
      omuz.scale.x = MathUtils.clamp(yariEn / HANGER_YARI_EN, 0.55, 2.2);
      omuz.position.y = tipY - GARMENT_UST_Y;
      omuz.castShadow = true;
      grup.add(omuz);
      return;
    }
    const barY = tipY + 0.035;
    const govde = new Mesh(this._paylasim.aski.klipsGovde, askiMat);
    govde.scale.x = MathUtils.clamp(yariEn, 0.12, 0.45);
    govde.position.y = barY + 0.165;
    govde.castShadow = true;
    grup.add(govde);
    for (const yon of [-1, 1]) {
      const klips = new Mesh(this._paylasim.aski.klips, klipsMat);
      klips.position.set(yon * MathUtils.clamp(yariEn * 0.88, 0.1, 0.4), tipY + 0.015, 0);
      klips.castShadow = true;
      grup.add(klips);
    }
  }

  _icerikKur(urun, renkId, { ekonomik = false, faz = 0 } = {}) {
    const renk = renkBul(renkId) || null;
    const grup = new Group();
    grup.name = `giysi:${urun.id}`;
    const metalMat = this._paylasim.metalMat;

    grup.add(new Mesh(this._paylasim.aski.kanca, metalMat));
    grup.add(new Mesh(this._paylasim.aski.boyun, metalMat));

    // Bağımsız sallanan NCD marka/kod askı etiketi (ikincil sarkaç)
    const tagPivot = new Group();
    tagPivot.position.set(0.036, -0.042, 0.02);
    tagPivot.rotation.order = 'ZXY';
    const etiketDoku = etiketDokuAl(urun.kod);
    const etiketMat = new MeshStandardMaterial({
      map: etiketDoku,
      color: etiketDoku ? '#ffffff' : '#141112',
      alphaTest: etiketDoku ? 0.35 : 0,
      roughness: 0.52,
      metalness: 0.06,
      side: DoubleSide,
    });
    const etiketMesh = new Mesh(this._paylasim.etiketGeo, etiketMat);
    const etiketIp = new Mesh(this._paylasim.etiketIpGeo, metalMat);
    tagPivot.add(etiketIp, etiketMesh);
    grup.add(tagPivot);

    const hex = renk?.hex || '#6E1430';
    const plan = urunGlbPlani(urun);
    const glbMevcut = plan.every((p) => this._glbSablonlar.has(p.glb));

    const glbParcalar = [];
    const parcalar = [];
    const detayGruplari = [];
    const ekDisposables = [];

    const sheenRenkHesapla = (renkHex) => {
      const baz = new Color(renkHex);
      const lum = 0.2126 * baz.r + 0.7152 * baz.g + 0.0722 * baz.b;
      // Koyu renklerde (siyah/lacivert/bordo/kahve) beyaz karışımını kısarak gerçek derinliği koru
      return lum < 0.08 ? baz.clone().lerp(BEYAZ, 0.14) : baz.clone().lerp(BEYAZ, 0.32);
    };

    const setToMaterial = (dokuSeti, renkHex) =>
      new MeshPhysicalMaterial({
        map: dokuSeti.map || null,
        bumpMap: dokuSeti.bumpMap || null,
        bumpScale: dokuSeti.bumpScale ?? 0.012,
        roughnessMap: dokuSeti.roughnessMap || null,
        color: dokuSeti.map ? 0xffffff : new Color(renkHex),
        roughness: dokuSeti.roughness ?? 0.86,
        metalness: 0,
        sheen: dokuSeti.sheen ?? 0.28,
        sheenRoughness: dokuSeti.sheenRoughness ?? 0.74,
        sheenColor: sheenRenkHesapla(renkHex),
        side: DoubleSide,
      });

    if (glbMevcut) {
      for (let i = 0; i < plan.length; i += 1) {
        const oge = plan[i];
        const sablon = this._glbSablonlar.get(oge.glb);
        const tipY = (oge.tip === 'ust' ? GARMENT_UST_Y : GARMENT_ALT_Y) + oge.ofsetY;

        const dokuSeti = dokuSetiAl(urun, renkId, renk, {
          ziper: oge.ziper,
          parcaTip: oge.tip,
          anisotropy: this._anisotropi,
        });
        const kumasMat = setToMaterial(dokuSeti, hex);

        // Her parça için şekillendirilmiş geometri ve 3B terzilik ekleri (kordon, katlamalı bel, balıkçı yaka, stoper, kapüşon...)
        let anaOlcu = null;
        for (let m = 0; m < sablon.meshVerileri.length; m += 1) {
          const mv = sablon.meshVerileri[m];
          const geo = mv.geo.clone();

          // Fermuar şeridini yalnız fermuarlı ürünlerde göster, kumaş ana parçasını şekillendir
          let olcu = null;
          if (!mv.fermuarMi) {
            olcu = kalibiSekillendir(geo, urun, oge.tip);
            if (!anaOlcu) anaOlcu = olcu;
          }

          const posAttr = geo.attributes.position;
          const vCount = posAttr.count;
          const dinlenme = new Float32Array(vCount * 3);
          const agirlik = new Float32Array(vCount);
          const boy = Math.max(0.15, olcu?.boy ?? sablon.boy);

          for (let vi = 0; vi < vCount; vi += 1) {
            const vx = posAttr.getX(vi);
            const vy = posAttr.getY(vi);
            const vz = posAttr.getZ(vi);
            dinlenme[vi * 3] = vx;
            dinlenme[vi * 3 + 1] = vy;
            dinlenme[vi * 3 + 2] = vz;
            const t = MathUtils.clamp(-vy / boy, 0, 1);
            agirlik[vi] = t <= 0.08 ? 0 : Math.pow((t - 0.08) / 0.92, 1.35);
          }

          posAttr.setUsage(DynamicDrawUsage);

          const mat = mv.fermuarMi ? this._paylasim.fermuarMat : kumasMat;
          const mesh = new Mesh(geo, mat);
          mesh.position.set(0, tipY, 0);
          mesh.scale.setScalar(oge.olcek);
          mesh.castShadow = true;
          mesh.receiveShadow = false;
          mesh.frustumCulled = false;
          mesh.name = `glb:${urun.id}:${i}:${mv.ad}`;
          grup.add(mesh);

          glbParcalar.push({
            mesh,
            geo,
            mat: mv.fermuarMi ? null : kumasMat,
            paylasilanMat: mv.fermuarMi,
            pozAttr: posAttr,
            dinlenme,
            agirlik,
            olcek: oge.olcek,
            tipY,
            ziper: oge.ziper,
            parcaTip: oge.tip,
            faz: faz + i * 1.4,
          });
        }

        const yariEn = (anaOlcu?.ustYariEn ?? sablon.ustYariEn) * oge.olcek;
        this._hangerEkle(grup, oge.tip, yariEn, tipY);

        if (anaOlcu) {
          const detay = detayParcalariOlustur(urun, renk, anaOlcu, {
            metalMat,
            kumasHex: hex,
            ikinciHex: renk?.hex2 || null,
          });
          detay.grup.position.set(0, tipY, 0);
          detay.grup.scale.setScalar(oge.olcek);
          grup.add(detay.grup);
          detayGruplari.push({
            grup: detay.grup,
            olcu: anaOlcu,
            olcek: oge.olcek,
            tipY,
            tip: oge.tip,
          });
          if (Array.isArray(detay.disposables)) {
            ekDisposables.push(...detay.disposables);
          }
        }
      }
    } else {
      // Yalnızca GLB yüklenemezse güvenli prosedürel PBD yedek
      const desen = desenUret(urun);
      for (let i = 0; i < desen.parcalar.length; i += 1) {
        const parca = desen.parcalar[i];
        const tipY = GARMENT_UST_Y + parca.ofsetY;
        const yariEn = Math.max(0.12, (parca.sinirKutu.sag - parca.sinirKutu.sol) * 0.35);
        this._hangerEkle(grup, parca.tip, yariEn, tipY);

        const ziper = i === 0 ? null : false;
        const dokuSeti = dokuSetiAl(urun, renkId, renk, {
          ziper,
          parcaTip: parca.tip,
          anisotropy: this._anisotropi,
        });
        const mat = setToMaterial(dokuSeti, hex);

        const fizikVeri = parcaFizikVerisi(parca);
        const geoVeri = parcaGeometriVerisi(parca);
        const fizik = new KumasFizik(fizikVeri);
        fizik.faz = faz + i * 1.73;
        fizik.ruzgarGucu = 0.45;
        fizik.azHareket = this.azHareket;
        fizik.azamiAltAdim = ekonomik ? 1 : 3;
        fizik.iterasyon = ekonomik ? 1 : 2;

        const poz = new Float32Array(geoVeri.pozisyon);
        const attr = new BufferAttribute(poz, 3);
        attr.setUsage(DynamicDrawUsage);
        const geo = new BufferGeometry();
        geo.setAttribute('position', attr);
        geo.setAttribute('uv', new BufferAttribute(geoVeri.uv, 2));
        geo.setIndex(new BufferAttribute(geoVeri.indeks, 1));
        geo.computeVertexNormals();

        const mesh = new Mesh(geo, mat);
        mesh.position.y = tipY;
        mesh.castShadow = true;
        mesh.frustumCulled = false;
        grup.add(mesh);

        parcalar.push({ mesh, geo, mat, fizik, attr, pozisyon: poz, ziper, parcaTip: parca.tip });
      }
    }

    return {
      urunId: urun.id,
      renkId,
      urun,
      grup,
      tagPivot,
      etiketMat,
      glbParcalar,
      parcalar,
      detayGruplari,
      ekDisposables,
      ekonomik: Boolean(ekonomik),
    };
  }

  _slotBirak(slot) {
    if (slot.icerik) {
      slot.pivot.remove(slot.icerik.grup);
      if (slot.icerik.etiketMat) slot.icerik.etiketMat.dispose();
      const silinenMat = new Set();
      for (let i = 0; i < slot.icerik.glbParcalar.length; i += 1) {
        const g = slot.icerik.glbParcalar[i];
        g.geo.dispose();
        if (g.mat && !g.paylasilanMat && !silinenMat.has(g.mat)) {
          silinenMat.add(g.mat);
          g.mat.dispose();
        }
      }
      for (let i = 0; i < slot.icerik.parcalar.length; i += 1) {
        const p = slot.icerik.parcalar[i];
        p.geo.dispose();
        p.mat.dispose();
      }
      if (Array.isArray(slot.icerik.ekDisposables)) {
        for (let i = 0; i < slot.icerik.ekDisposables.length; i += 1) {
          slot.icerik.ekDisposables[i]?.dispose?.();
        }
      }
    }
    slot.icerik = null;
    slot.tagPivot = null;
    slot.hazir = false;
    slot.glbParcalar = [];
    slot.parcalar = [];
    slot.detayGruplari = [];
    slot.ekDisposables = [];
    slot.urunId = null;
    slot.renkId = null;
    slot.listeIndeks = -1;
  }

  _slotIcerikYerlestir(slot, urun, renkId, listeIndeks, { ekonomik = false, aninda = false } = {}) {
    const renk = this._renkSec(urun, renkId);
    this._slotBirak(slot);
    const icerik = this._icerikKur(urun, renk, { ekonomik, faz: slot.fiz.faz });
    slot.icerik = icerik;
    slot.tagPivot = icerik.tagPivot;
    slot.glbParcalar = icerik.glbParcalar;
    slot.parcalar = icerik.parcalar;
    slot.detayGruplari = icerik.detayGruplari || [];
    slot.ekDisposables = icerik.ekDisposables || [];
    slot.urunId = urun.id;
    slot.renkId = renk;
    slot.listeIndeks = listeIndeks;
    slot.hazir = true;
    slot.pivot.add(icerik.grup);
    if (!aninda && !this.azHareket) {
      slot.fiz.darbe(0.16, 0.04, 0.08);
    }
    return icerik;
  }

  _ariaEtiketGuncelle(urun, renkId) {
    if (!this.tuval || typeof this.tuval.setAttribute !== 'function') return;
    if (!urun) return;
    const renkAd = renkBul(renkId)?.ad || renkId || '';
    const etiket = renkAd
      ? `NCD Collection 3D askı: ${urun.ad}, ${renkAd}`
      : `NCD Collection 3D askı: ${urun.ad}`;
    this.tuval.setAttribute('aria-label', etiket);
  }

  _slotRenkUygula(slot, urun, renkId) {
    const icerik = slot.icerik;
    if (!icerik) return;
    const renk = this._renkSec(urun, renkId);
    const renkVeri = renkBul(renk) || null;
    const hex = renkVeri?.hex || '#591024';
    const baz = new Color(hex);
    const lum = 0.2126 * baz.r + 0.7152 * baz.g + 0.0722 * baz.b;
    const sheenColor = lum < 0.08 ? baz.clone().lerp(BEYAZ, 0.14) : baz.clone().lerp(BEYAZ, 0.32);

    const guncellenenMat = new Set();
    for (let i = 0; i < icerik.glbParcalar.length; i += 1) {
      const g = icerik.glbParcalar[i];
      if (!g.mat || g.paylasilanMat || guncellenenMat.has(g.mat)) continue;
      guncellenenMat.add(g.mat);
      const set = dokuSetiAl(urun, renk, renkVeri, {
        ziper: g.ziper,
        parcaTip: g.parcaTip,
        anisotropy: this._anisotropi,
      });
      g.mat.map = set.map || null;
      g.mat.bumpMap = set.bumpMap || null;
      g.mat.bumpScale = set.bumpScale ?? 0.012;
      g.mat.roughnessMap = set.roughnessMap || null;
      g.mat.roughness = set.roughness ?? 0.86;
      g.mat.sheen = set.sheen ?? 0.28;
      g.mat.sheenRoughness = set.sheenRoughness ?? 0.74;
      g.mat.color.set(set.map ? 0xffffff : hex);
      g.mat.sheenColor.copy(sheenColor);
      g.mat.needsUpdate = true;
    }

    for (let i = 0; i < icerik.parcalar.length; i += 1) {
      const parca = icerik.parcalar[i];
      const set = dokuSetiAl(urun, renk, renkVeri, {
        ziper: parca.ziper,
        parcaTip: parca.parcaTip,
        anisotropy: this._anisotropi,
      });
      parca.mat.map = set.map || null;
      parca.mat.bumpMap = set.bumpMap || null;
      parca.mat.bumpScale = set.bumpScale ?? 0.012;
      parca.mat.roughnessMap = set.roughnessMap || null;
      parca.mat.roughness = set.roughness ?? 0.86;
      parca.mat.sheen = set.sheen ?? 0.28;
      parca.mat.sheenRoughness = set.sheenRoughness ?? 0.74;
      parca.mat.color.set(set.map ? 0xffffff : hex);
      parca.mat.sheenColor.copy(sheenColor);
      parca.mat.needsUpdate = true;
    }

    // Renk uyumlu 3B terzilik parçalarını (katlamalı bel, balıkçı yaka, ribana manşet...) temiz şekilde yenile
    if (Array.isArray(icerik.detayGruplari) && icerik.detayGruplari.length > 0) {
      const eskiBilgi = icerik.detayGruplari.slice();
      for (let i = 0; i < eskiBilgi.length; i += 1) {
        icerik.grup.remove(eskiBilgi[i].grup);
      }
      if (Array.isArray(icerik.ekDisposables)) {
        for (let i = 0; i < icerik.ekDisposables.length; i += 1) {
          icerik.ekDisposables[i]?.dispose?.();
        }
      }
      const yeniGruplar = [];
      const yeniDisposables = [];
      for (let i = 0; i < eskiBilgi.length; i += 1) {
        const b = eskiBilgi[i];
        const detay = detayParcalariOlustur(urun, renkVeri, b.olcu, {
          metalMat: this._paylasim.metalMat,
          kumasHex: hex,
          ikinciHex: renkVeri?.hex2 || null,
        });
        detay.grup.position.set(0, b.tipY, 0);
        detay.grup.scale.setScalar(b.olcek);
        icerik.grup.add(detay.grup);
        yeniGruplar.push({ ...b, grup: detay.grup });
        if (Array.isArray(detay.disposables)) yeniDisposables.push(...detay.disposables);
      }
      icerik.detayGruplari = yeniGruplar;
      icerik.ekDisposables = yeniDisposables;
      slot.detayGruplari = yeniGruplar;
      slot.ekDisposables = yeniDisposables;
    }

    icerik.renkId = renk;
    slot.renkId = renk;
    this.renkTercihleri.set(urun.id, renk);
    if (slot.offset === 0 || this.mod === 'detail') {
      this._ariaEtiketGuncelle(urun, renk);
    }
  }

  _aktifSlotAraligi() {
    const azami = this._ios ? 3 : this._mobil ? 5 : SLOT_SAYISI;
    const sayi = Math.min(azami, this.aktifListe.length);
    if (sayi <= 0) return [];
    const yari = Math.floor(sayi / 2);
    const sonuc = [];
    for (let i = 0; i < sayi; i += 1) {
      sonuc.push(i - yari);
    }
    return sonuc;
  }

  _rayKonumlariniHesapla() {
    const baseStep = this._mobil ? 0.36 : 0.48;
    const spreadX = this._mobil ? 0.34 : 0.48;
    const detailX = this._mobil ? 0 : -0.68;

    for (let i = 0; i < this.vitrinSlotlar.length; i += 1) {
      const slot = this.vitrinSlotlar[i];
      if (!slot.gorunurHedef || !slot.icerik) continue;

      if (this.mod === 'detail') {
        if (slot.offset === 0) {
          slot.xHedef = detailX;
          slot.zHedef = 0.22;
          slot.hedefYaw = this.detayAciHedef;
        } else {
          const yon = slot.offset < 0 ? -1 : 1;
          slot.xHedef = yon * (4.2 + Math.abs(slot.offset) * 0.55);
          slot.zHedef = -0.15;
          slot.hedefYaw = yon < 0 ? DINLENME_YAW : -DINLENME_YAW;
        }
      } else {
        const k = slot.offset;
        if (k === this.odakOffset) {
          slot.xHedef = k * baseStep;
          slot.zHedef = 0.14;
          slot.hedefYaw = 0;
        } else if (k < this.odakOffset) {
          slot.xHedef = k * baseStep - spreadX;
          slot.zHedef = 0;
          slot.hedefYaw = DINLENME_YAW;
        } else {
          slot.xHedef = k * baseStep + spreadX;
          slot.zHedef = 0;
          slot.hedefYaw = -DINLENME_YAW;
        }
      }
    }
  }

  _vitrinDoldur(yeniIndeks, { renk = null, aninda = false, girisYonu = 0 } = {}) {
    const N = this.aktifListe.length;
    if (N === 0) {
      for (let i = 0; i < this.vitrinSlotlar.length; i += 1) {
        const slot = this.vitrinSlotlar[i];
        slot.gorunurHedef = false;
        slot.root.visible = false;
      }
      return;
    }

    const temizIdx = ((yeniIndeks % N) + N) % N;
    this.aktifIndeks = temizIdx;
    this.odakOffset = 0;

    const ofsetler = this._aktifSlotAraligi();
    const kullanilanOfset = new Set(ofsetler);

    for (let i = 0; i < this.vitrinSlotlar.length; i += 1) {
      const slot = this.vitrinSlotlar[i];
      if (i >= ofsetler.length) {
        slot.gorunurHedef = false;
        slot.root.visible = false;
        continue;
      }
      const k = ofsetler[i];
      slot.offset = k;
      slot.gorunurHedef = true;

      const listeIdx = ((temizIdx + k) % N + N) % N;
      const urun = this.aktifListe[listeIdx];
      const hedefRenk = this._renkSec(urun, k === 0 ? renk : null);
      const ekonomik = Math.abs(k) >= 2;
      const ayniUrun = Boolean(slot.icerik) && slot.urunId === urun.id;

      if (!ayniUrun) {
        this._slotIcerikYerlestir(slot, urun, hedefRenk, listeIdx, { ekonomik, aninda });
      } else {
        slot.listeIndeks = listeIdx;
        if (k === 0 && renk && slot.renkId !== hedefRenk) {
          this._slotRenkUygula(slot, urun, hedefRenk);
        }
        if (slot.icerik) slot.icerik.ekonomik = ekonomik;
      }
      slot.root.visible = this.bolum === 'vitrin';
    }

    this._rayKonumlariniHesapla();

    for (let i = 0; i < this.vitrinSlotlar.length; i += 1) {
      const slot = this.vitrinSlotlar[i];
      if (!slot.gorunurHedef || !kullanilanOfset.has(slot.offset)) continue;
      if (aninda || this.azHareket) {
        slot.fiz.yerlestir(slot.xHedef, slot.hedefYaw);
        slot.root.position.set(slot.xHedef, RAIL_Y, slot.zHedef);
        slot.pivot.rotation.set(0, slot.hedefYaw, 0);
      } else if (girisYonu !== 0 && this.mod === 'detail' && slot.offset === 0) {
        const basX = girisYonu > 0 ? 3.4 : -3.4;
        slot.fiz.yerlestir(basX, girisYonu > 0 ? -0.45 : 0.45);
        slot.fiz.darbe(girisYonu * -0.55, 0.1, girisYonu * 0.25);
        slot.root.position.set(basX, RAIL_Y, slot.zHedef);
      }
    }

    const merkezUrun = this.aktifListe[temizIdx];
    const merkezRenk = this._renkSec(merkezUrun, renk);
    this.seciliUrun = { id: merkezUrun.id, renk: merkezRenk };
    this._ariaEtiketGuncelle(merkezUrun, merkezRenk);
    this._hedefleriHesapla();
  }

  _vitrinKaydir(delta, yeniIndeks, renkId) {
    const N = this.aktifListe.length;
    if (N === 0) return;

    if (this.mod === 'detail' || Math.abs(delta) > 3 || N < (this._mobil ? 5 : SLOT_SAYISI)) {
      this._vitrinDoldur(yeniIndeks, {
        renk: renkId,
        aninda: this.azHareket,
        girisYonu: delta > 0 ? 1 : -1,
      });
      return;
    }

    const ofsetler = this._aktifSlotAraligi();
    const minOfset = ofsetler[0];
    const maxOfset = ofsetler[ofsetler.length - 1];
    const aktifSlotlar = this.vitrinSlotlar.slice(0, ofsetler.length);
    const yon = delta > 0 ? 1 : -1;

    for (let i = 0; i < aktifSlotlar.length; i += 1) {
      aktifSlotlar[i].yeniOffset = aktifSlotlar[i].offset - delta;
    }

    const eksik = [];
    for (let k = minOfset; k <= maxOfset; k += 1) {
      if (!aktifSlotlar.some((s) => s.yeniOffset === k)) eksik.push(k);
    }
    const disari = aktifSlotlar.filter((s) => s.yeniOffset < minOfset || s.yeniOffset > maxOfset);
    if (delta > 0) {
      disari.sort((a, b) => a.yeniOffset - b.yeniOffset);
      eksik.sort((a, b) => a - b);
    } else {
      disari.sort((a, b) => b.yeniOffset - a.yeniOffset);
      eksik.sort((a, b) => b - a);
    }
    for (let i = 0; i < disari.length && i < eksik.length; i += 1) {
      disari[i].yeniOffset = eksik[i];
    }

    this.aktifIndeks = ((yeniIndeks % N) + N) % N;
    this.odakOffset = 0;

    for (let i = 0; i < aktifSlotlar.length; i += 1) {
      const slot = aktifSlotlar[i];
      const k = slot.yeniOffset;
      const listeIdx = ((this.aktifIndeks + k) % N + N) % N;
      const hedefUrun = this.aktifListe[listeIdx];
      const yenidenGirdi = slot.offset !== k + delta;
      slot.offset = k;
      slot.gorunurHedef = true;

      const ekonomik = Math.abs(k) >= 2;
      const ayniUrun = Boolean(slot.icerik) && slot.urunId === hedefUrun.id;
      const hedefRenk = this._renkSec(hedefUrun, k === 0 ? renkId : null);

      if (!ayniUrun) {
        this._slotIcerikYerlestir(slot, hedefUrun, hedefRenk, listeIdx, { ekonomik, aninda: true });
        const disX = yon > 0 ? 3.8 : -3.8;
        slot.fiz.yerlestir(disX, yon > 0 ? -DINLENME_YAW : DINLENME_YAW);
        slot.root.position.set(disX, RAIL_Y, 0);
      } else {
        slot.listeIndeks = listeIdx;
        if (k === 0 && renkId && slot.renkId !== hedefRenk) {
          this._slotRenkUygula(slot, hedefUrun, hedefRenk);
        }
        if (yenidenGirdi) {
          const disX = yon > 0 ? 3.8 : -3.8;
          slot.fiz.yerlestir(disX, yon > 0 ? -DINLENME_YAW : DINLENME_YAW);
        } else if (!this.azHareket) {
          slot.fiz.darbe(yon * -0.18, 0.04, yon * -0.14);
        }
        if (slot.icerik) slot.icerik.ekonomik = ekonomik;
      }
      slot.root.visible = this.bolum === 'vitrin';
    }

    this._rayKonumlariniHesapla();
    const merkezUrun = this.aktifListe[this.aktifIndeks];
    const merkezRenk = this._renkSec(merkezUrun, renkId);
    this.seciliUrun = { id: merkezUrun.id, renk: merkezRenk };
    this._ariaEtiketGuncelle(merkezUrun, merkezRenk);
    this._hedefleriHesapla();
  }

  _kuyruklariIsle() {
    if (!this.yuklendi) return;
    const istek = this._secimKuyrugu.cek();
    if (!istek) return;

    try {
      const idx = this.aktifListe.findIndex((u) => u.id === istek.id);
      if (idx < 0) return;

      const N = this.aktifListe.length;
      if (istek.immediate || this.azHareket) {
        this._vitrinDoldur(idx, { renk: istek.renk, aninda: true });
      } else if (idx === this.aktifIndeks) {
        this.odakOffset = 0;
        const merkez = this.vitrinSlotlar.find((s) => s.gorunurHedef && s.offset === 0);
        if (merkez && istek.renk) {
          const urun = this.aktifListe[idx];
          this._slotRenkUygula(merkez, urun, istek.renk);
          this.seciliUrun = { id: urun.id, renk: merkez.renkId };
        }
        this._rayKonumlariniHesapla();
      } else {
        let delta = idx - this.aktifIndeks;
        if (delta > N * 0.5) delta -= N;
        if (delta < -N * 0.5) delta += N;
        this._vitrinKaydir(delta, idx, istek.renk);
      }

      this._sonKuyrukHata = null;
      this._cagir('onQueueState', {
        pending: 0,
        activeId: this.seciliUrun.id,
        ready: true,
        error: null,
      });
    } catch (err) {
      this._sonKuyrukHata = String(err?.message || err);
      this._cagir('onQueueState', {
        pending: 0,
        activeId: this.seciliUrun.id,
        ready: true,
        error: this._sonKuyrukHata,
      });
    }
  }

  _kombinGuncelleKur() {
    if (!this._kombinKirli) return;
    this._kombinKirli = false;

    const ustUrun = urunBul(this.kombinUst?.id) || KATALOG[0];
    const altUrun = urunBul(this.kombinAlt?.id) || KATALOG[5] || KATALOG[1];

    if (this.gorunum === 'raf') {
      const adet = Math.min(KOMBIN_SLOT_SAYISI, Math.max(2, this.seri * 2));
      const aralik = Math.min(0.42, 3.2 / Math.max(1, adet - 1));
      const basX = -((adet - 1) * aralik) * 0.5;
      for (let i = 0; i < this.kombinSlotlar.length; i += 1) {
        const slot = this.kombinSlotlar[i];
        if (i >= adet) {
          slot.gorunurHedef = false;
          slot.root.visible = false;
          continue;
        }
        const ustMu = i % 2 === 0;
        const u = ustMu ? ustUrun : altUrun;
        const r = ustMu ? this.kombinUst?.renk : this.kombinAlt?.renk;
        const x = basX + i * aralik;
        slot.gorunurHedef = true;
        slot.xHedef = x;
        slot.zHedef = 0;
        slot.hedefYaw = 0.95;
        if (!slot.icerik || slot.urunId !== u.id) {
          this._slotIcerikYerlestir(slot, u, r, i, { ekonomik: true, aninda: true });
        } else {
          this._slotRenkUygula(slot, u, r);
        }
        slot.fiz.yerlestir(x, slot.hedefYaw);
        slot.root.position.set(x, RAIL_Y, 0);
        slot.root.visible = this.bolum === 'kombin';
      }
    } else {
      const cift = [
        { u: ustUrun, r: this.kombinUst?.renk, x: this._mobil ? -0.40 : -0.52 },
        { u: altUrun, r: this.kombinAlt?.renk, x: this._mobil ? 0.40 : 0.52 },
      ];
      for (let i = 0; i < this.kombinSlotlar.length; i += 1) {
        const slot = this.kombinSlotlar[i];
        if (i >= 2) {
          slot.gorunurHedef = false;
          slot.root.visible = false;
          continue;
        }
        const { u, r, x } = cift[i];
        slot.gorunurHedef = true;
        slot.xHedef = x;
        slot.zHedef = 0;
        slot.hedefYaw = 0;
        if (!slot.icerik || slot.urunId !== u.id) {
          this._slotIcerikYerlestir(slot, u, r, i, { ekonomik: false, aninda: true });
        } else {
          this._slotRenkUygula(slot, u, r);
        }
        slot.fiz.yerlestir(x, 0);
        slot.root.position.set(x, RAIL_Y, 0);
        slot.root.visible = this.bolum === 'kombin';
      }
    }
  }

  _hedefleriHesapla() {
    const oran = this.en / Math.max(1, this.boy);
    const dikeyEkran = oran < 0.85;

    if (this.bolum === 'toptan') {
      const pBoyX = Math.max(1.2, this.paletSahnesi?.boyut?.x || 1.2);
      const pBoyY = Math.max(0.14, this.paletSahnesi?.boyut?.y || 0.14);
      const merkezY = pBoyY * 0.42;
      if (dikeyEkran) {
        // Mobil: kompakt 210px üst pencere içinde palet + kutular sayaç çubuğunun ÜSTÜNDE net görünür
        const zMesafe = MathUtils.clamp(2.45 + pBoyX * 1.05 + pBoyY * 0.55, 3.3, 5.2);
        this.kamKonumHedef.set(0.62, merkezY + 0.88, zMesafe);
        this.kamBakHedef.set(0, merkezY - 0.14, 0);
        this.kaydirXHedef = 0;
        this.kaydirYHedef = 0.20;
      } else {
        // Masaüstü: sol %38 pencere içinde 3/4 açıyla canlı ahşap palet + düşen/yığılan karton koliler
        const zMesafe = MathUtils.clamp(2.25 + pBoyX * 0.95 + pBoyY * 0.55, 3.1, 5.4);
        this.kamKonumHedef.set(1.15, merkezY + 1.05, zMesafe);
        this.kamBakHedef.set(0, merkezY + 0.08, 0);
        this.kaydirXHedef = 0.30;
        this.kaydirYHedef = -0.02;
      }
      return;
    }

    if (this.bolum === 'koli') {
      this.kamKonumHedef.set(0.35, 1.32, dikeyEkran ? 4.8 : 3.5);
      this.kamBakHedef.set(0, 0.45, 0);
      this.kaydirXHedef = dikeyEkran ? 0 : -0.18;
      this.kaydirYHedef = 0;
      return;
    }

    if (this.bolum === 'kombin') {
      if (dikeyEkran) {
        // Mobil: krom ray, her iki askı, NCD etiketler ve kolların tamamı temiz kenar boşluklarıyla sığar
        this.kamKonumHedef.set(0, 1.60, 10.6);
        this.kamBakHedef.set(0, 1.44, 0);
        this.kaydirXHedef = 0;
        this.kaydirYHedef = 0.26;
      } else {
        this.kamKonumHedef.set(0, 1.56, 6.1);
        this.kamBakHedef.set(0, 1.48, 0);
        this.kaydirXHedef = 0.22;
        this.kaydirYHedef = 0.04;
      }
      return;
    }

    // Ana vitrin (rail / detail)
    if (this.mod === 'detail') {
      if (dikeyEkran) {
        // Dikey mobil: ray + askı kancası + NCD etiket + tam giysi üst %42 pencereye sığar, üstten kırpılmaz
        const hedefEn = 1.66;
        const zGerek = hedefEn / Math.max(0.18, 2 * TAN14 * oran);
        const zMesafe = MathUtils.clamp(zGerek, 5.4, 8.6);
        this.kamKonumHedef.set(0, 1.56, zMesafe);
        this.kamBakHedef.set(0, 1.50, 0);
        this.kaydirXHedef = 0;
        this.kaydirYHedef = 0.13;
      } else {
        const zMesafe = MathUtils.clamp(3.85 / Math.min(1.35, Math.max(0.82, oran * 0.72)), 3.25, 4.35);
        this.kamKonumHedef.set(0, 1.48, zMesafe);
        this.kamBakHedef.set(0, 1.42, 0);
        this.kaydirXHedef = 0;
        this.kaydirYHedef = 0.02;
      }
    } else if (dikeyEkran) {
      // Dikey mobil ray: odaktaki tam giysi + komşular rahat kenar boşluğuyla görünür
      const hedefEn = 1.92;
      const zGerek = hedefEn / Math.max(0.18, 2 * TAN14 * oran);
      const zMesafe = MathUtils.clamp(zGerek, 5.4, 9.2);
      this.kamKonumHedef.set(0, 1.46, zMesafe);
      this.kamBakHedef.set(0, 1.40, 0);
      this.kaydirXHedef = 0;
      this.kaydirYHedef = 0.04;
    } else {
      const hedefGenislik = 4.45;
      const zGerek = hedefGenislik / Math.max(0.5, 2 * TAN14 * oran);
      const zMesafe = MathUtils.clamp(zGerek, 4.85, 6.6);
      this.kamKonumHedef.set(0, 1.50, zMesafe);
      this.kamBakHedef.set(0, 1.44, 0);
      this.kaydirXHedef = 0;
      this.kaydirYHedef = 0.03;
    }
  }

  _gorunurlukleriGuncelle() {
    const vitrinMi = this.bolum === 'vitrin';
    const kombinMi = this.bolum === 'kombin';
    const toptanMi = this.bolum === 'toptan';
    const koliMi = this.bolum === 'koli';

    this.rayGrubu.visible = vitrinMi || kombinMi;
    this.temasGolgesi.visible = vitrinMi || kombinMi || toptanMi;
    if (toptanMi) {
      this.temasGolgesi.position.set(0, 0.002, 0);
      this.temasGolgesi.scale.set(0.82, 1.15, 1);
      this.golgeMat.opacity = 0.44;
    } else {
      this.temasGolgesi.position.set(0, 0.34, 0);
      this.temasGolgesi.scale.set(1, 1, 1);
      this.golgeMat.opacity = 0.36;
    }
    this.paletSahnesi.visible = toptanMi;
    this.koliSahnesi.visible = koliMi;

    for (let i = 0; i < this.vitrinSlotlar.length; i += 1) {
      const s = this.vitrinSlotlar[i];
      s.root.visible = vitrinMi && s.gorunurHedef && Boolean(s.icerik);
    }

    if (kombinMi) this._kombinGuncelleKur();
    for (let i = 0; i < this.kombinSlotlar.length; i += 1) {
      const s = this.kombinSlotlar[i];
      s.root.visible = kombinMi && s.gorunurHedef && Boolean(s.icerik);
    }
  }

  _glbKumasDeformeEt(slot, dt, clothIx, clothIz, ruzgar) {
    const glbParcalar = slot.glbParcalar;
    if (!glbParcalar || glbParcalar.length === 0) return;

    // İkinci derece kumaş eylemsizlik yayı (ağır ve sakin showroom kumaşı)
    const eyl = slot.eylemsizlik;
    const axE = 18 * (clothIx * 0.012 - eyl.x) - 6.8 * eyl.vx;
    const azE = 18 * (clothIz * 0.013 - eyl.z) - 6.8 * eyl.vz;
    eyl.vx += axE * dt;
    eyl.x = MathUtils.clamp(eyl.x + eyl.vx * dt, -0.045, 0.045);
    eyl.vz += azE * dt;
    eyl.z = MathUtils.clamp(eyl.z + eyl.vz * dt, -0.045, 0.045);

    // Lokal imleç rüzgâr sönümü
    const ry = slot.ruzgarYerel;
    const sonum = Math.exp(-5.5 * dt);
    ry.vx *= sonum;
    ry.vz *= sonum;

    // Uzak ekonomik komşularda köşe güncellemesini 2 karede bir yap
    slot.kareSayac += 1;
    if (slot.icerik?.ekonomik && (slot.kareSayac & 1) === 1) return;

    const t = this.zaman;
    const ruzCarpan = this.azHareket ? 0 : ruzgar;
    const hasLocWind = !this.azHareket && (Math.abs(ry.vx) > 0.0008 || Math.abs(ry.vz) > 0.0008);

    for (let p = 0; p < glbParcalar.length; p += 1) {
      const g = glbParcalar[p];
      const poz = g.pozAttr.array;
      const din = g.dinlenme;
      const ag = g.agirlik;
      const n = ag.length;
      const faz = g.faz;
      const invOlcek = 1 / Math.max(0.1, g.olcek);
      const locX = ry.x * invOlcek;
      const locY = (ry.y - g.tipY) * invOlcek;

      if (this.azHareket) {
        poz.set(din);
        g.pozAttr.needsUpdate = true;
        continue;
      }

      for (let i = 0; i < n; i += 1) {
        const w = ag[i];
        const j = i * 3;
        const rx = din[j];
        const ry0 = din[j + 1];
        const rz = din[j + 2];

        if (w <= 0.0001) {
          poz[j] = rx;
          poz[j + 1] = ry0;
          poz[j + 2] = rz;
          continue;
        }

        // Kumaş boyunca aşağı inen çok hafif, ağır dalga + askı eylemsizlik gecikmesi (~60% sakinleştirilmiş)
        const dalgaX = Math.sin(t * 1.45 + ry0 * 5.0 + rx * 2.4 + faz) * 0.0026 * ruzCarpan;
        const dalgaZ =
          (Math.sin(t * 1.75 + rx * 5.6 - ry0 * 5.4 + faz) * 0.0030 +
            Math.sin(t * 1.05 - rx * 2.8 + ry0 * 3.2) * 0.0014) *
          ruzCarpan;

        let dx = (eyl.x + dalgaX) * w;
        let dz = (eyl.z + dalgaZ) * w;

        if (hasLocWind) {
          const ddx = rx - locX;
          const ddy = ry0 - locY;
          const d2 = ddx * ddx + ddy * ddy;
          if (d2 < 0.22) {
            const lw = Math.exp(-d2 * 14) * w;
            dx += ry.vx * lw;
            dz += ry.vz * lw;
          }
        }

        poz[j] = rx + dx;
        poz[j + 1] = ry0;
        poz[j + 2] = rz + dz;
      }

      g.pozAttr.needsUpdate = true;
      // Yalnız odaktaki giyside her kare normal yenile (diğerlerinde GLB orijinal normalleri keskin kalır)
      if (!slot.icerik?.ekonomik && (slot.kareSayac & 1) === 0) {
        g.geo.computeVertexNormals();
      }
    }
  }

  _slotFizikAdimi(slot, dt, ruzgar) {
    if (!slot.icerik || !slot.root.visible) return;

    const { clothIx, clothIz } = slot.fiz.adim(dt, {
      hedefX: slot.xHedef,
      hedefYaw: slot.hedefYaw,
      zaman: this.zaman,
      ruzgar,
      azHareket: this.azHareket,
    });

    slot.root.position.x = slot.fiz.posX;
    slot.root.position.y = RAIL_Y;
    slot.root.position.z = this.azHareket
      ? slot.zHedef
      : MathUtils.damp(slot.root.position.z, slot.zHedef, 7.5, dt);

    slot.pivot.rotation.z = slot.fiz.salZ;
    slot.pivot.rotation.x = slot.fiz.salX;
    slot.pivot.rotation.y = slot.fiz.yaw;

    if (slot.tagPivot) {
      slot.tagPivot.rotation.z = -0.18 + slot.fiz.tagZ;
      slot.tagPivot.rotation.x = slot.fiz.tagX;
    }

    if (Math.abs(slot.fiz.posX) > 3.5) return;

    if (slot.glbParcalar.length > 0) {
      this._glbKumasDeformeEt(slot, dt, clothIx, clothIz, ruzgar);
    } else {
      const parcalar = slot.parcalar;
      for (let i = 0; i < parcalar.length; i += 1) {
        const p = parcalar[i];
        if (!this.azHareket) {
          p.fizik.itkiUygula(clothIx, 0, clothIz);
        }
        p.fizik.adim(dt, this.zaman);
        p.pozisyon.set(p.fizik.konum);
        p.attr.needsUpdate = true;
        p.geo.computeVertexNormals();
      }
    }
  }

  _dprOlc(hamMs, dt) {
    if (hamMs <= 0 || hamMs > 120) return;
    this.kareSureleri[this.kareIndeks] = hamMs;
    this.kareIndeks = (this.kareIndeks + 1) % 45;
    if (this.kareDolu < 45) this.kareDolu += 1;
    if (this.kareDolu < 45) return;

    let toplam = 0;
    for (let i = 0; i < 45; i += 1) toplam += this.kareSureleri[i];
    const ortMs = toplam / 45;
    this.fps = MathUtils.damp(this.fps, 1000 / Math.max(1, ortMs), 4, dt);

    const tabanDpr = this.tavanDpr >= 1.8 ? 1.5 : 1.0;

    if (this.dusmeOncesiMs > 0) {
      if (ortMs > 38 && ortMs > this.dusmeOncesiMs * 0.93) {
        this.dprKilit = true;
        this.dpr = this.tavanDpr;
        this.renderer.setPixelRatio(this.dpr);
        this.kareDolu = 0;
        this.dusmeOncesiMs = 0;
        return;
      }
      this.dusmeOncesiMs = 0;
    }

    // Yalnız gerçekten 26fps altına düşerse DPR indir (iPhone 30fps güç tasarrufunda piksellenmesin)
    if (ortMs > 38 && this.dpr > tabanDpr && !this.dprKilit) {
      if (this.zaman - this.sonYukseltmeSn < 25) this.yoyoKilit = true;
      this.dusmeOncesiMs = ortMs;
      this.dpr = Math.max(tabanDpr, Math.round((this.dpr - 0.15) * 100) / 100);
      this.renderer.setPixelRatio(this.dpr);
      this.kareDolu = 0;
      this.iyiSure = 0;
      return;
    }

    if (ortMs < 14 && this.dpr < this.tavanDpr && !this.yoyoKilit) {
      this.iyiSure += dt;
      if (this.iyiSure >= 12) {
        this.dpr = Math.min(this.tavanDpr, Math.round((this.dpr + 0.2) * 100) / 100);
        this.renderer.setPixelRatio(this.dpr);
        this.sonYukseltmeSn = this.zaman;
        this.kareDolu = 0;
        this.iyiSure = 0;
      }
    } else if (ortMs >= 14) {
      this.iyiSure = 0;
    }
  }

  _dongu(simdiMs) {
    if (this._yokEdildi) return;
    this._rafNo = 0;
    if (!this.aktif || !this.ekranda || this.baglamKayip || this.denemeAcik || !CIZIMLI_BOLUMLER.has(this.bolum)) {
      return;
    }
    if (typeof document !== 'undefined' && document.hidden) return;

    const hamMs = this._sonMs > 0 ? simdiMs - this._sonMs : 16.67;
    this._sonMs = simdiMs;
    const dt = Math.min(0.033, Math.max(0.0005, hamMs * 0.001));
    this.zaman += dt;

    this._dprOlc(hamMs, dt);
    this._kuyruklariIsle();

    if (this.mod === 'detail' && !this.azHareket && Math.abs(this.surukleHiz) > 1e-3) {
      this.detayAciHedef += this.surukleHiz * dt;
      this.surukleHiz *= Math.exp(-5.5 * dt);
      const merkez = this.vitrinSlotlar.find((s) => s.gorunurHedef && s.offset === 0);
      if (merkez) merkez.hedefYaw = this.detayAciHedef;
    }

    const parEtki = this.bolum === 'vitrin' && !this.azHareket && !this._mobil ? 1 : 0;
    const hedefKamX = this.kamKonumHedef.x + parEtki * this._imlecX * 0.12;
    const hedefKamY = this.kamKonumHedef.y + parEtki * this._imlecY * 0.06;

    if (this.azHareket) {
      this.kamKonum.set(hedefKamX, hedefKamY, this.kamKonumHedef.z);
      this.kamBak.copy(this.kamBakHedef);
      this.kaydirX = this.kaydirXHedef;
      this.kaydirY = this.kaydirYHedef;
    } else {
      const L = 5.5;
      this.kamKonum.x = MathUtils.damp(this.kamKonum.x, hedefKamX, L, dt);
      this.kamKonum.y = MathUtils.damp(this.kamKonum.y, hedefKamY, L, dt);
      this.kamKonum.z = MathUtils.damp(this.kamKonum.z, this.kamKonumHedef.z, L, dt);
      this.kamBak.x = MathUtils.damp(this.kamBak.x, this.kamBakHedef.x, L, dt);
      this.kamBak.y = MathUtils.damp(this.kamBak.y, this.kamBakHedef.y, L, dt);
      this.kamBak.z = MathUtils.damp(this.kamBak.z, this.kamBakHedef.z, L, dt);
      this.kaydirX = MathUtils.damp(this.kaydirX, this.kaydirXHedef, L, dt);
      this.kaydirY = MathUtils.damp(this.kaydirY, this.kaydirYHedef, L, dt);
    }

    this._kameraKaydirmaUygula();
    this.kamera.position.copy(this.kamKonum);
    this.kamera.lookAt(this.kamBak);

    this._gorunurlukleriGuncelle();

    if (this.bolum === 'vitrin') {
      const ruzgar = this.mod === 'detail' ? 0.35 : 0.45;
      for (let i = 0; i < this.vitrinSlotlar.length; i += 1) {
        this._slotFizikAdimi(this.vitrinSlotlar[i], dt, ruzgar);
      }
    } else if (this.bolum === 'kombin') {
      for (let i = 0; i < this.kombinSlotlar.length; i += 1) {
        this._slotFizikAdimi(this.kombinSlotlar[i], dt, 0.28);
      }
    } else if (this.bolum === 'koli' && this.koliSahnesi.visible) {
      this.koliSahnesi.guncelle(dt);
    } else if (this.bolum === 'toptan' && this.paletSahnesi.visible) {
      this.paletSahnesi.guncelle(dt);
      const px = this.paletSahnesi?.boyut?.x || 1.2;
      const py = this.paletSahnesi?.boyut?.y || 0.14;
      if (Math.abs(px - this._koliBoyutSonX) > 0.02 || Math.abs(py - this._koliBoyutSonY) > 0.02) {
        this._koliBoyutSonX = px;
        this._koliBoyutSonY = py;
        this._hedefleriHesapla();
      }
    }

    this.renderer.render(this.sahne, this.kamera);
    this.sonCizim = this.renderer.info.render.calls;
    this.sonUcgen = this.renderer.info.render.triangles;

    this._rafNo = requestAnimationFrame(this._donguBagli);
  }

  // ==================== HALKA AÇIK API (master-plan.md §5.3) ====================

  async yukle(onProgress) {
    if (this._yokEdildi) return;
    if (typeof onProgress === 'function') onProgress(0.1);
    this._dokulariYukle();

    // 8 gerçek askı .glb modelini sınırlı eşzamanlılık kuyruğuyla (max 3) yükle
    let tamamlanan = 0;
    await Promise.all(
      GLB_LISTESI.map((ad) =>
        modelYukle(ad)
          .then((kok) => {
            if (kok && !this._yokEdildi) {
              this._glbSablonlar.set(ad, glbSablonHazirla(kok));
            }
          })
          .catch(() => {
            // Hata durumunda sessizce prosedürel yedeğe düşülür; kuyruk hatası fırlatılmaz
          })
          .finally(() => {
            tamamlanan += 1;
            if (typeof onProgress === 'function') {
              onProgress(0.15 + (tamamlanan / GLB_LISTESI.length) * 0.68);
            }
          })
      )
    );

    if (this._yokEdildi) return;

    this._vitrinDoldur(this.aktifIndeks, { aninda: true });
    this._gorunurlukleriGuncelle();
    this._hedefleriHesapla();

    this.kamKonum.copy(this.kamKonumHedef);
    this.kamBak.copy(this.kamBakHedef);
    this.kaydirX = this.kaydirXHedef;
    this.kaydirY = this.kaydirYHedef;
    this._kameraKaydirmaUygula();
    this.kamera.position.copy(this.kamKonum);
    this.kamera.lookAt(this.kamBak);

    if (typeof onProgress === 'function') onProgress(0.92);
    this.renderer.compile(this.sahne, this.kamera);
    this.renderer.render(this.sahne, this.kamera);
    this.yuklendi = true;

    this._cagir('onQueueState', {
      pending: 0,
      activeId: this.seciliUrun.id,
      ready: true,
      error: null,
    });
    if (typeof onProgress === 'function') onProgress(1);
  }

  basla() {
    if (this._yokEdildi) return;
    this.aktif = true;
    this._icBasla();
  }

  dur() {
    this.aktif = false;
    this._icDur();
  }

  _icBasla() {
    if (this._yokEdildi) return;
    if (this._rafNo || this.baglamKayip || this.denemeAcik || !this.ekranda) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    if (!CIZIMLI_BOLUMLER.has(this.bolum)) return;
    this._sonMs = typeof performance !== 'undefined' ? performance.now() : 0;
    this._rafNo = requestAnimationFrame(this._donguBagli);
  }

  _icDur() {
    if (this._rafNo) {
      cancelAnimationFrame(this._rafNo);
      this._rafNo = 0;
    }
  }

  _canlandir() {
    if (this.aktif && CIZIMLI_BOLUMLER.has(this.bolum)) {
      this._icBasla();
    }
  }

  setMode(mode, opts = {}) {
    if (this._yokEdildi) return;
    const yeniMod = mode === 'detail' ? 'detail' : 'rail';
    const degisti = yeniMod !== this.mod;
    this.mod = yeniMod;

    if (yeniMod === 'detail') {
      this.detayAciHedef = 0;
      this.surukleHiz = 0;
      if (opts.id) {
        const idx = this.aktifListe.findIndex((u) => u.id === opts.id);
        if (idx >= 0) {
          this._vitrinDoldur(idx, { renk: opts.renk || null, aninda: Boolean(opts.immediate) });
        }
      } else if (this.odakOffset !== 0) {
        const odakSlot = this.vitrinSlotlar.find((s) => s.gorunurHedef && s.offset === this.odakOffset);
        if (odakSlot && odakSlot.listeIndeks >= 0) {
          this._vitrinDoldur(odakSlot.listeIndeks, { renk: opts.renk || odakSlot.renkId, aninda: false });
        }
      }
      if (degisti && !this.azHareket) {
        const merkez = this.vitrinSlotlar.find((s) => s.gorunurHedef && s.offset === 0);
        if (merkez) merkez.fiz.darbe(0.32, 0.08, 0.12);
      }
    } else {
      this.detayAciHedef = 0;
      this.surukleHiz = 0;
      this.odakOffset = 0;
      if (opts.id) {
        const idx = this.aktifListe.findIndex((u) => u.id === opts.id);
        if (idx >= 0) {
          this._vitrinDoldur(idx, { renk: opts.renk || null, aninda: Boolean(opts.immediate) });
        }
      }
    }

    this._rayKonumlariniHesapla();
    this._hedefleriHesapla();
    this._canlandir();
  }

  getMode() {
    return this.mod;
  }

  setCategory(categoryId, filteredItems) {
    if (this._yokEdildi) return;
    const kat = typeof categoryId === 'string' && categoryId ? categoryId : 'tumu';
    this.aktifKategori = kat;
    if (Array.isArray(filteredItems)) {
      this.aktifListe = filteredItems.slice();
    } else if (kat === 'tumu') {
      this.aktifListe = this.katalog.slice();
    } else {
      this.aktifListe = this.katalog.filter((u) => u.kategori === kat);
    }

    this._kuyrukNesil += 1;
    this.aktifIndeks = 0;
    this.odakOffset = 0;

    if (this.yuklendi) {
      this._vitrinDoldur(0, { aninda: this.azHareket });
    }

    const ilk = this.aktifListe[0] || null;
    this._canlandir();
    this._cagir('onCategoryChange', {
      categoryId: kat,
      total: this.aktifListe.length,
      activeId: ilk ? ilk.id : null,
      index: ilk ? 0 : -1,
    });
  }

  focusProduct(id, opts = {}) {
    if (this._yokEdildi || typeof id !== 'string') return;
    let idx = this.aktifListe.findIndex((u) => u.id === id);
    if (idx < 0) {
      const tumIdx = this.katalog.findIndex((u) => u.id === id);
      if (tumIdx < 0) return;
      this.aktifKategori = 'tumu';
      this.aktifListe = this.katalog.slice();
      idx = tumIdx;
      this._cagir('onCategoryChange', {
        categoryId: 'tumu',
        total: this.aktifListe.length,
        activeId: id,
        index: idx,
      });
    }

    if (opts.renk) {
      const urun = this.aktifListe[idx];
      if (urun && urun.renkler?.includes(opts.renk)) {
        this.renkTercihleri.set(urun.id, opts.renk);
      }
    }

    if (!this.yuklendi) {
      this.aktifIndeks = idx;
      const u = this.aktifListe[idx];
      this.seciliUrun = { id: u.id, renk: this._renkSec(u, opts.renk) };
      return;
    }

    this._secimKuyrugu.teklif({ id, renk: opts.renk || null, immediate: Boolean(opts.immediate) });
    this._canlandir();
    this._cagir('onQueueState', {
      pending: 1,
      activeId: id,
      ready: true,
      error: null,
    });
  }

  selectProduct(id, opts = {}) {
    if (this._yokEdildi) return;
    const hedefId = typeof id === 'string' && id ? id : this.seciliUrun.id;
    let idx = this.aktifListe.findIndex((u) => u.id === hedefId);
    if (idx < 0) {
      const tumIdx = this.katalog.findIndex((u) => u.id === hedefId);
      if (tumIdx < 0) return;
      this.aktifKategori = 'tumu';
      this.aktifListe = this.katalog.slice();
      idx = tumIdx;
    }
    const urun = this.aktifListe[idx];
    const renk = this._renkSec(urun, opts.renk);
    this.renkTercihleri.set(urun.id, renk);

    this.setMode('detail', { id: urun.id, renk, immediate: Boolean(opts.immediate) });
    this._cagir('onSelectProduct', this._bilgiOlustur(urun, this.aktifIndeks, { renk, mode: 'detail' }));
  }

  backToRail() {
    if (this._yokEdildi) return;
    if (this.mod === 'rail') return;
    this.setMode('rail');
    const urun = this.aktifListe[this.aktifIndeks] || null;
    if (urun) {
      this._cagir('onBackToRail', this._bilgiOlustur(urun, this.aktifIndeks, { mode: 'rail' }));
    }
  }

  nextProduct() {
    if (this._yokEdildi || this.aktifListe.length === 0) return;
    const N = this.aktifListe.length;
    const yeniIdx = (this.aktifIndeks + 1) % N;
    const urun = this.aktifListe[yeniIdx];
    this._vitrinKaydir(1, yeniIdx, null);
    this._canlandir();
    this._cagir('onNextPrev', this._bilgiOlustur(urun, yeniIdx, { direction: 1 }));
  }

  prevProduct() {
    if (this._yokEdildi || this.aktifListe.length === 0) return;
    const N = this.aktifListe.length;
    const yeniIdx = (this.aktifIndeks - 1 + N) % N;
    const urun = this.aktifListe[yeniIdx];
    this._vitrinKaydir(-1, yeniIdx, null);
    this._canlandir();
    this._cagir('onNextPrev', this._bilgiOlustur(urun, yeniIdx, { direction: -1 }));
  }

  setColor(renkId, productId) {
    if (this._yokEdildi || typeof renkId !== 'string') return;
    const hedefId = productId || this.seciliUrun.id;
    const urun = this._urunBulAktif(hedefId);
    if (!urun) return;
    const renk = this._renkSec(urun, renkId);
    this.renkTercihleri.set(urun.id, renk);
    if (this.seciliUrun.id === urun.id) {
      this.seciliUrun = { id: urun.id, renk };
    }
    for (let i = 0; i < this.vitrinSlotlar.length; i += 1) {
      const s = this.vitrinSlotlar[i];
      if (s.icerik && s.urunId === urun.id) {
        this._slotRenkUygula(s, urun, renk);
      }
    }
    this._canlandir();
  }

  applyWindImpulse(vx = 0, vy = 0, vz = 0) {
    if (this._yokEdildi || this.azHareket) return;
    const ix = Number.isFinite(vx) ? MathUtils.clamp(vx, -5, 5) : 0;
    const iy = Number.isFinite(vy) ? MathUtils.clamp(vy, -3, 3) : 0;
    const iz = Number.isFinite(vz) ? MathUtils.clamp(vz, -5, 5) : 0;

    for (let i = 0; i < this.vitrinSlotlar.length; i += 1) {
      const s = this.vitrinSlotlar[i];
      if (!s.root.visible || !s.icerik) continue;
      const agirlik = s.offset === this.odakOffset || (this.mod === 'detail' && s.offset === 0) ? 1 : 0.45;
      s.fiz.darbe(ix * 0.22 * agirlik, iz * 0.16 * agirlik, ix * 0.1 * agirlik);
      s.eylemsizlik.vx += ix * 0.08 * agirlik;
      s.eylemsizlik.vz += iz * 0.08 * agirlik;
      for (let p = 0; p < s.parcalar.length; p += 1) {
        s.parcalar[p].fizik.itkiUygula(ix * agirlik, iy * agirlik, iz * agirlik);
      }
    }
  }

  setPointerInteractive(enabled) {
    this._etkilesimli = Boolean(enabled);
    if (!this._etkilesimli) {
      this._surukleme = null;
      this.tuval.style.cursor = '';
    }
  }

  setView(viewId) {
    if (this._yokEdildi) return;
    const temiz = typeof viewId === 'string' ? viewId : 'ana-sayfa';
    this.gorunumAd = temiz;
    const hedefBolum = Object.hasOwn(GORUNUM_HARITA, temiz) ? GORUNUM_HARITA[temiz] : null;
    if (hedefBolum) {
      const bolumDegisti = hedefBolum !== this.bolum;
      this.bolum = hedefBolum;
      this.setPointerInteractive(temiz === 'aski');
      this._gorunurlukleriGuncelle();
      this._hedefleriHesapla();
      // Görünümler arası geçişte (toptan <-> kombin <-> askı) kamerayı anında yeni hedefe oturt
      if (bolumDegisti) {
        this.kamKonum.copy(this.kamKonumHedef);
        this.kamBak.copy(this.kamBakHedef);
        this.kaydirX = this.kaydirXHedef;
        this.kaydirY = this.kaydirYHedef;
        this._kameraKaydirmaUygula();
        this.kamera.position.copy(this.kamKonum);
        this.kamera.lookAt(this.kamBak);
        if (this.yuklendi && this.renderer && !this.baglamKayip) {
          this.renderer.render(this.sahne, this.kamera);
        }
      }
      if (this.aktif) this._icBasla();
    } else {
      this.bolum = 'pasif';
      this.setPointerInteractive(false);
      this._icDur();
      this._gorunurlukleriGuncelle();
      if (this.renderer && !this.baglamKayip) {
        this.renderer.clear();
      }
    }
  }

  setIlerleme(bolumId, progress) {
    if (this._yokEdildi) return;
    if (typeof bolumId === 'string' && bolumId && bolumId !== this.bolum) {
      this.bolum = bolumId;
      this._gorunurlukleriGuncelle();
      this._hedefleriHesapla();
      if (CIZIMLI_BOLUMLER.has(this.bolum)) {
        if (this.aktif) this._icBasla();
      } else {
        this._icDur();
      }
    }
    const t = Number.isFinite(progress) ? MathUtils.clamp(progress, 0, 1) : 0;
    if (this.bolum === 'koli' && typeof this.koliSahnesi.setIlerleme === 'function') {
      this.koliSahnesi.setIlerleme(t);
    }
    if (this.bolum === 'toptan' && typeof this.paletSahnesi.setIlerleme === 'function') {
      this.paletSahnesi.setIlerleme(t);
    }
  }

  setUrun(urunId, renkId) {
    this.focusProduct(urunId, { renk: renkId });
  }

  setDeneUrun(urunId, renkId) {
    const urun = urunBul(urunId);
    if (!urun) return;
    this.deneUrun = { id: urun.id, renk: this._renkSec(urun, renkId) };
  }

  setKombin(ust, alt) {
    if (this._yokEdildi) return;
    if (ust && ust.id) this.kombinUst = { id: ust.id, renk: ust.renk || this.kombinUst.renk };
    if (alt && alt.id) this.kombinAlt = { id: alt.id, renk: alt.renk || this.kombinAlt.renk };
    this._kombinKirli = true;
    if (this.bolum === 'kombin') this._kombinGuncelleKur();
  }

  setGorunum(gorunum) {
    if (this._yokEdildi) return;
    const yeni = gorunum === 'raf' ? 'raf' : 'aski';
    if (yeni === this.gorunum) return;
    this.gorunum = yeni;
    this._kombinKirli = true;
    if (this.bolum === 'kombin') this._kombinGuncelleKur();
  }

  setSeri(n) {
    if (this._yokEdildi) return;
    this.seri = MathUtils.clamp(Math.round(Number(n) || 1), 1, 8);
    this._kombinKirli = true;
    if (this.bolum === 'kombin') this._kombinGuncelleKur();
  }

  setKoli(koli) {
    if (this._yokEdildi) return;
    if (typeof this.koliSahnesi.setKoli === 'function') this.koliSahnesi.setKoli(koli);
    if (typeof this.paletSahnesi.setKoli === 'function') this.paletSahnesi.setKoli(koli);
    if (this.bolum === 'toptan') {
      this._hedefleriHesapla();
      this._canlandir();
    }
  }

  setPaletKonum(x, y) {
    if (this._yokEdildi) return;
    if (Number.isFinite(x)) this._paletX = x;
    if (Number.isFinite(y)) this._paletY = y;
    this.paletSahnesi.position.set(this._paletX * 0.25, this._paletY, 0);
  }

  bak(yon) {
    if (this._yokEdildi) return;
    const hedefBaz = yon === 'yan' ? Math.PI * 0.5 : yon === 'arka' ? Math.PI : 0;
    const fark = Math.atan2(Math.sin(hedefBaz - this.detayAciHedef), Math.cos(hedefBaz - this.detayAciHedef));
    this.detayAciHedef += fark;
    this.surukleHiz = 0;
    const merkez = this.vitrinSlotlar.find((s) => s.gorunurHedef && s.offset === 0);
    if (merkez) {
      merkez.hedefYaw = this.detayAciHedef;
      if (yon === 'on') {
        merkez.fiz.salX = 0;
        merkez.fiz.velPitch = 0;
        merkez.fiz.salZ = 0;
        merkez.fiz.velZ = 0;
      } else if (!this.azHareket) {
        merkez.fiz.darbe(0.18 * Math.sign(fark || 1), 0.05, 0.15 * Math.sign(fark || 1));
      }
    }
    this._canlandir();
  }

  surukle(dx) {
    if (this._yokEdildi) return;
    const miktar = (Number(dx) || 0) * 0.01;
    this.detayAciHedef += miktar;
    const merkez = this.vitrinSlotlar.find((s) => s.gorunurHedef && s.offset === 0);
    if (merkez) {
      merkez.hedefYaw = this.detayAciHedef;
      if (!this.azHareket) {
        this.surukleHiz = MathUtils.clamp(this.surukleHiz * 0.55 + miktar * 14, -7, 7);
        merkez.fiz.darbe(MathUtils.clamp(miktar * 1.4, -0.4, 0.4), 0.02, MathUtils.clamp(miktar * 2.2, -0.6, 0.6));
        merkez.eylemsizlik.vx += MathUtils.clamp(-miktar * 0.35, -0.25, 0.25);
        merkez.eylemsizlik.vz += MathUtils.clamp(Math.abs(miktar) * 0.25, 0, 0.2);
        for (let p = 0; p < merkez.parcalar.length; p += 1) {
          merkez.parcalar[p].fizik.itkiUygula(
            MathUtils.clamp(-miktar * 4, -1.6, 1.6),
            0,
            MathUtils.clamp(Math.abs(miktar) * 3, 0, 1.2)
          );
        }
      }
    }
    this._canlandir();
  }

  istatistik() {
    const cizimAktif = CIZIMLI_BOLUMLER.has(this.bolum) && !this.baglamKayip;
    return {
      fps: Math.round(this.fps),
      dpr: this.dpr,
      cizim: cizimAktif ? this.renderer.info.render.calls || this.sonCizim : 0,
      ucgen: cizimAktif ? this.renderer.info.render.triangles || this.sonUcgen : 0,
      mod: this.mod,
      aktifId: this.seciliUrun?.id || null,
      glbSayisi: this._glbSablonlar.size,
      kuyruk: {
        bekleyen: this._secimKuyrugu.bosMu() ? 0 : 1,
        toplam: this._secimKuyrugu.sayac(),
        dokuOnbellek: dokuOnbellek.boyut(),
        hata: this._sonKuyrukHata,
      },
    };
  }

  dispose() {
    if (this._yokEdildi) return;
    this._yokEdildi = true;
    this.yuklendi = false;
    this.dur();

    if (this._boyutGozlemci) {
      this._boyutGozlemci.disconnect();
      this._boyutGozlemci = null;
    }
    if (this._gorunumGozlemci) {
      this._gorunumGozlemci.disconnect();
      this._gorunumGozlemci = null;
    }

    if (this.tuval) {
      this.tuval.removeEventListener('webglcontextlost', this._baglamKayipDinle);
      this.tuval.removeEventListener('webglcontextrestored', this._baglamGeriDinle);
      this.tuval.removeEventListener('pointermove', this._pointerMoveDinle);
      this.tuval.removeEventListener('pointerdown', this._pointerDownDinle);
      this.tuval.removeEventListener('pointerleave', this._pointerLeaveDinle);
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('pointerup', this._pointerUpDinle);
      window.removeEventListener('pointercancel', this._pointerUpDinle);
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this._gorunurlukDinle);
      document.removeEventListener('deneme:acildi', this._denemeAcildiDinle);
      document.removeEventListener('deneme:kapandi', this._denemeKapandiDinle);
    }

    for (const slot of this.vitrinSlotlar) this._slotBirak(slot);
    for (const slot of this.kombinSlotlar) this._slotBirak(slot);

    for (const sablon of this._glbSablonlar.values()) {
      for (const mv of sablon.meshVerileri) mv.geo.dispose();
    }
    this._glbSablonlar.clear();

    if (this._paylasim) {
      const p = this._paylasim;
      p.aski.kanca.dispose();
      p.aski.boyun.dispose();
      p.aski.omuz.dispose();
      p.aski.klipsGovde.dispose();
      p.aski.klips.dispose();
      p.etiketGeo.dispose();
      p.etiketIpGeo.dispose();
      p.rayGeo.dispose();
      p.rayAskisiGeo.dispose();
      p.rayYakaGeo.dispose();
      p.hitGeo.dispose();
      p.askiMat.dispose();
      p.metalMat.dispose();
      p.klipsMat.dispose();
      p.fermuarMat.dispose();
      p.rayMat.dispose();
      p.hitMat.dispose();
    }

    dokuOnbellek.temizle();
    dokuSetiTemizle();
    etiketDokusunuBirak();

    if (this.koliSahnesi) this.koliSahnesi.dispose();
    if (this.paletSahnesi) this.paletSahnesi.dispose();
    if (this.golgeDokusu) this.golgeDokusu.dispose();
    if (this.golgeMat) this.golgeMat.dispose();
    if (this.temasGolgesi?.geometry) this.temasGolgesi.geometry.dispose();

    if (this.ortamHedefi) {
      this.ortamHedefi.dispose();
      this.ortamHedefi = null;
    }
    this.sahne.environment = null;

    if (this.renderer) {
      this.renderer.dispose();
      try {
        this.renderer.forceContextLoss();
      } catch {
        // yoksay
      }
    }
  }
}

export { AskidaSahne as Sahne };
