import { KATALOG, KATEGORILER, renkBul, kombinUrunleri } from '../urunler.js';
import { depo } from '../depo.js';
import * as siparisMod from '../siparis.js';
import { seriParca, seriEkran } from '../toptan.js';
import { seriEtiketiOlustur } from './seriEtiketi.js';
import { renkKaresiBoya } from './gezinme.js';
import { t, dilAl } from '../i18n.js';
import { renkFotoYolu } from '../renkFoto.js';
import { sonGelenler } from '../kaynak.js';
import { kodCoz, koduSorAdresi, modelSorAdresi, urunDurumBilgisi } from '../kodArama.js';
import { kodNorm, urunSkoru } from '../arama.js';
import { favoriYap } from '../favori.js';
import { urunleriSirala } from '../sirala.js';
import {
  kategoriAdi,
  kumasAdi,
  ozellikAdi,
  renkAdi,
  urunAciklama,
  urunAdi,
} from '../urunDil.js';

const { koliEkle, koliSeri, koliSil } = siparisMod;

const BASE = import.meta.env?.BASE_URL || './';
const ILK_GOSTERIM = 24;
const BEDEN_SIRASI = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL', '6XL'];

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

function yeniGelenListesi() {
  return sonGelenler(KATALOG, 8);
}

function renkKirpmaUrl(urun, renkId) {
  const yol = renkFotoYolu(urun, renkId);
  if (!yol) return null;
  return `${BASE}${yol}`;
}

function hizliEkleMetniYap(renkId) {
  const onEk = ceviri('katalog.artiBirSeri', '+1 seri');
  const rAd = renkAdi(renkId);
  return rAd ? `${onEk}, ${rAd}` : onEk;
}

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

function gorselYol(foto, kucuk = false) {
  return `${BASE}urun/${foto}${kucuk ? '-k' : ''}.webp`;
}

function seriKirpSifir(deger) {
  const sayi = Number.parseInt(String(deger), 10);
  if (!Number.isFinite(sayi) || sayi <= 0) return 0;
  if (sayi > 99) return 99;
  return sayi;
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
  return aralik ? `${temel}, ${aralik}` : temel;
}

function detayOzeti(urun) {
  const d = urun?.detay;
  if (!d || typeof d !== 'object') return urunAciklama(urun);
  const parcalar = [];
  if (d.kumas) parcalar.push(kumasAdi(d.kumas));
  for (const alan of ['yaka', 'bel', 'paca']) {
    const etiket = d[alan] && ceviri(`detay.${alan}.${d[alan]}`, '');
    if (etiket) parcalar.push(etiket);
  }
  if (Array.isArray(d.ozellik)) {
    for (const o of d.ozellik) {
      const etiket = ozellikAdi(o);
      if (etiket && !parcalar.includes(etiket)) parcalar.push(etiket);
    }
  }
  return parcalar.slice(0, 5).join(', ') || urunAciklama(urun);
}

function urunPaylasimLinki(urun) {
  const origin = window.location.origin || '';
  const hamYol = (window.location.pathname || '/').replace(/(?:^|\/)index\.html$/i, '/');
  const tabanYol = hamYol.endsWith('/') ? hamYol : `${hamYol}/`;
  return `${origin}${tabanYol}u/${encodeURIComponent(urun.kod)}/`;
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

function kalpIkonOlustur() {
  return svgOlustur(
    '0 0 24 24',
    ['M12 20L4.6 12.6C2.8 10.8 2.8 7.9 4.6 6.1C6.4 4.3 9.3 4.3 11.1 6.1L12 7L12.9 6.1C14.7 4.3 17.6 4.3 19.4 6.1C21.2 7.9 21.2 10.8 19.4 12.6L12 20Z'],
    'duvar-begeni-ikon'
  );
}

function yerelDepo() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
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

export function duvarKur({ kaydirma, askidaGoster, toptanaGit, durum = null } = {}) {
  const bolumEl = document.getElementById('duvar');
  const ustEl = bolumEl?.querySelector('.duvar-ust') || null;
  const aramaKutuEl = bolumEl?.querySelector('.duvar-arama-kutu') || null;
  const baslikEl = document.getElementById('duvar-baslik');
  const aramaEl = document.getElementById('duvar-arama');
  const kumasSelectEl = document.getElementById('duvar-kumas');
  const bedenSelectEl = document.getElementById('duvar-beden');
  const siralaEl = document.getElementById('duvar-sirala');
  const begenilerDugme = document.getElementById('duvar-begeniler');
  const begeniSayiEl = document.getElementById('duvar-begeni-sayi');
  const kategoriEl = document.getElementById('duvar-kategoriler');
  const sonGelenlerEl = document.getElementById('duvar-son-gelenler');
  const sonGelenlerBaslikEl = document.getElementById('duvar-son-gelenler-baslik');
  const sonGelenlerSeritEl = document.getElementById('duvar-son-gelenler-serit');
  const izgaraEl = document.getElementById('duvar-izgara');
  const bosEl = document.getElementById('duvar-bos');
  const bosMetinEl = bosEl?.querySelector('p') || null;
  const bosSorEl = document.getElementById('duvar-bos-sor');
  const temizleDugme = document.getElementById('duvar-temizle');
  const devamAlanEl = document.getElementById('duvar-devam-alan');
  const devamDugme = document.getElementById('duvar-devam');

  const kapakKodFormEl = document.getElementById('kapak-kod-form');
  const kapakKodGirdiEl = document.getElementById('kapak-kod-girdi');
  const kapakKodEtiketEl = kapakKodFormEl?.querySelector('label') || null;
  const kapakKodBulEl = document.getElementById('kapak-kod-bul');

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
  const uyariEl = document.getElementById('duvar-dialog-uyari');
  const ekleDugme = document.getElementById('duvar-dialog-ekle');
  const kanalBaglanti = document.getElementById('duvar-dialog-kanal');
  const sorBaglanti = document.getElementById('duvar-dialog-sor');

  if (!izgaraEl) return;

  let aktifKategori = 'tumu';
  let aktifKumas = 'hepsi';
  let aktifBeden = 'hepsi';
  let aktifHizliChip = null; // 'yeni' | 'sardonlu' | 'yuksek-bel' | null
  let aktifSira = 'onerilen'; // 'onerilen' | 'yeni' | 'kod' | 'renk'
  let yalnizBegeni = false;
  const favori = favoriYap(yerelDepo(), KATALOG.map((u) => u.kod));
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
    toastGoster(`${urun.kod} — ${kopyalandiMetin}`);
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
  let dialogBegeniDugme = null;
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
      dialogBegeniDugme = begeniDugmesiYap(() => suzulenListe[acikUrunIndex]);
      dialogBegeniDugme.classList.add('duvar-dialog-begeni');
      sagGrup.appendChild(dialogBegeniDugme);
      sagGrup.appendChild(dialogPaylasDugme);
      sagGrup.appendChild(kapatDugme);
    } else {
      dialogPaylasDugme = sagGrup.querySelector('#duvar-dialog-paylas');
    }
  }

  // --- Beğeniler ---
  function begeniDugmesiEsitle(dugme, kod) {
    const secili = favori.varMi(kod);
    dugme.dataset.kod = kod;
    dugme.setAttribute('aria-pressed', String(secili));
    dugme.setAttribute(
      'aria-label',
      ceviri(secili ? 'katalog.begeniCikar' : 'katalog.begeniEkle', '{kod}', { kod })
    );
  }

  function begenileriEsitle() {
    if (begeniSayiEl) begeniSayiEl.textContent = String(favori.sayi());
    begenilerDugme?.setAttribute('aria-pressed', String(yalnizBegeni));
    for (const dugme of document.querySelectorAll('.duvar-begeni[data-kod]')) {
      begeniDugmesiEsitle(dugme, dugme.dataset.kod);
    }
  }

  function begeniSuzgeciKapat() {
    yalnizBegeni = false;
    begenileriEsitle();
  }

  function begeniDugmesiYap(urunAl) {
    const dugme = document.createElement('button');
    dugme.type = 'button';
    dugme.className = 'duvar-begeni';
    dugme.appendChild(kalpIkonOlustur());
    dugme.addEventListener('click', (e) => {
      e.stopPropagation();
      const urun = urunAl();
      if (!urun) return;
      favori.degistir(urun.kod);
      begenileriEsitle();
      // Pencere açıkken liste yerinde kalır, yoksa önceki/sonraki sırası kayar
      if (!yalnizBegeni || dialogEl?.open) return;
      const sira = [...izgaraEl.querySelectorAll('.duvar-begeni')].indexOf(dugme);
      izgarayiCiz();
      const kalan = izgaraEl.querySelectorAll('.duvar-begeni');
      (kalan[Math.min(sira, kalan.length - 1)] ?? begenilerDugme)?.focus({ preventScroll: true });
    });
    return dugme;
  }

  // --- Grid ↔ Toptan Tablo (Linesheet) Görünüm Seçici ---
  let gorunumSeciciEl;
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

  function statikMetinleriGuncelle() {
    if (baslikEl) {
      const baslikMetin = ceviri('katalog.baslik', `${KATALOG.length} model, seri seri`, {
        n: KATALOG.length,
      });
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
      bosMetinEl.textContent =
        yalnizBegeni && favori.sayi() === 0
          ? ceviri('katalog.begeniBos', 'Beğendiğiniz model yok.')
          : ceviri('katalog.sonucYok', 'Aramanıza uygun model bulunamadı.');
    }
    if (temizleDugme) {
      temizleDugme.textContent = ceviri('katalog.filtreTemizle', 'Süzgeci temizle');
    }
    if (dialogPaylasDugme) {
      const span = dialogPaylasDugme.querySelector('.duvar-paylas-yazi');
      if (span && !dialogPaylasDugme.classList.contains('kopyalandi')) {
        span.textContent = ceviri('dialog.paylas', 'Paylaş');
      }
      // Görünen yazı etiketin başında kalır; dar ekranda yazı gizlenir
      dialogPaylasDugme.setAttribute(
        'aria-label',
        `${ceviri('dialog.paylas', 'Paylaş')}, ${ceviri('katalog.linkKopyala', 'Linki kopyala')}`
      );
    }
    if (kapatDugme) {
      kapatDugme.setAttribute('aria-label', ceviri('dialog.kapat', 'Kapat'));
    }
    lightboxKapatEl?.setAttribute('aria-label', ceviri('dialog.kapat', 'Kapat'));
    lightboxEl?.setAttribute('aria-label', ceviri('dialog.tamEkran', 'Tam ekran görsel'));
    if (oncekiDugme) {
      oncekiDugme.setAttribute('aria-label', ceviri('dialog.onceki', 'Önceki'));
    }
    if (sonrakiDugme) {
      sonrakiDugme.setAttribute('aria-label', ceviri('dialog.sonraki', 'Sonraki'));
    }
    if (ucBDugme) {
      ucBDugme.textContent = ceviri('dialog.askiGor', '3D Askıda İncele');
    }
    if (sonGelenlerBaslikEl) {
      sonGelenlerBaslikEl.textContent = ceviri('katalog.sonGelenler', 'Son gelenler');
    }
    if (kapakKodEtiketEl) {
      kapakKodEtiketEl.textContent = ceviri('hero.kodEtiket', "Reels'te gördüğünüz kodu yazın");
    }
    if (kapakKodGirdiEl) {
      kapakKodGirdiEl.placeholder = ceviri('hero.kodPlaceholder', '330 veya 1001-1');
    }
    if (kapakKodBulEl) {
      kapakKodBulEl.textContent = ceviri('hero.kodBul', 'Bul');
    }
    gorunumSeciciGuncelle();
  }

  function durumAl(urun) {
    return urunDurumBilgisi(urun, { durum });
  }

  window.addEventListener('ncd:gorunum', (e) => {
    if (e.detail?.simdiki === 'katalog') {
      izgaraEl.querySelectorAll('.duvar-kart').forEach((k) => k.classList.add('gorundu'));
    } else if (dialogEl?.open) {
      dialogKapat(false, 'yok');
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
    kumaslar.sort((a, b) => kumasAdi(a).localeCompare(kumasAdi(b), aktifDilKodu()));
    for (const k of kumaslar) {
      const opt = document.createElement('option');
      opt.value = k;
      opt.textContent = kumasAdi(k);
      kumasSelectEl.appendChild(opt);
    }
    kumasSelectEl.value = aktifKumas;
  }

  function kategorileriCiz() {
    if (!kategoriEl) return;
    const tumuAd = ceviri('katalog.tumu', 'Tümü');
    const mevcutDugmeler = kategoriEl.querySelectorAll('.duvar-kat-dugme');
    if (mevcutDugmeler.length > 0) {
      mevcutDugmeler.forEach((dugme) => {
        dugme.setAttribute('aria-pressed', aktifKategori === dugme.dataset.kategori ? 'true' : 'false');
        const id = dugme.dataset.kategori;
        dugme.querySelector('span').textContent = id === 'tumu' ? tumuAd : kategoriAdi(id);
      });
      return;
    }

    const secenekler = [
      { id: 'tumu', ad: tumuAd, adet: KATALOG.length },
      ...KATEGORILER.map((k) => ({
        id: k.id,
        ad: kategoriAdi(k.id),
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
    begeniSuzgeciKapat();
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
      get ad() {
        return ceviri('katalog.chipYeni', 'Yeni Gelenler');
      },
      get adet() {
        return yeniGelenListesi().length;
      },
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
      get ad() {
        return ceviri('katalog.chipSardonlu', 'Şardonlu / Kışlık');
      },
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
      get ad() {
        return ceviri('katalog.chipBuyukBeden', 'Büyük Beden');
      },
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
      get ad() {
        return ceviri('katalog.chipYuksekBel', 'Yüksek Bel');
      },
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
      get ad() {
        return kategoriAdi('body');
      },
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
      get ad() {
        return kumasAdi('modal');
      },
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
    rozet.setAttribute('aria-label', ceviri('katalog.suzgecKaldir', '{ad} filtresini kaldır', { ad: chip.ad }));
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

    if (!ham) {
      const baslik = document.createElement('div');
      baslik.className = 'duvar-oneri-baslik';
      baslik.textContent = ceviri('katalog.oneriBaslik', 'Hızlı Filtreler');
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
          begeniSuzgeciKapat();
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
      .map((urun) => ({ urun, skor: urunSkoru(urun, ham) }))
      .filter((x) => x.skor > 0)
      .sort((a, b) => b.skor - a.skor)
      .slice(0, 6);

    if (eslesenler.length === 0) {
      const bos = document.createElement('div');
      bos.className = 'duvar-oneri-bos';
      bos.textContent = ceviri('katalog.sonucYok', 'Aramanıza uygun model bulunamadı.');
      aramaOneriEl.appendChild(bos);
      const adres = koduSorAdresi(ham);
      if (adres) {
        const sor = document.createElement('a');
        sor.className = 'duvar-oneri-sor';
        sor.setAttribute('role', 'option');
        sor.setAttribute('aria-selected', 'false');
        sor.href = adres;
        sor.target = '_blank';
        sor.rel = 'noopener noreferrer';
        sor.textContent = ceviri('katalog.koduSor', "Bu kodu WhatsApp'tan sor");
        sor.addEventListener('mousedown', (e) => e.preventDefault());
        aramaOneriEl.appendChild(sor);
        oneriOgeler.push({ el: sor, tetikle: () => sor.click() });
      }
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
      adSpan.textContent = urunAdi(urun);

      ustSatir.appendChild(kodSpan);
      ustSatir.appendChild(adSpan);

      const altSatir = document.createElement('span');
      altSatir.className = 'duvar-oneri-alt';

      const kumasId = urun.detay?.kumas;
      const kumasAd = kumasId ? kumasAdi(kumasId) : '';
      const seriN = seriParca(urun);
      const seriKisa = ceviri('katalog.seriRozet', `${seriN}'lı seri`, { n: seriN });

      const metaSpan = document.createElement('span');
      metaSpan.className = 'duvar-oneri-meta';
      metaSpan.textContent = kumasAd ? `${kumasAd}, ${seriKisa}` : seriKisa;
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
    const aranan = aramaMetni.trim();
    const skorlar = new Map();
    const yeniSira =
      aktifHizliChip === 'yeni'
        ? new Map(yeniGelenListesi().map((u, idx) => [u.id, idx]))
        : null;
    const filtrelenmis = KATALOG.filter((urun) => {
      if (aktifKategori !== 'tumu' && urun.kategori !== aktifKategori) return false;
      if (aktifKumas !== 'hepsi' && urun.detay?.kumas !== aktifKumas) return false;
      if (!bedenGrubuUygunMu(urun, aktifBeden)) return false;
      if (yalnizBegeni && !favori.varMi(urun.kod)) return false;
      if (yeniSira && !yeniSira.has(urun.id)) return false;
      if (aktifHizliChip === 'sardonlu' && !sardonluMu(urun)) return false;
      if (aktifHizliChip === 'yuksek-bel' && !yuksekBelMi(urun)) return false;
      if (!aranan) return true;
      const skor = urunSkoru(urun, aranan);
      skorlar.set(urun, skor);
      return skor > 0;
    });

    if (aktifSira !== 'onerilen') return urunleriSirala(filtrelenmis, aktifSira);
    if (yeniSira) {
      return [...filtrelenmis].sort(
        (a, b) => (yeniSira.get(a.id) ?? 0) - (yeniSira.get(b.id) ?? 0)
      );
    }
    if (aranan) {
      return filtrelenmis.sort((a, b) => skorlar.get(b) - skorlar.get(a));
    }
    return filtrelenmis;
  }

  function sonGelenleriCiz(suzgecAktif) {
    if (!sonGelenlerEl || !sonGelenlerSeritEl) return;
    if (suzgecAktif) {
      sonGelenlerEl.hidden = true;
      return;
    }
    const liste = yeniGelenListesi();
    if (liste.length === 0) {
      sonGelenlerEl.hidden = true;
      return;
    }
    while (sonGelenlerSeritEl.firstChild) {
      sonGelenlerSeritEl.removeChild(sonGelenlerSeritEl.firstChild);
    }
    const parca = document.createDocumentFragment();
    for (const urun of liste) {
      const kartBtn = document.createElement('button');
      kartBtn.type = 'button';
      kartBtn.className = 'duvar-son-kart';
      kartBtn.setAttribute(
        'aria-label',
        `${urun.kod} ${urunAdi(urun)}, ${ceviri('katalog.detayAc', 'Detayı aç')}`
      );

      const gorselKutu = document.createElement('span');
      gorselKutu.className = 'duvar-son-gorsel-kutu';

      const img = document.createElement('img');
      img.className = 'duvar-son-gorsel';
      img.src = gorselYol(urun.foto, true);
      img.alt = '';
      img.width = 120;
      img.height = 160;
      img.loading = 'lazy';
      img.decoding = 'async';
      gorselKutu.appendChild(img);

      const kodSpan = document.createElement('span');
      kodSpan.className = 'duvar-son-kod';
      kodSpan.textContent = urun.kod;

      kartBtn.appendChild(gorselKutu);
      kartBtn.appendChild(kodSpan);

      kartBtn.addEventListener('click', () => {
        const idx = suzulenListe.findIndex((u) => u.id === urun.id);
        if (idx >= 0) {
          dialogAc(idx, kartBtn);
        } else {
          urunKoduylaAc(urun.kod, { gecmisModu: 'it', tetikleyen: kartBtn });
        }
      });
      parca.appendChild(kartBtn);
    }
    sonGelenlerSeritEl.appendChild(parca);
    sonGelenlerEl.hidden = false;
  }

  function kartOlustur(urun, dizin) {
    const dil = aktifDilKodu();
    const renkSayiFn = RENK_SAYI_ETIKET[dil] || RENK_SAYI_ETIKET.tr;
    const durumBilgi = durumAl(urun);
    let seciliHizliRenk = urun.renkler[0];

    const kart = document.createElement('article');
    kart.className = 'duvar-kart gorundu';
    if (durumBilgi.tukendi) {
      kart.classList.add('duvar-kart--tukendi');
    }

    const gorselSarici = document.createElement('div');
    gorselSarici.className = 'duvar-kart-gorsel-sarici';

    const img = document.createElement('img');
    img.className = 'duvar-kart-gorsel duvar-kart-gorsel-ana';
    img.src = gorselYol(urun.foto, true);
    img.alt = `${urun.kod} ${urunAdi(urun)}`;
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

    if (durumBilgi.tukendi) {
      const tukendiEtiket = document.createElement('span');
      tukendiEtiket.className = 'duvar-tukendi-etiket duvar-kart-tukendi';
      tukendiEtiket.textContent = ceviri('katalog.tukendi', 'Tükendi');
      gorselSarici.appendChild(tukendiEtiket);
    }

    // Masaüstü hover üst-sağ hap düğmeleri (3D ve Paylaş)
    const ustEylemler = document.createElement('div');
    ustEylemler.className = 'duvar-kart-ust-eylemler';

    const paylasDugme = document.createElement('button');
    paylasDugme.type = 'button';
    paylasDugme.className = 'duvar-paylas-dugme duvar-kart-hap';
    paylasDugme.title = ceviri('katalog.linkKopyala', 'Linki kopyala');
    paylasDugme.setAttribute('aria-label', `${urun.kod}, ${ceviri('katalog.linkKopyala', 'Linki kopyala')}`);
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
    ucB.setAttribute('aria-label', `${urun.kod} ${urunAdi(urun)}, 3D`);
    ucB.addEventListener('click', (e) => {
      e.stopPropagation();
      const renkSec = seciliHizliRenk || urun.renkler[0];
      depo.yaz({ urun: urun.id, renk: renkSec });
      askidaGoster?.(urun.id, renkSec);
    });
    ustEylemler.appendChild(ucB);
    gorselSarici.appendChild(ustEylemler);

    const begeni = begeniDugmesiYap(() => urun);
    begeniDugmesiEsitle(begeni, urun.kod);
    begeni.classList.add('duvar-kart-begeni');
    gorselSarici.appendChild(begeni);

    const bilgi = document.createElement('div');
    bilgi.className = 'duvar-kart-bilgi';

    // Satır 1: askı etiketi (kod + seri kutucukları), ardından ürün adı
    const etiketEl = seriEtiketiOlustur(urun, { kod: urun.kod });
    const adEl = document.createElement('h3');
    adEl.className = 'duvar-kart-ad';

    const acDugme = document.createElement('button');
    acDugme.type = 'button';
    acDugme.className = 'duvar-kart-ac';
    acDugme.setAttribute('aria-label', `${urun.kod} ${urunAdi(urun)}, ${ceviri('katalog.detayAc', 'Detayı aç')}`);

    const isimEl = document.createElement('span');
    isimEl.className = 'duvar-kart-isim';
    isimEl.textContent = urunAdi(urun);

    acDugme.appendChild(isimEl);
    acDugme.addEventListener('click', (e) => {
      e.stopPropagation();
      dialogAc(dizin, acDugme);
    });
    adEl.appendChild(acDugme);

    // Satır 2: kumaş + en fazla 5 renk noktası (+N düğmesi)
    const metaSatir = document.createElement('div');
    metaSatir.className = 'duvar-kart-meta-satir';

    const kumasId = urun.detay?.kumas;
    const kumasAd = kumasId ? kumasAdi(kumasId) : '';

    const metaYazi = document.createElement('span');
    metaYazi.className = 'duvar-kart-meta-yazi';
    metaYazi.textContent = kumasAd;
    metaYazi.hidden = !kumasAd;
    metaSatir.appendChild(metaYazi);

    const hizliEkle = document.createElement('button');
    hizliEkle.type = 'button';
    hizliEkle.className = 'duvar-hizli-ekle';
    hizliEkle.textContent = hizliEkleMetniYap(seciliHizliRenk);
    hizliEkle.setAttribute('aria-label', `${urun.kod} ${urunAdi(urun)}, ${hizliEkleMetniYap(seciliHizliRenk)}`);
    hizliEkle.disabled = durumBilgi.eklemeDevreDisi;

    const renklerEl = document.createElement('div');
    renklerEl.className = 'duvar-kart-renkler';
    renklerEl.setAttribute('aria-label', renkSayiFn(urun.renkler.length));

    const gorunenRenkler = urun.renkler.slice(0, 5);
    for (const rId of gorunenRenkler) {
      const renk = renkBul(rId);
      const kare = document.createElement('button');
      kare.type = 'button';
      kare.className = 'duvar-renk-kare-btn';
      kare.title = renkAdi(rId);
      kare.setAttribute('aria-label', renkAdi(rId));
      kare.setAttribute('aria-pressed', rId === seciliHizliRenk ? 'true' : 'false');

      const noktaIc = document.createElement('span');
      noktaIc.className = 'duvar-renk-nokta-ic';
      noktaIc.setAttribute('aria-hidden', 'true');
      renkKaresiBoya(noktaIc, renk);
      kare.appendChild(noktaIc);

      kare.addEventListener('click', (e) => {
        e.stopPropagation();
        seciliHizliRenk = rId;
        renklerEl.querySelectorAll('.duvar-renk-kare-btn').forEach((d) => {
          d.setAttribute('aria-pressed', d === kare ? 'true' : 'false');
        });
        const kirpma = renkKirpmaUrl(urun, rId);
        if (kirpma) {
          img.src = kirpma;
          gorselSarici.classList.add('renk-secili');
        } else {
          img.src = gorselYol(urun.foto, true);
          gorselSarici.classList.remove('renk-secili');
        }
        if (!hizliEkle.classList.contains('eklendi')) {
          hizliEkle.textContent = hizliEkleMetniYap(rId);
        }
        hizliEkle.setAttribute('aria-label', `${urun.kod} ${urunAdi(urun)}, ${hizliEkleMetniYap(rId)}`);
      });
      renklerEl.appendChild(kare);
    }

    if (urun.renkler.length > 5) {
      const fazlaSayi = urun.renkler.length - 5;
      const fazlaDugme = document.createElement('button');
      fazlaDugme.type = 'button';
      fazlaDugme.className = 'duvar-renk-fazla-dugme';
      fazlaDugme.textContent = `+${fazlaSayi}`;
      fazlaDugme.setAttribute(
        'aria-label',
        ceviri('katalog.dahaFazlaRenkAria', `+${fazlaSayi} ${urun.kod} tüm renkleri gör`, {
          kod: urun.kod,
          n: fazlaSayi,
        })
      );
      fazlaDugme.addEventListener('click', (e) => {
        e.stopPropagation();
        dialogAc(dizin, fazlaDugme);
      });
      renklerEl.appendChild(fazlaDugme);
    }

    metaSatir.appendChild(renklerEl);

    // Satır 3: Tam genişlik +1 seri, Renk düğmesi (tükendiyse Benzerini sor bağlantısı)
    const altSatir = document.createElement('div');
    altSatir.className = 'duvar-kart-alt';
    if (durumBilgi.tukendi) {
      hizliEkle.hidden = true;
      altSatir.appendChild(hizliEkle);
      const benzerLink = document.createElement('a');
      benzerLink.className = 'duvar-benzer-link';
      benzerLink.href = durumBilgi.benzerAdresi || '#';
      benzerLink.target = '_blank';
      benzerLink.rel = 'noopener noreferrer';
      benzerLink.textContent = ceviri('katalog.benzeriniSor', 'Benzerini sor');
      benzerLink.addEventListener('click', (e) => e.stopPropagation());
      altSatir.appendChild(benzerLink);
    } else {
      altSatir.appendChild(hizliEkle);
    }

    bilgi.appendChild(etiketEl);
    bilgi.appendChild(adEl);
    bilgi.appendChild(metaSatir);
    bilgi.appendChild(altSatir);

    let hizliZamanlayici = null;
    hizliEkle.addEventListener('click', (e) => {
      e.stopPropagation();
      if (durumBilgi.tukendi) return;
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
        hizliEkle.textContent = hizliEkleMetniYap(seciliHizliRenk);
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
    const durumBilgi = durumAl(urun);
    let seciliRenk = urun.renkler[0];

    const satir = document.createElement('article');
    satir.className = 'katalog-satir';
    if (durumBilgi.tukendi) satir.classList.add('katalog-satir--tukendi');
    satir.dataset.urunId = urun.id;

    // 1. Model hücresi (küçük görsel + kod + ad + kumaş)
    const modelHucre = document.createElement('div');
    modelHucre.className = 'katalog-satir-model';

    const thumbBtn = document.createElement('button');
    thumbBtn.type = 'button';
    thumbBtn.className = 'katalog-satir-thumb';
    thumbBtn.setAttribute('aria-label', `${urun.kod} ${urunAdi(urun)}, ${ceviri('katalog.detayAc', 'Detayı aç')}`);
    const thumbImg = document.createElement('img');
    thumbImg.src = gorselYol(urun.foto, true);
    thumbImg.alt = `${urun.kod} ${urunAdi(urun)}`;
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

    if (durumBilgi.tukendi) {
      const tukendiEl = document.createElement('span');
      tukendiEl.className = 'duvar-tukendi-etiket';
      tukendiEl.textContent = ceviri('katalog.tukendi', 'Tükendi');
      kodSatir.appendChild(tukendiEl);
    }

    const kumasId = urun.detay?.kumas;
    if (kumasId) {
      const kumasEl = document.createElement('span');
      kumasEl.className = 'duvar-kumas-etiket';
      kumasEl.textContent = kumasAdi(kumasId);
      kodSatir.appendChild(kumasEl);
    }

    const adBtn = document.createElement('button');
    adBtn.type = 'button';
    adBtn.className = 'katalog-satir-ad';
    adBtn.textContent = urunAdi(urun);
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
    seriDagilim.textContent = seriEkran(urun);

    seriHucre.appendChild(seriRozet);
    seriHucre.appendChild(seriDagilim);

    // 3. Renk seçimi hücresi
    const renkHucre = document.createElement('div');
    renkHucre.className = 'katalog-satir-renk-hucre';

    const renklerKutu = document.createElement('div');
    renklerKutu.className = 'katalog-satir-renkler';

    const aktifRenkAdEl = document.createElement('span');
    aktifRenkAdEl.className = 'katalog-satir-renk-ad';
    aktifRenkAdEl.textContent = renkAdi(seciliRenk);

    const renkDugmeleri = new Map();

    for (const rId of urun.renkler) {
      const renk = renkBul(rId);
      const kare = document.createElement('button');
      kare.type = 'button';
      kare.className = 'duvar-renk-kare-btn katalog-satir-kare';
      kare.title = renkAdi(rId);
      kare.setAttribute('aria-label', renkAdi(rId));
      kare.setAttribute('aria-pressed', rId === seciliRenk ? 'true' : 'false');

      const noktaIc = document.createElement('span');
      noktaIc.className = 'duvar-renk-nokta-ic';
      noktaIc.setAttribute('aria-hidden', 'true');
      renkKaresiBoya(noktaIc, renk);
      kare.appendChild(noktaIc);

      kare.addEventListener('click', () => {
        seciliRenk = rId;
        for (const [id, btn] of renkDugmeleri.entries()) {
          btn.setAttribute('aria-pressed', id === seciliRenk ? 'true' : 'false');
        }
        aktifRenkAdEl.textContent = renkAdi(rId);
        const kirpma = renkKirpmaUrl(urun, rId);
        thumbImg.src = kirpma || gorselYol(urun.foto, true);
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
    paylasBtn.setAttribute('aria-label', `${urun.kod}, ${ceviri('katalog.linkKopyala', 'Linki kopyala')}`);
    paylasBtn.appendChild(paylasIkonOlustur());
    paylasBtn.addEventListener('click', () => urunLinkiniPaylas(urun, paylasBtn));

    const begeni = begeniDugmesiYap(() => urun);
    begeniDugmesiEsitle(begeni, urun.kod);
    eylemDugmeler.appendChild(begeni);
    eylemDugmeler.appendChild(paylasBtn);

    const stepperSarmal = document.createElement('div');
    stepperSarmal.className = 'katalog-satir-stepper-blok';
    if (durumBilgi.tukendi) {
      eksiBtn.disabled = true;
      artiBtn.disabled = true;
      sayacKutu.hidden = true;
      parcaBilgiEl.hidden = true;
      stepperSarmal.appendChild(sayacKutu);
      const benzerLink = document.createElement('a');
      benzerLink.className = 'duvar-benzer-link';
      benzerLink.href = durumBilgi.benzerAdresi || '#';
      benzerLink.target = '_blank';
      benzerLink.rel = 'noopener noreferrer';
      benzerLink.textContent = ceviri('katalog.benzeriniSor', 'Benzerini sor');
      stepperSarmal.appendChild(benzerLink);
    } else {
      stepperSarmal.appendChild(sayacKutu);
      stepperSarmal.appendChild(parcaBilgiEl);
    }

    islemHucre.appendChild(stepperSarmal);
    islemHucre.appendChild(eylemDugmeler);

    function satirDurumEsitle(koli) {
      const liste = Array.isArray(koli) ? koli : [];
      const kayit = liste.find((k) => k.id === urun.id && k.renk === seciliRenk);
      const adet = kayit ? seriKirpSifir(kayit.seri) : 0;

      sayiEl.textContent = String(adet);
      eksiBtn.disabled = durumBilgi.tukendi || adet <= 0;
      artiBtn.disabled = durumBilgi.tukendi || adet >= 99;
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
      yalnizBegeni ||
      aramaMetni.trim() !== '';
    sonGelenleriCiz(suzgecAktif);
    const gosterilecek =
      suzgecAktif || tumuAcik ? suzulenListe : suzulenListe.slice(0, ILK_GOSTERIM);

    tabloSatirGuncelleyicileri.clear();
    while (izgaraEl.firstChild) izgaraEl.removeChild(izgaraEl.firstChild);

    izgaraEl.classList.toggle('duvar-izgara--tablo', gorunumModu === 'tablo');

    if (suzulenListe.length === 0) {
      statikMetinleriGuncelle();
      if (bosEl) bosEl.hidden = false;
      if (bosSorEl) {
        // Model var ama süzgeç gizliyorsa satıcıya sormaya gerek yok
        const adres = KATALOG.some((u) => urunSkoru(u, aramaMetni) > 0)
          ? ''
          : koduSorAdresi(aramaMetni);
        bosSorEl.hidden = !adres;
        if (adres) bosSorEl.href = adres;
        else bosSorEl.removeAttribute('href');
      }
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
  let lightboxKapatEl = null;

  if (dialogEl) {
    lightboxEl = document.createElement('div');
    lightboxEl.className = 'duvar-lightbox';
    lightboxEl.setAttribute('role', 'dialog');
    lightboxEl.setAttribute('aria-modal', 'true');
    lightboxEl.hidden = true;

    lightboxKapatEl = document.createElement('button');
    lightboxKapatEl.type = 'button';
    lightboxKapatEl.className = 'duvar-lightbox-kapat';
    lightboxKapatEl.appendChild(
      svgOlustur('0 0 24 24', ['M6 6L18 18', 'M18 6L6 18'], 'duvar-lightbox-ikon')
    );

    lightboxResimEl = document.createElement('img');
    lightboxResimEl.className = 'duvar-lightbox-resim';
    lightboxResimEl.alt = '';
    lightboxResimEl.decoding = 'async';

    lightboxBaslikEl = document.createElement('div');
    lightboxBaslikEl.className = 'duvar-lightbox-baslik';

    lightboxEl.appendChild(lightboxKapatEl);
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
      const yazi = lightboxAcik ? uzakYazi : yakinYazi;
      const span = yakinDugme.querySelector('span');
      if (span) span.textContent = yazi;
      yakinDugme.setAttribute('aria-label', yazi);
    }
    if (!lightboxEl) return;
    if (lightboxAcik && dialogResimEl?.src) {
      const urun = suzulenListe[acikUrunIndex];
      lightboxResimEl.src = dialogResimEl.src;
      lightboxResimEl.alt = dialogResimEl.alt || '';
      if (lightboxBaslikEl) {
        lightboxBaslikEl.textContent = urun ? `${urun.kod} — ${urunAdi(urun)}` : '';
      }
      lightboxEl.hidden = false;
    } else {
      lightboxEl.hidden = true;
      if (lightboxResimEl) lightboxResimEl.removeAttribute('src');
    }
  }

  // --- Pencere içi dinamik öğeler: fotoğrafsız renk görünümü, Tükendi etiketi ve Benzerini sor bağlantısı ---
  let dialogFotoYokEl = null;
  let dialogFotoYokKareEl = null;
  let dialogFotoYokAdEl = null;
  let dialogFotoYokYaziEl = null;
  if (buyutecEl) {
    dialogFotoYokEl = buyutecEl.querySelector('.duvar-buyutec-foto-yok');
    if (!dialogFotoYokEl) {
      dialogFotoYokEl = document.createElement('div');
      dialogFotoYokEl.className = 'duvar-buyutec-foto-yok';
      dialogFotoYokEl.hidden = true;

      dialogFotoYokKareEl = document.createElement('span');
      dialogFotoYokKareEl.className = 'duvar-renk-kare duvar-buyutec-renk-kare';
      dialogFotoYokKareEl.setAttribute('aria-hidden', 'true');

      dialogFotoYokAdEl = document.createElement('strong');
      dialogFotoYokAdEl.className = 'duvar-buyutec-renk-ad';

      dialogFotoYokYaziEl = document.createElement('span');
      dialogFotoYokYaziEl.className = 'duvar-buyutec-yok-yazi';

      dialogFotoYokEl.appendChild(dialogFotoYokKareEl);
      dialogFotoYokEl.appendChild(dialogFotoYokAdEl);
      dialogFotoYokEl.appendChild(dialogFotoYokYaziEl);
      buyutecEl.appendChild(dialogFotoYokEl);
    } else {
      dialogFotoYokKareEl = dialogFotoYokEl.querySelector('.duvar-buyutec-renk-kare');
      dialogFotoYokAdEl = dialogFotoYokEl.querySelector('.duvar-buyutec-renk-ad');
      dialogFotoYokYaziEl = dialogFotoYokEl.querySelector('.duvar-buyutec-yok-yazi');
    }
  }

  let dialogTukendiEtiketEl = null;
  if (dialogKodEl?.parentElement) {
    dialogTukendiEtiketEl = dialogKodEl.parentElement.querySelector('.duvar-dialog-tukendi');
    if (!dialogTukendiEtiketEl) {
      dialogTukendiEtiketEl = document.createElement('span');
      dialogTukendiEtiketEl.className = 'duvar-tukendi-etiket duvar-dialog-tukendi';
      dialogTukendiEtiketEl.hidden = true;
      dialogKodEl.insertAdjacentElement('afterend', dialogTukendiEtiketEl);
    }
  }

  let dialogBenzerLinkEl = null;
  if (ekleDugme?.parentElement) {
    dialogBenzerLinkEl = ekleDugme.parentElement.querySelector('#duvar-dialog-benzer');
    if (!dialogBenzerLinkEl) {
      dialogBenzerLinkEl = document.createElement('a');
      dialogBenzerLinkEl.id = 'duvar-dialog-benzer';
      dialogBenzerLinkEl.className = 'dugme dugme-ana dugme-tam duvar-benzer-link';
      dialogBenzerLinkEl.target = '_blank';
      dialogBenzerLinkEl.rel = 'noopener noreferrer';
      dialogBenzerLinkEl.hidden = true;
      ekleDugme.insertAdjacentElement('afterend', dialogBenzerLinkEl);
    }
  }

  let dialogGecmisiItildi = false;
  let bekleyenGecmisModu = 'geri';

  function katalogAdresYap() {
    return `${window.location.pathname}${window.location.search}#katalog`;
  }

  function dialogAdresYap(kod) {
    return `${window.location.pathname}${window.location.search}#katalog?urun=${encodeURIComponent(kod)}`;
  }

  function gecmisTemizleDialogKapaninca(mod = 'geri') {
    if (mod === 'yok') {
      dialogGecmisiItildi = false;
      return;
    }
    if (dialogGecmisiItildi) {
      dialogGecmisiItildi = false;
      if (mod === 'degistir') {
        try {
          window.history.replaceState(null, '', katalogAdresYap());
        } catch {
          // yoksay
        }
        return;
      }
      try {
        window.history.back();
        return;
      } catch {
        // replaceState yedeğine düş
      }
    }
    if (hashUrunKoduAl(window.location.hash)) {
      try {
        window.history.replaceState(null, '', katalogAdresYap());
      } catch {
        // yoksay
      }
    }
  }

  function renkUyarisi(goster) {
    if (uyariEl) {
      uyariEl.textContent = goster ? ceviri('dialog.renkSeriSec', 'Önce renk ve seri seçin') : '';
    }
    renkMatrisEl?.classList.toggle('uyari', goster);
  }

  function dialogToplamGuncelle(urun) {
    if (!dialogOzetEl) return;
    let seriToplam = 0;
    for (const adet of aktifRenkSayaclari.values()) {
      seriToplam += adet;
    }
    if (seriToplam > 0) renkUyarisi(false);
    const parcaToplam = seriToplam * seriParca(urun);
    dialogOzetEl.textContent = ceviri(
      'katalog.koliOzet',
      `${seriToplam} seri, ${parcaToplam} parça`,
      { n: seriToplam, p: parcaToplam }
    );
  }

  // Üründe 'kombin' alanı doluysa birlikte önerilen modeller; alan yoksa bölüm hiç görünmez.
  function kombinCiz(urun) {
    const blokEl = document.getElementById('duvar-dialog-kombin');
    const listeEl = document.getElementById('duvar-dialog-kombin-liste');
    if (!blokEl || !listeEl) return;
    const oneriler = kombinUrunleri(urun);
    blokEl.hidden = oneriler.length === 0;
    listeEl.replaceChildren(
      ...oneriler.map((oneri) => {
        const dugme = document.createElement('button');
        dugme.type = 'button';
        dugme.className = 'duvar-kombin-kart';
        const img = document.createElement('img');
        img.src = gorselYol(oneri.foto, true);
        img.alt = '';
        img.width = 60;
        img.height = 80;
        img.loading = 'lazy';
        const yazi = document.createElement('span');
        yazi.textContent = `${oneri.kod} ${urunAdi(oneri)}`;
        dugme.append(img, yazi);
        dugme.addEventListener('click', () => urunKoduylaAc(oneri.kod, { gecmisModu: 'degistir' }));
        return dugme;
      })
    );
  }

  function dialogUrunCiz(dizin, { gecmisGuncelle = true } = {}) {
    if (!suzulenListe.length) return;
    acikUrunIndex = (dizin + suzulenListe.length) % suzulenListe.length;
    const urun = suzulenListe[acikUrunIndex];
    if (!urun) return;

    const dil = aktifDilKodu();
    const gorselFn = GORSEL_ETIKET[dil] || GORSEL_ETIKET.tr;
    const adetKisa = ADET_KISA[dil] || 'ad.';
    const durumBilgi = durumAl(urun);

    yakinAyarla(false);
    satirKontrolleri.clear();
    renkUyarisi(false);
    if (dialogGovdeEl) dialogGovdeEl.scrollTop = 0;

    if (siraEl) siraEl.textContent = `${acikUrunIndex + 1} / ${suzulenListe.length}`;
    if (oncekiDugme) oncekiDugme.disabled = suzulenListe.length <= 1;
    if (sonrakiDugme) sonrakiDugme.disabled = suzulenListe.length <= 1;

    if (dialogKodEl) dialogKodEl.textContent = urun.kod;
    if (dialogTukendiEtiketEl) {
      dialogTukendiEtiketEl.textContent = ceviri('katalog.tukendi', 'Tükendi');
      dialogTukendiEtiketEl.hidden = !durumBilgi.tukendi;
    }
    if (dialogKategoriEl) dialogKategoriEl.textContent = kategoriAdi(urun.kategori);
    if (dialogBaslikEl) dialogBaslikEl.textContent = urunAdi(urun);

    if (dialogDetayEl) {
      const ozet = detayOzeti(urun);
      dialogDetayEl.textContent = ozet;
      dialogDetayEl.hidden = !ozet;
    }

    let seciliOnizlemeRenk = null;
    const renkOnizlemeDugmeleri = new Map();
    let kolajDugmeEl = null;
    let ikinciFotoDugmeEl = null;

    function buyukGorselGuncelle(hedefRenkId, ikinciFotoMu = false) {
      yakinAyarla(false);
      seciliOnizlemeRenk = hedefRenkId;
      for (const [rId, btn] of renkOnizlemeDugmeleri.entries()) {
        btn.setAttribute('aria-pressed', rId === seciliOnizlemeRenk ? 'true' : 'false');
      }
      if (kolajDugmeEl) {
        kolajDugmeEl.setAttribute(
          'aria-pressed',
          seciliOnizlemeRenk === null && !ikinciFotoMu ? 'true' : 'false'
        );
      }
      if (ikinciFotoDugmeEl) {
        ikinciFotoDugmeEl.setAttribute(
          'aria-pressed',
          seciliOnizlemeRenk === null && ikinciFotoMu ? 'true' : 'false'
        );
      }

      if (hedefRenkId === null) {
        const kaynakFoto = ikinciFotoMu && urun.foto2 ? urun.foto2 : urun.foto;
        if (dialogResimEl) {
          dialogResimEl.hidden = false;
          dialogResimEl.src = gorselYol(kaynakFoto, false);
          dialogResimEl.alt = `${urun.kod} ${urunAdi(urun)}`;
        }
        if (dialogFotoYokEl) dialogFotoYokEl.hidden = true;
        if (yakinDugme) yakinDugme.hidden = false;
        buyutecEl?.classList.remove('foto-yok');
        return;
      }

      const renk = renkBul(hedefRenkId);
      const renkAd = renkAdi(hedefRenkId);
      const kirpma = renkKirpmaUrl(urun, hedefRenkId);
      if (kirpma) {
        if (dialogResimEl) {
          dialogResimEl.hidden = false;
          dialogResimEl.src = kirpma;
          dialogResimEl.alt = `${urun.kod} ${urunAdi(urun)} — ${renkAd}`;
        }
        if (dialogFotoYokEl) dialogFotoYokEl.hidden = true;
        if (yakinDugme) yakinDugme.hidden = false;
        buyutecEl?.classList.remove('foto-yok');
      } else {
        if (dialogResimEl) {
          dialogResimEl.hidden = true;
          dialogResimEl.removeAttribute('src');
        }
        if (yakinDugme) yakinDugme.hidden = true;
        buyutecEl?.classList.add('foto-yok');
        if (dialogFotoYokEl) {
          renkKaresiBoya(dialogFotoYokKareEl, renk);
          if (dialogFotoYokAdEl) dialogFotoYokAdEl.textContent = renkAd;
          if (dialogFotoYokYaziEl) {
            dialogFotoYokYaziEl.textContent = ceviri(
              'katalog.renkFotoYok',
              'Bu rengin fotoğrafı yok'
            );
          }
          dialogFotoYokEl.hidden = false;
        }
      }
    }

    // "Tüm renkler" kolaja dönüş düğmesi (+ varsa ikinci görsel sekmesi)
    if (kucuklerEl) {
      while (kucuklerEl.firstChild) kucuklerEl.removeChild(kucuklerEl.firstChild);

      kolajDugmeEl = document.createElement('button');
      kolajDugmeEl.type = 'button';
      kolajDugmeEl.className = 'duvar-foto-sekme duvar-kolaj-don-dugme';
      kolajDugmeEl.setAttribute('aria-pressed', 'true');
      kolajDugmeEl.textContent = ceviri('katalog.tumRenkler', 'Tüm renkler');
      kolajDugmeEl.addEventListener('click', () => buyukGorselGuncelle(null, false));
      kucuklerEl.appendChild(kolajDugmeEl);

      if (urun.foto2) {
        ikinciFotoDugmeEl = document.createElement('button');
        ikinciFotoDugmeEl.type = 'button';
        ikinciFotoDugmeEl.className = 'duvar-foto-sekme';
        ikinciFotoDugmeEl.setAttribute('aria-pressed', 'false');
        ikinciFotoDugmeEl.textContent = gorselFn(2);
        ikinciFotoDugmeEl.addEventListener('click', () => buyukGorselGuncelle(null, true));
        kucuklerEl.appendChild(ikinciFotoDugmeEl);
      }
      kucuklerEl.hidden = false;
    }

    buyukGorselGuncelle(null, false);

    // Beden paketi özeti
    if (dialogBedenEl) {
      while (dialogBedenEl.firstChild) dialogBedenEl.removeChild(dialogBedenEl.firstChild);
      dialogBedenEl.appendChild(seriEtiketiOlustur(urun));
    }

    kombinCiz(urun);

    // Çoklu renk seri matrisi: küçük kırpma fotoğrafı + renk adı + seri sayacı
    const mevcutKoli = depo.al().koli;
    const birimParca = seriParca(urun);
    aktifRenkSayaclari = new Map();

    if (renkMatrisEl) {
      while (renkMatrisEl.firstChild) renkMatrisEl.removeChild(renkMatrisEl.firstChild);

      for (const rId of urun.renkler) {
        const renk = renkBul(rId);
        const renkAd = renkAdi(rId);
        const kirpma = renkKirpmaUrl(urun, rId);
        const kayit = mevcutKoli.find((k) => k.id === urun.id && k.renk === rId);
        const baslangic = kayit ? seriKirpSifir(kayit.seri) : 0;
        aktifRenkSayaclari.set(rId, baslangic);

        const satir = document.createElement('div');
        satir.className = 'duvar-renk-satir';

        const secDugme = document.createElement('button');
        secDugme.type = 'button';
        secDugme.className = 'duvar-renk-sec-dugme';
        secDugme.dataset.renk = rId;
        secDugme.setAttribute('aria-pressed', 'false');

        if (kirpma) {
          const kucukFoto = document.createElement('img');
          kucukFoto.className = 'duvar-renk-kucuk-foto';
          kucukFoto.src = kirpma;
          kucukFoto.alt = '';
          kucukFoto.width = 48;
          kucukFoto.height = 64;
          kucukFoto.loading = 'lazy';
          kucukFoto.decoding = 'async';
          secDugme.appendChild(kucukFoto);
        } else {
          const yokKutu = document.createElement('span');
          yokKutu.className = 'duvar-renk-foto-yok-kutu';
          yokKutu.setAttribute('aria-hidden', 'true');
          const kare = document.createElement('span');
          kare.className = 'duvar-renk-kare duvar-renk-kare-buyuk';
          renkKaresiBoya(kare, renk);
          yokKutu.appendChild(kare);
          secDugme.appendChild(yokKutu);
        }

        const adKutu = document.createElement('span');
        adKutu.className = 'duvar-renk-ad-kutu';

        const adSpan = document.createElement('span');
        adSpan.className = 'duvar-renk-ad';
        adSpan.textContent = renkAd;
        adKutu.appendChild(adSpan);

        if (!kirpma) {
          const yokYazi = document.createElement('span');
          yokYazi.className = 'duvar-renk-foto-yok-yazi';
          yokYazi.textContent = ceviri('katalog.renkFotoYok', 'Bu rengin fotoğrafı yok');
          adKutu.appendChild(yokYazi);
        }

        const altSpan = document.createElement('span');
        altSpan.className = 'duvar-renk-adet-alt';
        adKutu.appendChild(altSpan);

        secDugme.appendChild(adKutu);
        secDugme.addEventListener('click', () => buyukGorselGuncelle(rId));
        renkOnizlemeDugmeleri.set(rId, secDugme);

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
        girdi.disabled = durumBilgi.eklemeDevreDisi;

        const arti = document.createElement('button');
        arti.type = 'button';
        arti.className = 'sayac-dugme';
        arti.textContent = '+';
        arti.setAttribute('aria-label', `${renkAd} +1`);

        function degerYaz(yeniDeger) {
          const v = seriKirpSifir(yeniDeger);
          aktifRenkSayaclari.set(rId, v);
          girdi.value = String(v);
          eksi.disabled = durumBilgi.eklemeDevreDisi || v <= 0;
          arti.disabled = durumBilgi.eklemeDevreDisi || v >= 99;
          altSpan.textContent = v > 0 ? `${v * birimParca} ${adetKisa}` : '—';
          satir.classList.toggle('secili', v > 0);
          dialogToplamGuncelle(urun);
        }

        if (!durumBilgi.eklemeDevreDisi) {
          satirKontrolleri.set(rId, degerYaz);
        }
        degerYaz(baslangic);

        eksi.addEventListener('click', () => {
          if (durumBilgi.eklemeDevreDisi) return;
          degerYaz((aktifRenkSayaclari.get(rId) || 0) - 1);
        });
        arti.addEventListener('click', () => {
          if (durumBilgi.eklemeDevreDisi) return;
          degerYaz((aktifRenkSayaclari.get(rId) || 0) + 1);
        });
        girdi.addEventListener('input', () => {
          if (durumBilgi.eklemeDevreDisi) return;
          if (girdi.value === '') {
            aktifRenkSayaclari.set(rId, 0);
            altSpan.textContent = '—';
            satir.classList.remove('secili');
            dialogToplamGuncelle(urun);
            return;
          }
          degerYaz(girdi.value);
        });
        girdi.addEventListener('blur', () => {
          if (durumBilgi.eklemeDevreDisi) return;
          degerYaz(girdi.value);
        });

        sayac.appendChild(eksi);
        sayac.appendChild(girdi);
        sayac.appendChild(arti);

        satir.appendChild(secDugme);
        satir.appendChild(sayac);
        renkMatrisEl.appendChild(satir);
      }
    }

    if (tumRenkDugme) {
      tumRenkDugme.disabled = durumBilgi.eklemeDevreDisi;
      tumRenkDugme.hidden = durumBilgi.eklemeDevreDisi || urun.renkler.length <= 1;
      tumRenkDugme.textContent = `${ceviri('katalog.tumRenkler', 'Tüm renkler')} +1`;
    }

    dialogToplamGuncelle(urun);

    if (ekleDugme) {
      ekleDugme.disabled = durumBilgi.eklemeDevreDisi;
      ekleDugme.hidden = durumBilgi.eklemeDevreDisi;
      ekleDugme.textContent = ceviri('dialog.koliyeEkle', 'Koliye ekle');
    }
    if (dialogBenzerLinkEl) {
      dialogBenzerLinkEl.hidden = !durumBilgi.tukendi;
      dialogBenzerLinkEl.href = durumBilgi.benzerAdresi || '#';
      dialogBenzerLinkEl.textContent = ceviri('katalog.benzeriniSor', 'Benzerini sor');
    }
    if (kanalBaglanti) kanalBaglanti.href = urun.kanal;
    if (sorBaglanti) {
      sorBaglanti.href = modelSorAdresi(urun);
      sorBaglanti.hidden = durumBilgi.tukendi; // tükenende "Benzerini sor" var
    }
    if (dialogBegeniDugme) begeniDugmesiEsitle(dialogBegeniDugme, urun.kod);

    if (dialogEl?.open && gecmisGuncelle) {
      try {
        window.history.replaceState(
          { ncdUrunDialog: true, kod: urun.kod },
          '',
          dialogAdresYap(urun.kod)
        );
      } catch {
        // yoksay
      }
    }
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

  function dialogAc(dizin, tetikleyen, { gecmisModu = 'it' } = {}) {
    if (!dialogEl) return;
    const oncedenAcikti = Boolean(dialogEl.open);
    if (!oncedenAcikti) {
      acanEleman = tetikleyen || document.activeElement;
    }
    dialogUrunCiz(dizin, { gecmisGuncelle: false });
    const acilanUrun = suzulenListe[acikUrunIndex];

    if (acilanUrun) {
      if (gecmisModu === 'ilk-derin-link') {
        try {
          window.history.replaceState({ ncdKatalogTaban: true }, '', katalogAdresYap());
          window.history.pushState(
            { ncdUrunDialog: true, kod: acilanUrun.kod },
            '',
            dialogAdresYap(acilanUrun.kod)
          );
          dialogGecmisiItildi = true;
        } catch {
          // yoksay
        }
      } else if (gecmisModu === 'popstate') {
        dialogGecmisiItildi = true;
      } else if (oncedenAcikti) {
        try {
          window.history.replaceState(
            { ncdUrunDialog: true, kod: acilanUrun.kod },
            '',
            dialogAdresYap(acilanUrun.kod)
          );
        } catch {
          // yoksay
        }
      } else {
        try {
          window.history.pushState(
            { ncdUrunDialog: true, kod: acilanUrun.kod },
            '',
            dialogAdresYap(acilanUrun.kod)
          );
          dialogGecmisiItildi = true;
        } catch {
          // yoksay
        }
      }
    }

    kaydirma?.durdur();
    document.body.classList.add('dialog-acik');
    if (typeof dialogEl.showModal === 'function') {
      if (!dialogEl.open) dialogEl.showModal();
    } else {
      dialogEl.setAttribute('open', '');
    }
    dialogKonumEsitle();
    vvBagla();
    if (!oncedenAcikti) {
      kapatDugme?.focus({ preventScroll: true });
    }
  }

  function dialogKapat(odagiGeriVer = true, gecmisModu = 'geri') {
    if (!dialogEl) return;
    bekleyenGecmisModu = gecmisModu;
    if (gecmisModu === 'degistir' || gecmisModu === 'yok') {
      gecmisTemizleDialogKapaninca(gecmisModu);
    }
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
    const mod = bekleyenGecmisModu;
    bekleyenGecmisModu = 'geri';
    gecmisTemizleDialogKapaninca(mod);
    if (odagiGeriVer && acanEleman && typeof acanEleman.focus === 'function') {
      const hedef = acanEleman;
      acanEleman = null;
      hedef.focus({ preventScroll: true });
    }
  }

  function urunKoduylaAc(kod, { gecmisModu = 'it', tetikleyen = null } = {}) {
    if (!kod) return false;
    const hedef =
      kodCoz(String(kod), KATALOG) ||
      KATALOG.find((u) => u.id.toLowerCase() === String(kod).trim().toLowerCase());
    if (!hedef) return false;

    if (kaydirma?.aktifGorunum?.() !== 'katalog') {
      kaydirma?.git?.('katalog', { hashYaz: gecmisModu === 'it' });
    }

    let dizin = suzulenListe.findIndex((u) => u.id === hedef.id);
    if (dizin === -1) {
      begeniSuzgeciKapat();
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
    dialogAc(dizin, tetikleyen, { gecmisModu });
    return true;
  }

  function katalogdaAra(metin) {
    const aranan = String(metin || '').trim();
    begeniSuzgeciKapat();
    aktifKategori = 'tumu';
    aktifKumas = 'hepsi';
    aktifBeden = 'hepsi';
    aktifHizliChip = null;
    aramaMetni = aranan;
    if (aramaEl) aramaEl.value = aranan;
    if (kumasSelectEl) kumasSelectEl.value = 'hepsi';
    if (bedenSelectEl) bedenSelectEl.value = 'hepsi';
    oneriKapat();
    aktifChipBarGuncelle();
    kategorileriCiz();
    izgarayiCiz();
    if (kaydirma?.aktifGorunum?.() !== 'katalog') {
      kaydirma?.git?.('katalog', { hashYaz: true });
    }
    aramaEl?.focus({ preventScroll: true });
    oneriKapat(); // odak öneri kutusunu açar; sonuçlar zaten sayfada
  }

  function adresDegisiminiIsle() {
    const kod = hashUrunKoduAl(window.location.hash);
    if (kod) {
      const acikUrun = dialogEl?.open ? suzulenListe[acikUrunIndex] : null;
      if (!acikUrun || acikUrun.kod.toLowerCase() !== kod.toLowerCase()) {
        urunKoduylaAc(kod, { gecmisModu: 'popstate' });
      }
    } else if (dialogEl?.open) {
      dialogKapat(true, 'yok');
    }
  }

  dialogEl?.addEventListener('close', () => {
    const mod = bekleyenGecmisModu;
    bekleyenGecmisModu = 'geri';
    gecmisTemizleDialogKapaninca(mod);
    yakinAyarla(false);
    dialogResimEl?.removeAttribute('src');
    vvCoz();
    dialogKonumTemizle();
    kaydirma?.surdur();
    document.body.classList.remove('dialog-acik');
    if (yalnizBegeni && suzulenListe.some((u) => !favori.varMi(u.kod))) {
      izgarayiCiz();
      if (acanEleman) acanEleman = izgaraEl.querySelector('.duvar-begeni') || begenilerDugme;
    }
    // Pencere açıkken liste yeniden çizildiyse açan düğme sayfadan kalkmıştır
    if (acanEleman && !acanEleman.isConnected) {
      const kod = suzulenListe[acikUrunIndex]?.kod;
      acanEleman = (kod && izgaraEl.querySelector(`.duvar-begeni[data-kod="${CSS.escape(kod)}"]`)) || aramaEl;
    }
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
      if (dialogResimEl.hidden) return;
      if (e.target.closest('#duvar-dialog-yakin')) return;
      yakinAyarla(!lightboxAcik);
    });
  }

  tumRenkDugme?.addEventListener('click', () => {
    const urun = suzulenListe[acikUrunIndex];
    if (!urun || durumAl(urun).eklemeDevreDisi) return;
    for (const [rId, degerYaz] of satirKontrolleri.entries()) {
      degerYaz((aktifRenkSayaclari.get(rId) || 0) + 1);
    }
  });

  ekleDugme?.addEventListener('click', () => {
    const urun = suzulenListe[acikUrunIndex];
    if (!urun || durumAl(urun).eklemeDevreDisi) return;

    // Hiç renk seçilmediyse ve ürün kolide yoksa koliye dokunma, seçime yönlendir.
    // Ürün kolideyse sıfırlanan renkler aşağıda koliden çıkar.
    const secimVar = urun.renkler.some((rId) => (aktifRenkSayaclari.get(rId) || 0) > 0);
    const kolideVarMi = depo.al().koli.some((k) => k.id === urun.id);
    if (!secimVar && !kolideVarMi) {
      renkUyarisi(true);
      renkMatrisEl?.querySelector('.sayac-dugme:last-child')?.focus();
      uyariEl?.scrollIntoView({ block: 'nearest' });
      return;
    }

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
    ekleDugme.textContent = secimVar
      ? ceviri('katalog.eklendi', 'Koliye eklendi')
      : ceviri('dialog.koliCikti', 'Koliden çıkarıldı');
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
    dialogKapat(false, 'degistir');
    askidaGoster?.(urun.id, seciliRenk);
  });

  kapakKodFormEl?.addEventListener('submit', (e) => {
    e.preventDefault();
    const ham = kapakKodGirdiEl ? kapakKodGirdiEl.value.trim() : '';
    if (!ham) {
      kapakKodGirdiEl?.focus();
      return;
    }
    const bulunan = kodCoz(ham, KATALOG);
    if (bulunan) {
      urunKoduylaAc(bulunan.kod, { gecmisModu: 'it' });
      return;
    }
    katalogdaAra(ham);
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

  siralaEl?.addEventListener('change', () => {
    aktifSira = siralaEl.value;
    izgarayiCiz();
  });

  begenilerDugme?.addEventListener('click', () => {
    yalnizBegeni = !yalnizBegeni;
    begenileriEsitle();
    izgarayiCiz();
  });

  temizleDugme?.addEventListener('click', () => {
    begeniSuzgeciKapat();
    aktifSira = 'onerilen';
    if (siralaEl) siralaEl.value = aktifSira;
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

  // Canlı koli değişikliklerini linesheet satırlarına yansıt
  depo.dinle((yeni, eski) => {
    if (yeni.koli !== eski.koli) {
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
    const acikUrun = dialogEl?.open ? suzulenListe[acikUrunIndex] : null;
    const secimler = [...aktifRenkSayaclari];
    kumasSecenekleriniKur();
    statikMetinleriGuncelle();
    kategorileriCiz();
    aktifChipBarGuncelle();
    izgarayiCiz();
    if (acikUrun) {
      urunKoduylaAc(acikUrun.kod, { gecmisModu: 'degistir' });
      // Koliye henüz eklenmemiş seçim dil değişince kaybolmasın
      for (const [rId, adet] of secimler) satirKontrolleri.get(rId)?.(adet);
    }
  });

  // Derin link (#katalog?urun=KOD) ve tarayıcı/telefon geri tuşu dinleyicileri
  window.addEventListener('popstate', adresDegisiminiIsle);
  window.addEventListener('hashchange', adresDegisiminiIsle);

  void toptanaGit;

  kumasSecenekleriniKur();
  statikMetinleriGuncelle();
  kategorileriCiz();
  begenileriEsitle();
  izgarayiCiz();

  // İlk açılışta hash içinde ?urun=KOD varsa diyalogu aç (geri tuşu katalogda bıraksın)
  const ilkDerinKod = hashUrunKoduAl(window.location.hash);
  if (ilkDerinKod) {
    requestAnimationFrame(() => {
      urunKoduylaAc(ilkDerinKod, { gecmisModu: 'ilk-derin-link' });
    });
  }

  return {
    kategoriSec,
    urunKoduylaAc,
    katalogdaAra,
  };
}
