import {
  Color,
  DataTexture,
  DoubleSide,
  LinearFilter,
  LinearMipmapLinearFilter,
  MathUtils,
  MeshPhysicalMaterial,
  NoColorSpace,
  RGBAFormat,
  RepeatWrapping,
  UnsignedByteType,
  Vector2,
} from 'three';

const BEYAZ = new Color(0xffffff);
let orguDokusu = null;

export function orguNormalHaritasi() {
  if (orguDokusu) return orguDokusu;

  const BOYUT = 256;
  const SUTUN = 8;
  const SATIR = 10;
  const yukseklik = new Float32Array(BOYUT * BOYUT);
  const IKI_PI = Math.PI * 2;

  for (let py = 0; py < BOYUT; py += 1) {
    const v = py / BOYUT;
    for (let px = 0; px < BOYUT; px += 1) {
      const u = px / BOYUT;
      const su = u * SUTUN;
      const sutunTam = Math.floor(su);
      const cu = su - sutunTam;

      let h = 0;
      for (let komsu = -1; komsu <= 1; komsu += 1) {
        const x = cu - 0.5 - komsu;
        const solFark = x + 0.23;
        const sagFark = x - 0.23;
        const solZarf = Math.exp(-(solFark * solFark) / 0.028);
        const sagZarf = Math.exp(-(sagFark * sagFark) / 0.028);

        const fazSol = (v * SATIR + solFark * 1.32) * IKI_PI;
        const fazSag = (v * SATIR - sagFark * 1.32) * IKI_PI;

        const iplikSol = (0.5 + 0.5 * Math.cos(fazSol)) * solZarf;
        const iplikSag = (0.5 + 0.5 * Math.cos(fazSag)) * sagZarf;
        h += iplikSol + iplikSag;
      }

      const bukum =
        0.07 * Math.sin((u * SUTUN * 3 + v * SATIR * 2) * IKI_PI) +
        0.05 * Math.cos((v * SATIR) * IKI_PI);

      yukseklik[py * BOYUT + px] = h + bukum;
    }
  }

  const veri = new Uint8Array(BOYUT * BOYUT * 4);
  const GUC = 2.15;

  for (let py = 0; py < BOYUT; py += 1) {
    const yUst = ((py - 1 + BOYUT) & 255) * BOYUT;
    const yAlt = ((py + 1) & 255) * BOYUT;
    const yOrta = py * BOYUT;

    for (let px = 0; px < BOYUT; px += 1) {
      const xSol = (px - 1 + BOYUT) & 255;
      const xSag = (px + 1) & 255;

      const dx = (yukseklik[yOrta + xSag] - yukseklik[yOrta + xSol]) * GUC;
      const dy = (yukseklik[yAlt + px] - yukseklik[yUst + px]) * GUC;
      const nx = -dx;
      const ny = -dy;
      const nz = 1.0;
      const boy = Math.hypot(nx, ny, nz);

      const idx = (yOrta + px) * 4;
      veri[idx] = Math.round(((nx / boy) * 0.5 + 0.5) * 255);
      veri[idx + 1] = Math.round(((ny / boy) * 0.5 + 0.5) * 255);
      veri[idx + 2] = Math.round(((nz / boy) * 0.5 + 0.5) * 255);
      veri[idx + 3] = 255;
    }
  }

  const doku = new DataTexture(veri, BOYUT, BOYUT, RGBAFormat, UnsignedByteType);
  doku.colorSpace = NoColorSpace;
  doku.wrapS = RepeatWrapping;
  doku.wrapT = RepeatWrapping;
  doku.magFilter = LinearFilter;
  doku.minFilter = LinearMipmapLinearFilter;
  doku.generateMipmaps = true;
  doku.anisotropy = 8;
  doku.repeat.set(70, 70);
  doku.needsUpdate = true;

  orguDokusu = doku;
  return doku;
}

function kumasShaderKur(malzeme) {
  malzeme.customProgramCacheKey = () => {
    const ekler = malzeme.userData && malzeme.userData.shaderEkleri;
    if (ekler && ekler.length > 0) {
      let anahtar = 'ncd-kumas-v3';
      for (let i = 0; i < ekler.length; i += 1) {
        anahtar += `:${ekler[i].anahtar}`;
      }
      return anahtar;
    }
    return 'ncd-kumas-v3';
  };

  malzeme.onBeforeCompile = (shader) => {
    shader.uniforms.zaman = malzeme.userData.zaman;
    shader.uniforms.ruzgar = malzeme.userData.ruzgar;
    shader.uniforms.erime = malzeme.userData.erime;
    shader.uniforms.uCizgi = malzeme.userData.cizgi;
    shader.uniforms.uCizgiRenk = malzeme.userData.cizgiRenk;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute vec4 aBilgi;
varying float vGolge;
varying vec3 vKumasKonum;
varying vec2 vKumasUv;
uniform float zaman, ruzgar;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vGolge = clamp(aBilgi.r, 0.0, 1.0);
vKumasKonum = position;
vKumasUv = uv;
float s = aBilgi.g*aBilgi.g;
transformed += s*ruzgar*vec3(sin(zaman*1.3+position.y*5.+position.x*3.)*.010, 0., cos(zaman*1.1+position.y*4.+position.x*6.)*.012);`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying float vGolge;
varying vec3 vKumasKonum;
varying vec2 vKumasUv;
uniform float erime;
uniform float uCizgi;
uniform vec3 uCizgiRenk;`
      )
      .replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
if (erime > 0.001) {
  float g = fract(sin(dot(floor(vKumasKonum * 38.0), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
  float g2 = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  if (mix(g, g2, 0.5) < erime) discard;
}`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
if (uCizgi > 0.5) {
  float cizgiT = vKumasUv.y / 0.024;
  float cizgiFw = max(fwidth(cizgiT), 0.0001);
  float cizgiF = abs(fract(cizgiT) - 0.5);
  float cizgiPay = 1.0 - smoothstep(0.225 - cizgiFw, 0.225 + cizgiFw, cizgiF);
  cizgiPay = mix(cizgiPay, 0.45, smoothstep(0.25, 0.5, cizgiFw));
  diffuseColor.rgb = mix(diffuseColor.rgb, uCizgiRenk, cizgiPay);
}
diffuseColor.rgb *= mix(.62, 1., vGolge);`
      )
      .replace(
        '#include <lights_physical_fragment>',
        `#include <lights_physical_fragment>
#if defined(USE_COLOR) && defined(USE_SHEEN)
material.sheenColor *= mix(vColor.rgb, vec3(1.0), 0.35);
#endif`
      )
      .replace(
        '#include <aomap_fragment>',
        `#include <aomap_fragment>
reflectedLight.indirectDiffuse *= mix(.45, 1., vGolge);
reflectedLight.indirectSpecular *= vGolge;
#ifdef USE_SHEEN
sheenSpecularIndirect *= vGolge;
#endif`
      );

    const ekler = malzeme.userData && malzeme.userData.shaderEkleri;
    if (ekler && ekler.length > 0) {
      for (let i = 0; i < ekler.length; i += 1) {
        ekler[i].uygula(shader);
      }
    }
  };

  malzeme.onBeforeRender = (renderer) => {
    const ud = malzeme.userData;
    if (ud.sahneYonetir) return;
    const kare = renderer.info.render.frame;
    if (ud._sonKare === kare) return;
    ud._sonKare = kare;
    const simdi = typeof performance !== 'undefined' ? performance.now() : 0;
    const dt = ud._sonMs > 0 ? Math.min(0.05, Math.max(0.001, (simdi - ud._sonMs) * 0.001)) : 0.05;
    ud._sonMs = simdi;
    kumasAdim(malzeme, dt, ud.azHareket);
  };
}

export function kumasShaderEkle(malzeme, anahtar, uygula) {
  if (!malzeme || !malzeme.userData) return;
  if (!Array.isArray(malzeme.userData.shaderEkleri)) {
    malzeme.userData.shaderEkleri = [];
  }
  const ekler = malzeme.userData.shaderEkleri;
  for (let i = 0; i < ekler.length; i += 1) {
    if (ekler[i].anahtar === anahtar) {
      ekler[i].uygula = uygula;
      malzeme.needsUpdate = true;
      return;
    }
  }
  ekler.push({ anahtar, uygula });
  malzeme.needsUpdate = true;
}

export function kumasMalzemesi(hex = '#6E1430', { azHareket = false } = {}) {
  const bazRenk = new Color(hex);
  const parlakRenk = bazRenk.clone().lerp(BEYAZ, 0.35);

  const malzeme = new MeshPhysicalMaterial({
    color: bazRenk,
    side: DoubleSide,
    roughness: 0.82,
    metalness: 0.0,
    sheen: 0.55,
    sheenRoughness: 0.5,
    sheenColor: parlakRenk,
    normalMap: orguNormalHaritasi(),
    normalScale: new Vector2(0.35, 0.35),
  });

  malzeme.userData.zaman = { value: 0 };
  malzeme.userData.ruzgar = { value: azHareket ? 0 : 1 };
  malzeme.userData.erime = { value: 0 };
  malzeme.userData.cizgi = { value: 0 };
  malzeme.userData.cizgiRenk = { value: new Color('#F1EFEB') };
  malzeme.userData.shaderEkleri = [];
  malzeme.userData.hedef = bazRenk.clone();
  malzeme.userData.azHareket = Boolean(azHareket);
  malzeme.userData.sahneYonetir = false;
  malzeme.userData._sonKare = -1;
  malzeme.userData._sonMs = 0;

  kumasShaderKur(malzeme);

  const orijinalKlon = malzeme.clone.bind(malzeme);
  malzeme.clone = () => {
    const kopya = orijinalKlon();
    kopya.userData = {
      zaman: { value: malzeme.userData.zaman.value },
      ruzgar: { value: malzeme.userData.ruzgar.value },
      erime: { value: 0 },
      cizgi: { value: malzeme.userData.cizgi.value },
      cizgiRenk: { value: malzeme.userData.cizgiRenk.value.clone() },
      shaderEkleri: malzeme.userData.shaderEkleri.slice(),
      hedef: malzeme.userData.hedef.clone(),
      azHareket: malzeme.userData.azHareket,
      sahneYonetir: false,
      _sonKare: -1,
      _sonMs: 0,
    };
    kumasShaderKur(kopya);
    return kopya;
  };

  return malzeme;
}

export function kumasCizgi(malzeme, hex2 = null) {
  if (!malzeme || !malzeme.userData) return;
  if (!malzeme.userData.cizgi) malzeme.userData.cizgi = { value: 0 };
  if (!malzeme.userData.cizgiRenk) malzeme.userData.cizgiRenk = { value: new Color('#F1EFEB') };

  if (hex2) {
    malzeme.userData.cizgi.value = 1;
    malzeme.userData.cizgiRenk.value.set(typeof hex2 === 'string' ? hex2 : '#F1EFEB');
  } else {
    malzeme.userData.cizgi.value = 0;
  }
}

export function kumasRenk(malzeme, hex) {
  if (!malzeme || !malzeme.userData) return;
  if (!malzeme.userData.hedef) {
    malzeme.userData.hedef = malzeme.color.clone();
  }
  malzeme.userData.hedef.set(hex);
}

export function kumasAdim(malzeme, dt, azHareket = false) {
  const ud = malzeme && malzeme.userData;
  if (!ud || !ud.hedef) return false;

  const h = ud.hedef;
  const c = malzeme.color;
  const fark = Math.abs(c.r - h.r) + Math.abs(c.g - h.g) + Math.abs(c.b - h.b);
  if (fark < 1e-4) return false;

  if (azHareket || fark < 5e-4) {
    c.copy(h);
  } else {
    c.r = MathUtils.damp(c.r, h.r, 9, dt);
    c.g = MathUtils.damp(c.g, h.g, 9, dt);
    c.b = MathUtils.damp(c.b, h.b, 9, dt);
  }
  malzeme.sheenColor.copy(c).lerp(BEYAZ, 0.35);
  return true;
}
