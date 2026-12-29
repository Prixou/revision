// Logique des QCM (sans DOM) : choix des questions, mélange des réponses, notation du QCM chronométré.
import { shuffle } from './random.js';
import { today } from './dates.js';
import { qcmKnown } from './mastery.js';

// On mélange l'ordre des choix : sinon la bonne réponse se devine à sa position.
export function withShuffledChoices(q, rng = Math.random) {
  const order = shuffle(q.choices.map((_, i) => i), rng);
  return Object.assign({}, q, {
    choices: order.map(i => q.choices[i]),
    answer: order.indexOf(q.answer),
  });
}

// Une question est « fragile » tant que la dernière réponse était fausse.
export function isWeak(rec) { return !!rec && !qcmKnown(rec); }

export function recordAnswer(qcmState, q, idx, now = new Date()) {
  const rec = qcmState[q.id] || { ok: 0, ko: 0 };
  const good = idx === q.answer;
  if (good) rec.ok++; else rec.ko++;
  rec.good = good;
  rec.last = today(now);
  qcmState[q.id] = rec;
  return good;
}

// Priorité : erreurs récentes, puis questions jamais vues, puis les plus anciennes ; tirage au sort à égalité.
export function pickQuestions(pool, qcmState, n, rng = Math.random) {
  const key = (q) => {
    const rec = qcmState[q.id];
    if (!rec) return '1';
    return isWeak(rec) ? '0' : '2' + (rec.last || '');
  };
  // Au plus la moitié d'erreurs, pour mêler consolidation et découverte
  const sorted = shuffle(pool, rng).map((q) => ({ q, k: key(q) })).sort((a, b) => (a.k < b.k ? -1 : a.k > b.k ? 1 : 0));
  const weak = sorted.filter((x) => x.k === '0').slice(0, Math.ceil(n / 2));
  const rest = sorted.filter((x) => x.k !== '0');
  const extra = sorted.filter((x) => x.k === '0').slice(weak.length);
  return shuffle(weak.concat(rest, extra).slice(0, n).map((x) => x.q), rng);
}

// rows : [{ q, picked }] — picked null = sans réponse. Note sur 20, détail par UE, erreurs.
export function scoreExam(rows) {
  const byUe = {};
  rows.forEach(r => {
    const k = r.q.ue;
    byUe[k] = byUe[k] || { ok: 0, n: 0 };
    byUe[k].n++;
    if (r.picked === r.q.answer) byUe[k].ok++;
  });
  const total = rows.filter(r => r.picked === r.q.answer).length;
  return {
    total,
    byUe,
    mistakes: rows.filter(r => r.picked !== r.q.answer),
    note20: rows.length ? Math.round(20 * total / rows.length * 10) / 10 : 0,
  };
}
