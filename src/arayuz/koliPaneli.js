import { MARKA } from '../../marka.config.js';
import { urunBul, renkBul } from '../urunler.js';
import { depo } from '../depo.js';
import { koliSeri, koliSil, koliGeriKoy, excelIndir, mesajPaketi } from '../siparis.js';
import { seriParca, koliOzeti } from '../toptan.js';
import { renkFotoYolu } from '../renkFoto.js';
import { kaynakTut } from '../kaynak.js';
import { gecmisYap } from '../gecmis.js';
import { kolileriBirlestir } from '../kaliciKoli.js';
import { fisNoUret } from '../fisNo.js';
import { renkKaresiBoya } from './gezinme.js';
import { yapistirKutusuKur } from './yapistirKutusu.js';
import { seriEtiketiOlustur } from './seriEtiketi.js';
import { t, dilAl } from '../i18n.js';
import { urunAdi, renkAdi } from '../urunDil.js';

const GERI_AL_SURESI = 8000;

function gorselTabaniAl() {
  const ham = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || './';
  return ham.endsWith('/') ? ham : `${ham}/`;
}

function guvenliSaklamaAl(ad) {
  try {
    return globalThis[ad] ?? null;
  } catch {
    return null;
  }
}

function aktifAdresAl() {
  try {
    return globalThis.location?.href || '';
  } catch {
    return '';
  }
}

function aktifKaynakAl() {
  return kaynakTut(guvenliSaklamaAl('sessionStorage'), aktifAdresAl());
}

function dilBcp47(kod = dilAl()) {
  if (kod === 'en') return 'en-US';
  if (kod === 'ru') return 'ru-RU';
  if (kod === 'ar') return 'ar';
  return 'tr-TR';
}

function tarihBicimle(isoVeyaTarih, secenekler = { day: '2-digit', month: '2-digit', year: 'numeric' }) {
  const d = isoVeyaTarih instanceof Date ? isoVeyaTarih : new Date(isoVeyaTarih);
  if (Number.isNaN(d.getTime())) return typeof isoVeyaTarih === 'string' ? isoVeyaTarih : '';
  try {
    return new Intl.DateTimeFormat(dilBcp47(), secenekler).format(d);
  } catch {
    return d.toISOString().slice(0, 10);
  }
}

function seriKirp(deger) {
  const sayi = Number(deger);
  if (!Number.isFinite(sayi)) return 1;
  const tam = Math.trunc(sayi);
  if (tam < 1) return 1;
  if (tam > 99) return 99;
  return tam;
}

export function koliPaneliKur() {
  const tarihEl = document.getElementById('koli-tarih');
  const fisNoEl = document.getElementById('koli-fis-no');
  const baslikEl = document.getElementById('koli-baslik');
  const bosEl = document.getElementById('koli-bos');
  const listeEl = document.getElementById('koli-liste');
  const yapistirDetayEl = document.getElementById('koli-yapistir-detay');
  const yapistirKapEl = document.getElementById('koli-yapistir-kap');
  const toplamSatirEl = document.getElementById('koli-toplam-satir');
  const toplamDegerEl = document.getElementById('koli-toplam-deger');
  const bedenOzetEl = document.getElementById('koli-beden-ozet');
  const whatsappEl =
    document.getElementById('koli-whatsapp') ||
    document.getElementById('koli-wa') ||
    document.getElementById('siparis-wa');
  const uzunNotEl = document.getElementById('koli-uzun-not');
  const mesajDetayEl = document.getElementById('koli-mesaj-detay');
  const mesajMetinEl = document.getElementById('koli-mesaj-metin');
  const mesajKopyalaDugme = document.getElementById('koli-mesaj-kopyala');
  const kopyaYedekEl = document.getElementById('koli-kopya-yedek');
  const excelDugme = document.getElementById('koli-excel') || document.getElementById('siparis-excel');
  const yazdirDugme = document.getElementById('koli-yazdir');
  const bildirimEl = document.getElementById('koli-durum');
  const gecmisBolumEl = document.getElementById('koli-gecmis');
  const gecmisListeEl = document.getElementById('koli-gecmis-liste');
  const gecmisTemizleDugme = document.getElementById('koli-gecmis-temizle');
  const aliciFirmaEl = document.getElementById('alici-firma');
  const aliciSehirEl = document.getElementById('alici-sehir');
  const aliciTeslimatEl = document.getElementById('alici-teslimat');
  const aliciNotEl = document.getElementById('alici-not');

  const gecmis = gecmisYap(guvenliSaklamaAl('localStorage'));
  let sonPaket = null;
  let oncekiBos = null;

  function aliciOku() {
    return {
      firma: aliciFirmaEl?.value?.trim() || '',
      sehir: aliciSehirEl?.value?.trim() || '',
      teslimat: aliciTeslimatEl?.value?.trim() || '',
      not: aliciNotEl?.value?.trim() || '',
    };
  }

  function tarihGuncelle() {
    if (!tarihEl) return;
    const bugun = new Date();
    tarihEl.textContent = tarihBicimle(bugun, {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
    tarihEl.dateTime = bugun.toISOString().slice(0, 10);
  }

  function waBaglantilariniGuncelle(koli, fisNo = depo.al().fisNo) {
    const kaynak = aktifKaynakAl();
    const paket = mesajPaketi(koli, aliciOku(), { no: fisNo || '', kaynak });
    sonPaket = paket;
    const bos = paket.bicim === 'bos';

    if (whatsappEl) {
      whatsappEl.href = paket.adres;
      whatsappEl.textContent = bos ? t('koli.waBilgi') : t('siparis.whatsappGonder');
      whatsappEl.classList.toggle('dolu', !bos);
    }
    document.querySelectorAll('[data-whatsapp-baglanti]').forEach((a) => {
      a.href = paket.adres;
    });

    if (uzunNotEl) {
      uzunNotEl.hidden = bos || !paket.uzun;
    }
    if (mesajMetinEl) {
      mesajMetinEl.textContent = paket.metin;
    }
    if (mesajDetayEl) {
      mesajDetayEl.hidden = bos;
      if (bos) {
        mesajDetayEl.open = false;
      }
    }
    if (kopyaYedekEl) {
      if (bos) {
        kopyaYedekEl.hidden = true;
        kopyaYedekEl.value = '';
      } else if (!kopyaYedekEl.hidden) {
        kopyaYedekEl.value = paket.metin;
      }
    }

    return paket;
  }

  [aliciFirmaEl, aliciSehirEl, aliciTeslimatEl, aliciNotEl].forEach((el) => {
    const guncelle = () => {
      const { koli, fisNo } = depo.al();
      waBaglantilariniGuncelle(koli, fisNo);
    };
    el?.addEventListener('input', guncelle);
    el?.addEventListener('change', guncelle);
  });

  tarihGuncelle();

  let bildirimZamanlayici = null;
  let toastZamanlayici = null;
  let oncekiKoliSayi = null;
  let geriAlZamanlayici = null;
  let sonSilinen = null;

  // İki bildirim üst üste binmesin diye aynı yığında durur.
  const bildirimYigini = document.createElement('div');
  bildirimYigini.className = 'koli-bildirim-yigin';
  const geriAlEl = document.createElement('div');
  geriAlEl.id = 'koli-geri-al';
  geriAlEl.className = 'koli-bildirim-toast';
  geriAlEl.setAttribute('role', 'status');
  geriAlEl.setAttribute('aria-live', 'polite');
  geriAlEl.hidden = true;
  const toastEl = document.getElementById('koli-bildirim') || document.createElement('div');
  toastEl.id = 'koli-bildirim';
  toastEl.className = 'koli-bildirim-toast';
  toastEl.setAttribute('role', 'status');
  toastEl.setAttribute('aria-live', 'polite');
  toastEl.hidden = true;
  bildirimYigini.append(geriAlEl, toastEl);
  document.body.appendChild(bildirimYigini);

  function geriAlKapat() {
    clearTimeout(geriAlZamanlayici);
    sonSilinen = null;
    geriAlEl.hidden = true;
  }

  function geriAlSureBaslat() {
    clearTimeout(geriAlZamanlayici);
    if (sonSilinen) geriAlZamanlayici = setTimeout(geriAlKapat, GERI_AL_SURESI);
  }

  function geriAlCiz() {
    if (!sonSilinen) return;
    const { kalem } = sonSilinen;
    const urun = urunBul(kalem.id);
    const metin = document.createElement('span');
    metin.textContent = t('koli.silindi', {
      urun: urun ? `${urun.kod} ${urunAdi(urun)}` : kalem.id,
      renk: renkAdi(kalem.renk),
    });
    const dugme = document.createElement('button');
    dugme.type = 'button';
    dugme.className = 'koli-toast-git';
    dugme.textContent = t('koli.geriAl');
    dugme.addEventListener('click', silineniGeriAl);
    geriAlEl.replaceChildren(metin, dugme);
    geriAlEl.hidden = false;
  }

  function silineniGeriAl() {
    if (!sonSilinen) return;
    const { kalem, dizin, fisNo } = sonSilinen;
    geriAlKapat();
    const { koli } = depo.al();
    const yeniKoli = koliGeriKoy(koli, kalem, dizin);
    // Geri alınan seri "eklendi" diye duyurulmasın.
    oncekiKoliSayi = null;
    // Koli boşalınca numara da silinir; bu arada yeni fiş başlamadıysa eskisi geri gelir.
    depo.yaz(koli.length === 0 ? { koli: yeniKoli, fisNo } : { koli: yeniKoli });

    const fisteMi = document.body.dataset.gorunum === 'siparis';
    toastGoster(t('koli.geriAlindi'), !fisteMi);
    if (fisteMi) {
      [...(listeEl?.querySelectorAll('.koli-satir') || [])]
        .find((s) => s.dataset.koliAnahtar === `${kalem.id}::${kalem.renk}`)
        ?.querySelector('.koli-sil-dugme')
        ?.focus();
    } else {
      toastEl.querySelector('button')?.focus();
    }
  }

  // Fare ya da odak bildirimin üstündeyken süre işlemez.
  for (const olay of ['mouseenter', 'focusin']) {
    geriAlEl.addEventListener(olay, () => clearTimeout(geriAlZamanlayici));
  }
  for (const olay of ['mouseleave', 'focusout']) {
    geriAlEl.addEventListener(olay, geriAlSureBaslat);
  }

  function toastGoster(mesaj, fisButonu = true) {
    if (!mesaj) return;
    toastEl.hidden = false;
    while (toastEl.firstChild) toastEl.removeChild(toastEl.firstChild);

    const metinSpan = document.createElement('span');
    metinSpan.textContent = mesaj;
    toastEl.appendChild(metinSpan);

    if (fisButonu) {
      const gitBtn = document.createElement('button');
      gitBtn.type = 'button';
      gitBtn.className = 'koli-toast-git';
      gitBtn.textContent = t('koli.fisGit');
      gitBtn.addEventListener('click', () => {
        toastEl.hidden = true;
        window.dispatchEvent(new CustomEvent('ncd:git', { detail: { gorunum: 'siparis' } }));
        const siparisTetik = document.querySelector('[data-git="siparis"]');
        siparisTetik?.click();
      });
      toastEl.appendChild(gitBtn);
    }

    clearTimeout(toastZamanlayici);
    toastZamanlayici = setTimeout(() => {
      toastEl.hidden = true;
    }, fisButonu ? 3200 : 4500);
  }

  function bildirimGoster(metin) {
    if (bildirimEl) {
      bildirimEl.textContent = metin;
      bildirimEl.hidden = false;
      if (bildirimZamanlayici) clearTimeout(bildirimZamanlayici);
      bildirimZamanlayici = setTimeout(() => {
        bildirimEl.textContent = '';
        if (bildirimEl.classList.contains('koli-bildirim-toast')) {
          bildirimEl.hidden = true;
        }
        bildirimZamanlayici = null;
      }, 4000);
    }
  }

  function fiseOdakTasi() {
    if (baslikEl) {
      baslikEl.focus();
      return;
    }
    listeEl?.querySelector('button:not(:disabled)')?.focus();
  }

  async function mesajiKopyala() {
    const { koli, fisNo } = depo.al();
    const paket = sonPaket || waBaglantilariniGuncelle(koli, fisNo);
    const metin = paket.metin;
    if (!metin) return;

    if (typeof navigator !== 'undefined' && typeof navigator.clipboard?.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(metin);
        if (kopyaYedekEl) kopyaYedekEl.hidden = true;
        bildirimGoster(t('koli.mesajKopyalandi'));
        return;
      } catch {
        // Pano izni reddedilirse seçili textarea yöntemine düş.
      }
    }

    if (mesajDetayEl) mesajDetayEl.open = true;
    const alan = kopyaYedekEl || document.createElement('textarea');
    const geciciMi = !kopyaYedekEl;
    alan.value = metin;
    if (geciciMi) {
      alan.setAttribute('readonly', '');
      alan.className = 'kopya-yedek';
      document.body.appendChild(alan);
    } else {
      alan.hidden = false;
    }

    alan.focus();
    alan.select();
    try {
      alan.setSelectionRange(0, metin.length);
    } catch {
      // yoksay
    }

    let kopyalandi;
    try {
      kopyalandi = Boolean(document.execCommand?.('copy'));
    } catch {
      kopyalandi = false;
    }

    if (geciciMi) {
      alan.remove();
    } else if (kopyalandi) {
      alan.hidden = true;
      mesajKopyalaDugme?.focus();
    }

    bildirimGoster(kopyalandi ? t('koli.mesajKopyalandi') : t('koli.mesajSecildi'));
  }

  mesajKopyalaDugme?.addEventListener('click', () => {
    mesajiKopyala();
  });

  if (yapistirKapEl) {
    let yapistirDenetim = null;
    yapistirDenetim = yapistirKutusuKur({
      kap: yapistirKapEl,
      sahip: 'alici',
      onEkle: (eklenecekKalemler) => {
        if (!Array.isArray(eklenecekKalemler) || eklenecekKalemler.length === 0) return;
        const temizKalemler = eklenecekKalemler.map(({ id, renk, seri }) => ({ id, renk, seri }));
        const birlesik = kolileriBirlestir(depo.al().koli, temizKalemler);
        yapistirDenetim?.sifirla();
        if (yapistirDetayEl) yapistirDetayEl.open = false;
        depo.yaz({ koli: birlesik });
        bildirimGoster(t('yapistir.koliyeEklendi'));
        fiseOdakTasi();
      },
    });
  }

  function gecmisCiz() {
    if (!gecmisBolumEl || !gecmisListeEl) return;
    const kayitlar = gecmis.liste();
    while (gecmisListeEl.firstChild) {
      gecmisListeEl.removeChild(gecmisListeEl.firstChild);
    }

    if (kayitlar.length === 0) {
      gecmisBolumEl.hidden = true;
      return;
    }

    gecmisBolumEl.hidden = false;
    const frag = document.createDocumentFragment();

    for (const kayit of kayitlar) {
      const ozet = koliOzeti(kayit.koli);
      const li = document.createElement('li');
      li.className = 'koli-gecmis-satir';

      const bilgi = document.createElement('div');
      bilgi.className = 'koli-gecmis-bilgi';

      const ust = document.createElement('div');
      ust.className = 'koli-gecmis-satir-ust';

      const noEl = document.createElement('strong');
      noEl.className = 'koli-gecmis-no';
      noEl.textContent = kayit.no;

      const tarihSpan = document.createElement('time');
      tarihSpan.className = 'koli-gecmis-tarih';
      if (kayit.tarih) tarihSpan.dateTime = kayit.tarih;
      tarihSpan.textContent = tarihBicimle(kayit.tarih, {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });

      ust.appendChild(noEl);
      ust.appendChild(tarihSpan);

      const sayilar = document.createElement('span');
      sayilar.className = 'koli-gecmis-ozet';
      sayilar.textContent = t('gecmis.modelSeri', { model: ozet.urun, seri: ozet.seri });

      bilgi.appendChild(ust);
      bilgi.appendChild(sayilar);

      const eylemler = document.createElement('div');
      eylemler.className = 'koli-gecmis-eylemler';

      const tekrarBtn = document.createElement('button');
      tekrarBtn.type = 'button';
      tekrarBtn.className = 'cizgi-dugme koli-gecmis-tekrar';
      tekrarBtn.textContent = t('gecmis.tekrarHazirla');
      tekrarBtn.addEventListener('click', () => {
        const mevcut = depo.al().koli || [];
        if (mevcut.length === 0) {
          let yeniNo = fisNoUret(new Date(), Math.random, MARKA.fisOnEk);
          if (yeniNo === kayit.no) {
            yeniNo = fisNoUret(new Date(), Math.random, MARKA.fisOnEk);
          }
          depo.yaz({ koli: kayit.koli, fisNo: yeniNo });
        } else {
          depo.yaz({ koli: kolileriBirlestir(mevcut, kayit.koli) });
        }
        bildirimGoster(t('gecmis.yuklendi'));
        fiseOdakTasi();
      });

      const silBtn = document.createElement('button');
      silBtn.type = 'button';
      silBtn.className = 'koli-sil-dugme koli-gecmis-sil';
      silBtn.textContent = t('gecmis.sil');
      silBtn.setAttribute('aria-label', t('gecmis.silAria', { no: kayit.no }));
      silBtn.addEventListener('click', () => {
        gecmis.sil(kayit.no);
        gecmisCiz();
        const sonrakiDugme = gecmisListeEl.querySelector('button');
        if (sonrakiDugme) sonrakiDugme.focus();
        else fiseOdakTasi();
      });

      eylemler.appendChild(tekrarBtn);
      eylemler.appendChild(silBtn);

      li.appendChild(bilgi);
      li.appendChild(eylemler);
      frag.appendChild(li);
    }

    gecmisListeEl.appendChild(frag);
  }

  gecmisTemizleDugme?.addEventListener('click', () => {
    gecmis.temizle();
    gecmisCiz();
    bildirimGoster(t('gecmis.temizlendi'));
    fiseOdakTasi();
  });

  async function excelTetikle(dugme) {
    const { koli } = depo.al();
    if (!koli.length) return;
    const eskiYazi = dugme?.textContent || t('koli.excelIndir');
    if (dugme) {
      dugme.disabled = true;
      dugme.textContent = t('koli.excelHazirlaniyor');
    }
    try {
      const dosyaAdi = await excelIndir(koli, aliciOku());
      if (dosyaAdi) {
        bildirimGoster(t('koli.excelIndirildi', { ad: dosyaAdi }));
      }
    } catch (err) {
      console.error('Excel oluşturulamadı:', err);
      bildirimGoster(t('koli.excelHata'));
    } finally {
      if (dugme) {
        dugme.disabled = !depo.al().koli.length;
        dugme.textContent = eskiYazi;
      }
    }
  }

  excelDugme?.addEventListener('click', () => excelTetikle(excelDugme));
  const ekstraExcel = document.getElementById('siparis-excel');
  if (ekstraExcel && ekstraExcel !== excelDugme) {
    ekstraExcel.addEventListener('click', () => excelTetikle(ekstraExcel));
  }

  yazdirDugme?.addEventListener('click', () => {
    if (!depo.al().koli.length) return;
    window.print();
  });

  if (document.documentElement.dataset.waExcelDelegasyon !== '1') {
    document.documentElement.dataset.waExcelDelegasyon = '1';
    document.addEventListener('click', (olay) => {
      const hedef = olay.target?.closest?.(
        'a[data-whatsapp-baglanti], #koli-whatsapp, #koli-wa, #siparis-wa'
      );
      if (!hedef) return;
      const { koli, fisNo } = depo.al();
      const paket = waBaglantilariniGuncelle(koli, fisNo);
      if (paket.bicim !== 'bos' && fisNo) {
        gecmis.ekle({
          no: fisNo,
          koli,
          tarih: new Date().toISOString(),
        });
        gecmisCiz();
      }
    });
  }

  window.addEventListener('ncd:dil', () => {
    tarihGuncelle();
    const { koli, fisNo } = depo.al();
    ciz(koli, fisNo);
    gecmisCiz();
    geriAlCiz();
  });

  window.addEventListener('hashchange', () => {
    const { koli, fisNo } = depo.al();
    waBaglantilariniGuncelle(koli, fisNo);
  });

  function renkMedyaOlustur(urun, renkId, renk) {
    const kapsayici = document.createElement('span');
    kapsayici.className = 'koli-renk-medya';
    kapsayici.setAttribute('aria-hidden', 'true');

    const kareYap = () => {
      kapsayici.classList.add('koli-renk-medya--kare');
      const renkKare = document.createElement('span');
      renkKare.className = 'koli-renk-kare';
      renkKaresiBoya(renkKare, renk);
      return renkKare;
    };

    const fotoYol = urun ? renkFotoYolu(urun, renkId) : null;
    if (fotoYol) {
      const img = document.createElement('img');
      img.className = 'koli-renk-foto';
      img.src = `${gorselTabaniAl()}${fotoYol}`;
      img.alt = '';
      img.width = 36;
      img.height = 48;
      img.loading = 'lazy';
      img.decoding = 'async';
      img.addEventListener('error', () => {
        if (img.parentNode === kapsayici) {
          kapsayici.replaceChild(kareYap(), img);
        }
      });
      kapsayici.appendChild(img);
    } else {
      kapsayici.appendChild(kareYap());
    }

    return kapsayici;
  }

  function renkSatiriOlustur(kalem, urun) {
    const renk = renkBul(kalem.renk);
    const urunAd = urun ? `${urun.kod} ${urunAdi(urun)}` : kalem.id;
    const renkAd = renkAdi(kalem.renk);
    const seriAdet = seriKirp(kalem.seri);
    const birimParca = urun ? seriParca(urun) : 0;
    const satirParca = seriAdet * birimParca;

    const li = document.createElement('li');
    li.className = 'koli-satir';
    li.dataset.koliAnahtar = `${kalem.id}::${kalem.renk}`;

    const medyaEl = renkMedyaOlustur(urun, kalem.renk, renk);

    const renkEl = document.createElement('span');
    renkEl.className = 'koli-satir-renk';
    renkEl.textContent = renkAd;

    const sayac = document.createElement('div');
    sayac.className = 'koli-sayac';

    const eksi = document.createElement('button');
    eksi.type = 'button';
    eksi.textContent = '−';
    eksi.disabled = seriAdet <= 1;
    eksi.setAttribute('aria-label', t('koli.azaltAria', { urun: urunAd, renk: renkAd }));
    eksi.addEventListener('click', () => {
      const yeniKoli = koliSeri(depo.al().koli, kalem.id, kalem.renk, seriAdet - 1);
      depo.yaz({ koli: yeniKoli });
    });

    const adetSpan = document.createElement('span');
    adetSpan.textContent = String(seriAdet);

    const arti = document.createElement('button');
    arti.type = 'button';
    arti.textContent = '+';
    arti.disabled = seriAdet >= 99;
    arti.setAttribute('aria-label', t('koli.arttirAria', { urun: urunAd, renk: renkAd }));
    arti.addEventListener('click', () => {
      const yeniKoli = koliSeri(depo.al().koli, kalem.id, kalem.renk, seriAdet + 1);
      depo.yaz({ koli: yeniKoli });
    });

    sayac.appendChild(eksi);
    sayac.appendChild(adetSpan);
    sayac.appendChild(arti);

    const parcaEl = document.createElement('span');
    parcaEl.className = 'koli-satir-parca';
    parcaEl.textContent = birimParca > 0 ? t('koli.parcaKisa', { n: satirParca }) : '';

    const sil = document.createElement('button');
    sil.type = 'button';
    sil.className = 'koli-sil-dugme';
    sil.textContent = t('koli.sil');
    sil.setAttribute('aria-label', t('koli.silAria', { urun: urunAd, renk: renkAd }));
    sil.addEventListener('click', () => {
      const { koli, fisNo } = depo.al();
      const dizin = koli.findIndex((k) => k.id === kalem.id && k.renk === kalem.renk);
      if (dizin < 0) return;
      sonSilinen = { kalem: { ...koli[dizin] }, dizin, fisNo };
      depo.yaz({ koli: koliSil(koli, kalem.id, kalem.renk) });
      toastEl.hidden = true;
      geriAlCiz();
      geriAlSureBaslat();
    });

    li.appendChild(medyaEl);
    li.appendChild(renkEl);
    li.appendChild(sayac);
    li.appendChild(parcaEl);
    li.appendChild(sil);
    return li;
  }

  function grupOlustur(urunId, kalemler) {
    const urun = urunBul(urunId);
    const birimParca = urun ? seriParca(urun) : 0;
    const grupSeri = kalemler.reduce((toplam, k) => toplam + seriKirp(k.seri), 0);
    const grupParca = grupSeri * birimParca;

    const li = document.createElement('li');
    li.className = 'koli-grup';

    const ust = document.createElement('div');
    ust.className = 'koli-grup-ust';

    const kimlik = document.createElement('div');
    kimlik.className = 'koli-grup-kimlik';

    if (urun?.kod) {
      const kodEl = document.createElement('span');
      kodEl.className = 'koli-grup-kod';
      kodEl.textContent = urun.kod;
      kimlik.appendChild(kodEl);
    }

    const adEl = document.createElement('span');
    adEl.className = 'koli-grup-ad';
    adEl.textContent = urunAdi(urun) || urunId;
    kimlik.appendChild(adEl);

    const parcaEl = document.createElement('span');
    parcaEl.className = 'koli-grup-parca';
    parcaEl.textContent =
      birimParca > 0
        ? t('genel.seriParca', { seri: grupSeri, parca: grupParca })
        : t('katalog.seriAdet', { n: grupSeri });

    ust.appendChild(kimlik);
    ust.appendChild(parcaEl);

    const renkListe = document.createElement('ul');
    renkListe.className = 'koli-grup-renkler';
    for (const kalem of kalemler) {
      renkListe.appendChild(renkSatiriOlustur(kalem, urun));
    }

    li.appendChild(ust);
    if (urun) li.appendChild(seriEtiketiOlustur(urun, { kisa: true }));
    li.appendChild(renkListe);
    return li;
  }

  function ciz(koli, fisNo = depo.al().fisNo) {
    const ozet = koliOzeti(koli || []);
    const bos = ozet.kalem === 0;

    if (fisNoEl) {
      const temizNo = !bos && typeof fisNo === 'string' ? fisNo.trim() : '';
      fisNoEl.textContent = temizNo;
      fisNoEl.hidden = !temizNo;
    }

    if (yapistirDetayEl && oncekiBos !== bos) {
      yapistirDetayEl.open = bos;
      oncekiBos = bos;
    }

    const aktifEl = listeEl?.contains(document.activeElement) ? document.activeElement : null;
    const odakEtiketi = aktifEl ? aktifEl.getAttribute('aria-label') : null;
    const odakSatir = aktifEl?.closest('.koli-satir') || null;
    const odakAnahtar = odakSatir?.dataset.koliAnahtar || null;
    const odakSira = odakSatir
      ? [...listeEl.querySelectorAll('.koli-satir')].indexOf(odakSatir)
      : -1;

    if (bosEl) bosEl.hidden = !bos;
    if (listeEl) {
      listeEl.hidden = bos;
      while (listeEl.firstChild) {
        listeEl.removeChild(listeEl.firstChild);
      }
      if (!bos && Array.isArray(koli)) {
        const gruplar = new Map();
        for (const kalem of koli) {
          if (!kalem || typeof kalem !== 'object') continue;
          const urun = urunBul(kalem.id);
          if (!urun || !renkBul(kalem.renk) || !urun.renkler.includes(kalem.renk)) continue;
          if (!gruplar.has(kalem.id)) gruplar.set(kalem.id, []);
          gruplar.get(kalem.id).push(kalem);
        }

        const frag = document.createDocumentFragment();
        for (const [urunId, kalemler] of gruplar.entries()) {
          frag.appendChild(grupOlustur(urunId, kalemler));
        }
        listeEl.appendChild(frag);

        if (odakEtiketi) {
          const dugmeler = [...listeEl.querySelectorAll('button:not(:disabled)')];
          let hedef = dugmeler.find((d) => d.getAttribute('aria-label') === odakEtiketi);
          if (!hedef && odakAnahtar) {
            const satirlar = [...listeEl.querySelectorAll('.koli-satir')];
            const satir = satirlar.find((s) => s.dataset.koliAnahtar === odakAnahtar);
            // Satır silindiyse odak yerine gelen satırda, son satırsa bir öncekinde kalır.
            hedef = satir
              ? satir.querySelector('button:not(:disabled)')
              : satirlar[Math.min(odakSira, satirlar.length - 1)]?.querySelector('.koli-sil-dugme');
          }
          (hedef || dugmeler[0])?.focus();
        }
      } else if (odakEtiketi) {
        (bosEl?.querySelector('button, a') || whatsappEl)?.focus();
      }
    }

    if (toplamSatirEl) toplamSatirEl.hidden = bos;
    if (toplamDegerEl) {
      toplamDegerEl.textContent = t('genel.seriParca', { seri: ozet.seri, parca: ozet.parca });
    }

    if (bedenOzetEl) {
      while (bedenOzetEl.firstChild) {
        bedenOzetEl.removeChild(bedenOzetEl.firstChild);
      }
      const bedenVar = !bos && Array.isArray(ozet.bedenler) && ozet.bedenler.length > 0;
      bedenOzetEl.hidden = !bedenVar;
      if (bedenVar) {
        for (const [beden, adet] of ozet.bedenler) {
          const kalem = document.createElement('span');
          kalem.className = 'koli-beden-kalem';
          const b = document.createElement('strong');
          b.textContent = beden;
          const a = document.createElement('span');
          a.textContent = String(adet);
          kalem.appendChild(b);
          kalem.appendChild(a);
          bedenOzetEl.appendChild(kalem);
        }
      }
    }

    waBaglantilariniGuncelle(bos ? [] : koli, fisNo);

    const aliciFormEl = document.querySelector('.alici-bilgi-form');
    if (aliciFormEl) aliciFormEl.hidden = bos;

    if (excelDugme) {
      excelDugme.hidden = bos;
      excelDugme.disabled = bos;
    }
    if (ekstraExcel && ekstraExcel !== excelDugme) {
      ekstraExcel.hidden = bos;
      ekstraExcel.disabled = bos;
    }
    if (yazdirDugme) {
      yazdirDugme.hidden = bos;
      yazdirDugme.disabled = bos;
    }

    if (oncekiKoliSayi !== null && ozet.seri > oncekiKoliSayi) {
      const fark = ozet.seri - oncekiKoliSayi;
      if (document.body.dataset.gorunum !== 'siparis') {
        toastGoster(t('koli.seriEklendiToast', { n: fark }));
      }
    }
    oncekiKoliSayi = ozet.seri;
  }

  ciz(depo.al().koli, depo.al().fisNo);
  gecmisCiz();
  depo.dinle((yeni, eski) => {
    if (yeni.koli !== eski.koli || yeni.fisNo !== eski.fisNo) {
      ciz(yeni.koli, yeni.fisNo);
    }
  });
}
