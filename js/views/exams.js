// Épreuves : date, horaire, format, méthode de chaque UE. La date officielle est préremplie et modifiable.
import { h } from '../ui/dom.js';
import { notice, tableNode } from '../ui/components.js';
import { hrefs } from '../ui/router.js';
import { daysBetween, frDay, today, frSlot } from '../core/dates.js';

const FIELDS = [['nature', 'Nature'], ['duree', 'Durée'], ['coefficient', 'Coefficient']];
const row = (label, value) => h('div', { class: 'kv' }, h('span', { class: 'k' }, label), h('span', null, value));

const list = (title, items) => ((items || []).length ? h('div', null, h('strong', null, title), h('ul', { class: 'syn-list' }, items.map((c) => h('li', null, c)))) : null);

const link = (href, label) => h('a', { href, target: '_blank', rel: 'noopener noreferrer' }, label);

// Tri des anciens sujets : le programme a changé pour la session 2027.
function pastPapers(a, ue) {
  if (!a) return null;
  return h('div', null,
    h('h3', null, 'Avec les annales'),
    list('À garder', a.garder),
    list('À sauter : hors du nouveau programme', a.sauter),
    a.savoir ? h('p', null, a.savoir) : null,
    h('p', null, h('a', { href: hrefs.links(ue) }, 'Où trouver les sujets et les corrigés')));
}

export function examsView(ctx, params) {
  const { cat, state, store } = ctx;
  const t = today(ctx.now());
  const session = cat.epreuves.session || {};
  const dateOf = (ue) => state.exams[ue] || (cat.epreuves[ue] || {}).date || '';
  const order = cat.ueKeys.slice().sort((a, b) => (dateOf(a) + ((cat.epreuves[a] || {}).start || '') < dateOf(b) + ((cat.epreuves[b] || {}).start || '') ? -1 : 1));

  const blocks = order.map((ue) => {
    const ep = cat.epreuves[ue] || {};
    const date = dateOf(ue);
    const days = date ? daysBetween(t, date) : null;
    const input = h('input', { type: 'date', value: date, onchange: (e) => {
      if (e.target.value && e.target.value !== ep.date) state.exams[ue] = e.target.value; else delete state.exams[ue];
      store.save();
      ctx.reroute();
    } });
    return h('details', { class: 'add exam', open: params.ue === ue },
      h('summary', null, h('span', { class: 'grow' }, 'UE ' + ue + ' · ' + cat.ues[ue], date ? h('span', { class: 'muted small block' }, frDay(date) + (ep.start ? ', ' + frSlot(ep) : '')) : null),
        days != null && days >= 0 ? h('span', { class: 'ue-pct' }, 'J-' + days) : null),
      h('div', { class: 'exam-body' },
        FIELDS.filter(([k]) => ep[k]).map(([k, label]) => row(label, ep[k])),
        row('Calculatrice', ep.calc ? 'Autorisée, en mode examen' : 'Interdite'),
        row('Documents', 'Aucun document personnel'),
        ep.format_sujets ? h('p', null, h('strong', null, 'Format des sujets : '), ep.format_sujets) : null,
        list('Ce que dit le jury', ep.jury),
        list('Méthode', ep.conseils),
        pastPapers(ep.annales, ue),
        (ep.resultats || []).length ? tableNode({ header: ['Session', 'Moyenne', 'Candidats à 10 ou plus'], rows: ep.resultats.map((r) => [String(r.annee), r.moyenne + ' / 20', r.reussite]) }) : null,
        h('label', { class: 'date-field' }, 'Date de mon épreuve', input),
        state.exams[ue] ? h('button', { class: 'btn-text', type: 'button', onclick: () => { delete state.exams[ue]; store.save(); ctx.reroute(); } }, 'Revenir à la date officielle') : null,
        h('div', { class: 'duo' },
          h('a', { class: 'btn', href: hrefs.programme(ue) }, 'Programme'),
          h('a', { class: 'btn', href: hrefs.mocks({ ue }) }, 'Sujets blancs'))));
  });

  ctx.render(h('div', null,
    h('h1', { class: 'page-title' }, 'Épreuves'),
    session.label ? notice('📅 ' + session.label, session.note) : null,
    session.inscriptions ? notice('📝 Inscriptions', session.inscriptions.text, { tone: t <= session.inscriptions.to ? 'warn' : '' }) : null,
    blocks,
    session.rule ? notice('🎓 Pour obtenir le diplôme', session.rule) : null,
    session.source ? h('p', { class: 'muted small' }, 'Sources : ', link(session.source, session.sourceLabel || 'Bulletin officiel'), session.rapport ? [' ; ', link(session.rapport, 'rapport du jury 2026')] : null, '. Ta convocation fait foi.') : null));
  const open = ctx.cat.hasUe(params.ue) && document.querySelector('details.exam[open]');
  if (open) open.scrollIntoView({ block: 'start' });
  return {};
}
