/* NCD Collection · Tactile Pointer Feedback, Ripple Waves & Liquid Glass Drawer Gestures */

const TAKTIL_SECICI = [
  'button',
  '.dugme',
  '.kapak-eylem-kart',
  '.duvar-kart-gorsel-sarici',
  '.filtre-sekme',
  '.cekmece-link',
  '.cekmece-baglanti',
  '.ust-hizli-link',
  '.dil-dugme',
  '.mobil-alt-dugme',
  '.renk-nokta',
  '.renk-dugme',
  '.katalog-gorunum-dugme',
  '.duvar-hizli-ekle',
  '.duvar-paylas-dugme',
  '.kapak-bolum-link',
  '.ust-koli-dugme',
  '.ust-whatsapp',
  '.cekmece-ac-dugme',
  '.cekmece-kapat-dugme',
  '.alt-koli-dugme',
  '.alt-whatsapp',
  '.cizgi-dugme',
].join(',');

const DALGA_YOK_SECICI = '.renk-nokta, .renk-dugme, .duvar-kart-gorsel-sarici';

const ACIK_DALGA_SECICI = [
  '.dugme-ana',
  '.dugme-murekkep',
  '.kapak-eylem-ana',
  '.ust-whatsapp',
  '.alt-whatsapp',
  '.ust-koli-dugme.dolu',
  '.alt-koli-dugme',
  '.dil-dugme.aktif',
  '.katalog-gorunum-dugme.aktif',
  '.katalog-gorunum-dugme[aria-pressed="true"]',
  '.duvar-hizli-ekle.eklendi',
  '.cizgi-dugme[aria-pressed="true"]',
].join(',');

const HISTERESIS_PX = 10;
const MOMENTUM_DECEL = 0.998;
const KAPATMA_ESIK_PX = -120;
const OVERSCROLL_SABIT = 0.55;
const MAX_DALGA_SAYISI = 3;
const DALGA_SURE_MS = 560;

let kuruldu = false;
let azaltilmisHareketMQ = null;

function azHareketAktifMi() {
  if (!azaltilmisHareketMQ && typeof window.matchMedia === 'function') {
    azaltilmisHareketMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  }
  return Boolean(azaltilmisHareketMQ?.matches);
}

function rtlMi() {
  return document.documentElement.dir === 'rtl' || getComputedStyle(document.documentElement).direction === 'rtl';
}

function rubberband(overshoot, dimension, constant = OVERSCROLL_SABIT) {
  if (dimension <= 0) return 0;
  return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));
}

function projectMomentum(velocityPxPerSec, decelerationRate = MOMENTUM_DECEL) {
  return ((velocityPxPerSec / 1000) * decelerationRate) / (1 - decelerationRate);
}

function canliTranslateXOku(el) {
  const stil = getComputedStyle(el).transform;
  if (!stil || stil === 'none') return 0;
  if (typeof DOMMatrixReadOnly === 'function') {
    try {
      return new DOMMatrixReadOnly(stil).m41;
    } catch {
      // devam
    }
  }
  const m3 = stil.match(/^matrix3d\((.+)\)$/);
  if (m3) {
    const parcalar = m3[1].split(',').map(Number);
    return Number.isFinite(parcalar[12]) ? parcalar[12] : 0;
  }
  const m2 = stil.match(/^matrix\((.+)\)$/);
  if (m2) {
    const parcalar = m2[1].split(',').map(Number);
    return Number.isFinite(parcalar[4]) ? parcalar[4] : 0;
  }
  return 0;
}

function dalgaAcikTonMu(el) {
  if (el.matches(ACIK_DALGA_SECICI)) return true;
  if (el.closest('.yan-cekmece, .mobil-alt-cubuk')) {
    if (el.classList.contains('dil-dugme') && el.classList.contains('aktif')) return false;
    return true;
  }
  return false;
}

function dalgaOlustur(el, e) {
  if (azHareketAktifMi()) return;
  if (el.matches(DALGA_YOK_SECICI)) return;

  const rect = el.getBoundingClientRect();
  if (rect.width < 12 || rect.height < 12) return;

  // Statik konumlandırmalı öğelerde dalganın taşmasını engelle
  const pos = getComputedStyle(el).position;
  if (pos === 'static') {
    el.classList.add('taktil-kap');
  } else if (getComputedStyle(el).overflow === 'visible') {
    el.classList.add('taktil-kirp');
  }

  // Aynı öğede en fazla 3 eşzamanlı dalga tut
  const mevcutDalgalar = el.querySelectorAll(':scope > .taktil-dalga');
  if (mevcutDalgalar.length >= MAX_DALGA_SAYISI) {
    mevcutDalgalar[0].remove();
  }

  const dalga = document.createElement('span');
  const acik = dalgaAcikTonMu(el);
  dalga.className = acik ? 'taktil-dalga taktil-dalga--acik' : 'taktil-dalga taktil-dalga--koyu';
  dalga.setAttribute('aria-hidden', 'true');

  const boyut = Math.max(rect.width, rect.height) * 2.15;
  const x = e.clientX || e.clientY ? e.clientX - rect.left : rect.width / 2;
  const y = e.clientX || e.clientY ? e.clientY - rect.top : rect.height / 2;

  dalga.style.width = `${boyut}px`;
  dalga.style.height = `${boyut}px`;
  dalga.style.left = `${x - boyut / 2}px`;
  dalga.style.top = `${y - boyut / 2}px`;

  let temizlendi = false;
  const temizle = () => {
    if (temizlendi) return;
    temizlendi = true;
    dalga.remove();
  };

  dalga.addEventListener('animationend', temizle, { once: true });
  setTimeout(temizle, DALGA_SURE_MS + 100);
  el.appendChild(dalga);
}

function kurBasiliVeDalga() {
  const aktifOgeler = new Set();

  const temizleTumu = () => {
    for (const el of aktifOgeler) {
      el.removeAttribute('data-taktil-basili');
    }
    aktifOgeler.clear();
  };

  const ogeTemizle = (el) => {
    if (!el) return;
    el.removeAttribute('data-taktil-basili');
    aktifOgeler.delete(el);
  };

  document.addEventListener(
    'pointerdown',
    (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const hedef = e.target?.closest?.(TAKTIL_SECICI);
      if (!hedef) return;
      if (hedef.disabled || hedef.getAttribute('aria-disabled') === 'true') return;

      hedef.setAttribute('data-taktil-basili', 'true');
      aktifOgeler.add(hedef);
      dalgaOlustur(hedef, e);
    },
    { passive: true }
  );

  document.addEventListener('pointerup', temizleTumu, { passive: true });
  document.addEventListener('pointercancel', temizleTumu, { passive: true });
  document.addEventListener(
    'pointerleave',
    (e) => {
      if (e.target === document.documentElement || e.target === document.body) {
        temizleTumu();
        return;
      }
      if (e.target && e.target.nodeType === 1 && e.target.hasAttribute('data-taktil-basili')) {
        ogeTemizle(e.target);
      }
    },
    { passive: true, capture: true }
  );
  window.addEventListener('blur', temizleTumu, { passive: true });
}

function kurCekmeceJesti() {
  const cekmeceEl = document.getElementById('yan-cekmece');
  if (!cekmeceEl) return;

  const perdeEl = document.getElementById('cekmece-perde');
  const icerikEl = document.getElementById('icerik');
  const kapatDugmeEl = document.getElementById('cekmece-kapat-dugme');

  let pointerId = null;
  let baslangicX = 0;
  let baslangicY = 0;
  let baslangicTranslateX = 0;
  let genislik = 340;
  let dirSign = -1; // LTR: soldan açılır (kapatma yönü -X), RTL: sağdan açılır (kapatma yönü +X)
  let surukleniyor = false;
  let iptal = false;
  let simdikiX = 0;
  let rafId = 0;
  let animTimer = 0;
  let gecmis = [];

  function stilKirliMi() {
    return Boolean(
      cekmeceEl.classList.contains('surukleniyor') ||
        cekmeceEl.style.transform ||
        cekmeceEl.style.transition ||
        perdeEl?.style.opacity ||
        perdeEl?.style.transition ||
        icerikEl?.style.transform ||
        icerikEl?.style.borderRadius ||
        icerikEl?.style.overflow ||
        icerikEl?.style.transition
    );
  }

  function stilleriTemizle() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (animTimer) {
      clearTimeout(animTimer);
      animTimer = 0;
    }
    if (cekmeceEl.classList.contains('surukleniyor')) {
      cekmeceEl.classList.remove('surukleniyor');
    }
    if (cekmeceEl.style.transform) cekmeceEl.style.transform = '';
    if (cekmeceEl.style.transition) cekmeceEl.style.transition = '';
    if (perdeEl) {
      if (perdeEl.style.opacity) perdeEl.style.opacity = '';
      if (perdeEl.style.transition) perdeEl.style.transition = '';
    }
    if (icerikEl) {
      if (icerikEl.style.transform) icerikEl.style.transform = '';
      if (icerikEl.style.borderRadius) icerikEl.style.borderRadius = '';
      if (icerikEl.style.overflow) icerikEl.style.overflow = '';
      if (icerikEl.style.transition) icerikEl.style.transition = '';
    }
  }

  function konumUygula(tx) {
    simdikiX = tx;
    const kapanisMesafe = Math.max(0, Math.min(genislik, tx * dirSign));
    const oran = genislik > 0 ? 1 - kapanisMesafe / genislik : 1; // 1 = tamamen açık, 0 = kapalı

    cekmeceEl.style.transform = `translate3d(${tx}px, 0, 0)`;
    if (perdeEl) {
      perdeEl.style.opacity = String(Math.max(0, Math.min(1, oran)));
    }
    if (icerikEl && !azHareketAktifMi()) {
      const olcek = 1 - 0.025 * oran;
      const kayma = -12 * dirSign * oran;
      const yaricap = 18 * oran;
      icerikEl.style.transform = `scale(${olcek.toFixed(4)}) translate3d(${kayma.toFixed(2)}px, 0, 0)`;
      icerikEl.style.borderRadius = `${yaricap.toFixed(1)}px`;
    }
  }

  function hizHesapla() {
    if (gecmis.length < 2) return 0;
    const simdi = gecmis[gecmis.length - 1];
    const eski = gecmis[0];
    const dt = (simdi.t - eski.t) / 1000;
    if (dt <= 0.001) return 0;
    return (simdi.x - eski.x) / dt; // px/s
  }

  function bitirKapat(kapatmaHiziPxPerSec) {
    const hedefX = genislik * dirSign; // LTR: -genislik, RTL: +genislik
    const kalanMesafe = Math.abs(hedefX - simdikiX);
    const hiz = Math.max(420, Math.abs(kapatmaHiziPxPerSec));
    const sureMs = Math.max(150, Math.min(320, Math.round((kalanMesafe / hiz) * 1000)));

    cekmeceEl.classList.remove('surukleniyor');
    cekmeceEl.style.transition = `transform ${sureMs}ms cubic-bezier(0.32, 0.72, 0, 1)`;
    cekmeceEl.style.transform = `translate3d(${hedefX}px, 0, 0)`;

    if (perdeEl) {
      perdeEl.style.transition = `opacity ${sureMs}ms cubic-bezier(0.32, 0.72, 0, 1)`;
      perdeEl.style.opacity = '0';
    }
    if (icerikEl) {
      icerikEl.style.transition = `transform ${sureMs}ms cubic-bezier(0.32, 0.72, 0, 1), border-radius ${sureMs}ms ease`;
      icerikEl.style.transform = 'scale(1) translate3d(0, 0, 0)';
      icerikEl.style.borderRadius = '0px';
    }

    // Yönlendirici (yonlendirme.js) durumunu ve ARIA'yı eşitle
    if (kapatDugmeEl) {
      kapatDugmeEl.click();
    } else if (perdeEl) {
      perdeEl.click();
    } else {
      document.body.classList.remove('cekmece-acik');
      cekmeceEl.classList.remove('acik');
      cekmeceEl.setAttribute('aria-hidden', 'true');
      cekmeceEl.setAttribute('inert', '');
    }

    animTimer = window.setTimeout(() => {
      stilleriTemizle();
    }, sureMs + 30);
  }

  function bitirGeriAc() {
    cekmeceEl.classList.remove('surukleniyor');
    cekmeceEl.style.transition = 'transform 340ms cubic-bezier(0.32, 0.72, 0, 1)';
    cekmeceEl.style.transform = 'translate3d(0, 0, 0)';

    if (perdeEl) {
      perdeEl.style.transition = 'opacity 300ms cubic-bezier(0.32, 0.72, 0, 1)';
      perdeEl.style.opacity = '';
    }
    if (icerikEl) {
      icerikEl.style.transition = 'transform 340ms cubic-bezier(0.32, 0.72, 0, 1), border-radius 340ms ease';
      icerikEl.style.transform = '';
      icerikEl.style.borderRadius = '';
      icerikEl.style.overflow = '';
    }

    animTimer = window.setTimeout(() => {
      if (cekmeceEl.classList.contains('acik')) {
        stilleriTemizle();
      }
    }, 360);
  }

  cekmeceEl.addEventListener(
    'pointerdown',
    (e) => {
      if (azHareketAktifMi()) return;
      if (!cekmeceEl.classList.contains('acik')) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;

      // Eğer kapanış/geri dönüş animasyonu sürüyorsa canlı pozisyondan yakala (interruptibility)
      if (animTimer) {
        clearTimeout(animTimer);
        animTimer = 0;
      }

      pointerId = e.pointerId;
      baslangicX = e.clientX;
      baslangicY = e.clientY;
      genislik = Math.max(240, cekmeceEl.getBoundingClientRect().width);
      dirSign = rtlMi() ? 1 : -1;
      baslangicTranslateX = canliTranslateXOku(cekmeceEl);
      surukleniyor = false;
      iptal = false;
      gecmis = [{ x: e.clientX, t: performance.now() }];
    },
    { passive: true }
  );

  cekmeceEl.addEventListener(
    'pointermove',
    (e) => {
      if (pointerId === null || e.pointerId !== pointerId || iptal) return;

      const dx = e.clientX - baslangicX;
      const dy = e.clientY - baslangicY;

      if (!surukleniyor) {
        if (Math.hypot(dx, dy) < HISTERESIS_PX) return;
        // Dikey kaydırma niyeti ise sürüklemeyi iptal et
        if (Math.abs(dy) >= Math.abs(dx) * 0.9) {
          iptal = true;
          pointerId = null;
          return;
        }
        surukleniyor = true;
        cekmeceEl.classList.add('surukleniyor');
        if (perdeEl) perdeEl.style.transition = 'none';
        if (icerikEl) {
          icerikEl.style.transition = 'none';
          icerikEl.style.overflow = 'hidden';
        }
        try {
          cekmeceEl.setPointerCapture(pointerId);
        } catch {
          // yakalama desteklenmiyorsa devam
        }
      }

      // Basılı dalga durumunu sürüklemeye geçince temizle
      const aktifBasili = cekmeceEl.querySelectorAll('[data-taktil-basili]');
      for (const el of aktifBasili) el.removeAttribute('data-taktil-basili');

      const hamX = baslangicTranslateX + dx;
      // LTR: dx < 0 kapanış yönü; dx > 0 overscroll -> rubber-band
      // RTL: dx > 0 kapanış yönü; dx < 0 overscroll -> rubber-band
      const acikYondeOvershoot = hamX * -dirSign;
      let hedefX;
      if (acikYondeOvershoot > 0) {
        hedefX = rubberband(acikYondeOvershoot, genislik) * -dirSign;
      } else {
        hedefX = Math.max(-genislik, Math.min(genislik, hamX));
      }

      const simdi = performance.now();
      gecmis.push({ x: e.clientX, t: simdi });
      if (gecmis.length > 5) gecmis.shift();

      if (!rafId) {
        rafId = requestAnimationFrame(() => {
          rafId = 0;
          konumUygula(hedefX);
        });
      }
    },
    { passive: true }
  );

  function birak(e) {
    if (pointerId === null || (e && e.pointerId !== pointerId)) return;
    const yakalananId = pointerId;
    pointerId = null;

    if (!surukleniyor) {
      iptal = false;
      return;
    }

    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }

    surukleniyor = false;
    try {
      if (cekmeceEl.hasPointerCapture(yakalananId)) {
        cekmeceEl.releasePointerCapture(yakalananId);
      }
    } catch {
      // yoksay
    }

    // Kapanış ekseninde işaretli konum ve hız (negatif = kapanmaya doğru)
    const vx = hizHesapla();
    const kapanisKonumu = simdikiX * -dirSign; // LTR: tx, RTL: -tx
    const kapanisHizi = vx * -dirSign; // LTR: vx, RTL: -vx
    const projected = kapanisKonumu + projectMomentum(kapanisHizi, MOMENTUM_DECEL);

    if (projected < KAPATMA_ESIK_PX) {
      bitirKapat(kapanisHizi);
    } else {
      bitirGeriAc();
    }
  }

  cekmeceEl.addEventListener('pointerup', birak, { passive: true });
  cekmeceEl.addEventListener('pointercancel', birak, { passive: true });

  // Dışarıdan kapatıldığında/açıldığında (Escape, buton, perde) olası eski inline stilleri sıfırla
  if (typeof MutationObserver === 'function') {
    const gozlemci = new MutationObserver(() => {
      if (!cekmeceEl.classList.contains('acik') && !animTimer && !surukleniyor && stilKirliMi()) {
        stilleriTemizle();
      }
    });
    gozlemci.observe(cekmeceEl, { attributes: true, attributeFilter: ['class'] });
  }
}

export function kurTaktil() {
  if (kuruldu || typeof document === 'undefined') return;
  kuruldu = true;

  kurBasiliVeDalga();
  kurCekmeceJesti();
}
