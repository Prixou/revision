// Contexte de révision : réunit réglages, épreuves, plan et file du jour. Sans DOM.
import { addDays, daysBetween, today as todayOf } from './dates.js';
import { SESSION_MIN, buildPlan, daysForNewCards } from './plan.js';
import { autoNewPerDay, buildQueue, isHard, isNew, isWeakGen, newIntroducedToday } from './srs.js';
import { dayOf, sumDays } from './journal.js';
import { mastery } from './mastery.js';
import { isWeak } from './quiz.js';
import { QUIZ_SIZE } from '../config.js';

const PRACTICE_MIN = { case: 60, mock: 180, weak: 25, recap: 40 }; // durée d'une tâche sans support conseillé (minutes)

// UE préparées par l'utilisateur (toutes par défaut).
export function activeUes(cat, settings) {
  const on = (settings.ues || []).map(String).filter((u) => cat.hasUe(u));
  return on.length ? cat.ueKeys.filter((u) => on.includes(u)) : cat.ueKeys;
}

// Épreuves à venir ou passées : date officielle, remplacée par celle que l'utilisateur a saisie.
export function examList(cat, state, settings) {
  return activeUes(cat, settings).map((ue) => {
    const ep = cat.epreuves[ue] || {};
    return { ue, date: state.exams[ue] || ep.date, start: ep.start, end: ep.end };
  }).filter((e) => e.date);
}

export function visibleCards(cat, state, settings, { ue = '', kind = '', ch = '' } = {}) {
  const ues = activeUes(cat, settings);
  return cat.cardsFor(ue, kind, state.custom, ch).filter((c) => !state.hidden[c.id] && (ue || ues.includes(String(c.ue))));
}

export function studyContext(cat, store, now) {
  const { state, settings } = store;
  const t = todayOf(now);
  const ues = activeUes(cat, settings);
  const exams = examList(cat, state, settings);
  const start = settings.start || t;
  const cards = visibleCards(cat, state, settings);
  const unseen = cards.filter((c) => isNew(state.progress, c.id)).length;
  const newPerDay = settings.newPerDay || autoNewPerDay(unseen + newIntroducedToday(state.progress, now), daysForNewCards(t, start, exams));
  const plan = buildPlan({
    today: t, start, exams, rest: settings.rest, done: state.chapters, newPerDay, practice: settings.practice, doneToday: dayOf(state, now).chapters || 0,
    chapters: cat.chapters.filter((c) => ues.includes(c.ue)),
  });
  // Dans les trois dernières semaines, on vise une mémoire un peu plus sûre.
  const left = plan.first ? daysBetween(t, plan.first) : 99;
  const retention = left <= 21 && left >= 0 ? Math.min(0.95, settings.retention + 0.03) : settings.retention;
  // Ordre d'introduction : cartes personnelles, chapitres commencés, puis ordre du plan.
  const own = new Set(state.custom.map((c) => c.id));
  const rank = (c) => {
    if (own.has(c.id)) return -1e6;
    const r = plan.rank[c.ue + ':' + c.ch];
    return r == null ? 1e6 : r;
  };
  return { today: t, now, ues, exams, start, plan, cards, unseen, newPerDay, retention, rank, left };
}

export function queueFor(study, state, cards = study.cards) {
  return buildQueue(cards, state.progress, { now: study.now, newPerDay: study.newPerDay, rank: study.rank });
}

// Temps moyen par carte constaté sur les 14 derniers jours (secondes), pour estimer la durée d'une séance.
export function secondsPerCard(state, now) {
  const n = sumDays(state, now, 14, 'cards');
  return n >= 30 ? Math.min(40, Math.max(4, sumDays(state, now, 14, 'sec') / n)) : 12;
}

// Séance du jour : liste ordonnée de tâches { id, ok, left, done, min, item }.
// `min` est une estimation du temps restant, en minutes.
export function todayTasks(cat, store, study) {
  const { state } = store;
  const done = dayOf(state, study.now);
  const q = queueFor(study, state);
  const reviewed = Math.max(0, (done.cards || 0) - (done.fresh || 0));
  const sec = secondsPerCard(state, study.now);
  const day = study.plan.days[0] || { items: [], rest: false };
  const tasks = [];
  const add = (t) => tasks.push(Object.assign({ left: t.ok ? 0 : 1, done: 0, min: 0 }, t));

  if (q.reviews.length || reviewed) {
    add({ id: 'review', left: q.reviews.length, done: reviewed, ok: !q.reviews.length, min: q.reviews.length * sec / 60 });
  }
  if (done.chapters) add({ id: 'studied', done: done.chapters, ok: true });
  day.items.filter((i) => i.type === 'chapter').forEach((item) => add({ id: 'chapter', ok: false, item, min: SESSION_MIN }));
  if (!day.rest) {
    if (q.fresh.length || done.fresh) add({ id: 'new', left: q.fresh.length, done: done.fresh || 0, ok: !q.fresh.length, min: q.fresh.length * sec * 2.5 / 60 });
    const qcm = Math.max(0, QUIZ_SIZE - (done.qcm || 0));
    add({ id: 'qcm', left: qcm, done: done.qcm || 0, ok: !qcm, min: qcm * 0.7 });
    if (cat.gens.length) add({ id: 'ex', done: done.ex || 0, ok: !!done.ex, min: done.ex ? 0 : 8 });
  }
  const practice = { case: 'cases', mock: 'mocks' };
  day.items.filter((i) => i.type !== 'chapter').forEach((item) => {
    const ok = practice[item.type] ? !!done[practice[item.type]] : false;
    const pick = ok ? null : item.type === 'case' ? suggestCase(cat, state, item.ue) : item.type === 'mock' ? suggestMock(cat, state, item.ue) : null;
    add({ id: item.type, item, pick, ok, min: ok ? 0 : (pick && pick.minutes) || PRACTICE_MIN[item.type] || 0 });
  });
  return { tasks, queue: q, rest: day.rest };
}

// Cas conseillé pour une UE : jamais fait, puis à retravailler ; à égalité, un chapitre déjà étudié et un niveau simple.
export function suggestCase(cat, state, ue) {
  const score = (c) => {
    const r = state.cases[c.id];
    const studied = [c.ch].concat(c.chs || []).some((id) => state.chapters[c.ue + ':' + id]);
    return (r ? (r.ok ? 200 : 100) : 0) + (studied ? 0 : 10) + c.level;
  };
  return cat.casesFor(ue).slice().sort((a, b) => score(a) - score(b))[0] || null;
}

// Prochain sujet blanc d'une UE ; null quand ils sont tous faits.
export function suggestMock(cat, state, ue) {
  const done = new Set(state.mocks.map((m) => m.id));
  return cat.examsFor(ue).find((x) => !done.has(x.id)) || null;
}

// Exercice chiffré conseillé : d'abord ceux des chapitres commencés, jamais réussis deux fois de suite.
export function suggestGen(cat, state, study, rng = Math.random) {
  const list = cat.gens.filter((g) => study.ues.includes(String(g.ue)));
  if (!list.length) return null;
  const score = (g) => {
    const r = state.gen[g.id];
    const started = state.chapters[g.ue + ':' + g.ch] ? 0 : 2;
    return started + (r ? (isWeakGen(r) ? 0 : 4) : 1) + rng() * 0.9;
  };
  return list.map((g) => ({ g, k: score(g) })).sort((a, b) => a.k - b.k)[0].g;
}

// Points faibles d'une UE : ce qu'il faut retravailler en priorité.
export function ueWeakPoints(cat, state, settings, ue, day) {
  const cards = visibleCards(cat, state, settings, { ue });
  const started = cat.chaptersFor(ue).filter((c) => state.chapters[c.key])
    .map((c) => ({ c, m: mastery({ cards: cards.filter((x) => x.ch === c.id), qcm: cat.qcmFor(ue, c.id) }, state, day) }))
    .sort((a, b) => a.m - b.m);
  return {
    seen: cards.filter((c) => state.progress[c.id]).length,
    cards: cards.filter((c) => isHard(state.progress[c.id])).length,
    qcm: cat.qcmFor(ue).filter((q) => isWeak(state.qcm[q.id])).length,
    gens: cat.gensFor(ue).filter((g) => isWeakGen(state.gen[g.id])).length,
    chapter: started.length && started[0].m < 0.6 ? started[0].c : null,
  };
}

// Rappel d'inscription : visible à partir d'un mois avant l'ouverture et jusqu'à la clôture.
export function registrationNotice(cat, t) {
  const s = (cat.epreuves.session || {}).inscriptions;
  if (!s || t > s.to || t < addDays(s.from, -31)) return null;
  return { open: t >= s.from, from: s.from, to: s.to, days: daysBetween(t, t >= s.from ? s.to : s.from), text: s.text };
}
