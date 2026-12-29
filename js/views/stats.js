// Mon suivi : préparation par UE, activité, charge à venir, notes des sujets blancs et simulateur de diplôme.
import { h } from '../ui/dom.js';
import { notice, plural, tableNode, tile } from '../ui/components.js';
import { columns, heatmap, meter } from '../ui/charts.js';
import { hrefs } from '../ui/router.js';
import { addDays, frDay, weekday } from '../core/dates.js';
import { forecast, streak } from '../core/srs.js';
import { sumDays } from '../core/journal.js';
import { readiness } from '../core/mastery.js';
import { diploma } from '../core/mock.js';

const HEAT_WEEKS = 18;
const fr1 = (x) => (Math.round(x * 10) / 10).toFixed(1).replace('.', ',');

export function statsView(ctx) {
  const { cat, state, store } = ctx;
  const study = ctx.study();
  const { today } = study;
  const sum = (n, k) => sumDays(state, study.now, n, k);
  const rate = (ok, n) => (n ? Math.round(100 * ok / n) + ' %' : '–');

  const load = forecast(study.cards.map((c) => c.id), state.progress, 14, study.now);
  const hours = sum(30, 'sec') / 3600;

  ctx.render(h('div', null,
    h('h1', { class: 'page-title' }, 'Mon suivi'),
    h('div', { class: 'tiles' },
      tile(streak(state.log, study.now, store.settings.rest), 'jours d\'affilée'),
      tile(study.cards.length - study.unseen + ' / ' + study.cards.length, 'cartes découvertes'),
      tile(rate(sum(30, 'ok'), sum(30, 'cards')), 'cartes sues (30 jours)'),
      tile(rate(sum(30, 'qcmOk'), sum(30, 'qcm')), 'QCM justes (30 jours)')),

    h('h2', null, 'Préparation par UE'),
    h('p', { class: 'muted small' }, 'Mémoire des cartes 45 %, QCM 20 %, entraînement (cas, exercices, sujets blancs) 35 %. C\'est un repère de travail, pas une note prédite.'),
    h('div', { class: 'ue-list' }, study.ues.map((ue) => {
      const r = readiness({ cards: cat.cardsFor(ue), qcm: cat.qcmFor(ue), cases: cat.casesFor(ue), gens: cat.gensFor(ue) }, state, ue, today);
      const p = (x) => Math.round(100 * x) + ' %';
      return meter(cat.ueShort(ue), r.score, { href: hrefs.programme(ue), sub: 'Mémoire ' + p(r.memory) + ' · QCM ' + p(r.qcm) + ' · Entraînement ' + p(r.practice) });
    })),

    h('h2', null, 'Révisions des deux prochaines semaines'),
    columns(load.map((v, i) => { const d = addDays(today, i); return { label: String(Number(d.slice(8))), value: v, tip: i ? frDay(d) : 'aujourd\'hui, retards compris', on: i === 0 }; }), { title: 'Cartes à revoir par jour', unit: ' cartes', every: 2 }),

    h('h2', null, 'Mon activité'),
    activity(state, today),
    h('p', { class: 'muted small' }, 'Ces 30 derniers jours : ' + plural(sum(30, 'cards'), 'carte') + (hours >= 0.1 ? ' (' + fr1(hours) + ' h)' : '') + ', ' + sum(30, 'qcm') + ' QCM, ' + plural(sum(30, 'ex'), 'exercice') + ', ' + plural(sum(30, 'cases'), 'cas pratique', 'cas pratiques') + ', ' + plural(sum(30, 'mocks'), 'sujet blanc', 'sujets blancs') + '.'),

    h('h2', null, 'Sujets blancs'),
    mocks(cat, state),

    h('h2', null, 'Où en est mon diplôme ?'),
    simulator(ctx)));
  return {};
}

function activity(state, today) {
  const start = addDays(today, -((weekday(today) + 6) % 7) - 7 * (HEAT_WEEKS - 1)); // un lundi
  const cells = [];
  for (let i = 0; i < HEAT_WEEKS * 7; i++) {
    const day = addDays(start, i);
    cells.push(day > today ? { day: null } : { day, value: state.log[day] || 0, tip: frDay(day) });
  }
  return heatmap(cells, { title: 'Réponses par jour, ' + HEAT_WEEKS + ' dernières semaines', unit: ' réponses' });
}

function mocks(cat, state) {
  if (!state.mocks.length) return notice('Aucun sujet blanc pour le moment', 'C\'est l\'entraînement le plus proche de l\'examen : commences-en un dès que tu as vu la moitié d\'une UE.', { href: hrefs.mocks() });
  return tableNode({
    header: ['Date', 'UE', 'Sujet', 'Note'], num: false,
    rows: state.mocks.slice().reverse().map((m) => [frDay(m.date, true), 'UE ' + m.ue, m.title || '', String(m.note).replace('.', ',') + '/20']),
  });
}

// Simulateur : notes visées (ou obtenues) dans les UE préparées et notes déjà acquises dans les autres.
function simulator(ctx) {
  const { cat, state, store } = ctx;
  const units = Object.keys(cat.epreuves.session && cat.epreuves.session.units || {}).map(Number).sort((a, b) => a - b);
  if (!units.length) return null;
  const labels = cat.epreuves.session.units;
  const out = h('div', { class: 'notice' });

  const last = (ue) => { const m = state.mocks.filter((x) => String(x.ue) === String(ue)); return m.length ? m[m.length - 1].note : null; };
  function refresh() {
    const notes = units.filter((u) => state.notes20[u] !== 'x').map((u) => ({ note: state.notes20[u] != null ? Number(state.notes20[u]) : null, coef: 1 }));
    const d = diploma(notes);
    out.className = 'notice' + (d.passed ? ' good' : d.eliminated ? ' bad' : '');
    out.replaceChildren(h('strong', null, d.average == null ? 'Saisis tes notes pour simuler' : 'Moyenne actuelle : ' + fr1(d.average) + ' / 20'),
      h('div', null, d.passed ? '✅ Avec ces notes, le diplôme est obtenu.'
        : d.eliminated ? '⚠️ ' + plural(d.eliminated, 'note') + ' sous 6 : le diplôme n\'est pas possible, même avec une bonne moyenne.'
          : d.complete ? '❌ La moyenne générale de 10 n\'est pas atteinte.'
            : d.needed != null && d.average != null ? 'Il te faut en moyenne ' + fr1(d.needed) + ' / 20 sur les UE restantes.' : 'Règle : 10 de moyenne générale, aucune note sous 6.'));
  }
  const rows = units.map((u) => {
    const mock = last(u);
    return h('label', { class: 'grade-row' }, h('span', null, 'UE ' + u + ' · ' + labels[u], mock != null ? h('span', { class: 'muted small' }, ' (dernier sujet blanc : ' + String(mock).replace('.', ',') + ')') : null),
      h('input', { type: 'text', inputmode: 'decimal', placeholder: '–', 'aria-label': 'Note UE ' + u, value: state.notes20[u] != null ? String(state.notes20[u]).replace('.', ',') : '',
        onchange: (e) => {
          const v = e.target.value.trim().replace(',', '.');
          if (v === '') delete state.notes20[u];
          else if (Number(v) >= 0 && Number(v) <= 20) state.notes20[u] = Number(v);
          else { e.target.value = ''; delete state.notes20[u]; }
          store.save();
          refresh();
        } }));
  });
  refresh();
  return h('div', null,
    h('p', { class: 'muted small' }, 'Entre les notes que tu as déjà et celles que tu vises. Une UE dont tu es dispensé ne compte pas : laisse-la vide. ' + (cat.epreuves.session.rule || '')),
    out, h('details', { class: 'add' }, h('summary', null, 'Mes notes'), h('div', { class: 'grades-form' }, rows)));
}
