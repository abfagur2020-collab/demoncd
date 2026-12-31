/* global window, document, setTimeout, clearTimeout */
// Yazdırılabilir katalog sayfasında tüm görselleri yükletip yazdırma penceresini açar.
(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  function tumGorseller() {
    if (typeof document.querySelectorAll === 'function') {
      return document.querySelectorAll('img');
    }
    return document.images || [];
  }

  function gorselleriEagerYap() {
    var gorseller = tumGorseller();
    for (var i = 0; i < gorseller.length; i += 1) {
      var g = gorseller[i];
      if (!g) continue;
      g.loading = 'eager';
      if (typeof g.setAttribute === 'function') {
        g.setAttribute('loading', 'eager');
      }
    }
    return gorseller;
  }

  if (typeof window.addEventListener === 'function') {
    window.addEventListener('beforeprint', gorselleriEagerYap);
    // Ctrl+P önizlemesi görsel inmesini beklemez; sayfa açıldıktan sonra kalan görseller arkadan iner
    window.addEventListener('load', gorselleriEagerYap);
  }

  var dugme = typeof document.getElementById === 'function' ? document.getElementById('liste-yazdir') : null;
  if (!dugme) return;

  dugme.hidden = false;
  if (typeof dugme.removeAttribute === 'function') {
    dugme.removeAttribute('hidden');
  }

  var hazirlaniyor = false;

  dugme.addEventListener('click', function () {
    if (hazirlaniyor) return;
    hazirlaniyor = true;

    var eskiMetin = dugme.textContent;
    dugme.textContent = 'Hazırlanıyor…';
    dugme.disabled = true;

    var gorseller = gorselleriEagerYap();
    var bekleyenler = [];
    for (var i = 0; i < gorseller.length; i += 1) {
      var g = gorseller[i];
      if (g && !g.complete && typeof g.addEventListener === 'function') {
        bekleyenler.push(g);
      }
    }

    var bitti = false;
    var zamanlayici = null;
    var temizleyiciler = [];

    function yazdirVeSifirla() {
      if (bitti) return;
      bitti = true;
      if (zamanlayici !== null) {
        clearTimeout(zamanlayici);
        zamanlayici = null;
      }
      for (var j = 0; j < temizleyiciler.length; j += 1) {
        temizleyiciler[j]();
      }
      temizleyiciler = [];
      try {
        if (typeof window.print === 'function') {
          window.print();
        }
      } finally {
        dugme.textContent = eskiMetin;
        dugme.disabled = false;
        hazirlaniyor = false;
      }
    }

    if (bekleyenler.length === 0) {
      yazdirVeSifirla();
      return;
    }

    var kalan = bekleyenler.length;
    function birGorselBitti() {
      kalan -= 1;
      if (kalan <= 0) {
        yazdirVeSifirla();
      }
    }

    for (var k = 0; k < bekleyenler.length; k += 1) {
      (function (gorsel) {
        var tamam = false;
        function dinleyici() {
          if (tamam) return;
          tamam = true;
          birGorselBitti();
        }
        gorsel.addEventListener('load', dinleyici);
        gorsel.addEventListener('error', dinleyici);
        temizleyiciler.push(function () {
          if (typeof gorsel.removeEventListener === 'function') {
            gorsel.removeEventListener('load', dinleyici);
            gorsel.removeEventListener('error', dinleyici);
          }
        });
      })(bekleyenler[k]);
    }

    zamanlayici = setTimeout(yazdirVeSifirla, 10000);
  });
})();
