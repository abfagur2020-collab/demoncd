// Ürün sayfasındaki iç bağlantılara geçerli kaynak parametresini (?k=ig|tg|wa) taşır.
(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  var arama = window.location && window.location.search ? window.location.search : '';
  if (!arama) return;

  var parametreler;
  try {
    parametreler = new URLSearchParams(arama);
  } catch {
    return;
  }

  var kaynak = parametreler.get('k');
  if (kaynak !== 'ig' && kaynak !== 'tg' && kaynak !== 'wa') return;

  var baglantilar = document.querySelectorAll('a[href]');
  for (var i = 0; i < baglantilar.length; i += 1) {
    var baglanti = baglantilar[i];
    var ham = baglanti.getAttribute('href');
    if (!ham || /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(ham)) continue;

    var diyez = ham.indexOf('#');
    if (diyez >= 0) {
      var yolKismi = ham.slice(0, diyez);
      var kancaKismi = ham.slice(diyez + 1);
      if (/(?:^|[?&])k=/.test(kancaKismi)) continue;
      var kancaAyirici = kancaKismi.indexOf('?') >= 0 ? '&' : '?';
      baglanti.setAttribute('href', yolKismi + '#' + kancaKismi + kancaAyirici + 'k=' + kaynak);
    } else {
      if (/(?:[?&])k=/.test(ham)) continue;
      var sorguAyirici = ham.indexOf('?') >= 0 ? '&' : '?';
      baglanti.setAttribute('href', ham + sorguAyirici + 'k=' + kaynak);
    }
  }
})();
