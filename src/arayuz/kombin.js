import { URUNLER, urunBul, renkBul } from '../urunler.js';
import { depo } from '../depo.js';
import { koliEkle } from '../siparis.js';
import { renkRadyoGrubuKur } from './gezinme.js';
import { t } from '../i18n.js';
import { renkAdi, urunAdi } from '../urunDil.js';

const UYUMLU_CIFTLER = [
  ['bordo', 'siyah'],
  ['bordo', 'beyaz'],
  ['bordo', 'tas'],
  ['bordo', 'bej'],
  ['bordo', 'grimelanj'],
  ['bordo', 'antrasit'],
  ['kirmizi', 'siyah'],
  ['kirmizi', 'beyaz'],
  ['kirmizi', 'lacivert'],
  ['kirmizi', 'antrasit'],
  ['tas', 'siyah'],
  ['tas', 'kahve'],
  ['tas', 'lacivert'],
  ['tas', 'antrasit'],
  ['tas', 'bordo'],
  ['bej', 'siyah'],
  ['bej', 'kahve'],
  ['bej', 'lacivert'],
  ['beyaz', 'siyah'],
  ['beyaz', 'lacivert'],
  ['beyaz', 'kahve'],
  ['beyaz', 'antrasit'],
  ['beyaz', 'grimelanj'],
  ['beyaz', 'tas'],
  ['grimelanj', 'siyah'],
  ['grimelanj', 'lacivert'],
  ['grimelanj', 'antrasit'],
  ['grimelanj', 'kahve'],
  ['gri', 'siyah'],
  ['gri', 'lacivert'],
  ['gri', 'antrasit'],
  ['antrasit', 'siyah'],
  ['antrasit', 'kahve'],
  ['lacivert', 'siyah'],
  ['lacivert', 'kahve'],
  ['kahve', 'siyah'],
];

function ciftUyumluMu(r1, r2) {
  if (r1 === r2 && r1 === 'siyah') return true;
  return UYUMLU_CIFTLER.some(([a, b]) => (a === r1 && b === r2) || (a === r2 && b === r1));
}

export function kombinKur() {
  const ustler = URUNLER.filter((u) => u.tur === 'ust');
  const altlar = URUNLER.filter((u) => u.tur === 'alt');

  const ustOnceki = document.getElementById('ust-onceki');
  const ustSonraki = document.getElementById('ust-sonraki');
  const ustAdEl = document.getElementById('kombin-ust-ad');
  const ustRenkAdEl = document.getElementById('kombin-ust-renk-ad');
  const ustRenklerEl = document.getElementById('kombin-ust-renkler');

  const altOnceki = document.getElementById('alt-onceki');
  const altSonraki = document.getElementById('alt-sonraki');
  const altAdEl = document.getElementById('kombin-alt-ad');
  const altRenkAdEl = document.getElementById('kombin-alt-renk-ad');
  const altRenklerEl = document.getElementById('kombin-alt-renkler');

  const karistirDugme = document.getElementById('kombin-karistir');
  const askiDugme = document.getElementById('gorunum-aski');
  const rafDugme = document.getElementById('gorunum-raf');
  const seriKaydirici = document.getElementById('kombin-seri-kaydirici');
  const seriDegerEl = document.getElementById('kombin-seri-deger');
  const kombinEkleDugme = document.getElementById('kombin-ekle');

  let ekleZamanlayici = null;

  function parcaKaydir(liste, mevcutSecim, adim) {
    const dizin = Math.max(0, liste.findIndex((u) => u.id === mevcutSecim.id));
    const hedef = liste[(dizin + adim + liste.length) % liste.length];
    const renk = hedef.renkler.includes(mevcutSecim.renk) ? mevcutSecim.renk : hedef.renkler[0];
    return { id: hedef.id, renk };
  }

  ustOnceki?.addEventListener('click', () => {
    depo.yaz({ ust: parcaKaydir(ustler, depo.al().ust, -1) });
  });

  ustSonraki?.addEventListener('click', () => {
    depo.yaz({ ust: parcaKaydir(ustler, depo.al().ust, 1) });
  });

  altOnceki?.addEventListener('click', () => {
    depo.yaz({ alt: parcaKaydir(altlar, depo.al().alt, -1) });
  });

  altSonraki?.addEventListener('click', () => {
    depo.yaz({ alt: parcaKaydir(altlar, depo.al().alt, 1) });
  });

  karistirDugme?.addEventListener('click', () => {
    const mevcut = depo.al();
    const adaylar = [];
    ustler.forEach((u) => {
      altlar.forEach((a) => {
        u.renkler.forEach((ur) => {
          a.renkler.forEach((ar) => {
            const ayni =
              u.id === mevcut.ust.id &&
              a.id === mevcut.alt.id &&
              ur === mevcut.ust.renk &&
              ar === mevcut.alt.renk;
            if (!ayni && ciftUyumluMu(ur, ar)) {
              adaylar.push({
                ust: { id: u.id, renk: ur },
                alt: { id: a.id, renk: ar },
              });
            }
          });
        });
      });
    });

    if (adaylar.length > 0) {
      const secilen = adaylar[Math.floor(Math.random() * adaylar.length)];
      depo.yaz(secilen);
    }
  });

  askiDugme?.addEventListener('click', () => {
    depo.yaz({ gorunum: 'aski' });
  });

  rafDugme?.addEventListener('click', () => {
    depo.yaz({ gorunum: 'raf' });
  });

  seriKaydirici?.addEventListener('input', () => {
    const deger = Math.max(1, Math.min(8, Number.parseInt(seriKaydirici.value, 10) || 3));
    depo.yaz({ seri: deger });
  });

  kombinEkleDugme?.addEventListener('click', () => {
    const { ust, alt, seri, koli } = depo.al();
    const adet = Math.max(1, Math.min(8, Number(seri) || 1));
    let yeniKoli = koliEkle(koli, { id: ust.id, renk: ust.renk, seri: adet });
    yeniKoli = koliEkle(yeniKoli, { id: alt.id, renk: alt.renk, seri: adet });
    depo.yaz({ koli: yeniKoli });

    kombinEkleDugme.textContent = t('katalog.eklendi');
    if (ekleZamanlayici) clearTimeout(ekleZamanlayici);
    ekleZamanlayici = setTimeout(() => {
      kombinEkleDugme.textContent = t('kombin.koliyeEkle');
      ekleZamanlayici = null;
    }, 1400);
  });

  function ciz(durum) {
    const ustUrun = urunBul(durum.ust?.id) || ustler[0];
    const altUrun = urunBul(durum.alt?.id) || altlar[0];
    const ustRenk = ustUrun.renkler.includes(durum.ust?.renk) ? durum.ust.renk : ustUrun.renkler[0];
    const altRenk = altUrun.renkler.includes(durum.alt?.renk) ? durum.alt.renk : altUrun.renkler[0];

    if (ustAdEl) ustAdEl.textContent = urunAdi(ustUrun);
    if (ustRenkAdEl) ustRenkAdEl.textContent = renkAdi(ustRenk);
    if (ustRenklerEl) {
      renkRadyoGrubuKur(ustRenklerEl, ustUrun.renkler, ustRenk, renkBul, (yeniRenk) => {
        depo.yaz({ ust: { id: ustUrun.id, renk: yeniRenk } });
      });
    }

    if (altAdEl) altAdEl.textContent = urunAdi(altUrun);
    if (altRenkAdEl) altRenkAdEl.textContent = renkAdi(altRenk);
    if (altRenklerEl) {
      renkRadyoGrubuKur(altRenklerEl, altUrun.renkler, altRenk, renkBul, (yeniRenk) => {
        depo.yaz({ alt: { id: altUrun.id, renk: yeniRenk } });
      });
    }

    const rafta = durum.gorunum === 'raf';
    askiDugme?.setAttribute('aria-pressed', rafta ? 'false' : 'true');
    rafDugme?.setAttribute('aria-pressed', rafta ? 'true' : 'false');

    const seri = Math.max(1, Math.min(8, Number(durum.seri) || 3));
    if (seriKaydirici) seriKaydirici.value = String(seri);
    if (seriDegerEl) seriDegerEl.textContent = t('katalog.seriAdet', { n: seri });
  }

  ciz(depo.al());
  window.addEventListener('ncd:dil', () => ciz(depo.al()));
  depo.dinle((yeni, eski) => {
    if (
      yeni.ust !== eski.ust ||
      yeni.alt !== eski.alt ||
      yeni.gorunum !== eski.gorunum ||
      yeni.seri !== eski.seri
    ) {
      ciz(yeni);
    }
  });
}
