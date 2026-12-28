// Marka ve iletişim yapılandırması — yeni müşteri kurulumu tek dosyadan yapılır.

export const MARKA = {
  ad: 'NCD Collection',
  kisaAd: 'NCD',
  fisOnEk: 'NCD',
  siteAdresi: 'https://ncd-collection.vercel.app/',
  telefon: '905444877334',
  telefonYazi: '0544 487 73 34',
  whatsapp: 'https://wa.me/905444877334',
  telegram: 'https://t.me/ncdtoptan',
  instagram: 'https://www.instagram.com/ncdtekstil/',
  adres: {
    sokak: 'Beştelsiz Mah. 110. Sk. No: 12 B',
    ilce: 'Zeytinburnu',
    il: 'İstanbul',
    postaKodu: '34034',
    ulke: 'TR',
  },
  harita:
    'https://www.google.com/maps/search/?api=1&query=Be%C5%9Ftelsiz%20Mah.%20110.%20Sk.%20No%2012%20B%20Zeytinburnu%20%C4%B0stanbul',
  aciklama:
    "Zeytinburnu'ndaki kadın giyim toptancısı NCD Collection. %URUN_SAYISI% model; bluz, body, takım, pantolon ve tayt. Rengi ve seriyi seçin, fişinizi WhatsApp'tan gönderin.",
  sloganlar: {
    tr: 'Kadın giyimde seri seri toptan',
    en: "Women's wholesale apparel by size run",
    ru: 'Женская одежда оптом сериями',
    ar: 'ملابس نسائية بالجملة بالسيري',
  },
  minimumSeri: 1,
  atolye: false,
  renkler: {
    marka: '#6A1530',
    etiket: '#C9A87C',
  },
  yasal: {
    unvan: '',
    mersis: '',
    vergiNo: '',
    kep: '',
    eposta: '',
  },
  siparisWebhook: '',
};

export default MARKA;
