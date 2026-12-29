import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPlan, daysForNewCards, milestones, phaseOf, sequence, sessionsFor } from '../js/core/plan.js';
import { addDays, daysBetween, weekday } from '../js/core/dates.js';

const EXAMS = [
  { ue: '10', date: '2027-05-24', start: '09:30' }, { ue: '2', date: '2027-05-25', start: '09:30' }, { ue: '11', date: '2027-05-25', start: '14:00' },
  { ue: '6', date: '2027-05-28', start: '09:30' }, { ue: '7', date: '2027-05-31', start: '14:00' }, { ue: '4', date: '2027-06-01', start: '09:30' },
];
const CHAPTERS = ['2', '4', '6', '7', '10', '11'].flatMap((ue) => Array.from({ length: 12 }, (_, i) => ({ key: ue + ':' + (i + 1), ue, load: 30 + 15 * (i % 3) })));
const T = '2026-12-29';
const flat = (p, type) => p.days.flatMap((d) => d.items.filter((i) => i.type === type).map((i) => ({ ...i, day: d.day })));

test('plan : durée en séances et dates charnières', () => {
  assert.deepEqual([0, 10, 45, 60, 100].map(sessionsFor), [1, 1, 2, 2, 3]);
  const m = milestones(T, '2027-05-24');
  assert.deepEqual(m, { learnEnd: '2027-04-11', finalStart: '2027-05-10' });
  assert.equal(phaseOf(T, m, '2027-06-01'), 'learn');
  assert.equal(phaseOf('2027-04-20', m, '2027-06-01'), 'consolidate');
  assert.equal(phaseOf('2027-05-12', m, '2027-06-01'), 'final');
  assert.equal(phaseOf('2027-06-02', m, '2027-06-01'), 'over');
});

test('plan : les UE alternent et avancent au même rythme', () => {
  const seq = sequence(CHAPTERS, {});
  assert.equal(seq.length, CHAPTERS.reduce((a, c) => a + sessionsFor(c.load), 0));
  seq.forEach((s, i) => { if (i) assert.notEqual(s.ue, seq[i - 1].ue); });
  const half = seq.slice(0, seq.length / 2);
  const per = Object.fromEntries(['2', '4', '6', '7', '10', '11'].map((ue) => [ue, half.filter((s) => s.ue === ue).length]));
  assert.ok(Math.max(...Object.values(per)) - Math.min(...Object.values(per)) <= 1);
  // l'ordre du programme est respecté dans chaque UE
  const order = seq.filter((s) => s.ue === '2').map((s) => Number(s.key.split(':')[1]));
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
});

test('plan : tous les chapitres sont placés avant la fin de l\'apprentissage, hors jours de repos', () => {
  const p = buildPlan({ today: T, exams: EXAMS, chapters: CHAPTERS, rest: [0] });
  const s = flat(p, 'chapter');
  assert.equal(s.length, sequence(CHAPTERS, {}).length);
  assert.ok(s.every((x) => x.day <= p.learnEnd && weekday(x.day) !== 0));
  assert.equal(p.phase, 'learn');
  assert.equal(p.days[p.days.length - 1].day, '2027-06-01');
  assert.ok(p.pace.perDay > 1 && p.pace.perDay < 3);
  const perDay = p.days.filter((d) => d.day <= p.learnEnd && weekday(d.day) !== 0).map((d) => d.items.filter((i) => i.type === 'chapter').length);
  assert.ok(Math.max(...perDay) - Math.min(...perDay) <= 1); // charge régulière
});

test('plan : une séance faite aujourd\'hui n\'est pas remplacée par une autre', () => {
  const few = CHAPTERS.filter((c) => Number(c.key.split(':')[1]) <= 3);
  const before = buildPlan({ today: T, exams: EXAMS, chapters: few });
  assert.equal(flat(before, 'chapter').filter((x) => x.day === T).length, 1);
  const first = before.days[0].items[0];
  const after = buildPlan({ today: T, exams: EXAMS, chapters: few, done: { [first.key]: { s: 1, done: first.of === 1, date: T } }, doneToday: 1 });
  assert.equal(flat(after, 'chapter').filter((x) => x.day === T).length, 0);
  assert.equal(flat(after, 'chapter').length, flat(before, 'chapter').length - 1);
});

test('plan : chaque UE a au moins un sujet blanc et l\'entraînement tourne', () => {
  const p = buildPlan({ today: T, exams: EXAMS, chapters: CHAPTERS, rest: [0] });
  const mocks = flat(p, 'mock');
  assert.deepEqual([...new Set(mocks.map((m) => m.ue))].sort(), ['10', '11', '2', '4', '6', '7']);
  assert.ok(flat(p, 'case').length >= 6);
  assert.ok(mocks.every((m) => m.day < p.finalStart));
  // stabilité : recalculé 10 jours plus tard, le calendrier des sujets blancs n'a pas bougé
  const later = buildPlan({ today: addDays(T, 10), start: T, exams: EXAMS, chapters: CHAPTERS, rest: [0] });
  assert.deepEqual(flat(later, 'mock'), mocks);
});

test('plan : cas et sujets blancs répartis également entre les UE, quel que soit le rythme', () => {
  const spread = (list) => { const n = {}; list.forEach((x) => { n[x.ue] = (n[x.ue] || 0) + 1; }); const v = ['2', '4', '6', '7', '10', '11'].map((ue) => n[ue] || 0); return Math.max(...v) - Math.min(...v); };
  [1, 2, 3].forEach((practice) => {
    const p = buildPlan({ today: T, exams: EXAMS, chapters: CHAPTERS, practice });
    assert.ok(spread(flat(p, 'case')) <= 1, 'cas, rythme ' + practice);
    assert.ok(spread(flat(p, 'mock')) <= 1, 'sujets, rythme ' + practice);
    const weeks = p.days.filter((d) => d.day <= p.learnEnd).length / 7;
    assert.ok(Math.abs(flat(p, 'case').length + flat(p, 'mock').filter((m) => m.day <= p.learnEnd).length - practice * weeks) <= practice);
    const later = buildPlan({ today: addDays(T, 17), start: T, exams: EXAMS, chapters: CHAPTERS, practice });
    assert.deepEqual(flat(later, 'case').filter((x) => x.day > addDays(T, 21)), flat(p, 'case').filter((x) => x.day > addDays(T, 21)));
  });
});

test('plan : la dernière ligne droite suit l\'ordre des épreuves', () => {
  const p = buildPlan({ today: T, exams: EXAMS, chapters: CHAPTERS, rest: [0] });
  const day = (d) => p.days.find((x) => x.day === d).items;
  assert.deepEqual(day('2027-05-23').map((i) => i.ue), ['10', '2', '11']); // veille : les épreuves du 24 et du 25
  assert.deepEqual(day('2027-05-24').map((i) => i.type + i.ue), ['exam10', 'recap2', 'recap11']);
  assert.deepEqual(day('2027-05-25').map((i) => i.type + i.ue), ['exam2', 'exam11', 'recap6']);
  assert.deepEqual(day('2027-06-01').map((i) => i.type + i.ue), ['exam4']);
});

test('plan : cas limites (en retard, pendant les épreuves, terminé)', () => {
  const late = buildPlan({ today: '2027-05-05', start: T, exams: EXAMS, chapters: CHAPTERS });
  assert.equal(late.phase, 'consolidate');
  assert.ok(flat(late, 'chapter').every((x) => x.day < late.finalStart)); // le retard est rattrapé avant le sprint
  const during = buildPlan({ today: '2027-05-26', start: T, exams: EXAMS, chapters: CHAPTERS });
  assert.deepEqual(during.exams.map((e) => e.ue), ['6', '7', '4']);
  assert.equal(during.phase, 'final');
  assert.equal(buildPlan({ today: '2027-06-02', start: T, exams: EXAMS, chapters: CHAPTERS }).phase, 'over');
  const day = buildPlan({ today: '2027-06-01', start: T, exams: EXAMS, chapters: CHAPTERS });
  assert.equal(day.days.length, 1);
});

test('plan : jours disponibles pour introduire les nouvelles cartes', () => {
  assert.equal(daysForNewCards(T, T, EXAMS), daysBetween(T, '2027-04-11') + 1);
  assert.ok(daysForNewCards('2027-04-20', T, EXAMS) <= 20);
  assert.equal(daysForNewCards('2027-07-01', T, EXAMS), 1);
});
