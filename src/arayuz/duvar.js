import { KATALOG, KATEGORILER, OZELLIK_ETIKETLERI, renkBul } from '../urunler.js';
import { depo } from '../depo.js';
import { koliEkle, koliSeri, koliSil } from '../siparis.js';
import { seriParca, seriYazi } from '../toptan.js';
import { renkKaresiBoya } from './gezinme.js';

const BASE = import.meta.env.BASE_URL || './';
const ILK_GOSTERIM = 12;

const KUMAS_ETIKET = {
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

const YAKA_ETIKET = {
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

const BEL_ETIKET = {
  duz: 'Düz bel',
  'yuksek-kemer': 'Yüksek kemer',
  kordonlu: 'Kordonlu bel',
  'katlamali-bel': 'Katlamalı bel',
  'katlamali-kordonlu': 'Katlamalı kordonlu bel',
};

const PACA_ETIKET = {
  palazzo: 'Bol paça palazzo',
  duz: 'Düz paça',
  ispanyol: 'İspanyol paça',
  balon: 'Balon paça',
  'balon-manset': 'Ribana manşetli balon paça',
  stoperli: 'Stoperli paça',
  dar: 'Dar paça',
};

function turkceNorm(metin) {
  return String(metin || '')
    .toLocaleLowerCase('tr-TR')
    .replace(/ç/g, 'c')
    .replace(/ğ/g, 'g')
    .replace(/ı/g, 'i')
    .replace(/i̇/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ş/g, 's')
    .replace(/ü/g, 'u')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function gorselYol(foto, kucuk = false) {
  return `${BASE}urun/${foto}${kucuk ? '-k' : ''}.webp`;
}

function seriKirpSifir(deger) {
  const sayi = Number.parseInt(String(deger), 10);
  if (!Number.isFinite(sayi) || sayi <= 0) return 0;
  if (sayi > 99) return 99;
  return sayi;
}

function kategoriAdi(kategoriId) {
  return KATEGORILER.find((k) => k.id === kategoriId)?.ad || '';
}

function detayOzeti(urun) {
  const d = urun?.detay;
  if (!d || typeof d !== 'object') return urun?.aciklama || '';
  const parcalar = [];
  if (d.kumas && KUMAS_ETIKET[d.kumas]) parcalar.push(KUMAS_ETIKET[d.kumas]);
  if (d.yaka && YAKA_ETIKET[d.yaka]) parcalar.push(YAKA_ETIKET[d.yaka]);
  if (d.bel && BEL_ETIKET[d.bel]) parcalar.push(BEL_ETIKET[d.bel]);
  if (d.paca && PACA_ETIKET[d.paca]) parcalar.push(PACA_ETIKET[d.paca]);
  if (Array.isArray(d.ozellik)) {
    for (const o of d.ozellik) {
      const etiket = OZELLIK_ETIKETLERI?.[o];
      if (etiket && !parcalar.includes(etiket)) parcalar.push(etiket);
    }
  }
  return parcalar.slice(0, 5).join(' · ') || urun?.aciklama || '';
}

export function duvarKur({ kaydirma, askidaGoster, toptanaGit } = {}) {
  const baslikEl = document.getElementById('duvar-baslik');
  const aramaEl = document.getElementById('duvar-arama');
  const kumasSelectEl = document.getElementById('duvar-kumas');
  const bedenSelectEl = document.getElementById('duvar-beden');
  const kategoriEl = document.getElementById('duvar-kategoriler');
  const izgaraEl = document.getElementById('duvar-izgara');
  const bosEl = document.getElementById('duvar-bos');
  const temizleDugme = document.getElementById('duvar-temizle');
  const devamAlanEl = document.getElementById('duvar-devam-alan');
  const devamDugme = document.getElementById('duvar-devam');

  const dialogEl = document.getElementById('duvar-dialog');
  const dialogGovdeEl = dialogEl?.querySelector('.duvar-dialog-govde') || null;
  const oncekiDugme = document.getElementById('duvar-onceki');
  const sonrakiDugme = document.getElementById('duvar-sonraki');
  const siraEl = document.getElementById('duvar-sira');
  const kapatDugme = document.getElementById('duvar-kapat');
  const buyutecEl = document.getElementById('duvar-buyutec');
  const dialogResimEl = document.getElementById('duvar-dialog-resim');
  const yakinDugme = document.getElementById('duvar-dialog-yakin');
  const kucuklerEl = document.getElementById('duvar-dialog-foto-secim');
  const ucBDugme = document.getElementById('duvar-dialog-3d');

  const dialogKodEl = document.getElementById('duvar-dialog-kod');
  const dialogKategoriEl = document.getElementById('duvar-dialog-kategori');
  const dialogBaslikEl = document.getElementById('duvar-dialog-baslik');
  const dialogDetayEl = document.getElementById('duvar-dialog-detay');
  const dialogBedenEl = document.getElementById('duvar-dialog-beden');
  const tumRenkDugme = document.getElementById('duvar-dialog-tum-renk');
  const renkMatrisEl = document.getElementById('duvar-dialog-renk-matris');
  const dialogOzetEl = document.getElementById('duvar-dialog-ozet');
  const ekleDugme = document.getElementById('duvar-dialog-ekle');
  const kanalBaglanti = document.getElementById('duvar-dialog-kanal');

  if (!izgaraEl) return;

  if (baslikEl) {
    const baslikMetin = `${KATALOG.length} model, seri seri.`;
    const maskeIc = baslikEl.querySelector('.maske-ic');
    if (maskeIc) maskeIc.textContent = baslikMetin;
    else baslikEl.textContent = baslikMetin;
  }

  let aktifKategori = 'tumu';
  let aktifKumas = 'hepsi';
  let aktifBeden = 'hepsi';
  let aramaMetni = '';
  let tumuAcik = false;
  let suzulenListe = KATALOG;

  let acikUrunIndex = -1;
  let acanEleman = null;
  let aktifRenkSayaclari = new Map();
  let yakinAcik = false;
  let ekleZamanlayici = null;
  const satirKontrolleri = new Map();

  const kategoriAdetleri = new Map();
  for (const urun of KATALOG) {
    kategoriAdetleri.set(urun.kategori, (kategoriAdetleri.get(urun.kategori) || 0) + 1);
  }

  const hoverDestekli =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  window.addEventListener('ncd:gorunum', (e) => {
    if (e.detail?.simdiki === 'katalog') {
      izgaraEl.querySelectorAll('.duvar-kart').forEach((k) => k.classList.add('gorundu'));
    } else if (dialogEl?.open) {
      dialogKapat(false);
    }
  });

  function bedenGrubuUygunMu(urun, grup) {
    if (grup === 'hepsi') return true;
    const bedenler = Object.keys(urun?.seri || {});
    if (grup === 'battal') {
      return urun.kategori === 'battal' || bedenler.some((b) => ['3XL', '4XL', '5XL', '6XL'].includes(b));
    }
    if (grup === 'sml') {
      return bedenler.includes('S') && bedenler.includes('L') && !bedenler.includes('XL');
    }
    if (grup === 'sxl') {
      return bedenler.includes('S') && bedenler.includes('XL');
    }
    if (grup === 'm2xl') {
      return bedenler.includes('M') && bedenler.includes('2XL');
    }
    return true;
  }

  function kumasSecenekleriniKur() {
    if (!kumasSelectEl) return;
    while (kumasSelectEl.options.length > 1) {
      kumasSelectEl.remove(1);
    }
    const kumaslar = [...new Set(KATALOG.map((u) => u.detay?.kumas).filter(Boolean))];
    kumaslar.sort((a, b) => (KUMAS_ETIKET[a] || a).localeCompare(KUMAS_ETIKET[b] || b, 'tr'));
    for (const k of kumaslar) {
      const opt = document.createElement('option');
      opt.value = k;
      opt.textContent = KUMAS_ETIKET[k] || k;
      kumasSelectEl.appendChild(opt);
    }
  }

  function kategorileriCiz() {
    if (!kategoriEl) return;
    const mevcutDugmeler = kategoriEl.querySelectorAll('.duvar-kat-dugme');
    if (mevcutDugmeler.length > 0) {
      mevcutDugmeler.forEach((dugme) => {
        dugme.setAttribute('aria-pressed', aktifKategori === dugme.dataset.kategori ? 'true' : 'false');
      });
      return;
    }

    const secenekler = [
      { id: 'tumu', ad: 'Tümü', adet: KATALOG.length },
      ...KATEGORILER.map((k) => ({
        id: k.id,
        ad: k.ad,
        adet: kategoriAdetleri.get(k.id) || 0,
      })),
    ];

    for (const sec of secenekler) {
      const dugme = document.createElement('button');
      dugme.type = 'button';
      dugme.className = 'duvar-kat-dugme';
      dugme.dataset.kategori = sec.id;
      dugme.setAttribute('aria-pressed', aktifKategori === sec.id ? 'true' : 'false');

      const adSpan = document.createElement('span');
      adSpan.textContent = sec.ad;

      const adetSpan = document.createElement('span');
      adetSpan.className = 'duvar-kat-adet';
      adetSpan.textContent = String(sec.adet);

      dugme.appendChild(adSpan);
      dugme.appendChild(adetSpan);

      dugme.addEventListener('click', () => {
        if (aktifKategori === sec.id) return;
        aktifKategori = sec.id;
        kategorileriCiz();
        izgarayiCiz();
      });

      kategoriEl.appendChild(dugme);
    }
  }

  function suz() {
    const aranan = turkceNorm(aramaMetni);
    return KATALOG.filter((urun) => {
      if (aktifKategori !== 'tumu' && urun.kategori !== aktifKategori) return false;
      if (aktifKumas !== 'hepsi' && urun.detay?.kumas !== aktifKumas) return false;
      if (!bedenGrubuUygunMu(urun, aktifBeden)) return false;
      if (!aranan) return true;
      return (
        turkceNorm(urun.kod).includes(aranan) ||
        turkceNorm(urun.ad).includes(aranan)
      );
    });
  }

  function kartOlustur(urun, dizin) {
    const kart = document.createElement('article');
    kart.className = 'duvar-kart gorundu';

    const gorselSarici = document.createElement('div');
    gorselSarici.className = 'duvar-kart-gorsel-sarici';

    const img = document.createElement('img');
    img.className = 'duvar-kart-gorsel duvar-kart-gorsel-ana';
    img.src = gorselYol(urun.foto, true);
    img.alt = `${urun.kod} ${urun.ad}`;
    img.loading = 'lazy';
    img.decoding = 'async';
    gorselSarici.appendChild(img);

    if (urun.foto2 && hoverDestekli) {
      const img2 = document.createElement('img');
      img2.className = 'duvar-kart-gorsel duvar-kart-gorsel-ikinci';
      img2.src = gorselYol(urun.foto2, true);
      img2.alt = '';
      img2.loading = 'lazy';
      img2.decoding = 'async';
      gorselSarici.appendChild(img2);
      gorselSarici.classList.add('cift-gorsel');
    }

    const bilgi = document.createElement('div');
    bilgi.className = 'duvar-kart-bilgi';

    const ustSatir = document.createElement('div');
    ustSatir.className = 'duvar-kart-ust';

    const kodEl = document.createElement('span');
    kodEl.className = 'duvar-kart-kod';
    kodEl.textContent = urun.kod;
    ustSatir.appendChild(kodEl);

    let seciliHizliRenk = urun.renkler[0];

    const ucB = document.createElement('button');
    ucB.type = 'button';
    ucB.className = 'duvar-kart-3d-isaret';
    ucB.textContent = '3D';
    ucB.setAttribute('aria-label', `${urun.kod} ${urun.ad} modelini 3D askıda aç`);
    ucB.addEventListener('click', (e) => {
      e.stopPropagation();
      const renkSec = seciliHizliRenk || urun.renkler[0];
      depo.yaz({ urun: urun.id, renk: renkSec });
      askidaGoster?.(urun.id, renkSec);
    });
    ustSatir.appendChild(ucB);

    bilgi.appendChild(ustSatir);

    const kumasId = urun.detay?.kumas;
    if (kumasId) {
      const kumasChip = document.createElement('span');
      kumasChip.className = 'duvar-kumas-etiket';
      kumasChip.textContent = KUMAS_ETIKET[kumasId] || kumasId;
      bilgi.appendChild(kumasChip);
    }

    const adEl = document.createElement('h3');
    adEl.className = 'duvar-kart-ad';

    const acDugme = document.createElement('button');
    acDugme.type = 'button';
    acDugme.className = 'duvar-kart-ac';
    acDugme.textContent = urun.ad;
    acDugme.setAttribute('aria-label', `${urun.kod} ${urun.ad} hızlı sipariş penceresini aç`);
    acDugme.addEventListener('click', () => {
      dialogAc(dizin, acDugme);
    });
    adEl.appendChild(acDugme);

    const ilkRenkAd = renkBul(seciliHizliRenk)?.ad || seciliHizliRenk;
    const hizliEkle = document.createElement('button');
    hizliEkle.type = 'button';
    hizliEkle.className = 'duvar-hizli-ekle';
    hizliEkle.textContent = '+';
    hizliEkle.setAttribute('aria-label', `${urun.kod} ${urun.ad}, ${ilkRenkAd}, 1 seri fişe ekle`);

    const renklerEl = document.createElement('div');
    renklerEl.className = 'duvar-kart-renkler';
    renklerEl.setAttribute('aria-label', `${urun.renkler.length} renk`);
    for (const rId of urun.renkler) {
      const renk = renkBul(rId);
      const kare = document.createElement('button');
      kare.type = 'button';
      kare.className = 'duvar-renk-kare duvar-renk-kare-btn';
      kare.title = renk?.ad || rId;
      kare.setAttribute('aria-label', `${renk?.ad || rId} rengini seç`);
      kare.setAttribute('aria-pressed', rId === seciliHizliRenk ? 'true' : 'false');
      renkKaresiBoya(kare, renk);
      kare.addEventListener('click', (e) => {
        e.stopPropagation();
        seciliHizliRenk = rId;
        renklerEl.querySelectorAll('.duvar-renk-kare-btn').forEach((d) => {
          d.setAttribute('aria-pressed', d === kare ? 'true' : 'false');
        });
        const rAd = renk?.ad || rId;
        hizliEkle.setAttribute('aria-label', `${urun.kod} ${urun.ad}, ${rAd}, 1 seri fişe ekle`);
      });
      renklerEl.appendChild(kare);
    }

    const seriEl = document.createElement('p');
    seriEl.className = 'duvar-kart-seri';
    seriEl.textContent = `${urun.renkler.length} renk · ${seriParca(urun)} parça/seri`;

    bilgi.appendChild(adEl);
    bilgi.appendChild(renklerEl);
    bilgi.appendChild(seriEl);

    let hizliZamanlayici = null;
    hizliEkle.addEventListener('click', (e) => {
      e.stopPropagation();
      const yeniKoli = koliEkle(depo.al().koli, {
        id: urun.id,
        renk: seciliHizliRenk,
        seri: 1,
      });
      depo.yaz({ koli: yeniKoli });
      hizliEkle.textContent = '+1';
      hizliEkle.classList.add('eklendi');
      if (hizliZamanlayici) clearTimeout(hizliZamanlayici);
      hizliZamanlayici = setTimeout(() => {
        hizliEkle.textContent = '+';
        hizliEkle.classList.remove('eklendi');
        hizliZamanlayici = null;
      }, 900);
    });

    kart.appendChild(gorselSarici);
    kart.appendChild(bilgi);
    kart.appendChild(hizliEkle);
    return kart;
  }

  function izgarayiCiz() {
    suzulenListe = suz();
    const suzgecAktif =
      aktifKategori !== 'tumu' ||
      aktifKumas !== 'hepsi' ||
      aktifBeden !== 'hepsi' ||
      aramaMetni.trim() !== '';
    const gosterilecek =
      suzgecAktif || tumuAcik ? suzulenListe : suzulenListe.slice(0, ILK_GOSTERIM);

    while (izgaraEl.firstChild) izgaraEl.removeChild(izgaraEl.firstChild);

    if (suzulenListe.length === 0) {
      if (bosEl) bosEl.hidden = false;
      if (devamAlanEl) devamAlanEl.hidden = true;
      kaydirma?.yenile();
      return;
    }

    if (bosEl) bosEl.hidden = true;

    const parca = document.createDocumentFragment();
    gosterilecek.forEach((urun, dizin) => {
      parca.appendChild(kartOlustur(urun, dizin));
    });
    izgaraEl.appendChild(parca);

    const kalan = suzulenListe.length - gosterilecek.length;
    if (devamAlanEl && devamDugme) {
      if (kalan > 0) {
        devamDugme.textContent = `Kalan ${kalan} modeli göster`;
        devamAlanEl.hidden = false;
      } else {
        devamAlanEl.hidden = true;
      }
    }

    kaydirma?.yenile();
  }

  function yakinAyarla(acik) {
    yakinAcik = Boolean(acik);
    buyutecEl?.classList.toggle('yakin', yakinAcik);
    if (yakinDugme) {
      yakinDugme.setAttribute('aria-pressed', yakinAcik ? 'true' : 'false');
      const span = yakinDugme.querySelector('span');
      if (span) span.textContent = yakinAcik ? 'Uzaklaştır' : 'Yakınlaştır';
    }
    if (!yakinAcik && dialogResimEl) {
      dialogResimEl.style.transformOrigin = '50% 50%';
    }
  }

  function dialogToplamGuncelle(urun) {
    if (!dialogOzetEl) return;
    let seriToplam = 0;
    for (const adet of aktifRenkSayaclari.values()) {
      seriToplam += adet;
    }
    const parcaToplam = seriToplam * seriParca(urun);
    dialogOzetEl.textContent = `${seriToplam} seri · ${parcaToplam} parça`;
  }

  function dialogUrunCiz(dizin) {
    if (!suzulenListe.length) return;
    acikUrunIndex = (dizin + suzulenListe.length) % suzulenListe.length;
    const urun = suzulenListe[acikUrunIndex];
    if (!urun) return;

    yakinAyarla(false);
    satirKontrolleri.clear();
    if (dialogGovdeEl) dialogGovdeEl.scrollTop = 0;

    if (siraEl) siraEl.textContent = `${acikUrunIndex + 1} / ${suzulenListe.length}`;
    if (oncekiDugme) oncekiDugme.disabled = suzulenListe.length <= 1;
    if (sonrakiDugme) sonrakiDugme.disabled = suzulenListe.length <= 1;

    if (dialogKodEl) dialogKodEl.textContent = urun.kod;
    if (dialogKategoriEl) dialogKategoriEl.textContent = kategoriAdi(urun.kategori);
    if (dialogBaslikEl) dialogBaslikEl.textContent = urun.ad;

    if (dialogDetayEl) {
      const ozet = detayOzeti(urun);
      dialogDetayEl.textContent = ozet;
      dialogDetayEl.hidden = !ozet;
    }

    if (dialogResimEl) {
      dialogResimEl.src = gorselYol(urun.foto, false);
      dialogResimEl.alt = `${urun.kod} ${urun.ad}`;
    }

    // Görsel 1 / 2 geçişi
    if (kucuklerEl) {
      while (kucuklerEl.firstChild) kucuklerEl.removeChild(kucuklerEl.firstChild);
      if (urun.foto2) {
        const fotolar = [urun.foto, urun.foto2];
        fotolar.forEach((foto, i) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'duvar-foto-sekme';
          btn.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
          btn.textContent = `Görsel ${i + 1}`;
          btn.addEventListener('click', () => {
            yakinAyarla(false);
            if (dialogResimEl) dialogResimEl.src = gorselYol(foto, false);
            kucuklerEl.querySelectorAll('.duvar-foto-sekme').forEach((d, j) => {
              d.setAttribute('aria-pressed', j === i ? 'true' : 'false');
            });
          });
          kucuklerEl.appendChild(btn);
        });
        kucuklerEl.hidden = false;
      } else {
        kucuklerEl.hidden = true;
      }
    }

    // Beden paketi özeti
    if (dialogBedenEl) {
      while (dialogBedenEl.firstChild) dialogBedenEl.removeChild(dialogBedenEl.firstChild);
      const birim = seriParca(urun);
      const pill = document.createElement('span');
      pill.className = 'duvar-beden-ozet-yazi';
      pill.textContent = `${seriYazi(urun)} = ${birim} parça / seri`;
      dialogBedenEl.appendChild(pill);
    }

    // Çoklu renk seri matrisi (mevcut koli adetleriyle eşleşir)
    const mevcutKoli = depo.al().koli;
    const birimParca = seriParca(urun);
    aktifRenkSayaclari = new Map();

    if (renkMatrisEl) {
      while (renkMatrisEl.firstChild) renkMatrisEl.removeChild(renkMatrisEl.firstChild);

      for (const rId of urun.renkler) {
        const renk = renkBul(rId);
        const renkAd = renk?.ad || rId;
        const kayit = mevcutKoli.find((k) => k.id === urun.id && k.renk === rId);
        const baslangic = kayit ? seriKirpSifir(kayit.seri) : 0;
        aktifRenkSayaclari.set(rId, baslangic);

        const satir = document.createElement('div');
        satir.className = 'duvar-renk-satir';

        const kimlik = document.createElement('div');
        kimlik.className = 'duvar-renk-kimlik';

        const kare = document.createElement('span');
        kare.className = 'duvar-renk-kare duvar-renk-kare-buyuk';
        kare.setAttribute('aria-hidden', 'true');
        renkKaresiBoya(kare, renk);

        const adKutu = document.createElement('div');
        adKutu.className = 'duvar-renk-ad-kutu';

        const adSpan = document.createElement('span');
        adSpan.className = 'duvar-renk-ad';
        adSpan.textContent = renkAd;

        const altSpan = document.createElement('span');
        altSpan.className = 'duvar-renk-adet-alt';

        adKutu.appendChild(adSpan);
        adKutu.appendChild(altSpan);
        kimlik.appendChild(kare);
        kimlik.appendChild(adKutu);

        const sayac = document.createElement('div');
        sayac.className = 'sayac-kutu duvar-sayac';

        const eksi = document.createElement('button');
        eksi.type = 'button';
        eksi.className = 'sayac-dugme';
        eksi.textContent = '−';
        eksi.setAttribute('aria-label', `${renkAd} serisini azalt`);

        const girdi = document.createElement('input');
        girdi.type = 'number';
        girdi.className = 'sayac-girdi';
        girdi.min = '0';
        girdi.max = '99';
        girdi.inputMode = 'numeric';
        girdi.setAttribute('aria-label', `${renkAd} seri sayısı`);

        const arti = document.createElement('button');
        arti.type = 'button';
        arti.className = 'sayac-dugme';
        arti.textContent = '+';
        arti.setAttribute('aria-label', `${renkAd} serisini artır`);

        function degerYaz(yeniDeger) {
          const v = seriKirpSifir(yeniDeger);
          aktifRenkSayaclari.set(rId, v);
          girdi.value = String(v);
          eksi.disabled = v <= 0;
          arti.disabled = v >= 99;
          altSpan.textContent = v > 0 ? `${v * birimParca} ad.` : '—';
          satir.classList.toggle('secili', v > 0);
          dialogToplamGuncelle(urun);
        }

        satirKontrolleri.set(rId, degerYaz);
        degerYaz(baslangic);

        eksi.addEventListener('click', () => degerYaz((aktifRenkSayaclari.get(rId) || 0) - 1));
        arti.addEventListener('click', () => degerYaz((aktifRenkSayaclari.get(rId) || 0) + 1));
        girdi.addEventListener('input', () => {
          if (girdi.value === '') {
            aktifRenkSayaclari.set(rId, 0);
            altSpan.textContent = '—';
            satir.classList.remove('secili');
            dialogToplamGuncelle(urun);
            return;
          }
          degerYaz(girdi.value);
        });
        girdi.addEventListener('blur', () => degerYaz(girdi.value));

        sayac.appendChild(eksi);
        sayac.appendChild(girdi);
        sayac.appendChild(arti);

        satir.appendChild(kimlik);
        satir.appendChild(sayac);
        renkMatrisEl.appendChild(satir);
      }
    }

    if (tumRenkDugme) {
      tumRenkDugme.hidden = urun.renkler.length <= 1;
    }

    dialogToplamGuncelle(urun);

    if (ekleDugme) ekleDugme.textContent = 'Koliye ekle';
    if (kanalBaglanti) kanalBaglanti.href = urun.kanal;
  }

  function dialogKonumTemizle() {
    if (!dialogEl) return;
    dialogEl.style.top = '';
    dialogEl.style.bottom = '';
    dialogEl.style.margin = '';
    dialogEl.style.height = '';
    dialogEl.style.maxHeight = '';
  }

  function dialogKonumEsitle() {
    if (!dialogEl || !dialogEl.open) return;
    if (window.innerWidth > 900) {
      dialogKonumTemizle();
      return;
    }
    const vv = window.visualViewport;
    const ust = Math.max(0, Math.round(vv ? vv.offsetTop : 0));
    const yukseklik = Math.max(300, Math.round(vv ? vv.height : window.innerHeight));
    const pay = 8;
    const hedefBoy = Math.max(280, yukseklik - pay * 2);
    dialogEl.style.top = `${ust + pay}px`;
    dialogEl.style.bottom = 'auto';
    dialogEl.style.margin = '0 auto';
    dialogEl.style.height = `${hedefBoy}px`;
    dialogEl.style.maxHeight = `${hedefBoy}px`;
  }

  let vvDinleniyor = false;
  function vvBagla() {
    if (vvDinleniyor || !window.visualViewport) return;
    vvDinleniyor = true;
    window.visualViewport.addEventListener('resize', dialogKonumEsitle);
    window.visualViewport.addEventListener('scroll', dialogKonumEsitle);
  }
  function vvCoz() {
    if (!vvDinleniyor || !window.visualViewport) return;
    vvDinleniyor = false;
    window.visualViewport.removeEventListener('resize', dialogKonumEsitle);
    window.visualViewport.removeEventListener('scroll', dialogKonumEsitle);
  }

  function dialogAc(dizin, tetikleyen) {
    if (!dialogEl) return;
    acanEleman = tetikleyen || document.activeElement;
    dialogUrunCiz(dizin);
    kaydirma?.durdur();
    document.body.classList.add('dialog-acik');
    if (typeof dialogEl.showModal === 'function') {
      if (!dialogEl.open) dialogEl.showModal();
    } else {
      dialogEl.setAttribute('open', '');
    }
    dialogKonumEsitle();
    vvBagla();
    kapatDugme?.focus({ preventScroll: true });
  }

  function dialogKapat(odagiGeriVer = true) {
    if (!dialogEl) return;
    yakinAyarla(false);
    dialogResimEl?.removeAttribute('src');
    vvCoz();
    dialogKonumTemizle();
    if (!odagiGeriVer) acanEleman = null;
    kaydirma?.surdur();
    document.body.classList.remove('dialog-acik');
    if (dialogEl.open && typeof dialogEl.close === 'function') {
      dialogEl.close();
      return;
    }
    dialogEl.removeAttribute('open');
    if (odagiGeriVer && acanEleman && typeof acanEleman.focus === 'function') {
      const hedef = acanEleman;
      acanEleman = null;
      hedef.focus({ preventScroll: true });
    }
  }

  dialogEl?.addEventListener('close', () => {
    yakinAyarla(false);
    dialogResimEl?.removeAttribute('src');
    vvCoz();
    dialogKonumTemizle();
    kaydirma?.surdur();
    document.body.classList.remove('dialog-acik');
    if (acanEleman && typeof acanEleman.focus === 'function') {
      const hedef = acanEleman;
      acanEleman = null;
      hedef.focus({ preventScroll: true });
    }
  });

  dialogEl?.addEventListener('click', (e) => {
    if (e.target === dialogEl) dialogKapat(true);
  });

  dialogEl?.addEventListener('keydown', (e) => {
    const etiket = document.activeElement?.tagName;
    if (etiket === 'INPUT' || etiket === 'TEXTAREA') return;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      dialogUrunCiz(acikUrunIndex - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      dialogUrunCiz(acikUrunIndex + 1);
    }
  });

  kapatDugme?.addEventListener('click', () => dialogKapat(true));
  oncekiDugme?.addEventListener('click', () => dialogUrunCiz(acikUrunIndex - 1));
  sonrakiDugme?.addEventListener('click', () => dialogUrunCiz(acikUrunIndex + 1));

  yakinDugme?.addEventListener('click', (e) => {
    e.stopPropagation();
    yakinAyarla(!yakinAcik);
  });

  if (buyutecEl && dialogResimEl) {
    buyutecEl.addEventListener('click', (e) => {
      if (e.target.closest('#duvar-dialog-yakin')) return;
      const rect = buyutecEl.getBoundingClientRect();
      if (!yakinAcik && rect.width > 0 && rect.height > 0) {
        const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
        const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
        dialogResimEl.style.transformOrigin = `${x.toFixed(1)}% ${y.toFixed(1)}%`;
      }
      yakinAyarla(!yakinAcik);
    });

    buyutecEl.addEventListener('mousemove', (e) => {
      if (!yakinAcik) return;
      const rect = buyutecEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
      const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
      dialogResimEl.style.transformOrigin = `${x.toFixed(1)}% ${y.toFixed(1)}%`;
    });
  }

  tumRenkDugme?.addEventListener('click', () => {
    for (const [rId, degerYaz] of satirKontrolleri.entries()) {
      degerYaz((aktifRenkSayaclari.get(rId) || 0) + 1);
    }
  });

  ekleDugme?.addEventListener('click', () => {
    const urun = suzulenListe[acikUrunIndex];
    if (!urun) return;

    let yeniKoli = depo.al().koli;
    for (const rId of urun.renkler) {
      const hedefSeri = aktifRenkSayaclari.get(rId) || 0;
      const varMi = yeniKoli.some((k) => k.id === urun.id && k.renk === rId);
      if (hedefSeri <= 0) {
        if (varMi) yeniKoli = koliSil(yeniKoli, urun.id, rId);
      } else if (varMi) {
        yeniKoli = koliSeri(yeniKoli, urun.id, rId, hedefSeri);
      } else {
        yeniKoli = koliEkle(yeniKoli, { id: urun.id, renk: rId, seri: hedefSeri });
      }
    }

    depo.yaz({ koli: yeniKoli });
    ekleDugme.textContent = 'Koliye eklendi';
    if (ekleZamanlayici) clearTimeout(ekleZamanlayici);
    ekleZamanlayici = setTimeout(() => {
      ekleDugme.textContent = 'Koliye ekle';
      ekleZamanlayici = null;
    }, 1300);
  });

  ucBDugme?.addEventListener('click', () => {
    const urun = suzulenListe[acikUrunIndex];
    if (!urun) return;
    let seciliRenk = urun.renkler[0];
    for (const rId of urun.renkler) {
      if ((aktifRenkSayaclari.get(rId) || 0) > 0) {
        seciliRenk = rId;
        break;
      }
    }
    depo.yaz({ urun: urun.id, renk: seciliRenk });
    dialogKapat(false);
    askidaGoster?.(urun.id, seciliRenk);
  });

  aramaEl?.addEventListener('input', () => {
    aramaMetni = aramaEl.value;
    izgarayiCiz();
  });

  kumasSelectEl?.addEventListener('change', () => {
    aktifKumas = kumasSelectEl.value || 'hepsi';
    izgarayiCiz();
  });

  bedenSelectEl?.addEventListener('change', () => {
    aktifBeden = bedenSelectEl.value || 'hepsi';
    izgarayiCiz();
  });

  temizleDugme?.addEventListener('click', () => {
    aktifKategori = 'tumu';
    aktifKumas = 'hepsi';
    aktifBeden = 'hepsi';
    aramaMetni = '';
    if (aramaEl) aramaEl.value = '';
    if (kumasSelectEl) kumasSelectEl.value = 'hepsi';
    if (bedenSelectEl) bedenSelectEl.value = 'hepsi';
    kategorileriCiz();
    izgarayiCiz();
    aramaEl?.focus();
  });

  devamDugme?.addEventListener('click', () => {
    tumuAcik = true;
    const mevcutSayi = izgaraEl.children.length;
    const kalanlar = suzulenListe.slice(mevcutSayi);
    if (kalanlar.length > 0) {
      const parca = document.createDocumentFragment();
      let ilkYeniKart = null;
      kalanlar.forEach((urun, i) => {
        const kart = kartOlustur(urun, mevcutSayi + i);
        if (!ilkYeniKart) ilkYeniKart = kart;
        parca.appendChild(kart);
      });
      izgaraEl.appendChild(parca);
      if (devamAlanEl) devamAlanEl.hidden = true;
      kaydirma?.yenile();
      ilkYeniKart?.querySelector('.duvar-kart-ac')?.focus({ preventScroll: true });
    } else {
      izgarayiCiz();
    }
  });

  void toptanaGit;

  kumasSecenekleriniKur();
  kategorileriCiz();
  izgarayiCiz();
}
