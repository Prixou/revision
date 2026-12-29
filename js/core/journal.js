// Journal quotidien : ce qui a été fait chaque jour (alimente la série, la séance du jour et le suivi).
//   log[jour]  : nombre total de réponses (cartes, QCM, exercices) — sert à la série de jours
//   days[jour] : détail { cards, fresh, ok, qcm, qcmOk, ex, exOk, cases, mocks, chapters, sec }
import { addDays, today } from './dates.js';

const ANSWERS = ['cards', 'qcm', 'ex', 'cases', 'mocks', 'chapters'];

export function track(state, now, patch) {
  const t = today(now);
  const day = state.days[t] = Object.assign({}, state.days[t]);
  Object.keys(patch).forEach((k) => { day[k] = (day[k] || 0) + patch[k]; });
  const n = ANSWERS.reduce((a, k) => a + (patch[k] || 0), 0);
  if (n) state.log[t] = (state.log[t] || 0) + n;
}

export function dayOf(state, now) { return state.days[today(now)] || {}; }

// Somme d'un indicateur sur les `n` derniers jours (aujourd'hui inclus).
export function sumDays(state, now, n, key) {
  let total = 0;
  for (let i = 0; i < n; i++) total += ((state.days[addDays(today(now), -i)] || {})[key]) || 0;
  return total;
}
