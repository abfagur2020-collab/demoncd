import '@fontsource-variable/sofia-sans-extra-condensed/wght.css';
import '@fontsource-variable/sofia-sans/wght.css';
import './stil/temel.css';
import './stil/bolumler.css';
import './stil/satici.css';

import { MARKA } from '../marka.config.js';
import { KATALOG, KATEGORILER, RENKLER, urunBul, renkBul } from './urunler.js';
import { seriParca, seriYazi, koliOzeti } from './toptan.js';
import { fisNoUret } from './fisNo.js';
import { fisLinkiYap, koliEkle } from './siparis.js';
import { renkFotoYolu } from './renkFoto.js';
import { turkceNorm } from './yapistir.js';
import {
  PAKET_SURUM,
  BEDENLER,
  urunPaketiDogrula,
  gonderiMetniYap,
} from './urunPaketi.js';
import {
  cevapMetniYap,
  kalanSorunlariBul,
  saticiWhatsappAdresi,
} from './saticiMetin.js';
import { yapistirKutusuKur } from './arayuz/yapistirKutusu.js';

const GECERLI_SEKMELER = ['fis', 'gonderi', 'urun'];
const AZAMI_DOSYA_BAYT = 25 * 1024 * 1024; // 25 MB
const AZAMI_CIKTI_BAYT = Math.floor(1.5 * 1024 * 1024); // 1.5 MB
const OG_ZEMIN_RENGI = '#EFF0EE';

const HAZIR_SERILER = [
  { etiket: 'S-M-L (2-2-2)', seri: { S: 2, M: 2, L: 2 } },
  { etiket: 'S-XL (2-2-2-2)', seri: { S: 2, M: 2, L: 2, XL: 2 } },
  { etiket: 'S-XL (1-2-2-1)', seri: { S: 1, M: 2, L: 2, XL: 1 } },
  { etiket: 'M-2XL (1-2-2-1)', seri: { M: 1, L: 2, XL: 2, '2XL': 1 } },
  { etiket: '2XL-4XL (2-2-2)', seri: { '2XL': 2, '3XL': 2, '4XL': 2 } },
  { etiket: 'Sıfırla', seri: {} },
];

function temizleEl(el) {
  while (el && el.firstChild) {
    el.removeChild(el.firstChild);
  }
}

function bugunTarih() {
  const simdi = new Date();
  const yil = simdi.getFullYear();
  const ay = String(simdi.getMonth() + 1).padStart(2, '0');
  const gun = String(simdi.getDate()).padStart(2, '0');
  return `${yil}-${ay}-${gun}`;
}

async function panoyaKopyala(metin, yedekEl = null) {
  const deger = String(metin ?? '');
  if (!deger) return false;

  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(deger);
      return true;
    } catch {
      // Yedek yönteme düş
    }
  }

  try {
    if (yedekEl && typeof yedekEl.select === 'function') {
      yedekEl.focus();
      yedekEl.select();
      return document.execCommand('copy');
    }
    const gecici = document.createElement('textarea');
    gecici.value = deger;
    gecici.setAttribute('readonly', '');
    gecici.style.position = 'fixed';
    gecici.style.opacity = '0';
    document.body.appendChild(gecici);
    gecici.select();
    const sonuc = document.execCommand('copy');
    gecici.remove();
    return sonuc;
  } catch {
    return false;
  }
}

function renkNumunesiYap(renkId) {
  const kutu = document.createElement('span');
  kutu.className = 'satici-renk-numune';
  kutu.setAttribute('aria-hidden', 'true');

  const bilgi = renkBul(renkId);
  if (bilgi && bilgi.hex2) {
    const sol = document.createElement('span');
    sol.className = 'satici-renk-yari';
    sol.style.backgroundColor = bilgi.hex;

    const sag = document.createElement('span');
    sag.className = 'satici-renk-yari';
    sag.style.backgroundColor = bilgi.hex2;

    kutu.appendChild(sol);
    kutu.appendChild(sag);
  } else {
    kutu.style.backgroundColor = bilgi?.hex || 'transparent';
  }

  return kutu;
}

function fotografYokKutusuYap(renkId) {
  const kutu = document.createElement('div');
  kutu.className = 'satici-foto-yok';
  kutu.appendChild(renkNumunesiYap(renkId));
  const yazi = document.createElement('span');
  yazi.textContent = 'Fotoğraf yok';
  kutu.appendChild(yazi);
  return kutu;
}

/* -------------------------------------------------------------------------- */
/* Sekme Gezinmesi (role="tablist", ok tuşları ve #fis / #gonderi / #urun)    */
/* -------------------------------------------------------------------------- */

function sekmeleriKur() {
  const sekmeCubugu = document.querySelector('.satici-sekmeler[role="tablist"]');
  const dugmeler = GECERLI_SEKMELER.map((id) =>
    document.getElementById(`sekme-${id}`)
  ).filter(Boolean);
  const paneller = new Map(
    GECERLI_SEKMELER.map((id) => [id, document.getElementById(`panel-${id}`)])
  );

  function hashSekmeOku() {
    const ham = String(window.location.hash || '')
      .replace(/^#/, '')
      .trim()
      .toLowerCase();
    return GECERLI_SEKMELER.includes(ham) ? ham : null;
  }

  function sekmeSec(hedefId, { odakla = false, hashYaz = true } = {}) {
    const secilen = GECERLI_SEKMELER.includes(hedefId) ? hedefId : 'fis';

    for (const dugme of dugmeler) {
      const id = dugme.dataset.sekme;
      const aktif = id === secilen;
      dugme.setAttribute('aria-selected', String(aktif));
      dugme.tabIndex = aktif ? 0 : -1;
      if (aktif && odakla) {
        dugme.focus();
      }
    }

    for (const [id, panel] of paneller.entries()) {
      if (panel) {
        panel.hidden = id !== secilen;
      }
    }

    if (hashYaz && window.location.hash !== `#${secilen}`) {
      try {
        window.history.replaceState(null, '', `#${secilen}`);
      } catch {
        // yoksay
      }
    }
  }

  for (const dugme of dugmeler) {
    dugme.addEventListener('click', () => {
      sekmeSec(dugme.dataset.sekme, { odakla: false, hashYaz: true });
    });
  }

  if (sekmeCubugu) {
    sekmeCubugu.addEventListener('keydown', (olay) => {
      const mevcutIndeks = dugmeler.findIndex(
        (d) => d.getAttribute('aria-selected') === 'true'
      );
      if (mevcutIndeks < 0) return;

      const rtlMi = document.documentElement.dir === 'rtl';
      const ileriTus = rtlMi ? 'ArrowLeft' : 'ArrowRight';
      const geriTus = rtlMi ? 'ArrowRight' : 'ArrowLeft';

      let yeniIndeks = -1;
      if (olay.key === ileriTus || olay.key === 'ArrowDown') {
        yeniIndeks = (mevcutIndeks + 1) % dugmeler.length;
      } else if (olay.key === geriTus || olay.key === 'ArrowUp') {
        yeniIndeks = (mevcutIndeks - 1 + dugmeler.length) % dugmeler.length;
      } else if (olay.key === 'Home') {
        yeniIndeks = 0;
      } else if (olay.key === 'End') {
        yeniIndeks = dugmeler.length - 1;
      }

      if (yeniIndeks >= 0) {
        olay.preventDefault();
        const hedefDugme = dugmeler[yeniIndeks];
        sekmeSec(hedefDugme.dataset.sekme, { odakla: true, hashYaz: true });
      }
    });
  }

  window.addEventListener('hashchange', () => {
    const hedef = hashSekmeOku();
    if (hedef) {
      sekmeSec(hedef, { odakla: false, hashYaz: false });
    }
  });

  const ilkSekme = hashSekmeOku() || 'fis';
  sekmeSec(ilkSekme, { odakla: false, hashYaz: Boolean(hashSekmeOku()) });
}

/* -------------------------------------------------------------------------- */
/* Sekme 1: Mesajı Fişe Çevir                                                 */
/* -------------------------------------------------------------------------- */

function sekmeFisKur() {
  const yapistirKapEl = document.getElementById('satici-yapistir-kap');
  const sonucBolumEl = document.getElementById('fis-sonuc-bolum');
  const fisNoEl = document.getElementById('fis-ozet-no');
  const fisListeEl = document.getElementById('fis-ozet-liste');
  const fisToplamEl = document.getElementById('fis-ozet-toplam');
  const cevapMetinEl = document.getElementById('fis-cevap-metin');
  const kopyalaDugmeEl = document.getElementById('fis-kopyala-dugme');
  const whatsappBaglantiEl = document.getElementById('fis-whatsapp-baglanti');
  const yeniDugmeEl = document.getElementById('fis-yeni-dugme');
  const durumEl = document.getElementById('fis-durum-mesaj');

  let yapistirDenetim = null;

  function fisOzetiniCiz(uyariliKoli, no) {
    temizleEl(fisListeEl);

    if (fisNoEl) {
      fisNoEl.textContent = no ? `Fiş no: ${no}` : '';
      fisNoEl.hidden = !no;
    }

    const frag = document.createDocumentFragment();
    for (const kalem of uyariliKoli) {
      const urun = urunBul(kalem.id);
      const renk = renkBul(kalem.renk);
      const renkAd = renk ? renk.ad : kalem.renk;
      const seriIci = urun ? seriParca(urun) : 0;
      const parca = kalem.seri * seriIci;

      const li = document.createElement('li');
      li.className = 'satici-fis-satir';

      const fotoYolu = urun ? renkFotoYolu(urun, kalem.renk) : null;
      if (fotoYolu) {
        const img = document.createElement('img');
        img.className = 'satici-fis-foto';
        img.src = `./${fotoYolu}`;
        img.alt = `${urun.kod} ${renkAd}`;
        img.loading = 'lazy';
        img.decoding = 'async';
        img.addEventListener('error', () => {
          img.replaceWith(fotografYokKutusuYap(kalem.renk));
        });
        li.appendChild(img);
      } else {
        li.appendChild(fotografYokKutusuYap(kalem.renk));
      }

      const bilgi = document.createElement('div');
      bilgi.className = 'satici-fis-bilgi';

      const baslikSatir = document.createElement('div');
      baslikSatir.className = 'satici-fis-baslik';

      const kodEl = document.createElement('strong');
      kodEl.className = 'satici-kod-etiket';
      kodEl.textContent = urun ? urun.kod : kalem.id;

      const renkEl = document.createElement('span');
      renkEl.className = 'satici-fis-renk';
      renkEl.textContent = urun ? `${urun.ad} · ${renkAd}` : renkAd;

      baslikSatir.appendChild(kodEl);
      baslikSatir.appendChild(renkEl);
      bilgi.appendChild(baslikSatir);

      const detayEl = document.createElement('span');
      detayEl.className = 'satici-fis-detay';
      const dagilim = urun ? seriYazi(urun) : '';
      const parcaMetni = parca > 0 ? `${kalem.seri} seri · ${parca} parça` : `${kalem.seri} seri`;
      detayEl.textContent = dagilim ? `${parcaMetni} (${dagilim})` : parcaMetni;
      bilgi.appendChild(detayEl);

      if (kalem.uyari === 'adet-yok') {
        const uyariEl = document.createElement('span');
        uyariEl.className = 'satici-fis-uyari';
        uyariEl.textContent = 'Adet yazılmamış, 1 seri sayıldı';
        bilgi.appendChild(uyariEl);
      }

      li.appendChild(bilgi);
      frag.appendChild(li);
    }

    if (fisListeEl) {
      fisListeEl.appendChild(frag);
      fisListeEl.hidden = uyariliKoli.length === 0;
    }

    if (fisToplamEl) {
      if (uyariliKoli.length > 0) {
        const ozet = koliOzeti(uyariliKoli);
        fisToplamEl.textContent = `Toplam: ${ozet.urun} model · ${ozet.seri} seri · ${ozet.parca} parça`;
        fisToplamEl.hidden = false;
      } else {
        fisToplamEl.textContent = '';
        fisToplamEl.hidden = true;
      }
    }
  }

  function whatsappBaglantisiniGuncelle(metin) {
    if (whatsappBaglantiEl) {
      whatsappBaglantiEl.href = saticiWhatsappAdresi(metin);
    }
  }

  function ekleSonrasiIsle(kalemler, ekBilgi = {}) {
    let koli = [];
    const uyariHaritasi = new Map();

    if (Array.isArray(kalemler)) {
      for (const k of kalemler) {
        if (!k || typeof k !== 'object') continue;
        koli = koliEkle(koli, { id: k.id, renk: k.renk, seri: k.seri });
        if (k.uyari === 'adet-yok') {
          uyariHaritasi.set(`${k.id}::${k.renk}`, 'adet-yok');
        }
      }
    }

    const uyariliKoli = koli.map((k) => ({
      ...k,
      uyari: uyariHaritasi.get(`${k.id}::${k.renk}`) || '',
    }));

    const sorunSayisi = Number(ekBilgi?.sorunSayisi ?? 0);
    const hamMetin = typeof ekBilgi?.metin === 'string' ? ekBilgi.metin : '';
    const sorunlar = kalanSorunlariBul({
      kalemler,
      sorunSayisi,
      metin: hamMetin,
      sorunlar: ekBilgi?.sorunlar,
    });

    if (uyariliKoli.length === 0 && sorunlar.length === 0) {
      if (durumEl) durumEl.textContent = 'Mesajda eklenecek model satırı bulunamadı.';
      return;
    }

    const no =
      uyariliKoli.length > 0
        ? fisNoUret(new Date(), Math.random, MARKA.fisOnEk)
        : '';
    const link =
      uyariliKoli.length > 0
        ? fisLinkiYap(koli, { no, taban: MARKA.siteAdresi })
        : '';

    const cevapMetni = cevapMetniYap({
      koli: uyariliKoli,
      no,
      link,
      sorunlar,
    });

    fisOzetiniCiz(uyariliKoli, no);

    if (cevapMetinEl) {
      cevapMetinEl.value = cevapMetni;
    }
    whatsappBaglantisiniGuncelle(cevapMetni);

    if (durumEl) durumEl.textContent = '';
    if (sonucBolumEl) {
      sonucBolumEl.hidden = false;
      sonucBolumEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  if (yapistirKapEl) {
    yapistirDenetim = yapistirKutusuKur({
      kap: yapistirKapEl,
      onEkle(kalemler, ekBilgi) {
        ekleSonrasiIsle(kalemler, ekBilgi);
      },
      sahip: 'satici',
    });
  }

  cevapMetinEl?.addEventListener('input', () => {
    whatsappBaglantisiniGuncelle(cevapMetinEl.value);
  });

  kopyalaDugmeEl?.addEventListener('click', async () => {
    const basarili = await panoyaKopyala(cevapMetinEl?.value || '', cevapMetinEl);
    if (durumEl) {
      durumEl.textContent = basarili
        ? 'Cevap metni panoya kopyalandı.'
        : 'Kopyalama yapılamadı; metni seçip kopyalayabilirsiniz.';
    }
  });

  whatsappBaglantiEl?.addEventListener('click', () => {
    if (durumEl) {
      durumEl.textContent = "WhatsApp'a aktarıldı. Kişiyi seçip mesajı iletebilirsiniz.";
    }
  });

  yeniDugmeEl?.addEventListener('click', () => {
    if (sonucBolumEl) sonucBolumEl.hidden = true;
    temizleEl(fisListeEl);
    if (fisNoEl) fisNoEl.textContent = '';
    if (fisToplamEl) fisToplamEl.textContent = '';
    if (cevapMetinEl) cevapMetinEl.value = '';
    if (durumEl) durumEl.textContent = '';

    if (yapistirDenetim && typeof yapistirDenetim.temizle === 'function') {
      yapistirDenetim.temizle();
    } else if (yapistirDenetim && typeof yapistirDenetim.sifirla === 'function') {
      yapistirDenetim.sifirla();
    } else if (yapistirKapEl) {
      yapistirKapEl.querySelectorAll('textarea, input').forEach((girdi) => {
        girdi.value = '';
        girdi.dispatchEvent(new Event('input', { bubbles: true }));
        girdi.dispatchEvent(new Event('change', { bubbles: true }));
      });
    }

    const ilkAlan = yapistirKapEl?.querySelector('textarea, input');
    ilkAlan?.focus();
  });
}

/* -------------------------------------------------------------------------- */
/* Sekme 2: Gönderi Metni (Telegram ve Instagram Reels)                       */
/* -------------------------------------------------------------------------- */

function sekmeGonderiKur() {
  const aramaEl = document.getElementById('gonderi-arama');
  const listeEl = document.getElementById('gonderi-urun-listesi');
  const bosUyariEl = document.getElementById('gonderi-bos-uyari');
  const detayKutuEl = document.getElementById('gonderi-detay-kutu');
  const onizlemeEl = document.getElementById('gonderi-urun-onizleme');
  const tgMetinEl = document.getElementById('gonderi-tg-metin');
  const igMetinEl = document.getElementById('gonderi-ig-metin');
  const tgKopyalaEl = document.getElementById('gonderi-tg-kopyala');
  const igKopyalaEl = document.getElementById('gonderi-ig-kopyala');
  const durumEl = document.getElementById('gonderi-durum-mesaj');

  let seciliUrun = KATALOG[0] || null;

  function siteTabani() {
    const ham = String(MARKA.siteAdresi || '').trim();
    if (!ham) return './';
    return ham.endsWith('/') ? ham : `${ham}/`;
  }

  function seciliUrunuCiz() {
    if (!seciliUrun || !detayKutuEl || !onizlemeEl) {
      if (detayKutuEl) detayKutuEl.hidden = true;
      return;
    }

    detayKutuEl.hidden = false;
    temizleEl(onizlemeEl);

    const img = document.createElement('img');
    img.className = 'satici-secili-foto';
    const fotoAd = encodeURIComponent(String(seciliUrun.foto || seciliUrun.kod));
    img.src = `./urun/${fotoAd}-k.webp`;
    img.alt = `${seciliUrun.kod} — ${seciliUrun.ad}`;
    img.decoding = 'async';
    img.addEventListener(
      'error',
      () => {
        img.src = `./urun/${fotoAd}.webp`;
      },
      { once: true }
    );

    const bilgi = document.createElement('div');
    bilgi.className = 'satici-secili-bilgi';

    const baslik = document.createElement('strong');
    baslik.className = 'satici-kod-etiket';
    baslik.textContent = `${seciliUrun.kod} — ${seciliUrun.ad}`;

    const renkAdlari = Array.isArray(seciliUrun.renkler)
      ? seciliUrun.renkler.map((r) => renkBul(r)?.ad || r).join(', ')
      : '';
    const renkSatir = document.createElement('span');
    renkSatir.className = 'satici-fis-detay';
    renkSatir.textContent = `Renkler: ${renkAdlari}`;

    const seriSatir = document.createElement('span');
    seriSatir.className = 'satici-fis-detay';
    seriSatir.textContent = `Seri: ${seriYazi(seciliUrun)} (${seriParca(seciliUrun)} parça)`;

    const urunLink = document.createElement('a');
    urunLink.className = 'satici-link-metin';
    const tamAdres = `${siteTabani()}u/${encodeURIComponent(seciliUrun.kod)}/`;
    urunLink.href = tamAdres;
    urunLink.target = '_blank';
    urunLink.rel = 'noopener noreferrer';
    urunLink.textContent = tamAdres;

    bilgi.appendChild(baslik);
    bilgi.appendChild(renkSatir);
    bilgi.appendChild(seriSatir);
    bilgi.appendChild(urunLink);

    onizlemeEl.appendChild(img);
    onizlemeEl.appendChild(bilgi);

    if (tgMetinEl) {
      tgMetinEl.value = gonderiMetniYap(seciliUrun, MARKA, 'telegram');
    }
    if (igMetinEl) {
      igMetinEl.value = gonderiMetniYap(seciliUrun, MARKA, 'instagram');
    }
  }

  function urunListesiniCiz() {
    if (!listeEl) return;
    temizleEl(listeEl);

    const aranan = turkceNorm(aramaEl?.value?.trim() || '');
    const eslesenler = KATALOG.filter((u) => {
      if (!aranan) return true;
      return (
        turkceNorm(u.kod).includes(aranan) || turkceNorm(u.ad).includes(aranan)
      );
    });

    if (bosUyariEl) bosUyariEl.hidden = eslesenler.length > 0;
    listeEl.hidden = eslesenler.length === 0;

    if (aranan) {
      const tamEslesme = eslesenler.find((u) => turkceNorm(u.kod) === aranan);
      if (tamEslesme && seciliUrun?.id !== tamEslesme.id) {
        seciliUrun = tamEslesme;
        seciliUrunuCiz();
      } else if (
        eslesenler.length === 1 &&
        seciliUrun?.id !== eslesenler[0].id
      ) {
        seciliUrun = eslesenler[0];
        seciliUrunuCiz();
      }
    }

    const frag = document.createDocumentFragment();
    for (const urun of eslesenler) {
      const dugme = document.createElement('button');
      dugme.type = 'button';
      dugme.className = 'satici-urun-dugme';
      const aktif = seciliUrun?.id === urun.id;
      dugme.setAttribute('aria-pressed', String(aktif));

      const sol = document.createElement('span');
      sol.className = 'satici-urun-dugme-sol';

      const kod = document.createElement('strong');
      kod.className = 'satici-kod-etiket';
      kod.textContent = urun.kod;

      const ad = document.createElement('span');
      ad.className = 'satici-urun-dugme-ad';
      ad.textContent = urun.ad;

      sol.appendChild(kod);
      sol.appendChild(ad);

      const sag = document.createElement('span');
      sag.className = 'satici-fis-detay';
      sag.textContent = `${seriParca(urun)}p`;

      dugme.appendChild(sol);
      dugme.appendChild(sag);

      dugme.addEventListener('click', () => {
        seciliUrun = urun;
        if (durumEl) durumEl.textContent = '';
        urunListesiniCiz();
        seciliUrunuCiz();
      });

      frag.appendChild(dugme);
    }

    listeEl.appendChild(frag);
  }

  aramaEl?.addEventListener('input', () => {
    urunListesiniCiz();
  });

  tgKopyalaEl?.addEventListener('click', async () => {
    const basarili = await panoyaKopyala(tgMetinEl?.value || '', tgMetinEl);
    if (durumEl) {
      durumEl.textContent = basarili
        ? 'Telegram gönderi metni kopyalandı.'
        : 'Kopyalama yapılamadı; kutudan seçip kopyalayabilirsiniz.';
    }
  });

  igKopyalaEl?.addEventListener('click', async () => {
    const basarili = await panoyaKopyala(igMetinEl?.value || '', igMetinEl);
    if (durumEl) {
      durumEl.textContent = basarili
        ? 'Instagram Reels metni kopyalandı.'
        : 'Kopyalama yapılamadı; kutudan seçip kopyalayabilirsiniz.';
    }
  });

  urunListesiniCiz();
  seciliUrunuCiz();
}

/* -------------------------------------------------------------------------- */
/* Görsel Küçültme (createImageBitmap from-image + canvas WebP / OG JPEG)     */
/* -------------------------------------------------------------------------- */

function dosyaBoyutuKontrol(dosya) {
  if (!dosya) return;
  if (dosya.size > AZAMI_DOSYA_BAYT) {
    throw new Error(
      'Fotoğraf boyutu 25 MB sınırını aşıyor. Lütfen 25 MB altında bir görsel seçin.'
    );
  }
}

async function bitmapAc(dosya) {
  if (typeof createImageBitmap !== 'function') {
    throw new Error(
      'Tarayıcınız görsel işlemeyi (createImageBitmap) desteklemiyor. Güncel bir tarayıcı kullanın.'
    );
  }
  try {
    return await createImageBitmap(dosya, { imageOrientation: 'from-image' });
  } catch (hata) {
    if (hata instanceof TypeError) {
      try {
        return await createImageBitmap(dosya);
      } catch (yedekHata) {
        throw new Error('Görsel okunamadı. Lütfen geçerli bir fotoğraf dosyası seçin.', {
          cause: yedekHata,
        });
      }
    }
    throw new Error('Görsel okunamadı. Lütfen geçerli bir fotoğraf dosyası seçin.', {
      cause: hata,
    });
  }
}

function dataUrlBaytSayisi(dataUrl) {
  const virgul = dataUrl.indexOf(',');
  if (virgul < 0) return 0;
  const b64 = dataUrl.slice(virgul + 1);
  const dolgu = b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0;
  return Math.floor((b64.length * 3) / 4) - dolgu;
}

function tuvalKodla(tuval, mime, kaliteler = [0.82, 0.68, 0.54]) {
  let sonDataUrl = '';
  for (const kalite of kaliteler) {
    sonDataUrl = tuval.toDataURL(mime, kalite);
    if (mime === 'image/webp' && !sonDataUrl.startsWith('data:image/webp;base64,')) {
      throw new Error(
        'Tarayıcınız WebP görsel üretmeyi desteklemiyor (eski Safari sürümü olabilir). Lütfen güncel Chrome, Edge, Firefox veya Safari 16+ kullanın.'
      );
    }
    if (mime === 'image/jpeg' && !sonDataUrl.startsWith('data:image/jpeg;base64,')) {
      throw new Error('Tarayıcınız JPEG görsel üretmeyi desteklemiyor.');
    }
    if (dataUrlBaytSayisi(sonDataUrl) <= AZAMI_CIKTI_BAYT) {
      return sonDataUrl;
    }
  }
  if (dataUrlBaytSayisi(sonDataUrl) > AZAMI_CIKTI_BAYT) {
    throw new Error(
      'Küçültülen görsel 1.5 MB sınırını aşıyor. Lütfen daha sade bir fotoğraf seçin.'
    );
  }
  return sonDataUrl;
}

function orantiliWebpUret(bitmap, azamiGenislik) {
  const kaynakEn = bitmap.width;
  const kaynakBoy = bitmap.height;
  const hedefEn = Math.max(1, Math.min(azamiGenislik, kaynakEn));
  const hedefBoy = Math.max(1, Math.round((kaynakBoy * hedefEn) / kaynakEn));

  const tuval = document.createElement('canvas');
  tuval.width = hedefEn;
  tuval.height = hedefBoy;
  const ctx = tuval.getContext('2d');
  if (!ctx) throw new Error('Tarayıcı 2D çizim bağlamını başlatamadı.');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, hedefEn, hedefBoy);

  return {
    dataUrl: tuvalKodla(tuval, 'image/webp'),
    en: hedefEn,
    boy: hedefBoy,
  };
}

function ogJpegUret(bitmap) {
  const ogEn = 1200;
  const ogBoy = 630;
  const tuval = document.createElement('canvas');
  tuval.width = ogEn;
  tuval.height = ogBoy;
  const ctx = tuval.getContext('2d');
  if (!ctx) throw new Error('Tarayıcı 2D çizim bağlamını başlatamadı.');

  ctx.fillStyle = OG_ZEMIN_RENGI;
  ctx.fillRect(0, 0, ogEn, ogBoy);

  const olcek = Math.min(ogEn / bitmap.width, ogBoy / bitmap.height);
  const cizEn = Math.max(1, Math.round(bitmap.width * olcek));
  const cizBoy = Math.max(1, Math.round(bitmap.height * olcek));
  const x = Math.round((ogEn - cizEn) / 2);
  const y = Math.round((ogBoy - cizBoy) / 2);

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, x, y, cizEn, cizBoy);

  return tuvalKodla(tuval, 'image/jpeg', [0.85, 0.72, 0.58]);
}

function ortaKirpmaRenkWebpUret(bitmap) {
  const hedefEn = 300;
  const hedefBoy = 400;
  const hedefOran = hedefEn / hedefBoy;
  const kaynakEn = bitmap.width;
  const kaynakBoy = bitmap.height;
  const kaynakOran = kaynakEn / kaynakBoy;

  let sx = 0;
  let sy = 0;
  let sEn = kaynakEn;
  let sBoy = kaynakBoy;

  if (kaynakOran > hedefOran) {
    sEn = Math.max(1, Math.round(kaynakBoy * hedefOran));
    sx = Math.round((kaynakEn - sEn) / 2);
  } else if (kaynakOran < hedefOran) {
    sBoy = Math.max(1, Math.round(kaynakEn / hedefOran));
    sy = Math.round((kaynakBoy - sBoy) / 2);
  }

  const tuval = document.createElement('canvas');
  tuval.width = hedefEn;
  tuval.height = hedefBoy;
  const ctx = tuval.getContext('2d');
  if (!ctx) throw new Error('Tarayıcı 2D çizim bağlamını başlatamadı.');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, sx, sy, sEn, sBoy, 0, 0, hedefEn, hedefBoy);

  return tuvalKodla(tuval, 'image/webp');
}

async function anaFotografiKucult(dosya) {
  dosyaBoyutuKontrol(dosya);
  const bitmap = await bitmapAc(dosya);
  try {
    if (!bitmap.width || !bitmap.height) {
      throw new Error('Geçersiz görsel boyutu.');
    }
    const ana = orantiliWebpUret(bitmap, 800);
    const kucuk = orantiliWebpUret(bitmap, 400);
    const og = ogJpegUret(bitmap);
    return {
      ana: ana.dataUrl,
      kucuk: kucuk.dataUrl,
      og,
      en: ana.en,
      boy: ana.boy,
    };
  } finally {
    if (typeof bitmap.close === 'function') {
      bitmap.close();
    }
  }
}

async function renkFotografiniKucult(dosya) {
  dosyaBoyutuKontrol(dosya);
  const bitmap = await bitmapAc(dosya);
  try {
    if (!bitmap.width || !bitmap.height) {
      throw new Error('Geçersiz görsel boyutu.');
    }
    return ortaKirpmaRenkWebpUret(bitmap);
  } finally {
    if (typeof bitmap.close === 'function') {
      bitmap.close();
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Sekme 3: Yeni Ürün / Tükendi ve Paket İndirme                              */
/* -------------------------------------------------------------------------- */

function sekmeUrunKur() {
  const formEl = document.getElementById('yeni-urun-form');
  const kodEl = document.getElementById('urun-kod');
  const adEl = document.getElementById('urun-ad');
  const kategoriEl = document.getElementById('urun-kategori');
  const renklerKapEl = document.getElementById('urun-renkler-kap');
  const seriHazirEl = document.getElementById('urun-seri-hazir');
  const seriKapEl = document.getElementById('urun-seri-kap');
  const seriOzetEl = document.getElementById('urun-seri-ozet');
  const aciklamaEl = document.getElementById('urun-aciklama');
  const kanalEl = document.getElementById('urun-kanal');
  const eklenmeEl = document.getElementById('urun-eklenme');
  const anaFotoEl = document.getElementById('urun-ana-foto');
  const anaFotoBilgiEl = document.getElementById('urun-ana-foto-bilgi');
  const renkFotoBolumEl = document.getElementById('urun-renk-fotolari-bolum');
  const renkFotoKapEl = document.getElementById('urun-renk-fotolari-kap');
  const onizlemeKartEl = document.getElementById('urun-onizleme-kart');
  const hataOzetiEl = document.getElementById('urun-hata-ozeti');
  const hataListesiEl = document.getElementById('urun-hata-listesi');
  const paketeEkleDugmeEl = document.getElementById('urun-pakete-ekle');
  const formDurumEl = document.getElementById('urun-form-durum');

  const paketBosYaziEl = document.getElementById('paket-bos-yazi');
  const paketListeEl = document.getElementById('paket-urunler-liste');

  const tukendiAramaEl = document.getElementById('tukendi-arama');
  const tukendiListeEl = document.getElementById('tukendi-liste');

  const paketOzetEl = document.getElementById('paket-ozet-metin');
  const paketIndirHataEl = document.getElementById('paket-indir-hata');
  const paketIndirDugmeEl = document.getElementById('paket-indir-dugme');
  const paketIndirDurumEl = document.getElementById('paket-indir-durum');

  const hataElemanlari = {
    kod: { hata: document.getElementById('hata-kod'), girdi: kodEl },
    ad: { hata: document.getElementById('hata-ad'), girdi: adEl },
    kategori: { hata: document.getElementById('hata-kategori'), girdi: kategoriEl },
    renkler: { hata: document.getElementById('hata-renkler'), girdi: null },
    seri: { hata: document.getElementById('hata-seri'), girdi: null },
    kanal: { hata: document.getElementById('hata-kanal'), girdi: kanalEl },
    eklenme: { hata: document.getElementById('hata-eklenme'), girdi: eklenmeEl },
    anaFoto: { hata: document.getElementById('hata-ana-foto'), girdi: anaFotoEl },
    renkFoto: { hata: document.getElementById('hata-renk-foto'), girdi: null },
  };

  const pakettekiUrunler = [];
  const seciliRenkler = [];
  const renkOnayKutulari = new Map();
  const renkDosyaSatirlari = new Map();
  const renkGorselleri = new Map();
  const seriSayilari = new Map(BEDENLER.map((b) => [b, 0]));
  const bedenSatirElemanlari = new Map();

  let anaGorseller = null;
  let anaFotoIslemSayac = 0;
  let aktifGorselIslemSayisi = 0;

  const baslangicTukendi = new Map(
    KATALOG.map((u) => [u.kod, u.durum === 'tukendi'])
  );
  const guncelTukendi = new Map(
    KATALOG.map((u) => [u.kod, u.durum === 'tukendi'])
  );

  function gorselIslemBasla() {
    aktifGorselIslemSayisi += 1;
    if (paketeEkleDugmeEl) {
      paketeEkleDugmeEl.disabled = true;
      paketeEkleDugmeEl.textContent = 'Fotoğraf işleniyor...';
    }
  }

  function gorselIslemBitir() {
    aktifGorselIslemSayisi = Math.max(0, aktifGorselIslemSayisi - 1);
    if (aktifGorselIslemSayisi === 0 && paketeEkleDugmeEl) {
      paketeEkleDugmeEl.disabled = false;
      paketeEkleDugmeEl.textContent = 'Pakete ekle';
    }
  }

  function alanHatasiYaz(alanAdi, mesaj) {
    const kayit = hataElemanlari[alanAdi];
    if (!kayit || !kayit.hata) return;
    if (mesaj) {
      kayit.hata.textContent = mesaj;
      kayit.hata.hidden = false;
      kayit.girdi?.setAttribute('aria-invalid', 'true');
    } else {
      kayit.hata.textContent = '';
      kayit.hata.hidden = true;
      kayit.girdi?.removeAttribute('aria-invalid');
    }
  }

  function tumFormHatalariniTemizle() {
    for (const anahtar of Object.keys(hataElemanlari)) {
      alanHatasiYaz(anahtar, '');
    }
    if (hataOzetiEl) hataOzetiEl.hidden = true;
    temizleEl(hataListesiEl);
  }

  function aktifSeriNesnesi() {
    const sonuc = {};
    for (const beden of BEDENLER) {
      const adet = seriSayilari.get(beden) || 0;
      if (adet > 0) {
        sonuc[beden] = adet;
      }
    }
    return sonuc;
  }

  function seriUygula(yeniSeri) {
    for (const beden of BEDENLER) {
      const ham = yeniSeri && Object.hasOwn(yeniSeri, beden) ? Number(yeniSeri[beden]) : 0;
      const temiz = Number.isInteger(ham) && ham >= 0 && ham <= 9 ? ham : 0;
      seriSayilari.set(beden, temiz);
    }
    seriGorunumuGuncelle();
    onizlemeGuncelle();
  }

  function seriGorunumuGuncelle() {
    for (const [beden, el] of bedenSatirElemanlari.entries()) {
      const adet = seriSayilari.get(beden) || 0;
      el.degerEl.textContent = String(adet);
      el.satirEl.classList.toggle('aktif', adet > 0);
      el.eksiDugme.disabled = adet <= 0;
      el.artiDugme.disabled = adet >= 9;
    }

    if (seriOzetEl) {
      const sahteUrun = { seri: aktifSeriNesnesi() };
      const parca = seriParca(sahteUrun);
      const yazi = seriYazi(sahteUrun);
      seriOzetEl.textContent =
        parca > 0 ? `Seçili seri: ${yazi} (toplam ${parca} parça)` : 'Henüz beden seçilmedi.';
    }
  }

  function degisenDurumlar() {
    const durum = {};
    for (const u of KATALOG) {
      const ilk = baslangicTukendi.get(u.kod) === true;
      const simdi = guncelTukendi.get(u.kod) === true;
      if (ilk !== simdi) {
        durum[u.kod] = simdi ? 'tukendi' : '';
      }
    }
    return durum;
  }

  function paketBosMu() {
    return (
      pakettekiUrunler.length === 0 &&
      Object.keys(degisenDurumlar()).length === 0
    );
  }

  function paketOzetiniGuncelle() {
    const urunSayisi = pakettekiUrunler.length;
    const durumSayisi = Object.keys(degisenDurumlar()).length;
    const bos = urunSayisi === 0 && durumSayisi === 0;

    if (paketOzetEl) {
      if (bos) {
        paketOzetEl.textContent = 'Paket henüz boş.';
      } else {
        const parcalar = [];
        if (urunSayisi > 0) parcalar.push(`${urunSayisi} yeni ürün`);
        if (durumSayisi > 0) parcalar.push(`${durumSayisi} durum değişikliği`);
        paketOzetEl.textContent = `Pakette ${parcalar.join(' ve ')} hazır.`;
      }
    }

    if (paketIndirDugmeEl) {
      paketIndirDugmeEl.disabled = bos;
    }
    if (paketIndirHataEl) {
      paketIndirHataEl.hidden = true;
      paketIndirHataEl.textContent = '';
    }
  }

  function onizlemeGuncelle() {
    if (!onizlemeKartEl) return;
    temizleEl(onizlemeKartEl);

    const gorselKutu = document.createElement('div');
    gorselKutu.className = 'satici-onizleme-gorsel-kutu';

    if (anaGorseller?.kucuk) {
      const img = document.createElement('img');
      img.className = 'satici-onizleme-gorsel';
      img.src = anaGorseller.kucuk;
      img.alt = 'Yeni ürün önizlemesi';
      gorselKutu.appendChild(img);
    } else {
      const yerTutucu = document.createElement('span');
      yerTutucu.className = 'satici-yardim';
      yerTutucu.textContent = 'Ana fotoğraf seçildiğinde burada görünür';
      gorselKutu.appendChild(yerTutucu);
    }

    const govde = document.createElement('div');
    govde.className = 'satici-onizleme-govde';

    const ust = document.createElement('div');
    ust.className = 'satici-onizleme-ust';

    const kodYazi = document.createElement('strong');
    kodYazi.className = 'satici-kod-etiket';
    kodYazi.textContent = kodEl?.value?.trim() || 'KOD';

    const katId = kategoriEl?.value || '';
    const katAd = KATEGORILER.find((k) => k.id === katId)?.ad || katId;
    const katYazi = document.createElement('span');
    katYazi.className = 'satici-onizleme-kategori';
    katYazi.textContent = katAd;

    ust.appendChild(kodYazi);
    ust.appendChild(katYazi);

    const adYazi = document.createElement('span');
    adYazi.className = 'satici-fis-renk';
    adYazi.textContent = adEl?.value?.trim() || 'Ürün adı';

    govde.appendChild(ust);
    govde.appendChild(adYazi);

    const aciklama = aciklamaEl?.value?.trim() || '';
    if (aciklama) {
      const aciklamaP = document.createElement('p');
      aciklamaP.className = 'satici-fis-detay';
      aciklamaP.textContent = aciklama;
      govde.appendChild(aciklamaP);
    }

    const renkSatir = document.createElement('span');
    renkSatir.className = 'satici-fis-detay';
    renkSatir.textContent =
      seciliRenkler.length > 0
        ? `Renkler (${seciliRenkler.length}): ${seciliRenkler
            .map((r) => renkBul(r)?.ad || r)
            .join(', ')}`
        : 'Renk seçilmedi';
    govde.appendChild(renkSatir);

    const seri = aktifSeriNesnesi();
    const seriSerit = document.createElement('div');
    seriSerit.className = 'satici-onizleme-seri';

    for (const beden of BEDENLER) {
      const adet = seri[beden] || 0;
      for (let i = 0; i < adet; i += 1) {
        const kutu = document.createElement('span');
        kutu.className = 'satici-seri-kutu';
        kutu.textContent = beden;
        seriSerit.appendChild(kutu);
      }
    }
    if (seriSerit.childNodes.length > 0) {
      govde.appendChild(seriSerit);
    }

    onizlemeKartEl.appendChild(gorselKutu);
    onizlemeKartEl.appendChild(govde);
  }

  function renkFotolariAlaniniEsitle() {
    if (!renkFotoBolumEl || !renkFotoKapEl) return;

    // Seçimi kaldırılan renklerin dosya satırlarını ve görsellerini temizle
    const seciliSet = new Set(seciliRenkler);
    for (const [renkId, kayit] of renkDosyaSatirlari.entries()) {
      if (!seciliSet.has(renkId)) {
        kayit.satirEl.remove();
        renkDosyaSatirlari.delete(renkId);
        renkGorselleri.delete(renkId);
      }
    }

    // Yeni seçilen renkler için dosya yükleme satırı oluştur
    for (const renkId of seciliRenkler) {
      if (renkDosyaSatirlari.has(renkId)) {
        renkFotoKapEl.appendChild(renkDosyaSatirlari.get(renkId).satirEl);
        continue;
      }

      const renkBilgi = renkBul(renkId);
      const renkAdi = renkBilgi ? renkBilgi.ad : renkId;

      const satirEl = document.createElement('div');
      satirEl.className = 'satici-renk-dosya-satir';

      const ustEl = document.createElement('div');
      ustEl.className = 'satici-renk-dosya-ust';

      const baslikEl = document.createElement('label');
      baslikEl.className = 'satici-renk-dosya-baslik';
      const girdiId = `renk-foto-${renkId}`;
      baslikEl.htmlFor = girdiId;
      baslikEl.appendChild(renkNumunesiYap(renkId));

      const adSpan = document.createElement('span');
      adSpan.textContent = `${renkAdi} fotoğrafı (isteğe bağlı)`;
      baslikEl.appendChild(adSpan);

      const onizlemeImg = document.createElement('img');
      onizlemeImg.className = 'satici-kucuk-onizleme';
      onizlemeImg.alt = `${renkAdi} kırpma önizlemesi`;
      onizlemeImg.hidden = true;

      ustEl.appendChild(baslikEl);
      ustEl.appendChild(onizlemeImg);

      const dosyaGirdi = document.createElement('input');
      dosyaGirdi.type = 'file';
      dosyaGirdi.id = girdiId;
      dosyaGirdi.className = 'satici-dosya';
      dosyaGirdi.accept = 'image/*';

      const durumSpan = document.createElement('span');
      durumSpan.className = 'satici-yardim';

      let islemNo = 0;
      dosyaGirdi.addEventListener('change', async () => {
        const dosya = dosyaGirdi.files?.[0];
        islemNo += 1;
        const buIslem = islemNo;
        alanHatasiYaz('renkFoto', '');

        if (!dosya) {
          renkGorselleri.delete(renkId);
          onizlemeImg.hidden = true;
          onizlemeImg.removeAttribute('src');
          durumSpan.textContent = '';
          return;
        }

        gorselIslemBasla();
        try {
          const kirpilmisUrl = await renkFotografiniKucult(dosya);
          if (buIslem !== islemNo || !seciliRenkler.includes(renkId)) return;
          renkGorselleri.set(renkId, kirpilmisUrl);
          onizlemeImg.src = kirpilmisUrl;
          onizlemeImg.hidden = false;
          durumSpan.textContent = '300×400 WebP orta kırpma hazır.';
        } catch (err) {
          if (buIslem !== islemNo) return;
          renkGorselleri.delete(renkId);
          dosyaGirdi.value = '';
          onizlemeImg.hidden = true;
          durumSpan.textContent = '';
          alanHatasiYaz('renkFoto', `${renkAdi}: ${err.message}`);
        } finally {
          gorselIslemBitir();
        }
      });

      satirEl.appendChild(ustEl);
      satirEl.appendChild(dosyaGirdi);
      satirEl.appendChild(durumSpan);

      renkDosyaSatirlari.set(renkId, { satirEl, dosyaGirdi });
      renkFotoKapEl.appendChild(satirEl);
    }

    renkFotoBolumEl.hidden = seciliRenkler.length === 0;
  }

  function paketListesiniCiz() {
    if (!paketListeEl || !paketBosYaziEl) return;
    temizleEl(paketListeEl);

    if (pakettekiUrunler.length === 0) {
      paketBosYaziEl.hidden = false;
      paketListeEl.hidden = true;
      return;
    }

    paketBosYaziEl.hidden = true;
    paketListeEl.hidden = false;

    const frag = document.createDocumentFragment();
    pakettekiUrunler.forEach((urun, indeks) => {
      const li = document.createElement('li');
      li.className = 'satici-paket-oge';

      const img = document.createElement('img');
      img.className = 'satici-fis-foto';
      img.src = urun.gorseller.kucuk;
      img.alt = `${urun.kod} — ${urun.ad}`;

      const bilgi = document.createElement('div');
      bilgi.className = 'satici-fis-bilgi';

      const baslik = document.createElement('strong');
      baslik.className = 'satici-kod-etiket';
      baslik.textContent = `${urun.kod} — ${urun.ad}`;

      const alt = document.createElement('span');
      alt.className = 'satici-fis-detay';
      alt.textContent = `${urun.renkler.length} renk · ${seriYazi(urun)} (${seriParca(urun)} parça)`;

      bilgi.appendChild(baslik);
      bilgi.appendChild(alt);

      const cikarDugme = document.createElement('button');
      cikarDugme.type = 'button';
      cikarDugme.className = 'satici-dugme satici-dugme--cizgi satici-paket-cikar';
      cikarDugme.textContent = 'Çıkar';
      cikarDugme.setAttribute('aria-label', `${urun.kod} ürününü paketten çıkar`);
      cikarDugme.addEventListener('click', () => {
        pakettekiUrunler.splice(indeks, 1);
        paketListesiniCiz();
        paketOzetiniGuncelle();
      });

      li.appendChild(img);
      li.appendChild(bilgi);
      li.appendChild(cikarDugme);
      frag.appendChild(li);
    });

    paketListeEl.appendChild(frag);
  }

  function tukendiListesiniCiz() {
    if (!tukendiListeEl) return;
    temizleEl(tukendiListeEl);

    const aranan = turkceNorm(tukendiAramaEl?.value?.trim() || '');
    const liste = KATALOG.filter((u) => {
      if (!aranan) return true;
      return (
        turkceNorm(u.kod).includes(aranan) || turkceNorm(u.ad).includes(aranan)
      );
    });

    if (liste.length === 0) {
      const bosP = document.createElement('p');
      bosP.className = 'satici-yardim';
      bosP.textContent = 'Aramaya uygun ürün bulunamadı.';
      tukendiListeEl.appendChild(bosP);
      return;
    }

    const frag = document.createDocumentFragment();
    for (const urun of liste) {
      const satir = document.createElement('label');
      satir.className = 'satici-tukendi-satir';

      const sol = document.createElement('span');
      sol.className = 'satici-tukendi-sol';

      const kutu = document.createElement('input');
      kutu.type = 'checkbox';
      kutu.className = 'satici-renk-kutu-girdi';
      kutu.checked = guncelTukendi.get(urun.kod) === true;

      const yaziBilgi = document.createElement('span');
      yaziBilgi.className = 'satici-urun-dugme-sol';

      const kodSpan = document.createElement('strong');
      kodSpan.className = 'satici-kod-etiket';
      kodSpan.textContent = urun.kod;

      const adSpan = document.createElement('span');
      adSpan.className = 'satici-urun-dugme-ad';
      adSpan.textContent = urun.ad;

      yaziBilgi.appendChild(kodSpan);
      yaziBilgi.appendChild(adSpan);

      sol.appendChild(kutu);
      sol.appendChild(yaziBilgi);

      const rozet = document.createElement('span');
      rozet.className = 'satici-tukendi-etiket';
      rozet.textContent = 'Tükendi';
      rozet.hidden = !kutu.checked;

      kutu.addEventListener('change', () => {
        guncelTukendi.set(urun.kod, kutu.checked);
        rozet.hidden = !kutu.checked;
        paketOzetiniGuncelle();
      });

      satir.appendChild(sol);
      satir.appendChild(rozet);
      frag.appendChild(satir);
    }

    tukendiListeEl.appendChild(frag);
  }

  function formuSifirla() {
    if (kodEl) kodEl.value = '';
    if (adEl) adEl.value = '';
    if (aciklamaEl) aciklamaEl.value = '';
    if (kanalEl) kanalEl.value = '';
    if (eklenmeEl) eklenmeEl.value = bugunTarih();
    if (anaFotoEl) anaFotoEl.value = '';
    if (anaFotoBilgiEl) anaFotoBilgiEl.textContent = '';

    anaGorseller = null;
    seciliRenkler.length = 0;
    for (const kutu of renkOnayKutulari.values()) {
      kutu.checked = false;
    }
    renkFotolariAlaniniEsitle();
    seriUygula({ S: 2, M: 2, L: 2 });
    tumFormHatalariniTemizle();
    onizlemeGuncelle();
  }

  function dogrulamaHatasiAlanEsle(hataMetni, hedefIndeks) {
    const onEk = `urunler[${hedefIndeks}].`;
    if (!hataMetni.startsWith(onEk)) {
      return { alan: null, temizMesaj: hataMetni };
    }
    const kalan = hataMetni.slice(onEk.length);
    const ikiNokta = kalan.indexOf(':');
    const yol = ikiNokta >= 0 ? kalan.slice(0, ikiNokta).trim() : kalan.trim();
    const aciklama = ikiNokta >= 0 ? kalan.slice(ikiNokta + 1).trim() : kalan;

    if (yol === 'kod') return { alan: 'kod', temizMesaj: `Model kodu: ${aciklama}` };
    if (yol === 'ad') return { alan: 'ad', temizMesaj: `Ürün adı: ${aciklama}` };
    if (yol === 'kategori') return { alan: 'kategori', temizMesaj: `Kategori: ${aciklama}` };
    if (yol === 'renkler') return { alan: 'renkler', temizMesaj: `Renkler: ${aciklama}` };
    if (yol === 'seri' || yol.startsWith('seri.')) {
      return { alan: 'seri', temizMesaj: `Seri dağılımı: ${aciklama}` };
    }
    if (yol === 'kanal') return { alan: 'kanal', temizMesaj: `Telegram linki: ${aciklama}` };
    if (yol === 'eklenme') return { alan: 'eklenme', temizMesaj: `Eklenme tarihi: ${aciklama}` };
    if (yol.startsWith('gorseller.renkler')) {
      return { alan: 'renkFoto', temizMesaj: `Renk fotoğrafı: ${aciklama}` };
    }
    if (yol === 'gorseller' || yol.startsWith('gorseller.')) {
      const mesaj =
        yol === 'gorseller' ? 'Ana fotoğraf seçilmedi.' : `Ana fotoğraf: ${aciklama}`;
      return { alan: 'anaFoto', temizMesaj: mesaj };
    }
    return { alan: null, temizMesaj: kalan };
  }

  // 1. Kategorileri doldur
  if (kategoriEl) {
    temizleEl(kategoriEl);
    for (const kat of KATEGORILER) {
      const opt = document.createElement('option');
      opt.value = kat.id;
      opt.textContent = kat.ad;
      kategoriEl.appendChild(opt);
    }
  }

  // 2. Eklenme tarihini bugüne ayarla
  if (eklenmeEl) {
    eklenmeEl.value = bugunTarih();
  }

  // 3. Çoklu renk seçim kutularını oluştur
  if (renklerKapEl) {
    temizleEl(renklerKapEl);
    const frag = document.createDocumentFragment();
    for (const [renkId, bilgi] of Object.entries(RENKLER)) {
      const etiket = document.createElement('label');
      etiket.className = 'satici-renk-etiket';

      const girdi = document.createElement('input');
      girdi.type = 'checkbox';
      girdi.className = 'satici-renk-kutu-girdi';
      girdi.value = renkId;

      const adSpan = document.createElement('span');
      adSpan.className = 'satici-renk-adi';
      adSpan.textContent = bilgi.ad;

      girdi.addEventListener('change', () => {
        const idx = seciliRenkler.indexOf(renkId);
        if (girdi.checked && idx < 0) {
          seciliRenkler.push(renkId);
        } else if (!girdi.checked && idx >= 0) {
          seciliRenkler.splice(idx, 1);
        }
        alanHatasiYaz('renkler', '');
        renkFotolariAlaniniEsitle();
        onizlemeGuncelle();
      });

      renkOnayKutulari.set(renkId, girdi);
      etiket.appendChild(girdi);
      etiket.appendChild(renkNumunesiYap(renkId));
      etiket.appendChild(adSpan);
      frag.appendChild(etiket);
    }
    renklerKapEl.appendChild(frag);
  }

  // 4. Hazır seri düğmeleri ve beden sayaçları
  if (seriHazirEl) {
    temizleEl(seriHazirEl);
    for (const kalip of HAZIR_SERILER) {
      const dugme = document.createElement('button');
      dugme.type = 'button';
      dugme.className = 'satici-hazir-dugme';
      dugme.textContent = kalip.etiket;
      dugme.addEventListener('click', () => {
        alanHatasiYaz('seri', '');
        seriUygula(kalip.seri);
      });
      seriHazirEl.appendChild(dugme);
    }
  }

  if (seriKapEl) {
    temizleEl(seriKapEl);
    const frag = document.createDocumentFragment();
    for (const beden of BEDENLER) {
      const satirEl = document.createElement('div');
      satirEl.className = 'satici-beden-satir';

      const adSpan = document.createElement('span');
      adSpan.className = 'satici-beden-ad';
      adSpan.textContent = beden;

      const sayacEl = document.createElement('div');
      sayacEl.className = 'satici-beden-sayac';

      const eksiDugme = document.createElement('button');
      eksiDugme.type = 'button';
      eksiDugme.className = 'satici-beden-dugme';
      eksiDugme.textContent = '−';
      eksiDugme.setAttribute('aria-label', `${beden} beden adedini azalt`);

      const degerEl = document.createElement('span');
      degerEl.className = 'satici-beden-deger';
      degerEl.textContent = '0';

      const artiDugme = document.createElement('button');
      artiDugme.type = 'button';
      artiDugme.className = 'satici-beden-dugme';
      artiDugme.textContent = '+';
      artiDugme.setAttribute('aria-label', `${beden} beden adedini artır`);

      eksiDugme.addEventListener('click', () => {
        const mevcut = seriSayilari.get(beden) || 0;
        if (mevcut > 0) {
          seriSayilari.set(beden, mevcut - 1);
          alanHatasiYaz('seri', '');
          seriGorunumuGuncelle();
          onizlemeGuncelle();
        }
      });

      artiDugme.addEventListener('click', () => {
        const mevcut = seriSayilari.get(beden) || 0;
        if (mevcut < 9) {
          seriSayilari.set(beden, mevcut + 1);
          alanHatasiYaz('seri', '');
          seriGorunumuGuncelle();
          onizlemeGuncelle();
        }
      });

      sayacEl.appendChild(eksiDugme);
      sayacEl.appendChild(degerEl);
      sayacEl.appendChild(artiDugme);

      satirEl.appendChild(adSpan);
      satirEl.appendChild(sayacEl);

      bedenSatirElemanlari.set(beden, { satirEl, degerEl, eksiDugme, artiDugme });
      frag.appendChild(satirEl);
    }
    seriKapEl.appendChild(frag);
  }

  // 5. Ana fotoğraf işleme
  anaFotoEl?.addEventListener('change', async () => {
    const dosya = anaFotoEl.files?.[0];
    anaFotoIslemSayac += 1;
    const buIslem = anaFotoIslemSayac;
    alanHatasiYaz('anaFoto', '');

    if (!dosya) {
      anaGorseller = null;
      if (anaFotoBilgiEl) anaFotoBilgiEl.textContent = '';
      onizlemeGuncelle();
      return;
    }

    gorselIslemBasla();
    try {
      const sonuc = await anaFotografiKucult(dosya);
      if (buIslem !== anaFotoIslemSayac) return;
      anaGorseller = sonuc;
      if (anaFotoBilgiEl) {
        anaFotoBilgiEl.textContent = `Hazır: ana ${sonuc.en}×${sonuc.boy} WebP, küçük 400px WebP ve 1200×630 OG JPEG üretildi.`;
      }
      onizlemeGuncelle();
    } catch (err) {
      if (buIslem !== anaFotoIslemSayac) return;
      anaGorseller = null;
      anaFotoEl.value = '';
      if (anaFotoBilgiEl) anaFotoBilgiEl.textContent = '';
      alanHatasiYaz('anaFoto', err.message);
      onizlemeGuncelle();
    } finally {
      gorselIslemBitir();
    }
  });

  // Canlı önizleme güncellemeleri
  [kodEl, adEl, kategoriEl, aciklamaEl].forEach((el) => {
    el?.addEventListener('input', () => {
      onizlemeGuncelle();
    });
    el?.addEventListener('change', () => {
      onizlemeGuncelle();
    });
  });

  // 6. Pakete ekle (urunPaketiDogrula)
  formEl?.addEventListener('submit', (olay) => {
    olay.preventDefault();
    if (aktifGorselIslemSayisi > 0) return;

    tumFormHatalariniTemizle();
    if (formDurumEl) formDurumEl.textContent = '';

    const kod = kodEl?.value?.trim() || '';
    const ad = adEl?.value?.trim() || '';
    const kategori = kategoriEl?.value || '';
    const aciklama = aciklamaEl?.value?.trim() || '';
    const kanal = kanalEl?.value?.trim() || '';
    const eklenme = eklenmeEl?.value?.trim() || bugunTarih();
    const seri = aktifSeriNesnesi();
    const renkler = [...seciliRenkler];

    const seciliRenkGorselleri = {};
    for (const rId of renkler) {
      if (renkGorselleri.has(rId)) {
        seciliRenkGorselleri[rId] = renkGorselleri.get(rId);
      }
    }

    const adayUrun = {
      kod,
      ad,
      kategori,
      renkler,
      seri,
      foto: kod,
      eklenme,
      gorseller: anaGorseller
        ? {
            ana: anaGorseller.ana,
            kucuk: anaGorseller.kucuk,
            og: anaGorseller.og,
            ...(Object.keys(seciliRenkGorselleri).length > 0
              ? { renkler: seciliRenkGorselleri }
              : {}),
          }
        : undefined,
    };

    if (aciklama) adayUrun.aciklama = aciklama;
    if (kanal) adayUrun.kanal = kanal;

    const hedefIndeks = pakettekiUrunler.length;
    const denemePaketi = {
      surum: PAKET_SURUM,
      urunler: [...pakettekiUrunler, adayUrun],
    };
    const mevcutKodlar = KATALOG.map((u) => u.kod);
    const dogrulama = urunPaketiDogrula(denemePaketi, mevcutKodlar);

    if (!dogrulama.tamam) {
      const alanMesajlari = new Map();
      const ozetMesajlar = [];
      const gorulenOzet = new Set();

      for (const hamHata of dogrulama.hatalar) {
        const { alan, temizMesaj } = dogrulamaHatasiAlanEsle(hamHata, hedefIndeks);
        if (alan && !alanMesajlari.has(alan)) {
          alanMesajlari.set(alan, temizMesaj);
        }
        if (!gorulenOzet.has(temizMesaj)) {
          gorulenOzet.add(temizMesaj);
          ozetMesajlar.push(temizMesaj);
        }
      }

      let ilkHataliGirdi = null;
      for (const [alan, mesaj] of alanMesajlari.entries()) {
        alanHatasiYaz(alan, mesaj);
        if (!ilkHataliGirdi && hataElemanlari[alan]?.girdi) {
          ilkHataliGirdi = hataElemanlari[alan].girdi;
        }
      }

      if (hataListesiEl && hataOzetiEl && ozetMesajlar.length > 0) {
        for (const m of ozetMesajlar) {
          const li = document.createElement('li');
          li.textContent = m;
          hataListesiEl.appendChild(li);
        }
        hataOzetiEl.hidden = false;
      }

      if (ilkHataliGirdi) {
        ilkHataliGirdi.focus();
      } else {
        hataOzetiEl?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
      return;
    }

    pakettekiUrunler.push(adayUrun);
    paketListesiniCiz();
    paketOzetiniGuncelle();
    formuSifirla();

    if (formDurumEl) {
      formDurumEl.textContent = `Model ${kod} pakete eklendi.`;
    }
  });

  // 7. Tükendi araması
  tukendiAramaEl?.addEventListener('input', () => {
    tukendiListesiniCiz();
  });

  // 8. Paketi indir (ncd-urun-paketi-YYYY-AA-GG.json)
  paketIndirDugmeEl?.addEventListener('click', () => {
    if (paketBosMu()) return;

    const durum = degisenDurumlar();
    const paket = {
      surum: PAKET_SURUM,
      urunler: pakettekiUrunler,
      ...(Object.keys(durum).length > 0 ? { durum } : {}),
    };

    const dogrulama = urunPaketiDogrula(
      paket,
      KATALOG.map((u) => u.kod)
    );
    if (!dogrulama.tamam) {
      if (paketIndirHataEl) {
        paketIndirHataEl.textContent = `Paket doğrulaması başarısız: ${dogrulama.hatalar.join(' | ')}`;
        paketIndirHataEl.hidden = false;
      }
      return;
    }

    const dosyaAdi = `ncd-urun-paketi-${bugunTarih()}.json`;
    const jsonMetni = `${JSON.stringify(paket, null, 2)}\n`;
    const blob = new Blob([jsonMetni], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = dosyaAdi;
    a.hidden = true;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      a.remove();
      URL.revokeObjectURL(url);
    }, 1500);

    if (paketIndirDurumEl) {
      paketIndirDurumEl.textContent = `${dosyaAdi} cihazınıza indirildi.`;
    }
  });

  // 9. Sayfadan ayrılırken dolu paket uyarısı
  window.addEventListener('beforeunload', (olay) => {
    if (paketBosMu()) return;
    olay.preventDefault();
    olay.returnValue = '';
  });

  // Başlangıç durumu
  seriUygula({ S: 2, M: 2, L: 2 });
  paketListesiniCiz();
  tukendiListesiniCiz();
  paketOzetiniGuncelle();
}

function baslat() {
  sekmeleriKur();
  sekmeFisKur();
  sekmeGonderiKur();
  sekmeUrunKur();
}

baslat();
