// "Mesajdan ekle" bağımsız yapıştır ve önizleme bileşeni (alıcı fişi + satıcı aracı).

import '../stil/yapistir.css';
import { urunBul, renkBul } from '../urunler.js';
import { urunTukendiMi } from '../kodArama.js';
import { renkFotoYolu } from '../renkFoto.js';
import { t, dilAl } from '../i18n.js';
import { urunAdi, renkAdi } from '../urunDil.js';
import {
  AZAMI_METIN_UZUNLUGU,
  onizlemeKur,
  kalemSeriDegistir,
  kalemCikar,
  oneriUygula,
  eklenebilirKalemler,
} from '../yapistirDurum.js';

let ornekSayaci = 0;

function gorselTabaniAl() {
  const ham = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || './';
  return ham.endsWith('/') ? ham : `${ham}/`;
}

function renkKaresiStili(el, renk) {
  if (!el) return;
  const hex = renk?.hex || '#141312';
  if (renk?.hex2) {
    el.style.backgroundColor = hex;
    el.style.backgroundImage = `repeating-linear-gradient(-45deg, ${hex} 0 4px, ${renk.hex2} 4px 8px)`;
  } else {
    el.style.backgroundImage = '';
    el.style.backgroundColor = hex;
  }
}

function dilBcp47(kod) {
  if (kod === 'en') return 'en-US';
  if (kod === 'ru') return 'ru-RU';
  if (kod === 'ar') return 'ar';
  return 'tr-TR';
}

function sayiBicimle(sayi) {
  try {
    return new Intl.NumberFormat(dilBcp47(dilAl())).format(sayi);
  } catch {
    return String(sayi);
  }
}

function sorunAciklamasi(sorun) {
  const kod = sorun.kod || '—';
  switch (sorun.tur) {
    case 'kod-yok':
      return sorun.oneriKod
        ? t('yapistir.sorun.kodYokOneri', { kod, oneri: sorun.oneriKod })
        : t('yapistir.sorun.kodYok', { kod });
    case 'renk-yok':
      return t('yapistir.sorun.renkYok', { kod });
    case 'renk-eksik':
      return t('yapistir.sorun.renkEksik', { kod });
    case 'renk-belirsiz':
      return sorun.renkOnerileri.length > 0
        ? t('yapistir.sorun.renkBelirsizOneri', { kod })
        : t('yapistir.sorun.renkBelirsiz');
    case 'adet-belirsiz':
      return t('yapistir.sorun.adetBelirsiz', { kod });
    case 'olumsuz':
      return t('yapistir.sorun.olumsuz', { kod });
    case 'beden-var':
      return t('yapistir.sorun.bedenVar', { kod });
    default:
      return t('yapistir.sorun.renkBelirsiz');
  }
}

function medyaHucresiYap(urun, renkId, renk) {
  const medya = document.createElement('span');
  medya.className = 'yapistir-medya';
  medya.setAttribute('aria-hidden', 'true');

  const kareYap = () => {
    const kare = document.createElement('span');
    kare.className = 'yapistir-renk-kare';
    renkKaresiStili(kare, renk);
    return kare;
  };

  const fotoYol = urun ? renkFotoYolu(urun, renkId) : null;
  if (fotoYol) {
    const img = document.createElement('img');
    img.className = 'yapistir-foto';
    img.src = `${gorselTabaniAl()}${fotoYol}`;
    img.alt = '';
    img.width = 36;
    img.height = 48;
    img.loading = 'lazy';
    img.decoding = 'async';
    img.addEventListener('error', () => {
      if (img.parentNode === medya) {
        medya.replaceChild(kareYap(), img);
      }
    });
    medya.appendChild(img);
  } else {
    medya.appendChild(kareYap());
  }

  return medya;
}

export function yapistirKutusuKur({ kap, onEkle, sahip = 'alici' } = {}) {
  if (!kap || typeof kap.appendChild !== 'function') {
    throw new Error('yapistirKutusuKur için geçerli bir kap HTMLElement gerekir.');
  }

  while (kap.firstChild) {
    kap.removeChild(kap.firstChild);
  }

  const saticiMi = sahip === 'satici';
  const ornekNo = ++ornekSayaci;
  const girdiId = `yapistir-girdi-${ornekNo}`;

  let durum = {
    metin: '',
    kirpildi: false,
    sinir: AZAMI_METIN_UZUNLUGU,
    cozuldu: false,
    bos: false,
    kalemler: [],
    sorunlar: [],
  };
  let sonCozulenHam = false;

  const kok = document.createElement('div');
  kok.className = 'yapistir-kutu';

  const alan = document.createElement('div');
  alan.className = 'yapistir-alan';

  const etiket = document.createElement('label');
  etiket.className = 'yapistir-etiket';
  etiket.htmlFor = girdiId;

  const girdi = document.createElement('textarea');
  girdi.id = girdiId;
  girdi.className = 'yapistir-girdi';
  girdi.rows = 4;

  alan.appendChild(etiket);
  alan.appendChild(girdi);

  const ustEylemler = document.createElement('div');
  ustEylemler.className = 'yapistir-ust-eylemler';

  const cozDugme = document.createElement('button');
  cozDugme.type = 'button';
  cozDugme.className = 'yapistir-dugme yapistir-coz-dugme';

  ustEylemler.appendChild(cozDugme);

  const uyariBant = document.createElement('p');
  uyariBant.className = 'yapistir-uyari-bant';
  uyariBant.setAttribute('role', 'note');
  uyariBant.hidden = true;

  const canliDurum = document.createElement('p');
  canliDurum.className = 'yapistir-canli-durum';
  canliDurum.setAttribute('role', 'status');
  canliDurum.setAttribute('aria-live', 'polite');

  const bosMesaj = document.createElement('p');
  bosMesaj.className = 'yapistir-bos-mesaj';
  bosMesaj.hidden = true;

  const onizlemeListe = document.createElement('ul');
  onizlemeListe.className = 'yapistir-onizleme-liste';
  onizlemeListe.hidden = true;

  const sorunBlok = document.createElement('div');
  sorunBlok.className = 'yapistir-sorun-blok';
  sorunBlok.hidden = true;

  const sorunBaslik = document.createElement('h4');
  sorunBaslik.className = 'yapistir-sorun-baslik';

  const sorunListe = document.createElement('ul');
  sorunListe.className = 'yapistir-sorun-liste';

  sorunBlok.appendChild(sorunBaslik);
  sorunBlok.appendChild(sorunListe);

  const ekleDugme = document.createElement('button');
  ekleDugme.type = 'button';
  ekleDugme.className = 'yapistir-dugme yapistir-dugme-ana yapistir-ekle-dugme';
  ekleDugme.disabled = true;

  kok.appendChild(alan);
  kok.appendChild(ustEylemler);
  kok.appendChild(uyariBant);
  kok.appendChild(canliDurum);
  kok.appendChild(bosMesaj);
  kok.appendChild(onizlemeListe);
  kok.appendChild(sorunBlok);
  kok.appendChild(ekleDugme);
  kap.appendChild(kok);

  function sabitMetinleriGuncelle() {
    etiket.textContent = saticiMi ? t('yapistir.etiketSatici') : t('yapistir.etiketAlici');
    girdi.placeholder = saticiMi ? t('yapistir.ipucuSatici') : t('yapistir.ipucuAlici');
    cozDugme.textContent = t('yapistir.coz');
    ekleDugme.textContent = saticiMi ? t('yapistir.ekleSatici') : t('yapistir.ekleAlici');
  }

  function kalemSatiriYap(kalem) {
    const urun = urunBul(kalem.id);
    const renk = renkBul(kalem.renk);
    const kodMetin = urun?.kod || kalem.id;
    const adMetin = urunAdi(urun) || kalem.id;
    const renkAd = renkAdi(kalem.renk);
    const urunEtiket = `${kodMetin} ${adMetin}`;

    const li = document.createElement('li');
    li.className = 'yapistir-satir';
    li.dataset.anahtar = `${kalem.id}::${kalem.renk}`;

    const medya = medyaHucresiYap(urun, kalem.renk, renk);

    const bilgi = document.createElement('div');
    bilgi.className = 'yapistir-bilgi';

    const kimlik = document.createElement('div');
    kimlik.className = 'yapistir-kimlik';

    const kodEl = document.createElement('span');
    kodEl.className = 'yapistir-kod';
    kodEl.textContent = kodMetin;

    const adEl = document.createElement('span');
    adEl.className = 'yapistir-ad';
    adEl.textContent = adMetin;

    kimlik.appendChild(kodEl);
    kimlik.appendChild(adEl);

    const renkEl = document.createElement('span');
    renkEl.className = 'yapistir-renk-ad';
    renkEl.textContent = renkAd;

    bilgi.appendChild(kimlik);
    bilgi.appendChild(renkEl);

    if (kalem.uyari === 'adet-yok') {
      const uyariEl = document.createElement('span');
      uyariEl.className = 'yapistir-adet-uyari';
      uyariEl.textContent = t('yapistir.uyariAdetYok');
      bilgi.appendChild(uyariEl);
    }

    if (urunTukendiMi(urun)) {
      const tukendiEl = document.createElement('span');
      tukendiEl.className = 'yapistir-tukendi-uyari';
      tukendiEl.textContent = t('katalog.tukendi');
      bilgi.appendChild(tukendiEl);
    }

    const sayac = document.createElement('div');
    sayac.className = 'yapistir-sayac';

    const eksi = document.createElement('button');
    eksi.type = 'button';
    eksi.className = 'yapistir-sayac-dugme';
    eksi.textContent = '−';
    eksi.disabled = kalem.seri <= 1;
    eksi.setAttribute('aria-label', t('koli.azaltAria', { urun: urunEtiket, renk: renkAd }));
    eksi.addEventListener('click', () => {
      durum = kalemSeriDegistir(durum, kalem.id, kalem.renk, kalem.seri - 1);
      ciz(`${kalem.id}::${kalem.renk}`, 'eksi');
    });

    const sayiGirdi = document.createElement('input');
    sayiGirdi.type = 'number';
    sayiGirdi.className = 'yapistir-sayac-girdi';
    sayiGirdi.min = '1';
    sayiGirdi.max = '99';
    sayiGirdi.inputMode = 'numeric';
    sayiGirdi.value = String(kalem.seri);
    sayiGirdi.setAttribute(
      'aria-label',
      t('yapistir.seriGirdiAria', { urun: urunEtiket, renk: renkAd })
    );
    sayiGirdi.addEventListener('change', () => {
      durum = kalemSeriDegistir(durum, kalem.id, kalem.renk, sayiGirdi.value);
      ciz(`${kalem.id}::${kalem.renk}`, 'girdi');
    });

    const arti = document.createElement('button');
    arti.type = 'button';
    arti.className = 'yapistir-sayac-dugme';
    arti.textContent = '+';
    arti.disabled = kalem.seri >= 99;
    arti.setAttribute('aria-label', t('koli.arttirAria', { urun: urunEtiket, renk: renkAd }));
    arti.addEventListener('click', () => {
      durum = kalemSeriDegistir(durum, kalem.id, kalem.renk, kalem.seri + 1);
      ciz(`${kalem.id}::${kalem.renk}`, 'arti');
    });

    sayac.appendChild(eksi);
    sayac.appendChild(sayiGirdi);
    sayac.appendChild(arti);

    const cikar = document.createElement('button');
    cikar.type = 'button';
    cikar.className = 'yapistir-cikar-dugme';
    cikar.textContent = t('koli.sil');
    cikar.setAttribute('aria-label', t('koli.silAria', { urun: urunEtiket, renk: renkAd }));
    cikar.addEventListener('click', () => {
      durum = kalemCikar(durum, kalem.id, kalem.renk);
      ciz(null, 'liste');
    });

    li.appendChild(medya);
    li.appendChild(bilgi);
    li.appendChild(sayac);
    li.appendChild(cikar);
    return li;
  }

  function sorunSatiriYap(sorun, indeks) {
    const li = document.createElement('li');
    li.className = 'yapistir-sorun-satir';
    li.dataset.sorunTur = sorun.tur;

    const satirKod = document.createElement('code');
    satirKod.className = 'yapistir-sorun-metin';
    satirKod.textContent = sorun.satir;

    const aciklama = document.createElement('p');
    aciklama.className = 'yapistir-sorun-aciklama';
    aciklama.textContent = sorunAciklamasi(sorun);

    li.appendChild(satirKod);
    li.appendChild(aciklama);

    if (sorun.renkOnerileri.length > 0) {
      const hedefUrun = urunBul(sorun.hedefUrunId);
      const hedefKod = hedefUrun?.kod || sorun.oneriKod || sorun.kod;

      const dugmeGrup = document.createElement('div');
      dugmeGrup.className = 'yapistir-oneriler';
      dugmeGrup.setAttribute('role', 'group');

      for (const renkId of sorun.renkOnerileri) {
        const renk = renkBul(renkId);
        const renkAd = renkAdi(renkId);

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'yapistir-oneri-dugme';
        btn.setAttribute('aria-label', t('yapistir.oneriEkleAria', { kod: hedefKod, renk: renkAd }));

        const kare = document.createElement('span');
        kare.className = 'yapistir-oneri-kare';
        kare.setAttribute('aria-hidden', 'true');
        renkKaresiStili(kare, renk);

        const yazi = document.createElement('span');
        yazi.textContent = `${renkAd} +1`;

        btn.appendChild(kare);
        btn.appendChild(yazi);

        btn.addEventListener('click', () => {
          const anahtar = hedefUrun ? `${hedefUrun.id}::${renkId}` : null;
          durum = oneriUygula(durum, indeks, renkId);
          canliDurum.textContent = t('yapistir.oneriEklendi', { kod: hedefKod, renk: renkAd });
          ciz(anahtar, 'girdi');
        });

        dugmeGrup.appendChild(btn);
      }

      li.appendChild(dugmeGrup);
    }

    return li;
  }

  function ciz(odakAnahtar = null, odakHedef = null) {
    uyariBant.hidden = !durum.kirpildi;
    if (durum.kirpildi) {
      uyariBant.textContent = t('yapistir.uzunMetinUyari', {
        sinir: sayiBicimle(durum.sinir),
      });
    } else {
      uyariBant.textContent = '';
    }

    const hicbirSeyYok = sonCozulenHam && durum.kalemler.length === 0 && durum.sorunlar.length === 0;
    bosMesaj.hidden = !hicbirSeyYok;
    bosMesaj.textContent = hicbirSeyYok ? t('yapistir.sonucYok') : '';

    while (onizlemeListe.firstChild) {
      onizlemeListe.removeChild(onizlemeListe.firstChild);
    }
    onizlemeListe.hidden = durum.kalemler.length === 0;
    if (durum.kalemler.length > 0) {
      const frag = document.createDocumentFragment();
      for (const kalem of durum.kalemler) {
        frag.appendChild(kalemSatiriYap(kalem));
      }
      onizlemeListe.appendChild(frag);
    }

    while (sorunListe.firstChild) {
      sorunListe.removeChild(sorunListe.firstChild);
    }
    sorunBlok.hidden = durum.sorunlar.length === 0;
    if (durum.sorunlar.length > 0) {
      sorunBaslik.textContent = t('yapistir.sorunBaslik', { n: durum.sorunlar.length });
      const frag = document.createDocumentFragment();
      durum.sorunlar.forEach((sorun, idx) => {
        frag.appendChild(sorunSatiriYap(sorun, idx));
      });
      sorunListe.appendChild(frag);
    }

    ekleDugme.disabled = saticiMi
      ? durum.kalemler.length === 0 && durum.sorunlar.length === 0
      : durum.kalemler.length === 0;

    if (odakAnahtar) {
      const satir = [...onizlemeListe.querySelectorAll('.yapistir-satir')].find(
        (s) => s.dataset.anahtar === odakAnahtar
      );
      if (satir) {
        if (odakHedef === 'girdi') {
          satir.querySelector('.yapistir-sayac-girdi')?.focus();
        } else if (odakHedef === 'eksi') {
          const Dugmeler = satir.querySelectorAll('.yapistir-sayac-dugme');
          (Dugmeler[0] && !Dugmeler[0].disabled ? Dugmeler[0] : satir.querySelector('.yapistir-sayac-girdi'))?.focus();
        } else if (odakHedef === 'arti') {
          const Dugmeler = satir.querySelectorAll('.yapistir-sayac-dugme');
          (Dugmeler[1] && !Dugmeler[1].disabled ? Dugmeler[1] : satir.querySelector('.yapistir-sayac-girdi'))?.focus();
        }
      }
    } else if (odakHedef === 'liste') {
      const ilkKontrol =
        onizlemeListe.querySelector('button:not(:disabled), input') ||
        (!ekleDugme.disabled ? ekleDugme : girdi);
      ilkKontrol?.focus();
    }
  }

  cozDugme.addEventListener('click', () => {
    sonCozulenHam = true;
    durum = onizlemeKur(girdi.value);
    ciz();
    if (durum.kalemler.length === 0 && durum.sorunlar.length === 0) {
      canliDurum.textContent = t('yapistir.sonucYok');
    } else {
      canliDurum.textContent = t('yapistir.ozetDurum', {
        kalem: durum.kalemler.length,
        sorun: durum.sorunlar.length,
      });
    }
  });

  ekleDugme.addEventListener('click', () => {
    const bosMu = saticiMi
      ? durum.kalemler.length === 0 && durum.sorunlar.length === 0
      : durum.kalemler.length === 0;
    if (bosMu) return;
    if (typeof onEkle === 'function') {
      onEkle(eklenebilirKalemler(durum), {
        sorunSayisi: durum.sorunlar.length,
        sorunlar: durum.sorunlar.map((s) => ({
          ...s,
          oneriler: Array.isArray(s.oneriler) ? [...s.oneriler] : [],
          renkOnerileri: Array.isArray(s.renkOnerileri) ? [...s.renkOnerileri] : [],
        })),
        metin: durum.metin,
      });
    }
  });

  function sifirla() {
    girdi.value = '';
    sonCozulenHam = false;
    canliDurum.textContent = '';
    durum = {
      metin: '',
      kirpildi: false,
      sinir: AZAMI_METIN_UZUNLUGU,
      cozuldu: false,
      bos: false,
      kalemler: [],
      sorunlar: [],
    };
    ciz();
  }

  const dilDinleyici = () => {
    if (typeof document !== 'undefined' && !kap.isConnected) return;
    sabitMetinleriGuncelle();
    if (sonCozulenHam || durum.kalemler.length > 0 || durum.sorunlar.length > 0) {
      ciz();
    }
  };

  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('ncd:dil', dilDinleyici);
  }

  sabitMetinleriGuncelle();
  ciz();

  return {
    sifirla,
    metinAl: () => girdi.value,
    durumAl: () => durum,
    yokEt: () => {
      if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
        window.removeEventListener('ncd:dil', dilDinleyici);
      }
    },
  };
}
