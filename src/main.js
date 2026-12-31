import '@fontsource-variable/sofia-sans-extra-condensed/wght.css';
import '@fontsource-variable/sofia-sans/wght.css';
import './stil/temel.css';
import './stil/acilis.css';
import './stil/aski.css';
import './stil/bolumler.css';
import './stil/duvar.css';
import './stil/toptan.css';

import { KATALOG } from './urunler.js';
import { depo } from './depo.js';
import { dilBaslat, dilAyarla, t } from './i18n.js';
import { renkAdi, urunAdi } from './urunDil.js';
import { kurTaktil } from './arayuz/taktil.js';
import { yonlendirmeKur } from './arayuz/yonlendirme.js';
import { gezinmeKur } from './arayuz/gezinme.js';
import { askiKatalogKur } from './arayuz/askiKatalog.js';
import { koliPaneliKur } from './arayuz/koliPaneli.js';
import { koliBandiGoster } from './arayuz/koliBandi.js';
import { kolileriBirlestir, koliAyni } from './kaliciKoli.js';
import { gecerliKaynak } from './kaynak.js';
import { birKez } from './tembel.js';
import {
  fisLinkiCoz,
  fisLinkindenAliciOku,
  fisLinkindenNoOku,
  toplamSeri,
} from './siparis.js';

const azHareket = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const olcumIstendi = new URLSearchParams(window.location.search).has('olcum');

let sahne = null;
let yonlendirme = null;

function webglVar() {
  if (typeof document === 'undefined') return false;
  try {
    const tuvalEl = document.createElement('canvas');
    const gl = tuvalEl.getContext('webgl2') || tuvalEl.getContext('webgl');
    if (!gl) return false;
    const eklenti = gl.getExtension('WEBGL_lose_context');
    if (eklenti) eklenti.loseContext();
    return true;
  } catch {
    return false;
  }
}

function sahneAl() {
  return sahne;
}

function yedekUrunListesiniKur() {
  const listeEl = document.getElementById('vitrin-urun-izgara');
  if (!listeEl) return;
  while (listeEl.firstChild) {
    listeEl.removeChild(listeEl.firstChild);
  }
  const frag = document.createDocumentFragment();
  for (const u of KATALOG.slice(0, 12)) {
    const li = document.createElement('li');

    const baslik = document.createElement('strong');
    baslik.textContent = `${u.kod}, ${urunAdi(u)}`;

    const renkler = document.createElement('span');
    renkler.textContent = u.renkler.map((rId) => renkAdi(rId)).join(', ');

    const link = document.createElement('a');
    link.href = u.kanal;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = t('genel.kanaldaGor');

    li.appendChild(baslik);
    li.appendChild(renkler);
    li.appendChild(link);
    frag.appendChild(li);
  }
  listeEl.appendChild(frag);
}

function sahnesizModaGec() {
  if (sahne) {
    try {
      sahne.dur();
    } catch {
      // yoksay
    }
    sahne = null;
  }
  const railYuklemeEl = document.getElementById('rail-yukleme-isaret');
  if (railYuklemeEl) railYuklemeEl.hidden = true;
  document.body.classList.add('sahnesiz');
  yonlendirme?.sahneEsitle();
}

function depoSahneBagla(aktifSahne) {
  const ilk = depo.al();
  const ilkGorunum = ilk.gorunum === 'raf' ? 'raf' : 'aski';
  aktifSahne.setKombin(ilk.ust, ilk.alt);
  aktifSahne.setGorunum(ilkGorunum);
  aktifSahne.setSeri(ilk.seri);
  aktifSahne.setKoli(ilk.koli);

  depo.dinle((yeni, eski) => {
    if (!sahne) return;
    if (
      yeni.ust?.id !== eski.ust?.id ||
      yeni.ust?.renk !== eski.ust?.renk ||
      yeni.alt?.id !== eski.alt?.id ||
      yeni.alt?.renk !== eski.alt?.renk
    ) {
      sahne.setKombin(yeni.ust, yeni.alt);
    }
    if (yeni.gorunum !== eski.gorunum) {
      sahne.setGorunum(yeni.gorunum === 'raf' ? 'raf' : 'aski');
    }
    if (yeni.seri !== eski.seri) {
      sahne.setSeri(yeni.seri);
    }
    if (yeni.koli !== eski.koli) {
      sahne.setKoli(yeni.koli);
    }
  });
}

function olcumKutusuKur(aktifSahne) {
  window.__sahne = aktifSahne;
  const kutu = document.createElement('output');
  kutu.className = 'olcum-kutu';
  kutu.setAttribute('aria-live', 'off');
  document.body.appendChild(kutu);

  function guncelle() {
    if (!sahne || typeof sahne.istatistik !== 'function') return;
    const ist = sahne.istatistik();
    if (!ist) return;
    const dpr = Number(ist.dpr || 0).toFixed(2);
    const parcalar = [
      `FPS ${Math.round(ist.fps || 0)}`,
      `DPR ${dpr}`,
      `Çizim ${ist.cizim ?? 0}`,
      `Görünüm ${yonlendirme?.aktifGorunum() || '-'}`,
    ];
    if (ist.ucgen != null) parcalar.push(`Üçgen ${ist.ucgen}`);
    if (ist.mod) parcalar.push(`Mod ${ist.mod}`);
    kutu.textContent = parcalar.join(', ');
  }

  guncelle();
  setInterval(guncelle, 400);
}

// Toptan masası burada yok: 3D orada yalnız "Paleti 3D gör" ile yüklenir.
const UCD_GORUNUMLER = new Set(['aski', 'kombin']);

const GORUNUM_I18N_ANAHTAR = {
  'ana-sayfa': 'nav.ana',
  katalog: 'nav.katalog',
  aski: 'nav.aski',
  toptan: 'nav.toptan',
  kombin: 'nav.kombin',
  siparis: 'nav.siparis',
};

const HASH_GORUNUM_ESLEME = {
  'ana-sayfa': 'ana-sayfa',
  ana: 'ana-sayfa',
  anasayfa: 'ana-sayfa',
  katalog: 'katalog',
  duvar: 'katalog',
  aski: 'aski',
  vitrin: 'aski',
  toptan: 'toptan',
  kombin: 'kombin',
  siparis: 'siparis',
  koli: 'siparis',
  iletisim: 'siparis',
};

function sorguluHashGorunumu(hash = window.location.hash) {
  if (!hash || !hash.includes('?')) return null;
  const taban = String(hash).replace(/^#/, '').split('?')[0].trim().toLowerCase();
  return HASH_GORUNUM_ESLEME[taban] || null;
}

function dilSeciciKur() {
  const aktifDil = dilBaslat();
  const dugmeler = document.querySelectorAll('.dil-dugme[data-dil]');
  dugmeler.forEach((btn) => {
    const aktif = btn.dataset.dil === aktifDil;
    btn.classList.toggle('aktif', aktif);
    btn.setAttribute('aria-pressed', String(aktif));
    btn.addEventListener('click', () => {
      if (btn.dataset.dil) dilAyarla(btn.dataset.dil);
    });
  });
}

function ustNavDurumEsitle(viewId) {
  const ustGorunumAdEl = document.getElementById('ust-gorunum-ad');
  if (ustGorunumAdEl) {
    const anahtar = GORUNUM_I18N_ANAHTAR[viewId] || 'nav.ana';
    ustGorunumAdEl.setAttribute('data-i18n', anahtar);
    ustGorunumAdEl.textContent = t(anahtar);
  }
  document.querySelectorAll('.ust-hizli-link[data-git]').forEach((link) => {
    const aktif = link.dataset.git === viewId;
    link.classList.toggle('aktif', aktif);
    if (aktif) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}

async function baslat() {
  gecerliKaynak();
  dilSeciciKur();
  kurTaktil();

  const sorguluIlkGorunum = sorguluHashGorunumu();
  let sahneYuklemeSozu = null;
  let sahneKaliciHata = false;
  let bekleyenDetay = null;
  const tuval = document.getElementById('sahne');
  const railYuklemeEl = document.getElementById('rail-yukleme-isaret');

  const askiKatalog = askiKatalogKur({ sahneAl });

  function sahneyiHazirla() {
    if (sahne) return Promise.resolve(sahne);
    if (sahneYuklemeSozu) return sahneYuklemeSozu;
    if (sahneKaliciHata) return Promise.resolve(null);
    if (!tuval || !webglVar()) {
      sahneKaliciHata = true;
      sahnesizModaGec();
      return Promise.resolve(null);
    }

    if (railYuklemeEl) railYuklemeEl.hidden = false;

    const aktifYukleme = (async () => {
      try {
        const [askidaModul] = await Promise.all([
          import('./sahne/askida.js'),
          Promise.race([
            document.fonts?.load("800 38px 'Sofia Sans Extra Condensed Variable'", 'COLLECTION'),
            new Promise((coz) => setTimeout(coz, 1500)),
          ]).catch(() => {}),
        ]);

        const { AskidaSahne } = askidaModul || {};
        if (typeof AskidaSahne !== 'function') {
          throw new Error('3D sahne modülü yüklenemedi.');
        }

        const yeniSahne = new AskidaSahne(tuval, {
          azHareket,
          katalog: KATALOG,
          callbacks: askiKatalog.callbacks,
        });
        await yeniSahne.yukle(() => {});
        sahne = yeniSahne;
        document.body.classList.remove('sahnesiz');
        depoSahneBagla(sahne);
        sahne.basla();
        yonlendirme?.sahneEsitle();

        if (bekleyenDetay) {
          const { urunId, renkId } = bekleyenDetay;
          bekleyenDetay = null;
          if (yonlendirme?.aktifGorunum() === 'aski') {
            askiKatalog.detayaGir(urunId, renkId);
          }
        }

        if (olcumIstendi) {
          olcumKutusuKur(sahne);
        }
        return sahne;
      } catch (err) {
        console.error(err);
        sahneYuklemeSozu = null;
        sahnesizModaGec();
        return null;
      } finally {
        if (railYuklemeEl && !sahne) {
          railYuklemeEl.hidden = true;
        }
      }
    })();

    sahneYuklemeSozu = aktifYukleme;
    return aktifYukleme;
  }

  // Katalog, toptan masası ve kombin yalnız ilk açıldıklarında yüklenir ve bir kez kurulur.
  const duvariKur = birKez(async () => {
    const { duvarKur } = await import('./arayuz/duvar.js');
    return duvarKur({
      kaydirma: yonlendirme,
      askidaGoster,
      toptanaGit: () => yonlendirme.git('toptan'),
    });
  });
  const BOLUM_KURUCULARI = {
    katalog: duvariKur,
    toptan: birKez(async () => {
      const { toptanKur } = await import('./arayuz/toptanMasasi.js');
      return toptanKur({
        sahneyiHazirla,
        paletAyarla: yonlendirme.paletAyarla,
        azHareket,
        askidaGoster,
      });
    }),
    kombin: birKez(async () => {
      const { kombinKur } = await import('./arayuz/kombin.js');
      return kombinKur();
    }),
  };

  async function bolumuKur(ad, sonra = null) {
    const kur = BOLUM_KURUCULARI[ad];
    if (!kur) return;
    const bolumEl = document.querySelector(`[data-sayfa="${ad}"]`);
    bolumEl?.setAttribute('aria-busy', 'true');
    try {
      const arayuz = await kur();
      sonra?.(arayuz);
    } catch (err) {
      console.error(err);
      koliBandiGoster({
        metin: t('genel.yuklenemedi'),
        eylemler: [
          { ad: t('genel.yenidenDene'), ana: true, calistir: () => bolumuKur(ad, sonra) },
        ],
      });
    } finally {
      bolumEl?.removeAttribute('aria-busy');
    }
  }

  function askidaGoster(urunId, renkId) {
    yonlendirme.git('aski');
    if (sahne) {
      askiKatalog.detayaGir(urunId, renkId);
    } else {
      bekleyenDetay = { urunId, renkId };
      sahneyiHazirla();
    }
  }

  yonlendirme = yonlendirmeKur({
    sahneAl,
    azHareket,
    onViewChange: ({ simdiki }) => {
      ustNavDurumEsitle(simdiki);
      if (simdiki !== 'aski' && bekleyenDetay) {
        bekleyenDetay = null;
      }
      if (UCD_GORUNUMLER.has(simdiki)) {
        sahneyiHazirla();
      }
      bolumuKur(simdiki);
    },
  });

  function koliModelSayisi(koli) {
    if (!Array.isArray(koli) || koli.length === 0) return 0;
    return new Set(koli.map((k) => k.id)).size;
  }

  function siparisAdresiniTemizle() {
    try {
      const yeniUrl = `${window.location.pathname}${window.location.search}#siparis`;
      window.history.replaceState(null, '', yeniUrl);
    } catch {
      // yoksay
    }
  }

  function aliciAlanlariniDoldur(alici) {
    if (!alici) return;
    const alanlar = [
      ['alici-firma', alici.firma || ''],
      ['alici-sehir', alici.sehir || ''],
      ['alici-teslimat', alici.teslimat || ''],
      ['alici-not', alici.not || ''],
    ];
    for (const [id, deger] of alanlar) {
      if (!deger) continue;
      const el = document.getElementById(id);
      if (el && !String(el.value || '').trim()) {
        el.value = deger;
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }
  }

  function fisLinkiniUygula(hash = window.location.hash) {
    const { koli: yuklenenKoli, dusen } = fisLinkiCoz(hash);
    if (dusen.length > 0) {
      const gorunen = dusen.slice(0, 5).join(', ') + (dusen.length > 5 ? '…' : '');
      koliBandiGoster({
        metin: t('koli.bant.linkEksik', { n: dusen.length, liste: gorunen }),
        eylemler: [{ ad: t('koli.bant.tamam'), ana: true, calistir: () => {} }],
      });
    }
    if (yuklenenKoli.length === 0) return false;

    const linkNo = fisLinkindenNoOku(hash);
    const yuklenenAlici = fisLinkindenAliciOku(hash);
    const mevcutKoli = depo.al().koli || [];

    if (mevcutKoli.length === 0) {
      aliciAlanlariniDoldur(yuklenenAlici);
      depo.yaz(linkNo ? { koli: yuklenenKoli, fisNo: linkNo } : { koli: yuklenenKoli });
      siparisAdresiniTemizle();
      return true;
    }

    if (koliAyni(mevcutKoli, yuklenenKoli)) {
      siparisAdresiniTemizle();
      return true;
    }

    const model = koliModelSayisi(yuklenenKoli);
    const seri = toplamSeri(yuklenenKoli);
    koliBandiGoster({
      metin: t('koli.bant.linkCakisma', { model, seri }),
      eylemler: [
        {
          ad: t('koli.bant.linkAc'),
          ana: true,
          calistir: () => {
            aliciAlanlariniDoldur(yuklenenAlici);
            depo.yaz(linkNo ? { koli: yuklenenKoli, fisNo: linkNo } : { koli: yuklenenKoli });
            siparisAdresiniTemizle();
          },
        },
        {
          ad: t('koli.bant.birlestir'),
          calistir: () => {
            aliciAlanlariniDoldur(yuklenenAlici);
            depo.yaz({ koli: kolileriBirlestir(depo.al().koli, yuklenenKoli) });
            siparisAdresiniTemizle();
          },
        },
        {
          ad: t('koli.bant.kolimiKoru'),
          calistir: () => {
            siparisAdresiniTemizle();
          },
        },
      ],
    });
    return true;
  }

  function yarimKoliBandiniKontrolEt() {
    const yarim = depo.yarim.oku();
    if (!yarim || !Array.isArray(yarim.koli) || yarim.koli.length === 0) return;

    const model = koliModelSayisi(yarim.koli);
    const seri = toplamSeri(yarim.koli);
    koliBandiGoster({
      metin: t('koli.bant.yarimMetin', { model, seri }),
      eylemler: [
        {
          ad: t('koli.bant.devamEt'),
          ana: true,
          calistir: () => {
            const mevcut = depo.al().koli || [];
            if (mevcut.length === 0) {
              depo.yaz(yarim.fisNo ? { koli: yarim.koli, fisNo: yarim.fisNo } : { koli: yarim.koli });
            } else {
              depo.yaz({ koli: kolileriBirlestir(mevcut, yarim.koli) });
            }
            depo.yarim.sil();
          },
        },
        {
          ad: t('koli.bant.temizle'),
          calistir: () => {
            depo.yarim.sil();
          },
        },
      ],
    });
  }

  fisLinkiniUygula(window.location.hash);
  yarimKoliBandiniKontrolEt();

  if (sorguluIlkGorunum && yonlendirme.aktifGorunum() !== sorguluIlkGorunum) {
    yonlendirme.git(sorguluIlkGorunum, { hashYaz: false });
  }
  ustNavDurumEsitle(yonlendirme.aktifGorunum());

  // #katalog?urun=KOD ve #siparis?fis=... gibi sorgulu hash'leri doğru görünüme yönlendir
  window.addEventListener('hashchange', () => {
    gecerliKaynak();
    fisLinkiniUygula(window.location.hash);
    const hedef = sorguluHashGorunumu();
    if (hedef && yonlendirme.aktifGorunum() !== hedef) {
      yonlendirme.git(hedef, { hashYaz: false });
    }
  });

  // Hero hızlı kategori bağlantıları -> Katalog'u ilgili kategoriyle önceden filtrele
  window.addEventListener('ncd:kategori', (e) => {
    const { kategoriId, viewId } = e.detail || {};
    if (viewId === 'katalog' && kategoriId) {
      bolumuKur('katalog', (katalog) => katalog.kategoriSec(kategoriId));
    }
  });

  // Dil değiştiğinde üst çubuktaki aktif görünüm adını ve yedek ürün listesini güncelle
  window.addEventListener('ncd:dil', () => {
    ustNavDurumEsitle(yonlendirme.aktifGorunum());
    yedekUrunListesiniKur();
  });

  gezinmeKur({ kaydirma: yonlendirme, azHareket });
  yedekUrunListesiniKur();

  bolumuKur(yonlendirme.aktifGorunum());

  // Kapaktaki kod araması katalog henüz kurulmadan gelirse önce kurar, sonra aynı formu işletir
  const kapakKodForm = document.getElementById('kapak-kod-form');
  let katalogHazir = false;
  kapakKodForm?.addEventListener('submit', (e) => {
    if (katalogHazir) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    bolumuKur('katalog', () => {
      katalogHazir = true;
      // Katalog zaten kuruluysa bu geri çağrı submit olayı sürerken çalışır; tarayıcı iç içe
      // göndermeyi yok saydığı için olay bitince gönderilir
      setTimeout(() => {
        // Katalog yüklenirken başka sayfaya geçen kullanıcı geri çekilmez
        if (yonlendirme.aktifGorunum() === 'ana-sayfa') kapakKodForm.requestSubmit();
      }, 0);
    });
  });
  koliPaneliKur();

  if (tuval) {
    const kayipYakala = (e) => {
      if (e && typeof e.preventDefault === 'function') e.preventDefault();
      document.body.classList.add('sahnesiz');
      yonlendirme?.sahneEsitle();
    };

    const geriGeldiYakala = () => {
      if (sahne) {
        document.body.classList.remove('sahnesiz');
        yonlendirme?.sahneEsitle();
      }
    };

    tuval.addEventListener('webglcontextlost', kayipYakala);
    tuval.addEventListener('webglcontextrestored', geriGeldiYakala);
    tuval.addEventListener('sahne:kayip', kayipYakala);
    window.addEventListener('sahne:kayip', kayipYakala);
    document.addEventListener('sahne:kayip', kayipYakala);
  }

  // Doğrudan 3D görünümle (#aski / #kombin) açıldıysa hemen 3D'yi yükle
  if (UCD_GORUNUMLER.has(yonlendirme.aktifGorunum())) {
    await sahneyiHazirla();
  }
}

baslat();
