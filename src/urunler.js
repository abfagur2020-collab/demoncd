// Kod, renk ve seri bilgileri t.me/ncdtoptan kanalındaki ürün görsellerinden okundu (Aralık 2026).
// `seri` bir serideki beden dağılımıdır: görseldeki "SS MM LL" = 2 S, 2 M, 2 L = 6 parça.

import ekUrunlerVeri from './veri/ek-urunler.json' with { type: 'json' };
import durumVeri from './veri/durum.json' with { type: 'json' };

export const RENKLER = {
  siyah: { ad: 'Siyah', hex: '#101114' },
  beyaz: { ad: 'Beyaz', hex: '#F3F1ED' },
  ekru: { ad: 'Ekru', hex: '#EFECE3' },
  kemik: { ad: 'Kemik', hex: '#E2D6BF' },
  tas: { ad: 'Taş', hex: '#C4B6A4' },
  bej: { ad: 'Bej', hex: '#D2BE9F' },
  camel: { ad: 'Camel', hex: '#AC9363' },
  kahve: { ad: 'Kahve', hex: '#3A221A' },
  bordo: { ad: 'Bordo', hex: '#591024' },
  kirmizi: { ad: 'Kırmızı', hex: '#A6111B' },
  lacivert: { ad: 'Lacivert', hex: '#141D3B' },
  mavi: { ad: 'Mavi', hex: '#7398C9' },
  indigo: { ad: 'İndigo', hex: '#3C4B72' },
  yesil: { ad: 'Yeşil', hex: '#194D33' },
  grimelanj: { ad: 'Gri melanj', hex: '#BEC0C6' },
  gri: { ad: 'Gri', hex: '#8B8D93' },
  antrasit: { ad: 'Antrasit', hex: '#3A3C42' },
  'haki-kahve': { ad: 'Haki / kahve', hex: '#7D8659', hex2: '#3A221A' },
  'krem-kahve': { ad: 'Krem / kahve', hex: '#EFE2B4', hex2: '#3A221A' },
  'pembe-bordo': { ad: 'Pembe / bordo', hex: '#E08FB2', hex2: '#4A1624' },
  'kirmizi-pembe': { ad: 'Kırmızı / pembe', hex: '#C21F35', hex2: '#F0A9BF' },
  'lacivert-kirmizi': { ad: 'Lacivert / kırmızı', hex: '#141D3B', hex2: '#A31C2E' },
  'mavi-kahve': { ad: 'Mavi / kahve', hex: '#9DB9D9', hex2: '#3A221A' },
  'lacivert-beyaz': { ad: 'Lacivert / beyaz', hex: '#141D3B', hex2: '#F1EFEB' },
  'haki-siyah': { ad: 'Haki / siyah', hex: '#5F6B34', hex2: '#101114' },
  'kirmizi-lacivert': { ad: 'Kırmızı / lacivert', hex: '#A81A3A', hex2: '#141D3B' },
  'fusya-siyah': { ad: 'Fuşya / siyah', hex: '#96184A', hex2: '#1B161B' },
  'krem-siyah': { ad: 'Krem / siyah', hex: '#EDE5D3', hex2: '#221815' },
  'kirmizi-beyaz': { ad: 'Kırmızı / beyaz', hex: '#C0202B', hex2: '#F1EFEB' },
  'bordo-lacivert': { ad: 'Bordo / lacivert', hex: '#8E1744', hex2: '#141D3B' },
  'pembe-siyah': { ad: 'Pembe / siyah', hex: '#CF6F93', hex2: '#2A1B22' },
  'mavi-lacivert': { ad: 'Mavi / lacivert', hex: '#6C8FC7', hex2: '#141D3B' },
  'sari-siyah': { ad: 'Sarı / siyah', hex: '#E9DA8C', hex2: '#2A2620' },
  'haki-koyu': { ad: 'Haki / koyu haki', hex: '#75714A', hex2: '#35351F' },
  'fusya-pembe': { ad: 'Fuşya / pembe', hex: '#C21F54', hex2: '#F0A3BD' },
};

export const OZELLIK_ETIKETLERI = {
  'parmak-gecmeli': 'Parmak geçmeli',
  'beyaz-yaka-biye': 'Beyaz yaka biye',
  roba: 'Robalı',
  buzgu: 'Yan büzgü',
  'beyaz-garni': 'Beyaz garni',
  'kapakli-gogus-cep': 'Kapaklı göğüs cep',
  fermuar: 'Fermuarlı',
  'yarim-fermuar': 'Yarım fermuar',
  kapuson: 'Kapüşonlu',
  'kanguru-cep': 'Kanguru cep',
  'tas-kanat-sirt': 'Sırt taş kanat',
  kordon: 'Kordonlu',
  'altin-kordon': 'Altın uçlu kordon',
  'kumas-bagcik': 'Kumaş bağcık',
  cep: 'Yan cepli',
  'biyeli-cep': 'Biyeli cep',
  'arka-cep': 'Arka cep',
  cima: 'Önü çımalı',
  pile: 'Önü pileli',
  stoper: 'Paça stoperli',
  'ribana-manset': 'Ribana manşet',
  'leopar-baski': 'Tonal leopar baskı',
  'cift-beyaz-serit': 'Çift beyaz şerit',
  'katlamali-bel': 'Katlamalı bel',
  'sardonlu-ic': 'Şardonlu iç',
  oversize: 'Rahat / oversize',
  'kisa-kesim': 'Kısa kesim',
};

const SML2 = { S: 2, M: 2, L: 2 };
const SMLX2 = { S: 2, M: 2, L: 2, XL: 2 };
const SML1 = { S: 1, M: 1, L: 1 };
const S1M2L2X1 = { S: 1, M: 2, L: 2, XL: 1 };
const S2M2L1X1 = { S: 2, M: 2, L: 1, XL: 1 };
const M1L2X2XX1 = { M: 1, L: 2, XL: 2, '2XL': 1 };
const BUZZY = ['siyah', 'beyaz', 'lacivert', 'bordo', 'kahve', 'tas'];

export const KATEGORILER = [
  { id: 'body', ad: 'Body' },
  { id: 'ust', ad: 'Bluz ve üst' },
  { id: 'alt', ad: 'Pantolon' },
  { id: 'esofman', ad: 'Eşofman' },
  { id: 'tayt', ad: 'Tayt' },
  { id: 'takim', ad: 'Takım' },
  { id: 'battal', ad: 'Büyük beden' },
];

function urunDurum(kod) {
  if (!durumVeri || typeof durumVeri !== 'object') return '';
  return Object.hasOwn(durumVeri, kod) && durumVeri[kod] === 'tukendi' ? 'tukendi' : '';
}

const u = (kod, post, kategori, ad, renkler, seri, ek = {}) => ({
  id: `k${kod}`,
  kod,
  ad,
  kisa: ad,
  kategori,
  renkler,
  seri,
  foto: `${post}`,
  kanal: `https://t.me/ncdtoptan/${post}`,
  durum: urunDurum(kod),
  ...ek,
});

export const TEMEL_KATALOG = [
  u('1001-1', 4199, 'ust', 'Yanı büzgülü uzun kol bluz', ['bordo', 'siyah', 'beyaz', 'kirmizi', 'kahve', 'lacivert'], SML2, {
    id: 'bluz',
    kisa: 'Büzgülü bluz',
    tur: 'ust',
    model: 'bluz',
    aciklama: 'Modal kumaş, yumuşak kayık yaka, yan dikişte büzgü ve geniş İspanyol kol.',
    detay: { yaka: 'kayik', kol: 'ispanyol-kol', bel: null, paca: null, kumas: 'modal', cizgi: 'yok', ozellik: ['buzgu'] },
  }),
  u('330', 4231, 'body', 'Sıfır kol balıkçı yaka body', ['siyah', 'beyaz', 'kahve', 'tas', 'bordo', 'lacivert'], SMLX2, {
    id: 'body',
    kisa: 'Sıfır kol body',
    tur: 'ust',
    model: 'body',
    aciklama: 'İnce fitilli buzzy kumaş, kolsuz kesim ve dik balıkçı yaka.',
    detay: { yaka: 'balikci', kol: 'sifir-kol', bel: null, paca: null, kumas: 'buzzy', cizgi: 'yok', ozellik: [] },
  }),
  u('302', 4185, 'body', 'Parmak geçmeli bisiklet yaka body', BUZZY, SMLX2, {
    id: 'uzunkol',
    kisa: 'Bisiklet yaka body',
    tur: 'ust',
    model: 'uzunkol',
    aciklama: 'İnce fitilli buzzy kumaş, bisiklet yaka ve parmak geçmeli uzun kol.',
    detay: { yaka: 'bisiklet', kol: 'uzun', bel: null, paca: null, kumas: 'buzzy', cizgi: 'yok', ozellik: ['parmak-gecmeli'] },
  }),
  u('302-1', 4179, 'body', 'Çizgili bisiklet yaka body', ['lacivert', 'gri', 'kahve', 'siyah'], SMLX2, {
    id: 'cizgili',
    kisa: 'Çizgili body',
    tur: 'ust',
    model: 'uzunkol',
    desen: 'cizgili',
    aciklama: 'İnce fitilli buzzy kumaş, orta genişlikte çizgili ve parmak geçmeli bisiklet yaka body.',
    detay: { yaka: 'bisiklet', kol: 'uzun', bel: null, paca: null, kumas: 'buzzy', cizgi: 'orta', ozellik: ['parmak-gecmeli'] },
  }),
  u('316', 4204, 'ust', 'Panda kumaş fermuarlı mont', ['grimelanj', 'siyah'], { S: 1, M: 1, L: 1, XL: 1 }, {
    id: 'fermuarli',
    kisa: 'Fermuarlı mont',
    tur: 'ust',
    model: 'fermuarli',
    aciklama: 'Panda kumaş, dik yaka kısa kesim, önü fermuarlı ve çift kapaklı göğüs cepli mont.',
    detay: { yaka: 'dik', kol: 'uzun', bel: null, paca: null, kumas: 'panda', cizgi: 'yok', ozellik: ['fermuar', 'kapakli-gogus-cep', 'ribana-manset', 'oversize', 'kisa-kesim'] },
  }),
  u('075', 4211, 'alt', 'Modal bol paça palazzo pantolon', ['siyah', 'kahve', 'lacivert', 'grimelanj'], S1M2L2X1, {
    id: 'palazzo',
    kisa: 'Palazzo',
    tur: 'alt',
    model: 'palazzo',
    aciklama: 'Modal kumaş, çok kanallı lastikli kordonlu bel ve yan cepli bol palazzo paça.',
    detay: { yaka: null, kol: null, bel: 'kordonlu', paca: 'palazzo', kumas: 'modal', cizgi: 'yok', ozellik: ['kordon', 'cep'] },
  }),
  u('323', 4194, 'alt', 'Modal yürüyüş pantolon', ['siyah', 'lacivert', 'antrasit', 'kahve'], { S: 1, M: 2, L: 2, XL: 2 }, {
    id: 'yuruyus',
    kisa: 'Yürüyüş pantolon',
    tur: 'alt',
    model: 'yuruyus',
    aciklama: 'Modal kumaş, cepsiz düz yüksek kemer bel ve düz inen rahat paça.',
    detay: { yaka: null, kol: null, bel: 'yuksek-kemer', paca: 'duz', kumas: 'modal', cizgi: 'yok', ozellik: [] },
  }),
  u('077', 4219, 'esofman', 'Modal balon paça eşofman altı', ['grimelanj', 'tas', 'lacivert', 'kahve', 'bordo', 'siyah'], S2M2L1X1, {
    id: 'balon',
    kisa: 'Balon paça',
    tur: 'alt',
    model: 'balon',
    aciklama: 'Modal kumaş, kordonlu bel, önü çımalı, yan cepli ve ribana manşetli balon paça.',
    detay: { yaka: null, kol: null, bel: 'kordonlu', paca: 'balon-manset', kumas: 'modal', cizgi: 'yok', ozellik: ['kordon', 'cima', 'cep', 'ribana-manset'] },
  }),
  u('324', 4220, 'tayt', 'Kore kumaş İspanyol paça tayt', ['siyah', 'kahve', 'lacivert'], { M: 2, L: 2, XL: 1, '2XL': 1 }, {
    id: 'ispanyol',
    kisa: 'İspanyol paça',
    tur: 'alt',
    model: 'ispanyol',
    aciklama: 'Toparlayıcı Kore kumaş, düz yüksek kemer bel ve dizden açılan İspanyol paça tayt.',
    detay: { yaka: null, kol: null, bel: 'yuksek-kemer', paca: 'ispanyol', kumas: 'kore', cizgi: 'yok', ozellik: [] },
  }),
  u('300', 4181, 'body', 'Parmak geçmeli sandık yaka body', BUZZY, SMLX2, {
    aciklama: 'İnce fitilli buzzy kumaş, derin sandık yaka ve parmak geçmeli uzun kol.',
    detay: { yaka: 'sandik', kol: 'uzun', bel: null, paca: null, kumas: 'buzzy', cizgi: 'yok', ozellik: ['parmak-gecmeli'] },
  }),
  u('301', 4186, 'body', 'Parmak geçmeli balıkçı yaka body', BUZZY, SMLX2, {
    aciklama: 'İnce fitilli buzzy kumaş, katlamalı dik balıkçı yaka ve parmak geçmeli uzun kol.',
    detay: { yaka: 'balikci', kol: 'uzun', bel: null, paca: null, kumas: 'buzzy', cizgi: 'yok', ozellik: ['parmak-gecmeli'] },
  }),
  u('303', 4184, 'body', 'Parmak geçmeli kayık yaka body', BUZZY, SMLX2, {
    aciklama: 'İnce fitilli buzzy kumaş, geniş kayık yaka ve parmak geçmeli uzun kol.',
    detay: { yaka: 'kayik', kol: 'uzun', bel: null, paca: null, kumas: 'buzzy', cizgi: 'yok', ozellik: ['parmak-gecmeli'] },
  }),
  u('304', 4182, 'body', 'Parmak geçmeli V yaka body', BUZZY, SMLX2, {
    aciklama: 'İnce fitilli buzzy kumaş, temiz V yaka ve parmak geçmeli uzun kol.',
    detay: { yaka: 'v-yaka', kol: 'uzun', bel: null, paca: null, kumas: 'buzzy', cizgi: 'yok', ozellik: ['parmak-gecmeli'] },
  }),
  u('305', 4183, 'body', 'Parmak geçmeli yarım balıkçı yaka body', BUZZY, SMLX2, {
    aciklama: 'İnce fitilli buzzy kumaş, kısa dik yarım balıkçı yaka ve parmak geçmeli uzun kol.',
    detay: { yaka: 'yarim-balikci', kol: 'uzun', bel: null, paca: null, kumas: 'buzzy', cizgi: 'yok', ozellik: ['parmak-gecmeli'] },
  }),
  u('300-1', 4200, 'body', 'Çizgili kare yaka body', ['bordo', 'kahve', 'lacivert', 'siyah', 'gri'], SMLX2, {
    desen: 'cizgili',
    aciklama: 'İnce fitilli buzzy kumaş, çizgili derin kare yaka ve parmak geçmeli uzun kol.',
    detay: { yaka: 'sandik', kol: 'uzun', bel: null, paca: null, kumas: 'buzzy', cizgi: 'orta', ozellik: ['parmak-gecmeli'] },
  }),
  u('301-1', 4178, 'body', 'Çizgili balıkçı yaka body', ['lacivert', 'kahve', 'siyah', 'gri'], SMLX2, {
    desen: 'cizgili',
    aciklama: 'İnce fitilli buzzy kumaş, çizgili yüksek balıkçı yaka ve parmak geçmeli uzun kol.',
    detay: { yaka: 'balikci', kol: 'uzun', bel: null, paca: null, kumas: 'buzzy', cizgi: 'orta', ozellik: ['parmak-gecmeli'] },
  }),
  u('303-1', 4180, 'body', 'Çizgili kayık yaka body', ['lacivert', 'gri', 'kahve', 'siyah'], SMLX2, {
    desen: 'cizgili',
    aciklama: 'İnce fitilli buzzy kumaş, çizgili geniş kayık yaka ve parmak geçmeli uzun kol.',
    detay: { yaka: 'kayik', kol: 'uzun', bel: null, paca: null, kumas: 'buzzy', cizgi: 'orta', ozellik: ['parmak-gecmeli'] },
  }),
  u('304-1', 4201, 'body', 'Çizgili V yaka body', ['bordo', 'kahve', 'siyah', 'lacivert', 'gri'], SMLX2, {
    desen: 'cizgili',
    aciklama: 'İnce fitilli buzzy kumaş, çizgili V yaka ve parmak geçmeli uzun kol.',
    detay: { yaka: 'v-yaka', kol: 'uzun', bel: null, paca: null, kumas: 'buzzy', cizgi: 'orta', ozellik: ['parmak-gecmeli'] },
  }),
  u('1010-2', 4160, 'body', 'İnce çizgili parmak geçmeli body', ['lacivert', 'kirmizi', 'gri', 'kahve', 'mavi', 'siyah'], SML2, {
    desen: 'cizgili',
    aciklama: 'İnce çizgili buzzy kumaş, kontrast beyaz ribana yaka biyesi ve parmak geçmeli kol.',
    detay: { yaka: 'bisiklet', kol: 'uzun', bel: null, paca: null, kumas: 'buzzy', cizgi: 'ince', ozellik: ['parmak-gecmeli', 'beyaz-yaka-biye'] },
  }),
  u('1015', 4228, 'body', 'Robalı uzun kol body', ['kirmizi', 'siyah', 'beyaz', 'kahve', 'lacivert'], SML2, {
    aciklama: 'Modal kumaş, göğüste köşeli roba dikişli ve düz manşetli uzun kol body.',
    detay: { yaka: 'roba', kol: 'uzun', bel: null, paca: null, kumas: 'modal', cizgi: 'yok', ozellik: ['roba'] },
  }),
  u('1017-2', 4222, 'body', 'İspanyol kol çizgili body', ['lacivert', 'bordo', 'gri', 'kahve', 'kirmizi', 'siyah', 'indigo'], SML2, {
    desen: 'cizgili',
    aciklama: 'Vücuda oturan modal kumaş, orta çizgili bisiklet yaka ve geniş İspanyol kol.',
    detay: { yaka: 'bisiklet', kol: 'ispanyol-kol', bel: null, paca: null, kumas: 'modal', cizgi: 'orta', ozellik: [] },
  }),
  u('1002-1', 4216, 'ust', 'Uzun kol salaş bluz', ['siyah', 'beyaz', 'lacivert', 'grimelanj', 'bordo', 'kahve', 'tas'], SML2, {
    aciklama: 'İnce fitilli buzzy kumaş, bisiklet yaka rahat kesim ve geniş uzun kollu salaş bluz.',
    detay: { yaka: 'bisiklet', kol: 'genis-uzun', bel: null, paca: null, kumas: 'buzzy', cizgi: 'yok', ozellik: ['oversize'] },
  }),
  u('1002-2', 4150, 'ust', 'Çizgili oversize uzun kol tişört', ['lacivert', 'kahve', 'siyah', 'kirmizi', 'yesil'], SML2, {
    desen: 'cizgili',
    aciklama: 'Pamuklu örme kumaş, orta çizgili düşük omuz oversize kesim uzun kol tişört.',
    detay: { yaka: 'bisiklet', kol: 'genis-uzun', bel: null, paca: null, kumas: 'pamuk', cizgi: 'orta', ozellik: ['oversize'] },
  }),
  u('1002-3', 4221, 'ust', 'Renkli kalın çizgili tişört', ['haki-kahve', 'krem-kahve', 'pembe-bordo', 'kirmizi-pembe', 'lacivert-kirmizi', 'mavi-kahve'], SML2, {
    aciklama: 'Pamuklu örme kumaş, iki renkli kalın çizgili düşük omuz rahat kesim tişört.',
    detay: { yaka: 'bisiklet', kol: 'genis-uzun', bel: null, paca: null, kumas: 'pamuk', cizgi: 'kalin', ozellik: ['oversize'] },
  }),
  u('1002-4', 4188, 'ust', 'İnce çizgili uzun kol tişört', ['lacivert-beyaz', 'haki-siyah', 'kirmizi-lacivert', 'fusya-siyah', 'krem-siyah', 'kirmizi-beyaz'], SML2, {
    aciklama: 'Pamuklu örme kumaş, iki renkli ince çizgili ve koyu biye yakalı uzun kol tişört.',
    detay: { yaka: 'bisiklet', kol: 'uzun', bel: null, paca: null, kumas: 'pamuk', cizgi: 'ince', ozellik: [] },
  }),
  u('1008-1', 4202, 'ust', 'Çizgili kayık yaka geniş kol bluz', ['bordo-lacivert', 'pembe-siyah', 'mavi-lacivert', 'sari-siyah', 'lacivert-beyaz', 'kirmizi-beyaz', 'haki-koyu', 'fusya-pembe'], SML2, {
    aciklama: 'Pamuklu örme kumaş, iki renkli çizgili geniş kayık yaka ve volanlı geniş kol bluz.',
    detay: { yaka: 'kayik', kol: 'ispanyol-kol', bel: null, paca: null, kumas: 'pamuk', cizgi: 'orta', ozellik: ['oversize'] },
  }),
  u('326', 4165, 'ust', 'Bisiklet yaka yumoş bluz', ['siyah', 'kahve', 'bej', 'gri'], SML2, {
    aciklama: 'Yumoş tüylü kısa kesim, alt kenarda beyaz ribana garni ve yan ip büzgü detayı.',
    detay: { yaka: 'bisiklet', kol: 'uzun', bel: null, paca: null, kumas: 'yumos', cizgi: 'yok', ozellik: ['kisa-kesim', 'beyaz-garni', 'buzgu'] },
  }),
  u('0214', 4214, 'ust', 'Taş kanatlı üç iplik kapüşonlu sweat', ['beyaz', 'kirmizi', 'antrasit', 'grimelanj', 'kahve', 'siyah', 'bordo'], SML2, {
    foto2: '4214-1',
    aciklama: 'Şardonsuz üç iplik oversize kapüşonlu sweat; önde kanguru cep, sırtta taş kanat baskısı.',
    detay: { yaka: 'kapuson', kol: 'uzun', bel: null, paca: null, kumas: 'uc-iplik', cizgi: 'yok', ozellik: ['kapuson', 'kordon', 'kanguru-cep', 'tas-kanat-sirt', 'ribana-manset', 'oversize'] },
  }),
  u('073', 4212, 'alt', 'Önü çımalı bol paça pantolon', ['siyah', 'kahve', 'lacivert', 'antrasit'], S1M2L2X1, {
    aciklama: 'Modal kumaş, düz yüksek kemer bel ve paça boyunca belirgin ön çıma dikişli palazzo.',
    detay: { yaka: null, kol: null, bel: 'yuksek-kemer', paca: 'palazzo', kumas: 'modal', cizgi: 'yok', ozellik: ['cima'] },
  }),
  u('026', 4229, 'alt', 'Selanik bol paça palazzo pantolon', ['siyah', 'bej', 'bordo', 'kahve'], S1M2L2X1, {
    aciklama: 'Dikey fitilli selanik kumaş, kumaş bağcıklı bel ve yan cepli geniş palazzo paça.',
    detay: { yaka: null, kol: null, bel: 'kordonlu', paca: 'palazzo', kumas: 'selanik', cizgi: 'yok', ozellik: ['kumas-bagcik', 'cep'] },
  }),
  u('312', 4162, 'alt', 'Bol paça toparlayıcı pantolon', ['siyah', 'lacivert', 'kahve'], M1L2X2XX1, {
    aciklama: 'Toparlayıcı Kore kumaş, ekstra yüksek düz kemer bel ve geniş dökümlü palazzo paça.',
    detay: { yaka: null, kol: null, bel: 'yuksek-kemer', paca: 'palazzo', kumas: 'kore', cizgi: 'yok', ozellik: [] },
  }),
  u('313', 4196, 'alt', 'Yüksek bel yürüyüş pantolon', ['siyah', 'kahve', 'lacivert'], M1L2X2XX1, {
    aciklama: 'Toparlayıcı Kore kumaş, çift dikişli yüksek kemer bel ve düz kesim paça.',
    detay: { yaka: null, kol: null, bel: 'yuksek-kemer', paca: 'duz', kumas: 'kore', cizgi: 'yok', ozellik: [] },
  }),
  u('314', 4225, 'alt', 'Beli katlamalı İspanyol pantolon', ['siyah', 'lacivert', 'kahve', 'bej'], M1L2X2XX1, {
    aciklama: 'Toparlayıcı Kore kumaş, çift katlı katlamalı bel bandı ve açılan İspanyol paça.',
    detay: { yaka: null, kol: null, bel: 'katlamali-bel', paca: 'ispanyol', kumas: 'kore', cizgi: 'yok', ozellik: ['katlamali-bel'] },
  }),
  u('317', 4157, 'alt', 'İnci çelik İspanyol pantolon', ['siyah'], S1M2L2X1, {
    aciklama: 'Sıkı dokulu inci çelik kumaş, düz yüksek bel ve dizden belirgin açılan İspanyol paça.',
    detay: { yaka: null, kol: null, bel: 'yuksek-kemer', paca: 'ispanyol', kumas: 'inci-celik', cizgi: 'yok', ozellik: [] },
  }),
  u('319', 4169, 'alt', 'İnci çelik çımalı bol paça pantolon', ['siyah'], M1L2X2XX1, {
    aciklama: 'Sıkı dokulu inci çelik kumaş, düz yüksek bel ve keskin ön çıma dikişli palazzo.',
    detay: { yaka: null, kol: null, bel: 'yuksek-kemer', paca: 'palazzo', kumas: 'inci-celik', cizgi: 'yok', ozellik: ['cima'] },
  }),
  u('09305', 4149, 'alt', 'İspanyol paça pantolon', ['grimelanj'], { M: 2, L: 2, XL: 1, '2XL': 1 }, {
    aciklama: 'Açık gri melanj modal kumaş, geniş düz kemer bel ve belirgin İspanyol paça.',
    detay: { yaka: null, kol: null, bel: 'yuksek-kemer', paca: 'ispanyol', kumas: 'modal', cizgi: 'yok', ozellik: [] },
  }),
  u('3077', 4207, 'alt', 'Selanik balon pantolon', ['siyah', 'kahve', 'lacivert', 'kemik', 'ekru'], S2M2L1X1, {
    aciklama: 'Dikey fitilli selanik kumaş, altın uçlu kordon, ön çıma dikişi ve yan cepli balon paça.',
    detay: { yaka: null, kol: null, bel: 'kordonlu', paca: 'balon', kumas: 'selanik', cizgi: 'yok', ozellik: ['altin-kordon', 'cima', 'cep'] },
  }),
  u('075-1', 4197, 'esofman', 'Modal şardonlu bol paça eşofman', ['siyah', 'grimelanj', 'kahve', 'lacivert', 'bordo'], S1M2L2X1, {
    aciklama: 'İçi şardonlu sıcak modal kumaş, kordonlu lastikli bel ve yan cepli bol palazzo paça.',
    detay: { yaka: null, kol: null, bel: 'kordonlu', paca: 'palazzo', kumas: 'sardonlu', cizgi: 'yok', ozellik: ['kordon', 'cep', 'sardonlu-ic'] },
  }),
  u('086', 4161, 'esofman', 'Önü pileli modal eşofman', ['siyah', 'bej', 'bordo', 'lacivert', 'kahve', 'grimelanj'], SML2, {
    aciklama: 'Modal kumaş, kordonsuz düz yüksek bel, çift ön pile ve yan cepli bol paça.',
    detay: { yaka: null, kol: null, bel: 'duz', paca: 'palazzo', kumas: 'modal', cizgi: 'yok', ozellik: ['pile', 'cep'] },
  }),
  u('201', 4203, 'esofman', 'Paçası stoperli bol eşofman', ['kahve', 'grimelanj', 'siyah'], SML2, {
    aciklama: 'Üç iplik kumaş, metal uçlu kordonlu bel, yan cep ve bilekte ayarlanabilir stoperli paça.',
    detay: { yaka: null, kol: null, bel: 'kordonlu', paca: 'stoperli', kumas: 'uc-iplik', cizgi: 'yok', ozellik: ['kordon', 'cep', 'stoper'] },
  }),
  u('202', 4233, 'esofman', 'Beli katlamalı cepli eşofman', ['siyah', 'kahve', 'antrasit', 'grimelanj'], SML2, {
    aciklama: 'Şardonsuz üç iplik, yüksek katlamalı bel altında kordon, biyeli cep ve paça stoperi.',
    detay: { yaka: null, kol: null, bel: 'katlamali-kordonlu', paca: 'stoperli', kumas: 'uc-iplik', cizgi: 'yok', ozellik: ['katlamali-bel', 'kordon', 'biyeli-cep', 'stoper'] },
  }),
  u('203', 4217, 'esofman', 'Üç iplik pileli bol paça eşofman', ['grimelanj', 'siyah', 'kahve', 'antrasit'], { XS: 1, S: 2, M: 2, L: 1 }, {
    aciklama: 'Şardonsuz üç iplik, kordonlu bel, ön pile detayı, yan cep ve paça stoperi.',
    detay: { yaka: null, kol: null, bel: 'kordonlu', paca: 'stoperli', kumas: 'uc-iplik', cizgi: 'yok', ozellik: ['kordon', 'pile', 'cep', 'stoper'] },
  }),
  u('315', 4198, 'esofman', 'Panda kumaş eşofman', ['siyah', 'grimelanj'], { S: 1, M: 1, L: 1, XL: 1 }, {
    aciklama: 'Panda kumaş, kordonlu bel, yan cep, sağ arka yama cep ve paça stoperi.',
    detay: { yaka: null, kol: null, bel: 'kordonlu', paca: 'stoperli', kumas: 'panda', cizgi: 'yok', ozellik: ['kordon', 'cep', 'arka-cep', 'stoper'] },
  }),
  u('051-1', 4176, 'tayt', 'Şardonlu İspanyol tayt', ['siyah', 'kahve', 'lacivert'], S2M2L1X1, {
    aciklama: 'İçi şardonlu sıcak kumaş, yüksek kemer bel ve dizden açılan İspanyol paça tayt.',
    detay: { yaka: null, kol: null, bel: 'yuksek-kemer', paca: 'ispanyol', kumas: 'sardonlu', cizgi: 'yok', ozellik: ['sardonlu-ic'] },
  }),
  u('321', 4187, 'tayt', 'İnci çelik yüksek kemerli tayt', ['siyah'], M1L2X2XX1, {
    aciklama: 'Sıkı dokulu mat inci çelik kumaş, ekstra yüksek toparlayıcı kemer ve dar paça tayt.',
    detay: { yaka: null, kol: null, bel: 'yuksek-kemer', paca: 'dar', kumas: 'inci-celik', cizgi: 'yok', ozellik: [] },
  }),
  u('1030', 4226, 'takim', 'Bisiklet yaka basic takım', ['siyah', 'kahve', 'tas', 'bordo', 'lacivert', 'grimelanj'], SML1, {
    aciklama: 'Üç iplik takım; ribana manşetli bisiklet yaka üst, kordonlu ve yan cepli bol paça alt.',
    detay: { yaka: 'bisiklet', kol: 'uzun', bel: 'kordonlu', paca: 'palazzo', kumas: 'uc-iplik', cizgi: 'yok', ozellik: ['kordon', 'cep', 'ribana-manset'] },
  }),
  u('1032', 4227, 'takim', 'Dik yaka fermuarlı takım', ['siyah', 'kahve', 'tas', 'bordo', 'lacivert', 'grimelanj'], SML1, {
    aciklama: 'Üç iplik takım; dik yaka yarım fermuarlı üst, kordonlu ve yan cepli bol paça alt.',
    detay: { yaka: 'dik', kol: 'uzun', bel: 'kordonlu', paca: 'palazzo', kumas: 'uc-iplik', cizgi: 'yok', ozellik: ['yarim-fermuar', 'kordon', 'cep', 'ribana-manset'] },
  }),
  u('1039', 4232, 'takim', 'Şeritli leopar fermuarlı takım', ['bordo', 'siyah', 'kahve', 'bej', 'lacivert'], SML1, {
    aciklama: 'Tonal leopar baskılı tam fermuarlı dik yaka takım; kol ve paçada çift beyaz şerit.',
    detay: { yaka: 'dik', kol: 'uzun', bel: 'kordonlu', paca: 'palazzo', kumas: 'leopar-jakar', cizgi: 'yok', ozellik: ['fermuar', 'leopar-baski', 'cift-beyaz-serit', 'cep', 'ribana-manset'] },
  }),
  u('3001', 4159, 'takim', 'Selanik garnili balon takım', ['camel', 'siyah', 'gri', 'antrasit', 'kahve', 'bordo', 'lacivert'], SML1, {
    aciklama: 'Selanik takım; beyaz garnili truvakar kol üst ve kordonlu, önü çımalı balon paça alt.',
    detay: { yaka: 'bisiklet', kol: 'uc-ceyrek', bel: 'kordonlu', paca: 'balon', kumas: 'selanik', cizgi: 'yok', ozellik: ['beyaz-garni', 'kordon', 'cima', 'cep', 'oversize'] },
  }),
  u('075-11', 4192, 'battal', 'Büyük beden modal palazzo pantolon', ['antrasit', 'kahve', 'lacivert', 'siyah', 'grimelanj'], { '2XL': 2, '3XL': 2, '4XL': 2 }, {
    foto2: '4195',
    aciklama: 'Büyük beden modal kumaş, altın uçlu kordonlu bel ve yan cepli geniş palazzo paça.',
    detay: { yaka: null, kol: null, bel: 'kordonlu', paca: 'palazzo', kumas: 'modal', cizgi: 'yok', ozellik: ['altin-kordon', 'cep'] },
  }),
  u('320', 4190, 'battal', 'İnci çelik büyük beden tayt', ['siyah'], { '3XL': 3, '4XL': 3, '5XL': 2 }, {
    aciklama: 'Büyük beden sıkı dokulu inci çelik kumaş, yüksek kemer bel ve dar paça tayt.',
    detay: { yaka: null, kol: null, bel: 'yuksek-kemer', paca: 'dar', kumas: 'inci-celik', cizgi: 'yok', ozellik: [] },
  }),
  u('329', 4208, 'battal', 'Kore şardonlu büyük beden tayt', ['siyah', 'kahve', 'lacivert', 'bordo'], { '2XL': 2, '3XL': 2, '4XL': 1, '5XL': 1 }, {
    aciklama: 'Büyük beden içi şardonlu Kore kumaş, yüksek kemer bel ve dar paça tayt.',
    detay: { yaka: null, kol: null, bel: 'yuksek-kemer', paca: 'dar', kumas: 'kore', cizgi: 'yok', ozellik: ['sardonlu-ic'] },
  }),
  u('03007', 4156, 'battal', 'Şardonlu büyük beden tayt', ['siyah', 'kahve', 'lacivert'], { '3XL': 2, '4XL': 2, '5XL': 1, '6XL': 1 }, {
    aciklama: 'Büyük beden içi şardonlu sıcak kumaş, yüksek kemer bel ve dar paça tayt.',
    detay: { yaka: null, kol: null, bel: 'yuksek-kemer', paca: 'dar', kumas: 'sardonlu', cizgi: 'yok', ozellik: ['sardonlu-ic'] },
  }),
  u('03036', 4155, 'battal', 'Şardonlu yüksek bel büyük beden tayt', ['siyah', 'kahve', 'lacivert'], { '3XL': 2, '4XL': 2, '5XL': 1, '6XL': 1 }, {
    aciklama: 'Büyük beden içi şardonlu mat kumaş, yüksek toparlayıcı bel ve dar paça tayt.',
    detay: { yaka: null, kol: null, bel: 'yuksek-kemer', paca: 'dar', kumas: 'sardonlu', cizgi: 'yok', ozellik: ['sardonlu-ic'] },
  }),
];

const temelKodlar = new Set(TEMEL_KATALOG.map((x) => x.kod.toLowerCase()));
const ekGorulenKodlar = new Set();

const EK = Array.isArray(ekUrunlerVeri)
  ? ekUrunlerVeri.reduce((liste, kayit) => {
      if (!kayit || typeof kayit !== 'object') return liste;
      const kod = typeof kayit.kod === 'string' ? kayit.kod.trim() : '';
      if (!kod) return liste;
      const kucukKod = kod.toLowerCase();
      if (temelKodlar.has(kucukKod) || ekGorulenKodlar.has(kucukKod)) return liste;
      ekGorulenKodlar.add(kucukKod);

      const ekAlan = {
        foto: typeof kayit.foto === 'string' && kayit.foto.trim() ? kayit.foto.trim() : kod,
        kanal: typeof kayit.kanal === 'string' ? kayit.kanal : '',
        aciklama: typeof kayit.aciklama === 'string' ? kayit.aciklama : '',
      };
      if (Array.isArray(kayit.kombin)) {
        ekAlan.kombin = kayit.kombin.filter((k) => typeof k === 'string');
      }
      if (kayit.detay && typeof kayit.detay === 'object') {
        ekAlan.detay = kayit.detay;
      }
      if (typeof kayit.eklenme === 'string' && kayit.eklenme.trim()) {
        ekAlan.eklenme = kayit.eklenme.trim();
      }
      liste.push(
        u(
          kod,
          ekAlan.foto,
          kayit.kategori,
          kayit.ad,
          Array.isArray(kayit.renkler) ? kayit.renkler : [],
          kayit.seri && typeof kayit.seri === 'object' ? kayit.seri : {},
          ekAlan
        )
      );
      return liste;
    }, [])
  : [];

/** Kanaldaki 54 ürün ve ek ürünler. `model` alanı olanlar 3D sahnede giydirilebilir. */
export const KATALOG = [...EK, ...TEMEL_KATALOG];

/** 3D sahnede ve denemede giydirilebilen ürünler. */
export const URUNLER = KATALOG.filter((x) => x.model);

export function urunBul(id) {
  if (typeof id !== 'string') return null;
  return KATALOG.find((x) => x.id === id) ?? null;
}

/** Ürünün `kombin` alanındaki kodlardan katalogda bulunanlar (kendisi ve tekrarlar hariç, en çok 4). */
export function kombinUrunleri(urun, katalog = KATALOG) {
  if (!Array.isArray(urun?.kombin)) return [];
  const kodlar = new Set(
    urun.kombin.filter((k) => typeof k === 'string').map((k) => k.trim().toLowerCase())
  );
  return [...kodlar]
    .map((kod) => katalog.find((x) => x.kod.toLowerCase() === kod))
    .filter((x) => x && x.kod !== urun.kod)
    .slice(0, 4);
}

export function renkBul(id) {
  if (typeof id !== 'string') return null;
  return Object.hasOwn(RENKLER, id) ? RENKLER[id] : null;
}
