// Sujets blancs : minuteur (survit à un rechargement), auto-correction par critères et note sur 20.

// Le brouillon garde l'heure de départ et le temps déjà écoulé : { id, startedAt (ms) | null, elapsed (ms), phase, marks }
export function startDraft(id, now) { return { id, startedAt: now, elapsed: 0, phase: 'run', marks: {} }; }
export function elapsedMs(draft, now) { return draft.elapsed + (draft.startedAt ? now - draft.startedAt : 0); }
export function pauseDraft(draft, now) { return Object.assign({}, draft, { elapsed: elapsedMs(draft, now), startedAt: null }); }
export function resumeDraft(draft, now) { return Object.assign({}, draft, { startedAt: now }); }

export function questionsOf(exam) {
  return exam.dossiers.flatMap((d, i) => d.questions.map((q, j) => ({ key: i + '.' + j, dossier: i, q })));
}

export function maxPoints(exam) { return round2(questionsOf(exam).reduce((a, x) => a + x.q.points, 0)); }

const round2 = (x) => Math.round(x * 100) / 100;

// Notes proposées pour une question : rien, un quart, la moitié, les trois quarts, tout, au quart de point près.
export function markSteps(points) {
  return [...new Set([0, 0.25, 0.5, 0.75].map((k) => Math.round(points * k * 4) / 4))].filter((x) => x < points).concat(points);
}

// marks : { clé de question: points obtenus }. La note est ramenée sur 20 et arrondie au quart de point.
export function gradeMock(exam, marks) {
  const rows = questionsOf(exam);
  const max = maxPoints(exam);
  const got = rows.reduce((a, x) => a + Math.min(x.q.points, Math.max(0, marks[x.key] || 0)), 0);
  const dossiers = exam.dossiers.map((d, i) => {
    const list = rows.filter((x) => x.dossier === i);
    return { title: d.title, max: round2(list.reduce((a, x) => a + x.q.points, 0)), got: round2(list.reduce((a, x) => a + (marks[x.key] || 0), 0)) };
  });
  return {
    note: Math.round(20 * got / max * 4) / 4, got: round2(got), max, dossiers,
    graded: rows.every((x) => marks[x.key] != null),
    lost: rows.filter((x) => (marks[x.key] || 0) < x.q.points / 2),
  };
}

// Règle d'obtention du DCG (arrêté du 4 août 2025) :
// moyenne générale d'au moins 10/20 et aucune note inférieure à 6. notes : [{ note (ou null), coef }]
export function diploma(notes) {
  const known = notes.filter((n) => n.note != null);
  const coef = notes.reduce((a, n) => a + n.coef, 0);
  const got = known.reduce((a, n) => a + n.note * n.coef, 0);
  const missing = notes.filter((n) => n.note == null).reduce((a, n) => a + n.coef, 0);
  const average = known.length ? got / known.reduce((a, n) => a + n.coef, 0) : null;
  return {
    average, eliminated: known.filter((n) => n.note < 6).length, complete: !missing,
    // moyenne à obtenir sur les épreuves restantes pour atteindre 10 de moyenne générale
    needed: missing ? Math.max(0, (10 * coef - got) / missing) : null,
    passed: !missing && got / coef >= 10 && known.every((n) => n.note >= 6),
  };
}
