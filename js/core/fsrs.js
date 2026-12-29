// FSRS-5 (Free Spaced Repetition Scheduler) : modèle de mémoire à deux variables par carte.
//   s (stabilité)  : nombre de jours au bout desquels la probabilité de se souvenir tombe à 90 %
//   d (difficulté) : de 1 (facile) à 10 (difficile)
// Poids par défaut publiés par le projet open source FSRS. Fonctions pures, sans date ni stockage.

const W = [0.40255, 1.18385, 3.173, 15.69105, 7.1949, 0.5345, 1.4604, 0.0046, 1.54575, 0.1192,
  1.01925, 1.9395, 0.11, 0.29605, 2.2698, 0.2315, 2.9898, 0.51655, 0.6621];
const DECAY = -0.5;
const FACTOR = 19 / 81; // calé pour que recall(s, s) = 0,9
const S_MIN = 0.1, S_MAX = 3650;

export const GRADES = { again: 1, hard: 2, good: 3, easy: 4 };

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const startDifficulty = (g) => W[4] - Math.exp(W[5] * (g - 1)) + 1;

// Probabilité de se souvenir `days` jours après la dernière révision.
export function recall(days, s) { return (1 + FACTOR * Math.max(0, days) / s) ** DECAY; }

// Délai (en jours) avant que cette probabilité ne descende à `retention`.
export function interval(s, retention) { return (s / FACTOR) * (retention ** (1 / DECAY) - 1); }

export function initial(g) { return { s: W[g - 1], d: clamp(startDifficulty(g), 1, 10) }; }

export function nextDifficulty(d, g) {
  const moved = d - W[6] * (g - 3) * (10 - d) / 9;
  return clamp(W[7] * startDifficulty(4) + (1 - W[7]) * moved, 1, 10); // léger retour vers la moyenne
}

export function nextStability({ s, d }, g, days) {
  if (days <= 0) return clamp(s * Math.exp(W[17] * (g - 3 + W[18])), S_MIN, S_MAX); // revue le même jour
  const r = recall(days, s);
  if (g === GRADES.again) {
    const lapse = W[11] * d ** -W[12] * ((s + 1) ** W[13] - 1) * Math.exp(W[14] * (1 - r));
    return clamp(Math.min(s, lapse), S_MIN, S_MAX);
  }
  const bonus = g === GRADES.hard ? W[15] : g === GRADES.easy ? W[16] : 1;
  const gain = Math.exp(W[8]) * (11 - d) * s ** -W[9] * (Math.exp(W[10] * (1 - r)) - 1) * bonus;
  return clamp(s * (1 + gain), S_MIN, S_MAX);
}
