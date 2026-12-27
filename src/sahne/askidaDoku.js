// Yüksek çözünürlüklü (1024×1024 albedo + 512×512 bump/roughness) prosedürel kumaş dokuları.
// Ürün `detay` şemasındaki gerçek dokuma, çizgi, leopar jakar, çıma, pile, cep ve biyeleri çizer.
// Node testlerinde yalnız saf `dokuPlani`, `dokuAnahtari` ve `DokuOnbellegi` çalışır.
import {
  CanvasTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  NoColorSpace,
  RepeatWrapping,
  SRGBColorSpace,
} from 'three';

function hexRgb(hex) {
  const temiz = String(hex || '#591024').replace('#', '');
  const tam = temiz.length === 3 ? temiz.split('').map((k) => k + k).join('') : temiz.padEnd(6, '0').slice(0, 6);
  const sayi = Number.parseInt(tam, 16);
  if (!Number.isFinite(sayi)) return { r: 89, g: 16, b: 36 };
  return { r: (sayi >> 16) & 255, g: (sayi >> 8) & 255, b: sayi & 255 };
}

function rgbCss({ r, g, b }, a = 1) {
  const k = (v) => Math.max(0, Math.min(255, Math.round(v)));
  return a >= 1 ? `rgb(${k(r)}, ${k(g)}, ${k(b)})` : `rgba(${k(r)}, ${k(g)}, ${k(b)}, ${a})`;
}

function griCss(deger, a = 1) {
  const k = Math.max(0, Math.min(255, Math.round(deger)));
  return a >= 1 ? `rgb(${k}, ${k}, ${k})` : `rgba(${k}, ${k}, ${k}, ${a})`;
}

function karistir(a, b, t) {
  return { r: a.r + (b.r - a.r) * t, g: a.g + (b.g - a.g) * t, b: a.b + (b.b - a.b) * t };
}

function bagilParlaklik({ r, g, b }) {
  const kanal = (v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * kanal(r) + 0.7152 * kanal(g) + 0.0722 * kanal(b);
}

function tohumHash(metin) {
  let h = 2166136261;
  for (let i = 0; i < metin.length; i += 1) {
    h ^= metin.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rastgeleUret(tohum) {
  let durum = tohum || 1;
  return () => {
    durum ^= durum << 13;
    durum ^= durum >>> 17;
    durum ^= durum << 5;
    return ((durum >>> 0) % 100000) / 100000;
  };
}

function kumasTipiBul(urun, ad) {
  const dKumas = urun?.detay?.kumas;
  if (dKumas) return dKumas;
  if (ad.includes('leopar')) return 'leopar-jakar';
  if (ad.includes('selanik')) return 'selanik';
  if (ad.includes('yumoş')) return 'yumos';
  if (ad.includes('panda')) return 'panda';
  if (ad.includes('üç iplik') || ad.includes('3 iplik')) return 'uc-iplik';
  if (ad.includes('şardon')) return 'sardonlu';
  if (ad.includes('inci çelik')) return 'inci-celik';
  if (ad.includes('kore')) return 'kore';
  if (ad.includes('buzzy') || urun?.kategori === 'body') return 'buzzy';
  return 'modal';
}

function ozellikSeti(urun, ad) {
  const set = new Set(Array.isArray(urun?.detay?.ozellik) ? urun.detay.ozellik : []);
  if (ad.includes('çıma') || ad.includes('çımalı')) set.add('cima');
  if (ad.includes('pile')) set.add('pile');
  if (ad.includes('cep')) set.add('cep');
  if (ad.includes('büzgü')) set.add('buzgu');
  if (ad.includes('roba')) set.add('roba');
  if (ad.includes('fermuar')) set.add('fermuar');
  if (ad.includes('leopar')) set.add('leopar-baski');
  if (ad.includes('katlama')) set.add('katlamali-bel');
  if (ad.includes('taş kanat')) set.add('tas-kanat-sirt');
  if (ad.includes('kordon')) set.add('kordon');
  if (ad.includes('stoper')) set.add('stoper');
  return set;
}

function malzemeAyarlari(kumas, taban, ozellikler) {
  const koyu = bagilParlaklik(taban) < 0.14;
  // Yumuşak, doğal mat dokuma/örme tekstil ayarları (parlak deri/lateks yansıması yok!)
  let roughness = 0.91;
  let bumpScale = 0.005;
  let sheen = koyu ? 0.1 : 0.16;
  let sheenRoughness = koyu ? 0.92 : 0.88;

  switch (kumas) {
    case 'inci-celik':
      roughness = 0.85;
      bumpScale = 0.004;
      sheen = koyu ? 0.12 : 0.18;
      sheenRoughness = 0.88;
      break;
    case 'kore':
      roughness = 0.84;
      bumpScale = 0.004;
      sheen = koyu ? 0.12 : 0.18;
      sheenRoughness = 0.88;
      break;
    case 'leopar-jakar':
      roughness = 0.88;
      bumpScale = 0.007;
      sheen = koyu ? 0.14 : 0.2;
      sheenRoughness = 0.88;
      break;
    case 'selanik':
      roughness = 0.93;
      bumpScale = 0.014;
      sheen = koyu ? 0.1 : 0.16;
      sheenRoughness = 0.92;
      break;
    case 'buzzy':
      roughness = 0.92;
      bumpScale = 0.01;
      sheen = koyu ? 0.1 : 0.16;
      sheenRoughness = 0.92;
      break;
    case 'uc-iplik':
    case 'sardonlu':
      roughness = 0.95;
      bumpScale = 0.008;
      sheen = koyu ? 0.09 : 0.14;
      sheenRoughness = 0.94;
      break;
    case 'panda':
    case 'yumos':
      roughness = 0.96;
      bumpScale = 0.012;
      sheen = koyu ? 0.14 : 0.2;
      sheenRoughness = 0.92;
      break;
    case 'pamuk':
      roughness = 0.94;
      bumpScale = 0.007;
      sheen = koyu ? 0.08 : 0.13;
      sheenRoughness = 0.94;
      break;
    default: // modal
      roughness = 0.9;
      bumpScale = 0.005;
      sheen = koyu ? 0.1 : 0.16;
      sheenRoughness = 0.92;
      break;
  }

  if (ozellikler.has('cima') || ozellikler.has('pile')) {
    bumpScale = Math.min(0.018, bumpScale + 0.003);
  }
  return { roughness, bumpScale, sheen, sheenRoughness, koyu };
}

/**
 * Ürün ve renkten dokunun nasıl çizileceğini belirler. Saf fonksiyon; DOM kullanmaz.
 */
export function dokuPlani(urun, renk) {
  const ad = `${urun?.ad || ''} ${urun?.kisa || ''}`.toLocaleLowerCase('tr-TR');
  const detay = urun?.detay || {};
  const hex = renk?.hex || '#591024';
  const hex2 = renk?.hex2 || null;
  const ozellikler = ozellikSeti(urun, ad);
  const kumas = kumasTipiBul(urun, ad);

  const cizgiKod = detay.cizgi;
  const cizgili =
    (cizgiKod && cizgiKod !== 'yok') ||
    urun?.desen === 'cizgili' ||
    Boolean(hex2) ||
    ad.includes('çizgili');
  const ikinci = hex2 || (cizgili ? '#F3F1ED' : null);

  let cizgiSayisi = 12;
  if (cizgiKod === 'kalin' || ad.includes('kalın')) cizgiSayisi = 7;
  else if (cizgiKod === 'ince' || ad.includes('ince')) cizgiSayisi = 27;
  else if (cizgiKod === 'orta') cizgiSayisi = 13;

  const leopar = ozellikler.has('leopar-baski') || kumas === 'leopar-jakar' || ad.includes('leopar');
  const fermuar = ozellikler.has('fermuar') || ozellikler.has('yarim-fermuar') || ad.includes('fermuar');

  return {
    hex,
    hex2: ikinci,
    cizgili: cizgili && !leopar,
    cizgiSayisi,
    leopar,
    fermuar,
    yarimFermuar: ozellikler.has('yarim-fermuar'),
    kumas,
    bel: detay.bel || null,
    paca: detay.paca || null,
    yaka: detay.yaka || null,
    ozellikler: [...ozellikler],
    melanj:
      ad.includes('melanj') ||
      ad.includes('şardon') ||
      ad.includes('üç iplik') ||
      ad.includes('panda') ||
      kumas === 'uc-iplik' ||
      kumas === 'sardonlu' ||
      kumas === 'panda' ||
      kumas === 'yumos' ||
      renk?.ad?.toLocaleLowerCase('tr-TR')?.includes('melanj') ||
      renk?.ad?.toLocaleLowerCase('tr-TR')?.includes('gri'),
    kadife: kumas === 'sardonlu' || kumas === 'panda' || kumas === 'yumos' || ad.includes('şardon'),
    tohum: tohumHash(`${urun?.id || ''}|${urun?.kod || ''}|${kumas}`),
  };
}

export function dokuAnahtari(urun, renkId, ziper = null, parcaTip = null) {
  const temel = `${urun?.id || 'x'}|${renkId || 'x'}|${ziper === null ? '-' : ziper ? 'z' : 'y'}`;
  return parcaTip ? `${temel}|${parcaTip}` : temel;
}

function yuvarlakDikdortgen(ctx, x, y, w, h, r) {
  const yaricap = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + yaricap, y);
  ctx.arcTo(x + w, y, x + w, y + h, yaricap);
  ctx.arcTo(x + w, y + h, x, y + h, yaricap);
  ctx.arcTo(x, y + h, x, y, yaricap);
  ctx.arcTo(x, y, x + w, y, yaricap);
  ctx.closePath();
}

function tipCoz(urun, parcaTip) {
  if (parcaTip === 'ust' || parcaTip === 'alt') return parcaTip;
  const kat = urun?.kategori || '';
  if (kat === 'alt' || kat === 'esofman' || kat === 'tayt' || kat === 'battal') return 'alt';
  if (urun?.detay?.paca && !urun?.detay?.yaka) return 'alt';
  return 'ust';
}

function mikroDokumaCiz(ctx, bCtx, rCtx, W, H, BW, BH, plan, taban, koyu, acik, ayar) {
  const rnd = rastgeleUret(plan.tohum + 41);
  const kumas = plan.kumas;
  const sx = BW / W;
  const sy = BH / H;

  const bazR = Math.max(205, Math.round(ayar.roughness * 255));
  if (rCtx) {
    rCtx.fillStyle = griCss(bazR);
    rCtx.fillRect(0, 0, BW, BH);
  }
  if (bCtx) {
    bCtx.fillStyle = griCss(128);
    bCtx.fillRect(0, 0, BW, BH);
  }

  // Kumaş karakterine göre ana mikro doku
  if (kumas === 'selanik') {
    // Belirgin dikey fitilli selanik örgüsü
    const adim = 8;
    for (let x = 0; x < W; x += adim) {
      // Albedo: keskin oluk gölgesi ve fitil sırtı
      ctx.fillStyle = rgbCss(koyu, ayar.koyu ? 0.34 : 0.22);
      ctx.fillRect(x, 0, 2.2, H);
      ctx.fillStyle = rgbCss(acik, ayar.koyu ? 0.11 : 0.14);
      ctx.fillRect(x + 2.5, 0, 3.2, H);
      ctx.fillStyle = rgbCss(koyu, ayar.koyu ? 0.14 : 0.08);
      ctx.fillRect(x + 6.2, 0, 1.5, H);

      if (bCtx) {
        const bx = x * sx;
        const bw = adim * sx;
        bCtx.fillStyle = griCss(58);
        bCtx.fillRect(bx, 0, bw * 0.28, BH);
        bCtx.fillStyle = griCss(214);
        bCtx.fillRect(bx + bw * 0.3, 0, bw * 0.44, BH);
        bCtx.fillStyle = griCss(96);
        bCtx.fillRect(bx + bw * 0.78, 0, bw * 0.22, BH);
      }
      if (rCtx) {
        const bx = x * sx;
        const bw = adim * sx;
        rCtx.fillStyle = griCss(Math.min(255, bazR + 24));
        rCtx.fillRect(bx, 0, bw * 0.3, BH);
      }
    }
    // İnce yatay ilmek kırılması
    ctx.strokeStyle = rgbCss(koyu, 0.06);
    ctx.lineWidth = 1;
    for (let y = 0; y < H; y += 6) {
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(W, y + 0.5);
      ctx.stroke();
    }
  } else if (kumas === 'buzzy') {
    // İnce dikey ribana (Buzzy fitil)
    const adim = 4.5;
    for (let x = 0; x < W; x += adim) {
      ctx.fillStyle = rgbCss(koyu, ayar.koyu ? 0.24 : 0.14);
      ctx.fillRect(x, 0, 1.4, H);
      ctx.fillStyle = rgbCss(acik, ayar.koyu ? 0.09 : 0.11);
      ctx.fillRect(x + 1.5, 0, 1.9, H);
      if (bCtx) {
        const bx = x * sx;
        const bw = adim * sx;
        bCtx.fillStyle = griCss(84);
        bCtx.fillRect(bx, 0, Math.max(0.8, bw * 0.35), BH);
        bCtx.fillStyle = griCss(186);
        bCtx.fillRect(bx + bw * 0.36, 0, Math.max(0.8, bw * 0.42), BH);
      }
    }
  } else if (kumas === 'inci-celik' || kumas === 'kore') {
    // Sıkı, tok ve pürüzsüz toparlayıcı interlok/ponte
    ctx.save();
    ctx.globalAlpha = ayar.koyu ? 0.08 : 0.055;
    ctx.strokeStyle = rgbCss(koyu);
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 6) {
      ctx.beginPath();
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, H);
      ctx.stroke();
    }
    ctx.restore();
    if (bCtx) {
      bCtx.fillStyle = griCss(142);
      for (let x = 0; x < BW; x += 3) {
        bCtx.fillRect(x, 0, 1, BH);
      }
    }
    // Çok hafif diyagonal sık dokuma gölgesi
    ctx.save();
    ctx.globalAlpha = ayar.koyu ? 0.04 : 0.03;
    ctx.strokeStyle = rgbCss(acik);
    for (let y = 0; y < H; y += 5) {
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(W, y + 0.5);
      ctx.stroke();
    }
    ctx.restore();
  } else if (kumas === 'yumos' || kumas === 'panda') {
    // Yumuşak tüylü / fırçalanmış peluş doku
    const adet = kumas === 'yumos' ? 6800 : 4200;
    for (let i = 0; i < adet; i += 1) {
      const fx = rnd() * W;
      const fy = rnd() * H;
      const len = kumas === 'yumos' ? 4 + rnd() * 7 : 2 + rnd() * 4;
      const aci = (rnd() - 0.5) * 1.4;
      ctx.strokeStyle = rnd() > 0.48
        ? rgbCss(acik, ayar.koyu ? 0.14 : 0.22)
        : rgbCss(koyu, ayar.koyu ? 0.22 : 0.16);
      ctx.lineWidth = kumas === 'yumos' ? 1.2 : 1;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + Math.cos(aci) * len, fy + Math.sin(aci) * len);
      ctx.stroke();
      if (bCtx && i % 2 === 0) {
        bCtx.fillStyle = rnd() > 0.5 ? griCss(182, 0.55) : griCss(84, 0.55);
        bCtx.fillRect(fx * sx, fy * sy, 1.5, 2);
      }
      if (rCtx && i % 3 === 0) {
        rCtx.fillStyle = rnd() > 0.5 ? griCss(Math.min(255, bazR + 12), 0.5) : griCss(Math.max(205, bazR - 10), 0.5);
        rCtx.fillRect(fx * sx, fy * sy, 2, 2);
      }
    }
  } else if (kumas === 'uc-iplik' || kumas === 'sardonlu') {
    // Ağır gramaj pamuklu üç iplik / şardonlu mat doku
    ctx.save();
    ctx.globalAlpha = 0.08;
    ctx.strokeStyle = rgbCss(koyu);
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 5) {
      ctx.beginPath();
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, H);
      ctx.stroke();
    }
    for (let y = 0; y < H; y += 4) {
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(W, y + 0.5);
      ctx.stroke();
    }
    ctx.restore();
    for (let i = 0; i < 4200; i += 1) {
      const fx = rnd() * W;
      const fy = rnd() * H;
      ctx.fillStyle = rnd() > 0.5 ? rgbCss(acik, ayar.koyu ? 0.1 : 0.16) : rgbCss(koyu, 0.18);
      ctx.fillRect(fx, fy, 1.4 + rnd() * 1.8, 1.2 + rnd() * 2.2);
      if (bCtx && i % 2 === 0) {
        bCtx.fillStyle = rnd() > 0.5 ? griCss(164, 0.6) : griCss(96, 0.6);
        bCtx.fillRect(fx * sx, fy * sy, 1.5, 1.5);
      }
    }
  } else {
    // Modal / pamuk: zarif, ince dikey jarse ilmekleri
    ctx.save();
    ctx.globalAlpha = ayar.koyu ? 0.08 : 0.055;
    ctx.strokeStyle = rgbCss(koyu);
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 5) {
      ctx.beginPath();
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, H);
      ctx.stroke();
    }
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = ayar.koyu ? 0.045 : 0.04;
    ctx.strokeStyle = rgbCss(koyu);
    for (let y = 0; y < H; y += 4) {
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(W, y + 0.5);
      ctx.stroke();
    }
    ctx.restore();
    if (bCtx) {
      for (let x = 0; x < BW; x += 3) {
        bCtx.fillStyle = griCss(150, 0.5);
        bCtx.fillRect(x, 0, 1, BH);
      }
    }
  }

  // Melanj / karmelanj kırçıl lifleri
  if (plan.melanj) {
    const benek = plan.kadife ? 4600 : 2800;
    for (let i = 0; i < benek; i += 1) {
      const fx = rnd() * W;
      const fy = rnd() * H;
      ctx.fillStyle = rnd() > 0.45
        ? rgbCss(acik, ayar.koyu ? 0.16 : 0.32)
        : rgbCss(koyu, ayar.koyu ? 0.28 : 0.26);
      ctx.fillRect(fx, fy, 1 + rnd() * 2.4, 1 + rnd() * 3.8);
    }
  }

  // İnce yüzey greni (hiçbir renk düz plastik gibi görünmesin)
  for (let i = 0; i < 2400; i += 1) {
    const fx = rnd() * W;
    const fy = rnd() * H;
    ctx.fillStyle = rnd() > 0.5
      ? rgbCss(acik, ayar.koyu ? 0.04 : 0.07)
      : rgbCss(koyu, ayar.koyu ? 0.08 : 0.07);
    ctx.fillRect(fx, fy, 1.4, 1.4);
  }
}

function terziDikisleriCiz(ctx, bCtx, rCtx, W, H, BW, BH, plan, tip, taban, koyu, acik, ayar) {
  const oz = new Set(plan.ozellikler || []);
  const sx = BW / W;
  const sy = BH / H;
  const dikisAcik = rgbCss(karistir(taban, { r: 255, g: 255, b: 255 }, ayar.koyu ? 0.22 : 0.3), 0.72);
  const dikisKoyu = rgbCss(karistir(taban, { r: 0, g: 0, b: 0 }, 0.65), 0.78);

  if (tip === 'alt') {
    // 1) Bel kemeri grafiği
    if (plan.bel === 'kordonlu' || plan.bel === 'katlamali-kordonlu') {
      const bandAlt = plan.bel === 'katlamali-kordonlu' ? H * 0.145 : H * 0.082;
      const kanalBas = plan.bel === 'katlamali-kordonlu' ? H * 0.075 : H * 0.008;
      // Çok kanallı büzgülü lastik dikişleri
      for (let i = 0; i < 4; i += 1) {
        const y = kanalBas + ((bandAlt - kanalBas) * (i + 0.5)) / 4;
        ctx.strokeStyle = dikisKoyu;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
        if (bCtx) {
          bCtx.strokeStyle = griCss(58);
          bCtx.lineWidth = 1.6;
          bCtx.beginPath();
          bCtx.moveTo(0, y * sy);
          bCtx.lineTo(BW, y * sy);
          bCtx.stroke();
        }
      }
      // Dikey lastik büzgü kırışıklıkları
      const büzgüAdim = 18;
      for (let x = 0; x < W; x += büzgüAdim) {
        const g = ctx.createLinearGradient(x, 0, x + büzgüAdim, 0);
        g.addColorStop(0, rgbCss(koyu, 0.26));
        g.addColorStop(0.5, rgbCss(acik, ayar.koyu ? 0.06 : 0.12));
        g.addColorStop(1, rgbCss(koyu, 0.22));
        ctx.fillStyle = g;
        ctx.fillRect(x, 0, büzgüAdim, bandAlt + 18);
      }
    } else if (plan.bel === 'yuksek-kemer' || plan.bel === 'katlamali-bel' || plan.bel === 'duz') {
      const bandAlt = plan.bel === 'katlamali-bel' ? H * 0.12 : H * 0.088;
      // Düz yüksek kemer alt çift reçme dikişi
      ctx.strokeStyle = dikisKoyu;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, bandAlt);
      ctx.lineTo(W, bandAlt);
      ctx.stroke();
      ctx.strokeStyle = dikisAcik;
      ctx.setLineDash([7, 5]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, bandAlt - 5);
      ctx.lineTo(W, bandAlt - 5);
      ctx.moveTo(0, bandAlt + 5);
      ctx.lineTo(W, bandAlt + 5);
      ctx.stroke();
      ctx.setLineDash([]);
      if (bCtx) {
        bCtx.strokeStyle = griCss(52);
        bCtx.lineWidth = 2.4;
        bCtx.beginPath();
        bCtx.moveTo(0, bandAlt * sy);
        bCtx.lineTo(BW, bandAlt * sy);
        bCtx.stroke();
      }
    }

    // 2) Önü çımalı self-fabric dikey dikiş / ütü çizgisi (aynı renk ailesi, parlak gri şerit yok!)
    if (oz.has('cima')) {
      const cimaVurgu = rgbCss(karistir(taban, { r: 255, g: 255, b: 255 }, ayar.koyu ? 0.09 : 0.14), 0.52);
      const cimaGolge = rgbCss(karistir(taban, { r: 0, g: 0, b: 0 }, 0.52), 0.56);
      for (const frac of [0.27, 0.73]) {
        const cx = W * frac;
        const basY = H * 0.13;
        const bitY = H * 0.99;
        ctx.fillStyle = cimaGolge;
        ctx.fillRect(cx - 4, basY, 3, bitY - basY);
        ctx.fillStyle = cimaVurgu;
        ctx.fillRect(cx - 1, basY, 2.2, bitY - basY);
        ctx.fillStyle = cimaGolge;
        ctx.fillRect(cx + 1.5, basY, 2.6, bitY - basY);

        if (bCtx) {
          bCtx.fillStyle = griCss(42);
          bCtx.fillRect((cx - 4) * sx, basY * sy, 3 * sx, (bitY - basY) * sy);
          bCtx.fillStyle = griCss(245);
          bCtx.fillRect((cx - 1) * sx, basY * sy, 2.6 * sx, (bitY - basY) * sy);
          bCtx.fillStyle = griCss(46);
          bCtx.fillRect((cx + 2) * sx, basY * sy, 2.6 * sx, (bitY - basY) * sy);
        }
        if (rCtx) {
          rCtx.fillStyle = griCss(Math.max(205, Math.round(ayar.roughness * 255) - 10));
          rCtx.fillRect((cx - 1) * sx, basY * sy, 2.6 * sx, (bitY - basY) * sy);
        }
      }
    }

    // 3) Ön çift pile (bel altından aşağı açılan gölgeli pililer)
    if (oz.has('pile')) {
      for (const yon of [-1, 1]) {
        for (const offset of [0.16, 0.24]) {
          const ustX = W * (0.5 + yon * offset);
          const altX = W * (0.5 + yon * (offset + 0.04));
          const basY = H * 0.09;
          const bitY = H * 0.44;
          const grad = ctx.createLinearGradient(ustX - 18, basY, ustX + 18, basY);
          grad.addColorStop(0, rgbCss(koyu, 0));
          grad.addColorStop(0.42, rgbCss(koyu, ayar.koyu ? 0.55 : 0.42));
          grad.addColorStop(0.56, rgbCss(acik, ayar.koyu ? 0.14 : 0.24));
          grad.addColorStop(1, rgbCss(koyu, 0));
          ctx.strokeStyle = dikisKoyu;
          ctx.lineWidth = 4.2;
          ctx.beginPath();
          ctx.moveTo(ustX, basY);
          ctx.lineTo(altX, bitY);
          ctx.stroke();

          ctx.strokeStyle = rgbCss(acik, ayar.koyu ? 0.2 : 0.28);
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(ustX + yon * 3.8, basY);
          ctx.lineTo(altX + yon * 3.8, bitY);
          ctx.stroke();

          ctx.fillStyle = grad;
          ctx.fillRect(ustX - 18, basY, 36, bitY - basY);

          if (bCtx) {
            bCtx.strokeStyle = griCss(38);
            bCtx.lineWidth = 2.5;
            bCtx.beginPath();
            bCtx.moveTo(ustX * sx, basY * sy);
            bCtx.lineTo(altX * sx, bitY * sy);
            bCtx.stroke();
            bCtx.strokeStyle = griCss(228);
            bCtx.lineWidth = 2;
            bCtx.beginPath();
            bCtx.moveTo((ustX + yon * 4) * sx, basY * sy);
            bCtx.lineTo((altX + yon * 4) * sx, bitY * sy);
            bCtx.stroke();
          }
        }
      }
    }

    // 4) Eğimli yan cep / biyeli cep
    if (oz.has('cep') || oz.has('biyeli-cep')) {
      const biyeli = oz.has('biyeli-cep');
      for (const yon of [-1, 1]) {
        const x1 = yon < 0 ? W * 0.08 : W * 0.92;
        const x2 = yon < 0 ? W * 0.17 : W * 0.83;
        const y1 = biyeli ? H * 0.155 : H * 0.105;
        const y2 = biyeli ? H * 0.3 : H * 0.25;
        // Cep ağzı gölgesi
        ctx.strokeStyle = 'rgba(0,0,0,0.68)';
        ctx.lineWidth = biyeli ? 7 : 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        // Cep üst dikişi / biyesi
        ctx.strokeStyle = biyeli ? rgbCss(acik, ayar.koyu ? 0.26 : 0.32) : dikisAcik;
        ctx.lineWidth = biyeli ? 2.4 : 1.6;
        ctx.setLineDash(biyeli ? [] : [6, 4]);
        ctx.beginPath();
        ctx.moveTo(x1 - yon * 5, y1 + 3);
        ctx.lineTo(x2 - yon * 5, y2 + 3);
        ctx.stroke();
        ctx.setLineDash([]);
        // Punteriz dikişi (cep uçları)
        ctx.fillStyle = dikisAcik;
        ctx.fillRect(x1 - 3, y1 - 2, 6, 4);
        ctx.fillRect(x2 - 3, y2 - 2, 6, 4);

        if (bCtx) {
          bCtx.strokeStyle = griCss(28);
          bCtx.lineWidth = 4;
          bCtx.beginPath();
          bCtx.moveTo(x1 * sx, y1 * sy);
          bCtx.lineTo(x2 * sx, y2 * sy);
          bCtx.stroke();
        }
      }
    }

    // 5) Paça dikişi / ribana manşet
    const pacaY = plan.paca === 'balon-manset' ? H * 0.935 : H * 0.968;
    if (plan.paca === 'balon-manset') {
      for (let x = 0; x < W; x += 6) {
        ctx.fillStyle = rgbCss(koyu, 0.34);
        ctx.fillRect(x, pacaY, 2, H - pacaY);
        if (bCtx) {
          bCtx.fillStyle = griCss(58);
          bCtx.fillRect(x * sx, pacaY * sy, 1.5, BH - pacaY * sy);
        }
      }
    }
    ctx.strokeStyle = dikisKoyu;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, pacaY);
    ctx.lineTo(W, pacaY);
    ctx.stroke();
    ctx.strokeStyle = dikisAcik;
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, pacaY + 4);
    ctx.lineTo(W, pacaY + 4);
    ctx.stroke();
    ctx.setLineDash([]);
  } else {
    // ÜST / BODY / TAKIM ÜST
    // 1) Göğüs robası (1015)
    if (oz.has('roba')) {
      const robaY = H * 0.255;
      ctx.strokeStyle = dikisKoyu;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(W * 0.2, robaY);
      ctx.quadraticCurveTo(W * 0.5, robaY + 18, W * 0.8, robaY);
      ctx.stroke();
      ctx.strokeStyle = dikisAcik;
      ctx.setLineDash([7, 5]);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(W * 0.2, robaY - 4);
      ctx.quadraticCurveTo(W * 0.5, robaY + 14, W * 0.8, robaY - 4);
      ctx.stroke();
      ctx.setLineDash([]);
      if (bCtx) {
        bCtx.strokeStyle = griCss(44);
        bCtx.lineWidth = 2.8;
        bCtx.beginPath();
        bCtx.moveTo(W * 0.2 * sx, robaY * sy);
        bCtx.quadraticCurveTo(W * 0.5 * sx, (robaY + 18) * sy, W * 0.8 * sx, robaY * sy);
        bCtx.stroke();
      }
    }

    // 2) Yan dikiş büzgü kırışıklıkları (1001-1, 326)
    if (oz.has('buzgu')) {
      for (const frac of [0.29, 0.71]) {
        const bx = W * frac;
        for (let i = 0; i < 9; i += 1) {
          const y = H * (0.48 + i * 0.052);
          const yon = frac < 0.5 ? 1 : -1;
          ctx.strokeStyle = rgbCss(koyu, ayar.koyu ? 0.5 : 0.34);
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(bx, y);
          ctx.quadraticCurveTo(bx + yon * 34, y + 8, bx + yon * 62, y + 20);
          ctx.stroke();
          ctx.strokeStyle = rgbCss(acik, ayar.koyu ? 0.16 : 0.22);
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(bx, y - 3);
          ctx.quadraticCurveTo(bx + yon * 34, y + 5, bx + yon * 62, y + 17);
          ctx.stroke();
          if (bCtx) {
            bCtx.strokeStyle = griCss(56);
            bCtx.lineWidth = 2.2;
            bCtx.beginPath();
            bCtx.moveTo(bx * sx, y * sy);
            bCtx.quadraticCurveTo((bx + yon * 34) * sx, (y + 8) * sy, (bx + yon * 62) * sx, (y + 20) * sy);
            bCtx.stroke();
          }
        }
      }
    }

    // 3) Alt etek ucu reçme / ribana dikişi
    const etekY = H * 0.945;
    if (oz.has('ribana-manset')) {
      for (let x = 0; x < W; x += 7) {
        ctx.fillStyle = rgbCss(koyu, 0.28);
        ctx.fillRect(x, etekY - 12, 2.2, H - etekY + 12);
        if (bCtx) {
          bCtx.fillStyle = griCss(60);
          bCtx.fillRect(x * sx, (etekY - 12) * sy, 1.5, BH - (etekY - 12) * sy);
        }
      }
    }
    ctx.strokeStyle = dikisKoyu;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, etekY);
    ctx.lineTo(W, etekY);
    ctx.stroke();
    ctx.strokeStyle = dikisAcik;
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, etekY + 5);
    ctx.lineTo(W, etekY + 5);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function kumasCiz(ctx, bCtx, rCtx, W, H, BW, BH, plan, ziper, tip) {
  const taban = hexRgb(plan.hex);
  const ikinci = plan.hex2 ? hexRgb(plan.hex2) : null;
  const rnd = rastgeleUret(plan.tohum + 17);
  const koyu = karistir(taban, { r: 0, g: 0, b: 0 }, 0.36);
  const acik = karistir(taban, { r: 255, g: 255, b: 255 }, 0.26);
  const ayar = malzemeAyarlari(plan.kumas, taban, new Set(plan.ozellikler || []));

  ctx.fillStyle = rgbCss(taban);
  ctx.fillRect(0, 0, W, H);

  // Koyu renklerde solmayı önleyen çok ölçülü derinlik gradyanı
  const gradyan = ctx.createLinearGradient(0, 0, 0, H);
  gradyan.addColorStop(0, rgbCss(acik, ayar.koyu ? 0.04 : 0.1));
  gradyan.addColorStop(0.5, rgbCss(taban, 0.0));
  gradyan.addColorStop(1, rgbCss(koyu, ayar.koyu ? 0.28 : 0.18));
  ctx.fillStyle = gradyan;
  ctx.fillRect(0, 0, W, H);

  if (plan.leopar) {
    // 1039: Tüm kumaşa yayılmış tonal koyu leopar jakar benekleri
    const leoparKoyu = karistir(taban, { r: 8, g: 5, b: 4 }, ayar.koyu ? 0.65 : 0.72);
    const leoparIc = karistir(taban, { r: 196, g: 158, b: 96 }, ayar.koyu ? 0.24 : 0.38);
    const adet = 190;
    for (let i = 0; i < adet; i += 1) {
      const bx = rnd() * W;
      const by = rnd() * H;
      const yaricap = 11 + rnd() * 14;
      const parca = 3 + Math.floor(rnd() * 3);
      for (let p = 0; p < parca; p += 1) {
        const aci = (p / parca) * Math.PI * 2 + rnd() * 0.9;
        ctx.fillStyle = rgbCss(leoparKoyu, 0.88);
        ctx.beginPath();
        ctx.ellipse(
          bx + Math.cos(aci) * yaricap * 0.64,
          by + Math.sin(aci) * yaricap * 0.56,
          yaricap * 0.52,
          yaricap * 0.34,
          aci,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      ctx.fillStyle = rgbCss(leoparIc, 0.76);
      ctx.beginPath();
      ctx.ellipse(bx, by, yaricap * 0.44, yaricap * 0.32, rnd() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (plan.cizgili && ikinci) {
    // Keskin, yüksek çözünürlüklü yatay çizgiler (ince / orta / kalın)
    const adet = plan.cizgiSayisi;
    const yukseklik = H / adet;
    for (let i = 0; i < adet; i += 1) {
      if (i % 2 === 0) continue;
      const y0 = i * yukseklik;
      const dalga = Math.min(1.6, yukseklik * 0.03);
      ctx.fillStyle = rgbCss(ikinci);
      ctx.beginPath();
      ctx.moveTo(0, y0);
      for (let x = 0; x <= W; x += 24) {
        ctx.lineTo(x, y0 + Math.sin(x * 0.018 + i * 1.4) * dalga);
      }
      ctx.lineTo(W, y0 + yukseklik);
      for (let x = W; x >= 0; x -= 24) {
        ctx.lineTo(x, y0 + yukseklik + Math.sin(x * 0.018 + i * 0.9) * dalga);
      }
      ctx.closePath();
      ctx.fill();
      // Jilet gibi ince çizgi kenar gölgesi
      ctx.strokeStyle = rgbCss(koyu, 0.16);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, y0 + 0.7);
      ctx.lineTo(W, y0 + 0.7);
      ctx.stroke();
    }
  }

  // Kumaşa özel mikro dokuma + bump + roughness
  mikroDokumaCiz(ctx, bCtx, rCtx, W, H, BW, BH, plan, taban, koyu, acik, ayar);

  // Leopar jakar parlaklık kontrastı (doğal mat sınır içinde)
  if (plan.leopar && rCtx) {
    const rRnd = rastgeleUret(plan.tohum + 91);
    rCtx.fillStyle = griCss(Math.max(205, Math.round(ayar.roughness * 255) - 16), 0.65);
    for (let i = 0; i < 160; i += 1) {
      rCtx.beginPath();
      rCtx.ellipse(rRnd() * BW, rRnd() * BH, 8, 6, rRnd() * 3, 0, Math.PI * 2);
      rCtx.fill();
    }
  }

  // UV hizalı terzi dikiş ve yüzey detayları
  terziDikisleriCiz(ctx, bCtx, rCtx, W, H, BW, BH, plan, tip, taban, koyu, acik, ayar);

  if (ziper && tip === 'ust') {
    const x = W * 0.5;
    const bitY = plan.yarimFermuar ? H * 0.42 : H * 0.98;
    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    ctx.fillRect(x - 14, 0, 28, bitY);
    ctx.fillStyle = '#141518';
    ctx.fillRect(x - 9, 0, 18, bitY);
    ctx.fillStyle = '#cfd4dc';
    for (let y = 6; y < bitY; y += 7) {
      const kay = (Math.floor(y / 7) % 2) * 3 - 1.5;
      ctx.fillRect(x + kay - 1, y, 5, 3);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x - 11, 0);
    ctx.lineTo(x - 11, bitY);
    ctx.moveTo(x + 11, 0);
    ctx.lineTo(x + 11, bitY);
    ctx.stroke();
    if (bCtx) {
      const sx = BW / W;
      const sy = BH / H;
      bCtx.fillStyle = griCss(235);
      bCtx.fillRect((x - 5) * sx, 0, 10 * sx, bitY * sy);
    }
    if (rCtx) {
      const sx = BW / W;
      const sy = BH / H;
      rCtx.fillStyle = griCss(72);
      rCtx.fillRect((x - 6) * sx, 0, 12 * sx, bitY * sy);
    }
  }

  return ayar;
}

function mobilCihazMi() {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  if (/iPhone|iPad|iPod|Android/i.test(ua)) return true;
  if (typeof window !== 'undefined' && window.innerWidth < 800) return true;
  return false;
}

function setOlustur(urun, renkId, renk, { ziper = null, parcaTip = null, anisotropy = 8 } = {}) {
  if (typeof document === 'undefined') return null;
  const plan = dokuPlani(urun, renk);
  const tip = tipCoz(urun, parcaTip);
  const ziperCiz = ziper === null || ziper === undefined ? plan.fermuar && tip === 'ust' : Boolean(ziper);
  const mobil = mobilCihazMi();
  const W = mobil ? 768 : 1024;
  const H = mobil ? 768 : 1024;
  const BW = mobil ? 384 : 512;
  const BH = mobil ? 384 : 512;

  const tuval = document.createElement('canvas');
  tuval.width = W;
  tuval.height = H;
  const ctx = tuval.getContext('2d');
  if (!ctx) return null;

  const bTuval = document.createElement('canvas');
  bTuval.width = BW;
  bTuval.height = BH;
  const bCtx = bTuval.getContext('2d');

  const rTuval = document.createElement('canvas');
  rTuval.width = BW;
  rTuval.height = BH;
  const rCtx = rTuval.getContext('2d');

  const ayar = kumasCiz(ctx, bCtx, rCtx, W, H, BW, BH, plan, ziperCiz, tip);
  const aniso = Math.max(1, Math.min(8, Number(anisotropy) || 8));
  const anahtar = dokuAnahtari(urun, renkId, ziperCiz, tip);

  const map = new CanvasTexture(tuval);
  map.colorSpace = SRGBColorSpace;
  map.wrapS = RepeatWrapping;
  map.wrapT = RepeatWrapping;
  map.magFilter = LinearFilter;
  map.minFilter = LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = aniso;
  map.needsUpdate = true;
  map.userData = { anahtar };

  let bumpMap = null;
  if (bCtx) {
    bumpMap = new CanvasTexture(bTuval);
    bumpMap.colorSpace = NoColorSpace;
    bumpMap.wrapS = RepeatWrapping;
    bumpMap.wrapT = RepeatWrapping;
    bumpMap.magFilter = LinearFilter;
    bumpMap.minFilter = LinearMipmapLinearFilter;
    bumpMap.generateMipmaps = true;
    bumpMap.anisotropy = Math.min(4, aniso);
    bumpMap.needsUpdate = true;
  }

  let roughnessMap = null;
  if (rCtx) {
    roughnessMap = new CanvasTexture(rTuval);
    roughnessMap.colorSpace = NoColorSpace;
    roughnessMap.wrapS = RepeatWrapping;
    roughnessMap.wrapT = RepeatWrapping;
    roughnessMap.magFilter = LinearFilter;
    roughnessMap.minFilter = LinearMipmapLinearFilter;
    roughnessMap.generateMipmaps = true;
    roughnessMap.anisotropy = Math.min(4, aniso);
    roughnessMap.needsUpdate = true;
  }

  return {
    map,
    bumpMap,
    roughnessMap,
    roughness: ayar.roughness,
    bumpScale: ayar.bumpScale,
    sheen: ayar.sheen,
    sheenRoughness: ayar.sheenRoughness,
    dispose() {
      map.dispose();
      if (bumpMap) bumpMap.dispose();
      if (roughnessMap) roughnessMap.dispose();
    },
  };
}

/** Tarayıcıda yüksek çözünürlüklü albedo CanvasTexture üretir (geriye dönük uyumlu). */
export function dokuCiz(urun, renkId, renk, { ziper = null, parcaTip = null, anisotropy = 8 } = {}) {
  const set = setOlustur(urun, renkId, renk, { ziper, parcaTip, anisotropy });
  if (!set) return null;
  if (set.bumpMap) set.bumpMap.dispose();
  if (set.roughnessMap) set.roughnessMap.dispose();
  return set.map;
}

/** Sınırlı LRU doku önbelleği. */
export class DokuOnbellegi {
  constructor(azami = 48) {
    this.azami = Math.max(4, azami);
    this.kayitlar = new Map();
    this.uretim = 0;
    this.disposeSayaci = 0;
  }

  al(anahtar, uret) {
    if (this.kayitlar.has(anahtar)) {
      const deger = this.kayitlar.get(anahtar);
      this.kayitlar.delete(anahtar);
      this.kayitlar.set(anahtar, deger);
      return deger;
    }
    const deger = uret();
    if (deger == null) return deger;
    this.kayitlar.set(anahtar, deger);
    this.uretim += 1;
    if (this.kayitlar.size > this.azami) {
      const ilk = this.kayitlar.keys().next().value;
      const eski = this.kayitlar.get(ilk);
      this.kayitlar.delete(ilk);
      if (eski && typeof eski.dispose === 'function') {
        eski.dispose();
        this.disposeSayaci += 1;
      }
    }
    return deger;
  }

  dokun(anahtar) {
    if (!this.kayitlar.has(anahtar)) return false;
    const deger = this.kayitlar.get(anahtar);
    this.kayitlar.delete(anahtar);
    this.kayitlar.set(anahtar, deger);
    return true;
  }

  boyut() {
    return this.kayitlar.size;
  }

  temizle() {
    for (const deger of this.kayitlar.values()) {
      if (deger && typeof deger.dispose === 'function') {
        deger.dispose();
        this.disposeSayaci += 1;
      }
    }
    this.kayitlar.clear();
  }
}

export const dokuOnbellek = new DokuOnbellegi(mobilCihazMi() ? 18 : 64);
const dokuSetiOnbellek = new DokuOnbellegi(mobilCihazMi() ? 14 : 48);

// Ana önbellek temizlendiğinde eşli PBR doku setleri de sızıntısız boşaltılır
const _eskiTemizle = dokuOnbellek.temizle.bind(dokuOnbellek);
dokuOnbellek.temizle = () => {
  _eskiTemizle();
  dokuSetiOnbellek.temizle();
};

export function dokuSetiTemizle() {
  dokuSetiOnbellek.temizle();
}

/**
 * Önbellekten tam PBR doku seti alır:
 * `{ map (1024px SRGB), bumpMap (512px), roughnessMap (512px), roughness, bumpScale, sheen, sheenRoughness }`.
 */
export function dokuSetiAl(urun, renkId, renk, { ziper = null, parcaTip = null, anisotropy = 8 } = {}) {
  const plan = dokuPlani(urun, renk);
  const tip = tipCoz(urun, parcaTip);
  const ziperCiz = ziper === null || ziper === undefined ? plan.fermuar && tip === 'ust' : Boolean(ziper);
  const ayar = malzemeAyarlari(plan.kumas, hexRgb(plan.hex), new Set(plan.ozellikler || []));
  if (typeof document === 'undefined') {
    return {
      map: null,
      bumpMap: null,
      roughnessMap: null,
      roughness: ayar.roughness,
      bumpScale: ayar.bumpScale,
      sheen: ayar.sheen,
      sheenRoughness: ayar.sheenRoughness,
      dispose() {},
    };
  }
  const anahtar = dokuAnahtari(urun, renkId, ziperCiz, tip);
  if (dokuSetiOnbellek.dokun(anahtar)) {
    return dokuSetiOnbellek.kayitlar.get(anahtar);
  }
  return dokuSetiOnbellek.al(anahtar, () => {
    try {
      return setOlustur(urun, renkId, renk, { ziper: ziperCiz, parcaTip: tip, anisotropy });
    } catch {
      return {
        map: null,
        bumpMap: null,
        roughnessMap: null,
        roughness: ayar.roughness,
        bumpScale: ayar.bumpScale,
        sheen: ayar.sheen,
        sheenRoughness: ayar.sheenRoughness,
        dispose() {},
      };
    }
  });
}

/** Geriye dönük uyumlu: önbellekten yalnız albedo doku alır. */
export function dokuAl(urun, renkId, renk, { ziper = null, parcaTip = null, anisotropy = 8 } = {}) {
  const set = dokuSetiAl(urun, renkId, renk, { ziper, parcaTip, anisotropy });
  if (set && set.map) {
    if (anisotropy > 1) set.map.anisotropy = Math.min(8, anisotropy);
    return set.map;
  }
  const plan = dokuPlani(urun, renk);
  const ziperCiz = ziper === null || ziper === undefined ? plan.fermuar : Boolean(ziper);
  const anahtar = dokuAnahtari(urun, renkId, ziperCiz, parcaTip);
  return dokuOnbellek.al(anahtar, () => {
    try {
      return dokuCiz(urun, renkId, renk, { ziper: ziperCiz, parcaTip, anisotropy });
    } catch {
      return null;
    }
  });
}

const etiketDokulari = new DokuOnbellegi(32);
let etiketDokusu = null;

/** Siyah NCD askı etiketi dokusu (512×720 keskin vektör tipografi, önbellekli). */
export function etiketDokuAl(kod = '') {
  const temizKod = typeof kod === 'string' ? kod.trim().slice(0, 12) : '';
  if (!temizKod && etiketDokusu) return etiketDokusu;
  if (typeof document === 'undefined') return null;

  const uret = () => {
    const W = 512;
    const H = 720;
    const tuval = document.createElement('canvas');
    tuval.width = W;
    tuval.height = H;
    const ctx = tuval.getContext('2d');
    if (!ctx) return null;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#121112';
    yuvarlakDikdortgen(ctx, 16, 16, W - 32, H - 32, 24);
    ctx.fill();
    ctx.strokeStyle = 'rgba(243,240,236,0.22)';
    ctx.lineWidth = 4;
    yuvarlakDikdortgen(ctx, 32, 32, W - 64, H - 64, 16);
    ctx.stroke();

    ctx.fillStyle = '#B91C22';
    ctx.fillRect(48, 116, W - 96, 8);

    ctx.fillStyle = '#ECEAE7';
    ctx.beginPath();
    ctx.arc(W * 0.5, 68, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = '#F3F0EC';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = "800 184px 'Sofia Sans Extra Condensed Variable', 'Arial Narrow', sans-serif";
    ctx.fillText('NCD', W * 0.5, 296);

    ctx.font = "600 36px 'Sofia Sans Variable', system-ui, sans-serif";
    ctx.fillStyle = 'rgba(243,240,236,0.74)';
    ctx.fillText('T E K S T İ L', W * 0.5, 412);

    ctx.strokeStyle = 'rgba(243,240,236,0.16)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(68, 484);
    ctx.lineTo(W - 68, 484);
    ctx.stroke();

    ctx.fillStyle = 'rgba(243,240,236,0.92)';
    ctx.font = "700 56px 'Sofia Sans Extra Condensed Variable', 'Arial Narrow', sans-serif";
    ctx.fillText(temizKod ? `KOD ${temizKod}` : 'KOLEKSİYON', W * 0.5, 572);

    ctx.fillStyle = 'rgba(243,240,236,0.5)';
    ctx.font = "500 28px 'Sofia Sans Variable', system-ui, sans-serif";
    ctx.fillText('ZEYTİNBURNU · İSTANBUL', W * 0.5, 644);

    const doku = new CanvasTexture(tuval);
    doku.colorSpace = SRGBColorSpace;
    doku.magFilter = LinearFilter;
    doku.minFilter = LinearMipmapLinearFilter;
    doku.generateMipmaps = true;
    doku.needsUpdate = true;
    return doku;
  };

  if (!temizKod) {
    etiketDokusu = uret();
    return etiketDokusu;
  }
  return etiketDokulari.al(temizKod, uret);
}

export function etiketDokusunuBirak() {
  if (etiketDokusu) {
    etiketDokusu.dispose();
    etiketDokusu = null;
  }
  etiketDokulari.temizle();
}
