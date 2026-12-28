import { urunBul, renkBul } from '../urunler.js';
import { depo } from '../depo.js';
import { koliSeri, koliSil, excelIndir, excelOnIsit, whatsappAdresi, whatsappExcelIleGonder } from '../siparis.js';
import { seriParca, koliOzeti } from '../toptan.js';
import { renkKaresiBoya } from './gezinme.js';
import { t } from '../i18n.js';

export function koliPaneliKur() {
  const tarihEl = document.getElementById('koli-tarih');
  const bosEl = document.getElementById('koli-bos');
  const listeEl = document.getElementById('koli-liste');
  const toplamSatirEl = document.getElementById('koli-toplam-satir');
  const toplamDegerEl = document.getElementById('koli-toplam-deger');
  const bedenOzetEl = document.getElementById('koli-beden-ozet');
  const whatsappEl = document.getElementById('koli-whatsapp') || document.getElementById('koli-wa') || document.getElementById('siparis-wa');
  const excelDugme = document.getElementById('koli-excel') || document.getElementById('siparis-excel');
  const yazdirDugme = document.getElementById('koli-yazdir');
  const kopyalaDugme = document.getElementById('koli-kopyala');
  const bildirimEl = document.getElementById('koli-durum');
  const aliciFirmaEl = document.getElementById('alici-firma');
  const aliciSehirEl = document.getElementById('alici-sehir');
  const aliciTeslimatEl = document.getElementById('alici-teslimat');
  const aliciNotEl = document.getElementById('alici-not');

  function aliciOku() {
    return {
      firma: aliciFirmaEl?.value?.trim() || '',
      sehir: aliciSehirEl?.value?.trim() || '',
      teslimat: aliciTeslimatEl?.value?.trim() || '',
      not: aliciNotEl?.value?.trim() || '',
    };
  }

  function waBaglantilariniGuncelle(koli) {
    const adres = whatsappAdresi(koli, aliciOku());
    if (whatsappEl) {
      whatsappEl.href = adres;
      const bos = !Array.isArray(koli) || koli.length === 0;
      whatsappEl.textContent = bos ? t('koli.waBilgi') : t('siparis.excelWaPaylas');
    }
    document.querySelectorAll('[data-whatsapp-baglanti]').forEach((a) => {
      a.href = adres;
    });
  }

  let onIsitZamanlayici = null;
  function excelOnIsitPlanla(koli) {
    clearTimeout(onIsitZamanlayici);
    if (!Array.isArray(koli) || koli.length === 0) {
      excelOnIsit([], {}).catch(() => {});
      return;
    }
    onIsitZamanlayici = setTimeout(() => {
      excelOnIsit(koli, aliciOku()).catch(() => {});
    }, 250);
  }

  [aliciFirmaEl, aliciSehirEl, aliciTeslimatEl, aliciNotEl].forEach((el) => {
    const guncelle = () => {
      const { koli } = depo.al();
      waBaglantilariniGuncelle(koli);
      excelOnIsitPlanla(koli);
    };
    el?.addEventListener('input', guncelle);
    el?.addEventListener('change', guncelle);
  });

  if (tarihEl) {
    const bugun = new Date();
    tarihEl.textContent = bugun.toLocaleDateString('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
    tarihEl.dateTime = bugun.toISOString().slice(0, 10);
  }

  let bildirimZamanlayici = null;

  function toastGoster(mesaj, fisButonu = true) {
    if (!mesaj) return;
    let toast = document.getElementById('koli-bildirim');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'koli-bildirim';
      toast.className = 'koli-bildirim-toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
    }
    toast.classList.add('koli-bildirim-toast');
    toast.hidden = false;
    while (toast.firstChild) toast.removeChild(toast.firstChild);

    const metinSpan = document.createElement('span');
    metinSpan.textContent = mesaj;
    toast.appendChild(metinSpan);

    if (fisButonu) {
      const gitBtn = document.createElement('button');
      gitBtn.type = 'button';
      gitBtn.className = 'koli-toast-git';
      gitBtn.textContent = t('koli.fisGit');
      gitBtn.addEventListener('click', () => {
        toast.hidden = true;
        window.dispatchEvent(new CustomEvent('ncd:git', { detail: { gorunum: 'siparis' } }));
        const siparisTetik = document.querySelector('[data-git="siparis"]');
        siparisTetik?.click();
      });
      toast.appendChild(gitBtn);
    }

    clearTimeout(toastZamanlayici);
    toastZamanlayici = setTimeout(() => {
      toast.hidden = true;
    }, fisButonu ? 3200 : 4500);
  }

  let toastZamanlayici = null;
  let oncekiKoliSayi = null;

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
      }, 3500);
    }
  }

  async function excelTetikle(dugme) {
    const { koli } = depo.al();
    if (!koli.length) return;
    const eskiYazi = dugme?.textContent || t('koli.excelIndir');
    if (dugme) dugme.disabled = true;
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
  kopyalaDugme?.addEventListener('click', () => excelTetikle(kopyalaDugme));

  yazdirDugme?.addEventListener('click', () => {
    if (!depo.al().koli.length) return;
    window.print();
  });

  // WhatsApp'tan gönder tıklandığında sepette ürün varsa Web Share Level 2 / Excel + WhatsApp akışını çalıştır
  let waGonderiliyor = false;

  async function waExcelTetikle(olay) {
    const { koli } = depo.al();
    if (!Array.isArray(koli) || koli.length === 0) {
      waBaglantilariniGuncelle(koli);
      return;
    }
    olay.preventDefault();
    if (waGonderiliyor) return;
    waGonderiliyor = true;
    waBaglantilariniGuncelle(koli);
    try {
      const sonuc = await whatsappExcelIleGonder(depo, aliciOku());
      if (sonuc?.yontem === 'indirme-ve-wa') {
        const mesaj = t('siparis.excelWaToast');
        bildirimGoster(mesaj);
        toastGoster(mesaj, false);
      }
    } catch (err) {
      console.error('WhatsApp için Excel oluşturulamadı:', err);
      bildirimGoster(t('koli.excelHata'));
      toastGoster(t('koli.excelHata'), false);
    } finally {
      waGonderiliyor = false;
    }
  }

  document.querySelectorAll('[data-whatsapp-baglanti]').forEach((el) => {
    el.dataset.waExcelBagli = '1';
  });
  if (whatsappEl) whatsappEl.dataset.waExcelBagli = '1';

  if (document.documentElement.dataset.waExcelDelegasyon !== '1') {
    document.documentElement.dataset.waExcelDelegasyon = '1';
    document.addEventListener('click', (olay) => {
      const hedef = olay.target?.closest?.(
        'a[data-whatsapp-baglanti], #koli-whatsapp, #koli-wa, #siparis-wa'
      );
      if (!hedef) return;
      waExcelTetikle(olay);
    });
  }

  window.addEventListener('ncd:dil', () => {
    waBaglantilariniGuncelle(depo.al().koli);
  });

  function renkSatiriOlustur(kalem, urun) {
    const renk = renkBul(kalem.renk);
    const urunAd = urun?.ad || kalem.id;
    const renkAd = renk?.ad || kalem.renk;
    const birimParca = urun ? seriParca(urun) : 0;
    const satirParca = kalem.seri * birimParca;

    const li = document.createElement('li');
    li.className = 'koli-satir';
    li.dataset.koliAnahtar = `${kalem.id}::${kalem.renk}`;

    const renkKare = document.createElement('span');
    renkKare.className = 'koli-renk-kare';
    renkKare.setAttribute('aria-hidden', 'true');
    renkKaresiBoya(renkKare, renk);

    const renkEl = document.createElement('span');
    renkEl.className = 'koli-satir-renk';
    renkEl.textContent = renkAd;

    const sayac = document.createElement('div');
    sayac.className = 'koli-sayac';

    const eksi = document.createElement('button');
    eksi.type = 'button';
    eksi.textContent = '−';
    eksi.disabled = kalem.seri <= 1;
    eksi.setAttribute('aria-label', `${urunAd} ${renkAd} serisini azalt`);
    eksi.addEventListener('click', () => {
      const yeniKoli = koliSeri(depo.al().koli, kalem.id, kalem.renk, kalem.seri - 1);
      depo.yaz({ koli: yeniKoli });
    });

    const adetSpan = document.createElement('span');
    adetSpan.textContent = String(kalem.seri);

    const arti = document.createElement('button');
    arti.type = 'button';
    arti.textContent = '+';
    arti.disabled = kalem.seri >= 99;
    arti.setAttribute('aria-label', t('koli.arttirAria', { urun: urunAd, renk: renkAd }));
    arti.addEventListener('click', () => {
      const yeniKoli = koliSeri(depo.al().koli, kalem.id, kalem.renk, kalem.seri + 1);
      depo.yaz({ koli: yeniKoli });
    });

    sayac.appendChild(eksi);
    sayac.appendChild(adetSpan);
    sayac.appendChild(arti);

    const parcaEl = document.createElement('span');
    parcaEl.className = 'koli-satir-parca';
    parcaEl.textContent = birimParca > 0 ? `${satirParca} ad.` : '';

    const sil = document.createElement('button');
    sil.type = 'button';
    sil.className = 'koli-sil-dugme';
    sil.textContent = t('koli.sil');
    sil.setAttribute('aria-label', `${urunAd} ${renkAd} kalemini sil`);
    sil.addEventListener('click', () => {
      const yeniKoli = koliSil(depo.al().koli, kalem.id, kalem.renk);
      depo.yaz({ koli: yeniKoli });
    });

    li.appendChild(renkKare);
    li.appendChild(renkEl);
    li.appendChild(sayac);
    li.appendChild(parcaEl);
    li.appendChild(sil);
    return li;
  }

  function grupOlustur(urunId, kalemler) {
    const urun = urunBul(urunId);
    const birimParca = urun ? seriParca(urun) : 0;
    const grupSeri = kalemler.reduce((t, k) => t + (Number(k.seri) || 0), 0);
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
    adEl.textContent = urun?.ad || urunId;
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
    li.appendChild(renkListe);
    return li;
  }

  function ciz(koli) {
    const bos = !Array.isArray(koli) || koli.length === 0;
    const ozet = koliOzeti(koli || []);

    // Liste yeniden çizilince klavye odağı kaybolmasın
    const aktifEl = listeEl?.contains(document.activeElement) ? document.activeElement : null;
    const odakEtiketi = aktifEl ? aktifEl.getAttribute('aria-label') : null;
    const odakAnahtar = aktifEl?.closest('.koli-satir')?.dataset.koliAnahtar || null;

    if (bosEl) bosEl.hidden = !bos;
    if (listeEl) {
      listeEl.hidden = bos;
      while (listeEl.firstChild) {
        listeEl.removeChild(listeEl.firstChild);
      }
      if (!bos) {
        const gruplar = new Map();
        for (const kalem of koli) {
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
            const satir = [...listeEl.querySelectorAll('.koli-satir')].find(
              (s) => s.dataset.koliAnahtar === odakAnahtar
            );
            hedef = satir?.querySelector('button:not(:disabled)') || null;
          }
          (hedef || dugmeler[0])?.focus();
        }
      } else if (odakEtiketi) {
        (bosEl?.querySelector('a') || whatsappEl)?.focus();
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

    waBaglantilariniGuncelle(koli);
    excelOnIsitPlanla(koli);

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
    if (kopyalaDugme) {
      kopyalaDugme.hidden = bos;
      kopyalaDugme.disabled = bos;
    }

    if (oncekiKoliSayi !== null && ozet.seri > oncekiKoliSayi) {
      const fark = ozet.seri - oncekiKoliSayi;
      if (document.body.dataset.gorunum !== 'siparis') {
        toastGoster(`+${fark} seri koliye eklendi`);
      }
    }
    oncekiKoliSayi = ozet.seri;
  }

  ciz(depo.al().koli);
  depo.dinle((yeni, eski) => {
    if (yeni.koli !== eski.koli) {
      ciz(yeni.koli);
    }
  });
}
