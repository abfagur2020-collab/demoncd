const BASE = import.meta.env.BASE_URL || '/';
const KAPAK_YOL = `${BASE}img/kapak-hero.jpg`;

function gorselHazirla(src, zamanAsimiMs = 2200) {
  return new Promise((coz) => {
    let bitti = false;
    const bitir = () => {
      if (bitti) return;
      bitti = true;
      coz();
    };

    const timer = setTimeout(bitir, zamanAsimiMs);
    const img = new Image();
    img.decoding = 'async';
    img.src = src;

    const tamam = () => {
      clearTimeout(timer);
      if (typeof img.decode === 'function') {
        img.decode().then(bitir).catch(bitir);
      } else {
        bitir();
      }
    };

    if (img.complete) {
      tamam();
    } else {
      img.addEventListener('load', tamam, { once: true });
      img.addEventListener('error', () => {
        clearTimeout(timer);
        bitir();
      }, { once: true });
    }
  });
}

function ilerlemeDoldur(cubukEl, sureMs, disOranAl) {
  return new Promise((coz) => {
    const baslangic = performance.now();
    let sonDeger = 0;

    function adim(simdi) {
      const zamanOran = Math.min(1, (simdi - baslangic) / sureMs);
      // Yumuşak deceleration eğrisi (cubic ease-out)
      const yumusakZaman = 1 - (1 - zamanOran) ** 2.6;
      const disOran = Math.max(0, Math.min(1, Number(disOranAl?.() || 0)));
      const hedef = Math.max(yumusakZaman, disOran * 0.92);
      sonDeger = Math.max(sonDeger, hedef);

      if (cubukEl) {
        cubukEl.style.transform = `scaleX(${Math.min(1, sonDeger).toFixed(4)})`;
      }

      if (zamanOran < 1) {
        requestAnimationFrame(adim);
      } else {
        if (cubukEl) cubukEl.style.transform = 'scaleX(1)';
        coz();
      }
    }

    requestAnimationFrame(adim);
  });
}

export function acilisKur({ azHareket = false, anaSayfaMi = true } = {}) {
  const yukleyiciEl = document.getElementById('acilis-yukleyici');
  const cubukEl = document.getElementById('acilis-ilerleme-cubuk');
  const kapakSahneEl = document.getElementById('kapak-sahne');
  const kapakGorselEl = document.getElementById('kapak-gorsel');

  if (kapakGorselEl && !kapakGorselEl.getAttribute('src')) {
    kapakGorselEl.setAttribute('src', KAPAK_YOL);
  }

  let disOran = 0;
  let kapandi = false;
  let baslatildi = false;

  function ilerlemeYaz(oran) {
    const t = Math.max(0, Math.min(1, Number(oran) || 0));
    disOran = Math.max(disOran, t);
  }

  function perdeyiAc(aninda = false) {
    if (!kapakSahneEl) return;
    if (aninda) {
      kapakSahneEl.classList.add('acik', 'aninda');
      return;
    }
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        kapakSahneEl.classList.add('acik');
      });
    });
  }

  function yukleyiciyiKapat(aninda = false) {
    if (kapandi) return;
    kapandi = true;
    document.body.classList.remove('acilis-bekliyor');
    if (cubukEl) cubukEl.style.transform = 'scaleX(1)';
    if (!yukleyiciEl) return;
    if (aninda) {
      yukleyiciEl.classList.add('kapali', 'aninda');
      yukleyiciEl.setAttribute('aria-hidden', 'true');
      yukleyiciEl.hidden = true;
      return;
    }
    yukleyiciEl.classList.add('kapali');
    yukleyiciEl.setAttribute('aria-hidden', 'true');
    setTimeout(() => {
      if (yukleyiciEl) yukleyiciEl.hidden = true;
    }, 480);
  }

  // Emniyet zaman aşımı: iOS/mobil dahil hiçbir koşulda kullanıcı yükleme ekranında kilitli kalmaz
  const emniyetTimer = setTimeout(() => {
    yukleyiciyiKapat(false);
    perdeyiAc(false);
  }, 2600);

  // iOS Safari BFCache dönüşünde takılı kalan overlay/scroll kilidini temizle
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) {
      clearTimeout(emniyetTimer);
      yukleyiciyiKapat(true);
      perdeyiAc(true);
    }
  });

  async function oynat() {
    if (baslatildi) return;
    baslatildi = true;

    const anindaGec = azHareket || !anaSayfaMi;
    if (anindaGec) {
      clearTimeout(emniyetTimer);
      perdeyiAc(true);
      yukleyiciyiKapat(true);
      return;
    }

    const imgHazirSoz = gorselHazirla(KAPAK_YOL, 2200);
    const cubukSoz = ilerlemeDoldur(cubukEl, 1180, () => disOran);

    await Promise.all([cubukSoz, imgHazirSoz]);
    clearTimeout(emniyetTimer);

    // Çubuk %100'de kısa bir nefes, sonra perde merkezden dışa açılır
    await new Promise((coz) => setTimeout(coz, 110));
    yukleyiciyiKapat(false);
    perdeyiAc(false);
  }

  return {
    ilerlemeYaz,
    oynat,
    kapat: () => {
      clearTimeout(emniyetTimer);
      yukleyiciyiKapat(false);
      perdeyiAc(false);
    },
  };
}
