import { KATALOG, KATEGORILER, urunBul, renkBul } from '../urunler.js';
import { depo } from '../depo.js';
import { koliEkle, koliSeri, koliSil } from '../siparis.js';
import { seriParca, seriEkran, koliOzeti, DUKKAN_TIPLERI, dukkanDoldur } from '../toptan.js';
import { renkKaresiBoya } from './gezinme.js';
import { t } from '../i18n.js';
import { kategoriAdi, renkAdi, urunAdi } from '../urunDil.js';
import { urunSkoru } from '../arama.js';

const BASE = import.meta.env.BASE_URL || '/';
const ASKI_MIN = 12;
const ASKI_MAX = 600;
const ASKI_ADIM = 6;
const ASKI_CIZGI_SAYISI = 120;
// Dik ekranda sahne paleti ortalar ve tablonun altında kalır; sütun yalnız yatay geniş ekranda açılır.
const PALET_EKRANI = '(min-width: 1024px) and (min-aspect-ratio: 17/20)';
const BIRIM_ANAHTARLARI = {
  seri: 'toptan.seriBirim',
  parca: 'toptan.parcaBirim',
  model: 'toptan.modelBirim',
};

function hexParcala(hex) {
  const temiz = String(hex || '#141112').replace('#', '');
  if (temiz.length !== 6) return [20, 17, 18];
  const r = Number.parseInt(temiz.slice(0, 2), 16);
  const g = Number.parseInt(temiz.slice(2, 4), 16);
  const b = Number.parseInt(temiz.slice(4, 6), 16);
  if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) return [20, 17, 18];
  return [r, g, b];
}

function goreceliParlaklik(hex) {
  const [r, g, b] = hexParcala(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function kontrastMetinRengi(hex) {
  const lum = goreceliParlaklik(hex);
  const koyuKontrast = (lum + 0.05) / (0.008 + 0.05);
  const acikKontrast = (0.88 + 0.05) / (lum + 0.05);
  return koyuKontrast >= acikKontrast ? '#141112' : '#F3F0EC';
}

function askiKirp(deger) {
  const sayi = Number.parseInt(String(deger), 10);
  if (!Number.isFinite(sayi)) return 120;
  const sinirli = Math.max(ASKI_MIN, Math.min(ASKI_MAX, sayi));
  return Math.round(sinirli / ASKI_ADIM) * ASKI_ADIM;
}

function koliDegeriAyarla(urunId, renkId, yeniSeri) {
  const hedef = Math.max(0, Math.min(99, Math.trunc(Number(yeniSeri) || 0)));
  let koli = depo.al().koli;
  const varMi = koli.some((k) => k.id === urunId && k.renk === renkId);
  if (hedef <= 0) {
    if (varMi) koli = koliSil(koli, urunId, renkId);
  } else if (varMi) {
    koli = koliSeri(koli, urunId, renkId, hedef);
  } else {
    koli = koliEkle(koli, { id: urunId, renk: renkId, seri: hedef });
  }
  depo.yaz({ koli });
}

export function toptanKur({
  sahneyiHazirla = async () => null,
  paletAyarla = () => {},
  azHareket = false,
  askidaGoster = null,
} = {}) {
  const sekmeTablo = document.getElementById('toptan-sekme-tablo');
  const sekmeDoldur = document.getElementById('toptan-sekme-doldur');
  const panelTablo = document.getElementById('toptan-panel-tablo');
  const panelDoldur = document.getElementById('toptan-panel-doldur');

  const kategoriEl = document.getElementById('toptan-kategoriler');
  const aramaEl = document.getElementById('toptan-ara');
  const tabloGovde = document.getElementById('toptan-tablo-govde');
  const sahneSeriEl = document.getElementById('toptan-sahne-seri');
  const sahneParcaEl = document.getElementById('toptan-sahne-parca');
  const duzenEl = document.querySelector('#toptan .toptan-duzen');
  const paletDugme = document.getElementById('toptan-palet-dugme');
  const paletDurumEl = document.getElementById('toptan-palet-durum');

  const askiGirdi = document.getElementById('doldur-aski-girdi');
  const askiKaydirici = document.getElementById('doldur-aski-kaydirici');
  const askiSiraEl = document.getElementById('doldur-aski-sira');
  const tiplerEl = document.getElementById('doldur-tipler');
  const doldurOzetEl = document.getElementById('doldur-ozet');
  const doldurSeritEl = document.getElementById('doldur-serit');
  const baskaDugme = document.getElementById('doldur-baska');
  const koyDugme = document.getElementById('doldur-koy');
  const ekleDugme = document.getElementById('doldur-ekle');

  const seriSayiEl = document.getElementById('toptan-seri-sayi');
  const parcaSayiEl = document.getElementById('toptan-parca-sayi');
  const modelSayiEl = document.getElementById('toptan-model-sayi');
  const bedenGrafikEl = document.getElementById('toptan-beden-grafik');
  const temizleDugme = document.getElementById('toptan-temizle');

  if (!tabloGovde) return;

  let aktifKategori = 'tumu';
  let aramaMetni = '';
  let aktifTip = DUKKAN_TIPLERI[0]?.id || 'karisik';
  let askiAdet = 120;
  let tohum = 1;
  let sonOneri = null;

  let temizleOnayBekliyor = false;
  let temizleZamanlayici = null;

  const hucreKayitlari = new Map();
  const satirParcaKayitlari = new Map();
  const mevcutDegerler = new Map();

  // Sayı sayma animasyonu (0.35 sn)
  const sayacDurum = {
    seri: { gosterilen: 0, hedef: 0, raf: 0 },
    parca: { gosterilen: 0, hedef: 0, raf: 0 },
    urun: { gosterilen: 0, hedef: 0, raf: 0 },
  };

  function sayiCanlandir(anahtar, el, yeniHedef) {
    if (!el) return;
    const d = sayacDurum[anahtar];
    const hedef = Math.max(0, Math.round(Number(yeniHedef) || 0));
    if (d.hedef === hedef && el.textContent === String(hedef)) return;
    d.hedef = hedef;

    if (d.raf) {
      cancelAnimationFrame(d.raf);
      d.raf = 0;
    }

    if (azHareket) {
      d.gosterilen = hedef;
      el.textContent = String(hedef);
      return;
    }

    const baslangic = d.gosterilen;
    const sure = 350;
    const t0 = performance.now();

    function adim(simdi) {
      const p = Math.min(1, (simdi - t0) / sure);
      const e = 1 - (1 - p) ** 3;
      const deger = Math.round(baslangic + (hedef - baslangic) * e);
      d.gosterilen = deger;
      el.textContent = String(deger);
      if (p < 1) {
        d.raf = requestAnimationFrame(adim);
      } else {
        d.raf = 0;
      }
    }

    d.raf = requestAnimationFrame(adim);
  }

  // Sekme yönetimi
  function sekmeAc(hedef, odakla = false) {
    const tabloAcik = hedef === 'tablo';
    if (sekmeTablo) {
      sekmeTablo.setAttribute('aria-selected', tabloAcik ? 'true' : 'false');
      sekmeTablo.tabIndex = tabloAcik ? 0 : -1;
    }
    if (sekmeDoldur) {
      sekmeDoldur.setAttribute('aria-selected', tabloAcik ? 'false' : 'true');
      sekmeDoldur.tabIndex = tabloAcik ? -1 : 0;
    }
    if (panelTablo) panelTablo.hidden = !tabloAcik;
    if (panelDoldur) panelDoldur.hidden = tabloAcik;
    if (odakla) {
      (tabloAcik ? sekmeTablo : sekmeDoldur)?.focus();
    }
  }

  sekmeTablo?.addEventListener('click', () => sekmeAc('tablo'));
  sekmeDoldur?.addEventListener('click', () => sekmeAc('doldur'));

  [sekmeTablo, sekmeDoldur].forEach((s) => {
    s?.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const suAnTablo = s === sekmeTablo;
        sekmeAc(suAnTablo ? 'doldur' : 'tablo', true);
      }
    });
  });

  // Kategori süzgeci
  function kategorileriCiz() {
    if (!kategoriEl) return;
    const mevcutDugmeler = kategoriEl.querySelectorAll('.toptan-kat-dugme');
    if (mevcutDugmeler.length > 0) {
      mevcutDugmeler.forEach((btn) => {
        btn.setAttribute('aria-pressed', aktifKategori === btn.dataset.kategori ? 'true' : 'false');
      });
      return;
    }

    const secenekler = [
      { id: 'tumu', ad: t('genel.tumu') },
      ...KATEGORILER.map(({ id }) => ({ id, ad: kategoriAdi(id) })),
    ];
    for (const sec of secenekler) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'toptan-kat-dugme';
      btn.dataset.kategori = sec.id;
      btn.setAttribute('aria-pressed', aktifKategori === sec.id ? 'true' : 'false');
      btn.textContent = sec.ad;
      btn.addEventListener('click', () => {
        if (aktifKategori === sec.id) return;
        aktifKategori = sec.id;
        kategorileriCiz();
        tabloyuCiz();
      });
      kategoriEl.appendChild(btn);
    }
  }

  function hucreTepki(btn) {
    if (azHareket || !btn) return;
    btn.classList.remove('tepki');
    void btn.offsetWidth;
    btn.classList.add('tepki');
  }

  function hucreGorunumuGuncelle(kayit, seri) {
    const { btn, sayiSpan, eksiBtn, urun, renkId, renk } = kayit;
    btn.setAttribute('aria-valuenow', String(seri));
    btn.setAttribute(
      'aria-label',
      t('toptan.hucreAria', { kod: urun.kod, ad: urunAdi(urun), renk: renkAdi(renkId), n: seri })
    );

    if (seri > 0) {
      btn.classList.add('secili');
      renkKaresiBoya(btn, renk);
      const metinRengi = kontrastMetinRengi(renk?.hex || '#141112');
      btn.style.color = metinRengi;
      sayiSpan.textContent = String(seri);
      sayiSpan.classList.toggle('cizgili-etiket', Boolean(renk?.hex2));
      if (renk?.hex2) {
        sayiSpan.style.backgroundColor = renk.hex;
        sayiSpan.style.color = metinRengi;
      } else {
        sayiSpan.style.backgroundColor = '';
        sayiSpan.style.color = '';
      }
      eksiBtn.hidden = false;
    } else {
      btn.classList.remove('secili');
      btn.style.backgroundImage = '';
      btn.style.backgroundColor = '';
      btn.style.color = '';
      sayiSpan.textContent = '';
      sayiSpan.classList.remove('cizgili-etiket');
      sayiSpan.style.backgroundColor = '';
      sayiSpan.style.color = '';
      eksiBtn.hidden = true;
    }
  }

  function tabloyuCiz() {
    hucreKayitlari.clear();
    satirParcaKayitlari.clear();

    while (tabloGovde.firstChild) {
      tabloGovde.removeChild(tabloGovde.firstChild);
    }

    const aranan = aramaMetni.trim();

    const urunler = KATALOG.filter((u) => {
      if (aktifKategori !== 'tumu' && u.kategori !== aktifKategori) return false;
      return !aranan || urunSkoru(u, aranan) > 0;
    });

    const frag = document.createDocumentFragment();

    for (const urun of urunler) {
      const tr = document.createElement('tr');
      tr.className = 'toptan-satir';

      // Model hücresi
      const tdModel = document.createElement('td');
      tdModel.className = 'toptan-td-model';

      const modelKutu = document.createElement('button');
      modelKutu.type = 'button';
      modelKutu.className = 'toptan-model-kutu toptan-model-link';
      // Adı görünen metin verir, ne yapacağı ipucundadır
      modelKutu.title = t('toptan.modelAria', { kod: urun.kod, ad: urunAdi(urun) });
      modelKutu.addEventListener('click', () => {
        if (typeof askidaGoster === 'function') {
          askidaGoster(urun.id, urun.renkler[0]);
        } else {
          window.dispatchEvent(
            new CustomEvent('ncd:askida-goster', {
              detail: { id: urun.id, renk: urun.renkler[0] },
            })
          );
        }
      });

      const img = document.createElement('img');
      img.className = 'toptan-model-resim';
      img.src = `${BASE}urun/${urun.foto}-k.webp`;
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';

      const metin = document.createElement('div');
      metin.className = 'toptan-model-metin';

      const kodEl = document.createElement('strong');
      kodEl.className = 'toptan-model-kod';
      kodEl.textContent = urun.kod;

      const adEl = document.createElement('span');
      adEl.className = 'toptan-model-ad';
      adEl.textContent = urunAdi(urun);

      const seriEl = document.createElement('span');
      seriEl.className = 'toptan-model-seri';
      // Beden dizisi Arapça satırda da soldan sağa ve bütün kalır
      seriEl.textContent = t('toptan.seriParcaSatir', {
        seri: `\u2066${seriEkran(urun)}\u2069`,
        parca: seriParca(urun),
      });

      metin.appendChild(kodEl);
      metin.appendChild(adEl);
      metin.appendChild(seriEl);

      modelKutu.appendChild(img);
      modelKutu.appendChild(metin);
      tdModel.appendChild(modelKutu);

      // Renk hücreleri
      const tdRenkler = document.createElement('td');
      tdRenkler.className = 'toptan-td-renkler';

      const renkIzgara = document.createElement('div');
      renkIzgara.className = 'toptan-renk-izgara';

      for (const renkId of urun.renkler) {
        const renk = renkBul(renkId);
        const renkAd = renkAdi(renkId);
        const anahtar = `${urun.id}::${renkId}`;

        const kutu = document.createElement('div');
        kutu.className = 'toptan-hucre-kutu';

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'toptan-hucre';
        btn.setAttribute('role', 'spinbutton');
        btn.setAttribute('aria-valuemin', '0');
        btn.setAttribute('aria-valuemax', '99');
        btn.title = t('toptan.renkIpucu', { renk: renkAd });

        const kare = document.createElement('span');
        kare.className = 'toptan-hucre-kare';
        kare.setAttribute('aria-hidden', 'true');
        renkKaresiBoya(kare, renk);

        const sayiSpan = document.createElement('span');
        sayiSpan.className = 'toptan-hucre-sayi';
        sayiSpan.setAttribute('aria-hidden', 'true');

        btn.appendChild(kare);
        btn.appendChild(sayiSpan);

        const eksiBtn = document.createElement('button');
        eksiBtn.type = 'button';
        eksiBtn.className = 'toptan-hucre-eksi';
        eksiBtn.textContent = '−';
        eksiBtn.hidden = true;
        eksiBtn.setAttribute('aria-label', t('koli.azaltAria', { urun: urun.kod, renk: renkAd }));

        const kayit = { btn, sayiSpan, eksiBtn, urun, renkId, renk };
        hucreKayitlari.set(anahtar, kayit);

        let uzunBasti = false;
        let uzunZamanlayici = null;
        let baslangicX = 0;
        let baslangicY = 0;

        const degistir = (fark) => {
          const mevcut = mevcutDegerler.get(anahtar) || 0;
          const yeni = Math.max(0, Math.min(99, mevcut + fark));
          if (yeni === mevcut) return;
          koliDegeriAyarla(urun.id, renkId, yeni);
          hucreTepki(btn);
        };

        btn.addEventListener('pointerdown', (e) => {
          if (e.button === 2 || e.pointerType === 'mouse') return;
          uzunBasti = false;
          baslangicX = e.clientX;
          baslangicY = e.clientY;
          if (uzunZamanlayici) clearTimeout(uzunZamanlayici);
          uzunZamanlayici = setTimeout(() => {
            uzunZamanlayici = null;
            uzunBasti = true;
            degistir(-1);
          }, 450);
        });

        btn.addEventListener('pointermove', (e) => {
          if (!uzunZamanlayici) return;
          if (
            Math.abs(e.clientX - baslangicX) > 8 ||
            Math.abs(e.clientY - baslangicY) > 8
          ) {
            clearTimeout(uzunZamanlayici);
            uzunZamanlayici = null;
          }
        });

        const uzunIptal = () => {
          if (uzunZamanlayici) {
            clearTimeout(uzunZamanlayici);
            uzunZamanlayici = null;
          }
        };

        btn.addEventListener('pointerup', uzunIptal);
        btn.addEventListener('pointerleave', uzunIptal);
        btn.addEventListener('pointercancel', uzunIptal);

        btn.addEventListener('click', () => {
          if (uzunBasti) {
            uzunBasti = false;
            return;
          }
          degistir(1);
        });

        btn.addEventListener('contextmenu', (e) => {
          e.preventDefault();
          uzunIptal();
          if (uzunBasti) {
            uzunBasti = false;
            return;
          }
          degistir(-1);
        });

        btn.addEventListener('keydown', (e) => {
          if (e.key === 'ArrowUp' || e.key === '+') {
            e.preventDefault();
            degistir(1);
          } else if (e.key === 'ArrowDown' || e.key === '-') {
            e.preventDefault();
            degistir(-1);
          } else if (e.key === 'Home' || e.key === 'Delete' || e.key === 'Backspace') {
            e.preventDefault();
            koliDegeriAyarla(urun.id, renkId, 0);
            hucreTepki(btn);
          }
        });

        eksiBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          degistir(-1);
        });

        kutu.appendChild(btn);
        kutu.appendChild(eksiBtn);
        renkIzgara.appendChild(kutu);
      }

      if (urun.renkler.length > 1) {
        const tumuBtn = document.createElement('button');
        tumuBtn.type = 'button';
        tumuBtn.className = 'toptan-tum-renk-btn';
        tumuBtn.textContent = t('toptan.tumRenk');
        tumuBtn.setAttribute(
          'aria-label',
          `${t('toptan.tumRenk')}, ${t('toptan.tumRenkAria', { kod: urun.kod, ad: urunAdi(urun) })}`
        );
        tumuBtn.addEventListener('click', () => {
          let yeniKoli = depo.al().koli;
          for (const rId of urun.renkler) {
            yeniKoli = koliEkle(yeniKoli, { id: urun.id, renk: rId, seri: 1 });
          }
          depo.yaz({ koli: yeniKoli });
        });
        renkIzgara.appendChild(tumuBtn);
      }

      tdRenkler.appendChild(renkIzgara);

      // Parça toplamı
      const tdParca = document.createElement('td');
      tdParca.className = 'toptan-td-parca';
      tdParca.textContent = '0';
      satirParcaKayitlari.set(urun.id, { el: tdParca, urun });

      tr.appendChild(tdModel);
      tr.appendChild(tdRenkler);
      tr.appendChild(tdParca);
      frag.appendChild(tr);
    }

    tabloGovde.appendChild(frag);
    tabloDegerleriniEsitle(depo.al().koli);
  }

  function tabloDegerleriniEsitle(koli) {
    mevcutDegerler.clear();
    const urunSeriToplam = new Map();

    for (const kalem of koli || []) {
      const anahtar = `${kalem.id}::${kalem.renk}`;
      const seri = Math.max(0, Math.min(99, Math.trunc(Number(kalem.seri) || 0)));
      mevcutDegerler.set(anahtar, seri);
      urunSeriToplam.set(kalem.id, (urunSeriToplam.get(kalem.id) || 0) + seri);
    }

    for (const [anahtar, kayit] of hucreKayitlari.entries()) {
      hucreGorunumuGuncelle(kayit, mevcutDegerler.get(anahtar) || 0);
    }

    for (const [urunId, { el, urun }] of satirParcaKayitlari.entries()) {
      const toplamSeriAdet = urunSeriToplam.get(urunId) || 0;
      const parca = toplamSeriAdet * seriParca(urun);
      while (el.firstChild) el.removeChild(el.firstChild);
      if (toplamSeriAdet > 0) {
        const ust = document.createElement('strong');
        ust.textContent = t('katalog.seriAdet', { n: toplamSeriAdet });
        const alt = document.createElement('span');
        alt.className = 'toptan-td-parca-alt';
        alt.textContent = t('katalog.parcaAdet', { n: parca });
        el.appendChild(ust);
        el.appendChild(alt);
      } else {
        el.textContent = '0';
      }
      el.classList.toggle('dolu', parca > 0);
    }
  }

  // Dükkânımı doldur
  function askiCizgileriniCiz(oneri) {
    if (!askiSiraEl) return;
    while (askiSiraEl.firstChild) {
      askiSiraEl.removeChild(askiSiraEl.firstChild);
    }

    const kapasiteCizgi = Math.max(
      1,
      Math.min(ASKI_CIZGI_SAYISI, Math.round((askiAdet / ASKI_MAX) * ASKI_CIZGI_SAYISI))
    );

    const renkHavuzu = [];
    if (oneri && Array.isArray(oneri.koli)) {
      const toplamParca = Math.max(1, oneri.parca || 1);
      const doluCizgi = Math.min(
        kapasiteCizgi,
        Math.round((Math.min(oneri.parca || 0, askiAdet) / askiAdet) * kapasiteCizgi)
      );

      for (const kalem of oneri.koli) {
        const u = urunBul(kalem.id);
        const r = renkBul(kalem.renk);
        const parca = (kalem.seri || 1) * (u ? seriParca(u) : 6);
        const pay = Math.max(1, Math.round((parca / toplamParca) * doluCizgi));
        for (let i = 0; i < pay && renkHavuzu.length < doluCizgi; i += 1) {
          renkHavuzu.push(r?.hex || '#141112');
        }
      }
      while (renkHavuzu.length < doluCizgi && oneri.koli.length > 0) {
        const son = oneri.koli[oneri.koli.length - 1];
        renkHavuzu.push(renkBul(son.renk)?.hex || '#141112');
      }
    }

    const frag = document.createDocumentFragment();
    for (let i = 0; i < ASKI_CIZGI_SAYISI; i += 1) {
      const cizgi = document.createElement('span');
      cizgi.className = 'doldur-aski-cizgi';
      if (i < renkHavuzu.length) {
        cizgi.classList.add('dolu');
        cizgi.style.backgroundColor = renkHavuzu[i];
      } else if (i < kapasiteCizgi) {
        cizgi.classList.add('kapasite');
      }
      frag.appendChild(cizgi);
    }
    askiSiraEl.appendChild(frag);
  }

  function tipleriCiz() {
    if (!tiplerEl) return;
    const mevcutDugmeler = tiplerEl.querySelectorAll('.doldur-tip-dugme');
    if (mevcutDugmeler.length > 0) {
      mevcutDugmeler.forEach((btn) => {
        btn.setAttribute('aria-pressed', aktifTip === btn.dataset.tip ? 'true' : 'false');
      });
      return;
    }

    for (const tip of DUKKAN_TIPLERI) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cizgi-dugme doldur-tip-dugme';
      btn.dataset.tip = tip.id;
      btn.setAttribute('aria-pressed', aktifTip === tip.id ? 'true' : 'false');
      btn.textContent = t(`toptan.tip.${tip.id}`);
      btn.addEventListener('click', () => {
        if (aktifTip === tip.id) return;
        aktifTip = tip.id;
        tipleriCiz();
        oneriyiHesaplaVeCiz();
      });
      tiplerEl.appendChild(btn);
    }
  }

  function doldurDugmeleriniGuncelle(koli) {
    const koliDolu = Array.isArray(koli) && koli.length > 0;
    if (koyDugme) {
      koyDugme.textContent = koliDolu ? t('toptan.fisYerineKoy') : t('toptan.oneriKoy');
    }
    if (ekleDugme) {
      ekleDugme.hidden = !koliDolu;
    }
  }

  function oneriyiHesaplaVeCiz() {
    sonOneri = dukkanDoldur({ aski: askiAdet, tip: aktifTip, tohum });
    const ozet = koliOzeti(sonOneri.koli || []);

    if (doldurOzetEl) {
      doldurOzetEl.textContent = t('toptan.ozet', { urun: ozet.urun, seri: ozet.seri, parca: ozet.parca });
    }

    askiCizgileriniCiz(sonOneri);

    if (doldurSeritEl) {
      while (doldurSeritEl.firstChild) {
        doldurSeritEl.removeChild(doldurSeritEl.firstChild);
      }

      const frag = document.createDocumentFragment();
      for (const kalem of sonOneri.koli || []) {
        const u = urunBul(kalem.id);
        const r = renkBul(kalem.renk);
        if (!u) continue;

        const kart = document.createElement('div');
        kart.className = 'doldur-kart';

        const img = document.createElement('img');
        img.className = 'doldur-kart-resim';
        img.src = `${BASE}urun/${u.foto}-k.webp`;
        img.alt = `${u.kod} ${urunAdi(u)}`;
        img.loading = 'lazy';
        img.decoding = 'async';

        const bilgi = document.createElement('div');
        bilgi.className = 'doldur-kart-bilgi';

        const kod = document.createElement('strong');
        kod.className = 'doldur-kart-kod';
        kod.textContent = u.kod;

        const renkSatir = document.createElement('span');
        renkSatir.className = 'doldur-kart-renk';

        const kare = document.createElement('span');
        kare.className = 'doldur-kart-kare';
        kare.setAttribute('aria-hidden', 'true');
        renkKaresiBoya(kare, r);

        const renkAd = document.createElement('span');
        renkAd.textContent = renkAdi(kalem.renk);

        renkSatir.appendChild(kare);
        renkSatir.appendChild(renkAd);

        const seriEl = document.createElement('span');
        seriEl.className = 'doldur-kart-seri';
        seriEl.textContent = t('katalog.seriAdet', { n: kalem.seri });

        bilgi.appendChild(kod);
        bilgi.appendChild(renkSatir);
        bilgi.appendChild(seriEl);

        kart.appendChild(img);
        kart.appendChild(bilgi);
        frag.appendChild(kart);
      }
      doldurSeritEl.appendChild(frag);
    }
  }

  askiKaydirici?.addEventListener('input', () => {
    askiAdet = askiKirp(askiKaydirici.value);
    if (askiGirdi) askiGirdi.value = String(askiAdet);
    oneriyiHesaplaVeCiz();
  });

  askiGirdi?.addEventListener('change', () => {
    askiAdet = askiKirp(askiGirdi.value);
    askiGirdi.value = String(askiAdet);
    if (askiKaydirici) askiKaydirici.value = String(askiAdet);
    oneriyiHesaplaVeCiz();
  });

  askiGirdi?.addEventListener('blur', () => {
    askiAdet = askiKirp(askiGirdi.value);
    askiGirdi.value = String(askiAdet);
    if (askiKaydirici) askiKaydirici.value = String(askiAdet);
    oneriyiHesaplaVeCiz();
  });

  baskaDugme?.addEventListener('click', () => {
    tohum += 1;
    oneriyiHesaplaVeCiz();
  });

  koyDugme?.addEventListener('click', () => {
    if (!sonOneri || !Array.isArray(sonOneri.koli)) return;
    depo.yaz({ koli: sonOneri.koli.map((k) => ({ ...k })) });
  });

  ekleDugme?.addEventListener('click', () => {
    if (!sonOneri || !Array.isArray(sonOneri.koli)) return;
    let yeniKoli = depo.al().koli;
    for (const kalem of sonOneri.koli) {
      yeniKoli = koliEkle(yeniKoli, kalem);
    }
    depo.yaz({ koli: yeniKoli });
  });

  // Alt toplam çubuğu
  function temizleSifirla() {
    temizleOnayBekliyor = false;
    if (temizleZamanlayici) {
      clearTimeout(temizleZamanlayici);
      temizleZamanlayici = null;
    }
    if (temizleDugme) {
      temizleDugme.textContent = t('toptan.temizle');
      temizleDugme.classList.remove('onay-bekliyor');
    }
  }

  temizleDugme?.addEventListener('click', () => {
    if (!depo.al().koli.length) return;
    if (!temizleOnayBekliyor) {
      temizleOnayBekliyor = true;
      temizleDugme.textContent = t('toptan.eminMisin');
      temizleDugme.classList.add('onay-bekliyor');
      temizleZamanlayici = setTimeout(temizleSifirla, 3000);
      return;
    }
    temizleSifirla();
    depo.yaz({ koli: [] });
  });

  function altCubuguGuncelle(koli, aninda = false) {
    const ozet = koliOzeti(koli || []);
    const birimSayilari = { seri: ozet.seri, parca: ozet.parca, model: ozet.urun };
    document.querySelectorAll('#sayfa-toptan [data-toptan-birim]').forEach((el) => {
      const tur = el.getAttribute('data-toptan-birim');
      const anahtar = BIRIM_ANAHTARLARI[tur];
      if (anahtar) el.textContent = t(anahtar, { n: birimSayilari[tur] });
    });
    if (aninda || azHareket) {
      for (const [anahtar, el, val] of [
        ['seri', seriSayiEl, ozet.seri],
        ['parca', parcaSayiEl, ozet.parca],
        ['urun', modelSayiEl, ozet.urun],
      ]) {
        const d = sayacDurum[anahtar];
        if (d.raf) {
          cancelAnimationFrame(d.raf);
          d.raf = 0;
        }
        const n = Math.max(0, Math.round(Number(val) || 0));
        d.gosterilen = n;
        d.hedef = n;
        if (el) el.textContent = String(n);
      }
    } else {
      sayiCanlandir('seri', seriSayiEl, ozet.seri);
      sayiCanlandir('parca', parcaSayiEl, ozet.parca);
      sayiCanlandir('urun', modelSayiEl, ozet.urun);
    }

    if (temizleDugme) {
      temizleDugme.disabled = ozet.seri <= 0;
      if (ozet.seri <= 0) temizleSifirla();
    }

    if (sahneSeriEl) sahneSeriEl.textContent = String(ozet.seri);
    if (sahneParcaEl) sahneParcaEl.textContent = String(ozet.parca);
    document.querySelectorAll('[data-koli-parca]').forEach((el) => {
      el.textContent = String(ozet.parca);
    });

    if (bedenGrafikEl) {
      while (bedenGrafikEl.firstChild) {
        bedenGrafikEl.removeChild(bedenGrafikEl.firstChild);
      }

      if (ozet.bedenler && ozet.bedenler.length > 0) {
        const enCok = Math.max(1, ...ozet.bedenler.map(([, adet]) => adet));
        const frag = document.createDocumentFragment();
        for (const [beden, adet] of ozet.bedenler) {
          const sutun = document.createElement('div');
          sutun.className = 'toptan-beden-sutun';

          const cubukKutu = document.createElement('div');
          cubukKutu.className = 'toptan-beden-cubuk-kutu';

          const cubuk = document.createElement('span');
          cubuk.className = 'toptan-beden-cubuk';
          cubuk.style.height = `${Math.max(12, Math.round((adet / enCok) * 100))}%`;

          cubukKutu.appendChild(cubuk);

          const etiket = document.createElement('span');
          etiket.className = 'toptan-beden-etiket';
          etiket.textContent = `${beden} ${adet}`;

          sutun.appendChild(cubukKutu);
          sutun.appendChild(etiket);
          frag.appendChild(sutun);
        }
        bedenGrafikEl.appendChild(frag);
        bedenGrafikEl.hidden = false;
      } else {
        bedenGrafikEl.hidden = true;
      }
    }

    doldurDugmeleriniGuncelle(koli);
  }

  // 3D palet: varsayılan kapalı, yalnız koli doluyken ve geniş ekranda istenince açılır
  const paletEkrani = window.matchMedia(PALET_EKRANI);
  let paletAcik = false;
  let paletYukleniyor = false;

  function paletUygunMu() {
    return (
      paletEkrani.matches &&
      document.body.dataset.gorunum === 'toptan' &&
      depo.al().koli.length > 0
    );
  }

  function paletiEsitle(istenen = paletAcik) {
    const uygun = paletUygunMu();
    paletAcik = istenen && uygun;
    if (paletDugme) {
      paletDugme.hidden = !uygun;
      paletDugme.setAttribute('aria-pressed', String(paletAcik));
      paletDugme.setAttribute('aria-busy', String(paletYukleniyor));
    }
    duzenEl?.classList.toggle('palet-acik', paletAcik);
    paletAyarla(paletAcik);
  }

  function paletDurumYaz(anahtar = '') {
    if (!paletDurumEl) return;
    if (anahtar) {
      paletDurumEl.setAttribute('data-i18n', anahtar);
      paletDurumEl.textContent = t(anahtar);
    } else {
      paletDurumEl.removeAttribute('data-i18n');
      paletDurumEl.textContent = '';
    }
  }

  paletDugme?.addEventListener('click', async () => {
    if (paletYukleniyor) return;
    if (paletAcik) {
      paletiEsitle(false);
      return;
    }
    paletYukleniyor = true;
    paletDurumYaz('toptan.paletYukleniyor');
    paletiEsitle();
    const hazir =
      Boolean(await sahneyiHazirla()) && !document.body.classList.contains('sahnesiz');
    paletYukleniyor = false;
    paletDurumYaz(hazir ? '' : 'toptan.paletHata');
    paletiEsitle(hazir);
  });

  paletEkrani.addEventListener('change', () => paletiEsitle());
  window.addEventListener('ncd:gorunum', () => {
    if (!paletYukleniyor) paletDurumYaz();
    paletiEsitle(false);
  });
  document
    .getElementById('sahne')
    ?.addEventListener('webglcontextlost', () => paletiEsitle(false));

  aramaEl?.addEventListener('input', () => {
    aramaMetni = aramaEl.value || '';
    tabloyuCiz();
  });

  function hepsiniCiz() {
    kategoriEl?.replaceChildren();
    tiplerEl?.replaceChildren();
    temizleSifirla();
    kategorileriCiz();
    tabloyuCiz();
    tipleriCiz();
    oneriyiHesaplaVeCiz();
    altCubuguGuncelle(depo.al().koli, true);
  }

  hepsiniCiz();
  paletiEsitle();
  window.addEventListener('ncd:dil', hepsiniCiz);

  depo.dinle((yeni, eski) => {
    if (yeni.koli !== eski.koli) {
      tabloDegerleriniEsitle(yeni.koli);
      altCubuguGuncelle(yeni.koli);
      paletiEsitle();
    }
  });
}
