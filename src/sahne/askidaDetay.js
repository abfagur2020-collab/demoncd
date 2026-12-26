// Modele özel 3B kalıp şekillendirme (vertex morphing) ve gerçek 3B terzilik aksesuarları.
// Saf Three.js modülü: Node testlerinde DOM olmadan çalışır (taş kanat dokusu yalnız tarayıcıda üretilir).
import {
  BoxGeometry,
  BufferAttribute,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  MathUtils,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from 'three';

function detayAl(urun, parcaTip = null) {
  const d = urun?.detay || {};
  const ad = `${urun?.ad || ''} ${urun?.kisa || ''}`.toLocaleLowerCase('tr-TR');
  const kat = urun?.kategori || '';
  const altMi =
    parcaTip === 'alt' ||
    (parcaTip !== 'ust' && (kat === 'alt' || kat === 'esofman' || kat === 'tayt' || kat === 'battal'));

  const oz = new Set(Array.isArray(d.ozellik) ? d.ozellik : []);
  if (ad.includes('çıma') || ad.includes('çımalı')) oz.add('cima');
  if (ad.includes('pile')) oz.add('pile');
  if (ad.includes('parmak geçmeli')) oz.add('parmak-gecmeli');
  if (ad.includes('roba')) oz.add('roba');
  if (ad.includes('büzgü')) oz.add('buzgu');
  if (ad.includes('kapüşon')) oz.add('kapuson');
  if (ad.includes('taş kanat')) oz.add('tas-kanat-sirt');
  if (ad.includes('stoper')) oz.add('stoper');
  if (ad.includes('katlama')) oz.add('katlamali-bel');
  if (ad.includes('fermuar') && !oz.has('yarim-fermuar')) oz.add('fermuar');
  if (ad.includes('kordon') && urun?.kod !== '086') oz.add('kordon');
  if (ad.includes('salaş') || ad.includes('oversize')) oz.add('oversize');

  let yaka = d.yaka || null;
  if (!yaka && !altMi) {
    if (ad.includes('yarım balıkçı')) yaka = 'yarim-balikci';
    else if (ad.includes('balıkçı')) yaka = 'balikci';
    else if (ad.includes('kayık')) yaka = 'kayik';
    else if (ad.includes('sandık') || ad.includes('kare yaka')) yaka = 'sandik';
    else if (ad.includes('v yaka')) yaka = 'v-yaka';
    else if (ad.includes('dik yaka') || oz.has('fermuar')) yaka = 'dik';
    else if (oz.has('kapuson')) yaka = 'kapuson';
    else yaka = 'bisiklet';
  }

  let kol = d.kol || null;
  if (!kol && !altMi) {
    if (ad.includes('sıfır kol') || ad.includes('kolsuz')) kol = 'sifir-kol';
    else if (ad.includes('ispanyol kol') || urun?.kod === '1001-1') kol = 'ispanyol-kol';
    else if (urun?.kod === '3001') kol = 'uc-ceyrek';
    else kol = 'uzun';
  }

  let bel = d.bel || null;
  if (!bel && altMi) {
    if (urun?.kod === '202') bel = 'katlamali-kordonlu';
    else if (oz.has('katlamali-bel')) bel = 'katlamali-bel';
    else if (oz.has('kordon') || oz.has('altin-kordon') || oz.has('kumas-bagcik')) bel = 'kordonlu';
    else if (ad.includes('yüksek') || kat === 'tayt' || kat === 'battal') bel = 'yuksek-kemer';
    else bel = 'duz';
  }

  let paca = d.paca || null;
  if (!paca && altMi) {
    if (oz.has('stoper') || ad.includes('stoper')) paca = 'stoperli';
    else if (ad.includes('ispanyol')) paca = 'ispanyol';
    else if (urun?.kod === '077') paca = 'balon-manset';
    else if (ad.includes('balon')) paca = 'balon';
    else if (ad.includes('palazzo') || ad.includes('bol paça') || ad.includes('bol eşofman')) paca = 'palazzo';
    else if (kat === 'tayt' || kat === 'battal') paca = 'dar';
    else paca = 'duz';
  }

  return {
    parcaTip: altMi ? 'alt' : 'ust',
    yaka,
    kol,
    bel,
    paca,
    kumas: d.kumas || 'modal',
    oz,
  };
}

function smoothstep(edge0, edge1, x) {
  const t = MathUtils.clamp((x - edge0) / Math.max(1e-6, edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Hedef (x, y) bölgesindeki gerçek yerel kumaş yüzeyi Z koordinatını örnekler.
 * Ön yüz (onMu=true) için 75. yüzdelik, arka yüz (onMu=false) için 25. yüzdelik döner;
 * kol/paça gibi uzak çıkıntıların donanımı havada yüzdürmesini engeller.
 */
export function yuzeyZBul(posAttr, xMin, xMax, yMin, yMax, onMu = true) {
  if (!posAttr || posAttr.count === 0) return onMu ? 0.025 : -0.025;
  const xLo = Math.min(xMin, xMax);
  const xHi = Math.max(xMin, xMax);
  const yLo = Math.min(yMin, yMax);
  const yHi = Math.max(yMin, yMax);
  const vals = [];
  for (let i = 0; i < posAttr.count; i += 1) {
    const x = posAttr.getX(i);
    if (x < xLo || x > xHi) continue;
    const y = posAttr.getY(i);
    if (y < yLo || y > yHi) continue;
    const z = posAttr.getZ(i);
    if ((onMu && z >= 0) || (!onMu && z <= 0)) vals.push(z);
  }
  if (vals.length === 0) {
    // Dar bant boşsa genişletilmiş yedek örnekleme
    const yedek = [];
    for (let i = 0; i < posAttr.count; i += 1) {
      const y = posAttr.getY(i);
      if (y < yLo || y > yHi) continue;
      const z = posAttr.getZ(i);
      if ((onMu && z >= 0) || (!onMu && z <= 0)) yedek.push(z);
    }
    if (yedek.length === 0) return onMu ? 0.025 : -0.025;
    yedek.sort((a, b) => a - b);
    return onMu ? yedek[Math.floor(yedek.length * 0.5)] : yedek[Math.floor(yedek.length * 0.5)];
  }
  vals.sort((a, b) => a - b);
  const idx = onMu
    ? Math.min(vals.length - 1, Math.floor(vals.length * 0.78))
    : Math.max(0, Math.floor(vals.length * 0.22));
  return vals[idx];
}

/**
 * Klonlanmış GLB BufferGeometry üzerinde `urun.detay`'a göre gerçek 3B siluet yontması yapar.
 * - Üst/Body: balıkçı, yarım balıkçı, kayık, sandık, V yaka; ispanyol kol, parmak geçmeli, oversize, kısa kesim, büzgü.
 * - Alt: palazzo, düz, ispanyol (dramatik çan), balon (kavisli varil), stoperli (bilekte büzgülü), dar tayt,
 *   gerçek 3B ön `çıma` sırtı ve ön `pile` dökümü.
 * - UV özniteliğini düzgün [0,1]² düzlemine normalize eder (sıfır kayma, sıfır NaN).
 */
export function kalibiSekillendir(geometry, urun, parcaTip = null) {
  if (!geometry || !geometry.attributes?.position) {
    return { geometry, boy: 0, en: 0, ustYariEn: 0.16, altYariEn: 0.16, kalcaYariEn: 0.18, zDerinlik: 0.05, minY: 0, maxY: 0, parcaTip: parcaTip || 'ust' };
  }

  const pos = geometry.attributes.position;
  const count = pos.count;
  if (count === 0) {
    return { geometry, boy: 0, en: 0, ustYariEn: 0.16, altYariEn: 0.16, kalcaYariEn: 0.18, zDerinlik: 0.05, minY: 0, maxY: 0, parcaTip: parcaTip || 'ust' };
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (let i = 0; i < count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }

  const en = Math.max(0.05, maxX - minX);
  const boy = Math.max(0.05, maxY - minY);
  const zDerinlik = Math.max(0.02, maxZ - minZ);
  const centerX = (minX + maxX) * 0.5;
  const centerZ = (minZ + maxZ) * 0.5;
  const yariEn = en * 0.5;

  const tespitTip = parcaTip || (boy / en > 1.72 ? 'alt' : null);
  const d = detayAl(urun, tespitTip);
  const oz = d.oz;

  for (let i = 0; i < count; i += 1) {
    const ox = pos.getX(i);
    const oy = pos.getY(i);
    const oz0 = pos.getZ(i);
    let x = ox - centerX;
    let y = oy;
    let z = oz0 - centerZ;

    const t = MathUtils.clamp((maxY - oy) / boy, 0, 1); // 0 = üst omuz/bel, 1 = alt etek/paça
    const nx = MathUtils.clamp(x / yariEn, -1.5, 1.5);
    const absNx = Math.abs(nx);
    const onYuz = z >= 0 ? 1 : 0;

    if (d.parcaTip === 'ust') {
      // ----- YAKA ŞEKİLLENDİRME -----
      if (t < 0.28 && absNx < 0.65) {
        if (d.yaka === 'balikci') {
          if (absNx < 0.36 && t < 0.14) {
            const w = (1 - smoothstep(0.18, 0.36, absNx)) * (1 - smoothstep(0, 0.14, t));
            y += boy * 0.068 * w;
            z *= 1 - 0.14 * w;
          }
        } else if (d.yaka === 'yarim-balikci') {
          if (absNx < 0.36 && t < 0.1) {
            const w = (1 - smoothstep(0.18, 0.36, absNx)) * (1 - smoothstep(0, 0.1, t));
            y += boy * 0.036 * w;
          }
        } else if (d.yaka === 'kayik') {
          if (absNx < 0.62 && t < 0.2) {
            const w = Math.cos((absNx / 0.62) * Math.PI * 0.5) * (1 - smoothstep(0, 0.2, t));
            y -= boy * 0.056 * w;
            x *= 1 + 0.08 * w;
          }
        } else if (d.yaka === 'sandik') {
          if (absNx < 0.6 && t < 0.24) {
            const yatay = 1 - smoothstep(0.34, 0.6, absNx);
            const dikey = 1 - smoothstep(0.0, 0.24, t);
            const deltaY = -boy * 0.082 * yatay * dikey * (onYuz ? 1 : 0.45);
            y += Math.min(0, deltaY);
          }
          // Omuz/yaka birleşimindeki sivri uçları düzleştir (asla yukarı kaldırmaz)
          if (absNx >= 0.34 && absNx < 0.62 && t < 0.1) {
            const omuzInis = Math.sin(MathUtils.clamp((absNx - 0.34) / 0.28, 0, 1) * Math.PI);
            const dikeyW = 1 - smoothstep(0.0, 0.1, t);
            y -= boy * 0.022 * omuzInis * dikeyW;
          }
        } else if (d.yaka === 'v-yaka') {
          if (absNx < 0.36 && t < 0.28) {
            const vSekil = Math.max(0, 1 - absNx / 0.34);
            const dikey = 1 - smoothstep(0.0, 0.28, t);
            y -= boy * 0.145 * vSekil * dikey * (onYuz ? 1 : 0.25);
          }
        }
      }

      // ----- KOL ŞEKİLLENDİRME -----
      const kolMask = smoothstep(0.56, 0.72, absNx);
      if (d.kol === 'ispanyol-kol' && kolMask > 0 && t > 0.46) {
        const u = smoothstep(0.46, 0.98, t);
        const flare = u * u * kolMask;
        x += Math.sign(x) * yariEn * 0.34 * flare;
        z *= 1 + 0.65 * flare;
      } else if (oz.has('parmak-gecmeli') && kolMask > 0 && t > 0.7) {
        const u = smoothstep(0.7, 1.0, t);
        const uzatma = u * kolMask;
        y -= boy * 0.042 * uzatma;
        const kolMerkez = Math.sign(x) * yariEn * 0.8;
        x = MathUtils.lerp(x, kolMerkez + (x - kolMerkez) * 0.82, uzatma);
      } else if (d.kol === 'uc-ceyrek' && kolMask > 0 && t > 0.5) {
        const u = smoothstep(0.5, 1.0, t);
        y += boy * 0.16 * u * kolMask;
      }

      // ----- OVERSIZE / KISA KESİM / BÜZGÜ -----
      if (oz.has('oversize')) {
        x *= 1.11;
        z *= 1.12;
      }
      if (oz.has('kisa-kesim') && t > 0.68 && absNx < 0.68) {
        const u = smoothstep(0.68, 1.0, t) * (1 - smoothstep(0.52, 0.68, absNx));
        y += boy * 0.11 * u;
      }
      if (oz.has('buzgu') && t > 0.46 && absNx > 0.42 && absNx < 0.68) {
        const yanW = Math.sin(MathUtils.clamp((absNx - 0.42) / 0.26, 0, 1) * Math.PI);
        const dikW = smoothstep(0.46, 0.95, t);
        x -= Math.sign(x) * yariEn * 0.06 * yanW * dikW;
        z += Math.sin(t * 42) * 0.0045 * yanW * dikW;
      }
    } else {
      // ----- PANTOLON / EŞOFMAN / TAYT SİLUETİ -----
      const bacakMask = smoothstep(0.18, 0.28, t);
      const bacakMerkez = Math.sign(x || 1) * (yariEn * 0.5);
      const dxB = x - bacakMerkez;
      let olcekB = 1;
      let zOlcek = 1;
      let kaydirDis = 0;

      if (d.paca === 'ispanyol') {
        if (t < 0.58) {
          const k = smoothstep(0.16, 0.56, t);
          olcekB = MathUtils.lerp(0.95, 0.78, k);
          kaydirDis = -yariEn * 0.02 * k;
        } else {
          const f = smoothstep(0.56, 1.0, t);
          const f2 = f * f;
          olcekB = MathUtils.lerp(0.78, 1.32, f2);
          zOlcek = MathUtils.lerp(1.0, 1.24, f2);
          kaydirDis = yariEn * 0.11 * f2;
        }
      } else if (d.paca === 'palazzo') {
        const p = smoothstep(0.16, 0.98, t);
        olcekB = MathUtils.lerp(1.0, 1.16, p);
        zOlcek = MathUtils.lerp(1.0, 1.08, p);
        kaydirDis = yariEn * 0.04 * p;
      } else if (d.paca === 'balon' || d.paca === 'balon-manset') {
        // Gerçekçi hafif varil formu (aski-balon.glb zaten bombeli!)
        const karin = Math.sin(MathUtils.clamp((t - 0.16) / 0.72, 0, 1) * Math.PI);
        const daraltma = smoothstep(0.82, 1.0, t);
        olcekB = 1 + 0.07 * karin - (d.paca === 'balon-manset' ? 0.14 : 0.08) * daraltma;
        zOlcek = 1 + 0.05 * karin - 0.06 * daraltma;
        kaydirDis = yariEn * 0.012 * karin;
      } else if (d.paca === 'stoperli') {
        // Şişmemiş rahat dökümlü paça + bilekte temiz daralma
        const genis = Math.sin(MathUtils.clamp((t - 0.16) / 0.7, 0, 1) * Math.PI);
        const buzu = smoothstep(0.84, 1.0, t);
        olcekB = 0.92 + 0.05 * genis - 0.14 * buzu;
        zOlcek = 0.96 + 0.04 * genis - 0.08 * buzu;
        kaydirDis = 0;
      } else if (d.paca === 'dar') {
        // Dar tayt: iç paça dikişine dokunmadan yalnız dış kenarı zarifçe daralt (sıfır köprü üçgen!)
        const dar = smoothstep(0.14, 0.98, t);
        const disMask = smoothstep(0.28, 0.85, absNx);
        if (bacakMask > 0 && disMask > 0) {
          x -= Math.sign(x || 1) * yariEn * 0.12 * dar * disMask * bacakMask;
        }
        z *= MathUtils.lerp(1, MathUtils.lerp(0.95, 0.78, dar), bacakMask);
      } else {
        // düz yürüyüş pantolonu
        const dUz = smoothstep(0.16, 0.98, t);
        olcekB = MathUtils.lerp(0.98, 0.92, dUz);
      }

      if (d.paca !== 'dar' && bacakMask > 0) {
        const isaret = x < 0 ? -1 : x > 0 ? 1 : 0;
        if (isaret !== 0 && Math.abs(x) > 0.012) {
          let hedefX = bacakMerkez + isaret * kaydirDis + dxB * olcekB;
          const icSinir = Math.min(Math.abs(x), 0.012);
          if (isaret > 0 && hedefX < icSinir) hedefX = icSinir;
          if (isaret < 0 && hedefX > -icSinir) hedefX = -icSinir;
          x = MathUtils.lerp(x, hedefX, bacakMask);
        }
        z *= MathUtils.lerp(1, zOlcek, bacakMask);
      }

      // Bel şekillendirme: ayrı kutu/silindir eklemek yerine gerçek vertex katlama dudağı (sıfır Z-fighting!)
      if (t < 0.125 && (d.bel === 'katlamali-bel' || d.bel === 'katlamali-kordonlu')) {
        const foldBand = 1 - smoothstep(0.085, 0.125, t);
        const crease = Math.exp(-Math.pow((t - 0.105) / 0.014, 2));
        z *= 1 + 0.12 * foldBand - 0.07 * crease;
        x *= 1 + 0.025 * foldBand - 0.012 * crease;
        y += boy * 0.012 * (1 - smoothstep(0, 0.1, t));
      } else if (t < 0.1 && d.bel === 'yuksek-kemer') {
        const bw = 1 - smoothstep(0, 0.1, t);
        y += boy * 0.018 * bw;
      }

      // Gerçek 3B ön çıma sırtı (yumuşak, ince self-fabric kabartı; ayrı çubuk yok)
      if (oz.has('cima') && onYuz && t > 0.13) {
        const bacakEkseni = Math.sign(x || 1) * (yariEn * 0.5 + kaydirDis * bacakMask);
        const mesafe = Math.abs(x - bacakEkseni) / Math.max(0.02, yariEn);
        const sirt = Math.exp(-(mesafe * mesafe) / 0.0022);
        const dikeyW = smoothstep(0.13, 0.2, t) * (1 - smoothstep(0.96, 1.0, t) * 0.35);
        z += 0.0075 * sirt * dikeyW;
      }

      // Gerçek 3B ön pile dökümleri (bel altından aşağı açılan çift pili)
      if (oz.has('pile') && onYuz && t > 0.06 && t < 0.44) {
        const pW = Math.sin(MathUtils.clamp((t - 0.06) / 0.38, 0, 1) * Math.PI);
        const pili1 = Math.exp(-Math.pow((absNx - 0.32) / 0.085, 2));
        const pili2 = Math.exp(-Math.pow((absNx - 0.52) / 0.085, 2));
        z += 0.01 * (pili1 + pili2 * 0.85) * pW;
      }
    }

    const fx = Number.isFinite(x + centerX) ? x + centerX : ox;
    const fy = Number.isFinite(y) ? y : oy;
    const fz = Number.isFinite(z + centerZ) ? z + centerZ : oz0;
    pos.setXYZ(i, fx, fy, fz);
  }

  pos.needsUpdate = true;

  // Yeni sınır kutusu + temiz [0,1]×[0,1] UV normalizasyonu (sıfır kayma, 1024px keskin doku)
  let nMinX = Infinity;
  let nMaxX = -Infinity;
  let nMinY = Infinity;
  let nMaxY = -Infinity;
  let nMinZ = Infinity;
  let nMaxZ = -Infinity;
  for (let i = 0; i < count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (x < nMinX) nMinX = x;
    if (x > nMaxX) nMaxX = x;
    if (y < nMinY) nMinY = y;
    if (y > nMaxY) nMaxY = y;
    if (z < nMinZ) nMinZ = z;
    if (z > nMaxZ) nMaxZ = z;
  }

  const yeniEn = Math.max(0.05, nMaxX - nMinX);
  const yeniBoy = Math.max(0.05, nMaxY - nMinY);
  const yeniZ = Math.max(0.02, nMaxZ - nMinZ);

  const uvArr = new Float32Array(count * 2);
  for (let i = 0; i < count; i += 1) {
    const u = MathUtils.clamp((pos.getX(i) - nMinX) / yeniEn, 0, 1);
    const v = MathUtils.clamp((pos.getY(i) - nMinY) / yeniBoy, 0, 1);
    uvArr[i * 2] = u;
    uvArr[i * 2 + 1] = v;
  }
  geometry.setAttribute('uv', new BufferAttribute(uvArr, 2));

  // Askı omuz/bel genişlikleri, kalça/paça ölçüleri ve yükseklik-bazlı ön/arka yüzey Z derinliği
  let belSol = Infinity;
  let belSag = -Infinity;
  let belZOn = -Infinity;
  let belZArka = Infinity;
  let ustSol = Infinity;
  let ustSag = -Infinity;
  let altSol = Infinity;
  let altSag = -Infinity;
  let kalcaSol = Infinity;
  let kalcaSag = -Infinity;
  let ustZOn = -Infinity;
  let ortaZOn = -Infinity;
  let altZOn = -Infinity;
  let ustZArka = Infinity;
  let ortaZArka = Infinity;
  let altZArka = Infinity;
  for (let i = 0; i < count; i += 1) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const t = (nMaxY - pos.getY(i)) / yeniBoy;
    if (t <= 0.055) {
      if (x < belSol) belSol = x;
      if (x > belSag) belSag = x;
      if (z > belZOn) belZOn = z;
      if (z < belZArka) belZArka = z;
    }
    if (t <= 0.14) {
      if (x < ustSol) ustSol = x;
      if (x > ustSag) ustSag = x;
      if (Math.abs(x) < yeniEn * 0.35) {
        if (z > ustZOn) ustZOn = z;
        if (z < ustZArka) ustZArka = z;
      }
    } else if (t >= 0.2 && t <= 0.34) {
      if (x < kalcaSol) kalcaSol = x;
      if (x > kalcaSag) kalcaSag = x;
    } else if (t >= 0.38 && t <= 0.62) {
      if (Math.abs(x) < yeniEn * 0.42) {
        if (z > ortaZOn) ortaZOn = z;
        if (z < ortaZArka) ortaZArka = z;
      }
    } else if (t >= 0.88) {
      if (x < altSol) altSol = x;
      if (x > altSag) altSag = x;
      if (Math.abs(x) < yeniEn * 0.45) {
        if (z > altZOn) altZOn = z;
        if (z < altZArka) altZArka = z;
      }
    }
  }

  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  const ustYariEn = Number.isFinite(ustSol) && Number.isFinite(ustSag) ? Math.max(0.08, (ustSag - ustSol) * 0.5) : yeniEn * 0.38;
  const belYariEn = Number.isFinite(belSol) && Number.isFinite(belSag) ? Math.max(0.08, (belSag - belSol) * 0.5) : ustYariEn * 0.92;
  const belZDer = Number.isFinite(belZOn) && Number.isFinite(belZArka) ? Math.max(0.016, belZOn - belZArka) : yeniZ * 0.45;

  return {
    geometry,
    boy: yeniBoy,
    en: yeniEn,
    zDerinlik: yeniZ,
    minY: nMinY,
    maxY: nMaxY,
    belYariEn,
    belZDer,
    ustZOn: Number.isFinite(ustZOn) ? ustZOn : yeniZ * 0.42,
    ortaZOn: Number.isFinite(ortaZOn) ? ortaZOn : yeniZ * 0.46,
    altZOn: Number.isFinite(altZOn) ? altZOn : yeniZ * 0.42,
    ustZArka: Number.isFinite(ustZArka) ? ustZArka : -yeniZ * 0.42,
    ortaZArka: Number.isFinite(ortaZArka) ? ortaZArka : -yeniZ * 0.46,
    altZArka: Number.isFinite(altZArka) ? altZArka : -yeniZ * 0.42,
    ustYariEn,
    kalcaYariEn: Number.isFinite(kalcaSol) && Number.isFinite(kalcaSag) ? Math.max(0.1, (kalcaSag - kalcaSol) * 0.5) : yeniEn * 0.44,
    altYariEn: Number.isFinite(altSol) && Number.isFinite(altSag) ? Math.max(0.08, (altSag - altSol) * 0.5) : yeniEn * 0.42,
    parcaTip: d.parcaTip,
  };
}

function tasKanatDokusu() {
  if (typeof document === 'undefined') return null;
  const W = 512;
  const H = 320;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, W, H);

  const cx = W * 0.5;
  const cy = H * 0.48;
  for (const yon of [-1, 1]) {
    // İki katmanlı parlak taş kanat tüyü dizisi
    for (let katman = 0; katman < 2; katman += 1) {
      const tuySayi = katman === 0 ? 11 : 8;
      for (let i = 0; i < tuySayi; i += 1) {
        const u = i / Math.max(1, tuySayi - 1);
        const uzun = (katman === 0 ? 185 : 120) * (1 - u * 0.48);
        const aci = -0.35 + u * 1.15;
        const tasSayi = Math.max(4, Math.floor(uzun / 11));
        for (let s = 0; s < tasSayi; s += 1) {
          const r = 18 + s * 10.5 + katman * 14;
          const x = cx + yon * (16 + Math.cos(aci) * r);
          const y = cy - 42 + Math.sin(aci) * r * 0.72 + katman * 18;
          const boyut = 2.6 + ((i + s) % 3) * 0.9;
          const grad = ctx.createRadialGradient(x, y, 0.2, x, y, boyut * 1.8);
          grad.addColorStop(0, 'rgba(255,255,255,0.98)');
          grad.addColorStop(0.5, 'rgba(218,224,234,0.88)');
          grad.addColorStop(1, 'rgba(180,190,205,0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(x, y, boyut * 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.magFilter = LinearFilter;
  tex.minFilter = LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Modele özel gerçek 3B terzilik parçaları ve donanımlarını oluşturur.
 * Dönen `disposables` listesindeki tüm kaynaklar slot bırakıldığında veya renk değişiminde dispose edilmelidir.
 */
export function detayParcalariOlustur(urun, renk, olcu = {}, paylasim = {}) {
  const grup = new Group();
  grup.name = `detay:${urun?.id || 'x'}`;
  const disposables = [];
  const d = detayAl(urun, olcu.parcaTip);
  const oz = d.oz;

  const boy = olcu.boy || (d.parcaTip === 'alt' ? 1.0 : 0.68);
  const en = olcu.en || (d.parcaTip === 'alt' ? 0.44 : 0.52);
  const ustYariEn = olcu.ustYariEn || en * 0.36;
  const altYariEn = olcu.altYariEn || en * 0.38;
  const zDer = olcu.zDerinlik || 0.07;
  const topY = olcu.maxY ?? 0;
  const ustZOn = olcu.ustZOn ?? zDer * 0.44;
  const ortaZOn = olcu.ortaZOn ?? zDer * 0.48;
  const altZOn = olcu.altZOn ?? zDer * 0.44;
  const ustZArka = olcu.ustZArka ?? -zDer * 0.44;
  const ortaZArka = olcu.ortaZArka ?? -zDer * 0.48;
  const altZArka = olcu.altZArka ?? -zDer * 0.44;
  const belYariEn = olcu.belYariEn ?? ustYariEn * 0.92;
  const belZDer = olcu.belZDer ?? Math.max(0.018, ustZOn - ustZArka);

  const posAttrRef = olcu.geometry?.attributes?.position || null;
  let geoMinY = olcu.minY ?? -boy;
  let geoMaxY = olcu.maxY ?? 0;
  if (posAttrRef && posAttrRef.count > 0) {
    let gMin = Infinity;
    let gMax = -Infinity;
    for (let i = 0; i < posAttrRef.count; i += 1) {
      const yy = posAttrRef.getY(i);
      if (yy < gMin) gMin = yy;
      if (yy > gMax) gMax = yy;
    }
    if (Number.isFinite(gMin) && Number.isFinite(gMax) && gMax - gMin > 0.01) {
      geoMinY = gMin;
      geoMaxY = gMax;
    }
  }
  const geoBoy = Math.max(0.05, geoMaxY - geoMinY);
  const yerelZ = (xMin, xMax, tMin, tMax, onMu = true, fallback = null) => {
    if (!posAttrRef) {
      if (fallback !== null) return fallback;
      return onMu ? ustZOn * 0.6 : ustZArka * 0.6;
    }
    const yTop = geoMaxY - geoBoy * tMin;
    const yBot = geoMaxY - geoBoy * tMax;
    return yuzeyZBul(posAttrRef, xMin, xMax, yBot, yTop, onMu);
  };

  const kumasHex = paylasim.kumasHex || renk?.hex || '#591024';
  const koyuHex = new Color(kumasHex).multiplyScalar(0.84);
  const acikHex = new Color(kumasHex).lerp(new Color('#ffffff'), 0.14);

  const izle = (obj) => {
    if (obj && typeof obj.dispose === 'function') disposables.push(obj);
    return obj;
  };

  const kumasMatOlustur = (renkDeger = kumasHex, { rough = 0.9 } = {}) =>
    izle(
      new MeshPhysicalMaterial({
        color: new Color(renkDeger),
        roughness: rough,
        metalness: 0,
        sheen: 0.12,
        sheenRoughness: 0.9,
        sheenColor: new Color(renkDeger).lerp(new Color('#ffffff'), 0.16),
        side: DoubleSide,
      })
    );

  // Lazy shared-per-group materials (hiç kullanılmıyorsa tahsis edilmez)
  let _anaMat = null;
  let _koyuMat = null;
  let _metalMat = paylasim.metalMat || null;
  let _altinMat = null;
  let _siyahPlastikMat = null;
  let _beyazGarniMat = null;

  const anaMatAl = () => (_anaMat ??= kumasMatOlustur(kumasHex));
  const koyuMatAl = () => (_koyuMat ??= kumasMatOlustur(koyuHex, { rough: 0.86 }));
  const metalMatAl = () =>
    (_metalMat ??= izle(new MeshStandardMaterial({ color: '#d0d5dd', roughness: 0.22, metalness: 0.92 })));
  const altinMatAl = () =>
    (_altinMat ??= izle(new MeshStandardMaterial({ color: '#d1b06c', roughness: 0.24, metalness: 0.92 })));
  const siyahPlastikMatAl = () =>
    (_siyahPlastikMat ??= izle(new MeshStandardMaterial({ color: '#141518', roughness: 0.44, metalness: 0.12 })));
  const beyazGarniMatAl = () => (_beyazGarniMat ??= kumasMatOlustur('#F3F1ED', { rough: 0.84 }));

  if (d.parcaTip === 'ust') {
    // 1) 3B Yaka halkası (Balıkçı / Yarım balıkçı / Beyaz yaka biye / Dik)
    if (d.yaka === 'balikci' || d.yaka === 'yarim-balikci') {
      const yuk = d.yaka === 'balikci' ? 0.068 : 0.036;
      const yakaGeo = izle(new CylinderGeometry(ustYariEn * 0.44, ustYariEn * 0.49, yuk, 28, 1, true));
      yakaGeo.scale(1.12, 1, 0.56);
      const yakaMesh = new Mesh(yakaGeo, anaMatAl());
      yakaMesh.position.set(0, topY - yuk * 0.35 + (d.yaka === 'balikci' ? 0.018 : 0.008), 0);
      yakaMesh.castShadow = true;
      grup.add(yakaMesh);

      const kivrimGeo = izle(new TorusGeometry(ustYariEn * 0.45, d.yaka === 'balikci' ? 0.01 : 0.006, 10, 28));
      kivrimGeo.rotateX(Math.PI * 0.5);
      kivrimGeo.scale(1.12, 1, 0.56);
      const kivrimMesh = new Mesh(kivrimGeo, koyuMatAl());
      kivrimMesh.position.set(0, topY + (d.yaka === 'balikci' ? 0.016 : 0.008), 0);
      grup.add(kivrimMesh);
    } else if (oz.has('beyaz-yaka-biye')) {
      const biyeGeo = izle(new TorusGeometry(ustYariEn * 0.46, 0.007, 10, 28));
      biyeGeo.rotateX(Math.PI * 0.5);
      biyeGeo.scale(1.14, 1, 0.54);
      const biyeMesh = new Mesh(biyeGeo, beyazGarniMatAl());
      biyeMesh.position.set(0, topY - 0.012, 0);
      grup.add(biyeMesh);
    }

    // 2) 3B Kapüşon (arkada) + kapüşon kordonu (0214) — yerel gövde Z yüzeyine sıfır oturur
    if (oz.has('kapuson')) {
      const arkaYakaZ = yerelZ(-0.1, 0.1, 0.02, 0.16, false, ustZArka * 0.6);
      const hoodGeo = izle(new SphereGeometry(ustYariEn * 0.56, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62));
      hoodGeo.scale(1.04, 0.84, 0.64);
      const hoodMesh = new Mesh(hoodGeo, koyuMatAl());
      hoodMesh.position.set(0, topY - 0.06, arkaYakaZ + 0.008);
      hoodMesh.rotation.x = -0.32;
      hoodMesh.castShadow = true;
      grup.add(hoodMesh);

      const cordUstZ = yerelZ(-0.05, 0.05, 0.04, 0.16, true, ustZOn);
      const cordOrtaZ = yerelZ(-0.05, 0.05, 0.14, 0.3, true, ustZOn);
      const cordMat = kumasMatOlustur(acikHex, { rough: 0.88 });
      for (const yon of [-1, 1]) {
        const egri = new CatmullRomCurve3([
          new Vector3(yon * 0.032, topY - 0.025, cordUstZ + 0.002),
          new Vector3(yon * 0.036, topY - 0.11, cordOrtaZ + 0.004),
          new Vector3(yon * 0.034, topY - 0.185, cordOrtaZ + 0.003),
        ]);
        const ipGeo = izle(new TubeGeometry(egri, 10, 0.003, 6, false));
        grup.add(new Mesh(ipGeo, cordMat));
        const ucuGeo = izle(new CylinderGeometry(0.0042, 0.0042, 0.015, 8));
        const ucu = new Mesh(ucuGeo, metalMatAl());
        ucu.position.set(yon * 0.034, topY - 0.193, cordOrtaZ + 0.003);
        grup.add(ucu);
      }
    }

    // 3) 3B Metal fermuar + elcik (316'da GLB'nin kendi metal fermuarı vardır; mükerrer yüzen kutu eklenmez!)
    if ((oz.has('fermuar') || oz.has('yarim-fermuar')) && urun?.kod !== '316') {
      const fBoy = oz.has('yarim-fermuar') ? boy * 0.36 : boy * 0.88;
      const zUst = yerelZ(-0.03, 0.03, 0.04, 0.2, true, ustZOn);
      const zOrta = yerelZ(-0.03, 0.03, 0.2, oz.has('yarim-fermuar') ? 0.42 : 0.65, true, ustZOn);
      const zAlt = yerelZ(-0.03, 0.03, 0.65, 0.88, true, zOrta);
      const fEgri = new CatmullRomCurve3([
        new Vector3(0, topY - 0.018, zUst + 0.0015),
        new Vector3(0, topY - fBoy * 0.5, zOrta + 0.0015),
        new Vector3(0, topY - fBoy, (oz.has('yarim-fermuar') ? zOrta : zAlt) + 0.0015),
      ]);
      const fGeo = izle(new TubeGeometry(fEgri, 14, 0.0032, 6, false));
      const fMesh = new Mesh(fGeo, metalMatAl());
      grup.add(fMesh);

      const elcikZ = yerelZ(-0.025, 0.025, 0.04, 0.14, true, zUst);
      const elcikGeo = izle(urun?.kod === '1039' ? new TorusGeometry(0.01, 0.0022, 8, 16) : new BoxGeometry(0.01, 0.022, 0.004));
      const elcik = new Mesh(elcikGeo, metalMatAl());
      elcik.position.set(0, topY - 0.048, elcikZ + 0.003);
      grup.add(elcik);
    }

    // 4) 3B İki kapaklı göğüs cebi (316) — yerel göğüs yüzeyine sıfır boşlukla yapışık
    if (oz.has('kapakli-gogus-cep')) {
      const cepW = en * 0.165;
      const cepH = boy * 0.15;
      const cepGeo = izle(new BoxGeometry(cepW, cepH, 0.004));
      const kapakGeo = izle(new BoxGeometry(cepW * 1.03, cepH * 0.34, 0.005));
      const citcitGeo = izle(new CylinderGeometry(0.0042, 0.0042, 0.004, 10));
      citcitGeo.rotateX(Math.PI * 0.5);

      for (const yon of [-1, 1]) {
        const cx = yon * en * 0.145;
        const cy = topY - boy * 0.34;
        const xA = cx - cepW * 0.42;
        const xB = cx + cepW * 0.42;
        const cepYuzeyZ = yerelZ(xA, xB, 0.25, 0.43, true, ustZOn);
        const cep = new Mesh(cepGeo, koyuMatAl());
        cep.position.set(cx, cy, cepYuzeyZ + 0.001);
        const kapak = new Mesh(kapakGeo, anaMatAl());
        kapak.position.set(cx, cy + cepH * 0.34, cepYuzeyZ + 0.0025);
        const citcitY = cy + cepH * 0.28;
        const citcitT = MathUtils.clamp((topY - citcitY) / boy, 0.15, 0.45);
        const citcitZ = yerelZ(cx - 0.02, cx + 0.02, citcitT - 0.025, citcitT + 0.025, true, cepYuzeyZ);
        const citcit = new Mesh(citcitGeo, metalMatAl());
        citcit.position.set(cx, citcitY, Math.max(cepYuzeyZ + 0.004, citcitZ + 0.004));
        grup.add(cep, kapak, citcit);
      }
    }

    // 5) 3B Ön kanguru cep (0214) — yerel alt ön gövde Z yüzeyine sıfır boşlukla yapışık
    if (oz.has('kanguru-cep')) {
      const kZ = yerelZ(-en * 0.18, en * 0.18, 0.6, 0.84, true, ustZOn);
      const kGeo = izle(new BoxGeometry(en * 0.38, boy * 0.21, 0.005));
      const kMesh = new Mesh(kGeo, koyuMatAl());
      kMesh.position.set(0, topY - boy * 0.72, kZ + 0.002);
      grup.add(kMesh);
    }

    // 6) 3B Sırt taş kanat motifi (0214 — ARKADA, yerel sırt Z yüzeyine sıfır oturur!)
    if (oz.has('tas-kanat-sirt')) {
      const wingTex = izle(tasKanatDokusu());
      if (wingTex) {
        const sirtZ = yerelZ(-0.14, 0.14, 0.26, 0.56, false, ustZArka * 0.5);
        const wGeo = izle(new PlaneGeometry(en * 0.54, boy * 0.38));
        const wMat = izle(
          new MeshStandardMaterial({
            map: wingTex,
            transparent: true,
            depthWrite: false,
            roughness: 0.22,
            metalness: 0.82,
            emissive: new Color('#dce2ec'),
            emissiveIntensity: 0.34,
            side: DoubleSide,
          })
        );
        const wMesh = new Mesh(wGeo, wMat);
        wMesh.rotation.y = Math.PI; // Sırta bakar
        wMesh.position.set(0, topY - boy * 0.42, sirtZ - 0.004);
        grup.add(wMesh);
      }
    }

    // 7) 3B Beyaz garni bantlar (326 alt katman, 3001 alt ve kol uçları) — yerel alt gövde derinliğine göre
    if (oz.has('beyaz-garni')) {
      const bantT = urun?.kod === '326' ? 0.88 : 0.96;
      const gOn = yerelZ(-en * 0.24, en * 0.24, bantT - 0.05, bantT + 0.04, true, ustZOn);
      const gArka = yerelZ(-en * 0.24, en * 0.24, bantT - 0.05, bantT + 0.04, false, ustZArka);
      const localDer = Math.max(0.025, gOn - gArka + 0.008);
      const altBantGeo = izle(new BoxGeometry(en * 0.56, 0.034, localDer));
      const altBant = new Mesh(altBantGeo, beyazGarniMatAl());
      altBant.position.set(0, topY - boy * bantT, (gOn + gArka) * 0.5);
      grup.add(altBant);

      if (urun?.kod === '3001') {
        const kolBantGeo = izle(new CylinderGeometry(0.052, 0.05, 0.024, 16, 1, false));
        for (const yon of [-1, 1]) {
          const kb = new Mesh(kolBantGeo, beyazGarniMatAl());
          kb.position.set(yon * en * 0.41, topY - boy * 0.66, 0);
          kb.rotation.z = yon * -0.14;
          grup.add(kb);
        }
      }
    }

    // 8) 3B Çift beyaz yarış şeridi (1039 kollar)
    if (oz.has('cift-beyaz-serit')) {
      for (const yon of [-1, 1]) {
        for (const zOff of [-0.008, 0.008]) {
          const egri = new CatmullRomCurve3([
            new Vector3(yon * ustYariEn * 0.92, topY - boy * 0.14, zOff),
            new Vector3(yon * en * 0.44, topY - boy * 0.48, zOff),
            new Vector3(yon * en * 0.46, topY - boy * 0.88, zOff),
          ]);
          const sGeo = izle(new TubeGeometry(egri, 14, 0.0038, 6, false));
          grup.add(new Mesh(sGeo, beyazGarniMatAl()));
        }
      }
    }
  } else {
    // ==================== ALT / PANTOLON / EŞOFMAN / TAYT ====================
    // Not: Yüksek kemer / katlamalı bel, çıma sırtı ve ribana paça manşeti artık doğrudan
    // GLB vertex yontması + self-fabric 1024px doku/bump ile işlenir (sıfır Z-fighting / çakışan levha).

    // 1) 3B Düğümlü kordon ve metal silver/gold aglet (086'DA KESİNLİKLE YOK!) — yerel bel Z yüzeyine sıfır oturur
    const kordonVar = oz.has('kordon') || oz.has('altin-kordon') || oz.has('kumas-bagcik');
    if (kordonVar && urun?.kod !== '086') {
      const ipMat = oz.has('kumas-bagcik')
        ? kumasMatOlustur(acikHex, { rough: 0.92 })
        : kumasMatOlustur(new Color(kumasHex).lerp(new Color('#EDEBE6'), 0.22), { rough: 0.88 });
      const ucuMat = oz.has('altin-kordon') ? altinMatAl() : metalMatAl();
      // 202'de kordon katlama bandının ALTINDAN çıkar!
      const kordonT = d.bel === 'katlamali-kordonlu' ? 0.12 : 0.04;
      const kordonY = topY - boy * kordonT;
      const dugumZ = yerelZ(-0.04, 0.04, Math.max(0.01, kordonT - 0.03), kordonT + 0.04, true, ustZOn * 0.65);
      const ucZ = yerelZ(-0.05, 0.05, kordonT + 0.05, Math.min(0.32, kordonT + 0.18), true, dugumZ);
      const kordonZ = dugumZ + 0.003;

      const dugumGeo = izle(new SphereGeometry(0.0082, 10, 8));
      const dugum = new Mesh(dugumGeo, ipMat);
      dugum.position.set(0, kordonY, kordonZ);
      grup.add(dugum);

      for (const yon of [-1, 1]) {
        const uz = yon < 0 ? 0.13 : 0.148;
        const egri = new CatmullRomCurve3([
          new Vector3(yon * 0.006, kordonY, kordonZ),
          new Vector3(yon * 0.019, kordonY - uz * 0.45, Math.max(dugumZ, ucZ) + 0.007),
          new Vector3(yon * 0.024, kordonY - uz, ucZ + 0.006),
        ]);
        const ipGeo = izle(new TubeGeometry(egri, 10, oz.has('kumas-bagcik') ? 0.0058 : 0.0035, 6, false));
        grup.add(new Mesh(ipGeo, ipMat));

        if (!oz.has('kumas-bagcik')) {
          const agletGeo = izle(new CylinderGeometry(0.0044, 0.0044, 0.016, 8));
          const aglet = new Mesh(agletGeo, ucuMat);
          aglet.position.set(yon * 0.024, kordonY - uz - 0.008, ucZ + 0.006);
          grup.add(aglet);
        }
      }
    }

    // 2) Kompakt 3B paça stoper boncuğu (boşluğa taşan siyah halka yok; doğrudan dış paça yüzeyine yaslanır)
    if (oz.has('stoper')) {
      const stoperY = topY - boy * 0.945;
      const kenarX = Math.max(0.14, altYariEn * 0.94);
      for (const yon of [-1, 1]) {
        const xA = yon < 0 ? -kenarX - 0.02 : kenarX - 0.04;
        const xB = yon < 0 ? -kenarX + 0.04 : kenarX + 0.02;
        const pacaZ = yerelZ(xA, xB, 0.88, 0.99, true, altZOn * 0.5);
        const barrelGeo = izle(new CylinderGeometry(0.0062, 0.0062, 0.016, 10));
        barrelGeo.rotateZ(Math.PI * 0.5);
        const barrel = new Mesh(barrelGeo, siyahPlastikMatAl());
        barrel.position.set(yon * kenarX, stoperY, pacaZ + 0.003);
        grup.add(barrel);

        const butonGeo = izle(new SphereGeometry(0.004, 8, 8));
        const buton = new Mesh(butonGeo, metalMatAl());
        buton.position.set(yon * (kenarX + 0.009), stoperY, pacaZ + 0.003);
        grup.add(buton);
      }
    }

    // 3) 3B Arka sağ yama cep (315) — yerel arka kalça yüzeyine sıfır boşlukla yapışık
    if (oz.has('arka-cep')) {
      const apZ = yerelZ(ustYariEn * 0.16, ustYariEn * 0.68, 0.11, 0.27, false, ustZArka * 0.55);
      const apGeo = izle(new BoxGeometry(ustYariEn * 0.4, boy * 0.135, 0.004));
      const ap = new Mesh(apGeo, koyuMatAl());
      ap.position.set(ustYariEn * 0.42, topY - boy * 0.18, apZ - 0.002);
      grup.add(ap);
    }

    // 4) 3B Çift beyaz yarış şeridi (1039 pantolon dış yanları)
    if (oz.has('cift-beyaz-serit')) {
      for (const yon of [-1, 1]) {
        for (const zOff of [-0.008, 0.008]) {
          const egri = new CatmullRomCurve3([
            new Vector3(yon * ustYariEn * 1.0, topY - boy * 0.05, zOff),
            new Vector3(yon * (ustYariEn + altYariEn) * 0.52, topY - boy * 0.52, zOff),
            new Vector3(yon * altYariEn * 1.02, topY - boy * 0.96, zOff),
          ]);
          const sGeo = izle(new TubeGeometry(egri, 16, 0.0038, 6, false));
          grup.add(new Mesh(sGeo, beyazGarniMatAl()));
        }
      }
    }
  }

  return { grup, disposables };
}
