import test from 'node:test';
import assert from 'node:assert/strict';
import { inDays, today, daysBetween, dayStr, addDays, weekday, frDay, frHour, frMonth, frSlot } from '../js/core/dates.js';
import { clozeParts, maskCloze, revealCloze, countBlanks } from '../js/core/cloze.js';
import { withShuffledChoices, scoreExam, recordAnswer, isWeak, pickQuestions } from '../js/core/quiz.js';
import { createStore, emptyState, isValidBackup, migrate } from '../js/core/store.js';
import { memosFor, setMemo } from '../js/core/memos.js';
import { seeded, shuffle } from '../js/core/random.js';
import { matches, normalize } from '../js/core/search.js';
import { sumDays, track } from '../js/core/journal.js';
import { mastery, qcmKnown, readiness, weighted } from '../js/core/mastery.js';
import { parseHash, hashOf, hrefs, legacyRedirect } from '../js/ui/router.js';

const NOW = new Date(2026, 9, 12, 10, 0, 0); // 12/10/2026

test('dates : jour local, décalage, écart et libellés', () => {
  assert.equal(today(NOW), '2026-10-12');
  assert.equal(inDays(3, NOW), '2026-10-15');
  assert.equal(inDays(30, NOW), '2026-11-11');
  assert.equal(daysBetween('2026-10-12', '2026-12-01'), 50);
  assert.equal(daysBetween('2026-10-12', '2026-10-10'), -2);
  assert.equal(daysBetween('x', '2026-10-10'), null);
  assert.equal(daysBetween('2027-03-27', '2027-03-29'), 2); // passage à l'heure d'été
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(weekday('2027-05-24'), 1);
  assert.equal(frDay('2027-06-01'), 'mardi 1er juin');
  assert.equal(frDay('2027-05-24', true), 'lun. 24 mai');
  assert.equal(frMonth('2027-05-24'), 'mai 2027');
  assert.equal(dayStr(new Date(2026, 0, 5)), '2026-01-05');
  assert.equal(frHour('09:30'), '9 h 30');
  assert.equal(frSlot({ start: '14:00', end: '18:00' }), '14 h – 18 h');
  assert.equal(frSlot({}), '');
});

test('cloze : masquage, révélation et découpage', () => {
  const t = 'Le SR = {{charges fixes}} ÷ taux de {{MCV}}.';
  assert.equal(maskCloze(t), 'Le SR = […] ÷ taux de […].');
  assert.equal(revealCloze(t), 'Le SR = charges fixes ÷ taux de MCV.');
  assert.equal(countBlanks(t), 2);
  assert.deepEqual(clozeParts(t).filter((p) => p.blank).map((p) => p.blank), ['charges fixes', 'MCV']);
  assert.equal(clozeParts('sans trou').length, 1);
});

test('qcm : le mélange conserve la bonne réponse', () => {
  const q = { id: 'x', choices: ['A', 'B', 'C', 'D'], answer: 2 };
  for (let s = 1; s <= 30; s++) {
    const m = withShuffledChoices(q, seeded(s));
    assert.equal(m.choices[m.answer], 'C');
    assert.deepEqual([...m.choices].sort(), ['A', 'B', 'C', 'D']);
  }
  assert.deepEqual(q.choices, ['A', 'B', 'C', 'D']); // l'original n'est pas modifié
});

test('qcm : notation du questionnaire chronométré', () => {
  const rows = [
    { q: { ue: 2, answer: 1 }, picked: 1 },
    { q: { ue: 2, answer: 0 }, picked: 3 },
    { q: { ue: 4, answer: 2 }, picked: null },
    { q: { ue: 4, answer: 2 }, picked: 2 },
  ];
  const r = scoreExam(rows);
  assert.equal(r.total, 2);
  assert.equal(r.note20, 10);
  assert.deepEqual(r.byUe, { 2: { ok: 1, n: 2 }, 4: { ok: 1, n: 2 } });
  assert.equal(r.mistakes.length, 2);
  assert.equal(scoreExam([]).note20, 0);
});

test('qcm : une erreur reste à retravailler jusqu\'à la prochaine bonne réponse', () => {
  const st = {};
  const q = { id: 'q1', answer: 1 };
  assert.equal(recordAnswer(st, q, 1, NOW), true);
  assert.equal(isWeak(st.q1), false);
  assert.equal(recordAnswer(st, q, 0, NOW), false);
  assert.equal(isWeak(st.q1), true); // 1 réussite puis 1 échec : la dernière réponse compte
  assert.equal(recordAnswer(st, q, 1, NOW), true);
  assert.equal(isWeak(st.q1), false);
  assert.equal(st.q1.last, '2026-10-12');
  assert.equal(qcmKnown({ ok: 2, ko: 1 }), true); // ancien format sans dernière réponse
});

test('qcm : le tirage privilégie erreurs et questions jamais vues', () => {
  const pool = Array.from({ length: 30 }, (_, i) => ({ id: 'q' + i }));
  const st = { q0: { ok: 0, ko: 1, good: false }, q1: { ok: 3, ko: 0, good: true, last: '2026-10-11' }, q2: { ok: 3, ko: 0, good: true, last: '2026-01-01' } };
  const ids = pickQuestions(pool, st, 10, seeded(4)).map((q) => q.id);
  assert.equal(ids.length, 10);
  assert.ok(ids.includes('q0'));
  assert.ok(!ids.includes('q1') && !ids.includes('q2'));
  // au plus la moitié d'erreurs quand il reste des nouveautés
  const many = Object.fromEntries(pool.slice(0, 20).map((q) => [q.id, { ok: 0, ko: 1, good: false }]));
  const picked = pickQuestions(pool, many, 10, seeded(5)).filter((q) => many[q.id]).length;
  assert.equal(picked, 5);
  // tout est pris si le stock est petit
  assert.equal(pickQuestions(pool.slice(0, 4), {}, 10).length, 4);
});

test('store : valeurs par défaut, sauvegarde, import et réinitialisation', () => {
  const mem = {};
  const storage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } };
  const s = createStore(storage, 'k');
  assert.deepEqual(s.state, emptyState());
  s.state.progress.a = { s: 3, d: 5 };
  s.setSettings({ minutes: 90 });
  assert.equal(createStore(storage, 'k').state.progress.a.s, 3);
  assert.equal(createStore(storage, 'k').settings.minutes, 90);
  assert.equal(createStore(storage, 'k').settings.retention, 0.9); // réglage par défaut complété
  s.state.custom.push({ id: 'c-1' });
  s.state.memos['2:1.1'] = { t: 'à revoir', at: '2027-01-05' };
  s.resetProgress();
  assert.deepEqual(s.state.progress, {});
  assert.equal(s.state.custom.length, 1);
  assert.equal(s.state.memos['2:1.1'].t, 'à revoir'); // le carnet n'est pas de la progression
  assert.equal(s.settings.minutes, 90);
  assert.equal(isValidBackup({ custom: [] }), true);
  assert.equal(isValidBackup({ progress: {} }), false);
  mem.bad = '{pas du json';
  assert.deepEqual(createStore(storage, 'bad').state, emptyState());
  assert.deepEqual(createStore(null).state, emptyState());
  const full = createStore({ getItem: () => null, setItem: () => { throw new Error('quota'); } });
  full.save();
  assert.equal(full.failed, true); // l'interface peut prévenir que rien n'est enregistré
});

test('carnet : une note par élément, retrouvée par UE, effacée si elle est vide', () => {
  const chapters = { '2:1.1': { ue: '2', title: 'Le juge' } };
  const cat = { chapterByKey: (k) => chapters[k] || null, cases: [{ id: 'cp7-001', ue: 7, title: 'Un cas' }], exams: [{ id: 'ex7-001', ue: 7, title: 'Un sujet' }] };
  const state = emptyState();
  setMemo(state, '2:1.1', '  délais d\'appel ', '2027-01-05');
  setMemo(state, 'cp7-001', 'définir les termes', '2027-02-01');
  setMemo(state, 'ex7-001', 'finir la conclusion', '2027-03-01');
  setMemo(state, 'cp7-999', 'élément supprimé', '2027-01-01');
  assert.deepEqual(state.memos['2:1.1'], { t: 'délais d\'appel', at: '2027-01-05' });
  assert.deepEqual(memosFor(cat, state).map((m) => m.type), ['mock', 'case', 'chapter', '']);
  assert.deepEqual(memosFor(cat, state, '7').map((m) => m.key), ['ex7-001', 'cp7-001']);
  setMemo(state, '2:1.1', '   ', '2027-01-06');
  assert.equal('2:1.1' in state.memos, false);
});

test('store : une sauvegarde de la version 1 est convertie sans perte', () => {
  const old = {
    custom: [], qcm: { q1: { ok: 1, ko: 0 } }, log: { '2026-10-10': 12 }, cases: {}, exams: { 2: '2027-05-25' },
    progress: {
      a: { box: 4, due: '2026-10-20', seen: 5, ok: 5, first: '2026-09-01' },
      b: { box: 0, due: '2026-10-12', seen: 3, ok: 1, first: '2026-10-01' },
    },
  };
  const st = migrate(JSON.parse(JSON.stringify(old)));
  assert.equal(st.v, 2);
  assert.equal(st.progress.a.due, '2026-10-20'); // l'échéance ne bouge pas
  assert.equal(st.progress.a.s, 14);
  assert.equal(st.progress.a.last, '2026-10-06');
  assert.equal(st.progress.a.seen, 5);
  assert.equal(st.progress.b.s, 0.5);
  assert.ok(st.progress.b.d > st.progress.a.d); // plus d'échecs : plus difficile
  assert.equal(st.days['2026-10-10'].cards, 12);
  assert.equal(st.exams[2], '2027-05-25');
  assert.deepEqual(migrate(JSON.parse(JSON.stringify(st))), st); // déjà convertie : inchangée
});

test('journal : cumul du jour et des derniers jours', () => {
  const st = emptyState();
  track(st, NOW, { cards: 1, ok: 1, sec: 12 });
  track(st, NOW, { cards: 1, fresh: 1, sec: 8 });
  track(st, NOW, { qcm: 1 });
  assert.deepEqual(st.days['2026-10-12'], { cards: 2, ok: 1, sec: 20, fresh: 1, qcm: 1 });
  assert.equal(st.log['2026-10-12'], 3);
  track(st, new Date(2026, 9, 11), { cards: 5 });
  assert.equal(sumDays(st, NOW, 7, 'cards'), 7);
  assert.equal(sumDays(st, NOW, 1, 'cards'), 2);
});

test('mastery : moyenne pondérée, maîtrise d\'un chapitre et préparation d\'une UE', () => {
  assert.equal(weighted([{ weight: 1, value: 0.5 }, { weight: 3, value: null }]), 0.5);
  assert.equal(weighted([]), 0);
  const st = emptyState();
  const cards = [{ id: 'a' }, { id: 'b' }], qcm = [{ id: 'q' }];
  assert.equal(mastery({ cards, qcm }, st, '2026-10-12'), 0);
  st.progress.a = { s: 30, d: 5, last: '2026-10-12', due: '2026-11-11', seen: 3, ok: 3 };
  st.qcm.q = { ok: 1, ko: 0, good: true };
  const m = mastery({ cards, qcm }, st, '2026-10-12');
  assert.ok(Math.abs(m - (0.65 * 0.5 + 0.35)) < 1e-9);
  const r = readiness({ cards, qcm, cases: [], gens: [] }, st, 2, '2026-10-12');
  assert.ok(r.score > 0.4 && r.score < 0.7);
  st.mocks.push({ ue: 2, note: 14 });
  assert.ok(readiness({ cards, qcm, cases: [], gens: [] }, st, 2, '2026-10-12').score > r.score);
});

test('random : shuffle conserve les éléments, une graine redonne la même suite', () => {
  const a = [1, 2, 3, 4, 5];
  assert.deepEqual(shuffle(a).sort(), a);
  assert.deepEqual(a, [1, 2, 3, 4, 5]);
  const r1 = seeded(42), r2 = seeded(42), r3 = seeded(43);
  const s1 = [r1(), r1(), r1()];
  assert.deepEqual(s1, [r2(), r2(), r2()]);
  assert.notDeepEqual(s1, [r3(), r3(), r3()]);
  assert.ok(s1.every((x) => x >= 0 && x < 1));
});

test('search : insensible à la casse et aux accents', () => {
  assert.equal(normalize('Société À Mission'), 'societe a mission');
  assert.equal(matches('Taux réduit de TVA', 'tva reduit'), true);
  assert.equal(matches('Taux réduit de TVA', 'is'), false);
  assert.equal(matches('abc', ''), true);
});

test('router : analyse et construction des adresses', () => {
  assert.deepEqual(parseHash('#/review?ue=11&kind=calc'), { name: 'review', params: { ue: '11', kind: 'calc' } });
  assert.deepEqual(parseHash(''), { name: 'home', params: {} });
  assert.equal(hashOf('#/x', { a: '1', b: '', c: 'é &' }), '#/x?a=1&c=%C3%A9%20%26');
  assert.equal(hrefs.quiz({ ue: '4' }), '#/quiz?ue=4');
  assert.equal(hrefs.quiz({ mode: 'exam' }), '#/quiz?mode=exam');
  assert.equal(hrefs.chapter('2:2.1'), '#/ch?k=2%3A2.1');
  assert.equal(parseHash(hrefs.chapter('2:2.1')).params.k, '2:2.1');
  assert.equal(legacyRedirect('cards', { mode: 'notes', ue: '2' }), '#/notes?ue=2');
  assert.equal(legacyRedirect('exams', {}), null);
  assert.equal(legacyRedirect('cards', {}), null);
});
