// Minimal Chrome DevTools Protocol sürücüsü (npm bağımlılığı yok).
// Kullanım: node tools/cdp.mjs --url http://127.0.0.1:5178/ --out ekran.png
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const CHROME_YOLLARI = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
].filter(Boolean);

function chromeBul() {
  for (const yol of CHROME_YOLLARI) if (existsSync(yol)) return yol;
  throw new Error('Chrome/Edge bulunamadı. CHROME_PATH ayarlayın.');
}

export const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

export class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.bekleyen = new Map();
    this.olaylar = [];
    this.konsol = [];
    this.hatalar = [];
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.bekleyen.has(msg.id)) {
        const { coz, red } = this.bekleyen.get(msg.id);
        this.bekleyen.delete(msg.id);
        if (msg.error) red(new Error(msg.error.message));
        else coz(msg.result);
        return;
      }
      if (msg.method === 'Runtime.consoleAPICalled') {
        const yazi = msg.params.args.map((a) => a.value ?? a.description ?? '').join(' ');
        this.konsol.push({ tur: msg.params.type, yazi });
      }
      if (msg.method === 'Runtime.exceptionThrown') {
        const d = msg.params.exceptionDetails;
        this.hatalar.push(d.exception?.description || d.text);
      }
      if (msg.method === 'Log.entryAdded') {
        const e = msg.params.entry;
        if (e.level === 'error') this.hatalar.push(`${e.source}: ${e.text} ${e.url || ''}`);
      }
      this.olaylar.push(msg);
    });
  }

  gonder(method, params = {}) {
    const id = ++this.id;
    return new Promise((coz, red) => {
      this.bekleyen.set(id, { coz, red });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async degerlendir(ifade, awaitPromise = true) {
    const r = await this.gonder('Runtime.evaluate', {
      expression: ifade,
      returnByValue: true,
      awaitPromise,
    });
    if (r.exceptionDetails) {
      throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    }
    return r.result?.value;
  }

  async ekranAl(dosya, { tamSayfa = false } = {}) {
    mkdirSync(path.dirname(path.resolve(dosya)), { recursive: true });
    const r = await this.gonder('Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: tamSayfa,
    });
    writeFileSync(dosya, Buffer.from(r.data, 'base64'));
    return dosya;
  }

  async bekleKosul(ifade, sure = 20000, adim = 200) {
    const bas = Date.now();
    while (Date.now() - bas < sure) {
      try {
        if (await this.degerlendir(ifade)) return true;
      } catch {
        // sayfa geçişi sırasında yoksay
      }
      await bekle(adim);
    }
    return false;
  }

  async kapat() {
    try {
      await this.gonder('Browser.close');
    } catch {
      // yoksay
    }
    try {
      this.ws.close();
    } catch {
      // yoksay
    }
  }
}

export async function tarayiciAc({
  width = 1440,
  height = 900,
  dpr = 1,
  mobil = false,
  azHareket = false,
  arkaPlanda = true,
} = {}) {
  const chrome = chromeBul();
  const port = 9400 + Math.floor(Math.random() * 400);
  const profil = mkdtempSync(path.join(tmpdir(), 'ncd-cdp-'));
  const args = [
    '--headless=new',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profil}`,
    `--window-size=${width},${height}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    '--disable-background-networking',
    '--disable-features=Translate,MediaRouter,OptimizationHints',
    '--hide-scrollbars',
    '--force-device-scale-factor=' + dpr,
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
    '--enable-webgl',
    '--autoplay-policy=no-user-gesture-required',
    ...(mobil ? [] : []),
    ...(arkaPlanda ? [] : ['--disable-renderer-backgrounding', '--disable-background-timer-throttling']),
    'about:blank',
  ];
  const proc = spawn(chrome, args, { stdio: 'ignore', windowsHide: true });
  let wsUrl = null;
  for (let i = 0; i < 80; i += 1) {
    await bekle(150);
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (r.ok) {
        const j = await r.json();
        wsUrl = j.webSocketDebuggerUrl;
        break;
      }
    } catch {
      // bekle
    }
  }
  if (!wsUrl) {
    proc.kill();
    throw new Error('Chrome uzak hata ayıklama portu açılmadı.');
  }
  const ws = new WebSocket(wsUrl);
  await new Promise((coz, red) => {
    ws.addEventListener('open', coz, { once: true });
    ws.addEventListener('error', red, { once: true });
  });
  const cdp = new Cdp(ws);
  // Yeni sekme hedefi oluştur
  const { targetId } = await cdp.gonder('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await cdp.gonder('Target.attachToTarget', { targetId, flatten: true });
  const orijinalGonder = cdp.gonder.bind(cdp);
  cdp.gonder = (method, params = {}) =>
    orijinalGonder(method, params).catch(async (err) => {
      throw err;
    });
  // Oturumlu çağrılar için sarmalayıcı
  const oturumlu = (method, params = {}) => {
    const id = ++cdp.id;
    return new Promise((coz, red) => {
      cdp.bekleyen.set(id, { coz, red });
      cdp.ws.send(JSON.stringify({ id, method, params, sessionId }));
    });
  };
  cdp.gonder = oturumlu;
  await oturumlu('Page.enable');
  await oturumlu('Runtime.enable');
  await oturumlu('Log.enable');
  await oturumlu('Network.enable');
  await oturumlu('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: dpr,
    mobile: mobil,
  });
  await oturumlu('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: azHareket ? 'reduce' : 'no-preference' }],
  });
  if (mobil) {
    await oturumlu('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  }
  cdp.kapat = async () => {
    try {
      await orijinalGonder('Browser.close');
    } catch {
      // yoksay
    }
    try {
      ws.close();
    } catch {
      // yoksay
    }
    await bekle(200);
    try {
      proc.kill();
    } catch {
      // yoksay
    }
    try {
      rmSync(profil, { recursive: true, force: true });
    } catch {
      // yoksay
    }
  };
  cdp.git = async (url, { bekleYukleme = true, ekSure = 500 } = {}) => {
    await oturumlu('Page.navigate', { url });
    await cdp.bekleKosul("document.readyState === 'complete'", 25000);
    if (bekleYukleme) {
      // Yükleme ekranı kapanana kadar bekle (en fazla 20 sn)
      await cdp.bekleKosul(
        "document.getElementById('yukleme')?.classList.contains('kapali') === true",
        22000,
        200
      );
      await bekle(ekSure);
    }
  };
  cdp.kaydir = async (secici, konum = 'bas') => {
    await cdp.degerlendir(`(() => {
      const el = document.querySelector(${JSON.stringify(secici)});
      if (!el) return false;
      const r = el.getBoundingClientRect();
      const abs = r.top + window.scrollY;
      const hedef = ${JSON.stringify(konum)} === 'orta'
        ? abs + (el.offsetHeight - innerHeight) * 0.5
        : ${JSON.stringify(konum)} === 'son'
          ? abs + el.offsetHeight - innerHeight
          : abs;
      window.scrollTo(0, Math.max(0, hedef));
      window.dispatchEvent(new Event('scroll'));
      return true;
    })()`);
    await bekle(900);
  };
  return cdp;
}

// CLI
if (process.argv[1] && process.argv[1].endsWith('cdp.mjs')) {
  const arg = (ad, varsayilan) => {
    const i = process.argv.indexOf(`--${ad}`);
    return i >= 0 ? process.argv[i + 1] : varsayilan;
  };
  const url = arg('url', 'http://127.0.0.1:5178/');
  const cikti = arg('out', path.join(tmpdir(), 'ncd-ekran.png'));
  const genislik = Number(arg('width', 1440));
  const yukseklik = Number(arg('height', 900));
  const cdp = await tarayiciAc({ width: genislik, height: yukseklik });
  try {
    await cdp.git(url);
    await bekle(Number(arg('wait', 700)));
    await cdp.ekranAl(cikti);
    console.log(JSON.stringify({ cikti, konsol: cdp.konsol.slice(-8), hatalar: cdp.hatalar }, null, 2));
  } finally {
    await cdp.kapat();
  }
}
