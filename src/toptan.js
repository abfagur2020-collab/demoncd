import { KATALOG, urunBul, renkBul } from './urunler.js';

const BEDEN_SIRASI = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL', '6XL'];
const TEMEL_RENKLER = new Set(['siyah', 'lacivert', 'kahve', 'bordo', 'beyaz']);

export const DUKKAN_TIPLERI = [
  { id: 'gunluk', ad: 'Günlük giyim' },
  { id: 'spor', ad: 'Spor ve rahat' },
  { id: 'buyuk', ad: 'Büyük beden' },
  { id: 'karisik', ad: 'Karışık' },
];

const TIP_GRUPLARI = {
  gunluk: [
    { kategoriler: ['body', 'ust'], agirlik: 0.5 },
    { kategoriler: ['alt', 'tayt'], agirlik: 0.4 },
    { kategoriler: ['takim'], agirlik: 0.1 },
  ],
  spor: [
    { kategoriler: ['esofman', 'tayt'], agirlik: 0.5 },
    { kategoriler: ['ust'], agirlik: 0.3 },
    { kategoriler: ['takim'], agirlik: 0.2 },
  ],
  buyuk: [
    { kategoriler: ['battal'], agirlik: 1 },
  ],
  karisik: [
    { kategoriler: ['body'], agirlik: 1 / 7 },
    { kategoriler: ['ust'], agirlik: 1 / 7 },
    { kategoriler: ['alt'], agirlik: 1 / 7 },
    { kategoriler: ['esofman'], agirlik: 1 / 7 },
    { kategoriler: ['tayt'], agirlik: 1 / 7 },
    { kategoriler: ['takim'], agirlik: 1 / 7 },
    { kategoriler: ['battal'], agirlik: 1 / 7 },
  ],
};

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

function askiKirp(deger) {
  if (deger === null || deger === undefined || deger === '' || typeof deger === 'boolean') {
    return 60;
  }
  const sayi = Number(deger);
  if (!Number.isFinite(sayi)) return 60;
  const tam = Math.trunc(sayi);
  if (tam < 12) return 12;
  if (tam > 1000) return 1000;
  return tam;
}

function tohumYap(deger) {
  if (typeof deger === 'number' && Number.isFinite(deger)) {
    return Math.trunc(deger) >>> 0;
  }
  if (typeof deger === 'string' && deger.length > 0) {
    let h = 2166136261;
    for (let i = 0; i < deger.length; i += 1) {
      h ^= deger.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  return 1;
}

function mulberry32(tohum) {
  let a = tohum >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function urunCoz(urun) {
  if (typeof urun === 'string') return urunBul(urun);
  if (!urun || typeof urun !== 'object') return null;
  return urun;
}

function agirlikliSec(ogeler, agirlikFn, rasgele) {
  let toplam = 0;
  for (let i = 0; i < ogeler.length; i += 1) {
    toplam += agirlikFn(ogeler[i]);
  }
  if (toplam <= 0) return ogeler[0];
  let hedef = rasgele() * toplam;
  for (let i = 0; i < ogeler.length; i += 1) {
    hedef -= agirlikFn(ogeler[i]);
    if (hedef <= 0) return ogeler[i];
  }
  return ogeler[ogeler.length - 1];
}

export function seriParca(urun) {
  const cozulmus = urunCoz(urun);
  if (!cozulmus || !cozulmus.seri || typeof cozulmus.seri !== 'object') {
    return 0;
  }
  let toplam = 0;
  for (const adet of Object.values(cozulmus.seri)) {
    const sayi = Number(adet);
    if (Number.isFinite(sayi) && sayi > 0) {
      toplam += Math.trunc(sayi);
    }
  }
  return toplam;
}

/** Ekranda gösterilen beden dağılımı; Excel ve satıcı metni seriYazi biçiminde kalır. */
export function seriEkran(urun) {
  return seriYazi(urun).replaceAll(' · ', ' / ');
}

export function seriYazi(urun) {
  const cozulmus = urunCoz(urun);
  if (!cozulmus || !cozulmus.seri || typeof cozulmus.seri !== 'object') {
    return '';
  }
  const anahtarlar = Object.keys(cozulmus.seri);
  const sirali = [
    ...BEDEN_SIRASI.filter((b) => Object.hasOwn(cozulmus.seri, b)),
    ...anahtarlar.filter((b) => !BEDEN_SIRASI.includes(b)),
  ];

  const parcalar = [];
  for (const beden of sirali) {
    const sayi = Number(cozulmus.seri[beden]);
    if (!Number.isFinite(sayi) || sayi <= 0) continue;
    const adet = Math.trunc(sayi);
    parcalar.push(`${beden}×${adet}`);
  }
  return parcalar.join(' · ');
}

export function koliOzeti(koli) {
  if (!Array.isArray(koli) || koli.length === 0) {
    return { seri: 0, parca: 0, kalem: 0, urun: 0, bedenler: [] };
  }

  let seriToplam = 0;
  let parcaToplam = 0;
  let kalemSayisi = 0;
  const urunler = new Set();
  const bedenToplam = new Map();

  for (const kalem of koli) {
    if (!kalem || typeof kalem !== 'object') continue;
    const { id, renk, seri } = kalem;
    if (typeof id !== 'string' || typeof renk !== 'string') continue;
    const urun = urunBul(id);
    if (!urun || !renkBul(renk) || !urun.renkler.includes(renk)) continue;

    const adet = seriKirp(seri);
    seriToplam += adet;
    parcaToplam += adet * seriParca(urun);
    kalemSayisi += 1;
    urunler.add(urun.id);

    if (urun.seri && typeof urun.seri === 'object') {
      for (const [beden, bedenAdet] of Object.entries(urun.seri)) {
        const sayi = Number(bedenAdet);
        if (!Number.isFinite(sayi) || sayi <= 0) continue;
        bedenToplam.set(beden, (bedenToplam.get(beden) ?? 0) + Math.trunc(sayi) * adet);
      }
    }
  }

  const bedenler = [];
  for (const beden of BEDEN_SIRASI) {
    const adet = bedenToplam.get(beden);
    if (adet > 0) bedenler.push([beden, adet]);
  }
  for (const [beden, adet] of bedenToplam.entries()) {
    if (!BEDEN_SIRASI.includes(beden) && adet > 0) {
      bedenler.push([beden, adet]);
    }
  }

  return {
    seri: seriToplam,
    parca: parcaToplam,
    kalem: kalemSayisi,
    urun: urunler.size,
    bedenler,
  };
}

export function dukkanDoldur({ aski, tip = 'karisik', tohum = 1 } = {}) {
  const hedef = askiKirp(aski);
  const gecerliTip = Object.hasOwn(TIP_GRUPLARI, tip) ? tip : 'karisik';
  const gruplar = TIP_GRUPLARI[gecerliTip];
  const rasgele = mulberry32(tohumYap(tohum));

  const grupUrunleri = gruplar.map((g) => ({
    ...g,
    urunler: KATALOG.filter(
      (u) => g.kategoriler.includes(u.kategori) && seriParca(u) > 0 && u.renkler.length > 0
    ),
    parca: 0,
  }));

  const uygunUrunler = grupUrunleri.flatMap((g) => g.urunler);
  if (uygunUrunler.length === 0) {
    return { koli: [], parca: 0 };
  }

  const enKucukSeri = Math.min(...uygunUrunler.map((u) => seriParca(u)));
  const kullanilanUrunler = new Set();
  const urunRenkleri = new Map();
  const kalemHaritasi = new Map();
  const koli = [];

  let toplamParca = 0;
  let kalan = hedef;
  const azamiAdim = hedef + 1;

  const adayRenkler = (urun, kademe) => {
    const kullanilan = urunRenkleri.get(urun.id);
    const renkSayisi = kullanilan ? kullanilan.size : 0;
    if (kademe === 1) {
      return renkSayisi === 0 ? urun.renkler : [];
    }
    if (kademe === 2) {
      if (renkSayisi === 0 || renkSayisi >= 3) return [];
      return urun.renkler.filter((r) => !kullanilan.has(r));
    }
    if (kademe === 3) {
      if (renkSayisi < 3) return [];
      return urun.renkler.filter((r) => !kullanilan.has(r));
    }
    return urun.renkler.filter((r) => {
      const mevcut = kalemHaritasi.get(`${urun.id}::${r}`);
      return !mevcut || mevcut.seri < 99;
    });
  };

  for (let adim = 0; adim < azamiAdim && kalan >= enKucukSeri; adim += 1) {
    const tumUygunKullanildi = kullanilanUrunler.size >= uygunUrunler.length;
    const izinliKademeler = tumUygunKullanildi ? [1, 2, 3, 4] : [1, 2, 3];
    const sonAdimMi = kalan < enKucukSeri * 2;

    const uygunGruplar = [];
    for (const grup of grupUrunleri) {
      const sigan = grup.urunler.filter((u) => seriParca(u) <= kalan);
      if (sigan.length === 0) continue;

      let secilenKademe = 0;
      let adaylar = [];
      for (const kademe of izinliKademeler) {
        const kademeAday = [];
        for (const u of sigan) {
          const renkler = adayRenkler(u, kademe);
          if (renkler.length > 0) {
            kademeAday.push({ urun: u, renkler });
          }
        }
        if (kademeAday.length > 0) {
          secilenKademe = kademe;
          adaylar = kademeAday;
          break;
        }
      }

      if (adaylar.length > 0) {
        uygunGruplar.push({ grup, kademe: secilenKademe, adaylar });
      }
    }

    if (uygunGruplar.length === 0) break;

    let havuzGruplar = uygunGruplar;
    if (sonAdimMi) {
      let enYakinParca = 0;
      for (const ug of uygunGruplar) {
        for (const a of ug.adaylar) {
          const p = seriParca(a.urun);
          if (p > enYakinParca) enYakinParca = p;
        }
      }
      havuzGruplar = uygunGruplar
        .map((ug) => ({
          ...ug,
          adaylar: ug.adaylar.filter((a) => seriParca(a.urun) === enYakinParca),
        }))
        .filter((ug) => ug.adaylar.length > 0);
    } else {
      const hasT12 = uygunGruplar.some((ug) => ug.kademe <= 2);
      if (hasT12) {
        havuzGruplar = uygunGruplar.filter((ug) => ug.kademe <= 2);
      }
    }

    const secilenGrup = agirlikliSec(
      havuzGruplar,
      (ug) => {
        const mevcutOran = toplamParca > 0 ? ug.grup.parca / toplamParca : 0;
        const acik = Math.max(0, ug.grup.agirlik - mevcutOran);
        return ug.grup.agirlik * (1 + acik * 2.5);
      },
      rasgele
    );

    const secilenAday =
      secilenGrup.adaylar[Math.floor(rasgele() * secilenGrup.adaylar.length)];
    const secilenRenk = agirlikliSec(
      secilenAday.renkler,
      (r) => (TEMEL_RENKLER.has(r) ? 2 : 1),
      rasgele
    );

    const urun = secilenAday.urun;
    const p = seriParca(urun);
    const anahtar = `${urun.id}::${secilenRenk}`;

    kullanilanUrunler.add(urun.id);
    let renkSet = urunRenkleri.get(urun.id);
    if (!renkSet) {
      renkSet = new Set();
      urunRenkleri.set(urun.id, renkSet);
    }
    renkSet.add(secilenRenk);

    const mevcut = kalemHaritasi.get(anahtar);
    if (mevcut) {
      mevcut.seri += 1;
    } else {
      const yeniKalem = { id: urun.id, renk: secilenRenk, seri: 1 };
      kalemHaritasi.set(anahtar, yeniKalem);
      koli.push(yeniKalem);
    }

    secilenGrup.grup.parca += p;
    toplamParca += p;
    kalan -= p;
  }

  return { koli, parca: toplamParca };
}
