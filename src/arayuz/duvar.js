import { KATALOG, KATEGORILER, OZELLIK_ETIKETLERI, renkBul } from '../urunler.js';
import { depo } from '../depo.js';
import * as siparisMod from '../siparis.js';
import { koliOzeti, seriParca, seriYazi } from '../toptan.js';
import { renkKaresiBoya } from './gezinme.js';
import { t, dilAl } from '../i18n.js';

const { koliEkle, koliSeri, koliSil, whatsappAdresi } = siparisMod;

const BASE = import.meta.env.BASE_URL || './';
const ILK_GOSTERIM = 24;
const BEDEN_SIRASI = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL', '6XL'];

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

const HIZLI_EKLE_ETIKET = {
  tr: '+1 Seri',
  en: '+1 Run',
  ru: '+1 сер.',
  ar: '+1 سيريا',
};

const RENK_SAYI_ETIKET = {
  tr: (n) => `${n} renk`,
  en: (n) => `${n} colors`,
  ru: (n) => `${n} цв.`,
  ar: (n) => `${n} ألوان`,
};

const GORSEL_ETIKET = {
  tr: (i) => `Görsel ${i}`,
  en: (i) => `Photo ${i}`,
  ru: (i) => `Фото ${i}`,
  ar: (i) => `صورة ${i}`,
};

const YAKINLASTIR_ETIKET = {
  tr: ['Yakınlaştır', 'Uzaklaştır'],
  en: ['Zoom in', 'Zoom out'],
  ru: ['Увеличить', 'Уменьшить'],
  ar: ['تكبير', 'تصغير'],
};

const ADET_KISA = {
  tr: 'ad.',
  en: 'pcs',
  ru: 'шт.',
  ar: 'قطعة',
};

function ceviri(anahtar, yedek, degiskenler) {
  try {
    const sonuc = t(anahtar, degiskenler);
    if (sonuc && sonuc !== anahtar) return sonuc;
  } catch {
    // yedek metne dön
  }
  if (!degiskenler) return yedek;
  return String(yedek).replace(/\{(\w+)\}/g, (_, k) =>
    degiskenler[k] !== undefined ? String(degiskenler[k]) : `{${k}}`
  );
}

function aktifDilKodu() {
  try {
    return dilAl() || 'tr';
  } catch {
    return 'tr';
  }
}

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

function kodNorm(metin) {
  return turkceNorm(metin).replace(/[\s\-_]+/g, '');
}

const YENI_IDLER = new Set(
  [...KATALOG]
    .sort((a, b) => Number(b.foto || 0) - Number(a.foto || 0))
    .slice(0, 12)
    .map((u) => u.id)
);

function sardonluMu(urun) {
  return (
    urun?.detay?.kumas === 'sardonlu' ||
    urun?.detay?.kumas === 'kore' ||
    Boolean(urun?.detay?.ozellik?.includes('sardonlu-ic'))
  );
}

function yuksekBelMi(urun) {
  return urun?.detay?.bel === 'yuksek-kemer';
}

function urunAramaSkoru(urun, arananNorm, arananKod) {
  if (!arananNorm) return 0;
  const uKodNorm = kodNorm(urun.kod);
  if (arananKod && uKodNorm === arananKod) return 100;
  if (arananKod && uKodNorm.startsWith(arananKod)) return 85;
  if (arananKod && uKodNorm.includes(arananKod)) return 70;

  const uAdNorm = turkceNorm(urun.ad);
  if (uAdNorm.startsWith(arananNorm)) return 60;
  if (uAdNorm.includes(arananNorm)) return 50;

  const kumasHam = urun.detay?.kumas || '';
  const kumasNorm = turkceNorm(`${KUMAS_ETIKET[kumasHam] || ''} ${kumasHam}`);
  if (kumasNorm.includes(arananNorm)) return 40;

  if (Array.isArray(urun.renkler)) {
    for (const rId of urun.renkler) {
      const rAd = renkBul(rId)?.ad || rId;
      if (turkceNorm(rAd).includes(arananNorm)) return 35;
    }
  }

  if (Array.isArray(urun.detay?.ozellik)) {
    for (const oz of urun.detay.ozellik) {
      const etiket = OZELLIK_ETIKETLERI?.[oz] || oz;
      if (turkceNorm(etiket).includes(arananNorm)) return 30;
    }
  }

  return 0;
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

function bedenAraligi(urun) {
  const anahtarlar = Object.keys(urun?.seri || {});
  if (anahtarlar.length === 0) return '';
  const sirali = [
    ...BEDEN_SIRASI.filter((b) => Object.hasOwn(urun.seri, b)),
    ...anahtarlar.filter((b) => !BEDEN_SIRASI.includes(b)),
  ];
  if (sirali.length <= 3) return sirali.join('-');
  return `${sirali[0]}-${sirali[sirali.length - 1]}`;
}

function seriRozetMetni(urun) {
  const n = seriParca(urun);
  const aralik = bedenAraligi(urun);
  const temel = ceviri('katalog.seriRozet', `${n}'lı Seri`, { n });
  return aralik ? `${temel} · ${aralik}` : temel;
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

function urunPaylasimLinki(urun) {
  const origin = window.location.origin || '';
  const pathname = window.location.pathname || '';
  return `${origin}${pathname}#katalog?urun=${encodeURIComponent(urun.kod)}`;
}

async function panoyaKopyala(metin) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(metin);
      return true;
    } catch {
      // yedek yola düş
    }
  }
  try {
    const alan = document.createElement('textarea');
    alan.value = metin;
    alan.setAttribute('readonly', '');
    alan.style.position = 'fixed';
    alan.style.top = '-9999px';
    alan.style.left = '-9999px';
    alan.style.opacity = '0';
    document.body.appendChild(alan);
    alan.select();
    alan.setSelectionRange(0, metin.length);
    const basarili = document.execCommand('copy');
    alan.remove();
    return Boolean(basarili);
  } catch {
    return false;
  }
}

function hashUrunKoduAl(hashStr = window.location.hash) {
  const ham = String(hashStr || '');
  const qIndex = ham.indexOf('?');
  if (qIndex === -1) return null;
  try {
    const params = new URLSearchParams(ham.slice(qIndex + 1));
    const kod = params.get('urun');
    return kod ? kod.trim() : null;
  } catch {
    return null;
  }
}

function svgOlustur(viewBox, yollar, sinif = 'duvar-ikon') {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', viewBox);
  svg.setAttribute('fill', 'none');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.classList.add(sinif);
  for (const d of yollar) {
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', d);
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '1.5');
    path.setAttribute('stroke-linecap', 'square');
    path.setAttribute('stroke-linejoin', 'miter');
    svg.appendChild(path);
  }
  return svg;
}

function paylasIkonOlustur() {
  return svgOlustur('0 0 16 16', [
    'M6.5 9.5L9.5 6.5',
    'M7.5 4.5L9 3C10.1 1.9 11.9 1.9 13 3C14.1 4.1 14.1 5.9 13 7L11.5 8.5',
    'M8.5 11.5L7 13C5.9 14.1 4.1 14.1 3 13C1.9 11.9 1.9 10.1 3 9L4.5 7.5',
  ]);
}

function izgaraIkonOlustur() {
  return svgOlustur('0 0 16 16', [
    'M2 2H6.5V6.5H2V2Z',
    'M9.5 2H14V6.5H9.5V2Z',
    'M2 9.5H6.5V14H2V9.5Z',
    'M9.5 9.5H14V14H9.5V9.5Z',
  ]);
}

function tabloIkonOlustur() {
  return svgOlustur('0 0 16 16', [
    'M2 3.5H14',
    'M2 8H14',
    'M2 12.5H14',
  ]);
}

export function duvarKur({ kaydirma, askidaGoster, toptanaGit } = {}) {
  const bolumEl = document.getElementById('duvar');
  const ustEl = bolumEl?.querySelector('.duvar-ust') || null;
  const aramaKutuEl = bolumEl?.querySelector('.duvar-arama-kutu') || null;
  const baslikEl = document.getElementById('duvar-baslik');
  const aramaEl = document.getElementById('duvar-arama');
  const kumasSelectEl = document.getElementById('duvar-kumas');
  const bedenSelectEl = document.getElementById('duvar-beden');
  const kategoriEl = document.getElementById('duvar-kategoriler');
  const izgaraEl = document.getElementById('duvar-izgara');
  const bosEl = document.getElementById('duvar-bos');
  const bosMetinEl = bosEl?.querySelector('p') || null;
  const temizleDugme = document.getElementById('duvar-temizle');
  const devamAlanEl = document.getElementById('duvar-devam-alan');
  const devamDugme = document.getElementById('duvar-devam');

  const dialogEl = document.getElementById('duvar-dialog');
  const dialogUstCubukEl = dialogEl?.querySelector('.duvar-dialog-ust-cubuk') || null;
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

  let aktifKategori = 'tumu';
  let aktifKumas = 'hepsi';
  let aktifBeden = 'hepsi';
  let aktifHizliChip = null; // 'yeni' | 'sardonlu' | 'yuksek-bel' | null
  let aramaMetni = '';
  let tumuAcik = false;
  let gorunumModu = 'izgara'; // 'izgara' | 'tablo'
  let suzulenListe = KATALOG;

  let acikUrunIndex = -1;
  let acanEleman = null;
  let aktifRenkSayaclari = new Map();
  let lightboxAcik = false;
  let ekleZamanlayici = null;
  let toastZamanlayici = null;
  let oncekiKoliSeri = 0;
  const satirKontrolleri = new Map();
  const tabloSatirGuncelleyicileri = new Map();

  const kategoriAdetleri = new Map();
  for (const urun of KATALOG) {
    kategoriAdetleri.set(urun.kategori, (kategoriAdetleri.get(urun.kategori) || 0) + 1);
  }

  const hoverDestekli =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // --- Toast Bildirimi (hem sayfa içi hem dialog top-layer uyumlu) ---
  let duvarToastEl = null;
  function toastGoster(mesaj) {
    if (!duvarToastEl) {
      duvarToastEl = document.createElement('div');
      duvarToastEl.className = 'duvar-toast';
      duvarToastEl.setAttribute('role', 'status');
      duvarToastEl.setAttribute('aria-live', 'polite');
      duvarToastEl.hidden = true;
    }
    const hedefKap = dialogEl?.open ? dialogEl : bolumEl || document.body;
    if (duvarToastEl.parentElement !== hedefKap) {
      hedefKap.appendChild(duvarToastEl);
    }
    duvarToastEl.textContent = mesaj;
    duvarToastEl.hidden = false;
    duvarToastEl.classList.add('gorunur');
    if (toastZamanlayici) clearTimeout(toastZamanlayici);
    toastZamanlayici = setTimeout(() => {
      duvarToastEl.classList.remove('gorunur');
      setTimeout(() => {
        if (!duvarToastEl.classList.contains('gorunur')) {
          duvarToastEl.hidden = true;
        }
      }, 200);
      toastZamanlayici = null;
    }, 1800);
  }

  // --- Paylaşım yardımcısı ---
  async function urunLinkiniPaylas(urun, dugme) {
    if (!urun) return;
    const url = urunPaylasimLinki(urun);
    await panoyaKopyala(url);
    const kopyalandiMetin = ceviri('katalog.linkKopyalandi', 'Kopyalandı ✓');
    toastGoster(`${urun.kod} · ${kopyalandiMetin}`);
    if (dugme) {
      dugme.classList.add('kopyalandi');
      const metinSpan = dugme.querySelector('.duvar-paylas-yazi');
      const eskiMetin = metinSpan ? metinSpan.textContent : null;
      if (metinSpan) metinSpan.textContent = kopyalandiMetin;
      if (dugme._paylasZaman) clearTimeout(dugme._paylasZaman);
      dugme._paylasZaman = setTimeout(() => {
        dugme.classList.remove('kopyalandi');
        if (metinSpan && eskiMetin !== null) {
          metinSpan.textContent = ceviri('dialog.paylas', 'Paylaş');
        }
        dugme._paylasZaman = null;
      }, 1500);
    }
  }

  // --- Dialog üst çubuğuna Paylaş düğmesi ekle ---
  let dialogPaylasDugme = null;
  if (dialogUstCubukEl && kapatDugme) {
    let sagGrup = dialogUstCubukEl.querySelector('.duvar-dialog-ust-sag');
    if (!sagGrup) {
      sagGrup = document.createElement('div');
      sagGrup.className = 'duvar-dialog-ust-sag';
      dialogPaylasDugme = document.createElement('button');
      dialogPaylasDugme.type = 'button';
      dialogPaylasDugme.id = 'duvar-dialog-paylas';
      dialogPaylasDugme.className = 'duvar-paylas-dugme duvar-dialog-paylas';
      dialogPaylasDugme.appendChild(paylasIkonOlustur());
      const yazi = document.createElement('span');
      yazi.className = 'duvar-paylas-yazi';
      yazi.textContent = ceviri('dialog.paylas', 'Paylaş');
      dialogPaylasDugme.appendChild(yazi);
      dialogPaylasDugme.addEventListener('click', () => {
        const urun = suzulenListe[acikUrunIndex];
        if (urun) urunLinkiniPaylas(urun, dialogPaylasDugme);
      });
      kapatDugme.parentElement.insertBefore(sagGrup, kapatDugme);
      sagGrup.appendChild(dialogPaylasDugme);
      sagGrup.appendChild(kapatDugme);
    } else {
      dialogPaylasDugme = sagGrup.querySelector('#duvar-dialog-paylas');
    }
  }

  // --- Grid ↔ Toptan Tablo (Linesheet) Görünüm Seçici ---
  let gorunumSeciciEl = null;
  let izgaraModDugme = null;
  let tabloModDugme = null;
  if (ustEl) {
    gorunumSeciciEl = ustEl.querySelector('.katalog-gorunum-secici');
    if (!gorunumSeciciEl) {
      gorunumSeciciEl = document.createElement('div');
      gorunumSeciciEl.className = 'katalog-gorunum-secici';
      gorunumSeciciEl.setAttribute('role', 'group');

      izgaraModDugme = document.createElement('button');
      izgaraModDugme.type = 'button';
      izgaraModDugme.className = 'katalog-gorunum-dugme';
      izgaraModDugme.dataset.gorunumMod = 'izgara';
      izgaraModDugme.setAttribute('aria-pressed', 'true');
      izgaraModDugme.appendChild(izgaraIkonOlustur());
      const izgaraYazi = document.createElement('span');
      izgaraYazi.className = 'katalog-gorunum-yazi';
      izgaraModDugme.appendChild(izgaraYazi);

      tabloModDugme = document.createElement('button');
      tabloModDugme.type = 'button';
      tabloModDugme.className = 'katalog-gorunum-dugme';
      tabloModDugme.dataset.gorunumMod = 'tablo';
      tabloModDugme.setAttribute('aria-pressed', 'false');
      tabloModDugme.appendChild(tabloIkonOlustur());
      const tabloYazi = document.createElement('span');
      tabloYazi.className = 'katalog-gorunum-yazi';
      tabloModDugme.appendChild(tabloYazi);

      gorunumSeciciEl.appendChild(izgaraModDugme);
      gorunumSeciciEl.appendChild(tabloModDugme);

      if (aramaKutuEl) {
        aramaKutuEl.appendChild(gorunumSeciciEl);
      } else {
        ustEl.appendChild(gorunumSeciciEl);
      }

      izgaraModDugme.addEventListener('click', () => {
        if (gorunumModu === 'izgara') return;
        gorunumModu = 'izgara';
        gorunumSeciciGuncelle();
        izgarayiCiz();
      });

      tabloModDugme.addEventListener('click', () => {
        if (gorunumModu === 'tablo') return;
        gorunumModu = 'tablo';
        gorunumSeciciGuncelle();
        izgarayiCiz();
      });
    } else {
      izgaraModDugme = gorunumSeciciEl.querySelector('[data-gorunum-mod="izgara"]');
      tabloModDugme = gorunumSeciciEl.querySelector('[data-gorunum-mod="tablo"]');
    }
  }

  function gorunumSeciciGuncelle() {
    if (!izgaraModDugme || !tabloModDugme) return;
    izgaraModDugme.setAttribute('aria-pressed', gorunumModu === 'izgara' ? 'true' : 'false');
    tabloModDugme.setAttribute('aria-pressed', gorunumModu === 'tablo' ? 'true' : 'false');
    const izgaraLabel = ceviri('katalog.gorunumIzgara', 'Izgara');
    const tabloLabel = ceviri('katalog.gorunumTablo', 'Toptan Tablo');
    const s1 = izgaraModDugme.querySelector('.katalog-gorunum-yazi');
    const s2 = tabloModDugme.querySelector('.katalog-gorunum-yazi');
    if (s1) s1.textContent = izgaraLabel;
    if (s2) s2.textContent = tabloLabel;
    izgaraModDugme.setAttribute('aria-label', izgaraLabel);
    tabloModDugme.setAttribute('aria-label', tabloLabel);
  }

  // --- Canlı Yapışkan Koli Özeti Çubuğu (.katalog-koli-bar) ---
  let koliBarEl = null;
  let koliBarOzetEl = null;
  let koliBarFisDugme = null;
  let koliBarWaLink = null;

  if (bolumEl) {
    koliBarEl = bolumEl.querySelector('.katalog-koli-bar');
    if (!koliBarEl) {
      koliBarEl = document.createElement('div');
      koliBarEl.className = 'katalog-koli-bar bos';
      koliBarEl.setAttribute('role', 'region');
      koliBarEl.setAttribute('aria-live', 'polite');

      const sol = document.createElement('div');
      sol.className = 'katalog-koli-bar-bilgi';

      const nokta = document.createElement('span');
      nokta.className = 'katalog-koli-bar-nokta';
      nokta.setAttribute('aria-hidden', 'true');

      koliBarOzetEl = document.createElement('strong');
      koliBarOzetEl.className = 'katalog-koli-bar-ozet';

      sol.appendChild(nokta);
      sol.appendChild(koliBarOzetEl);

      const eylemler = document.createElement('div');
      eylemler.className = 'katalog-koli-bar-eylemler';

      koliBarFisDugme = document.createElement('button');
      koliBarFisDugme.type = 'button';
      koliBarFisDugme.className = 'katalog-koli-bar-dugme katalog-koli-bar-fis';
      koliBarFisDugme.setAttribute('data-git', 'siparis');

      koliBarWaLink = document.createElement('a');
      koliBarWaLink.className = 'katalog-koli-bar-dugme katalog-koli-bar-wa';
      koliBarWaLink.target = '_blank';
      koliBarWaLink.rel = 'noopener noreferrer';
      koliBarWaLink.addEventListener('click', (e) => {
        if (typeof siparisMod.whatsappExcelIleGonder === 'function') {
          e.preventDefault();
          siparisMod.whatsappExcelIleGonder(depo.al().koli);
        }
      });

      eylemler.appendChild(koliBarFisDugme);
      eylemler.appendChild(koliBarWaLink);

      koliBarEl.appendChild(sol);
      koliBarEl.appendChild(eylemler);
      bolumEl.appendChild(koliBarEl);
    } else {
      koliBarOzetEl = koliBarEl.querySelector('.katalog-koli-bar-ozet');
      koliBarFisDugme = koliBarEl.querySelector('.katalog-koli-bar-fis');
      koliBarWaLink = koliBarEl.querySelector('.katalog-koli-bar-wa');
    }
  }

  function koliBarGuncelle(koli = depo.al().koli, nabiz = false) {
    if (!koliBarEl) return;
    const ozet = koliOzeti(koli);
    const dolu = ozet.seri > 0;
    koliBarEl.classList.toggle('dolu', dolu);
    koliBarEl.classList.toggle('bos', !dolu);

    if (koliBarOzetEl) {
      koliBarOzetEl.textContent = ceviri(
        'katalog.koliOzet',
        `${ozet.seri} Seri · ${ozet.parca} Parça`,
        { n: ozet.seri, p: ozet.parca }
      );
    }
    if (koliBarFisDugme) {
      koliBarFisDugme.textContent = ceviri('katalog.fisiAc', 'Sipariş Fişi');
    }
    if (koliBarWaLink) {
      koliBarWaLink.textContent = ceviri('katalog.whatsappGonder', 'WhatsApp');
      koliBarWaLink.href = whatsappAdresi(koli);
    }

    if (nabiz && ozet.seri > oncekiKoliSeri) {
      koliBarEl.classList.remove('sicra');
      void koliBarEl.offsetWidth;
      koliBarEl.classList.add('sicra');
    }
    oncekiKoliSeri = ozet.seri;
  }

  function statikMetinleriGuncelle() {
    const dil = aktifDilKodu();
    if (baslikEl) {
      const baslikMetin =
        dil === 'tr'
          ? `${KATALOG.length} model, seri seri.`
          : `${ceviri('katalog.baslik', 'Toptan Katalog')} · ${KATALOG.length}`;
      const maskeIc = baslikEl.querySelector('.maske-ic');
      if (maskeIc) maskeIc.textContent = baslikMetin;
      else baslikEl.textContent = baslikMetin;
    }
    if (aramaEl) {
      const ph = ceviri('katalog.araPlaceholder', 'Kod ya da model ara');
      aramaEl.placeholder = ph;
      aramaEl.setAttribute('aria-label', ph);
    }
    if (kumasSelectEl && kumasSelectEl.options[0]) {
      kumasSelectEl.options[0].textContent = ceviri('katalog.tumKumaslar', 'Tüm kumaşlar');
    }
    if (bedenSelectEl && bedenSelectEl.options[0]) {
      bedenSelectEl.options[0].textContent = ceviri('katalog.tumBedenler', 'Tüm bedenler');
    }
    if (bosMetinEl) {
      bosMetinEl.textContent = ceviri('katalog.sonucYok', 'Aramanıza uygun model bulunamadı.');
    }
    if (temizleDugme) {
      temizleDugme.textContent = ceviri('katalog.filtreTemizle', 'Süzgeci temizle');
    }
    if (dialogPaylasDugme) {
      const span = dialogPaylasDugme.querySelector('.duvar-paylas-yazi');
      if (span && !dialogPaylasDugme.classList.contains('kopyalandi')) {
        span.textContent = ceviri('dialog.paylas', 'Paylaş');
      }
      dialogPaylasDugme.setAttribute('aria-label', ceviri('katalog.linkKopyala', 'Linki kopyala'));
    }
    if (kapatDugme) {
      kapatDugme.setAttribute('aria-label', ceviri('dialog.kapat', 'Kapat'));
    }
    if (oncekiDugme) {
      oncekiDugme.setAttribute('aria-label', ceviri('dialog.onceki', 'Önceki'));
    }
    if (sonrakiDugme) {
      sonrakiDugme.setAttribute('aria-label', ceviri('dialog.sonraki', 'Sonraki'));
    }
    if (ucBDugme) {
      ucBDugme.textContent = ceviri('dialog.askiGor', '3D Askıda İncele');
    }
    gorunumSeciciGuncelle();
    koliBarGuncelle(depo.al().koli, false);
  }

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
    const tumuAd = ceviri('katalog.tumu', 'Tümü');
    const mevcutDugmeler = kategoriEl.querySelectorAll('.duvar-kat-dugme');
    if (mevcutDugmeler.length > 0) {
      mevcutDugmeler.forEach((dugme) => {
        dugme.setAttribute('aria-pressed', aktifKategori === dugme.dataset.kategori ? 'true' : 'false');
        if (dugme.dataset.kategori === 'tumu') {
          const adSpan = dugme.querySelector('span');
          if (adSpan) adSpan.textContent = tumuAd;
        }
      });
      return;
    }

    const secenekler = [
      { id: 'tumu', ad: tumuAd, adet: KATALOG.length },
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
        if (aktifKategori === sec.id && !aktifHizliChip) return;
        aktifKategori = sec.id;
        aktifHizliChip = null;
        aktifChipBarGuncelle();
        kategorileriCiz();
        izgarayiCiz();
      });

      kategoriEl.appendChild(dugme);
    }
  }

  function kategoriSec(kat) {
    const hedef = String(kat || 'tumu').trim().toLowerCase();
    const gecerli = hedef === 'tumu' || KATEGORILER.some((k) => k.id === hedef);
    const yeniKat = gecerli ? hedef : 'tumu';
    aktifKategori = yeniKat;
    aktifHizliChip = null;
    aktifChipBarGuncelle();
    kategorileriCiz();
    izgarayiCiz();
  }

  // --- Aktif Hızlı Filtre Rozeti (Yeni Gelenler / Şardonlu / Yüksek Bel) ---
  let hizliChipBarEl = null;
  if (ustEl) {
    hizliChipBarEl = document.createElement('div');
    hizliChipBarEl.className = 'duvar-aktif-chip-bar';
    hizliChipBarEl.hidden = true;
    ustEl.appendChild(hizliChipBarEl);
  }

  const HIZLI_CHIPLER = [
    {
      id: 'yeni',
      ad: 'Yeni Gelenler',
      adet: YENI_IDLER.size,
      uygula: () => {
        aktifKategori = 'tumu';
        aktifKumas = 'hepsi';
        aktifBeden = 'hepsi';
        aktifHizliChip = 'yeni';
        aramaMetni = '';
        if (aramaEl) aramaEl.value = '';
        if (kumasSelectEl) kumasSelectEl.value = 'hepsi';
        if (bedenSelectEl) bedenSelectEl.value = 'hepsi';
      },
    },
    {
      id: 'sardonlu',
      ad: 'Şardonlu / Kışlık',
      adet: KATALOG.filter(sardonluMu).length,
      uygula: () => {
        aktifKategori = 'tumu';
        aktifKumas = 'hepsi';
        aktifBeden = 'hepsi';
        aktifHizliChip = 'sardonlu';
        aramaMetni = '';
        if (aramaEl) aramaEl.value = '';
        if (kumasSelectEl) kumasSelectEl.value = 'hepsi';
        if (bedenSelectEl) bedenSelectEl.value = 'hepsi';
      },
    },
    {
      id: 'battal',
      ad: 'Büyük Beden',
      adet: KATALOG.filter((u) => u.kategori === 'battal').length,
      uygula: () => {
        aktifKategori = 'battal';
        aktifKumas = 'hepsi';
        aktifBeden = 'hepsi';
        aktifHizliChip = null;
        aramaMetni = '';
        if (aramaEl) aramaEl.value = '';
        if (kumasSelectEl) kumasSelectEl.value = 'hepsi';
        if (bedenSelectEl) bedenSelectEl.value = 'hepsi';
      },
    },
    {
      id: 'yuksek-bel',
      ad: 'Yüksek Bel',
      adet: KATALOG.filter(yuksekBelMi).length,
      uygula: () => {
        aktifKategori = 'tumu';
        aktifKumas = 'hepsi';
        aktifBeden = 'hepsi';
        aktifHizliChip = 'yuksek-bel';
        aramaMetni = '';
        if (aramaEl) aramaEl.value = '';
        if (kumasSelectEl) kumasSelectEl.value = 'hepsi';
        if (bedenSelectEl) bedenSelectEl.value = 'hepsi';
      },
    },
    {
      id: 'body',
      ad: 'Body',
      adet: KATALOG.filter((u) => u.kategori === 'body').length,
      uygula: () => {
        aktifKategori = 'body';
        aktifKumas = 'hepsi';
        aktifBeden = 'hepsi';
        aktifHizliChip = null;
        aramaMetni = '';
        if (aramaEl) aramaEl.value = '';
        if (kumasSelectEl) kumasSelectEl.value = 'hepsi';
        if (bedenSelectEl) bedenSelectEl.value = 'hepsi';
      },
    },
    {
      id: 'modal',
      ad: 'Modal',
      adet: KATALOG.filter((u) => u.detay?.kumas === 'modal').length,
      uygula: () => {
        aktifKategori = 'tumu';
        aktifKumas = 'modal';
        aktifBeden = 'hepsi';
        aktifHizliChip = null;
        aramaMetni = '';
        if (aramaEl) aramaEl.value = '';
        if (kumasSelectEl) kumasSelectEl.value = 'modal';
        if (bedenSelectEl) bedenSelectEl.value = 'hepsi';
      },
    },
  ];

  function aktifChipBarGuncelle() {
    if (!hizliChipBarEl) return;
    while (hizliChipBarEl.firstChild) hizliChipBarEl.removeChild(hizliChipBarEl.firstChild);
    if (!aktifHizliChip) {
      hizliChipBarEl.hidden = true;
      return;
    }
    const chip = HIZLI_CHIPLER.find((c) => c.id === aktifHizliChip);
    if (!chip) {
      hizliChipBarEl.hidden = true;
      return;
    }
    const rozet = document.createElement('button');
    rozet.type = 'button';
    rozet.className = 'duvar-aktif-chip-dugme';
    rozet.textContent = `${chip.ad} ×`;
    rozet.setAttribute('aria-label', `${chip.ad} filtresini kaldır`);
    rozet.addEventListener('click', () => {
      aktifHizliChip = null;
      aktifChipBarGuncelle();
      izgarayiCiz();
    });
    hizliChipBarEl.appendChild(rozet);
    hizliChipBarEl.hidden = false;
  }

  // --- Anlık Görsel Arama Öneri Açılır Listesi (.duvar-arama-oneri) ---
  let aramaSariciEl = null;
  let aramaOneriEl = null;
  let oneriAcik = false;
  let oneriSeciliIndex = -1;
  let oneriOgeler = [];

  if (aramaEl && aramaEl.parentElement) {
    aramaSariciEl = document.createElement('div');
    aramaSariciEl.className = 'duvar-arama-sarici';
    aramaEl.parentElement.insertBefore(aramaSariciEl, aramaEl);
    aramaSariciEl.appendChild(aramaEl);

    aramaEl.setAttribute('role', 'combobox');
    aramaEl.setAttribute('aria-expanded', 'false');
    aramaEl.setAttribute('aria-autocomplete', 'list');
    aramaEl.setAttribute('aria-controls', 'duvar-arama-oneri');

    aramaOneriEl = document.createElement('div');
    aramaOneriEl.id = 'duvar-arama-oneri';
    aramaOneriEl.className = 'duvar-arama-oneri';
    aramaOneriEl.setAttribute('role', 'listbox');
    aramaOneriEl.hidden = true;
    aramaSariciEl.appendChild(aramaOneriEl);
  }

  function oneriKapat() {
    if (!aramaOneriEl) return;
    oneriAcik = false;
    oneriSeciliIndex = -1;
    aramaOneriEl.hidden = true;
    aramaEl?.setAttribute('aria-expanded', 'false');
  }

  function oneriAktifVurgula(yeniIndex) {
    if (!oneriOgeler.length) {
      oneriSeciliIndex = -1;
      return;
    }
    oneriSeciliIndex = (yeniIndex + oneriOgeler.length) % oneriOgeler.length;
    oneriOgeler.forEach((oge, idx) => {
      const secili = idx === oneriSeciliIndex;
      oge.el.classList.toggle('aktif', secili);
      oge.el.setAttribute('aria-selected', secili ? 'true' : 'false');
      if (secili) {
        oge.el.scrollIntoView({ block: 'nearest' });
      }
    });
  }

  function oneriCiz() {
    if (!aramaOneriEl) return;
    while (aramaOneriEl.firstChild) aramaOneriEl.removeChild(aramaOneriEl.firstChild);
    oneriOgeler = [];
    oneriSeciliIndex = -1;

    const ham = aramaEl ? aramaEl.value.trim() : '';
    const arananNorm = turkceNorm(ham);
    const arananKod = kodNorm(ham);

    if (!arananNorm) {
      const baslik = document.createElement('div');
      baslik.className = 'duvar-oneri-baslik';
      baslik.textContent = ceviri('katalog.hizliKesfet', 'Hızlı keşfet');
      aramaOneriEl.appendChild(baslik);

      const chipGrup = document.createElement('div');
      chipGrup.className = 'duvar-oneri-chipler';

      for (const chip of HIZLI_CHIPLER) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'duvar-oneri-chip';
        btn.setAttribute('role', 'option');
        btn.setAttribute('aria-selected', 'false');

        const adSpan = document.createElement('span');
        adSpan.textContent = chip.ad;
        const adetSpan = document.createElement('span');
        adetSpan.className = 'duvar-oneri-chip-adet';
        adetSpan.textContent = String(chip.adet);

        btn.appendChild(adSpan);
        btn.appendChild(adetSpan);

        const tetikle = () => {
          chip.uygula();
          kategorileriCiz();
          aktifChipBarGuncelle();
          izgarayiCiz();
          oneriKapat();
        };

        btn.addEventListener('mousedown', (e) => e.preventDefault());
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          tetikle();
        });

        chipGrup.appendChild(btn);
        oneriOgeler.push({ el: btn, tetikle });
      }

      aramaOneriEl.appendChild(chipGrup);
      aramaOneriEl.hidden = false;
      oneriAcik = true;
      aramaEl?.setAttribute('aria-expanded', 'true');
      return;
    }

    const eslesenler = KATALOG
      .map((urun) => ({ urun, skor: urunAramaSkoru(urun, arananNorm, arananKod) }))
      .filter((x) => x.skor > 0)
      .sort((a, b) => b.skor - a.skor)
      .slice(0, 6);

    if (eslesenler.length === 0) {
      const bos = document.createElement('div');
      bos.className = 'duvar-oneri-bos';
      bos.textContent = ceviri('katalog.sonucYok', 'Aramanıza uygun model bulunamadı.');
      aramaOneriEl.appendChild(bos);
      aramaOneriEl.hidden = false;
      oneriAcik = true;
      aramaEl?.setAttribute('aria-expanded', 'true');
      return;
    }

    const liste = document.createElement('div');
    liste.className = 'duvar-oneri-liste';

    for (const { urun } of eslesenler) {
      const satir = document.createElement('button');
      satir.type = 'button';
      satir.className = 'duvar-oneri-satir';
      satir.setAttribute('role', 'option');
      satir.setAttribute('aria-selected', 'false');

      const thumbSarici = document.createElement('span');
      thumbSarici.className = 'duvar-oneri-thumb';
      const thumbImg = document.createElement('img');
      thumbImg.src = gorselYol(urun.foto, true);
      thumbImg.alt = '';
      thumbImg.loading = 'eager';
      thumbImg.decoding = 'async';
      thumbSarici.appendChild(thumbImg);

      const icerik = document.createElement('span');
      icerik.className = 'duvar-oneri-icerik';

      const ustSatir = document.createElement('span');
      ustSatir.className = 'duvar-oneri-ust';

      const kodSpan = document.createElement('strong');
      kodSpan.className = 'duvar-oneri-kod';
      kodSpan.textContent = urun.kod;

      const adSpan = document.createElement('span');
      adSpan.className = 'duvar-oneri-ad';
      adSpan.textContent = urun.ad;

      ustSatir.appendChild(kodSpan);
      ustSatir.appendChild(adSpan);

      const altSatir = document.createElement('span');
      altSatir.className = 'duvar-oneri-alt';

      const kumasId = urun.detay?.kumas;
      const kumasAd = kumasId ? KUMAS_ETIKET[kumasId] || kumasId : '';
      const seriN = seriParca(urun);
      const seriKisa = ceviri('katalog.seriRozet', `${seriN}'lı seri`, { n: seriN });

      const metaSpan = document.createElement('span');
      metaSpan.className = 'duvar-oneri-meta';
      metaSpan.textContent = kumasAd ? `${kumasAd} · ${seriKisa}` : seriKisa;
      altSatir.appendChild(metaSpan);

      const renklerSpan = document.createElement('span');
      renklerSpan.className = 'duvar-oneri-renkler';
      renklerSpan.setAttribute('aria-hidden', 'true');
      const gosterRenkler = urun.renkler.slice(0, 5);
      for (const rId of gosterRenkler) {
        const nokta = document.createElement('span');
        nokta.className = 'duvar-oneri-nokta';
        renkKaresiBoya(nokta, renkBul(rId));
        renklerSpan.appendChild(nokta);
      }
      if (urun.renkler.length > 5) {
        const fazla = document.createElement('span');
        fazla.className = 'duvar-oneri-fazla';
        fazla.textContent = `+${urun.renkler.length - 5}`;
        renklerSpan.appendChild(fazla);
      }
      altSatir.appendChild(renklerSpan);

      icerik.appendChild(ustSatir);
      icerik.appendChild(altSatir);

      satir.appendChild(thumbSarici);
      satir.appendChild(icerik);

      const tetikle = () => {
        oneriKapat();
        urunKoduylaAc(urun.kod);
      };

      satir.addEventListener('mousedown', (e) => e.preventDefault());
      satir.addEventListener('click', (e) => {
        e.stopPropagation();
        tetikle();
      });

      liste.appendChild(satir);
      oneriOgeler.push({ el: satir, tetikle });
    }

    aramaOneriEl.appendChild(liste);
    aramaOneriEl.hidden = false;
    oneriAcik = true;
    aramaEl?.setAttribute('aria-expanded', 'true');
  }

  function suz() {
    const aranan = turkceNorm(aramaMetni);
    const arananKod = kodNorm(aramaMetni);
    const filtrelenmis = KATALOG.filter((urun) => {
      if (aktifKategori !== 'tumu' && urun.kategori !== aktifKategori) return false;
      if (aktifKumas !== 'hepsi' && urun.detay?.kumas !== aktifKumas) return false;
      if (!bedenGrubuUygunMu(urun, aktifBeden)) return false;
      if (aktifHizliChip === 'yeni' && !YENI_IDLER.has(urun.id)) return false;
      if (aktifHizliChip === 'sardonlu' && !sardonluMu(urun)) return false;
      if (aktifHizliChip === 'yuksek-bel' && !yuksekBelMi(urun)) return false;
      if (!aranan) return true;
      return urunAramaSkoru(urun, aranan, arananKod) > 0;
    });

    if (aktifHizliChip === 'yeni') {
      return [...filtrelenmis].sort((a, b) => Number(b.foto || 0) - Number(a.foto || 0));
    }
    if (aranan) {
      return [...filtrelenmis].sort(
        (a, b) => urunAramaSkoru(b, aranan, arananKod) - urunAramaSkoru(a, aranan, arananKod)
      );
    }
    return filtrelenmis;
  }

  function kartOlustur(urun, dizin) {
    const dil = aktifDilKodu();
    const hizliEkleMetin = HIZLI_EKLE_ETIKET[dil] || '+1 Seri';
    const renkSayiFn = RENK_SAYI_ETIKET[dil] || RENK_SAYI_ETIKET.tr;
    let seciliHizliRenk = urun.renkler[0];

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

    // Masaüstü hover üst-sağ hap düğmeleri (3D ve Paylaş)
    const ustEylemler = document.createElement('div');
    ustEylemler.className = 'duvar-kart-ust-eylemler';

    const paylasDugme = document.createElement('button');
    paylasDugme.type = 'button';
    paylasDugme.className = 'duvar-paylas-dugme duvar-kart-hap';
    paylasDugme.title = ceviri('katalog.linkKopyala', 'Linki kopyala');
    paylasDugme.setAttribute('aria-label', `${urun.kod} · ${ceviri('katalog.linkKopyala', 'Linki kopyala')}`);
    paylasDugme.appendChild(paylasIkonOlustur());
    paylasDugme.addEventListener('click', (e) => {
      e.stopPropagation();
      urunLinkiniPaylas(urun, paylasDugme);
    });
    ustEylemler.appendChild(paylasDugme);

    const ucB = document.createElement('button');
    ucB.type = 'button';
    ucB.className = 'duvar-kart-3d-isaret duvar-kart-hap';
    ucB.textContent = '3D';
    ucB.setAttribute('aria-label', `${urun.kod} ${urun.ad} · 3D`);
    ucB.addEventListener('click', (e) => {
      e.stopPropagation();
      const renkSec = seciliHizliRenk || urun.renkler[0];
      depo.yaz({ urun: urun.id, renk: renkSec });
      askidaGoster?.(urun.id, renkSec);
    });
    ustEylemler.appendChild(ucB);
    gorselSarici.appendChild(ustEylemler);

    const bilgi = document.createElement('div');
    bilgi.className = 'duvar-kart-bilgi';

    // Satır 1: KOD · Ürün Adı (tek satır elipsis)
    const adEl = document.createElement('h3');
    adEl.className = 'duvar-kart-ad';

    const acDugme = document.createElement('button');
    acDugme.type = 'button';
    acDugme.className = 'duvar-kart-ac';
    acDugme.setAttribute('aria-label', `${urun.kod} ${urun.ad} · ${ceviri('katalog.detayAc', 'Detayı aç')}`);

    const kodEl = document.createElement('span');
    kodEl.className = 'duvar-kart-kod';
    kodEl.textContent = urun.kod;

    const ayracEl = document.createElement('span');
    ayracEl.className = 'duvar-kart-ayrac';
    ayracEl.setAttribute('aria-hidden', 'true');
    ayracEl.textContent = ' · ';

    const isimEl = document.createElement('span');
    isimEl.className = 'duvar-kart-isim';
    isimEl.textContent = urun.ad;

    acDugme.appendChild(kodEl);
    acDugme.appendChild(ayracEl);
    acDugme.appendChild(isimEl);
    acDugme.addEventListener('click', (e) => {
      e.stopPropagation();
      dialogAc(dizin, acDugme);
    });
    adEl.appendChild(acDugme);

    // Satır 2: 6'lı seri · Kumaş + en fazla 5 renk noktası (+N)
    const metaSatir = document.createElement('div');
    metaSatir.className = 'duvar-kart-meta-satir';

    const seriN = seriParca(urun);
    const seriKisa = ceviri('katalog.seriRozet', `${seriN}'lı seri`, { n: seriN });
    const kumasId = urun.detay?.kumas;
    const kumasAd = kumasId ? KUMAS_ETIKET[kumasId] || kumasId : '';

    const metaYazi = document.createElement('span');
    metaYazi.className = 'duvar-kart-meta-yazi';
    metaYazi.textContent = kumasAd ? `${seriKisa} · ${kumasAd}` : seriKisa;
    metaSatir.appendChild(metaYazi);

    const ilkRenkAd = renkBul(seciliHizliRenk)?.ad || seciliHizliRenk;
    const hizliEkle = document.createElement('button');
    hizliEkle.type = 'button';
    hizliEkle.className = 'duvar-hizli-ekle';
    hizliEkle.textContent = hizliEkleMetin;
    hizliEkle.setAttribute('aria-label', `${urun.kod} ${urun.ad}, ${ilkRenkAd}, ${ceviri('katalog.hizliEkle', '+1 Seri')}`);

    const renklerEl = document.createElement('div');
    renklerEl.className = 'duvar-kart-renkler';
    renklerEl.setAttribute('aria-label', renkSayiFn(urun.renkler.length));

    const gorunenRenkler = urun.renkler.slice(0, 5);
    for (const rId of gorunenRenkler) {
      const renk = renkBul(rId);
      const kare = document.createElement('button');
      kare.type = 'button';
      kare.className = 'duvar-renk-kare duvar-renk-kare-btn';
      kare.title = renk?.ad || rId;
      kare.setAttribute('aria-label', `${renk?.ad || rId}`);
      kare.setAttribute('aria-pressed', rId === seciliHizliRenk ? 'true' : 'false');
      renkKaresiBoya(kare, renk);
      kare.addEventListener('click', (e) => {
        e.stopPropagation();
        seciliHizliRenk = rId;
        renklerEl.querySelectorAll('.duvar-renk-kare-btn').forEach((d) => {
          d.setAttribute('aria-pressed', d === kare ? 'true' : 'false');
        });
        const rAd = renk?.ad || rId;
        hizliEkle.setAttribute('aria-label', `${urun.kod} ${urun.ad}, ${rAd}, ${ceviri('katalog.hizliEkle', '+1 Seri')}`);
      });
      renklerEl.appendChild(kare);
    }

    if (urun.renkler.length > 5) {
      const fazlaEl = document.createElement('span');
      fazlaEl.className = 'duvar-renk-fazla';
      fazlaEl.textContent = `+${urun.renkler.length - 5}`;
      renklerEl.appendChild(fazlaEl);
    }

    metaSatir.appendChild(renklerEl);

    // Satır 3: Tam genişlik +1 Seri düğmesi
    const altSatir = document.createElement('div');
    altSatir.className = 'duvar-kart-alt';
    altSatir.appendChild(hizliEkle);

    bilgi.appendChild(adEl);
    bilgi.appendChild(metaSatir);
    bilgi.appendChild(altSatir);

    let hizliZamanlayici = null;
    hizliEkle.addEventListener('click', (e) => {
      e.stopPropagation();
      const yeniKoli = koliEkle(depo.al().koli, {
        id: urun.id,
        renk: seciliHizliRenk,
        seri: 1,
      });
      depo.yaz({ koli: yeniKoli });
      hizliEkle.textContent = '+1 ✓';
      hizliEkle.classList.add('eklendi');
      if (hizliZamanlayici) clearTimeout(hizliZamanlayici);
      hizliZamanlayici = setTimeout(() => {
        hizliEkle.textContent = HIZLI_EKLE_ETIKET[aktifDilKodu()] || '+1 Seri';
        hizliEkle.classList.remove('eklendi');
        hizliZamanlayici = null;
      }, 950);
    });

    // Kurşun geçirmez kart & görsel tıklaması: düğme/bağlantı dışı her yer #duvar-dialog açar
    kart.addEventListener('click', (e) => {
      if (e.target.closest('button, a')) return;
      dialogAc(dizin, acDugme);
    });

    kart.appendChild(gorselSarici);
    kart.appendChild(bilgi);
    return kart;
  }

  // --- Toptan Tablo (Linesheet) Satırı ---
  function tabloBaslikOlustur() {
    const baslik = document.createElement('div');
    baslik.className = 'katalog-tablo-baslik';
    baslik.setAttribute('aria-hidden', 'true');

    const sutunlar = [
      ceviri('katalog.tabloModel', 'Model'),
      ceviri('katalog.tabloSeri', 'Seri'),
      ceviri('katalog.tabloRenk', 'Renk'),
      ceviri('katalog.tabloIslem', 'İşlem'),
    ];
    for (const ad of sutunlar) {
      const span = document.createElement('span');
      span.textContent = ad;
      baslik.appendChild(span);
    }
    return baslik;
  }

  function tabloSatirOlustur(urun, dizin) {
    const dil = aktifDilKodu();
    const adetKisa = ADET_KISA[dil] || 'ad.';
    const birimParca = seriParca(urun);
    let seciliRenk = urun.renkler[0];

    const satir = document.createElement('article');
    satir.className = 'katalog-satir';
    satir.dataset.urunId = urun.id;

    // 1. Model hücresi (küçük görsel + kod + ad + kumaş)
    const modelHucre = document.createElement('div');
    modelHucre.className = 'katalog-satir-model';

    const thumbBtn = document.createElement('button');
    thumbBtn.type = 'button';
    thumbBtn.className = 'katalog-satir-thumb';
    thumbBtn.setAttribute('aria-label', `${urun.kod} ${urun.ad} · ${ceviri('katalog.detayAc', 'Detayı aç')}`);
    const thumbImg = document.createElement('img');
    thumbImg.src = gorselYol(urun.foto, true);
    thumbImg.alt = `${urun.kod} ${urun.ad}`;
    thumbImg.loading = 'lazy';
    thumbImg.decoding = 'async';
    thumbBtn.appendChild(thumbImg);
    thumbBtn.addEventListener('click', () => dialogAc(dizin, thumbBtn));

    const kimlik = document.createElement('div');
    kimlik.className = 'katalog-satir-kimlik';

    const kodSatir = document.createElement('div');
    kodSatir.className = 'katalog-satir-kod-satir';

    const kodEl = document.createElement('span');
    kodEl.className = 'katalog-satir-kod';
    kodEl.textContent = urun.kod;
    kodSatir.appendChild(kodEl);

    const kumasId = urun.detay?.kumas;
    if (kumasId) {
      const kumasEl = document.createElement('span');
      kumasEl.className = 'duvar-kumas-etiket';
      kumasEl.textContent = KUMAS_ETIKET[kumasId] || kumasId;
      kodSatir.appendChild(kumasEl);
    }

    const adBtn = document.createElement('button');
    adBtn.type = 'button';
    adBtn.className = 'katalog-satir-ad';
    adBtn.textContent = urun.ad;
    adBtn.addEventListener('click', () => dialogAc(dizin, adBtn));

    kimlik.appendChild(kodSatir);
    kimlik.appendChild(adBtn);
    modelHucre.appendChild(thumbBtn);
    modelHucre.appendChild(kimlik);

    // 2. Seri hücresi
    const seriHucre = document.createElement('div');
    seriHucre.className = 'katalog-satir-seri';

    const seriRozet = document.createElement('span');
    seriRozet.className = 'duvar-kart-seri-rozet';
    seriRozet.textContent = seriRozetMetni(urun);

    const seriDagilim = document.createElement('span');
    seriDagilim.className = 'katalog-satir-dagilim';
    seriDagilim.textContent = seriYazi(urun);

    seriHucre.appendChild(seriRozet);
    seriHucre.appendChild(seriDagilim);

    // 3. Renk seçimi hücresi
    const renkHucre = document.createElement('div');
    renkHucre.className = 'katalog-satir-renk-hucre';

    const renklerKutu = document.createElement('div');
    renklerKutu.className = 'katalog-satir-renkler';

    const aktifRenkAdEl = document.createElement('span');
    aktifRenkAdEl.className = 'katalog-satir-renk-ad';
    aktifRenkAdEl.textContent = renkBul(seciliRenk)?.ad || seciliRenk;

    const renkDugmeleri = new Map();

    for (const rId of urun.renkler) {
      const renk = renkBul(rId);
      const kare = document.createElement('button');
      kare.type = 'button';
      kare.className = 'duvar-renk-kare duvar-renk-kare-btn katalog-satir-kare';
      kare.title = renk?.ad || rId;
      kare.setAttribute('aria-label', renk?.ad || rId);
      kare.setAttribute('aria-pressed', rId === seciliRenk ? 'true' : 'false');
      renkKaresiBoya(kare, renk);
      kare.addEventListener('click', () => {
        seciliRenk = rId;
        for (const [id, btn] of renkDugmeleri.entries()) {
          btn.setAttribute('aria-pressed', id === seciliRenk ? 'true' : 'false');
        }
        aktifRenkAdEl.textContent = renk?.ad || rId;
        satirDurumEsitle(depo.al().koli);
      });
      renkDugmeleri.set(rId, kare);
      renklerKutu.appendChild(kare);
    }

    renkHucre.appendChild(renklerKutu);
    renkHucre.appendChild(aktifRenkAdEl);

    // 4. İşlem hücresi (inline - / count / + stepper + paylaş)
    const islemHucre = document.createElement('div');
    islemHucre.className = 'katalog-satir-islem';

    const sayacKutu = document.createElement('div');
    sayacKutu.className = 'katalog-satir-sayac';

    const eksiBtn = document.createElement('button');
    eksiBtn.type = 'button';
    eksiBtn.className = 'katalog-sayac-dugme';
    eksiBtn.textContent = '−';
    eksiBtn.setAttribute('aria-label', `${urun.kod} -1`);

    const sayiEl = document.createElement('span');
    sayiEl.className = 'katalog-sayac-deger';
    sayiEl.textContent = '0';

    const artiBtn = document.createElement('button');
    artiBtn.type = 'button';
    artiBtn.className = 'katalog-sayac-dugme katalog-sayac-arti';
    artiBtn.textContent = '+';
    artiBtn.setAttribute('aria-label', `${urun.kod} +1`);

    const parcaBilgiEl = document.createElement('span');
    parcaBilgiEl.className = 'katalog-satir-parca';

    sayacKutu.appendChild(eksiBtn);
    sayacKutu.appendChild(sayiEl);
    sayacKutu.appendChild(artiBtn);

    const eylemDugmeler = document.createElement('div');
    eylemDugmeler.className = 'katalog-satir-eylemler';

    const paylasBtn = document.createElement('button');
    paylasBtn.type = 'button';
    paylasBtn.className = 'duvar-paylas-dugme';
    paylasBtn.title = ceviri('katalog.linkKopyala', 'Linki kopyala');
    paylasBtn.setAttribute('aria-label', `${urun.kod} · ${ceviri('katalog.linkKopyala', 'Linki kopyala')}`);
    paylasBtn.appendChild(paylasIkonOlustur());
    paylasBtn.addEventListener('click', () => urunLinkiniPaylas(urun, paylasBtn));

    eylemDugmeler.appendChild(paylasBtn);

    const stepperSarmal = document.createElement('div');
    stepperSarmal.className = 'katalog-satir-stepper-blok';
    stepperSarmal.appendChild(sayacKutu);
    stepperSarmal.appendChild(parcaBilgiEl);

    islemHucre.appendChild(stepperSarmal);
    islemHucre.appendChild(eylemDugmeler);

    function satirDurumEsitle(koli) {
      const liste = Array.isArray(koli) ? koli : [];
      const kayit = liste.find((k) => k.id === urun.id && k.renk === seciliRenk);
      const adet = kayit ? seriKirpSifir(kayit.seri) : 0;

      sayiEl.textContent = String(adet);
      eksiBtn.disabled = adet <= 0;
      artiBtn.disabled = adet >= 99;
      parcaBilgiEl.textContent = adet > 0 ? `${adet * birimParca} ${adetKisa}` : '—';
      satir.classList.toggle('secili', adet > 0);

      for (const [rId, btn] of renkDugmeleri.entries()) {
        const renkVar = liste.some((k) => k.id === urun.id && k.renk === rId && k.seri > 0);
        btn.classList.toggle('sepette', renkVar);
      }
    }

    eksiBtn.addEventListener('click', () => {
      const mevcutKoli = depo.al().koli;
      const kayit = mevcutKoli.find((k) => k.id === urun.id && k.renk === seciliRenk);
      if (!kayit) return;
      const yeniAdet = seriKirpSifir(kayit.seri) - 1;
      const yeniKoli =
        yeniAdet <= 0
          ? koliSil(mevcutKoli, urun.id, seciliRenk)
          : koliSeri(mevcutKoli, urun.id, seciliRenk, yeniAdet);
      depo.yaz({ koli: yeniKoli });
    });

    artiBtn.addEventListener('click', () => {
      const yeniKoli = koliEkle(depo.al().koli, {
        id: urun.id,
        renk: seciliRenk,
        seri: 1,
      });
      depo.yaz({ koli: yeniKoli });
    });

    satirDurumEsitle(depo.al().koli);
    tabloSatirGuncelleyicileri.set(urun.id, satirDurumEsitle);

    satir.appendChild(modelHucre);
    satir.appendChild(seriHucre);
    satir.appendChild(renkHucre);
    satir.appendChild(islemHucre);
    return satir;
  }

  function devamDugmeGuncelle(kalan) {
    if (!devamAlanEl || !devamDugme) return;
    if (kalan > 0) {
      const temel = ceviri('katalog.dahaFazla', 'Tümünü Göster');
      devamDugme.textContent = `${temel} (${suzulenListe.length})`;
      devamAlanEl.hidden = false;
    } else {
      devamAlanEl.hidden = true;
    }
  }

  function izgarayiCiz() {
    suzulenListe = suz();
    const suzgecAktif =
      aktifKategori !== 'tumu' ||
      aktifKumas !== 'hepsi' ||
      aktifBeden !== 'hepsi' ||
      Boolean(aktifHizliChip) ||
      aramaMetni.trim() !== '';
    const gosterilecek =
      suzgecAktif || tumuAcik ? suzulenListe : suzulenListe.slice(0, ILK_GOSTERIM);

    tabloSatirGuncelleyicileri.clear();
    while (izgaraEl.firstChild) izgaraEl.removeChild(izgaraEl.firstChild);

    izgaraEl.classList.toggle('duvar-izgara--tablo', gorunumModu === 'tablo');

    if (suzulenListe.length === 0) {
      if (bosEl) bosEl.hidden = false;
      if (devamAlanEl) devamAlanEl.hidden = true;
      kaydirma?.yenile();
      return;
    }

    if (bosEl) bosEl.hidden = true;

    const parca = document.createDocumentFragment();
    if (gorunumModu === 'tablo') {
      parca.appendChild(tabloBaslikOlustur());
      gosterilecek.forEach((urun, dizin) => {
        parca.appendChild(tabloSatirOlustur(urun, dizin));
      });
    } else {
      gosterilecek.forEach((urun, dizin) => {
        parca.appendChild(kartOlustur(urun, dizin));
      });
    }
    izgaraEl.appendChild(parca);

    devamDugmeGuncelle(suzulenListe.length - gosterilecek.length);
    kaydirma?.yenile();
  }

  // --- Tam Ekran Fotoğraf Büyütme (Lightbox) ---
  let lightboxEl = null;
  let lightboxResimEl = null;
  let lightboxBaslikEl = null;

  if (dialogEl) {
    lightboxEl = document.createElement('div');
    lightboxEl.className = 'duvar-lightbox';
    lightboxEl.setAttribute('role', 'dialog');
    lightboxEl.setAttribute('aria-modal', 'true');
    lightboxEl.setAttribute('aria-label', ceviri('dialog.yakinlastir', 'Tam ekran görsel'));
    lightboxEl.hidden = true;

    const lbKapat = document.createElement('button');
    lbKapat.type = 'button';
    lbKapat.className = 'duvar-lightbox-kapat';
    lbKapat.setAttribute('aria-label', ceviri('dialog.kapat', 'Kapat'));
    lbKapat.appendChild(
      svgOlustur('0 0 24 24', ['M6 6L18 18', 'M18 6L6 18'], 'duvar-lightbox-ikon')
    );

    lightboxResimEl = document.createElement('img');
    lightboxResimEl.className = 'duvar-lightbox-resim';
    lightboxResimEl.alt = '';
    lightboxResimEl.decoding = 'async';

    lightboxBaslikEl = document.createElement('div');
    lightboxBaslikEl.className = 'duvar-lightbox-baslik';

    lightboxEl.appendChild(lbKapat);
    lightboxEl.appendChild(lightboxResimEl);
    lightboxEl.appendChild(lightboxBaslikEl);
    dialogEl.appendChild(lightboxEl);

    lightboxEl.addEventListener('click', (e) => {
      e.stopPropagation();
      yakinAyarla(false);
    });
  }

  function yakinAyarla(acik) {
    lightboxAcik = Boolean(acik);
    if (yakinDugme) {
      yakinDugme.setAttribute('aria-pressed', lightboxAcik ? 'true' : 'false');
      const [yakinYazi, uzakYazi] = YAKINLASTIR_ETIKET[aktifDilKodu()] || YAKINLASTIR_ETIKET.tr;
      const span = yakinDugme.querySelector('span');
      if (span) span.textContent = lightboxAcik ? uzakYazi : yakinYazi;
    }
    if (!lightboxEl) return;
    if (lightboxAcik && dialogResimEl?.src) {
      const urun = suzulenListe[acikUrunIndex];
      lightboxResimEl.src = dialogResimEl.src;
      lightboxResimEl.alt = dialogResimEl.alt || '';
      if (lightboxBaslikEl) {
        lightboxBaslikEl.textContent = urun ? `${urun.kod} · ${urun.ad}` : '';
      }
      lightboxEl.hidden = false;
    } else {
      lightboxEl.hidden = true;
      if (lightboxResimEl) lightboxResimEl.removeAttribute('src');
    }
  }

  function dialogToplamGuncelle(urun) {
    if (!dialogOzetEl) return;
    let seriToplam = 0;
    for (const adet of aktifRenkSayaclari.values()) {
      seriToplam += adet;
    }
    const parcaToplam = seriToplam * seriParca(urun);
    dialogOzetEl.textContent = ceviri(
      'katalog.koliOzet',
      `${seriToplam} seri · ${parcaToplam} parça`,
      { n: seriToplam, p: parcaToplam }
    );
  }

  function dialogUrunCiz(dizin) {
    if (!suzulenListe.length) return;
    acikUrunIndex = (dizin + suzulenListe.length) % suzulenListe.length;
    const urun = suzulenListe[acikUrunIndex];
    if (!urun) return;

    const dil = aktifDilKodu();
    const gorselFn = GORSEL_ETIKET[dil] || GORSEL_ETIKET.tr;
    const adetKisa = ADET_KISA[dil] || 'ad.';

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
          btn.textContent = gorselFn(i + 1);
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
      pill.textContent = `${seriYazi(urun)} = ${ceviri('katalog.parcaAdet', `${birim} parça`, { n: birim })}`;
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
        eksi.setAttribute('aria-label', `${renkAd} -1`);

        const girdi = document.createElement('input');
        girdi.type = 'number';
        girdi.className = 'sayac-girdi';
        girdi.min = '0';
        girdi.max = '99';
        girdi.inputMode = 'numeric';
        girdi.setAttribute('aria-label', `${renkAd} ${ceviri('dialog.seriSayisi', 'seri sayısı')}`);

        const arti = document.createElement('button');
        arti.type = 'button';
        arti.className = 'sayac-dugme';
        arti.textContent = '+';
        arti.setAttribute('aria-label', `${renkAd} +1`);

        function degerYaz(yeniDeger) {
          const v = seriKirpSifir(yeniDeger);
          aktifRenkSayaclari.set(rId, v);
          girdi.value = String(v);
          eksi.disabled = v <= 0;
          arti.disabled = v >= 99;
          altSpan.textContent = v > 0 ? `${v * birimParca} ${adetKisa}` : '—';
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
      tumRenkDugme.textContent = `${ceviri('katalog.tumRenkler', 'Tüm renkler')} +1`;
    }

    dialogToplamGuncelle(urun);

    if (ekleDugme) ekleDugme.textContent = ceviri('dialog.koliyeEkle', 'Koliye ekle');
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

  function urunKoduylaAc(kod) {
    if (!kod) return false;
    const aranan = String(kod).trim().toLowerCase();
    const hedef = KATALOG.find(
      (u) => u.kod.toLowerCase() === aranan || u.id.toLowerCase() === aranan
    );
    if (!hedef) return false;

    if (kaydirma?.aktifGorunum?.() !== 'katalog') {
      kaydirma?.git?.('katalog', { hashYaz: false });
    }

    let dizin = suzulenListe.findIndex((u) => u.id === hedef.id);
    if (dizin === -1) {
      aktifKategori = 'tumu';
      aktifKumas = 'hepsi';
      aktifBeden = 'hepsi';
      aktifHizliChip = null;
      aramaMetni = '';
      if (aramaEl) aramaEl.value = '';
      if (kumasSelectEl) kumasSelectEl.value = 'hepsi';
      if (bedenSelectEl) bedenSelectEl.value = 'hepsi';
      aktifChipBarGuncelle();
      kategorileriCiz();
      izgarayiCiz();
      dizin = suzulenListe.findIndex((u) => u.id === hedef.id);
    }
    if (dizin === -1) return false;
    dialogAc(dizin, null);
    return true;
  }

  function hashDerinLinkKontrol() {
    const kod = hashUrunKoduAl(window.location.hash);
    if (kod) {
      urunKoduylaAc(kod);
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

  dialogEl?.addEventListener('cancel', (e) => {
    if (lightboxAcik) {
      e.preventDefault();
      yakinAyarla(false);
    }
  });

  dialogEl?.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && lightboxAcik) {
      e.preventDefault();
      e.stopPropagation();
      yakinAyarla(false);
      return;
    }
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
    yakinAyarla(!lightboxAcik);
  });

  if (buyutecEl && dialogResimEl) {
    buyutecEl.addEventListener('click', (e) => {
      if (e.target.closest('#duvar-dialog-yakin')) return;
      yakinAyarla(!lightboxAcik);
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
    ekleDugme.textContent = ceviri('katalog.eklendi', 'Koliye eklendi');
    if (ekleZamanlayici) clearTimeout(ekleZamanlayici);
    ekleZamanlayici = setTimeout(() => {
      ekleDugme.textContent = ceviri('dialog.koliyeEkle', 'Koliye ekle');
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

  aramaEl?.addEventListener('focus', () => {
    oneriCiz();
  });

  aramaEl?.addEventListener('input', () => {
    aramaMetni = aramaEl.value;
    if (aramaMetni.trim()) {
      aktifHizliChip = null;
      aktifChipBarGuncelle();
    }
    oneriCiz();
    izgarayiCiz();
  });

  aramaEl?.addEventListener('keydown', (e) => {
    if (!oneriAcik) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        oneriCiz();
        oneriAktifVurgula(0);
      }
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      oneriAktifVurgula(oneriSeciliIndex + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      oneriAktifVurgula(oneriSeciliIndex <= 0 ? oneriOgeler.length - 1 : oneriSeciliIndex - 1);
    } else if (e.key === 'Enter') {
      if (oneriSeciliIndex >= 0 && oneriOgeler[oneriSeciliIndex]) {
        e.preventDefault();
        oneriOgeler[oneriSeciliIndex].tetikle();
      } else if (aramaEl.value.trim() && oneriOgeler.length > 0) {
        const arananKod = kodNorm(aramaEl.value);
        const tamEslesme = KATALOG.find((u) => kodNorm(u.kod) === arananKod);
        if (tamEslesme) {
          e.preventDefault();
          oneriKapat();
          urunKoduylaAc(tamEslesme.kod);
        } else {
          oneriKapat();
        }
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      oneriKapat();
    }
  });

  document.addEventListener('pointerdown', (e) => {
    if (!oneriAcik || !aramaSariciEl) return;
    if (!aramaSariciEl.contains(e.target)) {
      oneriKapat();
    }
  });

  kumasSelectEl?.addEventListener('change', () => {
    aktifKumas = kumasSelectEl.value || 'hepsi';
    aktifHizliChip = null;
    aktifChipBarGuncelle();
    izgarayiCiz();
  });

  bedenSelectEl?.addEventListener('change', () => {
    aktifBeden = bedenSelectEl.value || 'hepsi';
    aktifHizliChip = null;
    aktifChipBarGuncelle();
    izgarayiCiz();
  });

  temizleDugme?.addEventListener('click', () => {
    aktifKategori = 'tumu';
    aktifKumas = 'hepsi';
    aktifBeden = 'hepsi';
    aktifHizliChip = null;
    aramaMetni = '';
    if (aramaEl) aramaEl.value = '';
    if (kumasSelectEl) kumasSelectEl.value = 'hepsi';
    if (bedenSelectEl) bedenSelectEl.value = 'hepsi';
    oneriKapat();
    aktifChipBarGuncelle();
    kategorileriCiz();
    izgarayiCiz();
    aramaEl?.focus();
  });

  devamDugme?.addEventListener('click', () => {
    tumuAcik = true;
    const mevcutSayi =
      gorunumModu === 'tablo'
        ? izgaraEl.querySelectorAll('.katalog-satir').length
        : izgaraEl.children.length;
    const kalanlar = suzulenListe.slice(mevcutSayi);
    if (kalanlar.length > 0) {
      const parca = document.createDocumentFragment();
      let ilkYeni = null;
      kalanlar.forEach((urun, i) => {
        const oge =
          gorunumModu === 'tablo'
            ? tabloSatirOlustur(urun, mevcutSayi + i)
            : kartOlustur(urun, mevcutSayi + i);
        if (!ilkYeni) ilkYeni = oge;
        parca.appendChild(oge);
      });
      izgaraEl.appendChild(parca);
      if (devamAlanEl) devamAlanEl.hidden = true;
      kaydirma?.yenile();
      ilkYeni?.querySelector('.duvar-kart-ac, .katalog-satir-ad')?.focus({ preventScroll: true });
    } else {
      izgarayiCiz();
    }
  });

  // Canlı koli değişikliklerini sticky bar ve linesheet satırlarına yansıt
  depo.dinle((yeni, eski) => {
    if (yeni.koli !== eski.koli) {
      koliBarGuncelle(yeni.koli, true);
      if (gorunumModu === 'tablo') {
        for (const esitle of tabloSatirGuncelleyicileri.values()) {
          esitle(yeni.koli);
        }
      }
    }
  });

  // Hero hızlı kategori bağlantıları ve harici filtre olayları
  window.addEventListener('ncd:katalog-filtre', (e) => {
    const kat = e.detail?.kategori ?? e.detail?.kategoriId;
    if (kat) kategoriSec(kat);
  });

  window.addEventListener('ncd:kategori', (e) => {
    if (e.detail?.viewId === 'katalog' && e.detail?.kategoriId) {
      kategoriSec(e.detail.kategoriId);
    }
  });

  // Dil değişikliğinde dinamik katalog arayüzünü yeniden çiz
  window.addEventListener('ncd:dil', () => {
    statikMetinleriGuncelle();
    kategorileriCiz();
    izgarayiCiz();
    if (dialogEl?.open && acikUrunIndex >= 0) {
      dialogUrunCiz(acikUrunIndex);
    }
  });

  // Derin link (#katalog?urun=KOD) dinleyicisi
  window.addEventListener('hashchange', hashDerinLinkKontrol);

  void toptanaGit;

  oncekiKoliSeri = koliOzeti(depo.al().koli).seri;
  kumasSecenekleriniKur();
  statikMetinleriGuncelle();
  kategorileriCiz();
  izgarayiCiz();

  // İlk açılışta hash içinde ?urun=KOD varsa diyalogu aç
  requestAnimationFrame(() => {
    hashDerinLinkKontrol();
  });

  return {
    kategoriSec,
    urunKoduylaAc,
  };
}
