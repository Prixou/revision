// Test de bout en bout (facultatif, hors CI) : parcourt l'application dans un Chromium mobile.
//   npm i -g playwright   puis   python3 -m http.server 8000 &   puis   NODE_PATH=$(npm root -g) node tests/e2e/smoke.cjs
// Variables : BASE (défaut http://localhost:8000/), CHROMIUM (chemin d'un exécutable Chromium, facultatif).
const { chromium } = require('playwright');

const KEY = 'dcg-revision-v1';
const VIEWS = ['#/', '#/plan', '#/stats', '#/settings', '#/prog', '#/prog?ue=2', '#/ch?k=2:3.2b', '#/train', '#/train?ue=6', '#/ex', '#/ex?ue=11', '#/ex?id=g10-lineaire&seed=4',
  '#/cases', '#/cases?ue=4', '#/mock', '#/mock?id=ex2-001', '#/res', '#/notes?ue=2', '#/synth', '#/essentiel?ue=4', '#/formulas', '#/glossary?ue=7', '#/cards?ue=6', '#/exams', '#/links', '#/memos', '#/search?q=tva', '#/quiz?ue=7', '#/review?mode=hard', '#/inconnue'];

(async () => {
  const base = process.env.BASE || 'http://localhost:8000/';
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  // Voix simulée : retient ce qui est demandé, sans jamais finir de parler.
  await ctx.addInitScript(() => {
    window.spoken = [];
    window.SpeechSynthesisUtterance = function (text) { this.text = text; };
    const synth = { speaking: false, pending: false, getVoices: () => [], cancel() { this.speaking = false; }, speak(u) { this.speaking = true; this.last = u; window.spoken.push(u.text); } };
    Object.defineProperty(window, 'speechSynthesis', { value: synth });
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !m.location().url.endsWith('.webm')) errors.push('console ' + m.text()); }); // .webm : coupés exprès plus bas
  page.on('requestfailed', (r) => r.url().endsWith('.webm') || errors.push('requête échouée ' + r.url()));
  page.on('dialog', (d) => d.accept());
  const expect = (cond, msg) => { if (!cond) errors.push('ÉCHEC : ' + msg); };
  const state = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || '{}'), KEY);
  const open = async (hash) => { await page.goto(base + hash); await page.waitForTimeout(150); };

  await page.goto(base);
  await page.waitForSelector('nav');
  await page.waitForTimeout(500);

  // Toutes les vues : du contenu, pas de débordement horizontal
  for (const hash of VIEWS) {
    await open(hash);
    const { text, over } = await page.evaluate(() => ({ text: document.querySelector('#app').innerText, over: document.documentElement.scrollWidth - document.documentElement.clientWidth }));
    expect(text.length > 40, hash + ' vide');
    expect(over <= 0, hash + ' déborde de ' + over + ' px');
    expect(!/undefined|NaN|\[object/.test(text), hash + ' affiche une valeur technique');
  }

  // Flashcard : révéler, noter au doigt puis au clavier
  await open('#/review?ue=11&kind=cloze');
  await page.click('.flash');
  await page.click('.dock .btn.good');
  expect(Object.keys((await state()).progress).length === 1, 'la progression doit être enregistrée');
  await page.keyboard.press(' ');
  await page.keyboard.press('3');
  expect(Object.keys((await state()).progress).length === 2, 'le clavier doit noter la carte');

  // QCM rapide
  await open('#/quiz?ue=4');
  await page.click('.choice >> nth=0');
  await page.waitForSelector('.feedback');
  expect(Object.keys((await state()).qcm).length === 1, 'la réponse au QCM doit être enregistrée');

  // Exercice chiffré : une réponse vide est refusée ou corrigée, sans erreur
  await open('#/ex?id=g11-wilson&seed=7');
  await page.locator('#app input').first().fill('1');
  await page.click('.dock .btn');
  await page.waitForTimeout(100);
  expect(((await state()).gen || {})['g11-wilson'], 'l\'exercice doit être enregistré');

  // Séance de chapitre
  await open('#/ch?k=2:1.1');
  await page.click('.dock .btn');
  expect(((await state()).chapters || {})['2:1.1'], 'la séance de chapitre doit être enregistrée');

  // Écoute avec la voix du téléphone, quand l'enregistrement est injoignable : passage suivant, pause, arrêt en quittant la page
  await page.route('**/*.webm', (r) => r.abort());
  await open('#/ch?k=2:1.1');
  await page.click('.player .btn');
  await page.waitForFunction(() => window.spoken.length === 1); // le titre, puis le premier passage
  await page.evaluate(() => speechSynthesis.last.onend());
  expect((await page.evaluate(() => window.spoken.length)) === 2 && await page.locator('.reading').count() === 1, 'le cours doit être lu passage par passage');
  await page.click('.player .btn');
  expect(!(await page.evaluate(() => speechSynthesis.speaking)) && (await page.innerText('.player')).includes('Reprendre'), 'la pause doit couper la voix');
  await page.click('.player .btn');
  await open('#/res');
  expect(!(await page.evaluate(() => speechSynthesis.speaking)), 'la voix doit s\'arrêter en quittant le cours');
  // L'essentiel d'une UE : départ d'un chapitre, puis chapitre suivant
  const chapterRead = () => page.evaluate(() => [...document.querySelectorAll('.essential section')].findIndex((x) => x.classList.contains('reading')));
  await open('#/essentiel?ue=6');
  await page.click('.essential section:nth-of-type(3) .btn');
  await page.waitForFunction(() => document.querySelector('.essential .reading'));
  expect(await chapterRead() === 2, 'l\'essentiel doit partir du chapitre choisi');
  await page.click('[aria-label="Passage suivant"]');
  await page.waitForTimeout(200);
  expect(await chapterRead() === 3, 'l\'essentiel doit passer au chapitre suivant');
  await page.unroute('**/*.webm');

  // Écoute d'un cours enregistré : lecture, déplacement, vitesse retenue, arrêt en quittant la page
  const recorded = (await (await page.request.get(base + 'data/audio.json')).json()).some((r) => r.id === 'l2-001');
  await open('#/ch?k=2:1.1');
  if (recorded) {
    const time = () => page.innerText('.times');
    await page.click('.player .btn');
    await page.waitForFunction(() => /^0:0[1-9]/.test(document.querySelector('.times').textContent) && document.querySelector('.reading'));
    expect(await page.locator('.reading').count() === 1 && !(await page.evaluate(() => speechSynthesis.speaking)), 'l\'enregistrement doit être joué, pas la voix du téléphone');
    await page.evaluate(() => { const bar = document.querySelector('.seek input'); bar.value = 60; bar.dispatchEvent(new Event('input')); });
    await page.waitForFunction(() => /^1:0/.test(document.querySelector('.times').textContent));
    await page.click('.seek .btn');
    await page.waitForFunction(() => /^0:4/.test(document.querySelector('.times').textContent));
    await page.click('.player .btn:nth-child(2)');
    await page.click('.player .btn');
    const paused = await time();
    await page.waitForTimeout(400);
    expect(paused === await time(), 'la pause doit garder la position');
    await page.click('.player .btn');
    await open('#/res');
    expect(!(await page.evaluate(() => navigator.mediaSession.metadata)), 'l\'enregistrement doit s\'arrêter en quittant le cours');
    await open('#/ch?k=2:1.1');
    expect((await page.innerText('.player')).includes('1,25'), 'la vitesse d\'écoute doit être retenue');
  }

  // Carnet : une note écrite sous un cours se retrouve dans « Mon carnet »
  await page.click('summary:has-text("Mes notes")');
  await page.fill('textarea', 'délais à revoir');
  await page.locator('textarea').blur();
  await open('#/memos?ue=2');
  expect((await page.innerText('#app')).includes('délais à revoir'), 'la note personnelle doit être dans le carnet');

  // Sujet blanc : départ, correction, note
  await open('#/mock?id=ex2-001');
  const paper = () => page.evaluate(() => ['.print-only', '.dock', '.tabbar'].map((c) => getComputedStyle(document.querySelector(c)).display));
  expect((await paper())[0] === 'none', 'le sujet à imprimer ne doit pas s\'afficher à l\'écran');
  await page.emulateMedia({ media: 'print' });
  const [sheet, ...tools] = await paper();
  expect(sheet === 'block' && tools.every((d) => d === 'none'), 'sur papier : le sujet complet, sans les commandes');
  await page.emulateMedia({ media: 'screen' });
  await page.click('.dock .btn');
  await page.waitForSelector('.timer');
  await page.click('.dock .btn');
  for (const row of await page.locator('.marker').all()) await row.locator('button').last().click();
  await page.click('.dock .btn');
  const mocks = (await state()).mocks || [];
  expect(mocks.length === 1 && mocks[0].note === 20, 'la note du sujet blanc doit être enregistrée (20/20)');

  console.log(errors.length ? errors.join('\n') : 'Parcours OK, aucune erreur.');
  await browser.close();
  process.exit(errors.length ? 1 : 0);
})();
