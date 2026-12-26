// Ürün -> askıda giysi kalıbı. Saf veri üretir; three bağımlılığı yoktur (Node testlerinde çalışır).
// Izgara hücreleri (u, v) ∈ [0,1]² kesim maskesinden geçer; düğümler askıda asılı 3B dinlenme konumuna eşlenir.

const KALINLIK = 0.014;

function sayiAralikla(a, b, t) {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

/** Ürün adı ve kategorisinden kalıp ailesini seçer (54 ürünün tamamı kapsanır). */
export function desenTipi(urun) {
  const ad = `${urun?.ad || ''} ${urun?.kisa || ''}`.toLocaleLowerCase('tr-TR');
  const kat = urun?.kategori || 'ust';
  if (kat === 'takim') return 'takim';
  if (kat === 'body') return 'body';
  if (kat === 'ust') return 'ust';
  if (kat === 'battal') return ad.includes('palazzo') ? 'battal-palazzo' : 'battal-tayt';
  if (ad.includes('balon') || ad.includes('stoperli')) return 'balon';
  if (ad.includes('ispanyol')) return 'ispanyol';
  if (kat === 'tayt' || ad.includes('tayt')) return 'tayt';
  if (ad.includes('palazzo') || ad.includes('bol paça') || ad.includes('bol eşofman')) return 'palazzo';
  return 'duz';
}

function yakaDerinligi(ad) {
  if (ad.includes('balıkçı yaka') && !ad.includes('yarım')) return { derinlik: 0.025, yarim: 0.09, bicim: 'yuvarlak' };
  if (ad.includes('yarım balıkçı')) return { derinlik: 0.04, yarim: 0.105, bicim: 'yuvarlak' };
  if (ad.includes('kayık yaka')) return { derinlik: 0.035, yarim: 0.185, bicim: 'kayik' };
  if (ad.includes('v yaka')) return { derinlik: 0.145, yarim: 0.115, bicim: 'v' };
  if (ad.includes('sandık yaka') || ad.includes('kare yaka')) return { derinlik: 0.065, yarim: 0.135, bicim: 'kare' };
  if (ad.includes('dik yaka') || ad.includes('fermuar')) return { derinlik: 0.025, yarim: 0.085, bicim: 'dik' };
  return { derinlik: 0.055, yarim: 0.115, bicim: 'yuvarlak' };
}

function yakaKesik(ad, u, v) {
  const { derinlik, yarim, bicim } = yakaDerinligi(ad);
  const dx = Math.abs(u - 0.5);
  if (v >= derinlik) return false;
  const t = v / derinlik;
  if (bicim === 'v') return dx < yarim * (1 - t);
  if (bicim === 'kare') return dx < yarim * (t < 0.92 ? 1 : 0.7);
  if (bicim === 'kayik') return dx < yarim * (1 - 0.15 * t) && v < derinlik * (1 - 0.35 * dx / yarim);
  if (bicim === 'dik') return dx < yarim * (1 - 0.2 * t);
  return dx < yarim * Math.sqrt(Math.max(0, 1 - t * t * 0.85));
}

/** Üst / body / mont / sweat kalıbı. */
function ustMaskesi(ad, tip) {
  const kolsuz = ad.includes('sıfır kol') || ad.includes('kolsuz');
  const oversize = ad.includes('oversize') || ad.includes('salaş') || ad.includes('kapüşon') || ad.includes('bol');
  const ince = tip === 'body' || ad.includes('body');
  const govdeYarim = kolsuz ? (ince ? 0.245 : 0.265) : ince ? 0.235 : oversize ? 0.295 : 0.265;
  const kolUzunluk = ince ? 0.145 : oversize ? 0.255 : 0.225;
  const kolBasi = ince ? 0.055 : 0.07;
  const kolEgilim = ince ? 0.11 : 0.14;
  const kolBitis = ince ? 0.94 : oversize ? 0.8 : 0.86;
  const govdeBas = 0.012;
  const govdeBitis = 0.985;
  const kolYok = kolsuz || ad.includes('kısa kol');

  return (u, v) => {
    const dx = Math.abs(u - 0.5);
    if (v < govdeBas || v > govdeBitis) return false;
    // Gövde
    let govde = dx <= govdeYarim;
    if (kolsuz) {
      // Kol oyukları: omuz askıları dışta kalır (üst sıra omuz hattıdır)
      if (v > 0.03 && v < 0.27 && dx > govdeYarim - 0.09 && dx < govdeYarim - 0.02) govde = false;
    }
    if (govde) return !yakaKesik(ad, u, v);
    if (kolYok) return false;

    // Kol: gövde kenarından dışa doğru omuz eğimiyle uzanır
    const d = dx - govdeYarim;
    if (d <= 0 || d > kolUzunluk) return false;
    const t = d / kolUzunluk;
    const bas = kolBasi + kolEgilim * t;
    // Kol ucu hafif daralır (bilek)
    const bitis = kolBitis - 0.03 * t;
    if (v < bas || v > bitis) return false;
    // Omuz üstü yuvarlatma: gövde ile birleşim yumuşak kalsın
    if (v < 0.1 && t > 0.6) return false;
    return !yakaKesik(ad, u, v);
  };
}

function pantolonProfili(tip) {
  const P = {
    palazzo: { bel: 0.36, kalca: 0.43, ayrim: 0.34, altDis: 0.455, altIc: 0.04, dizDis: 0.445, dizIc: 0.032, ag: 0.028, en: 1.06, boy: 1.16 },
    duz: { bel: 0.32, kalca: 0.38, ayrim: 0.36, altDis: 0.365, altIc: 0.04, dizDis: 0.37, dizIc: 0.033, ag: 0.026, en: 0.98, boy: 1.08 },
    balon: { bel: 0.33, kalca: 0.41, ayrim: 0.33, altDis: 0.43, altIc: 0.155, dizDis: 0.44, dizIc: 0.035, ag: 0.028, en: 1.04, boy: 1.1 },
    ispanyol: { bel: 0.30, kalca: 0.36, ayrim: 0.34, altDis: 0.44, altIc: 0.085, dizDis: 0.325, dizIc: 0.042, ag: 0.026, en: 1.0, boy: 1.16 },
    tayt: { bel: 0.255, kalca: 0.35, ayrim: 0.32, altDis: 0.305, altIc: 0.03, dizDis: 0.33, dizIc: 0.028, ag: 0.024, en: 0.86, boy: 1.02 },
    'battal-tayt': { bel: 0.3, kalca: 0.39, ayrim: 0.32, altDis: 0.345, altIc: 0.03, dizDis: 0.37, dizIc: 0.028, ag: 0.026, en: 1.0, boy: 1.12 },
    'battal-palazzo': { bel: 0.385, kalca: 0.47, ayrim: 0.33, altDis: 0.49, altIc: 0.042, dizDis: 0.48, dizIc: 0.034, ag: 0.03, en: 1.16, boy: 1.12 },
  };
  return P[tip] || P.duz;
}

function pantolonMaskesi(tip) {
  const p = pantolonProfili(tip);
  const ustBas = 0.012;
  const bitis = 0.985;
  const dizV = tip === 'balon' ? 0.72 : 0.6;
  const ag = p.ag;
  return (u, v) => {
    if (v < ustBas || v > bitis) return false;
    const dx = Math.abs(u - 0.5);
    if (v <= p.ayrim) {
      // Bel ve kalça: belden kalçaya yumuşak genişleme
      const t = Math.max(0, (v - 0.04) / Math.max(0.01, p.ayrim - 0.04));
      const yarim = sayiAralikla(p.bel, p.kalca, Math.min(1, t));
      if (dx > yarim) return false;
      // Ağ çizgisi başlangıcı (bacakların ayrılmaya başladığı küçük kama)
      if (v > p.ayrim - 0.055 && dx < ag * ((v - (p.ayrim - 0.055)) / 0.055)) return false;
      return true;
    }
    if (dx <= ag) return false;
    // Bacak dış ve iç sınırları: belirli v noktaları arasında parçalı doğrusal
    let dis;
    let ic;
    if (tip === 'balon') {
      const t1 = Math.min(1, (v - p.ayrim) / (dizV - p.ayrim));
      const t2 = Math.max(0, Math.min(1, (v - dizV) / (bitis - dizV)));
      dis = t1 < 1 ? sayiAralikla(p.kalca, p.dizDis, t1) : sayiAralikla(p.dizDis, p.altDis, Math.pow(t2, 0.85));
      ic = t1 < 1 ? sayiAralikla(ag, p.dizIc, t1) : sayiAralikla(p.dizIc, p.altIc, Math.pow(t2, 0.8));
    } else if (tip === 'ispanyol') {
      const t1 = Math.min(1, (v - p.ayrim) / (dizV - p.ayrim));
      const t2 = Math.max(0, Math.min(1, (v - dizV) / (bitis - dizV)));
      dis = t1 < 1 ? sayiAralikla(p.kalca, p.dizDis, t1) : sayiAralikla(p.dizDis, p.altDis, Math.sin(t2 * Math.PI * 0.5));
      ic = t1 < 1 ? sayiAralikla(ag, p.dizIc, t1) : sayiAralikla(p.dizIc, p.altIc, t2);
    } else {
      const t = (v - p.ayrim) / (bitis - p.ayrim);
      dis = sayiAralikla(p.kalca, p.altDis, t);
      ic = sayiAralikla(ag, p.altIc, t);
    }
    return dx > ic && dx < dis;
  };
}

/** Hücre maskesinden düğüm, hücre, sınır ve kısıt verisi üretir. */
function izgaraKur({ sutun: S, satir: R, en, boy, ofsetX = 0, ofsetY = 0, tip, maske }) {
  const hucreler = [];
  const kullanilan = new Uint8Array((S + 1) * (R + 1));
  for (let r = 0; r < R; r += 1) {
    for (let c = 0; c < S; c += 1) {
      const u = (c + 0.5) / S;
      const v = (r + 0.5) / R;
      if (!maske(u, v)) continue;
      hucreler.push(c, r);
      kullanilan[r * (S + 1) + c] = 1;
      kullanilan[r * (S + 1) + c + 1] = 1;
      kullanilan[(r + 1) * (S + 1) + c] = 1;
      kullanilan[(r + 1) * (S + 1) + c + 1] = 1;
    }
  }

  const harita = new Int32Array((S + 1) * (R + 1)).fill(-1);
  const dugumler = [];
  const dugumGrid = [];
  for (let r = 0; r <= R; r += 1) {
    for (let c = 0; c <= S; c += 1) {
      if (!kullanilan[r * (S + 1) + c]) continue;
      const u = c / S;
      const v = r / R;
      harita[r * (S + 1) + c] = dugumler.length;
      dugumGrid.push(c, r);
      dugumler.push({
        u,
        v,
        x: (u - 0.5) * en + ofsetX,
        y: -v * boy + ofsetY,
      });
    }
  }

  const P = dugumler.length;
  const sabit = new Uint8Array(P);
  for (let i = 0; i < P; i += 1) {
    if (dugumGrid[i * 2 + 1] === 0) sabit[i] = 1;
  }

  // Dolu hücre kümesi (hızlı sorgu için ayrı bayrak dizisi)
  const dolu = new Uint8Array(S * R);
  for (let i = 0; i < hucreler.length; i += 2) dolu[hucreler[i + 1] * S + hucreler[i]] = 1;
  const doluMu = (c, r) => c >= 0 && r >= 0 && c < S && r < R && dolu[r * S + c] === 1;

  const sinir = new Uint8Array(P);
  for (let i = 0; i < P; i += 1) {
    const c = dugumGrid[i * 2];
    const r = dugumGrid[i * 2 + 1];
    // Düğümün etrafındaki dört hücreden biri boşsa sınırdır
    if (!doluMu(c - 1, r - 1) || !doluMu(c, r - 1) || !doluMu(c - 1, r) || !doluMu(c, r)) {
      sinir[i] = 1;
    }
  }

  // 1) Siluet kenar yumuşatma (staircase / 8-bit merdiven etkisini giderir):
  // Sınır düğümlerini kendi sınır komşularıyla 4 geçiş boyunca yumuşat, iç düğümleri hafifçe gevşet.
  const dugumAl = (c, r) => {
    if (c < 0 || r < 0 || c > S || r > R) return -1;
    return harita[r * (S + 1) + c];
  };

  // Üst giysilerde omuz hattına doğal askı eğimi ver
  if (tip === 'ust') {
    for (let i = 0; i < P; i += 1) {
      const r = dugumGrid[i * 2 + 1];
      if (r <= 4) {
        const w = 1 - r / 5;
        const dx = Math.abs(dugumler[i].u - 0.5) * 2;
        dugumler[i].y -= Math.pow(dx, 1.6) * 0.075 * w;
      }
    }
  }

  // Sınır komşuluk listesi (yalnız hücre kenarı paylaşan sınır düğümleri)
  const sinirKomsular = Array.from({ length: P }, () => []);
  const icKomsular = Array.from({ length: P }, () => []);
  const kenarEkle = (uIdx, vIdx) => {
    if (uIdx < 0 || vIdx < 0 || uIdx === vIdx) return;
    if (!icKomsular[uIdx].includes(vIdx)) icKomsular[uIdx].push(vIdx);
    if (!icKomsular[vIdx].includes(uIdx)) icKomsular[vIdx].push(uIdx);
    if (sinir[uIdx] && sinir[vIdx]) {
      if (!sinirKomsular[uIdx].includes(vIdx)) sinirKomsular[uIdx].push(vIdx);
      if (!sinirKomsular[vIdx].includes(uIdx)) sinirKomsular[vIdx].push(uIdx);
    }
  };
  for (let i = 0; i < hucreler.length; i += 2) {
    const c = hucreler[i];
    const r = hucreler[i + 1];
    const tl = dugumAl(c, r);
    const tr = dugumAl(c + 1, r);
    const bl = dugumAl(c, r + 1);
    const br = dugumAl(c + 1, r + 1);
    kenarEkle(tl, tr);
    kenarEkle(bl, br);
    kenarEkle(tl, bl);
    kenarEkle(tr, br);
  }

  const nxBuf = new Float32Array(P);
  const nyBuf = new Float32Array(P);
  for (let gecis = 0; gecis < 5; gecis += 1) {
    for (let i = 0; i < P; i += 1) {
      nxBuf[i] = dugumler[i].x;
      nyBuf[i] = dugumler[i].y;
    }
    for (let i = 0; i < P; i += 1) {
      if (sabit[i]) continue;
      if (sinir[i] && sinirKomsular[i].length >= 2) {
        const kom = sinirKomsular[i];
        let sx = 0;
        let sy = 0;
        for (let m = 0; m < kom.length; m += 1) {
          sx += dugumler[kom[m]].x;
          sy += dugumler[kom[m]].y;
        }
        const lambda = gecis % 2 === 0 ? 0.48 : 0.34;
        nxBuf[i] = dugumler[i].x * (1 - lambda) + (sx / kom.length) * lambda;
        nyBuf[i] = dugumler[i].y * (1 - lambda) + (sy / kom.length) * lambda;
      } else if (!sinir[i] && icKomsular[i].length >= 3) {
        const kom = icKomsular[i];
        let sx = 0;
        let sy = 0;
        for (let m = 0; m < kom.length; m += 1) {
          sx += dugumler[kom[m]].x;
          sy += dugumler[kom[m]].y;
        }
        nxBuf[i] = dugumler[i].x * 0.78 + (sx / kom.length) * 0.22;
        nyBuf[i] = dugumler[i].y * 0.78 + (sy / kom.length) * 0.22;
      }
    }
    for (let i = 0; i < P; i += 1) {
      dugumler[i].x = nxBuf[i];
      dugumler[i].y = nyBuf[i];
      dugumler[i].u = Math.max(0, Math.min(1, (nxBuf[i] - ofsetX) / Math.max(1e-4, en) + 0.5));
      dugumler[i].v = Math.max(0, Math.min(1, (ofsetY - nyBuf[i]) / Math.max(1e-4, boy)));
    }
  }

  // 2) İç derinlik alanı (0 = dikiş sınırı, 1 = gövde/paça ortası): 3B hacim ve döküm için
  let derinlik = new Float32Array(P);
  let derinlikYeni = new Float32Array(P);
  for (let i = 0; i < P; i += 1) derinlik[i] = sinir[i] ? 0 : 1;
  for (let gecis = 0; gecis < 6; gecis += 1) {
    for (let i = 0; i < P; i += 1) {
      if (sinir[i]) {
        derinlikYeni[i] = 0;
        continue;
      }
      const kom = icKomsular[i];
      let toplam = derinlik[i];
      for (let m = 0; m < kom.length; m += 1) toplam += derinlik[kom[m]];
      derinlikYeni[i] = toplam / (kom.length + 1);
    }
    const tmp = derinlik;
    derinlik = derinlikYeni;
    derinlikYeni = tmp;
  }

  const a = [];
  const b = [];
  const d = [];
  const k = [];
  const gorulen = new Set();
  const ekle = (i, j, sertlik) => {
    if (i === j || i < 0 || j < 0) return;
    const x = i < j ? i : j;
    const y = i < j ? j : i;
    const anahtar = x * P + y;
    if (gorulen.has(anahtar)) return;
    gorulen.add(anahtar);
    const dx = dugumler[i].x - dugumler[j].x;
    const dy = dugumler[i].y - dugumler[j].y;
    a.push(x);
    b.push(y);
    d.push(Math.hypot(dx, dy));
    k.push(sertlik);
  };

  for (let i = 0; i < hucreler.length; i += 2) {
    const c = hucreler[i];
    const r = hucreler[i + 1];
    const solUst = dugumAl(c, r);
    const sagUst = dugumAl(c + 1, r);
    const solAlt = dugumAl(c, r + 1);
    const sagAlt = dugumAl(c + 1, r + 1);
    ekle(solUst, sagUst, 1);
    ekle(solAlt, sagAlt, 1);
    ekle(solUst, solAlt, 1);
    ekle(sagUst, sagAlt, 1);
    ekle(solUst, sagAlt, 0.58);
    ekle(sagUst, solAlt, 0.58);
  }

  // Eğilme kısıtları: iki hücre ötesi komşuluk
  for (let i = 0; i < P; i += 1) {
    const c = dugumGrid[i * 2];
    const r = dugumGrid[i * 2 + 1];
    if (c + 2 <= S && (doluMu(c, r) || doluMu(c, r - 1)) && (doluMu(c + 1, r) || doluMu(c + 1, r - 1))) {
      ekle(i, dugumAl(c + 2, r), 0.16);
    }
    if (r + 2 <= R && (doluMu(c, r) || doluMu(c - 1, r)) && (doluMu(c, r + 1) || doluMu(c - 1, r + 1))) {
      ekle(i, dugumAl(c, r + 2), 0.14);
    }
  }

  let enSol = Infinity;
  let enSag = -Infinity;
  let enUst = Infinity;
  let enAlt = -Infinity;
  for (const n of dugumler) {
    if (n.x < enSol) enSol = n.x;
    if (n.x > enSag) enSag = n.x;
    if (n.y < enUst) enUst = n.y;
    if (n.y > enAlt) enAlt = n.y;
  }

  return {
    tip,
    sutun: S,
    satir: R,
    en,
    boy,
    ofsetX,
    ofsetY,
    dugumler,
    dugumGrid,
    dugumSayisi: P,
    hucreler: Int16Array.from(hucreler),
    harita,
    sinir,
    derinlik,
    sabit,
    sabitIndeksler: Array.from(sabit).map((v, i) => (v ? i : -1)).filter((i) => i >= 0),
    kisitlar: {
      a: Int32Array.from(a),
      b: Int32Array.from(b),
      d: Float32Array.from(d),
      k: Float32Array.from(k),
    },
    sinirKutu: { sol: enSol, sag: enSag, ust: enUst, alt: enAlt },
  };
}

function ustParcasi(urun, { tamlik = 'normal', en, boy, ofsetY = 0, takim = false } = {}) {
  const ad = `${urun?.ad || ''} ${urun?.kisa || ''}`.toLocaleLowerCase('tr-TR');
  const tip = desenTipi(urun);
  const ince = tip === 'body' || ad.includes('body');
  const oversize = ad.includes('oversize') || ad.includes('salaş') || ad.includes('kapüşon');
  const varsayilanEn = ince ? 1.02 : oversize ? 1.34 : 1.22;
  const varsayilanBoy = ince ? 0.9 : 0.98;
  return izgaraKur({
    sutun: 24,
    satir: 30,
    en: en ?? (takim ? 1.0 : varsayilanEn),
    boy: boy ?? (takim ? 0.58 : varsayilanBoy),
    ofsetY,
    tip: 'ust',
    maske: ustMaskesi(ad, tip),
  });
}

function pantolonParcasi(tip, { en, boy, ofsetX = 0, ofsetY = 0, takim = false } = {}) {
  const p = pantolonProfili(tip);
  return izgaraKur({
    sutun: 20,
    satir: 30,
    en: en ?? (takim ? 0.7 : p.en),
    boy: boy ?? (takim ? 0.66 : p.boy),
    ofsetX,
    ofsetY,
    tip: 'alt',
    maske: pantolonMaskesi(tip),
  });
}

/**
 * Ürün için askı kalıbını üretir.
 * Dönüş: { urunId, tip, parcalar[], sutun, satir, en, boy, noktalar, hucreler, kisitlar, sabitler }
 * `noktalar`, `hucreler`, `kisitlar`, `sabitler` ilk parçanın kısayollarıdır (test ve genel kullanım).
 */
export function desenUret(urun) {
  if (!urun || typeof urun !== 'object') throw new TypeError('desenUret: ürün gerekli');
  const tip = desenTipi(urun);
  let parcalar;

  if (tip === 'takim') {
    const ad = `${urun.ad || ''} ${urun.kisa || ''}`.toLocaleLowerCase('tr-TR');
    const altTip = ad.includes('balon') ? 'balon' : 'duz';
    const ust = ustParcasi(
      { ...urun, ad: `${urun.ad} uzun kol`, kategori: 'ust' },
      { en: 0.98, boy: 0.54, ofsetY: 0, takim: true }
    );
    const alt = pantolonParcasi(altTip, { en: 0.58, boy: 0.82, ofsetY: -0.6, takim: true });
    parcalar = [ust, alt];
  } else if (tip === 'ust' || tip === 'body') {
    parcalar = [ustParcasi(urun)];
  } else {
    parcalar = [pantolonParcasi(tip)];
  }

  let en = 0;
  let boy = 0;
  for (const p of parcalar) {
    en = Math.max(en, p.sinirKutu.sag - p.sinirKutu.sol);
    boy = Math.max(boy, p.sinirKutu.alt - p.sinirKutu.ust);
  }

  const ilk = parcalar[0];
  return {
    urunId: urun.id,
    tip,
    parcalar,
    sutun: ilk.sutun,
    satir: ilk.satir,
    en,
    boy,
    noktalar: ilk.dugumler,
    hucreler: ilk.hucreler,
    kisitlar: ilk.kisitlar,
    sabitler: ilk.sabit,
    // Takımın alt parçası askıda nereden asılır (yerel Y)
    altAskıY: parcalar.length > 1 ? parcalar[1].ofsetY : null,
  };
}

function dugumHacimZ(parca, i) {
  const n = parca.dugumler[i];
  const d = parca.derinlik ? parca.derinlik[i] : parca.sinir[i] ? 0 : 0.6;
  // Dikiş kenarında ince (0.007), gövde/paça ortasında doğal 3B döküm hacmi (0.048) + hafif dikey pililer
  const pili = Math.sin((n.u - 0.5) * 18.0) * 0.0085 * Math.pow(n.v, 0.85) * d;
  return 0.007 + 0.042 * Math.sqrt(Math.max(0, d)) + pili;
}

/**
 * Bir parçayı ön + arka panel olarak fizik motoruna hazırlar.
 * Düğüm sırası: [ön panel 0..P-1, arka panel P..2P-1].
 */
export function parcaFizikVerisi(parca) {
  const P = parca.dugumSayisi;
  const N = P * 2;
  const dinlenme = new Float32Array(N * 3);
  const sabitler = new Uint8Array(N);
  const zYari = new Float32Array(P);
  for (let i = 0; i < P; i += 1) {
    const n = parca.dugumler[i];
    const z = dugumHacimZ(parca, i);
    zYari[i] = z;
    // Ön panel +z (kameraya dönük), arka panel -z
    dinlenme[i * 3] = n.x;
    dinlenme[i * 3 + 1] = n.y;
    dinlenme[i * 3 + 2] = z;
    const j = P + i;
    dinlenme[j * 3] = n.x;
    dinlenme[j * 3 + 1] = n.y;
    dinlenme[j * 3 + 2] = -z;
    if (parca.sabit[i]) {
      sabitler[i] = 1;
      sabitler[j] = 1;
    }
  }

  const pk = parca.kisitlar;
  const M = pk.a.length;
  const ekstra = P + P; // dikiş (sınır) + hacim (iç)
  const a = new Int32Array(M * 2 + ekstra);
  const b = new Int32Array(M * 2 + ekstra);
  const d = new Float32Array(M * 2 + ekstra);
  const k = new Float32Array(M * 2 + ekstra);
  for (let panel = 0; panel < 2; panel += 1) {
    const ofset = panel * P;
    for (let m = 0; m < M; m += 1) {
      const idx = ofset + m + panel * M;
      a[idx] = pk.a[m] + ofset;
      b[idx] = pk.b[m] + ofset;
      d[idx] = pk.d[m];
      k[idx] = pk.k[m];
    }
  }
  let idx = M * 2;
  for (let i = 0; i < P; i += 1) {
    a[idx] = i;
    b[idx] = P + i;
    d[idx] = parca.sinir[i] ? 2 * KALINLIK * 0.65 : 2 * zYari[i];
    k[idx] = parca.sinir[i] ? 0.92 : 0.14;
    idx += 1;
  }

  return {
    dinlenme,
    kisitlar: { a, b, d, k },
    sabitler,
    dugumSayisi: P,
    toplamDugum: N,
  };
}

/** Fizik düğümlerinden BufferGeometry özniteliklerini üretir (ön + arka panel). */
export function parcaGeometriVerisi(parca) {
  const P = parca.dugumSayisi;
  const N = P * 2;
  const pozisyon = new Float32Array(N * 3);
  const uv = new Float32Array(N * 2);
  for (let panel = 0; panel < 2; panel += 1) {
    for (let i = 0; i < P; i += 1) {
      const n = parca.dugumler[i];
      const z = dugumHacimZ(parca, i);
      const vi = panel * P + i;
      pozisyon[vi * 3] = n.x;
      pozisyon[vi * 3 + 1] = n.y;
      pozisyon[vi * 3 + 2] = panel === 0 ? z : -z;
      uv[vi * 2] = n.u;
      uv[vi * 2 + 1] = 1 - n.v;
    }
  }

  const hucreSayisi = parca.hucreler.length / 2;
  const dugumAl = (c, r) => parca.harita[r * (parca.sutun + 1) + c];
  // Ön panel (+z) normali kameraya dönük; arka panel (-z) normali dışa (arkaya) dönük.
  const onIndeks = new Uint32Array(hucreSayisi * 6);
  const arkaIndeks = new Uint32Array(hucreSayisi * 6);
  for (let i = 0; i < hucreSayisi; i += 1) {
    const c = parca.hucreler[i * 2];
    const r = parca.hucreler[i * 2 + 1];
    const o = i * 6;
    const solUst = dugumAl(c, r);
    const sagUst = dugumAl(c + 1, r);
    const solAlt = dugumAl(c, r + 1);
    const sagAlt = dugumAl(c + 1, r + 1);
    onIndeks[o] = solUst;
    onIndeks[o + 1] = solAlt;
    onIndeks[o + 2] = sagAlt;
    onIndeks[o + 3] = solUst;
    onIndeks[o + 4] = sagAlt;
    onIndeks[o + 5] = sagUst;
    arkaIndeks[o] = P + solUst;
    arkaIndeks[o + 1] = P + sagAlt;
    arkaIndeks[o + 2] = P + solAlt;
    arkaIndeks[o + 3] = P + solUst;
    arkaIndeks[o + 4] = P + sagUst;
    arkaIndeks[o + 5] = P + sagAlt;
  }
  const indeks = new Uint32Array(hucreSayisi * 12);
  indeks.set(onIndeks, 0);
  indeks.set(arkaIndeks, hucreSayisi * 6);
  return {
    pozisyon,
    uv,
    indeks,
    onIndeks,
    arkaIndeks,
    dugumSayisi: P,
    toplamDugum: N,
  };
}
