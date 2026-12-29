// Séance du jour, sujets blancs et export du calendrier, sur le contenu réel.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../tools/lib/io.js';
import { createCatalog, loadRaw } from '../js/core/catalog.js';
import { createStore } from '../js/core/store.js';
import { activeUes, queueFor, registrationNotice, secondsPerCard, studyContext, suggestGen, todayTasks, ueWeakPoints } from '../js/core/session.js';
import { calendarFile } from '../js/core/ics.js';
import { diploma, elapsedMs, gradeMock, markSteps, maxPoints, pauseDraft, questionsOf, resumeDraft, startDraft } from '../js/core/mock.js';
import { nextProgress } from '../js/core/srs.js';
import { track } from '../js/core/journal.js';
import { GENERATORS } from '../js/gen/index.js';

const NOW = new Date(2027, 0, 11, 9, 0, 0); // lundi 11 janvier 2027
const fetchJson = async (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const cat = createCatalog((await loadRaw(fetchJson, 'data/manifest.json')).raw, GENERATORS);
const memory = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }; };
const fresh = () => createStore(memory());

test('séance : un premier jour propose un chapitre, des cartes, un QCM et un exercice', () => {
  const store = fresh();
  const study = studyContext(cat, store, NOW);
  assert.ok(study.newPerDay >= 5 && study.newPerDay <= 60);
  const { tasks } = todayTasks(cat, store, study);
  const ids = tasks.map((t) => t.id);
  ['chapter', 'new', 'qcm', 'ex'].forEach((id) => assert.ok(ids.includes(id), id));
  assert.ok(tasks.every((t) => t.min >= 0 && !t.ok));
});

test('séance : ce qui est fait est coché et les cartes « à revoir » reviennent le jour même', () => {
  const store = fresh();
  const { state } = store;
  const [card] = queueFor(studyContext(cat, store, NOW), state).fresh;
  state.progress[card.id] = nextProgress(undefined, 'again', NOW);
  track(state, NOW, { cards: 1, fresh: 1, sec: 10, qcm: 10, ex: 1 });
  const study = studyContext(cat, store, NOW);
  const q = queueFor(study, state);
  assert.ok(q.reviews.some((c) => c.id === card.id));
  const { tasks } = todayTasks(cat, store, study);
  assert.equal(tasks.find((t) => t.id === 'qcm').ok, true);
  assert.equal(tasks.find((t) => t.id === 'ex').ok, true);
});

test('séance : UE choisies, exercice conseillé, points faibles, temps par carte', () => {
  const store = fresh();
  store.setSettings({ ues: ['4'] });
  assert.deepEqual(activeUes(cat, store.settings), ['4']);
  const study = studyContext(cat, store, NOW);
  assert.equal(suggestGen(cat, store.state, study, () => 0).ue, 4);
  assert.ok(study.cards.every((c) => c.ue === 4));
  assert.equal(ueWeakPoints(cat, store.state, store.settings, '4', study.today).cards, 0);
  assert.equal(secondsPerCard(store.state, NOW), 12);
  track(store.state, NOW, { cards: 100, sec: 900 });
  assert.equal(secondsPerCard(store.state, NOW), 9);
});

test('inscriptions : rappel un mois avant, puis jusqu\'à la clôture', () => {
  assert.equal(registrationNotice(cat, '2026-11-01'), null);
  assert.equal(registrationNotice(cat, '2027-01-11').open, false);
  assert.deepEqual([registrationNotice(cat, '2027-02-20').open, registrationNotice(cat, '2027-02-20').days], [true, 2]);
  assert.equal(registrationNotice(cat, '2027-02-23'), null);
});

test('calendrier : fichier iCalendar bien formé, avec une épreuve par UE', () => {
  const store = fresh();
  const ics = calendarFile(cat, studyContext(cat, store, NOW), store.settings);
  const lines = ics.split('\r\n');
  assert.equal(lines[0], 'BEGIN:VCALENDAR');
  assert.ok(lines.every((l) => new TextEncoder().encode(l).length <= 75));
  assert.equal(lines.filter((l) => l === 'BEGIN:VEVENT').length, lines.filter((l) => l === 'END:VEVENT').length);
  assert.equal(lines.filter((l) => l.startsWith('UID:epreuve-')).length, 6);
  assert.ok(ics.includes('DTSTART:20270524T093000'));
});

test('sujet blanc : chronomètre avec pause, note sur 20, questions perdues', () => {
  let d = startDraft('x', 1000);
  d = pauseDraft(d, 61000);
  assert.equal(elapsedMs(d, 999999), 60000);
  assert.equal(elapsedMs(resumeDraft(d, 100000), 130000), 90000);
  cat.exams.forEach((x) => {
    assert.equal(maxPoints(x), 20, x.id);
    questionsOf(x).forEach(({ q }) => { const s = markSteps(q.points); assert.equal(s[0], 0); assert.equal(s.at(-1), q.points); assert.ok(s.every((v, i) => !i || v > s[i - 1]), x.id); });
    const full = Object.fromEntries(questionsOf(x).map((r) => [r.key, r.q.points]));
    assert.equal(gradeMock(x, full).note, 20);
    assert.equal(gradeMock(x, {}).note, 0);
    assert.equal(gradeMock(x, {}).lost.length, questionsOf(x).length);
  });
});

test('diplôme : moyenne, note éliminatoire et moyenne à viser', () => {
  assert.equal(diploma([{ note: 12, coef: 1 }, { note: 8, coef: 1 }]).passed, true);
  assert.equal(diploma([{ note: 16, coef: 1 }, { note: 5.5, coef: 1 }]).passed, false);
  assert.equal(diploma([{ note: 8, coef: 1 }, { note: null, coef: 1 }]).needed, 12);
});
