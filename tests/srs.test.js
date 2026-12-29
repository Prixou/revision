import test from 'node:test';
import assert from 'node:assert/strict';
import { initial, interval, nextDifficulty, nextStability, recall } from '../js/core/fsrs.js';
import {
  autoNewPerDay, buildQueue, forecast, interleave, isDue, isHard, isStrong, newIntroducedToday, nextProgress,
  previewDays, recallOn, streak, weakestForExam,
} from '../js/core/srs.js';
import { addDays, daysBetween, parseDay } from '../js/core/dates.js';

const NOW = new Date(2026, 9, 12, 10, 0, 0); // 12/10/2026
const card = (o) => Object.assign({ s: 10, d: 5, due: '2026-10-12', last: '2026-10-02', first: '2026-09-01', seen: 3, ok: 3, lapses: 0 }, o);

test('fsrs : la stabilité est le délai où la probabilité de rappel vaut 90 %', () => {
  for (const s of [0.5, 3, 40]) {
    assert.ok(Math.abs(recall(s, s) - 0.9) < 1e-12);
    assert.ok(Math.abs(interval(s, 0.9) - s) < 1e-9);
  }
  assert.equal(recall(0, 5), 1);
  assert.ok(interval(10, 0.95) < 10 && interval(10, 0.85) > 10); // plus on vise haut, plus on révise tôt
});

test('fsrs : ordre des notes et effet d\'un oubli', () => {
  const s = [1, 2, 3, 4].map((g) => initial(g).s);
  assert.deepEqual(s, [...s].sort((a, b) => a - b));
  const d = [1, 2, 3, 4].map((g) => initial(g).d);
  assert.deepEqual(d, [...d].sort((a, b) => b - a));
  const p = { s: 10, d: 5 };
  const [again, hard, good, easy] = [1, 2, 3, 4].map((g) => nextStability(p, g, 10));
  assert.ok(again < p.s && p.s < hard && hard < good && good < easy);
  assert.ok(nextDifficulty(5, 1) > 5 && nextDifficulty(5, 4) < 5);
  assert.ok(nextDifficulty(9.9, 1) <= 10 && nextDifficulty(1.1, 4) >= 1);
  // réviser au bon moment (rappel devenu incertain) renforce plus que réviser trop tôt
  assert.ok(nextStability(p, 3, 10) > nextStability(p, 3, 2));
});

test('srs : première réponse et enchaînement de réussites', () => {
  let p = nextProgress(undefined, 'good', NOW);
  assert.deepEqual([p.seen, p.ok, p.due, p.first, p.last], [1, 1, '2026-10-15', '2026-10-12', '2026-10-12']);
  let previous = 3;
  for (let i = 0; i < 6; i++) { // chaque réussite à l'échéance allonge l'intervalle
    p = nextProgress(p, 'good', parseDay(p.due));
    const days = daysBetween(p.last, p.due);
    assert.ok(days > previous, days + ' > ' + previous);
    previous = days;
  }
  assert.ok(isStrong(p));
});

test('srs : « à revoir » reste à faire aujourd\'hui et réduit la stabilité', () => {
  const p = nextProgress(card({ s: 30, last: '2026-09-12' }), 'again', NOW);
  assert.equal(p.due, '2026-10-12');
  assert.ok(p.s < 10);
  assert.equal(p.ok, 3);
  assert.equal(p.lapses, 1);
  const q = nextProgress(p, 'good', NOW); // revue réussie le même jour
  assert.ok(q.due > '2026-10-12' && q.due < '2026-10-20');
});

test('srs : aperçu des délais, dans l\'ordre des boutons', () => {
  const v = previewDays(card(), NOW, { retention: 0.9 });
  assert.ok(v.again === 0 && v.again < v.hard && v.hard < v.good && v.good < v.easy);
  const strict = previewDays(card(), NOW, { retention: 0.95 });
  assert.ok(strict.good < v.good);
});

test('srs : file du jour = révisions les plus fragiles + nouvelles cartes dans l\'ordre du plan', () => {
  const cards = Array.from({ length: 50 }, (_, i) => ({ id: 'c' + i, ch: i % 2 ? 'b' : 'a' }));
  const progress = {
    c0: card({ s: 20 }), c3: card({ s: 2 }),
    c1: card({ due: '2026-10-20' }),
    c2: card({ first: '2026-10-12', due: '2026-10-15' }), // introduite aujourd'hui
  };
  assert.equal(newIntroducedToday(progress, NOW), 1);
  assert.equal(isDue(progress, 'c1', NOW), false);
  const q = buildQueue(cards, progress, { now: NOW, newPerDay: 20, rank: (c) => (c.ch === 'b' ? 0 : 1) });
  assert.deepEqual(q.reviews.map((c) => c.id), ['c3', 'c0']); // la plus oubliée d'abord
  assert.equal(q.fresh.length, 19); // 20 - 1 déjà introduite aujourd'hui
  assert.ok(q.fresh.every((c) => c.ch === 'b'));
  assert.equal(q.freshTotal, 46);
});

test('srs : alternance révisions et nouveautés', () => {
  assert.deepEqual(interleave([1, 2, 3, 4, 5, 6], ['a', 'b', 'c'], 3), [1, 2, 3, 'a', 4, 5, 6, 'b', 'c']);
  assert.deepEqual(interleave([], ['a']), ['a']);
});

test('srs : rythme automatique borné', () => {
  assert.equal(autoNewPerDay(1000, 50), 20);
  assert.equal(autoNewPerDay(10, 50), 8);
  assert.equal(autoNewPerDay(5000, 10), 40);
  assert.equal(autoNewPerDay(0, 10), 0);
});

test('srs : cartes difficiles, fragiles avant l\'épreuve et charge à venir', () => {
  assert.equal(isHard(card({ seen: 4, ok: 1 })), true);
  assert.equal(isHard(card({ d: 9 })), true);
  assert.equal(isHard(card()), false);
  assert.equal(isHard(undefined), false);
  assert.equal(recallOn(undefined, '2026-10-12'), 0);
  const progress = { a: card({ s: 50 }), b: card({ s: 1 }) };
  assert.deepEqual(weakestForExam([{ id: 'a' }, { id: 'b' }, { id: 'z' }], progress, '2026-11-01').map((c) => c.id), ['b', 'a']);
  const f = forecast(['a', 'b', 'c'], { a: card({ due: '2026-10-01' }), b: card({ due: addDays('2026-10-12', 2) }), c: card({ due: '2027-01-01' }) }, 7, NOW);
  assert.deepEqual(f, [1, 0, 1, 0, 0, 0, 0]);
});

test('srs : série de jours, avec jours de repos', () => {
  const log = { '2026-10-12': 3, '2026-10-11': 1, '2026-10-10': 5, '2026-10-08': 2 };
  assert.equal(streak(log, NOW), 3);
  assert.equal(streak({ '2026-10-11': 1, '2026-10-10': 1 }, NOW), 2); // journée en cours non encore commencée
  assert.equal(streak({}, NOW), 0);
  // dimanche 11/10 chômé : la série continue
  assert.equal(streak({ '2026-10-12': 1, '2026-10-10': 1 }, NOW, [0]), 2);
  assert.equal(streak({ '2026-10-12': 1, '2026-10-10': 1 }, NOW, []), 1);
});
