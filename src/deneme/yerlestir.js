const GORUNURLUK_ESIGI = 0.5;
const OMUZ_Y = 1.40;
const OMUZ_ARASI = 0.30;
const KALCA_Y = 0.88;
const KALCA_ARASI = 0.18;
const BILEK_Y = 0.09;
const GOVDE_BOYU = OMUZ_Y - KALCA_Y; // 0.52 m
const BACAK_BOYU = KALCA_Y - BILEK_Y; // 0.79 m
const AZAMI_DONUS = Math.PI / 3; // ±60°

const _pSolOmuz = { x: 0, y: 0, z: 0, gorunurluk: 0 };
const _pSagOmuz = { x: 0, y: 0, z: 0, gorunurluk: 0 };
const _pSolKalca = { x: 0, y: 0, z: 0, gorunurluk: 0 };
const _pSagKalca = { x: 0, y: 0, z: 0, gorunurluk: 0 };
const _pSolBilek = { x: 0, y: 0, z: 0, gorunurluk: 0 };
const _pSagBilek = { x: 0, y: 0, z: 0, gorunurluk: 0 };
const _pKalcaMerkez = { x: 0, y: 0, z: 0 };
const _pOmuzMerkez = { x: 0, y: 0, z: 0 };
const _pBilekMerkez = { x: 0, y: 0, z: 0 };
const _pDirsek = { x: 0, y: 0, z: 0, gorunurluk: 0 };
const _pBilek = { x: 0, y: 0, z: 0, gorunurluk: 0 };

function kirp(deger, alt, ust) {
  return Math.min(ust, Math.max(alt, deger));
}

function mesafe(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function ortaNoktaYaz(a, b, hedef) {
  hedef.x = (a.x + b.x) * 0.5;
  hedef.y = (a.y + b.y) * 0.5;
  hedef.z = (a.z + b.z) * 0.5;
  return hedef;
}

function aciFarki(hedef, kaynak) {
  return Math.atan2(Math.sin(hedef - kaynak), Math.cos(hedef - kaynak));
}

function noktaAl(noktalar, indeks, en, boy, hedef) {
  if (!Array.isArray(noktalar)) return null;
  const ham = noktalar[indeks];
  if (!ham || typeof ham !== 'object') return null;
  if (!Number.isFinite(ham.x) || !Number.isFinite(ham.y)) return null;

  const gorunurluk = ham.visibility === undefined ? 1 : ham.visibility;
  if (!Number.isFinite(gorunurluk) || gorunurluk < GORUNURLUK_ESIGI) return null;

  const z = ham.z === undefined ? 0 : ham.z;
  if (!Number.isFinite(z)) return null;

  hedef.x = ham.x * en;
  hedef.y = ham.y * boy;
  hedef.z = z * en;
  hedef.gorunurluk = kirp(gorunurluk, 0, 1);
  return hedef;
}

/**
 * MediaPipe 33 noktasından 3D giysi konumu, ölçeği ve dönüşünü hesaplar.
 * @param {Array<{x:number,y:number,z?:number,visibility?:number}>} noktalar
 * @param {{tur:'ust'|'alt', en:number, boy:number}} secenek
 * @param {{x:number, y:number, olcek:number, aci:number, donus:number, guven:number}} [hedef]
 * @returns {{x:number, y:number, olcek:number, aci:number, donus:number, guven:number} | null}
 */
export function yerlestir(noktalar, secenek, hedef) {
  if (!Array.isArray(noktalar) || !secenek || typeof secenek !== 'object') {
    return null;
  }

  const { tur, en, boy } = secenek;
  if (
    (tur !== 'ust' && tur !== 'alt') ||
    !Number.isFinite(en) ||
    !Number.isFinite(boy) ||
    en <= 0 ||
    boy <= 0
  ) {
    return null;
  }

  const solOmuz = noktaAl(noktalar, 11, en, boy, _pSolOmuz);
  const sagOmuz = noktaAl(noktalar, 12, en, boy, _pSagOmuz);
  const solKalca = noktaAl(noktalar, 23, en, boy, _pSolKalca);
  const sagKalca = noktaAl(noktalar, 24, en, boy, _pSagKalca);
  const solBilek = noktaAl(noktalar, 27, en, boy, _pSolBilek);
  const sagBilek = noktaAl(noktalar, 28, en, boy, _pSagBilek);

  const omuzVar = Boolean(solOmuz && sagOmuz);
  const kalcaVar = Boolean(solKalca && sagKalca);
  if (!kalcaVar) return null;

  const kalcaMerkez = ortaNoktaYaz(solKalca, sagKalca, _pKalcaMerkez);
  const omuzMerkez = omuzVar ? ortaNoktaYaz(solOmuz, sagOmuz, _pOmuzMerkez) : null;
  const bilekMerkez = solBilek && sagBilek ? ortaNoktaYaz(solBilek, sagBilek, _pBilekMerkez) : null;

  let x = 0;
  let y = 0;
  let olcek = 0;
  let guvenToplam = 0;
  let guvenSayi = 0;

  if (tur === 'ust') {
    if (!omuzVar) return null;
    const omuzArasiPx = mesafe(solOmuz, sagOmuz);
    const govdeBoyuPx = mesafe(omuzMerkez, kalcaMerkez);
    olcek = Math.max(omuzArasiPx / OMUZ_ARASI, govdeBoyuPx / GOVDE_BOYU);
    x = omuzMerkez.x;
    y = omuzMerkez.y;
    guvenToplam = solOmuz.gorunurluk + sagOmuz.gorunurluk + solKalca.gorunurluk + sagKalca.gorunurluk;
    guvenSayi = 4;
  } else {
    const kalcaArasiPx = mesafe(solKalca, sagKalca);
    let boyOlcek = 0;

    if (bilekMerkez) {
      boyOlcek = mesafe(kalcaMerkez, bilekMerkez) / BACAK_BOYU;
      guvenToplam = solKalca.gorunurluk + sagKalca.gorunurluk + solBilek.gorunurluk + sagBilek.gorunurluk;
      guvenSayi = 4;
    } else if (solBilek || sagBilek) {
      const tekBilek = solBilek || sagBilek;
      const tekKalca = solBilek ? solKalca : sagKalca;
      boyOlcek = mesafe(tekKalca, tekBilek) / BACAK_BOYU;
      guvenToplam = solKalca.gorunurluk + sagKalca.gorunurluk + tekBilek.gorunurluk;
      guvenSayi = 3;
    } else if (omuzVar) {
      boyOlcek = mesafe(omuzMerkez, kalcaMerkez) / GOVDE_BOYU;
      guvenToplam = solOmuz.gorunurluk + sagOmuz.gorunurluk + solKalca.gorunurluk + sagKalca.gorunurluk;
      guvenSayi = 4;
    } else {
      return null;
    }

    olcek = Math.max(kalcaArasiPx / KALCA_ARASI, boyOlcek);
    x = kalcaMerkez.x;
    y = kalcaMerkez.y;
  }

  if (!Number.isFinite(olcek) || olcek <= 1e-3) {
    return null;
  }

  // Eğim (aci): kamera karşısında yatay çizgi 0 radyan; yan dönüşte omurga eğimine yumuşak geçiş.
  const cizgiSol = tur === 'ust' ? solOmuz : solKalca;
  const cizgiSag = tur === 'ust' ? sagOmuz : sagKalca;
  const refGenislik = olcek * (tur === 'ust' ? OMUZ_ARASI : KALCA_ARASI);
  const dx = cizgiSol.x - cizgiSag.x;
  const dy = cizgiSol.y - cizgiSag.y;
  const cizgiAcisi = Math.atan2(dy, dx);

  let omurgaAcisi = 0;
  if (omuzMerkez && mesafe(omuzMerkez, kalcaMerkez) > 1e-3) {
    omurgaAcisi = Math.atan2(omuzMerkez.x - kalcaMerkez.x, kalcaMerkez.y - omuzMerkez.y);
  } else if (bilekMerkez && mesafe(kalcaMerkez, bilekMerkez) > 1e-3) {
    omurgaAcisi = Math.atan2(kalcaMerkez.x - bilekMerkez.x, bilekMerkez.y - kalcaMerkez.y);
  }

  const gorunenOran = refGenislik > 0 ? dx / refGenislik : 0;
  const agirlik = kirp((gorunenOran - 0.15) / 0.20, 0, 1);
  const aci = omurgaAcisi + aciFarki(cizgiAcisi, omurgaAcisi) * agirlik;

  // Y ekseni dönüşü (donus): omuz (yoksa kalça) z farkından, ±60° kırpılı.
  let donus = 0;
  if (omuzVar) {
    const dz = solOmuz.z - sagOmuz.z;
    const yatay = Math.max(mesafe(solOmuz, sagOmuz), olcek * OMUZ_ARASI * 0.05);
    donus = kirp(Math.atan2(dz, yatay), -AZAMI_DONUS, AZAMI_DONUS);
  } else {
    const dz = solKalca.z - sagKalca.z;
    const yatay = Math.max(mesafe(solKalca, sagKalca), olcek * KALCA_ARASI * 0.05);
    donus = kirp(Math.atan2(dz, yatay), -AZAMI_DONUS, AZAMI_DONUS);
  }

  const guven = kirp(guvenToplam / guvenSayi, 0, 1);

  if (
    !Number.isFinite(x) ||
    !Number.isFinite(y) ||
    !Number.isFinite(olcek) ||
    !Number.isFinite(aci) ||
    !Number.isFinite(donus) ||
    !Number.isFinite(guven)
  ) {
    return null;
  }

  if (hedef) {
    hedef.x = x;
    hedef.y = y;
    hedef.olcek = olcek;
    hedef.aci = aci;
    hedef.donus = donus;
    hedef.guven = guven;
    return hedef;
  }

  return { x, y, olcek, aci, donus, guven };
}

function gecerliYerlesim(y) {
  return Boolean(
    y &&
      typeof y === 'object' &&
      Number.isFinite(y.x) &&
      Number.isFinite(y.y) &&
      Number.isFinite(y.olcek) &&
      y.olcek > 0 &&
      Number.isFinite(y.aci) &&
      Number.isFinite(y.donus) &&
      Number.isFinite(y.guven)
  );
}

function yerlesimKopyala(kaynak, hedef) {
  if (hedef) {
    hedef.x = kaynak.x;
    hedef.y = kaynak.y;
    hedef.olcek = kaynak.olcek;
    hedef.aci = kaynak.aci;
    hedef.donus = kaynak.donus;
    hedef.guven = kaynak.guven;
    return hedef;
  }
  return {
    x: kaynak.x,
    y: kaynak.y,
    olcek: kaynak.olcek,
    aci: kaynak.aci,
    donus: kaynak.donus,
    guven: kaynak.guven,
  };
}

/**
 * Zaman tabanlı üstel yumuşatma; büyük sıçramalarda hızı artırır.
 * @param {{x:number,y:number,olcek:number,aci:number,donus:number,guven:number}|null} onceki
 * @param {{x:number,y:number,olcek:number,aci:number,donus:number,guven:number}|null} yeni
 * @param {number} dt Saniye cinsinden geçen süre
 * @param {{x:number,y:number,olcek:number,aci:number,donus:number,guven:number}} [hedef]
 */
export function yumusat(onceki, yeni, dt, hedef) {
  const yeniTam = gecerliYerlesim(yeni);
  const oncekiTam = gecerliYerlesim(onceki);

  if (!yeniTam) return oncekiTam ? yerlesimKopyala(onceki, hedef) : null;
  if (!oncekiTam || !Number.isFinite(dt)) return yerlesimKopyala(yeni, hedef);
  if (dt <= 0) return yerlesimKopyala(onceki, hedef);

  const sure = Math.min(dt, 1);
  const olcekRef = Math.max(1, yeni.olcek);
  const konumFark = Math.hypot(yeni.x - onceki.x, yeni.y - onceki.y) / olcekRef;
  const olcekFark = Math.abs(yeni.olcek - onceki.olcek) / olcekRef;
  const donusFark = Math.abs(aciFarki(yeni.aci, onceki.aci)) + Math.abs(yeni.donus - onceki.donus);

  const sicrama = Math.max(konumFark / 0.12, olcekFark / 0.15, donusFark / 0.35);
  const hiz = 14 + Math.min(60, sicrama * sicrama * 18);
  const alfa = kirp(1 - Math.exp(-hiz * sure), 0, 1);

  const x = onceki.x + (yeni.x - onceki.x) * alfa;
  const y = onceki.y + (yeni.y - onceki.y) * alfa;
  const olcek = onceki.olcek + (yeni.olcek - onceki.olcek) * alfa;
  const aci = onceki.aci + aciFarki(yeni.aci, onceki.aci) * alfa;
  const donus = kirp(onceki.donus + (yeni.donus - onceki.donus) * alfa, -AZAMI_DONUS, AZAMI_DONUS);
  const guven = kirp(onceki.guven + (yeni.guven - onceki.guven) * alfa, 0, 1);

  if (hedef) {
    hedef.x = x;
    hedef.y = y;
    hedef.olcek = olcek;
    hedef.aci = aci;
    hedef.donus = donus;
    hedef.guven = guven;
    return hedef;
  }

  return { x, y, olcek, aci, donus, guven };
}

// Giysi modelinin dinlenme duruşundaki kol açıları (omuz -> dirsek -> bilek, +x yönü)
const UST_KOL_ACISI = Math.atan2(1.145 - 1.392, 0.292 - 0.15);
const ON_KOL_ACISI = Math.atan2(0.905 - 1.145, 0.392 - 0.292);

function kolDonusHesapla(a, b, yon, dinlenme, cos, sin) {
  if (!a || !b || mesafe(a, b) < 1e-3) return null;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const yerelX = dx * cos + dy * sin;
  const yerelY = -(-dx * sin + dy * cos);
  return aciFarki(Math.atan2(yerelY, yerelX * yon), dinlenme);
}

/**
 * Kolların, giysinin dinlenme duruşuna göre dönüşünü bulur (radyan).
 * Her kol dışa doğru +x sayılır; ustKol omuzdan, onKol dirsekten dönüştür.
 * Görünmeyen eklem için dönüş, bilinen en yakın parçayı izler ya da 0 kalır.
 * @param {Array} noktalar
 * @param {{en:number, boy:number, aci?:number}} secenek
 * @param {{arti:{ustKol:number,onKol:number}, eksi:{ustKol:number,onKol:number}}} [hedef]
 * @returns {{arti:{ustKol:number,onKol:number}, eksi:{ustKol:number,onKol:number}}}
 */
export function kolAcilari(noktalar, { en, boy, aci = 0 }, hedef) {
  const sonuc = hedef || { arti: { ustKol: 0, onKol: 0 }, eksi: { ustKol: 0, onKol: 0 } };
  sonuc.arti.ustKol = 0;
  sonuc.arti.onKol = 0;
  sonuc.eksi.ustKol = 0;
  sonuc.eksi.onKol = 0;

  const sol = noktaAl(noktalar, 11, en, boy, _pSolOmuz);
  const sag = noktaAl(noktalar, 12, en, boy, _pSagOmuz);
  if (!sol || !sag) return sonuc;

  const cos = Math.cos(aci);
  const sin = Math.sin(aci);
  const solSagda = (sol.x - sag.x) * cos + (sol.y - sag.y) * sin >= 0;

  const solYon = solSagda ? 1 : -1;
  const solDirsek = noktaAl(noktalar, 13, en, boy, _pDirsek);
  const solBilek = noktaAl(noktalar, 15, en, boy, _pBilek);
  const solUst = kolDonusHesapla(sol, solDirsek, solYon, UST_KOL_ACISI, cos, sin) ?? 0;
  const solOn = kolDonusHesapla(solDirsek, solBilek, solYon, ON_KOL_ACISI, cos, sin) ?? solUst;
  const solDal = solYon > 0 ? sonuc.arti : sonuc.eksi;
  solDal.ustKol = solUst;
  solDal.onKol = solOn;

  const sagYon = solSagda ? -1 : 1;
  const sagDirsek = noktaAl(noktalar, 14, en, boy, _pDirsek);
  const sagBilek = noktaAl(noktalar, 16, en, boy, _pBilek);
  const sagUst = kolDonusHesapla(sag, sagDirsek, sagYon, UST_KOL_ACISI, cos, sin) ?? 0;
  const sagOn = kolDonusHesapla(sagDirsek, sagBilek, sagYon, ON_KOL_ACISI, cos, sin) ?? sagUst;
  const sagDal = sagYon > 0 ? sonuc.arti : sonuc.eksi;
  sagDal.ustKol = sagUst;
  sagDal.onKol = sagOn;

  return sonuc;
}

/** Açıyı en kısa yönden, zamana bağlı yumuşatır. */
export function aciYumusat(onceki, yeni, dt) {
  return onceki + aciFarki(yeni, onceki) * kirp(1 - Math.exp(-16 * dt), 0, 1);
}
