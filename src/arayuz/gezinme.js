import { AYAR } from '../ayar.js';
import { depo } from '../depo.js';
import { toplamSeri, whatsappAdresi } from '../siparis.js';
import { kurTaktil } from './taktil.js';

export function renkKaresiBoya(el, renk) {
  if (!el) return;
  const hex = renk?.hex || '#141112';
  if (renk?.hex2) {
    el.style.backgroundColor = hex;
    el.style.backgroundImage = `repeating-linear-gradient(-45deg, ${hex} 0 4px, ${renk.hex2} 4px 8px)`;
  } else {
    el.style.backgroundImage = '';
    el.style.backgroundColor = hex;
  }
}

export function renkRadyoGrubuKur(kapsayici, renkIdleri, seciliRenk, renkBul, secildiginde) {
  const odakVardi = kapsayici.contains(document.activeElement);
  while (kapsayici.firstChild) {
    kapsayici.removeChild(kapsayici.firstChild);
  }

  const dugmeler = renkIdleri.map((renkId, dizin) => {
    const renk = renkBul(renkId) || { ad: renkId, hex: '#141112' };
    const secili = renkId === seciliRenk;
    const dugme = document.createElement('button');
    dugme.type = 'button';
    dugme.className = 'renk-dugme';
    dugme.setAttribute('role', 'radio');
    dugme.setAttribute('aria-checked', secili ? 'true' : 'false');
    dugme.setAttribute('aria-label', renk.ad);
    dugme.title = renk.ad;
    dugme.tabIndex = secili ? 0 : -1;
    dugme.dataset.renk = renkId;

    const ic = document.createElement('span');
    ic.className = 'renk-dugme-ic';
    renkKaresiBoya(ic, renk);
    dugme.appendChild(ic);

    dugme.addEventListener('click', () => {
      secildiginde(renkId);
    });

    dugme.addEventListener('keydown', (e) => {
      let yeniDizin = -1;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        yeniDizin = (dizin + 1) % renkIdleri.length;
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        yeniDizin = (dizin - 1 + renkIdleri.length) % renkIdleri.length;
      }
      if (yeniDizin !== -1) {
        e.preventDefault();
        const hedefId = renkIdleri[yeniDizin];
        secildiginde(hedefId);
        const yeniDugme = kapsayici.querySelector(`[data-renk="${hedefId}"]`);
        yeniDugme?.focus();
      }
    });

    kapsayici.appendChild(dugme);
    return dugme;
  });

  if (dugmeler.length > 0 && !dugmeler.some((d) => d.tabIndex === 0)) {
    dugmeler[0].tabIndex = 0;
  }
  if (odakVardi) dugmeler.find((d) => d.tabIndex === 0)?.focus({ preventScroll: true });
}

export function gezinmeKur({ kaydirma, azHareket }) {
  kurTaktil();
  const menuDugme = document.getElementById('menu-dugme');
  const anaGezinme = document.getElementById('ana-gezinme');
  const ustKoliDugme = document.getElementById('ust-koli-dugme');
  const altKoliDugme = document.querySelector('.alt-koli-dugme');
  const sayiAlanlari = document.querySelectorAll('[data-koli-sayi]');
  const whatsappBaglantilari = document.querySelectorAll('[data-whatsapp-baglanti]');

  // İletişim verilerini AYAR sabitinden eşitle
  const telEl = document.getElementById('iletisim-telefon');
  const adresEl = document.getElementById('iletisim-adres');
  const haritaEl = document.getElementById('iletisim-harita');
  const tgEl = document.getElementById('iletisim-telegram');
  const igEl = document.getElementById('iletisim-instagram');
  const koliTgEl = document.getElementById('koli-telegram');

  if (telEl) {
    telEl.href = `tel:+${AYAR.telefon}`;
    const maskeIc = telEl.querySelector('.maske-ic');
    if (maskeIc) maskeIc.textContent = AYAR.telefonYazi;
    else telEl.textContent = AYAR.telefonYazi;
  }
  if (adresEl) adresEl.textContent = AYAR.adres;
  if (haritaEl) haritaEl.href = AYAR.harita;
  if (tgEl) tgEl.href = AYAR.telegram;
  if (koliTgEl) koliTgEl.href = AYAR.telegram;
  if (igEl) igEl.href = AYAR.instagram;

  let menuAcik = false;

  function menuDurumuAyarla(acik, odagiGeriVer = false) {
    if (!menuDugme || !anaGezinme) return;
    menuAcik = acik;
    menuDugme.setAttribute('aria-expanded', acik ? 'true' : 'false');
    menuDugme.textContent = acik ? 'Kapat' : 'Menü';
    anaGezinme.classList.toggle('acik', acik);
    if (acik) {
      const ilkBaglanti = anaGezinme.querySelector('a');
      ilkBaglanti?.focus();
    } else if (odagiGeriVer) {
      menuDugme.focus();
    }
  }

  menuDugme?.addEventListener('click', () => {
    menuDurumuAyarla(!menuAcik, menuAcik);
  });

  document.addEventListener('keydown', (e) => {
    if (!menuAcik) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      menuDurumuAyarla(false, true);
      return;
    }
    if (e.key === 'Tab' && anaGezinme && menuDugme) {
      const odaklanabilir = [...anaGezinme.querySelectorAll('a'), menuDugme];
      const ilk = odaklanabilir[0];
      const son = odaklanabilir[odaklanabilir.length - 1];
      if (e.shiftKey && document.activeElement === ilk) {
        e.preventDefault();
        son.focus();
      } else if (!e.shiftKey && document.activeElement === son) {
        e.preventDefault();
        ilk.focus();
      }
    }
  });

  document.addEventListener('click', (e) => {
    if (!menuAcik || !anaGezinme || !menuDugme) return;
    if (!anaGezinme.contains(e.target) && !menuDugme.contains(e.target)) {
      menuDurumuAyarla(false, false);
    }
  });

  const menuEsik = window.matchMedia('(max-width: 1100px)');
  const menuEsikDegisti = (e) => {
    if (menuAcik && !e.matches) {
      menuDurumuAyarla(false, false);
    }
  };
  if (typeof menuEsik.addEventListener === 'function') {
    menuEsik.addEventListener('change', menuEsikDegisti);
  } else if (typeof menuEsik.addListener === 'function') {
    menuEsik.addListener(menuEsikDegisti);
  }

  // Çapa bağlantıları ve veri-hedef düğmeleri (çok-görünümlü yönlendirme ile uyumlu)
  document.addEventListener('click', (e) => {
    const tetik = e.target.closest('a[href^="#"], [data-hedef^="#"]');
    if (!tetik || tetik.hasAttribute('data-git')) return;
    const capa = tetik.getAttribute('data-hedef') || tetik.getAttribute('href');
    if (!capa || capa === '#') return;
    const harita = {
      '#vitrin': 'aski',
      '#aski': 'aski',
      '#duvar': 'katalog',
      '#katalog': 'katalog',
      '#toptan': 'toptan',
      '#kombin': 'kombin',
      '#koli': 'siparis',
      '#iletisim': 'siparis',
      '#siparis': 'siparis',
      '#ana-sayfa': 'ana-sayfa',
    };
    if (!Object.hasOwn(harita, capa) && !document.getElementById(capa.slice(1))) return;
    e.preventDefault();
    if (menuAcik) {
      menuDurumuAyarla(false, false);
    }
    kaydirma?.bolumeGit(capa);
  });

  function sicrat() {
    if (azHareket) return;
    [ustKoliDugme, altKoliDugme].forEach((el) => {
      if (!el) return;
      el.classList.remove('sicra');
      void el.offsetWidth;
      el.classList.add('sicra');
    });
  }

  function koliBaglantilariniGuncelle(koli, oncekiToplam = null) {
    const toplam = toplamSeri(koli);
    sayiAlanlari.forEach((el) => {
      el.textContent = String(toplam);
    });
    ustKoliDugme?.classList.toggle('dolu', toplam > 0);
    const adres = whatsappAdresi(koli);
    whatsappBaglantilari.forEach((a) => {
      a.href = adres;
    });
    if (oncekiToplam !== null && toplam > oncekiToplam) {
      sicrat();
    }
  }

  koliBaglantilariniGuncelle(depo.al().koli);
  depo.dinle((yeni, eski) => {
    if (yeni.koli !== eski.koli) {
      koliBaglantilariniGuncelle(yeni.koli, toplamSeri(eski.koli));
    }
  });
}
