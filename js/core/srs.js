// Répétition espacée : mise à jour d'une carte après réponse et construction de la file du jour.
// Le modèle de mémoire est dans fsrs.js. Fonctions pures, sans accès au DOM ni au stockage.
import { LEGACY_INTERVALS, NEW_MAX, NEW_MIN, STRONG_DAYS } from '../config.js';
import { GRADES, initial, interval, nextDifficulty, nextStability, recall } from './fsrs.js';
import { today as todayOf, addDays, dayStr, daysBetween, inDays } from './dates.js';

const round2 = (x) => Math.round(x * 100) / 100;

// Entrée de progression : { s, d, due, last, first, seen, ok, lapses }
// grade : 'again' | 'hard' | 'good' | 'easy'. `fuzz` (−1 à 1) étale les échéances de quelques pour cent.
export function nextProgress(prev, grade, now = new Date(), { retention = 0.9, fuzz = 0 } = {}) {
  const t = todayOf(now);
  const g = GRADES[grade];
  const mem = prev && prev.s
    ? { s: nextStability(prev, g, daysBetween(prev.last, t)), d: nextDifficulty(prev.d, g) }
    : initial(g);
  const days = g === GRADES.again ? 0 : Math.max(1, Math.round(interval(mem.s, retention) * (1 + 0.08 * fuzz)));
  const p = prev || { seen: 0, ok: 0, lapses: 0, first: t };
  return {
    s: round2(mem.s), d: round2(mem.d), due: inDays(days, now), last: t, first: p.first || t,
    seen: p.seen + 1,
    ok: p.ok + (g >= GRADES.good ? 1 : 0),
    lapses: (p.lapses || 0) + (g === GRADES.again && p.seen > 0 ? 1 : 0),
  };
}

// Nombre de jours avant la prochaine révision, pour chaque note possible (affiché sous les boutons).
export function previewDays(prev, now, options) {
  const out = {};
  Object.keys(GRADES).forEach((g) => { out[g] = daysBetween(todayOf(now), nextProgress(prev, g, now, options).due); });
  return out;
}

// Convertit une entrée de la version 1 (boîte de Leitner) : la boîte devient une stabilité équivalente.
export function upgradeProgress(p) {
  if (!p || p.s) return p;
  const days = LEGACY_INTERVALS[Math.min(p.box || 0, LEGACY_INTERVALS.length - 1)];
  const success = p.seen ? Math.min(1, p.ok / p.seen) : 0.5;
  return {
    s: Math.max(0.5, days), d: round2(4 + 4 * (1 - success)),
    due: p.due, last: addDays(p.due, -days), first: p.first || p.due,
    seen: p.seen || 1, ok: p.ok || 0, lapses: Math.max(0, (p.seen || 0) - (p.ok || 0)),
  };
}

export function isDue(progress, id, now = new Date()) {
  const p = progress[id];
  return !!p && p.due <= todayOf(now);
}

export function isNew(progress, id) { return !progress[id]; }

export function isStrong(p) { return !!p && p.s >= STRONG_DAYS; }

// Carte difficile : souvent ratée, ou jugée difficile par le modèle.
export function isHard(p) { return !!p && p.seen >= 2 && (p.ok / p.seen < 0.5 || p.d >= 8.5); }

// Exercice chiffré à retravailler : pas encore réussi deux fois de suite.
export function isWeakGen(r) { return !!r && (r.run || 0) < 2; }

// Probabilité de se souvenir d'une carte à une date donnée (0 si elle n'a jamais été vue).
export function recallOn(p, day) { return p && p.s ? recall(daysBetween(p.last, day), p.s) : 0; }

export function newIntroducedToday(progress, now = new Date()) {
  const t = todayOf(now);
  return Object.keys(progress).filter((id) => progress[id].first === t).length;
}

// Rythme automatique : tout voir en `days` jours, dans des bornes raisonnables.
export function autoNewPerDay(unseen, days) {
  if (unseen <= 0) return 0;
  return Math.min(NEW_MAX, Math.max(NEW_MIN, Math.ceil(unseen / Math.max(1, days))));
}

// File du jour : révisions échues (les plus fragiles d'abord) + nouvelles cartes dans la limite quotidienne.
// `rank(card)` donne l'ordre d'introduction des nouvelles cartes (ordre du plan de révision).
export function buildQueue(cards, progress, { now = new Date(), newPerDay = NEW_MIN, rank = () => 0 } = {}) {
  const t = todayOf(now);
  const allowed = Math.max(0, newPerDay - newIntroducedToday(progress, now));
  const reviews = cards.filter((c) => isDue(progress, c.id, now))
    .map((c) => ({ c, r: recallOn(progress[c.id], t) }))
    .sort((a, b) => a.r - b.r).map((x) => x.c);
  const fresh = cards.filter((c) => isNew(progress, c.id))
    .map((c, i) => ({ c, k: rank(c), i }))
    .sort((a, b) => a.k - b.k || a.i - b.i).map((x) => x.c);
  return { reviews, fresh: fresh.slice(0, allowed), freshTotal: fresh.length };
}

// Alterne révisions et nouveautés : une nouvelle carte toutes les `every` révisions, le reste à la fin.
export function interleave(reviews, fresh, every = 3) {
  const out = [];
  let f = 0;
  reviews.forEach((c, i) => {
    out.push(c);
    if ((i + 1) % every === 0 && f < fresh.length) out.push(fresh[f++]);
  });
  return out.concat(fresh.slice(f));
}

// Révision finale : cartes déjà vues, de la plus fragile à la plus sûre à la date de l'épreuve.
export function weakestForExam(cards, progress, examDay) {
  return cards.filter((c) => progress[c.id])
    .map((c) => ({ c, r: recallOn(progress[c.id], examDay) }))
    .sort((a, b) => a.r - b.r).map((x) => x.c);
}

// Nombre de révisions prévues pour chacun des `n` prochains jours (les retards comptent aujourd'hui).
export function forecast(ids, progress, n, now = new Date()) {
  const t = todayOf(now);
  const out = new Array(n).fill(0);
  ids.forEach((id) => {
    const p = progress[id];
    if (!p) return;
    const k = Math.max(0, daysBetween(t, p.due));
    if (k < n) out[k]++;
  });
  return out;
}

// Jours consécutifs révisés (la série n'est pas cassée tant que la journée n'est pas finie).
// Les jours de repos prévus (0 = dimanche…) ne cassent pas la série.
export function streak(log, now = new Date(), rest = []) {
  let n = 0;
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!log[dayStr(d)]) d.setDate(d.getDate() - 1);
  for (let guard = 0; guard < 1000; guard++) {
    if (log[dayStr(d)]) n++;
    else if (!rest.includes(d.getDay())) break;
    d.setDate(d.getDate() - 1);
  }
  return n;
}
