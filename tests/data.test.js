import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { loadAll, ROOT } from '../tools/lib/io.js';
import { spokenTexts } from '../tools/lib/spoken.js';
import { validate } from '../tools/lib/validate.js';
import { generated } from '../tools/build.js';
import { createCatalog, loadRaw, normalizeCard } from '../js/core/catalog.js';
import { essentialKey, lessonKey } from '../js/core/speech.js';

test('le contenu respecte les schémas (ids, liens, QCM, tableaux)', () => {
  const { errors, counts } = validate(loadAll());
  assert.deepEqual(errors, []);
  assert.ok(counts.cards > 1800 && counts.notes > 500 && counts.qcm > 200);
});

test('le manifeste et la version de sw.js sont à jour (lance « node tools/build.js » sinon)', () => {
  Object.entries(generated()).forEach(([file, text]) => assert.equal(fs.readFileSync(file, 'utf8'), text, path.relative(ROOT, file)));
});

test('le catalogue se charge comme dans le navigateur', async () => {
  const fetchJson = async (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
  const { raw } = await loadRaw(fetchJson, 'data/manifest.json');
  const cat = createCatalog(raw);
  assert.deepEqual(cat.ueKeys, ['2', '4', '6', '7', '10', '11']);
  assert.ok(cat.cardsFor('11', 'calc').length > 20);
  assert.ok(cat.cardsFor('', 'cloze').every((c) => c.cloze && c.q.includes('[…]') && !c.a.includes('{{')));
  assert.ok(cat.note('ue11-01'));
  assert.equal(cat.cardsFor('99', '').length, 0);
  // Une fiche hors programme retire aussi ses cartes de la révision ; chaque carte proposée a un chapitre.
  assert.ok(cat.cards.every((c) => !(cat.note(c.n) || {}).hp || c.ch !== undefined));
  assert.ok(!cat.cards.some((c) => c.n === 'ue10-30'));
});

test('un enregistrement ne sert que tant que le texte du cours n\'a pas changé', async () => {
  const { raw } = await loadRaw(async (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8')), 'data/manifest.json');
  const cat = createCatalog({ ...raw, audio: [] }), c = cat.chaptersFor('2')[0], { chapters } = cat.essentialFor('2');
  const row = { id: c.lesson.id, k: lessonKey(c.lesson, c.title) }, essential = { id: 'e2', k: essentialKey(chapters) };
  const fresh = createCatalog({ ...raw, audio: [row, essential] });
  assert.equal(fresh.recordingFor(c), row);
  assert.equal(fresh.essentialFor('2').track, essential);
  assert.equal(chapters.length, cat.chaptersFor('2').length);
  const stale = createCatalog({ ...raw, audio: [{ ...row, k: 'autre' }, { ...essential, k: 'autre' }] });
  assert.equal(stale.recordingFor(c), null);
  assert.equal(stale.essentialFor('2').track, null);
  assert.equal(cat.recordingFor({ lesson: null }), null);
});

test('l\'application et tools/voix.py calculent les mêmes empreintes', async () => {
  const { raw } = await loadRaw(async (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8')), 'data/manifest.json');
  const audio = spokenTexts(loadAll()).map(({ id, k }) => ({ id, k })), cat = createCatalog({ ...raw, audio });
  cat.ueKeys.forEach((ue) => {
    assert.ok(cat.essentialFor(ue).track, 'e' + ue);
    cat.chaptersFor(ue).forEach((c) => assert.ok(cat.recordingFor(c), c.lesson.id));
  });
});

test('normalizeCard dérive q et a des cartes à trous', () => {
  const c = normalizeCard({ id: 'c2-001', ue: 2, kind: 'cloze', t: 'La société est un {{contrat}}.' });
  assert.equal(c.q, 'La société est un […].');
  assert.equal(c.a, 'La société est un contrat.');
});

test('les ids de flashcards historiques sont conservés (la progression y est rattachée)', () => {
  // Quelques repères : si l'un d'eux change de contenu, la progression des utilisateurs serait faussée.
  const all = loadAll();
  const byId = Object.fromEntries(Object.values(all.collections).flatMap((c) => c.cards).map((c) => [c.id, c]));
  assert.ok(byId['f2-001'] && byId['f11-001'] && byId['c11-001'] && byId['f10-001']);
  assert.ok(Object.keys(byId).length >= 1878);
});
