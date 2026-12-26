import '../stil/deneme.css';
import * as THREE from 'three';
import { URUNLER, RENKLER, urunBul } from '../urunler.js';
import { depo } from '../depo.js';
import { koliEkle } from '../siparis.js';
import { modelYukle } from '../sahne/yukle.js';
import { kumasCizgi, kumasMalzemesi, kumasRenk } from '../sahne/kumas.js';
import { pozBaslat } from './poz.js';
import { aciYumusat, kolAcilari, yerlestir, yumusat } from './yerlestir.js';

const OMUZ_REFERANS_Y = 1.40;
const KALCA_REFERANS_Y = 0.88;
const GOVDE_REFERANS_BOY = OMUZ_REFERANS_Y - KALCA_REFERANS_Y;
const AZAMI_FOTO_BOYUT = 20 * 1024 * 1024;
const AZAMI_FOTO_KENAR = 1600;
const AZAMI_DPR = 1.5;
const BEYAZ = new THREE.Color(0xffffff);
const KOLLU_MODELLER = new Set(['bluz', 'fermuarli', 'uzunkol']);
const TURLER = ['ust', 'alt'];

let aktifOturum = null;

function kirp(deger, alt, ust) {
  return Math.min(ust, Math.max(alt, deger));
}

function el(etiket, sinif, metin) {
  const dugum = document.createElement(etiket);
  if (sinif) dugum.className = sinif;
  if (metin !== undefined) dugum.textContent = metin;
  return dugum;
}

function akisiDurdur(akis) {
  if (!akis || typeof akis.getTracks !== 'function') return;
  for (const iz of akis.getTracks()) {
    try {
      iz.stop();
    } catch {
      // Kapatma hatası yutulur
    }
  }
}

function kameraHataMesaji(hata) {
  const ad = hata && hata.name ? hata.name : '';
  if (ad === 'NotAllowedError' || ad === 'PermissionDeniedError' || ad === 'SecurityError') {
    return 'Kamera izni verilmedi. Tarayıcı ayarından izin verin ya da fotoğraf seçin.';
  }
  if (ad === 'NotFoundError' || ad === 'DevicesNotFoundError' || ad === 'OverconstrainedError') {
    return 'Kamera bulunamadı. Bağlı bir kamera kontrol edin ya da fotoğraf seçin.';
  }
  return 'Kamera açılamadı. Başka bir uygulama kullanıyor olabilir; fotoğraf seçebilirsiniz.';
}

function onYuzKumasYap(hex, azHareket) {
  const kaynak = kumasMalzemesi(hex, { azHareket });
  const klon = kaynak.clone();
  if (kaynak.onBeforeCompile) klon.onBeforeCompile = kaynak.onBeforeCompile;
  if (kaynak.customProgramCacheKey) klon.customProgramCacheKey = kaynak.customProgramCacheKey;
  klon.userData = kaynak.userData ? { ...kaynak.userData } : {};
  klon.side = THREE.FrontSide;
  klon.needsUpdate = true;
  kaynak.dispose();
  return klon;
}

// Kol kumaşını omuz ve dirsekten büker. kollar: (+x üst kol, +x ön kol, -x üst kol, -x ön kol)
function kolBukmeEkle(malz) {
  const kollar = { value: new THREE.Vector4() };
  const oncekiDerleme = malz.onBeforeCompile;
  const oncekiAnahtar = malz.customProgramCacheKey;
  malz.onBeforeCompile = function derle(shader, cizici) {
    oncekiDerleme.call(this, shader, cizici);
    shader.uniforms.uKollar = kollar;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
uniform vec4 uKollar;
vec2 kolDondur(vec2 v, float a) {
  float c = cos(a);
  float s = sin(a);
  return vec2(c * v.x - s * v.y, s * v.x + c * v.y);
}`
      )
      .replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>
float kolYon = position.x < 0.0 ? -1.0 : 1.0;
vec2 kolAci = position.x < 0.0 ? uKollar.zw : uKollar.xy;
const vec2 KOL_OMUZ = vec2(0.150, 1.392);
const vec2 KOL_DIRSEK = vec2(0.292, 1.145);
vec2 kolP = vec2(abs(position.x), position.y);
vec2 kolBagil = kolP - KOL_OMUZ;
float kolBoyu = dot(kolBagil, vec2(0.498, -0.867));
float kolDis = dot(kolBagil, vec2(0.867, 0.498));
float kolEsik = -0.10 - 0.12 * max(kolBoyu, 0.0) - 0.75 * max(kolBoyu - 0.42, 0.0);
float kolAgirlik = smoothstep(kolEsik, kolEsik + 0.075, kolDis) * smoothstep(-0.03, 0.09, kolBoyu);
float onKolAgirlik = smoothstep(-0.05, 0.05, dot(kolP - KOL_DIRSEK, vec2(0.444, -0.896)));
float ustDonus = kolAci.x * kolAgirlik;
float onDonus = kolAci.y * kolAgirlik;
vec2 kolUstP = KOL_OMUZ + kolDondur(kolBagil, ustDonus);
vec2 kolOnP = KOL_OMUZ + kolDondur(KOL_DIRSEK - KOL_OMUZ, ustDonus) + kolDondur(kolP - KOL_DIRSEK, onDonus);
vec2 kolYeni = mix(kolUstP, kolOnP, onKolAgirlik);
vec2 kolNormal = kolDondur(vec2(objectNormal.x * kolYon, objectNormal.y), mix(ustDonus, onDonus, onKolAgirlik));
objectNormal = vec3(kolNormal.x * kolYon, kolNormal.y, objectNormal.z);`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
transformed.xy = vec2(kolYeni.x * kolYon, kolYeni.y);`
      );
  };
  malz.customProgramCacheKey = () => `${oncekiAnahtar.call(malz)}-kol`;
  return kollar;
}

function cizgiHexBul(urun, renkId) {
  return RENKLER[renkId]?.hex2 || (urun?.desen === 'cizgili' ? '#F1EFEB' : null);
}

function malzemeRengiUygula(kayit, hex, hex2 = null) {
  if (!kayit) return;
  for (const malz of kayit.kumasMalzemeleri) {
    try {
      kumasRenk(malz, hex);
      kumasCizgi(malz, hex2);
    } catch {
      // Yedek doğrudan renk ataması aşağıda yapılır
    }
    if (malz.color) malz.color.set(hex);
    if (malz.sheenColor) malz.sheenColor.set(hex).lerp(BEYAZ, 0.35);
    if (malz.userData?.hedef?.isColor) malz.userData.hedef.set(hex);
  }
  for (const kordonMalz of kayit.kordonMalzemeleri) {
    if (kordonMalz.color) kordonMalz.color.set(hex).lerp(BEYAZ, 0.22);
  }
}

function kayitTemizle(kayit) {
  if (!kayit) return;
  if (kayit.pivot.parent) {
    kayit.pivot.parent.remove(kayit.pivot);
  }
  for (const malz of kayit.tumMalzemeler) {
    try {
      malz.dispose();
    } catch {
      // Yoksay
    }
  }
}

async function resimBitmapCoz(dosya) {
  try {
    return await createImageBitmap(dosya, { imageOrientation: 'from-image' });
  } catch {
    return createImageBitmap(dosya);
  }
}

function baslangicSecimiCoz(urunId, renk) {
  const durum = depo.al();
  const bulunan = urunBul(urunId) || urunBul(durum?.urun) || URUNLER[0];
  const gecerliRenk = bulunan.renkler.includes(renk)
    ? renk
    : bulunan.renkler.includes(durum?.renk)
      ? durum.renk
      : bulunan.renkler[0];
  return { urun: bulunan, renk: gecerliRenk };
}

/**
 * Tam ekran "Üstünde dene" penceresini açar.
 * @param {{urunId?: string, renk?: string}} [secenek]
 */
export async function denemeAc({ urunId, renk } = {}) {
  if (typeof document === 'undefined') return;

  if (aktifOturum) {
    aktifOturum.urunSec(urunId, renk);
    return;
  }

  const oncekiOdak = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const azHareket = typeof window !== 'undefined'
    && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

  const { urun: ilkUrun, renk: ilkRenk } = baslangicSecimiCoz(urunId, renk);

  let kapandi = false;
  let baglamKayip = false;
  let rafId = 0;
  let kaynakTuru = null; // 'kamera' | 'foto' | null
  let aynali = false;
  let kaynakIstekNo = 0;
  let kameraAkisi = null;

  let pozOturumu = null;
  let pozSozu = null;
  let pozMesgul = false;
  let hamNoktalar = null;

  let alanEn = 1;
  let alanBoy = 1;
  let kaynakEn = 0;
  let kaynakBoy = 0;
  const cerceve = { ox: 0, oy: 0, en: 1, boy: 1 };

  let seciliUst = ilkUrun.tur === 'ust' ? { id: ilkUrun.id, renk: ilkRenk } : null;
  let seciliAlt = ilkUrun.tur === 'alt' ? { id: ilkUrun.id, renk: ilkRenk } : null;

  const yuvalar = { ust: null, alt: null };
  const yuvaIstekNo = { ust: 0, alt: 0 };
  const gosterilenYer = { ust: null, alt: null };
  const otomatikTampon = {
    ust: { x: 0, y: 0, olcek: 0, aci: 0, donus: 0, guven: 0 },
    alt: { x: 0, y: 0, olcek: 0, aci: 0, donus: 0, guven: 0 },
  };
  const gosterilenTampon = {
    ust: { x: 0, y: 0, olcek: 0, aci: 0, donus: 0, guven: 0 },
    alt: { x: 0, y: 0, olcek: 0, aci: 0, donus: 0, guven: 0 },
  };
  const varsayilanTampon = { x: 0, y: 0, olcek: 0, aci: 0, donus: 0, guven: 0 };
  const kolTampon = { arti: { ustKol: 0, onKol: 0 }, eksi: { ustKol: 0, onKol: 0 } };
  const yerlestirSecenek = { tur: 'ust', en: 1, boy: 1 };
  const kolSecenek = { en: 1, boy: 1, aci: 0 };

  const elle = { dx: 0, dy: 0, olcekCarpani: 1 };
  const aktifIsaretciler = new Map();
  let ikiParmakMesafe = 0;
  let ikiParmakMerkezX = 0;
  let ikiParmakMerkezY = 0;

  let sonKareZamani = 0;
  let koliZamanlayici = null;
  const acikUrller = new Set();

  // DOM kurulumu
  const pencere = el('dialog', 'deneme-pencere');
  pencere.setAttribute('aria-label', 'Üstünde dene');

  const iskelet = el('div', 'deneme-iskelet');

  const ustCubuk = el('header', 'deneme-ust');
  const baslik = el('h2', 'deneme-baslik', 'ÜSTÜNDE DENE');
  const kapatDugme = el('button', 'deneme-dugme', 'Kapat');
  kapatDugme.type = 'button';
  kapatDugme.setAttribute('aria-label', 'Deneme penceresini kapat');
  ustCubuk.append(baslik, kapatDugme);

  const goruntuAlani = el('div', 'deneme-goruntu-alani');
  goruntuAlani.tabIndex = 0;
  goruntuAlani.setAttribute(
    'aria-label',
    'Deneme görüntüsü. Sürükleyerek ya da ok tuşlarıyla giysiyi taşıyın, artı ve eksi ile ölçekleyin.'
  );

  const videoEl = el('video', 'deneme-video');
  videoEl.playsInline = true;
  videoEl.muted = true;
  videoEl.hidden = true;

  const fotoTuval = el('canvas', 'deneme-foto');
  fotoTuval.hidden = true;
  const fotoCtx = fotoTuval.getContext('2d');

  const glTuval = el('canvas', 'deneme-gl');

  // Açılış katmanı
  const acilisKatmani = el('div', 'deneme-acilis');
  const acilisBaslik = el('p', 'deneme-acilis-baslik', 'ÜSTÜNDE DENE');
  const acilisDugmeler = el('div', 'deneme-acilis-dugmeler');
  const acilisKameraDugme = el('button', 'deneme-dugme deneme-dugme-ana', 'Kamerayı aç');
  acilisKameraDugme.type = 'button';
  const acilisFotoDugme = el('button', 'deneme-dugme', 'Fotoğraf seç');
  acilisFotoDugme.type = 'button';
  acilisDugmeler.append(acilisKameraDugme, acilisFotoDugme);
  const gizlilikNotu = el(
    'p',
    'deneme-gizlilik',
    'Görüntü bu cihazda işlenir, hiçbir yere gönderilmez.'
  );
  acilisKatmani.append(acilisBaslik, acilisDugmeler, gizlilikNotu);

  // Bildirimler
  const bildirimler = el('div', 'deneme-bildirimler');
  const pozUyariEl = el('p', 'deneme-uyari', 'Omuzlarınız ve kalçanız görünsün');
  pozUyariEl.setAttribute('role', 'status');
  pozUyariEl.setAttribute('aria-live', 'polite');
  pozUyariEl.hidden = true;

  const hataEl = el('p', 'deneme-hata');
  hataEl.setAttribute('role', 'alert');
  hataEl.hidden = true;
  bildirimler.append(hataEl, pozUyariEl);

  // Elle düzeltme düğmeleri
  const ayarCubugu = el('div', 'deneme-ayar-cubugu');
  const buyutDugme = el('button', 'deneme-dugme', 'Büyüt');
  buyutDugme.type = 'button';
  const kucultDugme = el('button', 'deneme-dugme', 'Küçült');
  kucultDugme.type = 'button';
  const sifirlaDugme = el('button', 'deneme-dugme', 'Sıfırla');
  sifirlaDugme.type = 'button';
  ayarCubugu.append(buyutDugme, kucultDugme, sifirlaDugme);

  goruntuAlani.append(videoEl, fotoTuval, glTuval, bildirimler, ayarCubugu, acilisKatmani);

  // Yan / alt panel
  const panel = el('aside', 'deneme-panel');

  const kaynakSatiri = el('div', 'deneme-kaynak-satiri');
  const panelKameraDugme = el('button', 'deneme-dugme', 'Kamerayı aç');
  panelKameraDugme.type = 'button';
  const panelFotoDugme = el('button', 'deneme-dugme', 'Fotoğraf seç');
  panelFotoDugme.type = 'button';
  kaynakSatiri.append(panelKameraDugme, panelFotoDugme);

  const dosyaGirdi = el('input', 'deneme-dosya-girdi');
  dosyaGirdi.type = 'file';
  dosyaGirdi.accept = 'image/*';

  const urunBolumu = el('div');
  const urunEtiket = el('p', 'deneme-bolum-etiket', 'Ürünler (üst ve alt birlikte seçilebilir)');
  const urunSeridi = el('div', 'deneme-urun-seridi');
  const urunDugmeleri = new Map();

  for (const urun of URUNLER) {
    const dugme = el('button', 'deneme-urun-dugme');
    dugme.type = 'button';
    dugme.title = urun.ad;
    const turYazi = el('span', 'deneme-urun-tur', urun.tur === 'ust' ? 'Üst' : 'Alt');
    const adYazi = el('span', 'deneme-urun-ad', urun.kisa || urun.ad);
    dugme.append(turYazi, adYazi);
    dugme.addEventListener('click', () => {
      urunTiklandi(urun);
    });
    urunDugmeleri.set(urun.id, dugme);
    urunSeridi.appendChild(dugme);
  }
  urunBolumu.append(urunEtiket, urunSeridi);

  const renkAlani = el('div', 'deneme-renk-alani');

  const eylemler = el('div', 'deneme-eylemler');
  const kaydetDugme = el('button', 'deneme-dugme', 'Fotoğrafı kaydet');
  kaydetDugme.type = 'button';
  const koliDugme = el('button', 'deneme-dugme deneme-dugme-ana', 'Koliye ekle');
  koliDugme.type = 'button';
  eylemler.append(kaydetDugme, koliDugme);

  const altNot = el(
    'p',
    'deneme-alt-not',
    '3D modeller temsilidir. Görüntü bu cihazda işlenir, hiçbir yere gönderilmez. Seri içeriği ve fiyat WhatsApp\'ta netleşir.'
  );

  panel.append(kaynakSatiri, dosyaGirdi, urunBolumu, renkAlani, eylemler, altNot);
  iskelet.append(ustCubuk, goruntuAlani, panel);
  pencere.appendChild(iskelet);
  document.body.appendChild(pencere);

  // Three.js sahnesi (ayrı WebGLRenderer, DPR <= 1.5, OrthographicCamera piksel birimli)
  let cizici = null;
  const sahne = new THREE.Scene();
  const kamera = new THREE.OrthographicCamera(0, 1, 0, -1, 1, 4000);
  kamera.position.set(0, 0, 1500);

  const yarimKureIsik = new THREE.HemisphereLight(0xf6f4f0, 0x383335, 1.15);
  const ortamIsigi = new THREE.AmbientLight(0xffffff, 0.45);
  const anaIsik = new THREE.DirectionalLight(0xfffaf4, 1.85);
  anaIsik.position.set(-0.8, 1.2, 1.8);
  const dolguIsigi = new THREE.DirectionalLight(0xeef2f8, 0.65);
  dolguIsigi.position.set(1.0, 0.4, 1.2);
  sahne.add(yarimKureIsik, ortamIsigi, anaIsik, dolguIsigi);

  function hataGoster(mesaj) {
    if (!mesaj) {
      hataEl.hidden = true;
      hataEl.textContent = '';
      return;
    }
    hataEl.textContent = mesaj;
    hataEl.hidden = false;
  }

  try {
    cizici = new THREE.WebGLRenderer({
      canvas: glTuval,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    cizici.outputColorSpace = THREE.SRGBColorSpace;
    cizici.toneMapping = THREE.ACESFilmicToneMapping;
    cizici.toneMappingExposure = 1.04;
    cizici.setClearColor(0x000000, 0);
  } catch {
    hataGoster('Cihazınızda 3D görüntüleme (WebGL) başlatılamadı.');
  }

  function donguDurdur() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function donguBaslat() {
    if (kapandi || baglamKayip || document.hidden || rafId) return;
    sonKareZamani = 0;
    rafId = requestAnimationFrame(dongu);
  }

  function baglamKayboldu(olay) {
    olay.preventDefault();
    baglamKayip = true;
    donguDurdur();
    hataGoster('3D görüntüleme bağlamı kesildi. Bağlam geri geldiğinde otomatik devam eder.');
  }

  function baglamGeriGeldi() {
    baglamKayip = false;
    hataGoster('');
    donguBaslat();
  }

  function gorunurlukDegisti() {
    if (document.hidden) {
      donguDurdur();
    } else {
      donguBaslat();
    }
  }

  glTuval.addEventListener('webglcontextlost', baglamKayboldu);
  glTuval.addEventListener('webglcontextrestored', baglamGeriGeldi);
  document.addEventListener('visibilitychange', gorunurlukDegisti);

  function cerceveGuncelle() {
    if (kaynakEn > 0 && kaynakBoy > 0 && alanEn > 0 && alanBoy > 0) {
      const oran = Math.min(alanEn / kaynakEn, alanBoy / kaynakBoy);
      cerceve.en = Math.max(1, kaynakEn * oran);
      cerceve.boy = Math.max(1, kaynakBoy * oran);
      cerceve.ox = (alanEn - cerceve.en) * 0.5;
      cerceve.oy = (alanBoy - cerceve.boy) * 0.5;
    } else {
      cerceve.en = Math.max(1, alanEn);
      cerceve.boy = Math.max(1, alanBoy);
      cerceve.ox = 0;
      cerceve.oy = 0;
    }
  }

  function boyutGuncelle(yeniEn, yeniBoy) {
    alanEn = Math.max(1, Math.round(yeniEn));
    alanBoy = Math.max(1, Math.round(yeniBoy));
    kamera.left = 0;
    kamera.right = alanEn;
    kamera.top = 0;
    kamera.bottom = -alanBoy;
    kamera.updateProjectionMatrix();

    if (cizici) {
      const dpr = Math.min(window.devicePixelRatio || 1, AZAMI_DPR);
      cizici.setPixelRatio(dpr);
      cizici.setSize(alanEn, alanBoy, false);
    }
    cerceveGuncelle();
  }

  const boyutGozlemci = typeof ResizeObserver !== 'undefined'
    ? new ResizeObserver((girdiler) => {
        for (const girdi of girdiler) {
          if (girdi.target === goruntuAlani) {
            boyutGuncelle(girdi.contentRect.width, girdi.contentRect.height);
          }
        }
      })
    : null;

  function aynaSinifiGuncelle() {
    videoEl.classList.toggle('deneme-aynali', aynali);
    glTuval.classList.toggle('deneme-aynali', aynali);
  }

  function pozHazirla() {
    if (pozOturumu) return Promise.resolve(pozOturumu);
    if (!pozSozu) {
      pozSozu = pozBaslat()
        .then((oturum) => {
          if (kapandi) {
            oturum.kapat();
            return null;
          }
          pozOturumu = oturum;
          return oturum;
        })
        .catch((hata) => {
          pozSozu = null;
          if (!kapandi) {
            hataGoster(
              hata instanceof Error
                ? hata.message
                : 'Beden algılama modeli yüklenemedi.'
            );
          }
          return null;
        });
    }
    return pozSozu;
  }

  async function yuvaSenkronla(tur) {
    const secim = tur === 'ust' ? seciliUst : seciliAlt;
    const mevcut = yuvalar[tur];

    if (!secim) {
      yuvaIstekNo[tur] += 1;
      if (mevcut) {
        kayitTemizle(mevcut);
        yuvalar[tur] = null;
      }
      gosterilenYer[tur] = null;
      return;
    }

    const urun = urunBul(secim.id);
    if (!urun) return;

    const renkVerisi = RENKLER[secim.renk];
    const hex = renkVerisi ? renkVerisi.hex : '#6E1430';

    if (mevcut && mevcut.urunId === secim.id) {
      mevcut.renkId = secim.renk;
      malzemeRengiUygula(mevcut, hex, cizgiHexBul(urun, secim.renk));
      return;
    }

    const istekNo = ++yuvaIstekNo[tur];

    try {
      const yuklenen = await modelYukle(urun.model || urun.id);
      const guncelSecim = tur === 'ust' ? seciliUst : seciliAlt;
      if (kapandi || istekNo !== yuvaIstekNo[tur] || !guncelSecim || guncelSecim.id !== secim.id) {
        return;
      }

      if (yuvalar[tur]) {
        kayitTemizle(yuvalar[tur]);
        yuvalar[tur] = null;
      }

      const guncelHex = RENKLER[guncelSecim.renk]?.hex || hex;
      const guncelHex2 = cizgiHexBul(urun, guncelSecim.renk);
      const modelKlon = yuklenen.clone(true);
      const referansY = tur === 'ust' ? OMUZ_REFERANS_Y : KALCA_REFERANS_Y;
      modelKlon.position.set(0, -referansY, 0);

      const kumasMalz = onYuzKumasYap(guncelHex, azHareket);
      const kollar = KOLLU_MODELLER.has(urun.model || urun.id) ? kolBukmeEkle(kumasMalz) : null;
      const kumasMalzemeleri = [kumasMalz];
      const kordonMalzemeleri = [];
      const tumMalzemeler = [kumasMalz];

      modelKlon.traverse((dugum) => {
        if (!dugum.isMesh) return;
        const ad = (dugum.name || '').toLowerCase();
        if (ad === 'fermuar') {
          const fermuarMalz = new THREE.MeshStandardMaterial({
            color: 0xc9cdd2,
            metalness: 0.85,
            roughness: 0.26,
            side: THREE.FrontSide,
          });
          tumMalzemeler.push(fermuarMalz);
          dugum.material = fermuarMalz;
        } else if (ad.startsWith('kordon')) {
          const kordonRenk = new THREE.Color(guncelHex).lerp(BEYAZ, 0.22);
          const kordonMalz = new THREE.MeshStandardMaterial({
            color: kordonRenk,
            roughness: 0.76,
            metalness: 0.04,
            side: THREE.FrontSide,
          });
          kordonMalzemeleri.push(kordonMalz);
          tumMalzemeler.push(kordonMalz);
          dugum.material = kordonMalz;
        } else {
          dugum.material = kumasMalz;
        }
      });

      const pivot = new THREE.Group();
      pivot.rotation.order = 'ZYX';
      pivot.add(modelKlon);
      sahne.add(pivot);

      const kayit = {
        urunId: secim.id,
        renkId: guncelSecim.renk,
        pivot,
        kollar,
        kumasMalzemeleri,
        kordonMalzemeleri,
        tumMalzemeler,
      };
      malzemeRengiUygula(kayit, guncelHex, guncelHex2);
      yuvalar[tur] = kayit;
    } catch {
      if (!kapandi && istekNo === yuvaIstekNo[tur]) {
        hataGoster('3D ürün modeli yüklenemedi. Lütfen tekrar deneyin.');
      }
    }
  }

  function arayuzGuncelle() {
    for (const urun of URUNLER) {
      const dugme = urunDugmeleri.get(urun.id);
      if (!dugme) continue;
      const secili = (urun.tur === 'ust' && seciliUst?.id === urun.id)
        || (urun.tur === 'alt' && seciliAlt?.id === urun.id);
      dugme.setAttribute('aria-pressed', secili ? 'true' : 'false');
    }

    renkAlani.replaceChildren();
    const giyililer = [
      seciliUst ? { tur: 'ust', secim: seciliUst } : null,
      seciliAlt ? { tur: 'alt', secim: seciliAlt } : null,
    ].filter(Boolean);

    if (giyililer.length === 0) {
      const ipucu = el('p', 'deneme-bolum-etiket', 'Denemek için yukarıdan bir ürün seçin.');
      renkAlani.appendChild(ipucu);
    } else {
      for (const { tur, secim } of giyililer) {
        const urun = urunBul(secim.id);
        if (!urun) continue;
        const aktifRenkAd = RENKLER[secim.renk]?.ad || secim.renk;
        const grup = el('div', 'deneme-renk-grubu');
        const etiket = el(
          'p',
          'deneme-bolum-etiket',
          `${urun.kisa || urun.ad} — ${aktifRenkAd}`
        );
        const satir = el('div', 'deneme-renk-satiri');
        satir.setAttribute('role', 'group');
        satir.setAttribute('aria-label', `${urun.ad} renkleri`);

        for (const renkId of urun.renkler) {
          const r = RENKLER[renkId];
          if (!r) continue;
          const rDugme = el('button', 'deneme-renk-dugme');
          rDugme.type = 'button';
          rDugme.title = r.ad;
          rDugme.setAttribute('aria-label', `${urun.kisa || urun.ad}: ${r.ad}`);
          rDugme.setAttribute('aria-pressed', secim.renk === renkId ? 'true' : 'false');

          const kare = el('span', 'deneme-renk-kare');
          kare.style.backgroundColor = r.hex;
          rDugme.appendChild(kare);

          rDugme.addEventListener('click', () => {
            if (tur === 'ust' && seciliUst) {
              seciliUst = { ...seciliUst, renk: renkId };
            } else if (tur === 'alt' && seciliAlt) {
              seciliAlt = { ...seciliAlt, renk: renkId };
            }
            arayuzGuncelle();
            yuvaSenkronla(tur);
            [...renkAlani.querySelectorAll('button')]
              .find((d) => d.getAttribute('aria-label') === rDugme.getAttribute('aria-label'))
              ?.focus({ preventScroll: true });
          });

          satir.appendChild(rDugme);
        }

        grup.append(etiket, satir);
        renkAlani.appendChild(grup);
      }
    }

    koliDugme.disabled = giyililer.length === 0;
    kaydetDugme.disabled = !kaynakTuru;
  }

  function urunTiklandi(urun) {
    if (urun.tur === 'ust') {
      if (seciliUst && seciliUst.id === urun.id) {
        seciliUst = null;
      } else {
        const korunanRenk = seciliUst && urun.renkler.includes(seciliUst.renk)
          ? seciliUst.renk
          : urun.renkler[0];
        seciliUst = { id: urun.id, renk: korunanRenk };
      }
      arayuzGuncelle();
      yuvaSenkronla('ust');
    } else {
      if (seciliAlt && seciliAlt.id === urun.id) {
        seciliAlt = null;
      } else {
        const korunanRenk = seciliAlt && urun.renkler.includes(seciliAlt.renk)
          ? seciliAlt.renk
          : urun.renkler[0];
        seciliAlt = { id: urun.id, renk: korunanRenk };
      }
      arayuzGuncelle();
      yuvaSenkronla('alt');
    }
  }

  function disaridanUrunSec(yeniUrunId, yeniRenk) {
    const u = urunBul(yeniUrunId);
    if (!u) return;
    const gecerliRenk = u.renkler.includes(yeniRenk) ? yeniRenk : u.renkler[0];
    if (u.tur === 'ust') {
      seciliUst = { id: u.id, renk: gecerliRenk };
      arayuzGuncelle();
      yuvaSenkronla('ust');
    } else {
      seciliAlt = { id: u.id, renk: gecerliRenk };
      arayuzGuncelle();
      yuvaSenkronla('alt');
    }
  }

  async function kameraBaslat() {
    hataGoster('');
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      hataGoster('Kamera yalnızca https adresinde açılır. Fotoğraf seçebilirsiniz.');
      return;
    }

    if (
      kaynakTuru === 'kamera' &&
      kameraAkisi &&
      kameraAkisi.getVideoTracks().some((t) => t.readyState === 'live')
    ) {
      return;
    }

    if (kameraAkisi) {
      akisiDurdur(kameraAkisi);
      kameraAkisi = null;
      videoEl.srcObject = null;
    }

    const istekNo = ++kaynakIstekNo;
    let yeniAkis = null;

    try {
      try {
        yeniAkis = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: 'user',
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
        });
      } catch (ilkHata) {
        if (ilkHata && ilkHata.name === 'OverconstrainedError') {
          yeniAkis = await navigator.mediaDevices.getUserMedia({ audio: false, video: true });
        } else {
          throw ilkHata;
        }
      }
    } catch (hata) {
      if (!kapandi && istekNo === kaynakIstekNo) {
        hataGoster(kameraHataMesaji(hata));
      }
      return;
    }

    if (kapandi || istekNo !== kaynakIstekNo) {
      akisiDurdur(yeniAkis);
      return;
    }

    if (kameraAkisi) {
      akisiDurdur(kameraAkisi);
    }
    kameraAkisi = yeniAkis;
    videoEl.srcObject = yeniAkis;

    try {
      if (videoEl.readyState < 1) {
        await new Promise((coz, reddet) => {
          const yuklendi = () => {
            temizle();
            coz();
          };
          const hatali = () => {
            temizle();
            reddet(new Error('Kamera görüntüsü okunamadı.'));
          };
          const temizle = () => {
            videoEl.removeEventListener('loadedmetadata', yuklendi);
            videoEl.removeEventListener('error', hatali);
          };
          videoEl.addEventListener('loadedmetadata', yuklendi, { once: true });
          videoEl.addEventListener('error', hatali, { once: true });
        });
      }
      await videoEl.play();
    } catch {
      akisiDurdur(yeniAkis);
      if (kameraAkisi === yeniAkis) {
        kameraAkisi = null;
        videoEl.srcObject = null;
      }
      if (!kapandi && istekNo === kaynakIstekNo) {
        hataGoster('Kamera akışı başlatılamadı. Fotoğraf seçebilirsiniz.');
      }
      return;
    }

    if (kapandi || istekNo !== kaynakIstekNo) {
      akisiDurdur(yeniAkis);
      if (kameraAkisi === yeniAkis) {
        kameraAkisi = null;
        videoEl.srcObject = null;
      }
      return;
    }

    kaynakTuru = 'kamera';
    aynali = true;
    hamNoktalar = null;
    gosterilenYer.ust = null;
    gosterilenYer.alt = null;
    kaynakEn = videoEl.videoWidth || 1280;
    kaynakBoy = videoEl.videoHeight || 720;

    fotoTuval.hidden = true;
    videoEl.hidden = false;
    acilisKatmani.hidden = true;
    aynaSinifiGuncelle();
    cerceveGuncelle();
    arayuzGuncelle();
    pozHazirla();
  }

  async function fotografYukle(dosya) {
    if (!dosya) return;
    hataGoster('');

    if (dosya.size > AZAMI_FOTO_BOYUT) {
      hataGoster('Dosya boyutu 20 MB sınırını aşıyor. Daha küçük bir fotoğraf seçin.');
      return;
    }

    if (dosya.type && !dosya.type.startsWith('image/')) {
      hataGoster('Seçilen dosya bir görüntü değil. Lütfen geçerli bir fotoğraf seçin.');
      return;
    }

    const istekNo = ++kaynakIstekNo;
    let bitmap = null;

    try {
      bitmap = await resimBitmapCoz(dosya);
    } catch {
      if (!kapandi && istekNo === kaynakIstekNo) {
        hataGoster('Fotoğraf okunamadı. Lütfen JPG, PNG veya WebP biçiminde bir görüntü seçin.');
      }
      return;
    }

    if (kapandi || istekNo !== kaynakIstekNo) {
      bitmap.close();
      return;
    }

    if (!bitmap.width || !bitmap.height) {
      bitmap.close();
      hataGoster('Geçersiz görüntü boyutu. Başka bir fotoğraf seçin.');
      return;
    }

    if (kameraAkisi) {
      akisiDurdur(kameraAkisi);
      kameraAkisi = null;
      videoEl.srcObject = null;
    }

    const uzunKenar = Math.max(bitmap.width, bitmap.height);
    const olcek = uzunKenar > AZAMI_FOTO_KENAR ? AZAMI_FOTO_KENAR / uzunKenar : 1;
    const hedefEn = Math.max(1, Math.round(bitmap.width * olcek));
    const hedefBoy = Math.max(1, Math.round(bitmap.height * olcek));

    fotoTuval.width = hedefEn;
    fotoTuval.height = hedefBoy;
    if (fotoCtx) {
      fotoCtx.clearRect(0, 0, hedefEn, hedefBoy);
      fotoCtx.drawImage(bitmap, 0, 0, hedefEn, hedefBoy);
    }
    bitmap.close();

    kaynakTuru = 'foto';
    aynali = false;
    hamNoktalar = null;
    gosterilenYer.ust = null;
    gosterilenYer.alt = null;
    kaynakEn = hedefEn;
    kaynakBoy = hedefBoy;

    videoEl.hidden = true;
    fotoTuval.hidden = false;
    acilisKatmani.hidden = true;
    aynaSinifiGuncelle();
    cerceveGuncelle();
    arayuzGuncelle();

    const oturum = await pozHazirla();
    if (kapandi || istekNo !== kaynakIstekNo || !oturum) return;

    try {
      const sonuc = await oturum.bul(fotoTuval, { foto: true });
      if (!kapandi && istekNo === kaynakIstekNo) {
        hamNoktalar = sonuc;
      }
    } catch {
      if (!kapandi && istekNo === kaynakIstekNo) {
        hataGoster('Fotoğrafta beden noktaları işlenemedi; giysiyi elle yerleştirebilirsiniz.');
      }
    }
  }

  function kameraPozSorgula() {
    if (pozMesgul || !pozOturumu || kaynakTuru !== 'kamera' || videoEl.readyState < 2) {
      return;
    }
    if (videoEl.videoWidth && (videoEl.videoWidth !== kaynakEn || videoEl.videoHeight !== kaynakBoy)) {
      kaynakEn = videoEl.videoWidth;
      kaynakBoy = videoEl.videoHeight;
      cerceveGuncelle();
    }

    const yakalananIstek = kaynakIstekNo;
    pozMesgul = true;
    pozOturumu
      .bul(videoEl, { foto: false })
      .then((sonuc) => {
        if (!kapandi && kaynakTuru === 'kamera' && yakalananIstek === kaynakIstekNo) {
          hamNoktalar = sonuc;
        }
      })
      .catch(() => {
        // Anlık kare hatası döngüyü kırmaz
      })
      .finally(() => {
        pozMesgul = false;
      });
  }

  function varsayilanYerlesim(tur, hedef) {
    const varsayilanOlcek = cerceve.boy / 1.45;
    const omuzY = cerceve.boy * 0.28;
    hedef.x = cerceve.en * 0.5;
    hedef.y = tur === 'ust' ? omuzY : omuzY + GOVDE_REFERANS_BOY * varsayilanOlcek;
    hedef.olcek = varsayilanOlcek;
    hedef.aci = 0;
    hedef.donus = 0;
    hedef.guven = 0;
    return hedef;
  }

  function yuvaKonumlandir(tur, dt) {
    const kayit = yuvalar[tur];
    const secim = tur === 'ust' ? seciliUst : seciliAlt;
    if (!kayit || !secim) return true;

    let otomatik = null;
    if (hamNoktalar) {
      yerlestirSecenek.tur = tur;
      yerlestirSecenek.en = cerceve.en;
      yerlestirSecenek.boy = cerceve.boy;
      otomatik = yerlestir(hamNoktalar, yerlestirSecenek, otomatikTampon[tur]);
    }

    let etkin = null;
    if (otomatik) {
      const tampon = gosterilenTampon[tur];
      if (kaynakTuru === 'kamera' && !azHareket) {
        gosterilenYer[tur] = yumusat(gosterilenYer[tur], otomatik, dt, tampon);
        etkin = gosterilenYer[tur];
      } else {
        tampon.x = otomatik.x;
        tampon.y = otomatik.y;
        tampon.olcek = otomatik.olcek;
        tampon.aci = otomatik.aci;
        tampon.donus = otomatik.donus;
        tampon.guven = otomatik.guven;
        gosterilenYer[tur] = tampon;
        etkin = tampon;
      }
    } else {
      gosterilenYer[tur] = null;
      etkin = varsayilanYerlesim(tur, varsayilanTampon);
    }

    const hamElleX = aynali ? -elle.dx : elle.dx;
    const sahneX = cerceve.ox + etkin.x + hamElleX;
    const sahneY = cerceve.oy + etkin.y + elle.dy;
    const sahneOlcek = Math.max(1, etkin.olcek * elle.olcekCarpani);

    kayit.pivot.position.set(sahneX, -sahneY, 0);
    kayit.pivot.scale.setScalar(sahneOlcek);
    kayit.pivot.rotation.set(0, etkin.donus, -etkin.aci);

    if (kayit.kollar) {
      const k = kayit.kollar.value;
      if (otomatik) {
        kolSecenek.en = cerceve.en;
        kolSecenek.boy = cerceve.boy;
        kolSecenek.aci = etkin.aci;
        const { arti, eksi } = kolAcilari(hamNoktalar, kolSecenek, kolTampon);
        const adim = kaynakTuru === 'kamera' && !azHareket ? dt : 1;
        k.set(
          aciYumusat(k.x, arti.ustKol, adim),
          aciYumusat(k.y, arti.onKol, adim),
          aciYumusat(k.z, eksi.ustKol, adim),
          aciYumusat(k.w, eksi.onKol, adim)
        );
      } else {
        k.set(0, 0, 0, 0);
      }
    }

    return Boolean(otomatik);
  }

  function dongu(simdi) {
    if (kapandi || baglamKayip || document.hidden) {
      rafId = 0;
      return;
    }
    rafId = requestAnimationFrame(dongu);

    const saniye = simdi * 0.001;
    const dt = sonKareZamani > 0 ? Math.min(0.05, (simdi - sonKareZamani) * 0.001) : 1 / 60;
    sonKareZamani = simdi;

    if (kaynakTuru === 'kamera') {
      kameraPozSorgula();
    }

    if (!azHareket) {
      for (let i = 0; i < TURLER.length; i += 1) {
        const kayit = yuvalar[TURLER[i]];
        if (!kayit) continue;
        for (const malz of kayit.kumasMalzemeleri) {
          if (malz.userData?.zaman && typeof malz.userData.zaman === 'object') {
            malz.userData.zaman.value = saniye;
          } else if (malz.userData?.uniforms?.zaman) {
            malz.userData.uniforms.zaman.value = saniye;
          }
        }
      }
    }

    const ustBulundu = yuvaKonumlandir('ust', dt);
    const altBulundu = yuvaKonumlandir('alt', dt);
    const giyiliVar = Boolean(seciliUst || seciliAlt);
    const pozEksik = Boolean(kaynakTuru && giyiliVar && (!ustBulundu || !altBulundu));

    if (pozUyariEl.hidden === pozEksik) {
      pozUyariEl.hidden = !pozEksik;
    }

    if (cizici && !baglamKayip) {
      cizici.render(sahne, kamera);
    }
  }

  // Elle düzeltme: sürükle, iki parmak kıstırma, tekerlek, klavye, düğmeler
  function ikiParmakOlc() {
    const noktalar = Array.from(aktifIsaretciler.values());
    if (noktalar.length < 2) return;
    const [a, b] = noktalar;
    ikiParmakMesafe = Math.hypot(a.x - b.x, a.y - b.y);
    ikiParmakMerkezX = (a.x + b.x) * 0.5;
    ikiParmakMerkezY = (a.y + b.y) * 0.5;
  }

  goruntuAlani.addEventListener('pointerdown', (olay) => {
    if (olay.target !== goruntuAlani && !goruntuAlani.contains(olay.target)) return;
    if (olay.target.closest('button')) return;
    aktifIsaretciler.set(olay.pointerId, { x: olay.clientX, y: olay.clientY });
    try {
      goruntuAlani.setPointerCapture(olay.pointerId);
    } catch {
      // Yoksay
    }
    if (aktifIsaretciler.size === 2) {
      ikiParmakOlc();
    }
  });

  goruntuAlani.addEventListener('pointermove', (olay) => {
    const eski = aktifIsaretciler.get(olay.pointerId);
    if (!eski) return;
    const yeni = { x: olay.clientX, y: olay.clientY };

    if (aktifIsaretciler.size === 1) {
      elle.dx += yeni.x - eski.x;
      elle.dy += yeni.y - eski.y;
      aktifIsaretciler.set(olay.pointerId, yeni);
    } else if (aktifIsaretciler.size >= 2) {
      aktifIsaretciler.set(olay.pointerId, yeni);
      const liste = Array.from(aktifIsaretciler.values());
      const [a, b] = liste;
      const yeniMesafe = Math.hypot(a.x - b.x, a.y - b.y);
      const yeniMerkezX = (a.x + b.x) * 0.5;
      const yeniMerkezY = (a.y + b.y) * 0.5;

      elle.dx += yeniMerkezX - ikiParmakMerkezX;
      elle.dy += yeniMerkezY - ikiParmakMerkezY;
      if (ikiParmakMesafe > 4 && yeniMesafe > 4) {
        elle.olcekCarpani = kirp(elle.olcekCarpani * (yeniMesafe / ikiParmakMesafe), 0.35, 3.0);
      }
      ikiParmakMesafe = yeniMesafe;
      ikiParmakMerkezX = yeniMerkezX;
      ikiParmakMerkezY = yeniMerkezY;
    }
  });

  function isaretciBirak(olay) {
    aktifIsaretciler.delete(olay.pointerId);
    if (aktifIsaretciler.size === 2) {
      ikiParmakOlc();
    }
  }

  goruntuAlani.addEventListener('pointerup', isaretciBirak);
  goruntuAlani.addEventListener('pointercancel', isaretciBirak);

  goruntuAlani.addEventListener(
    'wheel',
    (olay) => {
      olay.preventDefault();
      const carpan = Math.exp(-olay.deltaY * 0.0012);
      elle.olcekCarpani = kirp(elle.olcekCarpani * carpan, 0.35, 3.0);
    },
    { passive: false }
  );

  pencere.addEventListener('keydown', (olay) => {
    // Tarayıcının kendi yakınlaştırma kısayollarına dokunma
    if (olay.ctrlKey || olay.metaKey || olay.altKey) return;
    const hedef = olay.target;
    const dugmedeMi = hedef instanceof HTMLElement
      && (hedef.tagName === 'BUTTON' || hedef.tagName === 'INPUT');

    if (olay.key === '+' || olay.key === '=') {
      olay.preventDefault();
      elle.olcekCarpani = kirp(elle.olcekCarpani * 1.08, 0.35, 3.0);
      return;
    }
    if (olay.key === '-' || olay.key === '_') {
      olay.preventDefault();
      elle.olcekCarpani = kirp(elle.olcekCarpani / 1.08, 0.35, 3.0);
      return;
    }
    if (olay.key === '0') {
      olay.preventDefault();
      elle.dx = 0;
      elle.dy = 0;
      elle.olcekCarpani = 1;
      return;
    }

    if (dugmedeMi) return;
    const adim = olay.shiftKey ? 24 : 8;
    if (olay.key === 'ArrowLeft') {
      olay.preventDefault();
      elle.dx -= adim;
    } else if (olay.key === 'ArrowRight') {
      olay.preventDefault();
      elle.dx += adim;
    } else if (olay.key === 'ArrowUp') {
      olay.preventDefault();
      elle.dy -= adim;
    } else if (olay.key === 'ArrowDown') {
      olay.preventDefault();
      elle.dy += adim;
    }
  });

  buyutDugme.addEventListener('click', () => {
    elle.olcekCarpani = kirp(elle.olcekCarpani * 1.12, 0.35, 3.0);
  });

  kucultDugme.addEventListener('click', () => {
    elle.olcekCarpani = kirp(elle.olcekCarpani / 1.12, 0.35, 3.0);
  });

  sifirlaDugme.addEventListener('click', () => {
    elle.dx = 0;
    elle.dy = 0;
    elle.olcekCarpani = 1;
  });

  // Fotoğraf kaydetme (görüntü + giysi birleştirilmiş PNG)
  function fotografiKaydet() {
    if (!kaynakTuru || kaynakEn <= 0 || kaynakBoy <= 0) {
      hataGoster('Kaydetmek için önce kamerayı açın ya da bir fotoğraf seçin.');
      return;
    }

    const uzun = Math.max(kaynakEn, kaynakBoy);
    const oran = uzun > AZAMI_FOTO_KENAR ? AZAMI_FOTO_KENAR / uzun : 1;
    const ciktiEn = Math.max(1, Math.round(kaynakEn * oran));
    const ciktiBoy = Math.max(1, Math.round(kaynakBoy * oran));

    const birlesik = document.createElement('canvas');
    birlesik.width = ciktiEn;
    birlesik.height = ciktiBoy;
    const ctx = birlesik.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#141112';
    ctx.fillRect(0, 0, ciktiEn, ciktiBoy);

    ctx.save();
    if (aynali) {
      ctx.translate(ciktiEn, 0);
      ctx.scale(-1, 1);
    }

    if (kaynakTuru === 'kamera') {
      ctx.drawImage(videoEl, 0, 0, ciktiEn, ciktiBoy);
    } else {
      ctx.drawImage(fotoTuval, 0, 0, ciktiEn, ciktiBoy);
    }

    if (cizici && !baglamKayip) {
      cizici.render(sahne, kamera);
      const dpr = cizici.getPixelRatio();
      const sx = cerceve.ox * dpr;
      const sy = cerceve.oy * dpr;
      const sw = Math.max(1, cerceve.en * dpr);
      const sh = Math.max(1, cerceve.boy * dpr);
      ctx.drawImage(glTuval, sx, sy, sw, sh, 0, 0, ciktiEn, ciktiBoy);
    }
    ctx.restore();

    birlesik.toBlob((blob) => {
      if (!blob || kapandi) return;
      const url = URL.createObjectURL(blob);
      acikUrller.add(url);

      const bag = document.createElement('a');
      bag.href = url;
      bag.download = 'ncd-collection-deneme.png';
      document.body.appendChild(bag);
      bag.click();
      bag.remove();

      setTimeout(() => {
        if (acikUrller.has(url)) {
          URL.revokeObjectURL(url);
          acikUrller.delete(url);
        }
      }, 1500);
    }, 'image/png');
  }

  // Koliye ekle: giyili ürünleri birer seri ekler
  function giyilileriKoliyeEkle() {
    const secimler = [seciliUst, seciliAlt].filter(Boolean);
    if (secimler.length === 0) {
      hataGoster('Koliye eklemek için önce bir ürün seçin.');
      return;
    }

    const mevcutDurum = depo.al();
    let yeniKoli = Array.isArray(mevcutDurum?.koli) ? mevcutDurum.koli : [];
    for (const kalem of secimler) {
      yeniKoli = koliEkle(yeniKoli, { id: kalem.id, renk: kalem.renk, seri: 1 });
    }
    depo.yaz({ koli: yeniKoli });

    koliDugme.textContent = 'Koliye eklendi';
    if (koliZamanlayici) clearTimeout(koliZamanlayici);
    koliZamanlayici = setTimeout(() => {
      if (!kapandi) koliDugme.textContent = 'Koliye ekle';
    }, 1500);
  }

  function dosyaSeciciAc() {
    dosyaGirdi.value = '';
    dosyaGirdi.click();
  }

  acilisKameraDugme.addEventListener('click', kameraBaslat);
  panelKameraDugme.addEventListener('click', kameraBaslat);
  acilisFotoDugme.addEventListener('click', dosyaSeciciAc);
  panelFotoDugme.addEventListener('click', dosyaSeciciAc);

  dosyaGirdi.addEventListener('change', () => {
    const dosya = dosyaGirdi.files && dosyaGirdi.files[0];
    if (dosya) fotografYukle(dosya);
  });

  kaydetDugme.addEventListener('click', fotografiKaydet);
  koliDugme.addEventListener('click', giyilileriKoliyeEkle);

  function temizleVeKapat() {
    if (kapandi) return;
    kapandi = true;
    aktifOturum = null;
    kaynakIstekNo += 1;

    donguDurdur();

    window.removeEventListener('pagehide', temizleVeKapat);
    document.removeEventListener('visibilitychange', gorunurlukDegisti);
    glTuval.removeEventListener('webglcontextlost', baglamKayboldu);
    glTuval.removeEventListener('webglcontextrestored', baglamGeriGeldi);

    if (koliZamanlayici) {
      clearTimeout(koliZamanlayici);
      koliZamanlayici = null;
    }

    if (boyutGozlemci) {
      boyutGozlemci.disconnect();
    }

    if (kameraAkisi) {
      akisiDurdur(kameraAkisi);
      kameraAkisi = null;
    }
    videoEl.srcObject = null;

    if (pozOturumu) {
      pozOturumu.kapat();
      pozOturumu = null;
    }

    for (let i = 0; i < TURLER.length; i += 1) {
      const tur = TURLER[i];
      if (yuvalar[tur]) {
        kayitTemizle(yuvalar[tur]);
        yuvalar[tur] = null;
      }
    }

    if (cizici) {
      cizici.dispose();
      cizici.forceContextLoss();
      cizici = null;
    }

    for (const url of acikUrller) {
      URL.revokeObjectURL(url);
    }
    acikUrller.clear();

    if (pencere.open) {
      try {
        pencere.close();
      } catch {
        // Yoksay
      }
    }
    pencere.remove();

    document.dispatchEvent(new CustomEvent('deneme:kapandi'));

    if (oncekiOdak && document.contains(oncekiOdak)) {
      try {
        oncekiOdak.focus();
      } catch {
        // Yoksay
      }
    }
  }

  window.addEventListener('pagehide', temizleVeKapat);
  kapatDugme.addEventListener('click', temizleVeKapat);
  pencere.addEventListener('close', temizleVeKapat);
  pencere.addEventListener('cancel', (olay) => {
    olay.preventDefault();
    temizleVeKapat();
  });

  aktifOturum = { urunSec: disaridanUrunSec, kapat: temizleVeKapat };

  document.dispatchEvent(new CustomEvent('deneme:acildi'));

  if (typeof pencere.showModal === 'function') {
    pencere.showModal();
  } else {
    pencere.setAttribute('open', '');
  }

  const ilkOlcu = goruntuAlani.getBoundingClientRect();
  boyutGuncelle(ilkOlcu.width || window.innerWidth, ilkOlcu.height || window.innerHeight);
  if (boyutGozlemci) {
    boyutGozlemci.observe(goruntuAlani);
  }

  arayuzGuncelle();
  yuvaSenkronla('ust');
  yuvaSenkronla('alt');
  acilisKameraDugme.focus();

  donguBaslat();
}
