// Test de bout en bout (facultatif, hors CI) du mode hors ligne et des mises à jour :
//   npm i -g playwright   puis   NODE_PATH=$(npm root -g) node tests/e2e/offline.cjs
// Il copie le site dans un dossier temporaire, le sert, coupe le serveur, puis publie une fausse nouvelle version.
const { chromium } = require('playwright');
const fs = require('fs'), http = require('http'), os = require('os'), path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webm': 'audio/webm', '.webmanifest': 'application/manifest+json' };

(async () => {
  const site = fs.mkdtempSync(path.join(os.tmpdir(), 'dcg-'));
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/manifest.json'), 'utf8'));
  const files = manifest.shell.concat(manifest.files, 'sw.js', 'data/manifest.json').filter((f) => f !== './');
  const track = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/audio.json'), 'utf8')).find((r) => r.id === 'l2-001'); // un cours enregistré
  files.concat(track ? 'audio/' + track.f : []).forEach((f) => { fs.mkdirSync(path.dirname(path.join(site, f)), { recursive: true }); fs.copyFileSync(path.join(ROOT, f), path.join(site, f)); });

  let up = true;
  const server = http.createServer((req, res) => {
    if (!up) { req.socket.destroy(); return; }
    const file = path.join(site, new URL(req.url, 'http://x').pathname.replace(/\/$/, '/index.html'));
    if (!fs.existsSync(file)) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'text/plain', 'Cache-Control': 'max-age=600' }).end(fs.readFileSync(file)); // comme GitHub Pages
  });
  await new Promise((r) => server.listen(0, r));
  const url = 'http://localhost:' + server.address().port + '/?sw';

  const failures = [];
  const expect = (cond, msg) => { console.log((cond ? 'ok      ' : 'ÉCHEC   ') + msg); if (!cond) failures.push(msg); };
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--no-sandbox'] });
  const page = await (await browser.newContext()).newPage();
  const cached = () => page.evaluate(async () => { const keys = (await caches.keys()).filter((k) => k !== 'dcg-audio'); return { keys, n: keys.length ? (await (await caches.open(keys[0])).keys()).length : 0 }; });
  const ready = () => page.waitForFunction(() => document.querySelector('#app h1, #app h2'), null, { timeout: 15000 });
  // Lance le cours 1.1 de l'UE 2 et attend que le temps avance.
  const listen = async (when) => {
    if (!track) return;
    await page.goto(url + '#/ch?k=2:1.1');
    await page.click('.player .btn');
    expect(await page.waitForFunction(() => /^0:0[1-9]/.test(document.querySelector('.times').textContent), null, { timeout: 8000 }).then(() => true, () => false), 'un cours s\'écoute ' + when);
  };
  try {
    await page.goto(url);
    await ready();
    await page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 20000 });
    const first = await cached();
    expect(first.keys.length === 1 && first.keys[0] === 'dcg-' + manifest.version, 'un seul cache, au nom de la version');
    expect(first.n >= files.length, first.n + ' fichiers en cache');
    expect(!(await page.$('.update-bar')), 'aucune annonce à la première visite');

    await listen('en ligne');

    up = false;
    await page.goto(url + '#/prog?ue=2');
    await page.reload();
    await ready();
    expect((await page.innerText('#app')).length > 200, 'l\'application s\'ouvre sans réseau');
    await listen('sans réseau');

    // Nouvelle version : un texte change, la version aussi.
    const css = path.join(site, 'css/style.css');
    fs.appendFileSync(css, '\n:root { --essai: 2; }\n');
    [['sw.js', /const VERSION = '.*'/, "const VERSION = 'essai2'"], ['data/manifest.json', /"version": ".*"/, '"version": "essai2"']].forEach(([f, a, b]) => {
      const p = path.join(site, f); fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replace(a, b));
    });
    up = true;
    await page.reload();
    await ready();
    await page.waitForSelector('.update-bar', { timeout: 20000 });
    expect(true, 'la nouvelle version est annoncée');
    await Promise.all([page.waitForNavigation(), page.click('.update-bar button')]);
    await ready();
    expect((await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--essai').trim())) === '2', 'la nouvelle version s\'affiche après « Recharger »');
    const last = await cached();
    expect(last.keys.join() === 'dcg-essai2', 'l\'ancien cache est supprimé');
    expect(!track || await page.evaluate(() => caches.has('dcg-audio')), 'les cours téléchargés sont gardés après la mise à jour');
  } catch (e) { failures.push(e.message); console.error('ÉCHEC   ' + e.message); }
  await browser.close();
  server.closeAllConnections();
  server.close();
  fs.rmSync(site, { recursive: true, force: true });
  process.exit(failures.length ? 1 : 0);
})();
