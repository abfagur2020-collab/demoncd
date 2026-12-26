import {
  Box3,
  Color,
  CylinderGeometry,
  Euler,
  Group,
  InstancedMesh,
  MathUtils,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RENKLER, URUNLER } from '../urunler.js';
import { kumasCizgi, kumasMalzemesi } from './kumas.js';

const RAY_Y = 1.62;
const RAY_UZUNLUK = 2.6;
const ASKI_OMUZ_Y = 1.47;
const AZAMI_SERI = 8;
const SERI_BASI_ASKI = 4;
const AZAMI_TOPLAM_ASKI = AZAMI_SERI * 2 * SERI_BASI_ASKI; // 64
const AZAMI_TUR_ASKI = AZAMI_SERI * SERI_BASI_ASKI; // 32

const _matris = new Matrix4();
const _sonMatris = new Matrix4();
const _konum = new Vector3();
const _olcek = new Vector3(1, 1, 1);
const _euler = new Euler();
const _yonelim = new Quaternion();
const _kutu = new Box3();
const _beyaz = new Color(0xffffff);
const _geciciRenk = new Color();
const _kordonRenk = new Color();

function sabitSapma(indeks) {
  const s = Math.sin(indeks * 91.7 + 17.3) * 43758.5453;
  const kesir = s - Math.floor(s);
  return (kesir * 2 - 1) * MathUtils.degToRad(6);
}

function kancaGeometrisiYap() {
  const yay = new TorusGeometry(0.022, 0.0028, 8, 18, Math.PI * 1.35);
  yay.rotateZ(-Math.PI * 0.18);
  yay.translate(0, RAY_Y, 0);

  const boyun = new CylinderGeometry(0.0028, 0.0028, 0.095, 8);
  boyun.translate(0, 1.552, 0);

  return mergeGeometries([yay, boyun], false);
}

function omuzGeometrisiYap() {
  const solKol = new CylinderGeometry(0.0055, 0.0065, 0.185, 10);
  solKol.rotateZ(Math.PI * 0.5 - 0.19);
  solKol.translate(-0.088, 1.488, 0);

  const sagKol = new CylinderGeometry(0.0055, 0.0065, 0.185, 10);
  sagKol.rotateZ(-Math.PI * 0.5 + 0.19);
  sagKol.translate(0.088, 1.488, 0);

  const altCubuk = new CylinderGeometry(0.0038, 0.0038, 0.33, 8);
  altCubuk.rotateZ(Math.PI * 0.5);
  altCubuk.translate(0, ASKI_OMUZ_Y - 0.004, 0);

  const solUc = new SphereGeometry(0.0068, 8, 8);
  solUc.translate(-0.175, ASKI_OMUZ_Y, 0);

  const sagUc = new SphereGeometry(0.0068, 8, 8);
  sagUc.translate(0.175, ASKI_OMUZ_Y, 0);

  return mergeGeometries([solKol, sagKol, altCubuk, solUc, sagUc], false);
}

function urunBilgisiBul(id) {
  if (Array.isArray(URUNLER)) {
    for (let i = 0; i < URUNLER.length; i += 1) {
      if (URUNLER[i].id === id) return URUNLER[i];
    }
  }
  return null;
}

function renkHexBul(renkId) {
  if (RENKLER && RENKLER[renkId] && RENKLER[renkId].hex) return RENKLER[renkId].hex;
  if (typeof renkId === 'string' && renkId.startsWith('#')) return renkId;
  return '#6E1430';
}

function seriRenkHex(urunId, seciliRenk, seriIndeksi) {
  const urun = urunBilgisiBul(urunId);
  const liste = urun && Array.isArray(urun.renkler) && urun.renkler.length > 0 ? urun.renkler : [seciliRenk || 'bordo'];
  if (seriIndeksi === 0 && seciliRenk) {
    return renkHexBul(seciliRenk);
  }
  const bas = Math.max(0, liste.indexOf(seciliRenk));
  const renkId = liste[(bas + seriIndeksi) % liste.length];
  return renkHexBul(renkId);
}

export class RafSahnesi extends Group {
  constructor({ azHareket = false } = {}) {
    super();
    this.azHareket = Boolean(azHareket);

    this.rayMat = new MeshStandardMaterial({
      color: new Color('#151314'),
      roughness: 0.34,
      metalness: 0.86,
    });

    this.kromMat = new MeshStandardMaterial({
      color: new Color('#c4c8cf'),
      roughness: 0.24,
      metalness: 0.92,
    });

    this.askiGovdeMat = new MeshStandardMaterial({
      color: new Color('#1c1a1b'),
      roughness: 0.58,
      metalness: 0.18,
    });

    this.fermuarMat = new MeshStandardMaterial({
      color: new Color('#d6dae0'),
      roughness: 0.24,
      metalness: 0.92,
    });

    this.kumasMat = kumasMalzemesi('#ffffff', { azHareket: this.azHareket });
    this.kumasMat.userData.sahneYonetir = true;

    this.cizgiliMat = kumasMalzemesi('#ffffff', { azHareket: this.azHareket });
    this.cizgiliMat.userData.sahneYonetir = true;
    kumasCizgi(this.cizgiliMat, '#F1EFEB');

    this._rayInsaEt();

    this.kancaAg = new InstancedMesh(kancaGeometrisiYap(), this.kromMat, AZAMI_TOPLAM_ASKI);
    this.kancaAg.frustumCulled = false;
    this.kancaAg.count = 0;

    this.omuzAg = new InstancedMesh(omuzGeometrisiYap(), this.askiGovdeMat, AZAMI_TOPLAM_ASKI);
    this.omuzAg.frustumCulled = false;
    this.omuzAg.count = 0;

    this.add(this.kancaAg, this.omuzAg);

    this.urunAglari = new Map();
    this.ust = { id: 'bluz', renk: 'bordo' };
    this.alt = { id: 'palazzo', renk: 'siyah' };
    this.seri = 3;

    this.hedefSayi = 0;
    this.slotlar = new Array(AZAMI_TOPLAM_ASKI);
    for (let i = 0; i < AZAMI_TOPLAM_ASKI; i += 1) {
      this.slotlar[i] = {
        hedefX: 0,
        simdikiX: -1.4,
        sapma: sabitSapma(i),
        tur: 'ust',
        yerelIndeks: 0,
      };
    }

    this.girisAktif = false;
    this.hazir = false;
  }

  _rayInsaEt() {
    const yariBoy = RAY_UZUNLUK * 0.5;
    const boruCap = 0.015;

    const ustBoru = new Mesh(new CylinderGeometry(boruCap, boruCap, RAY_UZUNLUK, 20), this.rayMat);
    ustBoru.rotation.z = Math.PI * 0.5;
    ustBoru.position.set(0, RAY_Y, 0);

    const solDikme = new Mesh(new CylinderGeometry(boruCap, boruCap, RAY_Y, 18), this.rayMat);
    solDikme.position.set(-yariBoy, RAY_Y * 0.5, 0);

    const sagDikme = new Mesh(new CylinderGeometry(boruCap, boruCap, RAY_Y, 18), this.rayMat);
    sagDikme.position.set(yariBoy, RAY_Y * 0.5, 0);

    const solKose = new Mesh(new SphereGeometry(boruCap * 1.12, 14, 14), this.rayMat);
    solKose.position.set(-yariBoy, RAY_Y, 0);

    const sagKose = new Mesh(new SphereGeometry(boruCap * 1.12, 14, 14), this.rayMat);
    sagKose.position.set(yariBoy, RAY_Y, 0);

    const ayakGeo = new CylinderGeometry(0.013, 0.013, 0.5, 16);
    ayakGeo.rotateX(Math.PI * 0.5);

    const solAyak = new Mesh(ayakGeo, this.rayMat);
    solAyak.position.set(-yariBoy, 0.013, 0);

    const sagAyak = new Mesh(ayakGeo, this.rayMat);
    sagAyak.position.set(yariBoy, 0.013, 0);

    this.add(ustBoru, solDikme, sagDikme, solKose, sagKose, solAyak, sagAyak);
  }

  kur(modeller) {
    for (let i = 0; i < URUNLER.length; i += 1) {
      const urun = URUNLER[i];
      if (this.urunAglari.has(urun.id)) continue;
      const askiKok =
        modeller &&
        (modeller.get
          ? modeller.get(urun.id) || modeller.get(urun.model)
          : modeller[urun.id] || modeller[urun.model]);
      if (!askiKok) continue;

      askiKok.updateMatrixWorld(true);
      _kutu.setFromObject(askiKok);
      const tepeY = Number.isFinite(_kutu.max.y) ? _kutu.max.y : urun.tur === 'alt' ? 1.06 : ASKI_OMUZ_Y;
      const yukseltmeY = urun.tur === 'alt' ? ASKI_OMUZ_Y - tepeY : 0;

      const parcalar = [];
      const kumasSecimi = urun.desen === 'cizgili' ? this.cizgiliMat : this.kumasMat;
      askiKok.traverse((nesne) => {
        if (!nesne.isMesh || !nesne.geometry) return;
        const ad = (nesne.name || '').toLowerCase();
        const fermuarMi = ad === 'fermuar';
        const kordonMu = ad.startsWith('kordon');

        const malzeme = fermuarMi ? this.fermuarMat : kumasSecimi;
        const ag = new InstancedMesh(nesne.geometry, malzeme, AZAMI_TUR_ASKI);
        ag.frustumCulled = false;
        ag.visible = false;
        ag.count = 0;

        if (!fermuarMi) {
          ag.setColorAt(0, _beyaz);
          if (ag.instanceColor) ag.instanceColor.needsUpdate = true;
        }

        const yerelMatris = nesne.matrixWorld.clone();
        this.add(ag);
        parcalar.push({
          ag,
          yerelMatris,
          fermuarMi,
          kordonMu,
        });
      });

      this.urunAglari.set(urun.id, {
        tur: urun.tur,
        yukseltmeY,
        parcalar,
      });
    }

    this.hazir = true;
    this._yerlesimHesapla(true);
  }

  girisBaslat() {
    if (this.azHareket) {
      for (let i = 0; i < this.hedefSayi; i += 1) {
        this.slotlar[i].simdikiX = this.slotlar[i].hedefX;
      }
      this.girisAktif = false;
      this._matrisleriUygula();
      return;
    }
    for (let i = 0; i < this.hedefSayi; i += 1) {
      this.slotlar[i].simdikiX = this.slotlar[i].hedefX - 0.85 - i * 0.016;
    }
    this.girisAktif = true;
    this._matrisleriUygula();
  }

  setKombin(ust, alt) {
    let degisti = false;
    if (ust && ust.id) {
      if (this.ust.id !== ust.id || this.ust.renk !== ust.renk) degisti = true;
      this.ust = { id: ust.id, renk: ust.renk || this.ust.renk };
    }
    if (alt && alt.id) {
      if (this.alt.id !== alt.id || this.alt.renk !== alt.renk) degisti = true;
      this.alt = { id: alt.id, renk: alt.renk || this.alt.renk };
    }
    if (degisti && this.hazir) {
      this._yerlesimHesapla(false);
    }
  }

  setSeri(n) {
    const kirpilmis = MathUtils.clamp(Math.round(Number(n) || 1), 1, AZAMI_SERI);
    if (kirpilmis === this.seri && this.hazir && this.hedefSayi > 0) return;
    this.seri = kirpilmis;
    if (this.hazir) {
      this._yerlesimHesapla(false);
    }
  }

  _yerlesimHesapla(aninda) {
    const n = this.seri;
    const grupSayisi = n * 2;
    const toplamAski = grupSayisi * SERI_BASI_ASKI;
    const kullanilabilirBoy = RAY_UZUNLUK - 0.24;

    let askiAralik = 0.068;
    let grupEkBosluk = 0.038;
    let genislik = (toplamAski - 1) * askiAralik + (grupSayisi - 1) * grupEkBosluk;

    if (genislik > kullanilabilirBoy) {
      const oran = kullanilabilirBoy / genislik;
      askiAralik = Math.max(0.035, askiAralik * oran);
      const kalan = Math.max(0, kullanilabilirBoy - (toplamAski - 1) * askiAralik);
      grupEkBosluk = grupSayisi > 1 ? kalan / (grupSayisi - 1) : 0;
      genislik = (toplamAski - 1) * askiAralik + (grupSayisi - 1) * grupEkBosluk;
    }

    let imlecX = -genislik * 0.5;
    let ustSayac = 0;
    let altSayac = 0;
    let genelSayac = 0;

    const ustKayit = this.urunAglari.get(this.ust.id);
    const altKayit = this.urunAglari.get(this.alt.id);

    for (const [id, kayit] of this.urunAglari.entries()) {
      const aktifMi = id === this.ust.id || id === this.alt.id;
      for (let p = 0; p < kayit.parcalar.length; p += 1) {
        kayit.parcalar[p].ag.visible = aktifMi;
        if (!aktifMi) kayit.parcalar[p].ag.count = 0;
      }
    }

    for (let s = 0; s < n; s += 1) {
      for (let turNo = 0; turNo < 2; turNo += 1) {
        const ustMu = turNo === 0;
        const secim = ustMu ? this.ust : this.alt;
        const kayit = ustMu ? ustKayit : altKayit;
        const hex = seriRenkHex(secim.id, secim.renk, s);
        _geciciRenk.set(hex);
        _kordonRenk.copy(_geciciRenk).lerp(_beyaz, 0.32);

        for (let k = 0; k < SERI_BASI_ASKI; k += 1) {
          const slot = this.slotlar[genelSayac];
          const yerelIndeks = ustMu ? ustSayac : altSayac;
          const yeniSlot = genelSayac >= this.hedefSayi;

          slot.hedefX = imlecX;
          slot.tur = ustMu ? 'ust' : 'alt';
          slot.yerelIndeks = yerelIndeks;

          if (aninda || this.azHareket) {
            slot.simdikiX = imlecX;
          } else if (yeniSlot) {
            slot.simdikiX = imlecX - 0.55 - (genelSayac - this.hedefSayi) * 0.02;
            this.girisAktif = true;
          } else if (Math.abs(slot.simdikiX - imlecX) > 1e-4) {
            this.girisAktif = true;
          }

          if (kayit) {
            for (let p = 0; p < kayit.parcalar.length; p += 1) {
              const parca = kayit.parcalar[p];
              if (!parca.fermuarMi) {
                parca.ag.setColorAt(yerelIndeks, parca.kordonMu ? _kordonRenk : _geciciRenk);
              }
            }
          }

          if (ustMu) ustSayac += 1;
          else altSayac += 1;
          genelSayac += 1;

          if (k < SERI_BASI_ASKI - 1) {
            imlecX += askiAralik;
          }
        }

        if (s < n - 1 || turNo === 0) {
          imlecX += askiAralik + grupEkBosluk;
        }
      }
    }

    this.hedefSayi = toplamAski;
    this.kancaAg.count = toplamAski;
    this.omuzAg.count = toplamAski;

    if (ustKayit) {
      for (let p = 0; p < ustKayit.parcalar.length; p += 1) {
        const ag = ustKayit.parcalar[p].ag;
        ag.count = ustSayac;
        if (ag.instanceColor) ag.instanceColor.needsUpdate = true;
      }
    }
    if (altKayit) {
      for (let p = 0; p < altKayit.parcalar.length; p += 1) {
        const ag = altKayit.parcalar[p].ag;
        ag.count = altSayac;
        if (ag.instanceColor) ag.instanceColor.needsUpdate = true;
      }
    }

    this._matrisleriUygula();
  }

  _matrisleriUygula() {
    const ustKayit = this.urunAglari.get(this.ust.id);
    const altKayit = this.urunAglari.get(this.alt.id);

    for (let i = 0; i < this.hedefSayi; i += 1) {
      const slot = this.slotlar[i];
      const yavasKayma = slot.hedefX - slot.simdikiX;
      const sallanma = MathUtils.clamp(yavasKayma * 0.22, -0.14, 0.14);

      _konum.set(slot.simdikiX, 0, 0);
      _euler.set(0, Math.PI * 0.5 + slot.sapma, sallanma);
      _yonelim.setFromEuler(_euler);
      _matris.compose(_konum, _yonelim, _olcek);

      this.kancaAg.setMatrixAt(i, _matris);
      this.omuzAg.setMatrixAt(i, _matris);

      const kayit = slot.tur === 'ust' ? ustKayit : altKayit;
      if (kayit) {
        _konum.set(slot.simdikiX, kayit.yukseltmeY, 0);
        _matris.compose(_konum, _yonelim, _olcek);
        for (let p = 0; p < kayit.parcalar.length; p += 1) {
          const parca = kayit.parcalar[p];
          _sonMatris.multiplyMatrices(_matris, parca.yerelMatris);
          parca.ag.setMatrixAt(slot.yerelIndeks, _sonMatris);
        }
      }
    }

    this.kancaAg.instanceMatrix.needsUpdate = true;
    this.omuzAg.instanceMatrix.needsUpdate = true;

    if (ustKayit) {
      for (let p = 0; p < ustKayit.parcalar.length; p += 1) {
        ustKayit.parcalar[p].ag.instanceMatrix.needsUpdate = true;
      }
    }
    if (altKayit) {
      for (let p = 0; p < altKayit.parcalar.length; p += 1) {
        altKayit.parcalar[p].ag.instanceMatrix.needsUpdate = true;
      }
    }
  }

  guncelle(dt, zaman) {
    const ruzgar = this.azHareket ? 0 : 0.65;
    this.kumasMat.userData.zaman.value = zaman;
    this.kumasMat.userData.ruzgar.value = ruzgar;
    this.cizgiliMat.userData.zaman.value = zaman;
    this.cizgiliMat.userData.ruzgar.value = ruzgar;

    if (!this.girisAktif) return false;

    let hareket = false;
    for (let i = 0; i < this.hedefSayi; i += 1) {
      const slot = this.slotlar[i];
      const fark = Math.abs(slot.hedefX - slot.simdikiX);
      if (fark > 4e-4) {
        if (this.azHareket) {
          slot.simdikiX = slot.hedefX;
        } else {
          slot.simdikiX = MathUtils.damp(slot.simdikiX, slot.hedefX, 7.5, dt);
          hareket = true;
        }
      } else {
        slot.simdikiX = slot.hedefX;
      }
    }

    this._matrisleriUygula();
    this.girisAktif = hareket;
    return hareket;
  }

  dispose() {
    const disGeometriler = new Set();
    for (const kayit of this.urunAglari.values()) {
      for (let p = 0; p < kayit.parcalar.length; p += 1) {
        const ag = kayit.parcalar[p].ag;
        if (ag.geometry) disGeometriler.add(ag.geometry);
        ag.dispose();
      }
    }
    this.urunAglari.clear();

    const temizlenenGeo = new Set();
    this.traverse((nesne) => {
      if (!nesne.isMesh || !nesne.geometry) return;
      if (disGeometriler.has(nesne.geometry) || temizlenenGeo.has(nesne.geometry)) return;
      temizlenenGeo.add(nesne.geometry);
      nesne.geometry.dispose();
    });

    this.kancaAg.dispose();
    this.omuzAg.dispose();
    this.rayMat.dispose();
    this.kromMat.dispose();
    this.askiGovdeMat.dispose();
    this.fermuarMat.dispose();
    this.kumasMat.dispose();
    this.cizgiliMat.dispose();
  }
}
