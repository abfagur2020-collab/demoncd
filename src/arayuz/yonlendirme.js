import { AYAR } from '../ayar.js';
import { t } from '../i18n.js';

export const GORUNUMLER = ['ana-sayfa', 'aski', 'katalog', 'toptan', 'kombin', 'siparis'];

const GORUNUM_SIRA = {
  'ana-sayfa': 0,
  katalog: 1,
  aski: 2,
  toptan: 3,
  kombin: 4,
  siparis: 5,
};

const GORUNUM_BASLIK = {
  'ana-sayfa': 'Ana Sayfa',
  aski: 'Askı Vitrini',
  katalog: 'Katalog',
  toptan: 'Toptan Masası',
  kombin: 'Kombin',
  siparis: 'Sipariş Fişi',
};

const GORUNUM_ESLEME = {
  'ana-sayfa': 'ana-sayfa',
  ana: 'ana-sayfa',
  anasayfa: 'ana-sayfa',
  aski: 'aski',
  vitrin: 'aski',
  katalog: 'katalog',
  duvar: 'katalog',
  toptan: 'toptan',
  kombin: 'kombin',
  siparis: 'siparis',
  koli: 'siparis',
  iletisim: 'siparis',
};

function gorunumCoz(ham) {
  if (!ham) return null;
  const temiz = String(ham).replace(/^#/, '').split('?')[0].trim().toLowerCase();
  return GORUNUM_ESLEME[temiz] || null;
}

export function baslangicGorunumu() {
  return gorunumCoz(window.location.hash) || 'ana-sayfa';
}

export function yonlendirmeKur({ sahneAl, azHareket = false, onViewChange } = {}) {
  const cekmeceEl = document.getElementById('yan-cekmece');
  const perdeEl = document.getElementById('cekmece-perde');
  const acDugmeEl = document.getElementById('cekmece-ac-dugme');
  const kapatDugmeEl = document.getElementById('cekmece-kapat-dugme');
  const ustGorunumAdEl = document.getElementById('ust-gorunum-ad');
  const tuvalEl = document.getElementById('sahne');
  const sayfaBolumleri = [...document.querySelectorAll('.sayfa-gorunum[data-sayfa]')];
  const cekmeceBaglantilari = [...document.querySelectorAll('#yan-cekmece [data-git]')];

  // Çekmece alt iletişim bağlantılarını AYAR sabitinden eşitle
  const cekmeceTel = document.getElementById('cekmece-telefon');
  const cekmeceAdres = document.getElementById('cekmece-adres');
  const cekmeceIg = document.getElementById('cekmece-instagram');
  const cekmeceTg = document.getElementById('cekmece-telegram');
  if (cekmeceTel) {
    cekmeceTel.href = `tel:+${AYAR.telefon}`;
    cekmeceTel.textContent = AYAR.telefonYazi;
  }
  if (cekmeceAdres) cekmeceAdres.textContent = AYAR.adres;
  if (cekmeceIg) cekmeceIg.href = AYAR.instagram;
  if (cekmeceTg) cekmeceTg.href = AYAR.telegram;

  let simdiki = baslangicGorunumu();
  let cekmeceAcik = false;
  let dialogEngel = false;
  let paletAcik = false;

  // Toptan masasında 3D yalnız palet açıkken çizilir; kapalıyken 3D'siz sayfa sayılır.
  function sahneGorunumu() {
    return simdiki === 'toptan' && !paletAcik ? 'katalog' : simdiki;
  }

  function menuEtiketiYaz(anahtar) {
    acDugmeEl.setAttribute('data-i18n-aria', anahtar);
    acDugmeEl.setAttribute('aria-label', t(anahtar));
  }

  function sahneEtkilesiminiEsitle() {
    const webglGorunur = simdiki === 'aski' || simdiki === 'kombin' || sahneGorunumu() === 'toptan';
    const etkilesimli =
      simdiki === 'aski' &&
      !cekmeceAcik &&
      !dialogEngel &&
      !document.body.classList.contains('dialog-acik');

    if (tuvalEl) {
      tuvalEl.classList.toggle('gorunur', webglGorunur);
      tuvalEl.classList.toggle('etkilesimli', etkilesimli);
    }
    sahneAl()?.setPointerInteractive?.(etkilesimli);
  }

  function odaklanabilirOgeler() {
    if (!cekmeceEl) return [];
    return [...cekmeceEl.querySelectorAll('a[href], button:not(:disabled)')].filter(
      (el) => !el.hidden && el.offsetParent !== null
    );
  }

  function cekmeceAc() {
    if (!cekmeceEl || cekmeceAcik) return;
    cekmeceAcik = true;
    document.body.classList.add('cekmece-acik');
    cekmeceEl.removeAttribute('inert');
    cekmeceEl.setAttribute('aria-hidden', 'false');
    cekmeceEl.classList.add('acik');
    if (perdeEl) {
      perdeEl.hidden = false;
      requestAnimationFrame(() => {
        perdeEl.classList.add('acik');
      });
    }
    if (acDugmeEl) {
      acDugmeEl.setAttribute('aria-expanded', 'true');
      menuEtiketiYaz('nav.menuKapat');
    }
    sahneEtkilesiminiEsitle();

    const aktifBaglanti =
      cekmeceEl.querySelector('[data-git][aria-current="page"]') ||
      cekmeceEl.querySelector('[data-git]');
    if (azHareket) {
      aktifBaglanti?.focus({ preventScroll: true });
    } else {
      setTimeout(() => {
        if (cekmeceAcik) aktifBaglanti?.focus({ preventScroll: true });
      }, 60);
    }
  }

  function cekmeceKapat(odagiGeriVer = false) {
    if (!cekmeceEl || !cekmeceAcik) return;
    cekmeceAcik = false;
    document.body.classList.remove('cekmece-acik');
    cekmeceEl.classList.remove('acik');
    cekmeceEl.setAttribute('aria-hidden', 'true');
    cekmeceEl.setAttribute('inert', '');
    if (perdeEl) {
      perdeEl.classList.remove('acik');
      if (azHareket) {
        perdeEl.hidden = true;
      } else {
        setTimeout(() => {
          if (!cekmeceAcik && perdeEl) perdeEl.hidden = true;
        }, 320);
      }
    }
    if (acDugmeEl) {
      acDugmeEl.setAttribute('aria-expanded', 'false');
      menuEtiketiYaz('nav.menuAc');
      if (odagiGeriVer) acDugmeEl.focus({ preventScroll: true });
    }
    sahneEtkilesiminiEsitle();
  }

  function gorunumUygula(hedefId, { hashYaz = true, ilkKurulum = false, kategoriId = null } = {}) {
    const viewId = GORUNUMLER.includes(hedefId) ? hedefId : 'ana-sayfa';
    const onceki = simdiki;
    simdiki = viewId;
    if (viewId !== 'toptan') paletAcik = false;

    const uygula = () => {
      document.body.dataset.gorunum = viewId;
      document.body.dataset.tema = 'acik';

      if (ustGorunumAdEl) {
        ustGorunumAdEl.textContent = GORUNUM_BASLIK[viewId] || 'Ana Sayfa';
      }

      const eskiSira = GORUNUM_SIRA[onceki] ?? 0;
      const yeniSira = GORUNUM_SIRA[viewId] ?? 0;
      const yon = yeniSira >= eskiSira ? 'ileri' : 'geri';

      for (const bolum of sayfaBolumleri) {
        const eslesir = bolum.dataset.sayfa === viewId;
        if (eslesir) {
          if (!ilkKurulum && onceki !== viewId) {
            bolum.classList.remove('aktif');
            bolum.hidden = false;
            bolum.dataset.yon = yon;
            void bolum.offsetWidth;
            bolum.classList.add('aktif');
          } else {
            if (ilkKurulum) delete bolum.dataset.yon;
            bolum.hidden = false;
            bolum.classList.add('aktif');
          }
        } else {
          bolum.hidden = true;
          bolum.classList.remove('aktif');
          delete bolum.dataset.yon;
        }
      }

      for (const baglanti of cekmeceBaglantilari) {
        if (baglanti.dataset.git === viewId) {
          baglanti.setAttribute('aria-current', 'page');
        } else {
          baglanti.removeAttribute('aria-current');
        }
      }
    };

    const guncelleVeBildir = () => {
      if (hashYaz) {
        const hedefHash = `#${viewId}`;
        if (window.location.hash !== hedefHash) {
          try {
            window.history.pushState(null, '', hedefHash);
          } catch {
            window.location.hash = hedefHash;
          }
        }
      }

      if (!ilkKurulum) {
        window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      }

      const s = sahneAl?.();
      if (s && typeof s.setView === 'function') {
        s.setView(sahneGorunumu());
      } else if (s && typeof s.setIlerleme === 'function') {
        const eskiBolum = viewId === 'aski' ? 'vitrin' : viewId === 'kombin' ? 'kombin' : 'iletisim';
        s.setIlerleme(eskiBolum, 0);
      }

      sahneEtkilesiminiEsitle();

      if (!ilkKurulum && onceki !== viewId) {
        onViewChange?.({ onceki, simdiki: viewId });
        window.dispatchEvent(
          new CustomEvent('ncd:gorunum', {
            detail: { onceki, simdiki: viewId },
          })
        );
      }

      if (kategoriId) {
        window.dispatchEvent(
          new CustomEvent('ncd:kategori', {
            detail: { kategoriId, viewId },
          })
        );
      }

      if (!ilkKurulum && onceki !== viewId) {
        const aktifBolum = sayfaBolumleri.find((b) => b.dataset.sayfa === viewId);
        const baslik = aktifBolum?.querySelector('h1, h2');
        if (baslik) {
          if (!baslik.hasAttribute('tabindex')) baslik.setAttribute('tabindex', '-1');
          baslik.focus({ preventScroll: true });
        }
      }
    };

    uygula();
    guncelleVeBildir();
  }

  function git(viewId, { hashYaz = true, kategoriId = null } = {}) {
    const cozulmus = gorunumCoz(viewId) || 'ana-sayfa';
    if (cekmeceAcik) cekmeceKapat(false);
    if (cozulmus === simdiki && !hashYaz && !kategoriId) {
      sahneEtkilesiminiEsitle();
      return;
    }
    gorunumUygula(cozulmus, { hashYaz, ilkKurulum: false, kategoriId });
  }

  function bolumeGit(hedef) {
    const cozulmus = gorunumCoz(hedef);
    if (!cozulmus) return;
    git(cozulmus, { hashYaz: true });
  }

  // Dinleyiciler
  acDugmeEl?.addEventListener('click', () => {
    if (cekmeceAcik) cekmeceKapat(true);
    else cekmeceAc();
  });

  kapatDugmeEl?.addEventListener('click', () => cekmeceKapat(true));
  perdeEl?.addEventListener('click', () => cekmeceKapat(true));

  document.addEventListener('click', (e) => {
    const tetik = e.target.closest('[data-git]');
    if (!tetik) return;
    const hedef = tetik.dataset.git;
    if (!hedef) return;
    const kategoriId = tetik.dataset.kategori || null;
    e.preventDefault();
    git(hedef, { hashYaz: true, kategoriId });
  });

  document.addEventListener('keydown', (e) => {
    if (!cekmeceAcik) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      cekmeceKapat(true);
      return;
    }
    if (e.key === 'Tab') {
      const ogeler = odaklanabilirOgeler();
      if (!ogeler.length) return;
      const ilk = ogeler[0];
      const son = ogeler[ogeler.length - 1];
      if (e.shiftKey && document.activeElement === ilk) {
        e.preventDefault();
        son.focus();
      } else if (!e.shiftKey && document.activeElement === son) {
        e.preventDefault();
        ilk.focus();
      }
    }
  });

  function adresGorunumuEsitle() {
    const cozulmus = gorunumCoz(window.location.hash) || 'ana-sayfa';
    if (cozulmus !== simdiki) {
      gorunumUygula(cozulmus, { hashYaz: false, ilkKurulum: false });
    }
  }

  window.addEventListener('hashchange', adresGorunumuEsitle);
  window.addEventListener('popstate', adresGorunumuEsitle);

  // Kapalı başlat
  if (cekmeceEl) {
    cekmeceEl.setAttribute('aria-hidden', 'true');
    cekmeceEl.setAttribute('inert', '');
  }
  gorunumUygula(simdiki, { hashYaz: false, ilkKurulum: true });

  function sahneEsitle() {
    const s = sahneAl?.();
    if (s && typeof s.setView === 'function') {
      s.setView(sahneGorunumu());
    }
    sahneEtkilesiminiEsitle();
  }

  return {
    git,
    aktifGorunum: () => simdiki,
    cekmeceAc,
    cekmeceKapat,
    bolumeGit,
    sahneEsitle,
    paletAyarla: (acik) => {
      if (paletAcik === acik) return;
      paletAcik = acik;
      sahneEsitle();
    },
    yenile: () => {},
    durdur: () => {
      dialogEngel = true;
      sahneEtkilesiminiEsitle();
    },
    surdur: () => {
      dialogEngel = false;
      sahneEtkilesiminiEsitle();
    },
  };
}
