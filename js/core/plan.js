// Plan de révision jusqu'aux épreuves. Fonction pure et déterministe, recalculée à chaque ouverture à partir
// de ce qui reste à faire : un retard (ou une avance) est donc absorbé sans intervention.
//
// Trois phases, calées sur la première épreuve :
//   learn        apprentissage : tous les chapitres, UE alternées, un à trois entraînements par semaine
//   consolidate  consolidation : points faibles, deux sujets blancs par semaine
//   final        dernière ligne droite : formulaire, synthèses, erreurs, dans l'ordre des épreuves
import { addDays, daysBetween, weekday } from './dates.js';

export const SESSION_MIN = 30;   // durée d'une séance de chapitre (minutes)
const NEW_CARD_MIN = 1.6;        // coût moyen d'une nouvelle carte, révisions ultérieures comprises (minutes)
const DAILY_MIN = 15;            // QCM et exercice chiffré du jour (minutes)
const FIRST_MOCK_WEEK = 6;       // à partir de cette semaine, un sujet blanc remplace un cas, une semaine sur deux

export const PHASES = {
  learn: { label: 'Apprentissage', tip: 'Avance chapitre par chapitre, révise tes cartes chaque jour et fais chaque semaine les cas pratiques prévus.' },
  consolidate: { label: 'Consolidation', tip: 'Le programme est vu : travaille tes points faibles et enchaîne deux sujets blancs par semaine.' },
  final: { label: 'Dernière ligne droite', tip: 'Plus de nouveau chapitre : l\'essentiel à écouter, formulaire, synthèses, erreurs et cartes fragiles, dans l\'ordre des épreuves.' },
  over: { label: 'Épreuves terminées', tip: 'Bravo, c\'est fini.' },
};

export function sessionsFor(load) { return Math.max(1, Math.round((load || 0) / SESSION_MIN)); }

// Dates charnières. `start` = premier jour du plan : il fige les proportions pour que les phases ne glissent pas.
export function milestones(start, first) {
  const total = Math.max(1, daysBetween(start, first));
  const reserve = Math.min(42, Math.round(total * 0.35)); // consolidation + dernière ligne droite
  const sprint = Math.min(14, Math.round(total * 0.12));
  return { learnEnd: addDays(first, -reserve - 1), finalStart: addDays(first, -sprint) };
}

export function phaseOf(day, { learnEnd, finalStart }, last) {
  if (day > last) return 'over';
  if (day >= finalStart) return 'final';
  return day <= learnEnd ? 'learn' : 'consolidate';
}

// Ordre des séances : chaque UE avance au même rythme relatif, sans deux séances d'affilée sur la même UE.
export function sequence(chapters, done) {
  const queues = {}, total = {}, placed = {};
  chapters.forEach((c) => {
    const st = done[c.key];
    if (st && st.done) return;
    const of = sessionsFor(c.load);
    const from = Math.min(of - 1, (st && st.s) || 0);
    for (let part = from + 1; part <= of; part++) (queues[c.ue] = queues[c.ue] || []).push({ type: 'chapter', key: c.key, ue: String(c.ue), part, of });
  });
  Object.keys(queues).forEach((ue) => { total[ue] = queues[ue].length; placed[ue] = 0; });
  const out = [];
  let prev = null;
  while (Object.values(queues).some((q) => q.length)) {
    const open = Object.keys(queues).filter((ue) => queues[ue].length);
    const pool = open.length > 1 ? open.filter((ue) => ue !== prev) : open;
    const ue = pool.reduce((best, u) => ((placed[u] + 0.5) / total[u] < (placed[best] + 0.5) / total[best] ? u : best));
    out.push(queues[ue].shift());
    placed[ue]++;
    prev = ue;
  }
  return out;
}

function range(from, to) {
  const out = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
}

// Nombre de sujets blancs prévus avant la semaine w de l'apprentissage.
const mocksBefore = (w) => Math.max(0, Math.ceil((w - FIRST_MOCK_WEEK) / 2));

// exams : [{ ue, date }] ; chapters : [{ key, ue, load }] dans l'ordre du programme ; done : { clé: { s, done } }
// practice : entraînements (cas ou sujets blancs) par semaine pendant l'apprentissage.
// doneToday : séances de chapitre déjà faites aujourd'hui (elles comptent dans le quota du jour).
export function buildPlan({ today, start = today, exams, chapters, done = {}, rest = [], newPerDay = 0, doneToday = 0, practice = 1 }) {
  const list = exams.filter((e) => e.date >= today).sort((a, b) => (a.date + (a.start || '') < b.date + (b.start || '') ? -1 : 1));
  if (!list.length) return { phase: 'over', days: [], rank: {}, exams: [], pace: { sessions: 0, days: 0, perDay: 0, minutes: 0 } };
  const ues = list.map((e) => String(e.ue));
  const first = exams.reduce((a, e) => (e.date < a ? e.date : a), exams[0].date);
  const last = list[list.length - 1].date;
  const marks = milestones(start < today ? start : today, first);
  const free = (d) => !rest.includes(weekday(d));

  const all = range(today, last).map((day) => ({ day, phase: phaseOf(day, marks, last), rest: false, items: [] }));
  const byDay = Object.fromEntries(all.map((d) => [d.day, d]));

  // 1. Chapitres : répartis régulièrement jusqu'à la fin de l'apprentissage (ou, en retard, jusqu'au sprint final)
  const sessions = sequence(chapters.filter((c) => ues.includes(String(c.ue))), done);
  let studyDays = all.filter((d) => d.day <= marks.learnEnd && free(d.day));
  if (!studyDays.length) studyDays = all.filter((d) => d.day < marks.finalStart && free(d.day));
  if (!studyDays.length) studyDays = all.filter((d) => d.day < first).slice(0, 7);
  if (!studyDays.length) studyDays = all.slice(0, 1);
  const quota = sessions.length + doneToday;
  sessions.forEach((s, i) => { studyDays[Math.floor((i + doneToday) * studyDays.length / quota)].items.push(s); });

  // 2. Entraînement : des cas pratiques, puis des sujets blancs. Les rotations d'UE sont calées sur le numéro de
  //    semaine ou de jour depuis le début du plan : elles ne changent pas quand le plan est recalculé.
  const origin = start < today ? start : today;
  const at = (i) => ues[((i % ues.length) + ues.length) % ues.length];
  const weeks = {};
  all.filter((d) => d.phase !== 'final' && free(d.day)).forEach((d) => {
    const w = Math.floor(daysBetween(origin, d.day) / 7);
    (weeks[w] = weeks[w] || []).push(d);
  });
  const learnWeeks = Math.floor((daysBetween(origin, marks.learnEnd) + 1) / 7);
  Object.keys(weeks).map(Number).forEach((w) => {
    const days = weeks[w];
    const end = days[days.length - 1];
    if (end.phase === 'learn') {
      const mock = w >= FIRST_MOCK_WEEK && (w - FIRST_MOCK_WEEK) % 2 === 0;
      const n = Math.min(practice, days.length);
      for (let k = 1; k < n || (k === n && !mock); k++) days[Math.round(k * days.length / n) - 1].items.push({ type: 'case', ue: at(w * practice - mocksBefore(w) + k - 1) });
      if (mock) end.items.push({ type: 'mock', ue: at(mocksBefore(w)) });
      return;
    }
    const mid = days[Math.floor((days.length - 1) / 2)];
    const i = mocksBefore(Math.min(w, learnWeeks)) + 2 * Math.max(0, w - learnWeeks);
    if (mid !== end) mid.items.push({ type: 'mock', ue: at(i) });
    end.items.push({ type: 'mock', ue: at(i + 1) });
  });
  all.filter((d) => d.phase === 'consolidate' && free(d.day) && !d.items.length).forEach((d) => {
    const i = daysBetween(origin, d.day);
    d.items.push({ type: 'weak', ue: at(2 * i) }, { type: 'weak', ue: at(2 * i + 1) });
  });

  // 3. Dernière ligne droite : toutes les UE tournent, puis seulement la ou les prochaines épreuves
  all.filter((d) => d.phase === 'final').forEach((d) => {
    const near = daysBetween(d.day, first) <= 3;
    list.filter((e) => e.date === d.day).forEach((e) => d.items.push({ type: 'exam', ue: String(e.ue), start: e.start, end: e.end }));
    if (!near && !free(d.day)) return;
    const upcoming = list.filter((e) => e.date > d.day);
    if (!upcoming.length) return;
    const i = daysBetween(marks.finalStart, d.day);
    const focus = near
      ? upcoming.filter((e) => daysBetween(upcoming[0].date, e.date) <= 1).map((e) => String(e.ue))
      : [at(2 * i), at(2 * i + 1)];
    [...new Set(focus)].forEach((ue) => d.items.push({ type: 'recap', ue }));
  });
  all.forEach((d) => { d.rest = !d.items.length; });

  // Rang d'introduction des nouvelles cartes : chapitres commencés d'abord, puis ordre du plan
  const rank = {};
  Object.keys(done).sort((a, b) => ((done[a].date || '') < (done[b].date || '') ? -1 : 1)).forEach((k, i) => { rank[k] = i - 10000; });
  sessions.forEach((s, i) => { if (rank[s.key] == null) rank[s.key] = i; });

  const perDay = quota / studyDays.length;
  return {
    phase: byDay[today].phase, first, last, ...marks, exams: list, days: all, rank,
    pace: { sessions: sessions.length, days: studyDays.length, perDay, minutes: Math.round(perDay * SESSION_MIN + newPerDay * NEW_CARD_MIN + DAILY_MIN) },
  };
}

// Jours d'étude restants avant la fin de l'introduction des nouvelles cartes (tout doit être vu avant le sprint final).
export function daysForNewCards(today, start, exams) {
  const future = exams.filter((e) => e.date >= today);
  if (!future.length) return 1;
  const first = future.reduce((a, e) => (e.date < a ? e.date : a), future[0].date);
  const { learnEnd, finalStart } = milestones(start < today ? start : today, first);
  const target = today <= learnEnd ? learnEnd : addDays(finalStart, -1);
  return Math.max(1, daysBetween(today, target) + 1);
}
