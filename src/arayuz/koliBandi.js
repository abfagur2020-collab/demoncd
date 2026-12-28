const kuyruk = [];
let aktif = null;

function kapAl() {
  if (typeof document === 'undefined') return null;
  return document.getElementById('koli-bandi');
}

function kabiTemizle(kap) {
  while (kap.firstChild) {
    kap.removeChild(kap.firstChild);
  }
}

function sonrakiniGoster() {
  const kap = kapAl();
  if (!kap) {
    aktif = null;
    kuyruk.length = 0;
    return;
  }

  if (kuyruk.length === 0) {
    aktif = null;
    kabiTemizle(kap);
    kap.hidden = true;
    return;
  }

  const mevcut = kuyruk.shift();
  aktif = mevcut;
  kabiTemizle(kap);

  const ic = document.createElement('div');
  ic.className = 'koli-bandi-ic';

  const metinEl = document.createElement('p');
  metinEl.className = 'koli-bandi-metin';
  metinEl.textContent = String(mevcut.metin || '');
  ic.appendChild(metinEl);

  const eylemlerEl = document.createElement('div');
  eylemlerEl.className = 'koli-bandi-eylemler';

  for (const eylem of mevcut.eylemler) {
    if (!eylem || !eylem.ad) continue;
    const dugme = document.createElement('button');
    dugme.type = 'button';
    dugme.className = eylem.ana
      ? 'dugme dugme-ana koli-bandi-dugme'
      : 'dugme dugme-cizgi koli-bandi-dugme';
    dugme.textContent = String(eylem.ad);
    dugme.addEventListener('click', () => {
      try {
        eylem.calistir?.();
      } catch (hata) {
        console.error(hata);
      }
      if (aktif === mevcut) {
        koliBandiKapat();
      }
    });
    eylemlerEl.appendChild(dugme);
  }

  ic.appendChild(eylemlerEl);
  kap.appendChild(ic);
  kap.hidden = false;
}

export function koliBandiGoster({ metin, eylemler = [] } = {}) {
  if (!metin) return;
  kuyruk.push({
    metin: String(metin),
    eylemler: Array.isArray(eylemler) ? eylemler : [],
  });
  if (!aktif) {
    sonrakiniGoster();
  }
}

export function koliBandiKapat() {
  aktif = null;
  sonrakiniGoster();
}
