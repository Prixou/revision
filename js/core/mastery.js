// Mesure de la préparation, par chapitre et par UE. Ce sont des indicateurs de travail, pas des notes prédites.
import { isStrong, recallOn } from './srs.js';

// Un QCM est « acquis » si la dernière réponse était bonne (à défaut : plus de réussites que d'échecs).
export function qcmKnown(rec) {
  if (!rec) return false;
  return rec.good != null ? rec.good : rec.ok > rec.ko;
}

export function cardStats(cards, progress, day) {
  let seen = 0, strong = 0, due = 0, recall = 0;
  cards.forEach((c) => {
    const p = progress[c.id];
    if (!p) return;
    seen++;
    if (isStrong(p)) strong++;
    if (p.due <= day) due++;
    recall += recallOn(p, day);
  });
  return { total: cards.length, seen, strong, due, recall: cards.length ? recall / cards.length : 0 };
}

export function qcmStats(list, state) {
  const seen = list.filter((q) => state[q.id]).length;
  const known = list.filter((q) => qcmKnown(state[q.id])).length;
  return { total: list.length, seen, known };
}

// Moyenne pondérée des composantes présentes (une composante sans contenu est ignorée).
export function weighted(parts) {
  const used = parts.filter((p) => p.value != null);
  const w = used.reduce((a, p) => a + p.weight, 0);
  return w ? used.reduce((a, p) => a + p.weight * p.value, 0) / w : 0;
}

// Maîtrise d'un ensemble de contenus (chapitre ou UE), de 0 à 1 : mémoire des cartes et réussite aux QCM.
export function mastery({ cards, qcm }, state, day) {
  const c = cardStats(cards, state.progress, day);
  const q = qcmStats(qcm, state.qcm);
  return weighted([
    { weight: 0.65, value: c.total ? c.recall : null },
    { weight: 0.35, value: q.total ? q.known / q.total : null },
  ]);
}

// Indice de préparation d'une UE : mémoire 45 %, QCM 20 %, entraînement (cas, exercices, sujets blancs) 35 %.
export function readiness({ cards, qcm, cases, gens }, state, ue, day) {
  const c = cardStats(cards, state.progress, day);
  const q = qcmStats(qcm, state.qcm);
  const share = (list, ok) => (list.length ? list.filter(ok).length / list.length : null);
  const mocks = state.mocks.filter((m) => String(m.ue) === String(ue));
  const mock = mocks.length ? Math.min(1, mocks.slice(-2).reduce((a, m) => a + m.note, 0) / mocks.slice(-2).length / 14) : 0;
  const practice = weighted([
    { weight: 0.35, value: share(cases, (x) => state.cases[x.id] && state.cases[x.id].ok) },
    { weight: 0.3, value: share(gens, (x) => state.gen[x.id] && state.gen[x.id].run >= 2) },
    { weight: 0.35, value: mock },
  ]);
  const score = weighted([
    { weight: 0.45, value: c.total ? c.recall : null },
    { weight: 0.2, value: q.total ? q.known / q.total : null },
    { weight: 0.35, value: practice },
  ]);
  return { score, memory: c.recall, qcm: q.total ? q.known / q.total : 0, practice, cards: c };
}
