// Konum tabanlı (PBD) Verlet kumaş çözücüsü. three bağımlılığı yoktur; Node testlerinde doğrudan çalışır.

/**
 * Aynı kare içinde art arda gelen seçimlerden yalnız sonuncusunu tutar.
 * Böylece hızlı tıklama/sürüklemede geçişler üst üste binmez, kuyruk birikmez.
 */
export class TekSecimKuyrugu {
  constructor() {
    this._bekleyen = null;
    this._var = false;
    this._sayac = 0;
    this._uygulanan = null;
    this._uygulananSayac = 0;
  }

  teklif(deger) {
    this._bekleyen = deger;
    this._var = true;
    this._sayac += 1;
    return this._sayac;
  }

  bosMu() {
    return !this._var;
  }

  cek() {
    if (!this._var) return null;
    const deger = this._bekleyen;
    this._bekleyen = null;
    this._var = false;
    this._uygulanan = deger;
    this._uygulananSayac = this._sayac;
    return deger;
  }

  sonUygulanan() {
    return this._uygulanan;
  }

  sayac() {
    return this._sayac;
  }
}

const _sifir = [0, 0, 0];

/**
 * @param {object} veri
 * @param {Float32Array} veri.dinlenme 3*N dinlenme konumu (x,y,z)
 * @param {{a:Int32Array,b:Int32Array,d:Float32Array,k:Float32Array}} veri.kisitlar
 * @param {Uint8Array} veri.sabitler 1 = askıya sabit
 */
export class KumasFizik {
  constructor(veri) {
    const { dinlenme, kisitlar, sabitler } = veri;
    this.N = Math.floor(dinlenme.length / 3);
    this.dinlenme = new Float32Array(dinlenme);
    this.konum = new Float32Array(dinlenme.length);
    this.onceki = new Float32Array(dinlenme.length);
    this.sabit = new Uint8Array(sabitler);

    this.A = kisitlar.a;
    this.B = kisitlar.b;
    this.D = kisitlar.d;
    this.K = kisitlar.k;
    this.M = this.A.length;

    this.yercekimi = 9.81;
    this.sonum = 2.6;
    this.altAdim = 1 / 120;
    this.azamiAltAdim = 3;
    this.iterasyon = 2;
    this.ruzgarGucu = 1;
    this.ruzgarX = 0.52;
    this.ruzgarY = 0.02;
    this.ruzgarZ = 0.12;
    this.faz = 0;
    this.azHareket = false;

    this.itki = [0, 0, 0];
    this._birikim = 0;
    this._sonDt = 0;
    this._sonZaman = 0;
    this.adimSayaci = 0;
    this.bozulmaSayaci = 0;
    this.sifirlamaSayaci = 0;
    this._kareSayac = 0;
    this._bos = false;

    this._denetleVeri();
    this.sifirla(false);
  }

  _denetleVeri() {
    const { N, dinlenme, sabit } = this;
    let bos = true;
    for (let i = 0; i < N; i += 1) {
      const x = dinlenme[i * 3];
      const y = dinlenme[i * 3 + 1];
      const z = dinlenme[i * 3 + 2];
      if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) {
        dinlenme[i * 3] = 0;
        dinlenme[i * 3 + 1] = 0;
        dinlenme[i * 3 + 2] = 0;
      }
      if (!sabit[i]) bos = false;
    }
    this._bos = bos;
  }

  sifirla(kira = true) {
    const { N, dinlenme, konum, onceki, sabit } = this;
    for (let i = 0; i < N; i += 1) {
      const j = i * 3;
      const x = dinlenme[j];
      const y = dinlenme[j + 1];
      const z = dinlenme[j + 2];
      // Simetriyi kıran minik, belirlenimli kırışıklık; askıya sabit düğümlerde yok.
      const kirisik = kira && !sabit[i] ? Math.sin(i * 1.37 + 0.6) * 0.0016 : 0;
      konum[j] = x;
      konum[j + 1] = y;
      konum[j + 2] = z + kirisik;
      onceki[j] = konum[j];
      onceki[j + 1] = konum[j + 1];
      onceki[j + 2] = konum[j + 2];
    }
    this.itki[0] = 0;
    this.itki[1] = 0;
    this.itki[2] = 0;
    this._birikim = 0;
    this.sifirlamaSayaci += 1;
  }

  itkiUygula(ix, iy = 0, iz = 0) {
    if (!Number.isFinite(ix) || !Number.isFinite(iy) || !Number.isFinite(iz)) return;
    this.itki[0] += ix;
    this.itki[1] += iy;
    this.itki[2] += iz;
  }

  /**
   * İmleç/hava itkisi: yerel koordinat (px, py) çevresindeki serbest düğümlere
   * gauss azalmalı yumuşak darbe uygular (kollar, etek ucu ve gövde organik dalgalanır).
   */
  yerelItkiUygula(px, py, ix, iz, yaricap = 0.34) {
    if (this._bos || this.azHareket) return;
    if (!Number.isFinite(px) || !Number.isFinite(py) || !Number.isFinite(ix) || !Number.isFinite(iz)) return;
    const r = Math.max(0.05, yaricap);
    const inv2r2 = 1 / (2 * r * r);
    const { N, konum: x, onceki: o, sabit } = this;
    const olcek = 0.0085;
    for (let i = 0; i < N; i += 1) {
      if (sabit[i]) continue;
      const j = i * 3;
      const dx = x[j] - px;
      const dy = x[j + 1] - py;
      const d2 = dx * dx + dy * dy;
      if (d2 > r * r * 4) continue;
      const w = Math.exp(-d2 * inv2r2) * olcek;
      o[j] -= ix * w;
      o[j + 2] -= iz * w;
    }
  }

  /** Hızı, darbeyi ve biriken zamanı sıfırlar; konum korunur. */
  dinlendir() {
    this.onceki.set(this.konum);
    this.itki[0] = 0;
    this.itki[1] = 0;
    this.itki[2] = 0;
    this._birikim = 0;
  }

  adim(dt, zaman = 0) {
    if (this._bos) return;
    const gecerliDt = Number.isFinite(dt) ? Math.max(0, Math.min(0.033, dt)) : 0;
    if (gecerliDt <= 0) return;
    this._sonDt = gecerliDt;
    this._sonZaman = zaman;
    this._birikim += gecerliDt;

    let sayi = 0;
    let t = zaman;
    while (this._birikim >= this.altAdim && sayi < this.azamiAltAdim) {
      this._altAdim(this.altAdim, t);
      this._birikim -= this.altAdim;
      t += this.altAdim;
      sayi += 1;
      this.adimSayaci += 1;
    }
    // Ağır karede biriken zamanı at; yavaş çekim yerine kararlı kare süresi korunur.
    if (this._birikim > this.altAdim) this._birikim %= this.altAdim;

    this._kareSayac += 1;
    if ((this._kareSayac & 31) === 0) this._denetle();
  }

  _altAdim(dt, zaman) {
    const { N, konum: x, onceki: o, sabit, dinlenme: r } = this;
    const dt2 = dt * dt;
    const damp = Math.exp(-this.sonum * dt);
    const guc = this.azHareket ? 0 : this.ruzgarGucu;
    const ix = this.itki[0];
    const iy = this.itki[1];
    const iz = this.itki[2];
    const t = zaman + this.faz;
    const rx = this.ruzgarX;
    const ry = this.ruzgarY;
    const rz = this.ruzgarZ;
    let ortaZ = 0;
    if (guc > 0) {
      for (let i = 0; i < N; i += 1) ortaZ += r[i * 3 + 2];
      ortaZ /= Math.max(1, N);
    }

    for (let i = 0; i < N; i += 1) {
      const j = i * 3;
      if (sabit[i]) {
        x[j] = r[j];
        x[j + 1] = r[j + 1];
        x[j + 2] = r[j + 2];
        o[j] = x[j];
        o[j + 1] = x[j + 1];
        o[j + 2] = x[j + 2];
        continue;
      }

      let vx = (x[j] - o[j]) * damp;
      let vy = (x[j + 1] - o[j + 1]) * damp;
      let vz = (x[j + 2] - o[j + 2]) * damp;

      let ax = ix;
      let ay = -this.yercekimi + iy;
      let az = iz;

      if (guc > 0) {
        const px = r[j];
        const py = r[j + 1];
        const pz = r[j + 2] - ortaZ;
        const katman = pz >= 0 ? 1 : -1;
        // Yavaş esinti + iki frekanslı salınım: kumaş boyunca ilerleyen dalga.
        const esinti = 0.55 + 0.45 * Math.sin(t * 0.72 + py * 2.1 + px * 1.3);
        const dalga =
          Math.sin(t * 2.15 - py * 5.2 + px * 2.4) * 0.62 +
          Math.sin(t * 3.4 + py * 4.1 - px * 3.3 + 1.7) * 0.28;
        const dalgaZ =
          Math.sin(t * 2.7 + px * 5.5 - py * 6.4 + 0.4) * 0.7 +
          Math.sin(t * 1.63 - px * 2.2 + py * 3.7) * 0.3;

        ax += guc * (rx * esinti + dalga * 0.72);
        ay += guc * (ry * esinti + dalga * 0.10);
        // Ön ve arka panel zıt yönlerde itilir: kumaş kabarır, sonra dikişe doğru söner.
        az += guc * (rz * esinti + (0.45 + 0.55 * dalgaZ) * katman * 0.92);
      }

      vx += ax * dt;
      vy += ay * dt;
      vz += az * dt;

      o[j] = x[j];
      o[j + 1] = x[j + 1];
      o[j + 2] = x[j + 2];

      x[j] += vx * dt;
      x[j + 1] += vy * dt;
      x[j + 2] += vz * dt;
    }

    const sonum = Math.exp(-3.8 * dt);
    this.itki[0] *= sonum;
    this.itki[1] *= sonum;
    this.itki[2] *= sonum;

    this._kisitlariCoz();
  }

  _kisitlariCoz() {
    const { M, A, B, D, K, konum: x, sabit } = this;
    const iterasyon = this.azHareket ? 1 : this.iterasyon;
    for (let it = 0; it < iterasyon; it += 1) {
      const geri = (it & 1) === 1;
      for (let n = 0; n < M; n += 1) {
        const idx = geri ? M - 1 - n : n;
        const a = A[idx];
        const b = B[idx];
        const sa = sabit[a];
        const sb = sabit[b];
        if (sa && sb) continue;

        const ja = a * 3;
        const jb = b * 3;
        let dx = x[jb] - x[ja];
        let dy = x[jb + 1] - x[ja + 1];
        let dz = x[jb + 2] - x[ja + 2];
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 < 1e-14) continue;
        const dist = Math.sqrt(d2);
        const fark = ((dist - D[idx]) / dist) * K[idx];
        if (sa) {
          dx *= fark;
          dy *= fark;
          dz *= fark;
          x[jb] -= dx;
          x[jb + 1] -= dy;
          x[jb + 2] -= dz;
        } else if (sb) {
          dx *= fark;
          dy *= fark;
          dz *= fark;
          x[ja] += dx;
          x[ja + 1] += dy;
          x[ja + 2] += dz;
        } else {
          dx *= fark * 0.5;
          dy *= fark * 0.5;
          dz *= fark * 0.5;
          x[ja] += dx;
          x[ja + 1] += dy;
          x[ja + 2] += dz;
          x[jb] -= dx;
          x[jb + 1] -= dy;
          x[jb + 2] -= dz;
        }
      }
    }
  }

  _denetle() {
    const { N, konum, onceki } = this;
    let bozuk = false;
    for (let i = 0; i < N * 3; i += 1) {
      if (!Number.isFinite(konum[i]) || !Number.isFinite(onceki[i])) {
        bozuk = true;
        break;
      }
      if (konum[i] > 50 || konum[i] < -50) {
        bozuk = true;
        break;
      }
    }
    if (bozuk) {
      this.bozulmaSayaci += 1;
      this.sifirla(true);
    }
  }

  /** Test ve ölçüm için: son adımdaki ortalama hız karesi. */
  hizKaresiOrtalama() {
    const { N, konum, onceki, sabit } = this;
    const dt = this._sonDt > 0 ? this._sonDt : this.altAdim;
    let toplam = 0;
    let adet = 0;
    for (let i = 0; i < N; i += 1) {
      if (sabit[i]) continue;
      const j = i * 3;
      const vx = (konum[j] - onceki[j]) / dt;
      const vy = (konum[j + 1] - onceki[j + 1]) / dt;
      const vz = (konum[j + 2] - onceki[j + 2]) / dt;
      toplam += vx * vx + vy * vy + vz * vz;
      adet += 1;
    }
    return adet > 0 ? toplam / adet : 0;
  }

  enBuyukSapma() {
    const { N, konum, dinlenme } = this;
    let en = 0;
    for (let i = 0; i < N; i += 1) {
      const j = i * 3;
      const dx = konum[j] - dinlenme[j];
      const dy = konum[j + 1] - dinlenme[j + 1];
      const dz = konum[j + 2] - dinlenme[j + 2];
      const d = Math.hypot(dx, dy, dz);
      if (d > en) en = d;
    }
    return en;
  }

  istatistik() {
    return {
      dugum: this.N,
      kisit: this.M,
      adim: this.adimSayaci,
      bozulma: this.bozulmaSayaci,
      sifirlama: this.sifirlamaSayaci,
    };
  }
}

export { _sifir };

/**
 * Askı ray kayması, kanca sarkacı, burulma yayı (yaw) ve ikincil etiket sarkacı için
 * kare hızından bağımsız, kararlı 2. derece yay-sönüm çözücüsü (Three bağımsız, test edilebilir).
 */
export class AskiFizik {
  constructor({ faz = 0, omZ = 3.8, omX = 4.1, tagOm = 7.2 } = {}) {
    this.faz = faz;
    this.omZ = omZ;
    this.omX = omX;
    this.tagOm = tagOm;

    // Ray boyunca X konumu ve hızı (kritik sönümlü yay)
    this.posX = 0;
    this.velX = 0;
    this.accX = 0;

    // Hanger pendulum (Z = yanal sallanma, X = öne-arkaya sallanma)
    this.salZ = 0;
    this.velZ = 0;
    this.salX = 0;
    this.velPitch = 0;

    // Burulma yayı (Y-ekseni dönüşü: dinlenmede ~±64°, odakta 0°)
    this.yaw = 0;
    this.velYaw = 0;

    // İkincil etiket sarkacı (askı boynundaki NCD kart etiketi)
    this.tagZ = 0;
    this.tagVz = 0;
    this.tagX = 0;
    this.tagVx = 0;
  }

  yerlestir(x, yaw = 0) {
    this.posX = Number.isFinite(x) ? x : 0;
    this.velX = 0;
    this.accX = 0;
    this.yaw = Number.isFinite(yaw) ? yaw : 0;
    this.velYaw = 0;
    this.salZ = 0;
    this.velZ = 0;
    this.salX = 0;
    this.velPitch = 0;
    this.tagZ = 0;
    this.tagVz = 0;
    this.tagX = 0;
    this.tagVx = 0;
  }

  darbe(vx = 0, vy = 0, spin = 0) {
    if (Number.isFinite(vx)) {
      this.velZ += vx;
      this.tagVz += vx * 1.45;
    }
    if (Number.isFinite(vy)) {
      this.velPitch += vy;
      this.tagVx += vy * 1.2;
    }
    if (Number.isFinite(spin)) {
      this.velYaw += spin;
      this.tagVz += spin * 0.45;
    }
  }

  adim(dt, { hedefX = 0, hedefYaw = 0, zaman = 0, ruzgar = 1, azHareket = false } = {}) {
    const gecerliDt = Number.isFinite(dt) ? Math.max(0, Math.min(0.033, dt)) : 0;
    if (azHareket) {
      this.posX = Number.isFinite(hedefX) ? hedefX : 0;
      this.yaw = Number.isFinite(hedefYaw) ? hedefYaw : 0;
      this.velX = 0;
      this.accX = 0;
      this.salZ = 0;
      this.velZ = 0;
      this.salX = 0;
      this.velPitch = 0;
      this.velYaw = 0;
      this.tagZ = 0;
      this.tagVz = 0;
      this.tagX = 0;
      this.tagVx = 0;
      return { clothIx: 0, clothIz: 0 };
    }
    if (gecerliDt <= 0) return { clothIx: 0, clothIz: 0 };

    // 1. Ray X kayma yayı (kritik sönümlü: response ~0.36s, zeta ~0.96)
    const kX = 56;
    const cX = 14.4;
    const axRay = kX * (hedefX - this.posX) - cX * this.velX;
    this.velX += axRay * gecerliDt;
    this.posX += this.velX * gecerliDt;
    this.accX = axRay;

    // 2. Burulma yayı (Y-yaw: ağır ve sakin terzi dönüşü)
    const kYaw = 38;
    const cYaw = 11.2;
    const aYaw = kYaw * (hedefYaw - this.yaw) - cYaw * this.velYaw;
    this.velYaw += aYaw * gecerliDt;
    this.yaw += this.velYaw * gecerliDt;

    // 3. Askı sarkacı (Z-swing ve X-pitch) — ağır showroom kumaş eylemsizliği (~60% sakinleştirilmiş)
    const zeta = 0.22;
    const faz = this.faz;
    const esintiZ =
      (Math.sin(zaman * 0.72 + faz) * 0.11 + Math.sin(zaman * 1.38 + faz * 1.6) * 0.05) * ruzgar;
    const esintiX = Math.sin(zaman * 0.58 + faz * 2.1 + 1.1) * 0.07 * ruzgar;

    // Ray sola/sağa hızlanınca giysi yumuşak ve ağır biçimde ters yönde sallanır
    const rayTork = Math.max(-3.2, Math.min(3.2, -axRay * 0.11));
    const aZ = -this.omZ * this.omZ * this.salZ - 2 * zeta * this.omZ * this.velZ + esintiZ + rayTork;
    const aX = -this.omX * this.omX * this.salX - 2 * zeta * this.omX * this.velPitch + esintiX;

    this.velZ += aZ * gecerliDt;
    this.salZ += this.velZ * gecerliDt;
    this.velPitch += aX * gecerliDt;
    this.salX += this.velPitch * gecerliDt;

    if (this.salZ > 0.14) {
      this.salZ = 0.14;
      if (this.velZ > 0) this.velZ *= -0.18;
    } else if (this.salZ < -0.14) {
      this.salZ = -0.14;
      if (this.velZ < 0) this.velZ *= -0.18;
    }
    if (this.salX > 0.09) {
      this.salX = 0.09;
      if (this.velPitch > 0) this.velPitch *= -0.18;
    } else if (this.salX < -0.09) {
      this.salX = -0.09;
      if (this.velPitch < 0) this.velPitch *= -0.18;
    }

    // 4. İkincil etiket sarkacı — ağır karton etiket salınımı
    const tagZeta = 0.20;
    const tagTorkZ = Math.max(-6, Math.min(6, -aZ * 0.9 - axRay * 0.22 - aYaw * 0.16));
    const tagTorkX = Math.max(-4, Math.min(4, -aX * 0.8));
    const aTagZ = -this.tagOm * this.tagOm * this.tagZ - 2 * tagZeta * this.tagOm * this.tagVz + tagTorkZ;
    const aTagX = -this.tagOm * this.tagOm * this.tagX - 2 * tagZeta * this.tagOm * this.tagVx + tagTorkX;
    this.tagVz += aTagZ * gecerliDt;
    this.tagZ += this.tagVz * gecerliDt;
    this.tagVx += aTagX * gecerliDt;
    this.tagX += this.tagVx * gecerliDt;

    if (this.tagZ > 0.28) {
      this.tagZ = 0.28;
      if (this.tagVz > 0) this.tagVz *= -0.22;
    } else if (this.tagZ < -0.28) {
      this.tagZ = -0.28;
      if (this.tagVz < 0) this.tagVz *= -0.22;
    }
    if (this.tagX > 0.22) {
      this.tagX = 0.22;
      if (this.tagVx > 0) this.tagVx *= -0.22;
    } else if (this.tagX < -0.22) {
      this.tagX = -0.22;
      if (this.tagVx < 0) this.tagVx *= -0.22;
    }

    // Kumaş çözücüsüne aktarılacak eylemsizlik kuvveti
    const clothIx = Math.max(-1.6, Math.min(1.6, -aZ * 0.45 - axRay * 0.18));
    const clothIz = Math.max(-1.2, Math.min(1.2, aX * 0.38 + Math.max(-1.2, Math.min(1.2, aYaw * 0.08))));
    return { clothIx, clothIz };
  }
}
