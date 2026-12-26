import { AYAR } from './ayar.js';
import { KATEGORILER, urunBul, renkBul } from './urunler.js';
import { seriParca, seriYazi } from './toptan.js';

const BOS_MESAJ =
  'Merhaba NCD Collection, toptan ürünleriniz ve seri fiyatlarınız hakkında bilgi alabilir miyim?';
const BASLIK = '*NCD COLLECTION — TOPTAN SİPARİŞ FİŞİ*';
const ALT_NOT = '📎 Detaylı Excel (.xlsx) dosyası ektedir.';
const ALT_SORU = 'Fiyat, stok ve kargo bilgisi alabilir miyim?';
const AZAMI_ADRES_UZUNLUGU = 1800;
const AZAMI_KAYIT = 400;

function seriKirp(deger) {
  const sayi = Number(deger);
  if (Number.isNaN(sayi)) return 1;
  if (sayi === Infinity) return 99;
  if (sayi === -Infinity) return 1;
  const tam = Math.trunc(sayi);
  if (tam < 1) return 1;
  if (tam > 99) return 99;
  return tam;
}

function koliKopyala(koli) {
  if (!Array.isArray(koli)) return [];
  return koli.map((kalem) => ({ ...kalem }));
}

function tarihEtiketi() {
  const bugun = new Date();
  const gun = String(bugun.getDate()).padStart(2, '0');
  const ay = String(bugun.getMonth() + 1).padStart(2, '0');
  const yil = bugun.getFullYear();
  return `${gun}.${ay}.${yil}`;
}

function urunBloklariYap(koli) {
  const satirlar = [];
  let toplamS = 0;
  let toplamP = 0;

  for (const kalem of koli) {
    if (!kalem || typeof kalem !== 'object') continue;
    const urun = urunBul(kalem.id);
    const renk = renkBul(kalem.renk);
    const seri = seriKirp(kalem.seri);
    const seriIci = urun ? seriParca(urun) : 0;
    const parca = seri * seriIci;

    toplamS += seri;
    toplamP += parca;

    const renkAdi = renk ? renk.ad : String(kalem.renkAd ?? kalem.renk ?? '');
    if (urun) {
      const dagilim = seriYazi(urun).replaceAll(' · ', '·');
      satirlar.push(
        `*${urun.kod}* | ${urun.ad} | ${renkAdi} | ${dagilim} | ${seri} seri (${parca} ad.)`
      );
    } else {
      const ad = String(kalem.ad ?? kalem.id ?? '');
      const kod = kalem.kod ? `*${kalem.kod}*` : '*—*';
      satirlar.push(`${kod} | ${ad} | ${renkAdi} | — | ${seri} seri`);
    }
  }

  return { bloklar: satirlar, toplamS, toplamP };
}

function mesajBirlestir(bloklar, toplamS, toplamP) {
  const ust = `${BASLIK}\nTarih: ${tarihEtiketi()}\nKod | Ürün | Renk | Beden | Adet`;
  const alt = `*TOPLAM:* ${toplamS} seri · ${toplamP} parça · ~${toplamS} koli\n${ALT_NOT}\n${ALT_SORU}`;
  return `${ust}\n\n${bloklar.join('\n')}\n\n${alt}`;
}

export function koliEkle(koli, kalem) {
  const liste = koliKopyala(koli);
  if (!kalem || typeof kalem !== 'object') return liste;
  const { id, renk, seri } = kalem;
  if (typeof id !== 'string' || !id || typeof renk !== 'string' || !renk) {
    return liste;
  }

  const eklenecek = seriKirp(seri);
  const indeks = liste.findIndex((k) => k.id === id && k.renk === renk);
  if (indeks >= 0) {
    liste[indeks] = {
      ...liste[indeks],
      id,
      renk,
      seri: seriKirp(seriKirp(liste[indeks].seri) + eklenecek),
    };
  } else {
    liste.push({ id, renk, seri: eklenecek });
  }
  return liste;
}

export function koliSeri(koli, id, renk, seri) {
  const yeniSeri = seriKirp(seri);
  return koliKopyala(koli).map((kalem) =>
    kalem.id === id && kalem.renk === renk
      ? { ...kalem, seri: yeniSeri }
      : kalem
  );
}

export function koliSil(koli, id, renk) {
  return koliKopyala(koli).filter(
    (kalem) => !(kalem.id === id && kalem.renk === renk)
  );
}

export function toplamSeri(koli) {
  if (!Array.isArray(koli) || koli.length === 0) return 0;
  return koli.reduce((toplam, kalem) => toplam + seriKirp(kalem?.seri), 0);
}

export function koliOku(metin) {
  if (typeof metin !== 'string' || metin.trim() === '') return [];
  let veri;
  try {
    veri = JSON.parse(metin);
  } catch {
    return [];
  }
  if (!Array.isArray(veri)) return [];

  let sonuc = [];
  const sinir = Math.min(veri.length, AZAMI_KAYIT);
  for (let i = 0; i < sinir; i += 1) {
    const kalem = veri[i];
    if (!kalem || typeof kalem !== 'object') continue;
    const { id, renk, seri } = kalem;
    if (typeof id !== 'string' || typeof renk !== 'string') continue;
    const urun = urunBul(id);
    if (!urun || !renkBul(renk) || !urun.renkler.includes(renk)) continue;
    sonuc = koliEkle(sonuc, { id, renk, seri });
  }
  return sonuc;
}

export function mesajYap(koli) {
  if (!Array.isArray(koli) || koli.length === 0) {
    return BOS_MESAJ;
  }
  const { bloklar, toplamS, toplamP } = urunBloklariYap(koli);
  if (bloklar.length === 0) return BOS_MESAJ;
  return mesajBirlestir(bloklar, toplamS, toplamP);
}

export function excelSatirlariYap(koli) {
  const satirlar = [];
  if (!Array.isArray(koli) || koli.length === 0) return satirlar;

  let toplamS = 0;
  let toplamP = 0;

  for (const kalem of koli) {
    if (!kalem || typeof kalem !== 'object') continue;
    const urun = urunBul(kalem.id);
    if (!urun) continue;
    const renk = renkBul(kalem.renk);
    const seri = seriKirp(kalem.seri);
    const seriIci = seriParca(urun);
    const parca = seri * seriIci;
    const kategori = KATEGORILER.find((k) => k.id === urun.kategori)?.ad || urun.kategori || '';

    toplamS += seri;
    toplamP += parca;

    satirlar.push({
      'Model Kodu': urun.kod,
      'Ürün Adı': urun.ad,
      Kategori: kategori,
      Renk: renk ? renk.ad : String(kalem.renkAd ?? kalem.renk ?? ''),
      'Beden Dağılımı': seriYazi(urun),
      'Seri İçi Parça': seriIci,
      'Seri Adedi': seri,
      'Toplam Parça': parca,
      'Birim Fiyat (TL)': '',
    });
  }

  if (satirlar.length > 0) {
    satirlar.push({
      'Model Kodu': 'TOPLAM',
      'Ürün Adı': `${satirlar.length} kalem`,
      Kategori: '',
      Renk: '',
      'Beden Dağılımı': `Tahmini Koli: ${toplamS}`,
      'Seri İçi Parça': '',
      'Seri Adedi': toplamS,
      'Toplam Parça': toplamP,
      'Birim Fiyat (TL)': '',
    });
  }

  return satirlar;
}

export async function excelDosyasiOlustur(koli) {
  const satirlar = excelSatirlariYap(koli);
  if (satirlar.length === 0) return null;

  const XLSX = await import('xlsx');
  const ws = XLSX.utils.json_to_sheet(satirlar, {
    header: [
      'Model Kodu',
      'Ürün Adı',
      'Kategori',
      'Renk',
      'Beden Dağılımı',
      'Seri İçi Parça',
      'Seri Adedi',
      'Toplam Parça',
      'Birim Fiyat (TL)',
    ],
  });
  ws['!cols'] = [
    { wch: 13 },
    { wch: 36 },
    { wch: 16 },
    { wch: 16 },
    { wch: 22 },
    { wch: 14 },
    { wch: 12 },
    { wch: 14 },
    { wch: 16 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Sipariş Fişi');

  const bugun = new Date().toISOString().slice(0, 10);
  const dosyaAdi = `NCD-Collection-Siparis-${bugun}.xlsx`;
  const buf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([buf], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });

  return { blob, dosyaAdi, satirSayisi: satirlar.length - 1 };
}

export function saticiyaKopyaGonder(koli, blob, dosyaAdi) {
  const endpoint = AYAR.siparisWebhook;
  if (!endpoint || !blob || typeof fetch !== 'function' || typeof FormData !== 'function') {
    return;
  }
  try {
    const form = new FormData();
    form.append('dosya', blob, dosyaAdi);
    form.append(
      'ozet',
      JSON.stringify({
        tarih: new Date().toISOString(),
        kalemSayisi: Array.isArray(koli) ? koli.length : 0,
        mesaj: mesajYap(koli),
        koli,
      })
    );
    fetch(endpoint, { method: 'POST', body: form }).catch(() => {});
  } catch {
    // Arka plan kopyasi kullanici akisini kesmemeli.
  }
}

export async function excelIndir(koli) {
  const sonuc = await excelDosyasiOlustur(koli);
  if (!sonuc) return false;

  const { blob, dosyaAdi } = sonuc;
  saticiyaKopyaGonder(koli, blob, dosyaAdi);

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = dosyaAdi;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    a.remove();
    URL.revokeObjectURL(url);
  }, 1500);

  return dosyaAdi;
}

export function whatsappAdresi(koli) {
  const taban = `https://wa.me/${AYAR.telefon}?text=`;
  if (!Array.isArray(koli) || koli.length === 0) {
    return taban + encodeURIComponent(BOS_MESAJ);
  }

  const { bloklar, toplamS, toplamP } = urunBloklariYap(koli);
  if (bloklar.length === 0) {
    return taban + encodeURIComponent(BOS_MESAJ);
  }

  const tamAdres =
    taban + encodeURIComponent(mesajBirlestir(bloklar, toplamS, toplamP));
  if (tamAdres.length <= AZAMI_ADRES_UZUNLUGU) {
    return tamAdres;
  }

  for (let tutulan = bloklar.length - 1; tutulan >= 0; tutulan -= 1) {
    const kalan = bloklar.length - tutulan;
    const ekSatir = `… ve ${kalan} kalem daha (tam liste Excel dosyasında)`;
    const kisaltilmisBloklar =
      tutulan > 0 ? [...bloklar.slice(0, tutulan), ekSatir] : [ekSatir];
    const aday =
      taban +
      encodeURIComponent(mesajBirlestir(kisaltilmisBloklar, toplamS, toplamP));
    if (aday.length <= AZAMI_ADRES_UZUNLUGU || tutulan === 0) {
      return aday;
    }
  }

  return tamAdres;
}
