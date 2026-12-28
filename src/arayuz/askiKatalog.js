import { KATALOG, KATEGORILER, OZELLIK_ETIKETLERI, urunBul, renkBul } from '../urunler.js';
import { depo } from '../depo.js';
import { koliEkle } from '../siparis.js';
import { seriParca, seriYazi } from '../toptan.js';
import { renkRadyoGrubuKur } from './gezinme.js';
import { t } from '../i18n.js';

const YAKA_AD = {
  bisiklet: 'Bisiklet yaka',
  balikci: 'Balıkçı yaka',
  'yarim-balikci': 'Yarım balıkçı yaka',
  kayik: 'Kayık yaka',
  sandik: 'Sandık yaka',
  'v-yaka': 'V yaka',
  dik: 'Dik yaka',
  kapuson: 'Kapüşonlu',
  roba: 'Robalı yaka',
};

const KOL_AD = {
  uzun: 'Uzun kol',
  'sifir-kol': 'Kolsuz',
  'ispanyol-kol': 'İspanyol kol',
  'uc-ceyrek': 'Üç çeyrek kol',
  'genis-uzun': 'Geniş uzun kol',
};

const BEL_AD = {
  duz: 'Düz bel',
  'yuksek-kemer': 'Yüksek kemer',
  kordonlu: 'Kordonlu bel',
  'katlamali-bel': 'Katlamalı bel',
  'katlamali-kordonlu': 'Katlamalı kordonlu bel',
};

const PACA_AD = {
  palazzo: 'Bol paça palazzo',
  duz: 'Düz paça',
  ispanyol: 'İspanyol paça',
  balon: 'Balon paça',
  'balon-manset': 'Ribana manşetli balon paça',
  stoperli: 'Stoperli paça',
  dar: 'Dar paça',
};

const KUMAS_AD = {
  buzzy: 'Buzzy ribana',
  modal: 'Modal',
  selanik: 'Selanik',
  kore: 'Kore kumaş',
  'inci-celik': 'İnci çelik',
  'uc-iplik': 'Üç iplik',
  sardonlu: 'Şardonlu',
  panda: 'Panda kumaş',
  yumos: 'Yumoş',
  'leopar-jakar': 'Leopar jakar',
  pamuk: 'Pamuklu',
};

const OZELLIK_AD = {
  'parmak-gecmeli': 'Parmak geçmeli',
  'beyaz-yaka-biye': 'Beyaz yaka biyeli',
  roba: 'Robalı kesim',
  buzgu: 'Yan büzgülü',
  'beyaz-garni': 'Beyaz garnili',
  'kapakli-gogus-cep': 'Kapaklı göğüs cepli',
  fermuar: 'Fermuarlı',
  'yarim-fermuar': 'Yarım fermuarlı',
  kapuson: 'Kapüşonlu',
  'kanguru-cep': 'Kanguru cepli',
  'tas-kanat-sirt': 'Sırtta taş kanat',
  kordon: 'Kordonlu',
  'altin-kordon': 'Altın uçlu kordon',
  'kumas-bagcik': 'Kumaş bağcıklı',
  cep: 'Cepli',
  'biyeli-cep': 'Biyeli cepli',
  'arka-cep': 'Arka cepli',
  cima: 'Önü çımalı',
  pile: 'Pileli',
  stoper: 'Paçası stoperli',
  'ribana-manset': 'Ribana manşet',
  'leopar-baski': 'Leopar desen',
  'cift-beyaz-serit': 'Çift beyaz şerit',
  'katlamali-bel': 'Katlamalı bel',
  'sardonlu-ic': 'İçi şardonlu',
  oversize: 'Oversize kalıp',
  'kisa-kesim': 'Kısa kesim',
};

function seriKirp(deger) {
  const sayi = Number.parseInt(String(deger), 10);
  if (!Number.isFinite(sayi) || sayi < 1) return 1;
  if (sayi > 99) return 99;
  return sayi;
}

function ikiBasamak(n) {
  return String(Math.max(1, Math.trunc(Number(n) || 1))).padStart(2, '0');
}

function kategoriAdi(kategoriId) {
  const bulunan = KATEGORILER.find((k) => k.id === kategoriId);
  return bulunan ? bulunan.ad : 'Koleksiyon';
}

function detayParcalari(urun) {
  const d = urun?.detay;
  if (!d || typeof d !== 'object') return [];
  const liste = [];
  if (d.kumas && KUMAS_AD[d.kumas]) liste.push(KUMAS_AD[d.kumas]);
  if (d.yaka && YAKA_AD[d.yaka]) liste.push(YAKA_AD[d.yaka]);
  if (d.kol && KOL_AD[d.kol]) liste.push(KOL_AD[d.kol]);
  if (d.bel && BEL_AD[d.bel]) liste.push(BEL_AD[d.bel]);
  if (d.paca && PACA_AD[d.paca]) liste.push(PACA_AD[d.paca]);
  if (Array.isArray(d.ozellik)) {
    for (const o of d.ozellik) {
      const etiket = OZELLIK_ETIKETLERI?.[o] || OZELLIK_AD[o];
      if (etiket && !liste.includes(etiket)) liste.push(etiket);
    }
  }
  return liste;
}

function detaySatirMetni(urun, maks = 4) {
  const parcalar = detayParcalari(urun);
  return parcalar.slice(0, maks).join(' · ');
}

function askiGorunumuAcikMi() {
  const gorunum = document.body.dataset.gorunum;
  if (!gorunum) return true;
  return gorunum === 'aski';
}

export function askiKatalogKur({ sahneAl }) {
  const stageEl = document.getElementById('rail-stage');
  const collectionLabelEl = document.getElementById('rail-collection-label');
  const backBtn = document.getElementById('rail-back-btn');
  const categoriesEl = document.getElementById('rail-categories');

  const railHudEl = document.getElementById('rail-hud');
  const hudCodeEl = document.getElementById('rail-hud-code');
  const hudMetaEl = document.getElementById('rail-hud-meta');
  const hudTitleEl = document.getElementById('rail-hud-title');
  const hudSwatchesEl = document.getElementById('rail-hud-swatches');
  const hudCtaBtn = document.getElementById('rail-hud-cta');
  const railPrevBtn = document.getElementById('rail-prev-btn');
  const railNextBtn = document.getElementById('rail-next-btn');
  const railCounterEl = document.getElementById('rail-counter');

  const detailPanelEl = document.getElementById('detail-panel');
  const detailCodeEl = document.getElementById('detail-code');
  const detailKategoriEl = document.getElementById('detail-kategori');
  const detailTitleEl = document.getElementById('detail-title');
  const detailDescEl = document.getElementById('detail-desc');
  const detailOzetEl = document.getElementById('detail-detay-ozet');
  const detailColorNameEl = document.getElementById('detail-color-name');
  const detailSwatchesEl = document.getElementById('detail-swatches');
  const detailBakisBtns = document.querySelectorAll('#detail-bakis [data-bak]');
  const detailBakisBlokEl = document.getElementById('detail-bakis')?.closest('.detail-blok') || null;
  const detailSifirlaBtn = document.getElementById('detail-sifirla');
  const detailMod3dBtn = document.getElementById('detail-mod-3d');
  const detailModFotoBtn = document.getElementById('detail-mod-foto');
  const detailGorunumSecimEl = document.querySelector('.detail-gorunum-secim');
  const detailFotoKutuEl = document.getElementById('detail-foto-kutu');
  const detailFotoImgEl = document.getElementById('detail-foto-img');
  const detailFotoSecimEl = document.getElementById('detail-foto-secim');
  const detailSeriesTableEl = document.getElementById('detail-series-table');
  const railYuklemeEl = document.getElementById('rail-yukleme-isaret');
  const detailQtyMinusBtn = document.getElementById('detail-qty-minus');
  const detailQtyInput = document.getElementById('detail-qty-input');
  const detailQtyPlusBtn = document.getElementById('detail-qty-plus');
  const detailTotalPiecesEl = document.getElementById('detail-total-pieces');
  const detailAddBtn = document.getElementById('detail-add-btn');
  const detailTelegramEl = document.getElementById('detail-telegram-link');
  const detailPrevBtn = document.getElementById('detail-prev-btn');
  const detailNextBtn = document.getElementById('detail-next-btn');
  const detailCounterEl = document.getElementById('detail-counter');
  const dragHintEl = document.getElementById('rail-drag-hint');

  const dokunmatikMi = window.matchMedia('(hover: none), (pointer: coarse)').matches;

  let mod = 'rail';
  let detayGorunum = '3d';
  let seciliFotoIndeks = 0;
  let aktifKategori = 'tumu';
  let aktifListe = KATALOG.slice();
  let aktifIndex = 0;
  let aktifRenk = aktifListe[0]?.renkler[0] || 'bordo';
  let seriAdet = 1;
  let ekleZamanlayici = null;

  const kategoriAdetleri = new Map();
  for (const u of KATALOG) {
    kategoriAdetleri.set(u.kategori, (kategoriAdetleri.get(u.kategori) || 0) + 1);
  }

  function aktifUrun() {
    if (!aktifListe.length) return KATALOG[0];
    const guvenli = ((aktifIndex % aktifListe.length) + aktifListe.length) % aktifListe.length;
    return aktifListe[guvenli] || KATALOG[0];
  }

  function bakisGuncelle(yon) {
    detailBakisBtns.forEach((btn) => {
      btn.setAttribute('aria-pressed', btn.dataset.bak === yon ? 'true' : 'false');
    });
  }

  function seriYaz(deger) {
    seriAdet = seriKirp(deger);
    if (detailQtyInput) detailQtyInput.value = String(seriAdet);
    if (detailQtyMinusBtn) detailQtyMinusBtn.disabled = seriAdet <= 1;
    if (detailQtyPlusBtn) detailQtyPlusBtn.disabled = seriAdet >= 99;
    toplamParcaYaz();
    if (mod === 'detail' && detayGorunum === 'foto') {
      detayFotoGuncelle();
    }
  }

  function toplamParcaYaz() {
    if (!detailTotalPiecesEl) return;
    const u = aktifUrun();
    const parca = seriAdet * seriParca(u);
    detailTotalPiecesEl.textContent = t('genel.seriParca', { seri: seriAdet, parca });
  }

  function ipucuGuncelle() {
    if (!dragHintEl) return;
    if (mod === 'detail') {
      dragHintEl.textContent = dokunmatikMi
        ? t('aski.cevir')
        : t('aski.cevir360');
    } else {
      dragHintEl.textContent = dokunmatikMi
        ? t('aski.gezDokun')
        : t('aski.gezTikla');
    }
  }

  function detayFotoGuncelle() {
    const u = aktifUrun();
    const fotoModu = mod === 'detail' && detayGorunum === 'foto';
    if (detailMod3dBtn) {
      detailMod3dBtn.setAttribute('aria-pressed', fotoModu ? 'false' : 'true');
      detailMod3dBtn.classList.toggle('aktif', !fotoModu);
    }
    if (detailModFotoBtn) {
      detailModFotoBtn.setAttribute('aria-pressed', fotoModu ? 'true' : 'false');
      detailModFotoBtn.classList.toggle('aktif', fotoModu);
    }
    if (stageEl) {
      stageEl.dataset.detayGorunum = fotoModu ? 'foto' : '3d';
    }
    if (detailBakisBlokEl) {
      detailBakisBlokEl.hidden = fotoModu;
    }
    document.body.classList.toggle('foto-modu', fotoModu && askiGorunumuAcikMi());
    if (detailFotoKutuEl) {
      detailFotoKutuEl.hidden = !fotoModu;
    }
    if (!fotoModu || !u || !detailFotoImgEl) {
      detailFotoImgEl?.removeAttribute('src');
      return;
    }
    const fotolar = u.foto2 ? [u.foto, u.foto2] : [u.foto];
    if (seciliFotoIndeks >= fotolar.length) seciliFotoIndeks = 0;
    const base = import.meta.env.BASE_URL || './';
    detailFotoImgEl.src = `${base}urun/${fotolar[seciliFotoIndeks]}.webp`;
    detailFotoImgEl.alt = t('aski.fotoAlt', { kod: u.kod, ad: u.ad });

    if (detailFotoSecimEl) {
      while (detailFotoSecimEl.firstChild) {
        detailFotoSecimEl.removeChild(detailFotoSecimEl.firstChild);
      }
      if (fotolar.length > 1) {
        detailFotoSecimEl.hidden = false;
        fotolar.forEach((f, i) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'detail-foto-sekme';
          btn.setAttribute('aria-pressed', i === seciliFotoIndeks ? 'true' : 'false');
          btn.textContent = t('aski.gorsel', { n: i === 0 ? 1 : 2 });
          btn.addEventListener('click', () => {
            seciliFotoIndeks = i;
            detayFotoGuncelle();
          });
          detailFotoSecimEl.appendChild(btn);
        });
      } else {
        detailFotoSecimEl.hidden = true;
      }
    }
  }

  function modUygula(yeniMod) {
    mod = yeniMod === 'detail' ? 'detail' : 'rail';
    if (stageEl) stageEl.dataset.mode = mod;
    if (railHudEl) railHudEl.hidden = mod === 'detail';
    if (detailPanelEl) detailPanelEl.hidden = mod !== 'detail';
    if (detailGorunumSecimEl) detailGorunumSecimEl.hidden = mod !== 'detail';
    if (backBtn) backBtn.hidden = mod !== 'detail';
    if (collectionLabelEl) collectionLabelEl.hidden = mod === 'detail';
    if (mod === 'detail') {
      bakisGuncelle('on');
      seriYaz(1);
    } else {
      detayGorunum = '3d';
      seciliFotoIndeks = 0;
    }
    detayFotoGuncelle();
    ipucuGuncelle();
  }

  function kategorileriCiz() {
    if (!categoriesEl) return;
    const mevcut = categoriesEl.querySelectorAll('.rail-kat-dugme');
    if (mevcut.length > 0) {
      mevcut.forEach((btn) => {
        btn.setAttribute('aria-pressed', btn.dataset.kategori === aktifKategori ? 'true' : 'false');
      });
      return;
    }

    const secenekler = [
      { id: 'tumu', ad: t('genel.tumu'), adet: KATALOG.length },
      ...KATEGORILER.map((k) => ({
        id: k.id,
        ad: k.ad,
        adet: kategoriAdetleri.get(k.id) || 0,
      })),
    ];

    for (const sec of secenekler) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'rail-kat-dugme';
      btn.dataset.kategori = sec.id;
      btn.setAttribute('aria-pressed', sec.id === aktifKategori ? 'true' : 'false');

      const ad = document.createElement('span');
      ad.textContent = sec.ad;

      const sayi = document.createElement('span');
      sayi.className = 'rail-kat-sayi';
      sayi.textContent = String(sec.adet);

      btn.appendChild(ad);
      btn.appendChild(sayi);

      btn.addEventListener('click', () => {
        if (aktifKategori === sec.id) return;
        kategoriSec(sec.id, true);
      });

      categoriesEl.appendChild(btn);
    }
  }

  function kategoriSec(kategoriId, sahneyeBildir = true) {
    const hedefKat = kategoriId || 'tumu';
    const yeniListe =
      hedefKat === 'tumu'
        ? KATALOG.slice()
        : KATALOG.filter((u) => u.kategori === hedefKat);
    if (!yeniListe.length) return;

    aktifKategori = hedefKat;
    aktifListe = yeniListe;
    aktifIndex = 0;
    const ilk = aktifListe[0];
    aktifRenk = ilk.renkler[0] || 'siyah';

    if (collectionLabelEl) {
      const katAd = hedefKat === 'tumu' ? 'Koleksiyon' : kategoriAdi(hedefKat);
      collectionLabelEl.textContent = `${katAd} · ${aktifListe.length} model`;
    }

    kategorileriCiz();
    arayuzuCiz();

    if (sahneyeBildir) {
      sahneAl()?.setCategory(aktifKategori, aktifListe);
    }
  }

  function renkDegistir(yeniRenk) {
    const u = aktifUrun();
    if (!u || !u.renkler.includes(yeniRenk)) return;
    aktifRenk = yeniRenk;
    arayuzuCiz();
    sahneAl()?.setColor(yeniRenk, u.id);
    depo.yaz({ urun: u.id, renk: yeniRenk });
  }

  function arayuzuCiz() {
    const u = aktifUrun();
    if (!u) return;
    if (!u.renkler.includes(aktifRenk)) {
      aktifRenk = u.renkler[0] || 'siyah';
    }

    const renkObj = renkBul(aktifRenk);
    const renkAd = renkObj?.ad || aktifRenk;
    const parca = seriParca(u);
    const sayacMetin = `${ikiBasamak(aktifIndex + 1)} / ${ikiBasamak(aktifListe.length)}`;
    const tekli = aktifListe.length <= 1;

    // Rail HUD
    if (hudCodeEl) hudCodeEl.textContent = u.kod;
    if (hudMetaEl) {
      const kisaDetay = detaySatirMetni(u, 2);
      hudMetaEl.textContent = kisaDetay
        ? t('aski.hudDetay', { renk: renkAd, parca, detay: kisaDetay })
        : t('aski.hudSeri', { renk: renkAd, parca });
    }
    if (hudTitleEl) hudTitleEl.textContent = u.ad;
    if (railCounterEl) railCounterEl.textContent = sayacMetin;
    if (railPrevBtn) railPrevBtn.disabled = tekli;
    if (railNextBtn) railNextBtn.disabled = tekli;

    if (hudSwatchesEl) {
      renkRadyoGrubuKur(hudSwatchesEl, u.renkler, aktifRenk, renkBul, renkDegistir);
    }

    // Detail Panel
    if (detailCodeEl) detailCodeEl.textContent = u.kod;
    if (detailKategoriEl) detailKategoriEl.textContent = kategoriAdi(u.kategori);
    if (detailTitleEl) detailTitleEl.textContent = u.ad;
    if (detailDescEl) {
      detailDescEl.textContent =
        u.aciklama || t('aski.aciklama', { kategori: kategoriAdi(u.kategori), seri: seriYazi(u), parca });
    }
    if (detailOzetEl) {
      const etiketler = detayParcalari(u);
      while (detailOzetEl.firstChild) {
        detailOzetEl.removeChild(detailOzetEl.firstChild);
      }
      if (etiketler.length > 0) {
        detailOzetEl.hidden = false;
        const p = document.createElement('p');
        p.className = 'detail-detay-satir';
        p.textContent = etiketler.join(' · ');
        detailOzetEl.appendChild(p);
      } else {
        detailOzetEl.hidden = true;
      }
    }

    if (detailColorNameEl) detailColorNameEl.textContent = renkAd;
    if (detailCounterEl) detailCounterEl.textContent = sayacMetin;
    if (detailPrevBtn) detailPrevBtn.disabled = tekli;
    if (detailNextBtn) detailNextBtn.disabled = tekli;
    if (detailTelegramEl) detailTelegramEl.href = u.kanal;

    if (detailSwatchesEl) {
      renkRadyoGrubuKur(detailSwatchesEl, u.renkler, aktifRenk, renkBul, renkDegistir);
    }

    if (detailSeriesTableEl) {
      while (detailSeriesTableEl.firstChild) {
        detailSeriesTableEl.removeChild(detailSeriesTableEl.firstChild);
      }
      const bedenler = Object.entries(u.seri || {});
      for (const [beden, adet] of bedenler) {
        const kutu = document.createElement('span');
        kutu.className = 'detail-beden-kutu';
        const b = document.createElement('strong');
        b.textContent = beden;
        const a = document.createElement('span');
        a.textContent = `×${adet}`;
        kutu.appendChild(b);
        kutu.appendChild(a);
        detailSeriesTableEl.appendChild(kutu);
      }
    }

    toplamParcaYaz();
    if (mod === 'detail' && detayGorunum === 'foto') {
      detayFotoGuncelle();
    }
  }

  function bilgiIleEsitle(info) {
    if (!info || !info.id) return;
    const dizin = aktifListe.findIndex((x) => x.id === info.id);
    if (dizin !== -1) {
      aktifIndex = dizin;
    } else {
      const tumDizin = KATALOG.findIndex((x) => x.id === info.id);
      if (tumDizin !== -1) {
        aktifKategori = 'tumu';
        aktifListe = KATALOG.slice();
        aktifIndex = tumDizin;
        if (collectionLabelEl) {
          collectionLabelEl.textContent = `Koleksiyon · ${aktifListe.length} model`;
        }
        kategorileriCiz();
      }
    }

    const u = aktifUrun();
    if (info.renk && u?.renkler.includes(info.renk)) {
      aktifRenk = info.renk;
    } else if (u && !u.renkler.includes(aktifRenk)) {
      aktifRenk = u.renkler[0] || 'siyah';
    }

    if (info.mode === 'detail' || info.mode === 'rail') {
      if (info.mode !== mod) modUygula(info.mode);
    }
    arayuzuCiz();
  }

  function onceki() {
    if (aktifListe.length <= 1) return;
    const s = sahneAl();
    if (s && typeof s.prevProduct === 'function') {
      s.prevProduct();
    } else {
      aktifIndex = (aktifIndex - 1 + aktifListe.length) % aktifListe.length;
      aktifRenk = aktifUrun().renkler[0] || 'siyah';
      arayuzuCiz();
    }
  }

  function sonraki() {
    if (aktifListe.length <= 1) return;
    const s = sahneAl();
    if (s && typeof s.nextProduct === 'function') {
      s.nextProduct();
    } else {
      aktifIndex = (aktifIndex + 1) % aktifListe.length;
      aktifRenk = aktifUrun().renkler[0] || 'siyah';
      arayuzuCiz();
    }
  }

  function detayaGir(urunId, renkId) {
    const hedef = urunId ? urunBul(urunId) : aktifUrun();
    if (!hedef) return;

    let dizin = aktifListe.findIndex((x) => x.id === hedef.id);
    if (dizin === -1) {
      aktifKategori = 'tumu';
      aktifListe = KATALOG.slice();
      dizin = aktifListe.findIndex((x) => x.id === hedef.id);
      if (collectionLabelEl) {
        collectionLabelEl.textContent = `Koleksiyon · ${aktifListe.length} model`;
      }
      kategorileriCiz();
      sahneAl()?.setCategory('tumu', aktifListe);
    }
    aktifIndex = Math.max(0, dizin);
    aktifRenk =
      renkId && hedef.renkler.includes(renkId)
        ? renkId
        : hedef.renkler.includes(aktifRenk)
          ? aktifRenk
          : hedef.renkler[0];

    modUygula('detail');
    arayuzuCiz();
    sahneAl()?.selectProduct(hedef.id, { renk: aktifRenk });
  }

  function askiyaDon() {
    modUygula('rail');
    arayuzuCiz();
    sahneAl()?.backToRail();
  }

  hudCtaBtn?.addEventListener('click', () => {
    const u = aktifUrun();
    if (u) detayaGir(u.id, aktifRenk);
  });

  backBtn?.addEventListener('click', askiyaDon);
  railPrevBtn?.addEventListener('click', onceki);
  railNextBtn?.addEventListener('click', sonraki);
  detailPrevBtn?.addEventListener('click', onceki);
  detailNextBtn?.addEventListener('click', sonraki);

  detailMod3dBtn?.addEventListener('click', () => {
    detayGorunum = '3d';
    detayFotoGuncelle();
  });

  detailModFotoBtn?.addEventListener('click', () => {
    detayGorunum = 'foto';
    seciliFotoIndeks = 0;
    detayFotoGuncelle();
  });

  detailBakisBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const yon = btn.dataset.bak;
      if (detayGorunum !== '3d') {
        detayGorunum = '3d';
        detayFotoGuncelle();
      }
      bakisGuncelle(yon);
      sahneAl()?.bak(yon);
    });
  });

  detailSifirlaBtn?.addEventListener('click', () => {
    bakisGuncelle('on');
    sahneAl()?.bak('on');
  });

  // İlk sürüklemeden sonra etkileşim ipucunu sessizce gizle
  const tuvalEl = document.getElementById('sahne');
  tuvalEl?.addEventListener(
    'pointerdown',
    () => {
      dragHintEl?.classList.add('gizli');
    },
    { once: true, passive: true }
  );

  // Hero bölüm linklerinden gelen kategori ön-seçimi
  window.addEventListener('ncd:kategori', (e) => {
    const katId = e.detail?.kategoriId || e.detail?.kategori || e.detail;
    if (typeof katId === 'string' && katId) {
      modUygula('rail');
      kategoriSec(katId, true);
    }
  });

  window.addEventListener('ncd:gorunum', (e) => {
    const askidaMi = e.detail?.simdiki === 'aski';
    document.body.classList.toggle('foto-modu', askidaMi && mod === 'detail' && detayGorunum === 'foto');
  });

  detailQtyMinusBtn?.addEventListener('click', () => seriYaz(seriAdet - 1));
  detailQtyPlusBtn?.addEventListener('click', () => seriYaz(seriAdet + 1));
  detailQtyInput?.addEventListener('change', () => seriYaz(detailQtyInput.value));
  detailQtyInput?.addEventListener('blur', () => seriYaz(detailQtyInput.value));

  detailAddBtn?.addEventListener('click', () => {
    seriYaz(detailQtyInput ? detailQtyInput.value : seriAdet);
    const u = aktifUrun();
    if (!u) return;
    const yeniKoli = koliEkle(depo.al().koli, { id: u.id, renk: aktifRenk, seri: seriAdet });
    depo.yaz({ koli: yeniKoli });

    detailAddBtn.textContent = t('genel.kolide');
    detailAddBtn.classList.add('eklendi');
    if (ekleZamanlayici) clearTimeout(ekleZamanlayici);
    ekleZamanlayici = setTimeout(() => {
      detailAddBtn.textContent = t('aski.koliyeEkle');
      detailAddBtn.classList.remove('eklendi');
      ekleZamanlayici = null;
    }, 1500);
  });

  // Klavye gezinimi (yalnızca aski görünümünde, çekmece veya dialog kapalıyken)
  document.addEventListener('keydown', (e) => {
    if (!askiGorunumuAcikMi()) return;
    if (document.body.classList.contains('dialog-acik')) return;
    if (document.body.classList.contains('cekmece-acik')) return;
    const etiket = document.activeElement?.tagName;
    if (etiket === 'INPUT' || etiket === 'TEXTAREA' || etiket === 'SELECT') return;

    if (e.key === 'Escape' && mod === 'detail') {
      e.preventDefault();
      askiyaDon();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      onceki();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      sonraki();
    } else if (
      e.key === 'Enter' &&
      mod === 'rail' &&
      document.activeElement === document.body
    ) {
      e.preventDefault();
      const u = aktifUrun();
      if (u) detayaGir(u.id, aktifRenk);
    }
  });

  kategorileriCiz();
  modUygula('rail');
  seriYaz(1);
  arayuzuCiz();

  return {
    detayaGir,
    askiyaDon,
    callbacks: {
      onHoverProduct(info) {
        if (!info || mod === 'detail') return;
        bilgiIleEsitle(info);
      },
      onSelectProduct(info) {
        bilgiIleEsitle({ ...info, mode: 'detail' });
      },
      onBackToRail(info) {
        bilgiIleEsitle({ ...(info || {}), mode: 'rail' });
      },
      onNextPrev(info) {
        bilgiIleEsitle(info);
      },
      onCategoryChange(info) {
        if (!info) return;
        if (info.categoryId && info.categoryId !== aktifKategori) {
          kategoriSec(info.categoryId, false);
        }
        if (info.activeId) {
          bilgiIleEsitle({ id: info.activeId, index: info.index, total: info.total });
        }
      },
      onQueueState(state) {
        if (!railYuklemeEl) return;
        const hazir = Boolean(state?.ready);
        railYuklemeEl.hidden = hazir;
      },
    },
  };
}
