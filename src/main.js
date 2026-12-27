import '@fontsource/cormorant-garamond/latin-400.css';
import '@fontsource/cormorant-garamond/latin-ext-400.css';
import '@fontsource/cormorant-garamond/latin-500.css';
import '@fontsource/cormorant-garamond/latin-ext-500.css';
import '@fontsource/cormorant-garamond/latin-600.css';
import '@fontsource/cormorant-garamond/latin-ext-600.css';
import '@fontsource-variable/sofia-sans-extra-condensed/wght.css';
import '@fontsource-variable/sofia-sans/wght.css';
import './stil/temel.css';
import './stil/acilis.css';
import './stil/aski.css';
import './stil/bolumler.css';
import './stil/duvar.css';
import './stil/toptan.css';

import { KATALOG, renkBul } from './urunler.js';
import { depo } from './depo.js';
import { AskidaSahne, webglVar } from './sahne/askida.js';
import { acilisKur } from './arayuz/acilis.js';
import { yonlendirmeKur, baslangicGorunumu } from './arayuz/yonlendirme.js';
import { gezinmeKur } from './arayuz/gezinme.js';
import { askiKatalogKur } from './arayuz/askiKatalog.js';
import { duvarKur } from './arayuz/duvar.js';
import { toptanKur } from './arayuz/toptanMasasi.js';
import { kombinKur } from './arayuz/kombin.js';
import { koliPaneliKur } from './arayuz/koliPaneli.js';

const azHareket = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const olcumIstendi = new URLSearchParams(window.location.search).has('olcum');

let sahne = null;
let yonlendirme = null;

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
    baslik.textContent = `${u.kod} · ${u.ad}`;

    const renkler = document.createElement('span');
    renkler.textContent = u.renkler.map((rId) => renkBul(rId)?.ad || rId).join(', ');

    const link = document.createElement('a');
    link.href = u.kanal;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = 'Kanalda gör';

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
    kutu.textContent = parcalar.join(' · ');
  }

  guncelle();
  setInterval(guncelle, 400);
}

const UCD_GORUNUMLER = new Set(['aski', 'toptan', 'kombin']);

async function baslat() {
  const ilkSayfa = baslangicGorunumu();
  const acilis = acilisKur({
    azHareket,
    anaSayfaMi: ilkSayfa === 'ana-sayfa',
  });

  let sahneYuklemeSozu = null;
  let bekleyenDetay = null;
  const tuval = document.getElementById('sahne');

  const askiKatalog = askiKatalogKur({ sahneAl });

  function sahneyiHazirla() {
    if (sahne) return Promise.resolve(sahne);
    if (sahneYuklemeSozu) return sahneYuklemeSozu;
    if (!tuval || !webglVar()) {
      sahnesizModaGec();
      return Promise.resolve(null);
    }

    sahneYuklemeSozu = (async () => {
      try {
        await Promise.race([
          document.fonts?.load("800 38px 'Sofia Sans Extra Condensed Variable'", 'COLLECTION'),
          new Promise((coz) => setTimeout(coz, 1500)),
        ]).catch(() => {});

        const yeniSahne = new AskidaSahne(tuval, {
          azHareket,
          katalog: KATALOG,
          callbacks: askiKatalog.callbacks,
        });
        await yeniSahne.yukle((ilerleme) => {
          acilis.ilerlemeYaz(ilerleme);
        });
        sahne = yeniSahne;
        depoSahneBagla(sahne);
        sahne.basla();
        yonlendirme.sahneEsitle();

        if (bekleyenDetay) {
          const { urunId, renkId } = bekleyenDetay;
          bekleyenDetay = null;
          askiKatalog.detayaGir(urunId, renkId);
        }

        if (olcumIstendi) {
          olcumKutusuKur(sahne);
        }
        return sahne;
      } catch (err) {
        console.error(err);
        sahnesizModaGec();
        return null;
      }
    })();

    return sahneYuklemeSozu;
  }

  yonlendirme = yonlendirmeKur({
    sahneAl,
    azHareket,
    onViewChange: ({ simdiki }) => {
      if (UCD_GORUNUMLER.has(simdiki)) {
        sahneyiHazirla();
      }
    },
  });
  gezinmeKur({ kaydirma: yonlendirme, azHareket });
  yedekUrunListesiniKur();

  const askidaGoster = (urunId, renkId) => {
    yonlendirme.git('aski');
    if (sahne) {
      askiKatalog.detayaGir(urunId, renkId);
    } else {
      bekleyenDetay = { urunId, renkId };
      sahneyiHazirla();
    }
  };
  duvarKur({
    kaydirma: yonlendirme,
    askidaGoster,
    toptanaGit: () => yonlendirme.git('toptan'),
  });
  toptanKur({ sahneAl, azHareket, askidaGoster });
  kombinKur();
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

  // Açılış dizisini hemen başlat — Ana Sayfa'da 3D WebGL ana iş parçacığını bloke etmez (iOS akıcı açılır)
  await acilis.oynat();

  if (!tuval || !webglVar()) {
    sahnesizModaGec();
    return;
  }

  // Doğrudan 3D görünümle (#aski / #toptan / #kombin) açıldıysa hemen 3D'yi yükle
  if (UCD_GORUNUMLER.has(yonlendirme.aktifGorunum())) {
    await sahneyiHazirla();
  }
}

baslat();
